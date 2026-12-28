import { createError, defineEventHandler, getHeader, getMethod, readMultipartFormData, readRawBody, setHeader } from 'h3'
import { coverMaxBytes, referenceMaxBytes, type CoverStatus } from '../shared/articleCover'
import { imageModels } from './imageModels'
import { generateCover, generationRequest, imageConfig, imageDefaultModel } from './coverGeneration'
import { cosConfig, coverFormat, uploadCover } from './coverStorage'
import { compressArticleImage } from './imageCompression'
import { assertLocalRequest, readLocalRequest } from './localRequest'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'no-store')
  const controller = new AbortController()
  const cancel = () => controller.abort()
  event.node.res.once('close', cancel)
  try {
    const method = getMethod(event)
    const binary = getHeader(event, 'content-type') === 'application/octet-stream'
    if (method === 'PUT' || binary) {
      // 二进制 POST 仅在本机压缩，只有 PUT 会上传。两条路径共用来源和大小校验。
      assertLocalRequest(event, ['POST', 'PUT'])
      const length = Number(getHeader(event, 'content-length'))
      if (!binary || getHeader(event, 'transfer-encoding') || !Number.isSafeInteger(length) || length < 1 || length > coverMaxBytes) {
        throw createError({ statusCode: 400, message: '图片格式或大小无效' })
      }
      const bytes = await readRawBody(event, false)
      if (bytes?.length !== length) throw createError({ statusCode: 400, message: '图片数据不完整' })
      const usage = getHeader(event, 'x-article-image') === 'body' ? 'body' : 'cover'
      if (method === 'POST') {
        const inputFormat = coverFormat(bytes)
        if (!inputFormat) throw createError({ statusCode: 400, message: '图片格式无效' })
        const result = await compressArticleImage(bytes, inputFormat, usage)
        setHeader(event, 'Content-Type', 'image/' + result.format)
        setHeader(event, 'X-Content-Type-Options', 'nosniff')
        return result.bytes
      }
      const folder = usage === 'body' ? 'article-images' : getHeader(event, 'x-cover-folder') || ''
      return await uploadCover(bytes, folder, controller.signal, usage)
    }

    let input: Record<string, unknown>
    let reference: Buffer | undefined
    if (getHeader(event, 'content-type')?.toLowerCase().startsWith('multipart/form-data')) {
      assertLocalRequest(event, ['POST'])
      // 先限制完整请求体并禁止未知长度，避免读取分块请求时占用无上限的内存。
      const length = Number(getHeader(event, 'content-length'))
      if (getHeader(event, 'transfer-encoding') || !Number.isSafeInteger(length) || length < 1 || length > referenceMaxBytes + 32 * 1024) {
        throw createError({ statusCode: 413, message: '参考图请求过大或长度无效' })
      }
      const raw = await readRawBody(event, false)
      if (!raw || raw.length !== length) throw createError({ statusCode: 400, message: '参考图请求不完整' })
      const parts = await readMultipartFormData(event)
      const fields = new Set(['action', 'prompt', 'size', 'model', 'image'])
      if (!parts || parts.length !== fields.size || new Set(parts.map(part => part.name)).size !== fields.size
        || parts.some(part => !part.name || !fields.has(part.name))) {
        throw createError({ statusCode: 400, message: '参考图请求格式无效' })
      }
      const picture = parts.find(part => part.name === 'image')
      reference = picture?.data
      const format = reference && coverFormat(reference)
      if (!reference || reference.length > referenceMaxBytes || !['png', 'jpeg', 'webp'].includes(format || '')) {
        throw createError({ statusCode: 400, message: '参考图仅支持 8 MB 以内的 PNG、JPG 或 WebP' })
      }
      input = Object.fromEntries(parts.filter(part => part.name !== 'image').map(part => [part.name!, part.data.toString('utf8')]))
      if (input.action !== 'generate') throw createError({ statusCode: 400, message: '参考图请求格式无效' })
    } else {
      input = await readLocalRequest(event, ['POST'], 32 * 1024)
    }
    if (input.action === 'models') return imageModels(imageConfig())
    if (input.action === 'status') {
      const image = imageConfig()
      const cos = cosConfig()
      const bucket = cos && 'https://' + cos.host
      // 仅向本机编辑器提供两种公开访问地址，不返回上传凭证、模型密钥或完整环境配置。
      return {
        upload: Boolean(cos), generate: Boolean(image), model: imageDefaultModel(),
        domains: cos && bucket && cos.origin !== bucket ? { custom: cos.origin, bucket } : undefined
      } satisfies CoverStatus
    }
    // 兼容旧编辑器的空模型请求，但真正发送给服务商的模型必须是已校验的非空值。
    const fallbackModel = imageDefaultModel()
    const normalized = { ...input, model: input.model === undefined || (typeof input.model === 'string' && !input.model.trim()) ? fallbackModel : input.model }
    const request = generationRequest.safeParse(normalized)
    if (input.action !== 'generate' || !request.success) throw createError({ statusCode: 400, message: '请检查画面描述、模型和尺寸' })
    if (!cosConfig()) throw createError({ statusCode: 503, message: '请先配置 COS，再生成封面' })
    const { image, format } = await generateCover(request.data, controller.signal, reference)
    setHeader(event, 'Content-Type', 'image/' + format)
    return image
  } finally { event.node.res.off('close', cancel) }
})
