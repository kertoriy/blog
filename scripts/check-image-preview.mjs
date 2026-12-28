import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mock } from 'node:test'
import { createApp, toNodeListener } from 'h3'
import { imagePreviewBases } from '../dev/coverStorage.ts'
import imagePreview from '../dev/imagePreview.ts'
import { localImageSource } from '../shared/articleCover.ts'
import { renderMarkdown } from '../app/utils/markdown.ts'

const cdn = 'https://cdn.example.org/assets/covers/'
const bucket = 'https://example-123456789.cos.ap-guangzhou.myqcloud.com'
Object.assign(process.env, {
  NUXT_COS_BUCKET: 'example-123456789', NUXT_COS_REGION: 'ap-guangzhou',
  NUXT_COS_SECRET_ID: 'test', NUXT_COS_SECRET_KEY: 'test-secret', NUXT_COS_PUBLIC_BASE_URL: 'https://cdn.example.org/assets'
})
const bases = imagePreviewBases()
const resolveImage = src => localImageSource(src, bases, '/blog/')
const key = 'article-images/测试 1.webp'
const endpoint = '/blog/api/local/image?key=' + encodeURIComponent(key)
const src = cdn + encodeURI(key)
assert.equal(resolveImage(src), endpoint)
assert.equal(resolveImage(bucket + '/assets/covers/' + encodeURI(key)), endpoint)
for (const other of [
  '/local.webp', 'https://cdn.example.org/other.png', 'https://example.org/assets/covers/test.png',
  src + '?sign=abc', src + '#test', cdn + '../secret.png', cdn + 'not-an-image.html', cdn + '%2fsecret.jpg'
]) assert.equal(resolveImage(other), other)

const markdown = '::: tip\n![预览](' + src + ')\n:::'
assert.ok(renderMarkdown(markdown, { resolveImage }).html.includes('src="' + endpoint + '"'))
assert.ok(renderMarkdown(markdown).html.includes('src="' + src + '"'))

// 用真实的本地 HTTP 请求检查来源限制，只模拟发往 COS 的网络请求。
const server = createServer(toNodeListener(createApp().use('/blog/api/local/image', imagePreview)))
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const local = 'http://127.0.0.1:' + server.address().port
const request = globalThis.fetch
const headers = { referer: local + '/blog/library/new' }
const image = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64')
const cos = mock.method(globalThis, 'fetch', async () => new Response(image))
try {
  for (const source of [{}, { origin: 'https://example.org' }, { ...headers, 'sec-fetch-site': 'cross-site' }]) {
    assert.equal((await request(local + endpoint, { headers: source })).status, 403)
  }
  for (const path of ['../a.png', 'a/b/c.webp', 'a.svg', 'https://example.org/b.png', 'a.png?x=1']) {
    const url = local + '/blog/api/local/image?key=' + encodeURIComponent(path)
    assert.equal((await request(url, { headers })).status, 400)
  }
  assert.equal(cos.mock.callCount(), 0)
  const result = await request(local + endpoint, { headers })
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('content-type'), 'image/gif')
  assert.match(result.headers.get('cache-control'), /no-store/)
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), image)
  const [url, options] = cos.mock.calls[0].arguments
  assert.equal(url, bucket + '/assets/covers/' + encodeURI(key))
  assert.equal(options.method, 'GET')
  assert.equal(options.redirect, 'error')
  assert.match(options.headers.Authorization, /q-header-list=host&.*q-signature=[a-f0-9]{40}$/)

  cos.mock.mockImplementationOnce(async () => new Response('invalid image'))
  assert.equal((await request(local + endpoint, { headers })).status, 502)
  cos.mock.mockImplementationOnce(async () => new Response('sensitive response', { status: 403 }))
  const failed = await request(local + endpoint, { headers })
  assert.equal(failed.status, 502)
  assert.doesNotMatch(await failed.text(), /sensitive response|test-secret|q-signature/)
} finally {
  cos.mock.restore()
  server.close()
}
console.log('本地预览、COS 签名请求、来源限制和错误处理检查通过。')
