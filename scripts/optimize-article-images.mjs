import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'
import { parse } from 'yaml'
import sharp from 'sharp'
import { parseFrontmatter } from '../app/utils/markdown.ts'
import { articleImageDirectory, articleImageId, articleImageSources, cachedArticleImage } from '../dev/articleImages.ts'
import { authorization, cosConfig, coverFormat } from '../dev/coverStorage.ts'
import { compressArticleImage } from '../dev/imageCompression.ts'
import { coverMaxBytes, isArticleImageKey } from '../shared/articleCover.ts'

async function download(url) {
  const config = cosConfig()
  if (!config) throw new Error('缺少本地图片缓存，请配置 COS 只读权限，在打包前执行图片同步并保留 app/content/article-images')
  const { host, prefix, id, key } = config
  const base = 'https://' + host + '/' + [...prefix, 'covers'].map(encodeURIComponent).join('/') + '/'
  if (!url.startsWith(base) || !isArticleImageKey(decodeURIComponent(url.slice(base.length)))) {
    throw new Error('正文图片不属于当前 COS 桶的 covers 目录，请检查站点域名和对象前缀')
  }
  const path = decodeURIComponent(new URL(url).pathname)
  const auth = authorization('get', id, key, path, { host })
  // 只向已配置的桶发起签名 GET，拒绝跳转，错误信息不携带请求详情。
  try {
    const response = await fetch(url, {
      method: 'GET', redirect: 'error', headers: { Authorization: auth }, signal: AbortSignal.timeout(30000)
    })
    if (!response.ok || !response.body || Number(response.headers.get('content-length')) > coverMaxBytes) {
      await response.body?.cancel()
      throw new Error()
    }
    const chunks = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.length
      if (size > coverMaxBytes) throw new Error()
      chunks.push(chunk)
    }
    return Buffer.concat(chunks)
  } catch {
    throw new Error('COS 正文图片读取失败，请检查对象、网络和 GetObject 权限')
  }
}

async function syncImages() {
  if (existsSync('.env')) loadEnvFile()
  const content = join(process.cwd(), 'app/content')
  const site = parse(await readFile(join(content, 'config/site/zh-CN.yaml'), 'utf8'))
  const articles = join(content, 'articles')
  const urls = new Set()
  for (const file of await readdir(articles)) {
    if (!file.endsWith('.md')) continue
    const { body } = parseFrontmatter(await readFile(join(articles, file), 'utf8'))
    for (const url of articleImageSources(body, site.coverDomains).values()) urls.add(url)
  }
  if (!urls.size) return
  if (await realpath(content) !== content) throw new Error('内容目录已变更')
  await mkdir(articleImageDirectory, { recursive: true })
  if (await realpath(articleImageDirectory) !== articleImageDirectory) throw new Error('正文图片缓存目录已变更')

  let saved = 0
  for (const url of urls) {
    const existing = cachedArticleImage(url)
    const original = existing ? await readFile(join(articleImageDirectory, existing)) : await download(url)
    const format = coverFormat(original)
    if (!format) throw new Error('正文图片格式无效或超过大小限制 ' + articleImageId(url))
    await sharp(original, { limitInputPixels: 48_000_000 }).metadata()
    if (existing) continue
    // 上传时已经处理过 WebP，不再重复有损编码。其他格式复用正文压缩策略并保留动图。
    const image = format === 'webp' ? { format, bytes: original } : await compressArticleImage(original, format, 'body')
    const file = articleImageId(url) + '.' + (image.format === 'jpeg' ? 'jpg' : image.format)
    await writeFile(join(articleImageDirectory, file), image.bytes, { flag: 'wx' })
    saved++
  }
  console.log(`正文图片共 ${urls.size} 张，新增 ${saved} 张，复用 ${urls.size - saved} 张。`)
}

await syncImages()
