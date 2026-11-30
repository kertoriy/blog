export function readArticleImageBlock(line: string) {
  // 与 Studio 的图片块约定一致，只读取保留的占位标记或安全的公开图片地址。
  const slot = /^<!-- studio-image:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(line)?.[1]
  if (slot) return { slot, src: '', alt: '', width: null, position: 50 }
  const match = line.match(/^!\[([^\[\]\\]*)\]\((\S+)\)(?:<!-- studio-image-layout:width=(\d+);position=(\d+) -->)?$/)
  const src = match?.[2] ?? ''
  if (/[\s()<>"\\\u0000-\u001f\u007f]/.test(src)) return null
  if (!(/^\/(?!\/)./.test(src) || /^https?:\/\//i.test(src) && URL.canParse(src))) return null
  const width = match?.[3] === undefined ? null : Number(match[3])
  const position = match?.[4] === undefined ? 50 : Number(match[4])
  if (width !== null && (width < 10 || width > 100 || position > 100 || String(width) !== match?.[3] || String(position) !== match?.[4])) return null
  return { slot: '', src, alt: match?.[1] ?? '', width, position }
}

export function stripArticleImageBlocks(body: string) {
  return body.split(/\r?\n/).filter((line, index, lines) => {
    if ((lines[index - 1] ?? '').trim() || (lines[index + 1] ?? '').trim()) return true
    return !readArticleImageBlock(line)
  }).join('\n')
}
