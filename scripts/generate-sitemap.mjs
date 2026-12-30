import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { output, publicKey, publishedPages, root, xml } from './seo-pages.mjs'

// 只比较可搜索的内容。Nuxt 每次发布的脚本文件名、构建 ID 和 CSS 类不能触发重复推送。
function fingerprint({ head, body }) {
  const text = body.replace(/<!--[^]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const links = [...body.matchAll(/<(?:a|img)\s[^>]*>/gi)].map(([tag]) => tag.match(/\s(?:href|src)="([^"]+)"/)?.[1])
  const meta = head.match(/<title>[^<]*<\/title>|<meta\s[^>]*(?:name="description"|property="(?:article:|og:))[^>]*>/gi)
  return createHash('sha256').update(JSON.stringify({ text, links, meta })).digest('hex')
}

const allPages = publishedPages()
const pages = allPages.filter(page => page.recommended)
// 保留仍在线的语言版本，避免历史推送记录将它们误判为已删除的页面。
const alternateUrls = allPages.filter(page => !page.recommended && !page.article?.meta.seo?.noindex).map(page => page.url)
const entries = pages.map(page => {
  const lines = ['  <url>', '    <loc>' + xml(page.url) + '</loc>']
  if (page.lastmod) lines.push('    <lastmod>' + page.lastmod + '</lastmod>')
  if (page.article) {
    const cover = page.head.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
    const images = new Set([cover, ...page.images.filter(src => src.includes('/_nuxt/'))].filter(Boolean).map(src => new URL(src, root).href))
    for (const src of images) {
      if (src.startsWith(root.href)) lines.push('    <image:image><image:loc>' + xml(src) + '</image:loc></image:image>')
    }
  }
  return [...lines, '  </url>'].join('\n')
})
const contents = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...entries, '</urlset>', ''
]
const robots = readFileSync('public/robots.txt', 'utf8').trimEnd()
writeFileSync(join(output, 'sitemap.xml'), contents.join('\n'))
writeFileSync(join(output, 'robots.txt'), robots + '\n\nSitemap: ' + new URL('sitemap.xml', root).href + '\n')
writeFileSync(join(output, 'seo-manifest.json'), JSON.stringify({
  site: root.href, pages: pages.map(page => ({ url: page.url, hash: fingerprint(page) })), alternateUrls
}))
// IndexNow 要求公开站点验证文件。百度令牌仅在部署后的推送脚本中读取。
if (publicKey) writeFileSync(join(output, publicKey + '.txt'), publicKey)
console.log('已生成站点地图与推送清单，共 ' + pages.length + ' 个推荐网址。')
