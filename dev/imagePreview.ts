import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { coverMaxBytes, isArticleImageKey } from '../shared/articleCover.ts'
import { authorization, cosConfig, coverFormat } from './coverStorage.ts'
import { assertLocalRequest } from './localRequest.ts'

// 浏览器只拿到图片字节。每次读取都重新签名，长时间编辑、懒加载和刷新不受旧签名过期影响。
export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Cross-Origin-Resource-Policy', 'same-origin')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  assertLocalRequest(event, ['GET'])
  const { key } = getQuery(event)
  if (!isArticleImageKey(key)) throw createError({ statusCode: 400, message: '图片路径无效' })
  const config = cosConfig()
  if (!config) throw createError({ statusCode: 503, message: '请检查本地 COS 配置' })

  const { id, key: secret, host, prefix } = config
  const parts = [...prefix, 'covers', ...key.split('/')]
  const path = '/' + parts.map(encodeURIComponent).join('/')
  const auth = authorization('get', id, secret, '/' + parts.join('/'), { host })
  const controller = new AbortController()
  const cancel = () => controller.abort()
  event.node.res.once('close', cancel)
  try {
    const response = await fetch(`https://${host}${path}`, {
      method: 'GET', redirect: 'error', headers: { Authorization: auth },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
    })
    if (!response.ok || !response.body || Number(response.headers.get('content-length')) > coverMaxBytes) {
      await response.body?.cancel()
      throw new Error()
    }
    // 也限制没有 Content-Length 或传输时经过压缩的响应，不透传上游错误和任意文件。
    const chunks: Uint8Array[] = []
    let length = 0
    for await (const chunk of response.body) {
      length += chunk.length
      if (length > coverMaxBytes) throw new Error()
      chunks.push(chunk)
    }
    const image = Buffer.concat(chunks)
    const format = coverFormat(image)
    if (!format) throw new Error()
    setHeader(event, 'Content-Type', 'image/' + format)
    return image
  } catch {
    throw createError({ statusCode: 502, message: 'COS 图片读取失败，请检查对象路径和读取权限' })
  } finally {
    event.node.res.off('close', cancel)
  }
})
