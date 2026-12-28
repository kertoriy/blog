import assert from 'node:assert/strict'
import { mock } from 'node:test'
import sharp from 'sharp'
import { uploadCover } from '../dev/coverStorage.ts'
import { compressArticleImage } from '../dev/imageCompression.ts'

const create = (width, height, background) => sharp({ create: { width, height, channels: 4, background } })

// 同一张透明图在封面和正文里使用不同分辨率，均保留宽高比与透明通道。
const png = await create(3200, 800, '#36c8').png({ compressionLevel: 0 }).toBuffer()
for (const [usage, width] of [['cover', 1920], ['body', 2560]]) {
  const result = await compressArticleImage(png, 'png', usage)
  assert.equal(result.format, 'webp')
  assert.ok(result.bytes.length < png.length)
  assert.equal(result.hero, usage === 'cover' ? result.bytes : undefined)
  const meta = await sharp(result.bytes).metadata()
  assert.equal(meta.format, result.format)
  assert.equal(meta.width, width)
  assert.equal(meta.height, width / 4)
  assert.equal(meta.hasAlpha, true)
}

// 手机照片要在写入 WebP 前处理 EXIF 旋转，并且不能放大小图。
const jpeg = await create(500, 300, 'blue').withMetadata({ orientation: 6 }).jpeg().toBuffer()
const rotated = await compressArticleImage(jpeg, 'jpeg', 'body')
const meta = await sharp(rotated.bytes).metadata()
assert.equal(meta.width, 300)
assert.equal(meta.height, 500)
assert.equal(meta.orientation, undefined)

const small = await create(1, 1, 'blue').webp({ lossless: true }).toBuffer()
assert.equal((await compressArticleImage(small, 'webp', 'body')).bytes, small)
assert.equal((await compressArticleImage(small, 'webp', 'cover')).hero, small)

// 动图必须按原始字节上传，保留每一帧和不同的帧间隔。
const frames = await Promise.all(['blue', 'red'].map(color => create(64, 64, color).png().toBuffer()))
for (const format of ['gif', 'webp']) {
  const animation = await sharp(frames, { join: { animated: true } })[format]({ delay: [100, 200] }).toBuffer()
  const result = await compressArticleImage(animation, format, 'cover')
  assert.equal(result.animated, true)
  assert.equal(result.hero, undefined)
  assert.equal(result.bytes, animation)
  assert.equal(result.format, format)
}

// 两帧 1×1 APNG，libvips 只读出第一帧。
const apng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACGFjVEwAAAACAAAAAPONk3AAAAAaZmNUTAAAAAAAAAABAAAAAQAAAAAAAAAAAAEACgAAWn8w0AAAAA1JREFUeJxj+M/A8B8ABQAB/4mZPR0AAAAaZmNUTAAAAAEAAAABAAAAAQAAAAAAAAAAAAEACgAAwQzaBAAAABFmZEFUAAAAAnicY2Bg+P8fAAMCAf/1e6XXAAAAAElFTkSuQmCC',
  'base64'
)
const original = await compressArticleImage(apng, 'png', 'body')
assert.equal(original.animated, true)
assert.equal(original.bytes, apng)

// 声明尺寸为 10000×5000 的 PNG 头应在分配像素内存前遭到拒绝。
const oversized = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAJxAAABOICAYAAAAXV3dIAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64')
await assert.rejects(compressArticleImage(oversized, 'png', 'body'), { statusCode: 400 })
await assert.rejects(compressArticleImage(png.subarray(0, 100), 'png', 'body'), { statusCode: 400 })

// 使用模拟请求，检查 PUT 和返回值都基于实际上传字节。测试不访问 COS 或本地文章。
Object.assign(process.env, {
  NUXT_COS_BUCKET: 'example-123456789', NUXT_COS_REGION: 'ap-guangzhou',
  NUXT_COS_SECRET_ID: 'test', NUXT_COS_SECRET_KEY: 'test', NUXT_COS_PUBLIC_BASE_URL: 'https://cdn.example.org/blog'
})
const put = mock.method(globalThis, 'fetch', async () => new Response())
try {
  for (const [source, format] of [[png, 'webp'], [apng, 'png']]) {
    const result = await uploadCover(source, 'article-images', new AbortController().signal, 'body')
    const [url, request] = put.mock.calls.at(-1).arguments
    assert.ok(url.endsWith('.' + format))
    assert.equal(result.url, 'https://cdn.example.org' + new URL(url).pathname)
    assert.equal(request.method, 'PUT')
    assert.match(request.headers.Authorization, /q-signature=/)
    assert.equal(request.headers['content-type'], 'image/' + format)
    assert.equal(Number(request.headers['content-length']), request.body.byteLength)
    assert.equal(result.originalBytes, source.length)
    assert.equal(result.uploadedBytes, request.body.byteLength)
    assert.equal((await sharp(request.body).metadata()).format, format)
  }
  await assert.rejects(uploadCover(oversized, '', new AbortController().signal, 'body'), { statusCode: 400 })
  assert.equal(put.mock.callCount(), 2)
} finally {
  put.mock.restore()
}
console.log('图片压缩、方向、透明度、动图、像素限制与模拟 COS 上传检查通过。')
