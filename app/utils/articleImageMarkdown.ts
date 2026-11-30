export function readArticleImageBlock(line: string) {
  // 与 Studio 共用图片块格式。带布局的空框也从公开正文和字数统计中跳过。
  const layout = /<!-- studio-image-layout:width=((?:0|[1-9]\d{0,2})(?:\.\d{1,2})?);position=(0|[1-9]\d?|100)(?:;height=([1-9]\d{0,3}))? -->$/.exec(line)
  const body = layout ? line.slice(0, layout.index) : line
  const width = layout ? Number(layout[1]) : null
  const position = layout ? Number(layout[2]) : 50
  const height = layout?.[3] ? Number(layout[3]) : null
  if (width !== null && (width <= 0 || width > 100 || String(width) !== layout?.[1])) return null
  const slot = /^<!-- studio-image:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(body)?.[1]
  if (slot) return { slot, src: '', alt: '', width, position, height }
  const match = /^!\[([^\[\]\\]*)\]\((\S+)\)$/.exec(body)
  const src = match?.[2] ?? ''
  if (/[\s()<>"\\\u0000-\u001f\u007f]/.test(src)) return null
  if (!(/^\/(?!\/)./.test(src) || /^https?:\/\//i.test(src) && URL.canParse(src))) return null
  return { slot: '', src, alt: match?.[1] ?? '', width, position, height }
}

export function stripArticleImageBlocks(body: string) {
  return body.split(/\r?\n/).filter((line, index, lines) => {
    if ((lines[index - 1] ?? '').trim() || (lines[index + 1] ?? '').trim()) return true
    return !readArticleImageBlock(line)
  }).join('\n')
}
