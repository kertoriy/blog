import { Node, VueNodeViewRenderer, type EditorEvents, type JSONContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import ImageExtension from '@tiptap/extension-image'
import ArticleCalloutView from '~/components/ArticleCalloutView.vue'
import ArticleCodeBlockView from '~/components/ArticleCodeBlockView.vue'
import { calloutFenceFor, isCalloutKind, matchCalloutBlock, type CalloutKind } from '~/utils/articleCallout'

type ArticleEditor = EditorEvents['update']['editor']

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    articleCallout: {
      setCallout: (kind?: CalloutKind, title?: string) => ReturnType
      toggleCallout: (kind?: CalloutKind) => ReturnType
    }
  }
}

const CALLOUT_ENTER_RE = /^:{3,}[ \t]*(info|tip|warning|danger|details)(?:[ \t]+(.+?))?[ \t]*$/i
const CALLOUT_CLOSE_RE = /^:{3,}[ \t]*$/

// Vue / VitePress 风格提示块节点（::: info / tip / warning / danger / details），读写往返无损。
const ArticleCallout = Node.create({
  name: 'articleCallout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      kind: {
        default: 'tip',
        parseHTML: element => {
          const value = element.getAttribute('data-callout')
          return isCalloutKind(value) ? value : 'tip'
        },
        renderHTML: attrs => ({ 'data-callout': attrs.kind })
      },
      title: {
        default: '',
        parseHTML: element => element.getAttribute('data-title') ?? '',
        renderHTML: attrs => (attrs.title ? { 'data-title': attrs.title } : {})
      }
    }
  },

  parseHTML() {
    return [
      { tag: 'div[data-callout]' },
      { tag: 'details[data-callout]' }
    ]
  },

  renderHTML({ node }) {
    const kind = isCalloutKind(node.attrs.kind) ? node.attrs.kind : 'tip'
    return ['div', {
      class: `md-callout md-callout-${kind}`,
      'data-callout': kind,
      ...(node.attrs.title ? { 'data-title': node.attrs.title } : {})
    }, 0]
  },

  addNodeView() {
    return VueNodeViewRenderer(ArticleCalloutView)
  },

  addCommands() {
    return {
      setCallout: (kind: CalloutKind = 'tip', title = '') => ({ state, commands }) => {
        if (state.selection.$from.depth >= 1) {
          for (let d = state.selection.$from.depth; d > 0; d--) {
            if (state.selection.$from.node(d).type.name === this.name) {
              return commands.updateAttributes(this.name, { kind })
            }
          }
        }
        return commands.wrapIn(this.name, { kind, title })
      },
      toggleCallout: (kind: CalloutKind = 'tip') => ({ state, commands }) => {
        for (let d = state.selection.$from.depth; d > 0; d--) {
          const ancestor = state.selection.$from.node(d)
          if (ancestor.type.name === this.name) {
            if (ancestor.attrs.kind === kind) return commands.lift(this.name)
            return commands.updateAttributes(this.name, { kind })
          }
        }
        return commands.wrapIn(this.name, { kind, title: '' })
      }
    }
  },

  addKeyboardShortcuts() {
    return {
      Enter: () => {
        const { state } = this.editor
        const { $from, empty } = state.selection
        if (!empty) return false

        // 在顶层段落输入 `:::tip` 或 `:::warning 自定义标题` 后按回车，直接转换成提示块。
        if ($from.parent.type.name === 'paragraph' && $from.depth === 1) {
          const match = $from.parent.textContent.match(CALLOUT_ENTER_RE)
          if (match) {
            const kind = match[1]!.toLowerCase() as CalloutKind
            const title = (match[2] ?? '').trim()
            const start = $from.before(1)
            const end = $from.after(1)
            const callout = this.type.create({ kind, title }, state.schema.nodes.paragraph!.create())
            return this.editor.chain()
              .command(({ tr }) => {
                tr.replaceWith(start, end, callout)
                return true
              })
              .setTextSelection(start + 2)
              .run()
          }
        }

        // 在提示块内：支持 `:::` 回车结束跳出、`:::类型 标题` 回车就地切换，以及末行空段二次回车跳出。
        for (let d = $from.depth; d > 0; d--) {
          if ($from.node(d).type.name !== this.name) continue
          if ($from.depth !== d + 1 || $from.parent.type.name !== 'paragraph') return false
          const calloutNode = $from.node(d)
          const calloutPos = $from.before(d)
          const lineText = $from.parent.textContent

          // 块内输入 `:::warning 标题` 并回车：就地切换提示块类型与标题，清空该指令行。
          const switchMatch = lineText.match(CALLOUT_ENTER_RE)
          if (switchMatch) {
            const nextKind = switchMatch[1]!.toLowerCase() as CalloutKind
            const nextTitle = (switchMatch[2] ?? '').trim()
            const lineStart = $from.start($from.depth)
            const lineEnd = $from.end($from.depth)
            return this.editor.chain()
              .command(({ tr }) => {
                tr.setNodeMarkup(calloutPos, undefined, {
                  ...calloutNode.attrs,
                  kind: nextKind,
                  title: nextTitle || calloutNode.attrs.title
                })
                tr.delete(lineStart, lineEnd)
                return true
              })
              .setTextSelection(lineStart)
              .run()
          }

          // 块内输入 `:::` 并回车：立即结束提示块并跳到下方正文（对齐 VitePress 书写习惯）。
          if (CALLOUT_CLOSE_RE.test(lineText)) {
            const lineBefore = $from.before($from.depth)
            const lineAfter = $from.after($from.depth)
            const lineStart = $from.start($from.depth)
            const lineEnd = $from.end($from.depth)
            const target = calloutNode.childCount > 1
              ? $from.after(d) - (lineAfter - lineBefore) + 1
              : $from.after(d) - (lineEnd - lineStart) + 1
            return this.editor.chain()
              .command(({ tr }) => {
                if (calloutNode.childCount > 1) {
                  tr.delete(lineBefore, lineAfter)
                  tr.insert(target - 1, state.schema.nodes.paragraph!.create())
                }
                else {
                  tr.delete(lineStart, lineEnd)
                  tr.insert(target - 1, state.schema.nodes.paragraph!.create())
                }
                return true
              })
              .setTextSelection(target)
              .run()
          }

          const isLastChild = $from.index(d) === calloutNode.childCount - 1
          const isEmptyParagraph = $from.parent.content.size === 0
          if (isLastChild && isEmptyParagraph && calloutNode.childCount > 1) {
            const emptyStart = $from.before($from.depth)
            const emptyEnd = $from.after($from.depth)
            const insertPos = $from.after(d) - (emptyEnd - emptyStart)
            return this.editor.chain()
              .command(({ tr }) => {
                tr.delete(emptyStart, emptyEnd)
                tr.insert(insertPos, state.schema.nodes.paragraph!.create())
                return true
              })
              .setTextSelection(insertPos + 1)
              .run()
          }
          return this.editor.commands.splitBlock()
        }
        return false
      },
      Backspace: () => {
        const { state } = this.editor
        const { $from, empty } = state.selection
        if (!empty || $from.parentOffset !== 0) return false

        // 1. 光标位于提示块第一行开头：空块直接删除，有内容则拆掉提示块外壳还原为普通段落。
        for (let d = $from.depth; d > 0; d--) {
          if ($from.node(d).type.name !== this.name) continue
          if ($from.depth !== d + 1 || !$from.parent.isTextblock) return false
          const calloutNode = $from.node(d)
          if ($from.index(d) !== 0) return false
          const calloutPos = $from.before(d)
          const calloutEnd = $from.after(d)
          const isSingleEmpty = calloutNode.childCount === 1
            && $from.parent.type.name === 'paragraph'
            && $from.parent.content.size === 0

          if (isSingleEmpty && state.doc.childCount > 1) {
            return this.editor.chain()
              .command(({ tr }) => {
                tr.delete(calloutPos, calloutEnd)
                return true
              })
              .setTextSelection(Math.max(1, calloutPos - 1))
              .run()
          }

          return this.editor.chain()
            .command(({ tr }) => {
              tr.replaceWith(calloutPos, calloutEnd, calloutNode.content)
              return true
            })
            .setTextSelection(calloutPos + 1)
            .run()
        }

        // 2. 光标位于提示块紧邻的下一行开头：若上方提示块为空，直接删掉该空提示块。
        if ($from.depth === 1 && $from.index(0) > 0) {
          const prevNode = state.doc.child($from.index(0) - 1)
          const isEmptyCallout = prevNode.type.name === this.name
            && prevNode.childCount === 1
            && prevNode.firstChild?.type.name === 'paragraph'
            && prevNode.firstChild.content.size === 0
          if (isEmptyCallout) {
            const prevEnd = $from.before(1)
            const prevStart = prevEnd - prevNode.nodeSize
            return this.editor.chain()
              .command(({ tr }) => {
                tr.delete(prevStart, prevEnd)
                return true
              })
              .setTextSelection(prevStart + 1)
              .run()
          }
        }
        return false
      }
    }
  },

  markdownTokenName: 'articleCallout',

  markdownTokenizer: {
    name: 'articleCallout',
    level: 'block',
    start: (src: string) => {
      const match = src.match(/^:{3,}[ \t]+(?:info|tip|warning|danger|details)(?:[ \t]+.*)?$/im)
      return match?.index ?? -1
    },
    tokenize(src: string, _tokens, lexer) {
      const parsed = matchCalloutBlock(src)
      if (!parsed) return undefined
      return {
        type: 'articleCallout',
        raw: parsed.raw,
        kind: parsed.kind,
        title: parsed.title,
        tokens: parsed.body ? lexer.blockTokens(parsed.body) : []
      }
    }
  },

  parseMarkdown(token, helpers) {
    const kind = isCalloutKind(token.kind) ? token.kind : 'tip'
    const title = typeof token.title === 'string' ? token.title : ''
    const children = helpers.parseChildren(token.tokens ?? [])
    return helpers.createNode(
      'articleCallout',
      { kind, title },
      children.length ? children : [{ type: 'paragraph' }]
    )
  },

  renderMarkdown(node, helpers) {
    const kind = isCalloutKind(node.attrs?.kind) ? node.attrs.kind : 'tip'
    const title = typeof node.attrs?.title === 'string' ? node.attrs.title.replace(/[\r\n]+/g, ' ').trim() : ''
    const inner = helpers.renderChildren(node.content ?? [], '\n\n').trim()
    const fence = calloutFenceFor(inner)
    const header = title ? `${fence} ${kind} ${title}` : `${fence} ${kind}`
    return inner ? `${header}\n${inner}\n${fence}` : `${header}\n\n${fence}`
  }
})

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

// 复用 StarterKit 原生 CodeBlock 的输入规则与 Markdown 往返，只替换视图层为 macOS 终端组件。
const starterCodeBlock = StarterKit.config.addExtensions?.call({ options: {} } as never)
  ?.find(ext => ext.name === 'codeBlock') as typeof Node | undefined

const ArticleCodeBlock = starterCodeBlock
  ? starterCodeBlock.extend({
      addNodeView() {
        return VueNodeViewRenderer(ArticleCodeBlockView)
      }
    })
  : null

const baseExtensions = [
  StarterKit.configure({
    codeBlock: ArticleCodeBlock ? false : undefined,
    link: { openOnClick: false },
    trailingNode: { notAfter: ['heading'] }
  }),
  ...(ArticleCodeBlock ? [ArticleCodeBlock] : []),
  ArticleCallout,
  ArticleText,
  Markdown
]

export function articleEditorExtensions(resolveImage?: (src: string) => string) {
  const image = ImageExtension.configure({ HTMLAttributes: { class: 'md-image' } })
  if (!resolveImage) return [...baseExtensions, image]

  // 仅 NodeView 使用本机预览地址，保留文档属性和剪贴板 HTML 中的永久地址。
  const previewImage = image.extend({
    addNodeView() {
      return ({ HTMLAttributes }) => {
        const dom = document.createElement('img')
        dom.className = 'md-image'
        for (const name of ['alt', 'title', 'width', 'height']) {
          if (HTMLAttributes[name] != null) dom.setAttribute(name, HTMLAttributes[name])
        }
        const src = HTMLAttributes.src
        if (src) {
          const preview = resolveImage(src)
          if (preview !== src) dom.onerror = () => { dom.onerror = null; dom.src = src }
          dom.src = preview
        }
        return { dom, destroy() { dom.onerror = null } }
      }
    }
  })
  return [...baseExtensions, previewImage]
}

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
