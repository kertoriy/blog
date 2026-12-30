import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { canonicalUrl, originalLocale, publicPagePaths } from '../app/utils/seo/canonical.ts'
import { publishedDate } from '../shared/articleDate.ts'
import { parseMarkdownDocument } from '../app/utils/markdown.ts'
import { configLocales } from '../shared/contentLocale.ts'

if (existsSync('.env')) process.loadEnvFile()
export const output = '.output/public'
export const site = parse(readFileSync('app/content/config/site/zh-CN.yaml', 'utf8'))
export const base = process.env.NUXT_APP_BASE_URL || '/'
export const root = new URL(canonicalUrl(site.siteUrl, base, '/', 'zh-CN'))
export const publicKey = process.env.INDEXNOW_KEY?.trim()
if (publicKey && !/^[a-zA-Z0-9-]{8,128}$/.test(publicKey)) throw new Error('INDEXNOW_KEY 格式无效')
if (!/^https?:$/.test(root.protocol) || root.username || root.password) throw new Error('站点地址不合法')

// 检查每种界面。主动推荐中文栏目和每篇文章的原文，译版仍允许独立收录。
export function publishedPages() {
  const entries = new Map(publicPagePaths.map(path => [path, null]))
  for (const file of readdirSync('app/content/articles').sort()) {
    if (!file.endsWith('.md')) continue
    const article = parseMarkdownDocument(readFileSync(join('app/content/articles', file), 'utf8'))
    const { slug, updated, date } = article.meta
    const name = slug && slug !== 'untitled' ? slug : file.slice(0, -3)
    if (!name || /[/\\?#]/.test(name) || ['.', '..', 'new', 'edit'].includes(name)) throw new Error('无效的文章地址 ' + name)
    const path = '/library/' + encodeURIComponent(name)
    if (entries.has(path)) throw new Error('文章地址重复 ' + path)
    if (updated && (!publishedDate(updated) || (publishedDate(date) && updated < date))) {
      throw new Error(file + ' 的 updated 应为有效日期，且不早于 date')
    }
    entries.set(path, article)
  }
  return configLocales.flatMap(({ code }) => Array.from(entries, ([path, article]) => {
    const lang = originalLocale(path, article?.meta.lang) ?? code
    const canonical = canonicalUrl(site.siteUrl, base, path, lang)
    const url = canonicalUrl(site.siteUrl, base, path, code)
    const route = decodeURIComponent(new URL(url).pathname.slice(root.pathname.length))
    const html = readFileSync(join(output, route, 'index.html'), 'utf8')
    const head = html.split('</head>', 1)[0]
    const body = (html.split('<body')[1] ?? '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    const images = [...body.matchAll(/<img\s[^>]*>/gi)].map(([tag]) => tag.match(/\ssrc="([^"]+)"/)?.[1]).filter(Boolean)
    const indexable = !article?.meta.seo?.noindex && canonical === url
    return {
      article, code, html, head, body, path, images, canonical, url,
      indexable, recommended: indexable && (code === 'zh-CN' || !!article),
      lastmod: publishedDate(article?.meta.updated) || publishedDate(article?.meta.date)
    }
  }))
}

export function xml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
}
