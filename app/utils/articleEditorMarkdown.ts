import { Node, type EditorEvents, type JSONContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import ImageExtension from '@tiptap/extension-image'

type ArticleEditor = EditorEvents['update']['editor']

// 未被富文本支持的块（例如表格、Studio 布局标记）仍可在正文中直接修改。
// 用文本节点保留字符，既不执行其中的 HTML，也不让转换器吞掉注释或转义布局参数。
const ArticleText = Node.create({
  name: 'articleText',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,
  renderHTML: () => ['p', { class: 'whitespace-pre-wrap' }, 0],
  renderMarkdown: node => node.content?.map(child => child.text).join('') ?? ''
})

export const articleEditorExtensions = [
  StarterKit.configure({ link: { openOnClick: false }, trailingNode: { notAfter: ['heading'] } }),
  ImageExtension.configure({ HTMLAttributes: { class: 'md-image' } }),
  ArticleText,
  Markdown
]

function textBlock(text: string): JSONContent {
  return { type: 'articleText', content: [{ type: 'text', text }] }
}

function parseBlock(editor: ArticleEditor, text: string): JSONContent[] {
  try {
    const doc = editor.markdown!.parse(text)
    // 不允许无效节点被 setContent 静默剔除。只在当前块保留文字，其余段落照常使用富文本。
    if (doc.content?.length) {
      editor.schema.nodeFromJSON(doc).check()
      return doc.content
    }
  } catch { /* 未知语法保留在可编辑文本块中。 */ }
  return [textBlock(text)]
}

export function parseEditorBody(editor: ArticleEditor, markdown: string): JSONContent {
  const source = markdown.replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '')
  const content: JSONContent[] = []
  let start = 0
  let cursor = 0
  let literal = false
  // 顶层词法单元能区分段间空行和代码、列表内部的换行。标题会吞掉后续换行，
  // 普通段落则有单独的 space；两种情况都在同一个块边界处理。
  for (const token of editor.markdown!.instance.lexer(source)) {
    const at = source.indexOf(token.raw, cursor)
    if (at < 0) break
    // 引用定义可能不产生词法单元。Studio 图组会拆成多行注释和图片，整组保留才能还原布局。
    literal ||= at !== cursor || token.type === 'table' || token.type === 'html'
      || (token.type !== 'code' && token.raw.includes('<!--'))
    cursor = at + token.raw.length
    const gap = token.raw.match(/(?:\n[ \t]*){2,}$/)?.[0] ?? ''
    if (!gap && cursor < source.length) continue
    const text = source.slice(start, cursor - gap.length)
    if (text) content.push(...(literal ? [textBlock(text)] : parseBlock(editor, text)))
    const lines = gap.split('\n').length - 1
    for (let i = 2; i < lines; i++) content.push({ type: 'paragraph' })
    start = cursor
    literal = false
  }
  if (start < source.length) content.push(textBlock(source.slice(start)))
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

export function serializeEditorBody(editor: ArticleEditor): string {
  const doc = editor.getJSON()
  const blocks: string[] = []
  let extraLines = 0
  for (const [index, node] of (doc.content ?? []).entries()) {
    if (node.type === 'paragraph' && !node.content?.length) {
      extraLines++
      continue
    }
    // 空标题也要写回井号。每个额外空段落只增加一行，避免反复打开后空行成倍增长。
    if (node.type === 'heading') node.content ??= []
    blocks.push('\n'.repeat(extraLines) + editor.markdown!.renderNodeToMarkdown(node, doc, index))
    extraLines = 0
  }
  return blocks.join('\n\n')
}
