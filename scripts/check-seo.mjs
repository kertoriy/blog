import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { parseMarkdownDocument } from '../app/utils/markdown.ts'
import { configLocales } from '../shared/contentLocale.ts'

// 对实际发布的 HTML 做回归检查。只运行在构建完成后，不启动浏览器，也不访问外部网站。
const output = '.output/public'
const site = parse(readFileSync('app/content/config/site/zh-CN.yaml', 'utf8'))
const root = new URL(process.env.NUXT_APP_BASE_URL || '/', site.siteUrl)
const pages = new Map(['', 'library', 'archive', 'notes', 'friends', 'sites', 'about'].map(path => [path, null]))
for (const file of readdirSync('app/content/articles').filter(file => file.endsWith('.md'))) {
  const article = parseMarkdownDocument(readFileSync(join('app/content/articles', file), 'utf8'))
  const slug = article.meta.slug
  const path = 'library/' + (slug && slug !== 'untitled' ? slug : file.slice(0, -3))
  assert(!pages.has(path), '文章地址重复 ' + path)
  pages.set(path, article)
}

let count = 0
for (const { code } of configLocales) {
  const prefix = code === 'zh-CN' ? '' : code
  for (const [path, article] of pages) {
    const route = [prefix, path].filter(Boolean).join('/')
    const html = readFileSync(join(output, route, 'index.html'), 'utf8')
    const head = html.split('</head>', 1)[0]
    const check = (ok, label) => assert(ok, '/' + route + ' · ' + label)
    const tags = head.match(/<(?:link|meta)\s[^>]*>/g) || []
    const attr = (selector, name = 'content') => {
      const matches = tags.filter(tag => tag.includes(selector))
      check(matches.length === 1, selector + ' 必须且只能出现一次')
      const value = matches[0].match(new RegExp(name + '="([^"]+)"'))?.[1]
      check(value?.trim(), selector + ' 缺少 ' + name)
      return value
    }
    const canonical = attr('rel="canonical"', 'href')
    check(new URL(canonical).href === new URL(route, root).href, '规范网址错误')
    check(attr('property="og:url"') === canonical, '分享地址与规范网址不一致')
    check(attr('name="description"') === attr('property="og:description"'), '摘要不一致')
    check(/<title>[^<]+<\/title>/.test(head) && attr('property="og:title"') === attr('name="twitter:title"'), '标题不完整')
    check((html.match(/<h1[\s>]/g) || []).length === 1, '应有一个主标题')
    check(/name="robots"[^>]*noindex/i.test(head) === !!article?.meta.seo?.noindex, '索引策略不符')
    for (const lang of ['x-default', ...configLocales.map(item => item.code)]) {
      const target = [lang === 'x-default' || lang === 'zh-CN' ? '' : lang, path].filter(Boolean).join('/')
      check(new URL(attr('hreflang="' + lang + '"', 'href')).href === new URL(target, root).href, '语言链接错误 ' + lang)
    }
    const image = new URL(attr('property="og:image"'))
    check(image.href === attr('name="twitter:image"') && /^https?:$/.test(image.protocol), '分享图片地址错误')
    if (image.href.startsWith(root.href)) {
      check(existsSync(join(output, decodeURIComponent(image.pathname.slice(root.pathname.length)))), '分享图片不存在')
    }

    const scripts = [...head.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    check(scripts.length === 1, 'JSON-LD 缺失或重复')
    const graph = JSON.parse(scripts[0][1])['@graph']
    const page = graph.find(item => item['@id'] === canonical)
    check(page?.inLanguage === code, '页面语言错误')
    if (path) check(page.breadcrumb?.itemListElement.at(-1)?.item === canonical, '面包屑地址错误')
    if (article) {
      const post = graph.find(item => item['@type'] === 'BlogPosting')
      check(post?.headline === article.meta.title && post.inLanguage === article.meta.lang, '文章信息错误')
      check(post.image === image.href && post.mainEntityOfPage['@id'] === canonical, '文章身份或图片不一致')
      check(html.includes('rel="author"') && graph.some(item => item['@id'] === post.author['@id']), '缺少作者')
      check((post.citation?.length || 0) === article.meta.sources.length, '参考资料不一致')
      for (const { id } of article.headings) {
        check(html.includes('id="' + id + '"') && html.includes('href="#' + id + '"'), '缺少章节链接 ' + id)
      }
    }
    count++
  }
}
console.log('已检查 ' + count + ' 个公开页面的静态 HTML。')
