import { isMap, isScalar, isSeq, parseDocument, stringify } from 'yaml'

// 每种模板的首项都是名称，插入后将光标放在第一个空字符串中。
const linkTemplates = {
  sites: ['- title: ""', '  desc: ""', '  category: ""', '  url: ""', '  logo: ""', '  invertDark: false'],
  friends: ['- name: ""', '  url: ""', '  desc: ""', '  avatar: ""', '  group: ""', '  tag: ""']
}

// 只计算一次编辑的范围和光标位置。遇到未写完的 YAML 时交给作者修正，不能覆盖原文。
export function linkInsertion(source: string, page: keyof typeof linkTemplates) {
  const doc = parseDocument(source)
  if (doc.errors.length) return
  let from = source.length
  let to = from
  let prefix = source && !source.endsWith('\n') ? '\n' : ''
  let indent = '  '

  if (!doc.contents || (isScalar(doc.contents) && doc.contents.value === null && !source.trim())) {
    prefix += 'items:\n'
  } else {
    if (!isMap(doc.contents) || doc.contents.flow) return
    const items = doc.get('items', true)
    if (!isSeq(items) && !(isScalar(items) && items.value === null)) return
    if (!items.range) return
    const [start, end, after] = items.range
    if (isSeq(items) && !items.flow) {
      // 沿用现有短横线的缩进，在列表末尾追加，不移动其他顶层字段或重新序列化已有条目。
      indent = source.slice(source.lastIndexOf('\n', start - 1) + 1, start)
      if (indent.trim()) return
      from = to = end
      // 只补必要的换行。多加空行会改变上一条用 |+ 或 >+ 编写的多行简介。
      prefix = source[end - 1] === '\n' ? '' : '\n'
    } else {
      // 兼容旧的 items: []、行内列表和清空后仅剩的 items:，保留原来的行尾注释。
      from = start
      while (source[from - 1] === ' ') from--
      to = after
      prefix = source.slice(end, after).trimEnd()
      if (prefix.startsWith('#')) prefix = ' ' + prefix
      if (source[from - 1] !== '\n' || prefix) prefix += '\n'
      if (isSeq(items) && items.items.length) {
        items.commentBefore = items.comment = undefined
        prefix += stringify(items, { collectionStyle: 'block' }).trimEnd().replace(/^/gm, indent) + '\n\n'
      }
    }
  }

  const entry = linkTemplates[page].map(line => indent + line).join('\n')
  const anchor = from + prefix.length + entry.indexOf('"') + 1
  return { changes: { from, to, insert: prefix + entry + '\n' }, selection: { anchor } }
}
