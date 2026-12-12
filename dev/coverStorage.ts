import { createHash, createHmac, randomUUID } from 'node:crypto'
import { createError } from 'h3'
import { coverFolderPattern, coverMaxBytes } from '../shared/articleCover'
import { writeCoverPreviews } from './coverPreviews'

// 上传文件名、扩展名和浏览器声明的 MIME 都不可信。仅向 COS 写入允许的位图格式。
export function coverFormat(bytes: Buffer) {
  if (!bytes.length || bytes.length > coverMaxBytes) return
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png'
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg'
  const header = bytes.toString('latin1', 0, 12)
  if (header.startsWith('RIFF') && header.endsWith('WEBP')) return 'webp'
  if (/^GIF8[79]a/.test(header)) return 'gif'
  if (/^ftypavi[fs]$/.test(header.slice(4))) return 'avif'
}

export function cosConfig() {
  const { NUXT_COS_BUCKET: bucket, NUXT_COS_REGION: region, NUXT_COS_SECRET_ID: id, NUXT_COS_SECRET_KEY: key } = process.env
  if (!bucket || !/^[a-z0-9][a-z0-9-]*-\d+$/.test(bucket) || !region || !/^[a-z]+-[a-z0-9-]+$/.test(region)
    || !id || !/^[a-zA-Z0-9]+$/.test(id) || !key) return
  const host = `${bucket}.cos.${region}.myqcloud.com`
  try {
    // 与 Studio 一致，CDN 地址中的目录也是桶内前缀。公开域名永远不接收带签名的请求。
    const base = new URL(process.env.NUXT_COS_PUBLIC_BASE_URL || `https://${host}`)
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash || base.href.length > 1900) return
    const prefix = base.pathname.replace(/\/+$/, '').split('/').slice(1).map(decodeURIComponent)
    if (prefix.some(part => !part || /[\\/\u0000-\u001f]/.test(part))) return
    return { host, id, key, origin: base.origin, prefix }
  } catch { return }
}

// COS 的 PUT 签名使用解码后的对象路径和按名称排序的请求头，第二次 HMAC 的密钥是十六进制文本。
function authorization(id: string, key: string, path: string, headers: Record<string, string>) {
  const now = Math.floor(Date.now() / 1000)
  const time = `${now - 30};${now + 300}`
  const names = Object.keys(headers).sort()
  const values = names.map(name => `${name}=${encodeURIComponent(headers[name]!)}`).join('&')
  const hash = createHash('sha1').update(`put\n${path}\n\n${values}\n`).digest('hex')
  const signingKey = createHmac('sha1', key).update(time).digest('hex')
  const signature = createHmac('sha1', signingKey).update(`sha1\n${time}\n${hash}\n`).digest('hex')
  return `q-sign-algorithm=sha1&q-ak=${id}&q-sign-time=${time}&q-key-time=${time}&q-header-list=${names.join(';')}&q-url-param-list=&q-signature=${signature}`
}

export async function uploadCover(bytes: Buffer, folder: string, signal: AbortSignal, usage: 'cover' | 'body' = 'cover') {
  const config = cosConfig()
  if (!config) throw createError({ statusCode: 503, message: '请检查本地 COS 配置' })
  const format = coverFormat(bytes)
  if (!format || !coverFolderPattern.test(folder)) throw createError({ statusCode: 400, message: '封面格式或上传目录无效' })

  // 仅允许在 covers 下追加单个子目录，随机对象名配合禁止覆盖，替换草稿不会删除旧封面。
  const { host, prefix, origin, id, key } = config
  const file = `blog-${randomUUID()}.${format === 'jpeg' ? 'jpg' : format}`
  const parts = [...prefix, 'covers', folder, file].filter(Boolean)
  const path = '/' + parts.map(encodeURIComponent).join('/')
  if ((origin + path).length > 2048) throw createError({ statusCode: 503, message: 'COS 公开地址过长' })
  const headers = {
    host, 'content-type': 'image/' + format, 'content-length': String(bytes.length), 'x-cos-forbid-overwrite': 'true'
  }
  const auth = authorization(id, key, '/' + parts.join('/'), headers)
  try {
    const response = await fetch(`https://${host}${path}`, {
      method: 'PUT', redirect: 'error', headers: { ...headers, Authorization: auth }, body: new Uint8Array(bytes),
      signal: AbortSignal.any([signal, AbortSignal.timeout(90000)])
    })
    await response.body?.cancel()
    if (!response.ok) throw new Error()
  } catch {
    throw createError({ statusCode: 502, message: 'COS 上传失败，请检查网络、地域和写入权限' })
  }

  // 正文图片直接引用 COS 地址，只有封面需要在仓库生成文库和头图的预览文件。
  if (usage === 'cover') {
    try {
      await writeCoverPreviews(`https://${host}${path}`, bytes)
    } catch {
      console.warn('[文章封面] 本地预览生成失败，阅读时将使用原图')
    }
  }
  return { url: origin + path }
}
