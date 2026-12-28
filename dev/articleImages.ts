import { createHash } from 'node:crypto'
import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { renderMarkdown } from '../app/utils/markdown.ts'
import { bucketCoverAddress, isArticleImageKey, type CoverDomains } from '../shared/articleCover.ts'

export const articleImageDirectory = join(process.cwd(), 'app/content/article-images')

// 只采集 Markdown 实际渲染的图片，跳过代码示例、普通链接和其他站点的资源。
export function articleImageSources(body: string, domains?: CoverDomains) {
  const sources = new Map<string, string>()
  if (!domains || !/^https:\/\/[a-z0-9-]+\.cos\.[a-z0-9-]+\.myqcloud\.com$/.test(domains.bucket)) return sources
  renderMarkdown(body, {
    resolveImage(src) {
      if (!src.includes('/covers/') || ![domains.bucket, domains.custom].some(host => host && src.startsWith(host + '/'))) return src
      if (src.length > 2048 || /[?#\\]|%2f/i.test(src)) throw new Error('请使用不带签名、查询参数或片段的 COS 正文图片永久地址')
      const url = bucketCoverAddress(src, domains) || src
      if (!url.startsWith(domains.bucket + '/')) return src
      const raw = url.slice(domains.bucket.length + 1)
      const parts = raw.split('/').map(decodeURIComponent)
      const key = parts.slice(parts.lastIndexOf('covers') + 1).join('/')
      if (!isArticleImageKey(key) || parts.some(part => !part || part === '..' || part === '.' || /[\\/\u0000-\u001f]/.test(part))) {
        throw new Error('COS 正文图片路径无效，请检查 covers 下的图片文件名和目录')
      }
      sources.set(src, domains.bucket + '/' + parts.map(encodeURIComponent).join('/'))
      return src
    }
  })
  return sources
}

// COS 上传使用不可覆盖的随机文件名。旧域名、直链和不同的 URL 编码共用同一份缓存。
export function articleImageId(url: string) {
  return createHash('sha256').update(url).digest('hex').slice(0, 24)
}

export function cachedArticleImage(url: string) {
  const id = articleImageId(url)
  for (const ext of ['webp', 'png', 'jpg', 'gif', 'avif']) {
    const filename = id + '.' + ext
    const file = lstatSync(join(articleImageDirectory, filename), { throwIfNoEntry: false })
    if (!file) continue
    if (!file.isFile()) throw new Error('正文图片缓存不是普通文件 ' + filename)
    return filename
  }
}

// 与封面一致，由 Vite 生成内容指纹和部署路径。未被文章引用的缓存不会进入发布包。
export function articleImageImports(body: string, domains?: CoverDomains) {
  const imports: string[] = []
  const entries: string[] = []
  for (const [src, url] of articleImageSources(body, domains)) {
    const file = cachedArticleImage(url)
    if (!file) throw new Error('缺少正文图片缓存，请在有 COS 读取权限的环境中运行 scripts/optimize-article-images.mjs')
    const name = 'bodyImage' + entries.length
    imports.push(`import ${name} from '../article-images/${file}?url&no-inline'`)
    entries.push(`${JSON.stringify(src)}: ${name}`)
  }
  if (entries.length) imports.push(`export const images = { ${entries.join(', ')} }`)
  return imports.join('\n')
}
