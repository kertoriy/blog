import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bucketCoverAddress, type CoverDomains } from '../shared/articleCover'

const contentRoot = join(process.cwd(), 'app', 'content')
const directory = join(contentRoot, 'cover-previews')

// COS 上传使用不可覆盖的随机对象名。同一对象的自定义域名和桶地址共用预览，文件名不采用用户输入的路径。
function coverKey(bucketUrl: string) {
  return createHash('sha256').update(bucketUrl).digest('hex').slice(0, 24)
}

export async function writeCoverPreviews(bucketUrl: string, bytes: Buffer) {
  const { default: sharp } = await import('sharp')
  const image = sharp(bytes, { limitInputPixels: 48_000_000 })
  const metadata = await image.metadata()
  // 保留动图原有帧和时序，避免把动图悄悄替换成静态首帧。
  if ((metadata.pages ?? 1) > 1) return

  // 创建目录前检查内容根目录，写入时拒绝通过符号链接改写其他位置的文件。
  if (await realpath(contentRoot) !== contentRoot) throw new Error('内容目录已变更')
  await mkdir(directory, { recursive: true })
  if (await realpath(directory) !== directory) throw new Error('封面预览目录已变更')
  const id = coverKey(bucketUrl)
  for (const width of [640, 1920]) {
    const preview = await image.clone().rotate().resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer()
    await writeFile(join(directory, `${id}-${width}.webp`), preview, { flag: 'wx' })
  }
}

// 只导入已被文章引用的本地预览，未发布草稿的封面不进入静态站点。Vite 负责内容哈希和部署前缀。
export function coverPreviewImports(cover: string, domains?: CoverDomains) {
  if (!cover || /[?#\\]/.test(cover)) return ''
  const id = coverKey(bucketCoverAddress(cover, domains) || cover)
  const card = `${id}-640.webp`
  const hero = `${id}-1920.webp`
  if (!existsSync(join(directory, card)) || !existsSync(join(directory, hero))) return ''
  return `import card from '../cover-previews/${card}?url&no-inline'
import hero from '../cover-previews/${hero}?url&no-inline'
export const previews = { card, hero }`
}
