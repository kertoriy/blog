import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mock } from 'node:test'
import { submitPages } from './submit-indexnow.mjs'

const directory = mkdtempSync(join(tmpdir(), 'blog-search-'))
const site = 'https://blog.example/base/'
const env = { NUXT_APP_BASE_URL: '/base/', INDEXNOW_KEY: 'demo-key-01', BAIDU_PUSH_TOKEN: 'demo-private' }
const article = site + 'library/test'
const output = join(directory, '.output/public')
const config = join(directory, 'app/content/config/site')
const pages = [{ url: site, hash: 'a'.repeat(64) }, { url: article, hash: 'b'.repeat(64) }]
const manifest = { site, pages }
mkdirSync(output, { recursive: true })
mkdirSync(config, { recursive: true })
writeFileSync(join(config, 'zh-CN.yaml'), 'siteUrl: https://blog.example\n')
const write = data => writeFileSync(join(output, 'seo-manifest.json'), JSON.stringify(data))
write(manifest)

let remote = manifest
let key = env.INDEXNOW_KEY
let articleStatus = 200
let meta = ''
let header = ''
let canonical = article
let baiduOK = true
const posts = []
const log = mock.method(console, 'log', () => {})
const request = mock.method(globalThis, 'fetch', async (input, options) => {
  const url = new URL(input)
  assert.equal(options.redirect, 'error')
  if (options.method === 'POST') {
    posts.push({ url, body: options.body })
    if (url.href === 'https://api.indexnow.org/indexnow') return new Response('', { status: 202 })
    assert.equal(url.origin + url.pathname, 'https://data.zz.baidu.com/urls')
    assert.equal(url.searchParams.get('token'), env.BAIDU_PUSH_TOKEN)
    assert.equal(url.searchParams.get('site'), 'https://blog.example')
    if (!baiduOK) throw new Error(url.href)
    return Response.json({ success: options.body.split('\n').length })
  }
  assert.equal(url.origin, 'https://blog.example')
  if (url.href === site + 'seo-manifest.json') return Response.json(remote)
  if (url.href === site + env.INDEXNOW_KEY + '.txt') return new Response(key)
  const post = url.href === article
  const html = '<head>' + (post ? meta : '') + '<link href="' + (post ? canonical : url.href) + '" rel="canonical"></head>'
  return new Response(html, { status: post ? articleStatus : 200, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': post ? header : ''
  } })
})
const send = () => submitPages({ directory, env, submit: true })
try {
  await submitPages({ directory, env: { NUXT_APP_BASE_URL: '/base/' } })
  await assert.rejects(submitPages({ directory, submit: true, env: {} }), /INDEXNOW_KEY/)
  write({ site, pages: [{ url: 'https://other.example/', hash: pages[0].hash }] })
  await assert.rejects(send(), /越界/)
  write(manifest)
  assert.equal(request.mock.callCount(), 0)
  assert.equal(existsSync(join(directory, '.data')), false)

  remote = { site, pages: [pages[0]] }
  await assert.rejects(send(), /版本与本次构建不一致/)
  remote = manifest
  for (const status of [301, 404, 500]) {
    articleStatus = status
    await assert.rejects(send(), /未上线/)
  }
  articleStatus = 200
  meta = '<meta content="noindex, follow" name="robots">'
  await assert.rejects(send(), /禁止索引/)
  meta = ''
  header = 'noindex'
  await assert.rejects(send(), /禁止索引/)
  header = ''
  canonical = site
  await assert.rejects(send(), /规范网址/)
  canonical = article
  key = 'unrelated'
  await assert.rejects(send(), /验证文件/)
  assert.equal(posts.length, 0)

  key = env.INDEXNOW_KEY
  baiduOK = false
  await assert.rejects(send(), error => error.message.includes('HTTPS') && !error.message.includes(env.BAIDU_PUSH_TOKEN))
  assert.equal(posts.length, 2)
  assert.deepEqual(JSON.parse(posts[0].body), {
    host: 'blog.example', key, keyLocation: site + key + '.txt', urlList: [site, article]
  })
  assert.equal(posts[1].body, site + '\n' + article)
  baiduOK = true
  await send()
  assert.equal(posts.length, 3)
  assert.equal(posts[2].url.hostname, 'data.zz.baidu.com')
  const count = request.mock.callCount()
  await send()
  assert.equal(request.mock.callCount(), count)

  pages[1].hash = 'd'.repeat(64)
  write(manifest)
  await send()
  assert.deepEqual(JSON.parse(posts[3].body).urlList, [article])
  assert.equal(posts[4].body, article)
  pages.pop()
  write(manifest)
  await assert.rejects(send(), /无法确认页面已删除/)
  articleStatus = 410
  await send()
  assert.equal(posts.length, 6)
  assert.deepEqual(JSON.parse(posts[5].body).urlList, [article])
  await send()
  assert.equal(posts.length, 6)
  pages.push({ url: article, hash: 'c'.repeat(64) })
  articleStatus = 200
  write(manifest)
  await send()
  assert.equal(posts.length, 8)
  pages.pop()
  header = 'noindex'
  write(manifest)
  await send()
  assert.equal(posts.length, 8)
  // 升级前两种语言均已推送。调整推荐范围时，不向任一平台报删仍可收录的英文版。
  const english = site + 'en-US'
  remote = { site, pages: [...pages, { url: english, hash: 'e'.repeat(64) }] }
  write(remote)
  await send()
  assert.deepEqual(JSON.parse(posts[8].body).urlList, [english])
  const before = request.mock.callCount()
  const primary = { site, pages, alternateUrls: [english] }
  write(primary)
  await send()
  assert.equal(request.mock.callCount(), before)
  pages[0].hash = 'f'.repeat(64)
  write(primary)
  remote = { site, pages }
  await assert.rejects(send(), /版本与本次构建不一致/)
  remote = primary
  await send()
  assert.equal(posts.length, 12)
  assert.deepEqual(JSON.parse(posts[10].body).urlList, [site])
  assert.equal(posts[11].body, site)
  write({ ...primary, alternateUrls: [site] })
  await assert.rejects(send(), /重复网址/)
  write({ ...primary, alternateUrls: ['https://other.example/en-US'] })
  await assert.rejects(send(), /越界/)
  assert.ok(log.mock.calls.every(call => !JSON.stringify(call.arguments).includes(env.BAIDU_PUSH_TOKEN)))
}
finally {
  request.mock.restore()
  log.mock.restore()
  rmSync(directory, { recursive: true })
}
console.log('搜索推送离线检查通过，覆盖预览、上线校验、语言版本迁移、增量、删除和失败重试。')
