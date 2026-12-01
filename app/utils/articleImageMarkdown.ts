export function readArticleImageBlock(line: string) {
  // 与 Studio 共用图片块格式。带布局的空框也从公开正文和字数统计中跳过。
  const layout = /<!-- studio-image-layout:width=((?:0|[1-9]\d{0,2})(?:\.\d{1,2})?);position=(0|[1-9]\d?|100)(?:;height=([1-9]\d{0,3}))?(?:;x=(-?(?:0|[1-9]\d{0,3}));y=(-?(?:0|[1-9]\d{0,3})))? -->$/.exec(line)
  const body = layout ? line.slice(0, layout.index) : line
  const width = layout ? Number(layout[1]) : null
  const position = layout ? Number(layout[2]) : 50
  const height = layout?.[3] ? Number(layout[3]) : null
  const offsetX = layout?.[4] ? Number(layout[4]) : 0
  const offsetY = layout?.[5] ? Number(layout[5]) : 0
  if (width !== null && (width <= 0 || width > 100 || String(width) !== layout?.[1])) return null
  const slot = /^<!-- studio-image:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(body)?.[1]
  if (slot) return { slot, src: '', alt: '', width, position, height, offsetX, offsetY }
  const match = /^!\[([^\[\]\\]*)\]\((\S+)\)$/.exec(body)
  const src = match?.[2] ?? ''
  if (/[\s()<>"\\\u0000-\u001f\u007f]/.test(src)) return null
  if (!(/^\/(?!\/)./.test(src) || /^https?:\/\//i.test(src) && URL.canParse(src))) return null
  return { slot: '', src, alt: match?.[1] ?? '', width, position, height, offsetX, offsetY }
}

export type ArticleGalleryItem = { id: string; src: string; alt: string }
export type ArticleGallery = { columns: 2 | 3; items: ArticleGalleryItem[]; consumed: number }

/** 仅接受完整的独立图片组，避免把不认识的 Markdown 当成可编辑内容。 */
export function readArticleGalleryBlock(lines: string[], start = 0): ArticleGallery | null {
  const header = /^<!-- studio-gallery:columns=([23]) -->$/.exec(lines[start] ?? '')
  if (!header) return null
  const columns = Number(header[1]) as 2 | 3
  const items: ArticleGalleryItem[] = []
  const ids = new Set<string>()
  for (let i = 0; i < columns; i++) {
    const line = lines[start + 1 + i] ?? ''
    const marker = /<!-- studio-gallery-item:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(line)
    const image = readArticleImageBlock(marker ? line.slice(0, marker.index) : line)
    if (!image || image.width !== null) return null
    const id = image.slot || marker?.[1] || ''
    if (!id || (image.slot && marker) || (!image.slot && !marker) || ids.has(id)) return null
    ids.add(id)
    items.push({ id, src: image.src, alt: image.alt })
  }
  if (lines[start + columns + 1] !== '<!-- /studio-gallery -->') return null
  return { columns, items, consumed: columns + 2 }
}

export function writeArticleGalleryBlock(gallery: Pick<ArticleGallery, 'columns' | 'items'>): string {
  const entries = gallery.items.map(item => item.src
    ? `![${item.alt}](${item.src})<!-- studio-gallery-item:${item.id} -->`
    : `<!-- studio-image:${item.id} -->`)
  return [`<!-- studio-gallery:columns=${gallery.columns} -->`, ...entries, '<!-- /studio-gallery -->'].join('\n')
}

export type ArticleImageText = { side: 'left' | 'right'; item: ArticleGalleryItem; text: string; consumed: number }

/** 图文块用引用行保存文字，因此正文不能意外闭合块标记。 */
export function readArticleImageTextBlock(lines: string[], start = 0): ArticleImageText | null {
  const header = /^<!-- studio-image-text:side=(left|right) -->$/.exec(lines[start] ?? '')
  if (!header) return null
  const line = lines[start + 1] ?? ''
  const marker = /<!-- studio-gallery-item:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(line)
  const image = readArticleImageBlock(marker ? line.slice(0, marker.index) : line)
  if (!image || image.width !== null || (image.slot && marker) || (!image.slot && !marker)) return null
  const id = image.slot || marker?.[1]
  if (!id) return null
  const text: string[] = []
  let index = start + 2
  while (index < lines.length && lines[index] !== '<!-- /studio-image-text -->') {
    const match = /^>(?: (.*))?$/.exec(lines[index] ?? '')
    if (!match) return null
    text.push(match[1] ?? '')
    index++
  }
  if (!text.length || lines[index] !== '<!-- /studio-image-text -->') return null
  return { side: header[1] as 'left' | 'right', item: { id, src: image.src, alt: image.alt }, text: text.join('\n'), consumed: index - start + 1 }
}

export function writeArticleImageTextBlock(block: Pick<ArticleImageText, 'side' | 'item' | 'text'>): string {
  const image = block.item.src ? `![${block.item.alt}](${block.item.src})<!-- studio-gallery-item:${block.item.id} -->` : `<!-- studio-image:${block.item.id} -->`
  const text = block.text.split('\n').map(line => line ? `> ${line}` : '>').join('\n')
  return `<!-- studio-image-text:side=${block.side} -->\n${image}\n${text}\n<!-- /studio-image-text -->`
}

export function stripArticleImageBlocks(body: string) {
  const lines = body.split(/\r?\n/)
  const kept: string[] = []
  for (let i = 0; i < lines.length; i++) {
    if (!(lines[i - 1] ?? '').trim()) {
      const gallery = readArticleGalleryBlock(lines, i)
      if (gallery && !(lines[i + gallery.consumed] ?? '').trim()) { i += gallery.consumed - 1; continue }
      const imageText = readArticleImageTextBlock(lines, i)
      if (imageText && !(lines[i + imageText.consumed] ?? '').trim()) { kept.push(imageText.text); i += imageText.consumed - 1; continue }
    }
    if (!(lines[i - 1] ?? '').trim() && !(lines[i + 1] ?? '').trim() && readArticleImageBlock(lines[i] ?? '')) continue
    kept.push(lines[i] ?? '')
  }
  return kept.join('\n')
}
