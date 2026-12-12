import { END, START, StateGraph } from '@langchain/langgraph'
import { createError } from 'h3'
import { z } from 'zod'
import { coverMaxBytes, coverModelPattern, coverSizes } from '../shared/articleCover'
import { coverFormat } from './coverStorage'

export const generationRequest = z.object({
  prompt: z.string().trim().min(1).max(4000),
  size: z.enum(coverSizes),
  model: z.string().trim().regex(coverModelPattern)
})

export function imageConfig() {
  // 图片服务可独立配置。只要指定了独立地址或密钥，就不再混用文字服务的凭据。
  const custom = Boolean(process.env.NUXT_IMAGE_SERVICE_BASE_URL || process.env.NUXT_IMAGE_SERVICE_API_KEY)
  const base = custom ? process.env.NUXT_IMAGE_SERVICE_BASE_URL : process.env.NUXT_OPENAI_BASE_URL || 'https://api.openai.com/v1'
  const key = custom ? process.env.NUXT_IMAGE_SERVICE_API_KEY : process.env.NUXT_OPENAI_API_KEY
  const model = process.env.NUXT_IMAGE_SERVICE_MODEL || 'gpt-image-2.5-flare'
  if (!base || !key || !coverModelPattern.test(model) || !URL.canParse(base)) return
  const url = new URL(base)
  if (url.username || url.password || url.search || url.hash) return
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) return
  return { endpoint: base.replace(/\/+$/, '') + '/images/generations', key, model }
}

const maxEncoded = 4 * Math.ceil(coverMaxBytes / 3)
const imageResponse = z.object({ data: z.array(z.object({ b64_json: z.string().min(1).max(maxEncoded) })).length(1) })
const state = generationRequest.extend({ image: z.instanceof(Buffer).optional() })

// 仅发送作者确认过的描述。生成和上传分开，未采用的候选图不会占用 COS 空间。
const graph = new StateGraph(state)
  .addNode('generate', async ({ prompt, size, model }, { signal }) => {
    const config = imageConfig()!
    const response = await fetch(config.endpoint, {
      method: 'POST', signal, redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.key}` },
      body: JSON.stringify({ model: model || config.model, prompt, size, n: 1 })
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

export async function generateCover(input: z.infer<typeof generationRequest>, signal: AbortSignal) {
  if (!imageConfig()) throw createError({ statusCode: 503, message: '请检查本地生图服务配置' })
  const timeout = AbortSignal.timeout(180000)
  try {
    const { image } = await graph.invoke(input, { signal: AbortSignal.any([signal, timeout]) })
    const format = image && coverFormat(image)
    if (!format) throw new Error()
    return { image, format }
  } catch {
    // 不把上游响应或带凭据的请求信息透传给浏览器，也不自动重试计费请求。
    throw createError({ statusCode: timeout.aborted ? 504 : 502, message: '未能生成封面，请检查生图模型和服务配置' })
  }
}
