import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const originalDirectory = process.cwd()
const workspace = await mkdtemp(join(tmpdir(), 'blog-article-images-'))
const bucket = 'https://example-123456789.cos.ap-guangzhou.myqcloud.com'
const custom = 'https://cdn.example.org'
const domains = { bucket, custom }
const relative = '/assets/covers/article-images/图片.webp'
const direct = bucket + encodeURI(relative)
const alias = custom + relative
const block = src => '![示例](' + src + ')'
const body = [block(direct), '::: tip\n' + block(alias) + '\n:::', block('/local.png'),
  block('https://example.net/covers/unrelated.webp'), '```md\n' + block(bucket + '/assets/covers/code.png') + '\n```'].join('\n\n')
const webp = await sharp({ create: { width: 6, height: 3, channels: 3, background: 'green' } }).webp().toBuffer()
const fetch = mock.method(globalThis, 'fetch', async () => new Response(webp))

try {
  process.chdir(workspace)
  await mkdir('app/content/articles', { recursive: true })
  await mkdir('app/content/config/site', { recursive: true })
  await writeFile('app/content/config/site/zh-CN.yaml', JSON.stringify({ coverDomains: domains }))
  const file = 'app/content/articles/a.md'
  await writeFile(file, body)
  Object.assign(process.env, {
    NUXT_COS_BUCKET: 'example-123456789', NUXT_COS_REGION: 'ap-guangzhou',
    NUXT_COS_SECRET_ID: 'test', NUXT_COS_SECRET_KEY: 'secret', NUXT_COS_PUBLIC_BASE_URL: custom + '/assets'
  })
  const { articleImageImports, articleImageSources, articleImageDirectory } = await import('../dev/articleImages.ts')
  assert.deepEqual([...articleImageSources(body, domains)], [[direct, direct], [alias, direct]])
  assert.throws(() => articleImageImports(body, domains), /缺少正文图片缓存/)
  for (const url of [direct + '?q-signature=sensitive', alias + '?q-signature=sensitive',
    bucket + '/assets/covers/%2e%2e/secret.png', bucket + '/assets/covers/a%2fb.png']) {
    assert.throws(() => articleImageSources(block(url), domains), /COS/)
  }

  await import('./optimize-article-images.mjs?fetch')
  assert.equal(fetch.mock.callCount(), 1)
  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(url, direct)
  assert.equal(options.method, 'GET')
  assert.equal(options.redirect, 'error')
  assert.match(options.headers.Authorization, /q-header-list=host&.*q-signature=/)
  const files = await readdir(articleImageDirectory)
  assert.equal(files.length, 1)
  assert.equal((await readFile(join(articleImageDirectory, files[0]))).equals(webp), true)
  assert.equal(await readFile(file, 'utf8'), body)
  const imports = articleImageImports(body, domains)
  assert.match(imports, /\.webp\?url&no-inline/)
  assert.match(imports, /export const images = /)
  assert.doesNotMatch(imports, /q-signature|Authorization|secret|unrelated|code\.png/)

  await writeFile(file, block(bucket + '/outside/covers/other.webp'))
  await assert.rejects(import('./optimize-article-images.mjs?prefix'), /当前 COS 桶/)
  assert.equal(fetch.mock.callCount(), 1)
  await writeFile(file, block(bucket + '/assets/covers/broken.webp'))
  fetch.mock.mockImplementationOnce(async () => new Response('secret', { status: 403 }))
  await assert.rejects(import('./optimize-article-images.mjs?unavailable'), /COS 正文图片读取失败/)
  assert.deepEqual(await readdir(articleImageDirectory), files)

  delete process.env.NUXT_COS_SECRET_ID
  delete process.env.NUXT_COS_SECRET_KEY
  await writeFile(file, body)
  await import('./optimize-article-images.mjs?offline')
  assert.equal(fetch.mock.callCount(), 2)
} finally {
  fetch.mock.restore()
  process.chdir(originalDirectory)
  await rm(workspace, { recursive: true })
}
console.log('正文图片的域名限制、签名读取、离线缓存、去重和永久地址保留检查通过。')
