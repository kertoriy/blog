import { createError } from 'h3'

const maxInputPixels = 48_000_000
// 封面常用于铺满卡片和头图，优先缩小文件；正文截图保留更高质量以便阅读小字。
const webpOptions = {
  cover: { quality: 78, effort: 6 },
  body: { quality: 84 }
}
// 正文常有长截图，允许更高的纵向分辨率，避免缩小后代码难以辨认。
const imageBounds = {
  cover: { width: 1920, height: 1920 },
  body: { width: 2560, height: 8192 }
}

// libvips 可能只报告 APNG 的第一帧。动画控制块必须出现在第一个图像数据块之前。
function isAnimatedPng(bytes: Buffer) {
  let offset = 8
  while (offset + 12 <= bytes.length) {
    const type = bytes.toString('latin1', offset + 4, offset + 8)
    if (type === 'acTL') return true
    if (type === 'IDAT') return false
    offset += bytes.readUInt32BE(offset) + 12
  }
  return false
}

export async function compressArticleImage(bytes: Buffer, format: string, usage: keyof typeof imageBounds) {
  const { default: sharp } = await import('sharp')
  try {
    const image = sharp(bytes, { limitInputPixels: maxInputPixels })
    const metadata = await image.metadata()
    const animated = (metadata.pages ?? 1) > 1
      || (format === 'png' && isAnimatedPng(bytes))
      || (format === 'avif' && bytes.toString('latin1', 8, 12) === 'avis')
    if (animated) return { bytes, format, animated, hero: undefined }

    const compressed = await image.autoOrient()
      .resize({ ...imageBounds[usage], fit: 'inside', withoutEnlargement: true })
      .webp(webpOptions[usage]).toBuffer()
    const upload = compressed.length < bytes.length ? { bytes: compressed, format: 'webp' } : { bytes, format }
    // 头图和 COS 共用一次编码。上传沿用体积更小的其他格式时，头图仍需提供 WebP。
    const fitsCover = metadata.width <= imageBounds.cover.width && metadata.height <= imageBounds.cover.height
    const preview = upload.format === 'webp' && fitsCover ? upload.bytes : compressed
    const hero = usage === 'cover' ? preview : undefined
    return { ...upload, animated, hero }
  } catch {
    throw createError({ statusCode: 400, message: '图片无法解码或超过 4800 万像素限制' })
  }
}
