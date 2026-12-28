import { createError, getHeader, getMethod, readRawBody, type H3Event } from 'h3'
import { isLocalArticleOrigin } from '../shared/localArticleOrigin.ts'

export function assertLocalRequest(event: H3Event, methods: string[]) {
  if (!methods.includes(getMethod(event))) throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
  // 本地端口也可能收到其他网页或局域网请求；同时验证直连地址、Host 和 Origin。
  const remote = event.node.req.socket.remoteAddress ?? ''
  const host = getHeader(event, 'host') ?? ''
  // 浏览器加载同源 <img> 通常不发 Origin。只有只读图片请求可用 Referer 或 Fetch Metadata 验证。
  const site = getHeader(event, 'sec-fetch-site')
  const imageRequest = getMethod(event) === 'GET'
  const origin = getHeader(event, 'origin') ?? (imageRequest
    ? getHeader(event, 'referer') ?? (site === 'same-origin' ? `http://${host}` : '')
    : '')
  let originUrl: URL
  let hostUrl: URL
  try {
    originUrl = new URL(origin)
    hostUrl = new URL(`http://${host}`)
  }
  catch {
    throw createError({ statusCode: 403, message: '仅允许本地同源访问' })
  }
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote)
    || (imageRequest && site && site !== 'same-origin')
    || !isLocalArticleOrigin(originUrl) || originUrl.host !== hostUrl.host) {
    throw createError({ statusCode: 403, message: '仅允许本地同源访问' })
  }
}

export async function readLocalRequest(event: H3Event, methods: string[], maxBytes = 1024 * 1024) {
  assertLocalRequest(event, methods)
  if (!getHeader(event, 'content-type')?.toLowerCase().startsWith('application/json')) {
    throw createError({ statusCode: 415, message: '请求格式不正确' })
  }
  const length = Number(getHeader(event, 'content-length'))
  if (length > maxBytes) throw createError({ statusCode: 413, statusMessage: 'Request too large' })
  const raw = await readRawBody(event)
  if (!raw || Buffer.byteLength(raw, 'utf8') > maxBytes) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid request size' })
  }
  let input: Record<string, unknown>
  try {
    input = JSON.parse(raw)
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error()
  }
  catch {
    throw createError({ statusCode: 400, message: '请求格式不正确' })
  }
  return input
}
