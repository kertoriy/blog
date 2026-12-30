// 预渲染、站点地图和生成后的页面检查共享同一组公开路由。文章另从 Markdown 枚举。
export const publicPagePaths = ['/', '/library', '/notes', '/archive', '/sites', '/friends', '/about'] as const

// 每篇 Markdown 只有一份正文。不同界面语言共享原文的规范地址。
export function articleLocale(lang: string) {
  return /^en(?:-|$)/i.test(lang) ? 'en-US' : 'zh-CN'
}

// 碎碎念共用一份中文 YAML，只有导航和筛选器翻译了。独立翻译的栏目各自保留规范网址。
export function originalLocale(path: string, articleLang?: string) {
  if (articleLang) return articleLocale(articleLang)
  if (path === '/notes') return 'zh-CN'
}

// 页面、结构化数据和构建脚本都传入站内路径，不带部署目录和语言前缀。
export function canonicalUrl(siteUrl: string, baseURL: string, path: string, locale: string) {
  const url = new URL(siteUrl)
  const base = baseURL.replace(/^\/+|\/+$/g, '')
  const route = path.replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '')
  const prefix = locale === 'en-US' ? 'en-US' : ''
  const root = base ? '/' + base + '/' : '/'
  // 只写 pathname，避免路径被解释成其他域名，且不对已有百分号编码二次转义。
  url.pathname = root + [prefix, route].filter(Boolean).join('/')
  url.search = ''
  url.hash = ''
  return url.href
}
