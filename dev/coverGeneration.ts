import { END, START, StateGraph } from '@langchain/langgraph'
import { createError } from 'h3'
import { z } from 'zod'
import { coverMaxBytes, coverModelPattern, coverSizes } from '../shared/articleCover'
import { coverFormat } from './coverStorage'

export const generationRequest = z.object({
  prompt: z.string().trim().min(1).max(4000),
  size: z.enum(coverSizes),
  model: z.string().trim().min(1).regex(coverModelPattern)
})

// 默认模型只由服务端配置决定；没有设置时使用项目默认值，非法配置不得发送给服务商。
export function imageDefaultModel() {
  const model = process.env.NUXT_IMAGE_SERVICE_MODEL?.trim() || 'gpt-image-2.5-flare'
  return coverModelPattern.test(model) ? model : ''
}

export function imageConfig() {
  // 图片服务可独立配置。只要指定了独立地址或密钥，就不再混用 OpenAI 的凭据。
  const custom = Boolean(process.env.NUXT_IMAGE_SERVICE_BASE_URL || process.env.NUXT_IMAGE_SERVICE_API_KEY)
  const base = custom ? process.env.NUXT_IMAGE_SERVICE_BASE_URL : process.env.NUXT_OPENAI_BASE_URL || 'https://api.openai.com/v1'
  const key = custom ? process.env.NUXT_IMAGE_SERVICE_API_KEY : process.env.NUXT_OPENAI_API_KEY
  const model = imageDefaultModel()
  if (!base || !key || !model || !URL.canParse(base)) return
  const url = new URL(base)
  if (url.username || url.password || url.search || url.hash) return
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) return
  return { base: base.replace(/\/+$/, ''), key, model }
}

const maxEncoded = 4 * Math.ceil(coverMaxBytes / 3)
const imageResponse = z.object({ data: z.array(z.object({ b64_json: z.string().min(1).max(maxEncoded) })).length(1) })
const state = generationRequest.extend({ reference: z.instanceof(Buffer).optional(), image: z.instanceof(Buffer).optional() })

// 仅发送作者确认过的描述。生成和上传分开，未采用的候选图不会占用 COS 空间。
const graph = new StateGraph(state)
  .addNode('generate', async ({ prompt, size, model, reference }, { signal }) => {
    const config = imageConfig()!
    let body: string | FormData
    let endpoint: string
    const headers: Record<string, string> = { Authorization: `Bearer ${config.key}` }
    if (reference) {
      // 参考图使用 Images 编辑接口；文件类型已在本地接口按内容签名校验。
      const format = coverFormat(reference)!
      const form = new FormData()
      form.set('model', model)
      form.set('prompt', prompt)
      form.set('size', size)
      form.set('n', '1')
      form.set('image', new Blob([new Uint8Array(reference)], { type: 'image/' + format }), 'reference.' + (format === 'jpeg' ? 'jpg' : format))
      body = form
      endpoint = '/images/edits'
    } else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify({ model, prompt, size, n: 1 })
      endpoint = '/images/generations'
    }
    const response = await fetch(config.base + endpoint, {
      method: 'POST', signal, redirect: 'error',
      headers, body
    })
    if (!response.ok || !response.body) {
      await response.body?.cancel()
      throw new Error()
    }
    // 限制解压后的实际响应大小，只接收内嵌图片，避免代替模型服务请求任意外部 URL。
    const chunks: Uint8Array[] = []
    let length = 0
    for await (const chunk of response.body) {
      length += chunk.length
      if (length > maxEncoded + 1024 * 1024) throw new Error()
      chunks.push(chunk)
    }
    const result = imageResponse.parse(JSON.parse(Buffer.concat(chunks).toString('utf8')))
    return { image: Buffer.from(result.data[0]!.b64_json, 'base64') }
  })
  .addEdge(START, 'generate').addEdge('generate', END)
  .compile()

export async function generateCover(input: z.infer<typeof generationRequest>, signal: AbortSignal, reference?: Buffer) {
  if (!imageConfig()) throw createError({ statusCode: 503, message: '请检查本地生图服务配置' })
  const timeout = AbortSignal.timeout(180000)
  try {
    const { image } = await graph.invoke({ ...input, reference }, { signal: AbortSignal.any([signal, timeout]) })
    const format = image && coverFormat(image)
    if (!format) throw new Error()
    return { image, format }
  } catch {
    // 不把上游响应或带凭据的请求信息透传给浏览器，也不自动重试计费请求。
    throw createError({ statusCode: timeout.aborted ? 504 : 502, message: '未能生成封面，请检查生图模型和服务配置' })
  }
}
