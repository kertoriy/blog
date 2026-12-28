// 手选图片和 AI 候选图共用上传限制。文章中只存最终地址，不存图片数据。
export const coverMaxBytes = 20 * 1024 * 1024
// 参考图只在一次生成请求中使用，限制大小以控制本地服务和模型接口的内存占用。
export const referenceMaxBytes = 8 * 1024 * 1024
export const coverSizes = ['1536x1024', '1536x864', '1024x1024', '1024x1536'] as const
export const coverFolderPattern = /^[a-zA-Z0-9_-]{0,48}$/
// 空模型名使用服务端默认值，其他名称只允许安全的模型 ID 字符。
export const coverModelPattern = /^[a-zA-Z0-9._:/-]{0,128}$/
export interface CoverDomains {
  custom: string
  bucket: string
}

// 只替换指定的公开域名，保留原对象路径和编码。外站链接及带签名参数的地址不得转发。
export function bucketCoverAddress(url: string, domains?: CoverDomains) {
  if (!domains || !url.startsWith(domains.custom + '/') || /[?#\\]/.test(url)) return ''
  if (!/^https:\/\/[a-z0-9-]+\.cos\.[a-z0-9-]+\.myqcloud\.com$/.test(domains.bucket)) return ''
  const direct = domains.bucket + url.slice(domains.custom.length)
  return direct.length <= 2048 ? direct : ''
}

export interface CoverStatus {
  upload: boolean
  generate: boolean
  model: string
  domains?: CoverDomains
}

export interface ArticleImageUpload {
  url: string
  originalBytes: number
  uploadedBytes: number
}

export function imageSavingsPercent({ originalBytes, uploadedBytes }: Pick<ArticleImageUpload, 'originalBytes' | 'uploadedBytes'>) {
  if (uploadedBytes >= originalBytes) return 0
  const percent = (originalBytes - uploadedBytes) * 100 / originalBytes
  return percent < 1 ? '<1' : Math.min(99, Math.round(percent))
}

// 预览接口只接收 covers 内的相对文件名，包含 Studio 旧图、单层上传目录和正文插图。
export function isArticleImageKey(key: unknown): key is string {
  return typeof key === 'string' && key.length <= 512
    && /^(?:[a-z0-9_-]{1,48}\/)?[\p{L}\p{N}_. -]+\.(?:png|jpe?g|gif|webp|avif)$/iu.test(key)
}

export function localImageSource(src: string, bases: string[], baseURL: string) {
  const base = bases.find(prefix => src.startsWith(prefix))
  if (!base || /[?#\\]|%2f/i.test(src)) return src
  try {
    const key = decodeURIComponent(src.slice(base.length))
    if (isArticleImageKey(key)) return baseURL + 'api/local/image?key=' + encodeURIComponent(key)
  } catch { /* 非法转义或其他外部地址沿用原链接。 */ }
  return src
}
