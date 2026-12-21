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
