export function readArticleImageBlock(line: string) {
  // 与 Studio 的图片块约定一致，只读取保留的占位标记或安全的公开图片地址。
  const slot = /^<!-- studio-image:([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}) -->$/.exec(line)?.[1]
  if (slot) return { slot, src: '', alt: '' }
  const match = line.match(/^!\[([^\[\]\\]*)\]\((\S+)\)$/)
  const src = match?.[2] ?? ''
  if (/[\s()<>"\\\u0000-\u001f\u007f]/.test(src)) return null
  if (!(/^\/(?!\/)./.test(src) || /^https?:\/\//i.test(src) && URL.canParse(src))) return null
  return { slot: '', src, alt: match?.[1] ?? '' }
}

export function stripArticleImageBlocks(body: string) {
  return body.split(/\r?\n/).filter((line, index, lines) => {
    if ((lines[index - 1] ?? '').trim() || (lines[index + 1] ?? '').trim()) return true
    return !readArticleImageBlock(line)
  }).join('\n')
}
