import { createError, defineEventHandler, getHeader, getMethod, readRawBody, setHeader } from 'h3'
import { coverMaxBytes, type CoverStatus } from '../shared/articleCover'
import { assistantModels } from './assistantModels'
import { generateCover, generationRequest, imageConfig } from './coverGeneration'
import { cosConfig, uploadCover } from './coverStorage'
import { assertLocalRequest, readLocalRequest } from './localRequest'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'no-store')
  const controller = new AbortController()
  const cancel = () => controller.abort()
  event.node.res.once('close', cancel)
  try {
    if (getMethod(event) === 'PUT') {
      // 二进制上传和 JSON 接口共用本机同源校验。先检查长度再读入内存，禁止无上限的分块上传。
      assertLocalRequest(event, ['PUT'])
      const length = Number(getHeader(event, 'content-length'))
      if (getHeader(event, 'content-type') !== 'application/octet-stream' || !Number.isSafeInteger(length) || length < 1 || length > coverMaxBytes) {
        throw createError({ statusCode: 400, message: '封面格式或大小无效' })
      }
      const bytes = await readRawBody(event, false)
      if (bytes?.length !== length) throw createError({ statusCode: 400, message: '封面数据不完整' })
      const usage = getHeader(event, 'x-article-image') === 'body' ? 'body' : 'cover'
      const folder = usage === 'body' ? 'article-images' : getHeader(event, 'x-cover-folder') || ''
      return await uploadCover(bytes, folder, controller.signal, usage)
    }

    const input = await readLocalRequest(event, ['POST'], 32 * 1024)
    if (input.action === 'models') return assistantModels(imageConfig())
    if (input.action === 'status') {
      const image = imageConfig()
      const cos = cosConfig()
      const bucket = cos && 'https://' + cos.host
      // 仅向本机编辑器提供两种公开访问地址，不返回上传凭证、模型密钥或完整环境配置。
      return {
        upload: Boolean(cos), generate: Boolean(image), model: image?.model ?? '',
        domains: cos && bucket && cos.origin !== bucket ? { custom: cos.origin, bucket } : undefined
      } satisfies CoverStatus
    }
    const request = generationRequest.safeParse(input)
    if (input.action !== 'generate' || !request.success) throw createError({ statusCode: 400, message: '请检查画面描述、模型和尺寸' })
    if (!cosConfig()) throw createError({ statusCode: 503, message: '请先配置 COS，再生成封面' })
    const { image, format } = await generateCover(request.data, controller.signal)
    setHeader(event, 'Content-Type', 'image/' + format)
    return image
  } finally { event.node.res.off('close', cancel) }
})
