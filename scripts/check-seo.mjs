import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { configLocales } from '../shared/contentLocale.ts'
import { canonicalUrl } from '../app/utils/seo/canonical.ts'
import { publishedDate } from '../shared/articleDate.ts'
import { articleImageId, articleImageSources } from '../dev/articleImages.ts'
import { base, output, publicKey, publishedPages, root, site, xml } from './seo-pages.mjs'

// 直接检查生成后的 HTML 和资源。构建及本地预览均不访问搜索引擎。
const pages = publishedPages()
const indexed = pages.filter(page => page.indexable)
const articleUrls = new Map(pages.filter(page => page.article).map(page => [page.url, page.canonical]))
const sitemap = readFileSync(join(output, 'sitemap.xml'), 'utf8')
const robots = readFileSync(join(output, 'robots.txt'), 'utf8')
const manifest = JSON.parse(readFileSync(join(output, 'seo-manifest.json'), 'utf8'))
const expected = indexed.filter(page => page.code === 'zh-CN' || page.article).map(page => page.url)
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]), expected.map(xml), '站点地图网址不一致')
assert.equal(new Set(expected).size, expected.length, '规范地址重复')
assert.equal(manifest.site, root.href)
assert.deepEqual(manifest.pages.map(page => page.url), expected, '推送清单与站点地图不符')
assert.deepEqual(manifest.alternateUrls, pages.filter(page =>
  !page.article?.meta.seo?.noindex && !expected.includes(page.url)
).map(page => page.url), '其他语言版本不应作为删除网址推送')
assert.ok(manifest.pages.every(page => /^[a-f0-9]{64}$/.test(page.hash)), '页面摘要无效')
assert.ok(robots.includes('Sitemap: ' + new URL('sitemap.xml', root).href) && !/^Disallow:\s*\/(?:en-US\/?)?\s*$/im.test(robots), 'robots.txt 阻止抓取或未指向站点地图')
if (publicKey) assert.equal(readFileSync(join(output, publicKey + '.txt'), 'utf8').trim(), publicKey)

function checkAsset(src, check) {
  const url = new URL(src, root)
  check(/^https?:$/.test(url.protocol), '图片协议错误')
  if (url.origin !== root.origin) return
  check(url.pathname.startsWith(root.pathname), '图片未包含部署前缀 ' + src)
  const file = join(output, decodeURIComponent(url.pathname.slice(root.pathname.length)))
  check(existsSync(file) && statSync(file).isFile() && statSync(file).size > 0, '站内图片不存在 ' + src)
}

const titles = new Set()
for (const { article, code, head, body, images, path, url, canonical, indexable, lastmod } of pages) {
  const check = (ok, label) => assert(ok, url + ' · ' + label)
  const tags = head.match(/<(?:link|meta)\s[^>]*>/g) || []
  const attr = (selector, name = 'content') => {
    const matches = tags.filter(tag => tag.includes(selector))
    check(matches.length === 1, selector + ' 必须且只能出现一次')
    const value = matches[0].match(new RegExp(name + '="([^"]+)"'))?.[1]
    check(value?.trim(), selector + ' 缺少 ' + name)
    return value
  }
  check(attr('rel="canonical"', 'href') === canonical, '规范网址错误')
  check(attr('property="og:url"') === canonical, '分享地址与规范网址不一致')
  check(attr('name="description"') === attr('property="og:description"'), '摘要不一致')
  const title = attr('property="og:title"')
  check(/<title>[^<]+<\/title>/.test(head) && title === attr('name="twitter:title"'), '标题不完整')
  if (indexable) {
    check(!titles.has(title), '标题与其他规范页重复')
    titles.add(title)
    if (lastmod) check(sitemap.includes('<loc>' + xml(url) + '</loc>\n    <lastmod>' + lastmod + '</lastmod>'), '文章更新时间错误')
  }
  check((body.match(/<h1[\s>]/g) || []).length === 1, '应有一个主标题')
  check(/name="robots"[^>]*noindex/i.test(head) === !!article?.meta.seo?.noindex, '索引策略不符')
  if (article || path === '/notes') {
    check(!tags.some(tag => tag.includes('hreflang=')), '共用正文不应声明多语版本')
    if (!article) check(canonical === canonicalUrl(site.siteUrl, base, path, 'zh-CN'), '碎碎念应指向中文原文')
  }
  else {
    check(canonical === url, '有独立译文的栏目应保留自己的规范地址')
    for (const lang of ['x-default', ...configLocales.map(item => item.code)]) {
      const target = canonicalUrl(site.siteUrl, base, path, lang === 'x-default' ? 'zh-CN' : lang)
      check(attr('hreflang="' + lang + '"', 'href') === target, '语言链接错误 ' + lang)
    }
  }

  const image = attr('property="og:image"')
  check(image === attr('name="twitter:image"') && /^https?:\/\//.test(image), '分享图片地址错误')
  checkAsset(image, check)
  const scripts = [...head.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  check(scripts.length === 1, 'JSON-LD 缺失或重复')
  const graph = JSON.parse(scripts[0][1])['@graph']
  const page = graph.find(item => item['@id'] === canonical)
  check(page?.inLanguage === (article?.meta.lang ?? (path === '/notes' ? 'zh-CN' : code)), '页面语言错误')
  if (path !== '/') check(page.breadcrumb?.itemListElement.at(-1)?.item === canonical, '面包屑地址错误')

  // 文库滚动加载只显示首批卡片，归档必须在无 JavaScript 的 HTML 里列出每篇文章。
  const links = new Set([...body.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map(m => URL.parse(m[1], url)?.href))
  if (path === '/') check(links.has(canonicalUrl(site.siteUrl, base, '/library', code)), '首页缺少文库入口')
  if (path === '/library') check(links.has(canonicalUrl(site.siteUrl, base, '/archive', code)), '文库缺少归档入口')
  if (path === '/archive') {
    for (const post of pages.filter(post => post.code === code && post.article)) {
      check(links.has(post.canonical), '归档缺少原文链接 ' + post.canonical)
    }
  }
  // 只校验站点生成的导航，允许作者在正文中手动引用特定语言版本。
  for (const [tag] of body.matchAll(/<a\s[^>]*>/g)) {
    if (!/\b(?:article-card-hover|archive-row|article-end-pill)\b/.test(tag)) continue
    const target = URL.parse(tag.match(/\shref="([^"]+)"/)?.[1], url)?.href
    check(target && articleUrls.get(target) === target, '文章导航未指向原文 ' + target)
  }

  if (article) {
    const post = graph.find(item => item['@type'] === 'BlogPosting')
    check(post?.headline === article.meta.title && post.inLanguage === article.meta.lang, '文章信息错误')
    check(post.image === image && post.mainEntityOfPage['@id'] === canonical, '文章身份或图片不一致')
    check(post.datePublished === publishedDate(article.meta.date) && post.dateModified === publishedDate(article.meta.updated), '文章日期错误')
    check(body.includes('rel="author"') && graph.some(item => item['@id'] === post.author['@id']), '缺少作者')
    check((post.citation?.length || 0) === article.meta.sources.length, '参考资料不一致')
    for (const { id } of article.headings) check(body.includes('id="' + id + '"') && body.includes('href="#' + id + '"'), '缺少章节链接 ' + id)
    const domains = site.coverDomains
    for (const src of [image, ...images]) {
      check(![domains?.bucket, domains?.custom].some(origin => origin && src.startsWith(origin + '/') && src.includes('/covers/')), '仍依赖防盗链图片，请检查封面预览和正文图片缓存')
      check(!/\/api\/local\/|q-sign-algorithm=|q-signature=/i.test(src), '公开图片使用临时签名或本地预览')
      if (src.includes('/_nuxt/')) checkAsset(src, check)
    }
    if (indexable && image.startsWith(root.href)) {
      check(sitemap.includes('<image:loc>' + xml(image) + '</image:loc>'), '站点地图缺少文章封面')
    }
    for (const remote of articleImageSources(article.body, domains).values()) {
      const src = images.find(src => src.includes('/_nuxt/' + articleImageId(remote) + '.'))
      check(src, '正文缺少站内图片')
      if (indexable) check(sitemap.includes('<image:loc>' + xml(new URL(src, root).href) + '</image:loc>'), '站点地图缺少正文图片')
    }
  }
}
console.log('已检查 ' + pages.length + ' 个静态页面、' + indexed.length + ' 个可收录规范网址、' + expected.length + ' 个推荐网址、文章图片及无脚本访问路径。')
