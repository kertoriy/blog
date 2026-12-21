<template>
  <div ref="host" class="local-yaml min-h-0 min-w-0 flex-1" :class="{ 'opacity-70': readonly }" />
</template>

<script setup lang="ts">
import { defaultKeymap, history, historyKeymap, indentWithTab, isolateHistory } from '@codemirror/commands'
import { yaml } from '@codemirror/lang-yaml'
import { HighlightStyle, indentOnInput, indentService, indentUnit, syntaxHighlighting, syntaxTree } from '@codemirror/language'
import { linter, lintKeymap, setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { Compartment, EditorState, Prec, type Range, type Text } from '@codemirror/state'
import { Decoration, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { parseDocument, Schema } from 'yaml'
import { linkInsertion } from '~/utils/linkYaml'
import { sheetScrollKey } from '~/utils/sheetScroll'

const props = defineProps<{ filename: string, initialSource: string, readonly: boolean }>()
const emit = defineEmits<{
  change: [source: string]
}>()
const { t, te } = useI18n()
const host = useTemplateRef<HTMLDivElement>('host')
const attachScroll = inject(sheetScrollKey, null)
let releaseScroll: (() => void) | undefined
const access = new Compartment()
const layout = new Compartment()
let editor: EditorView | undefined
let narrow: MediaQueryList

const colors = HighlightStyle.define([
  { tag: tags.propertyName, class: 'yaml-key' },
  { tag: tags.content, class: 'yaml-value' },
  { tag: tags.string, class: 'yaml-string' },
  { tag: [tags.punctuation, tags.separator, tags.bracket], class: 'yaml-symbol' },
  { tag: tags.comment, class: 'yaml-comment' },
  { tag: [tags.meta, tags.labelName, tags.typeName, tags.keyword], class: 'yaml-meta' }
])

// CodeMirror 将无引号的值统一标记为 Literal。只在可视范围补充分色，沿用 YAML 1.2
// 的数字、布尔值与空值规则，避免把键名、引号或多行正文中的同形文字当成常量。
const scalarTags = new Schema({ schema: 'core' }).tags
const literal = Decoration.mark({ class: 'yaml-literal' })
const literals = EditorView.decorations.of(view => {
  const marks: Range<Decoration>[] = []
  const tree = syntaxTree(view.state)
  for (const { from, to } of view.visibleRanges) {
    tree.iterate({
      from, to,
      enter(node) {
        if (node.name !== 'Literal' || node.node.parent?.name === 'Key') return
        const text = view.state.sliceDoc(node.from, node.to)
        if (scalarTags.some(tag => tag.test?.test(text))) marks.push(literal.range(node.from, node.to))
      }
    })
  }
  return Decoration.set(marks)
})

// 默认 YAML 缩进在空值后与键对齐。只在块映射的冒号后回车时多缩进一级，
// 按键的起始列计算，兼容「- body:」和行尾注释，不误判网址或块字符串内部的冒号。
const nestedIndent = indentService.of((context, pos) => {
  if (context.simulatedBreak !== pos) return
  const line = context.lineAt(pos, -1)
  const tree = syntaxTree(context.state)
  let last = tree.resolveInner(line.from + line.text.trimEnd().length, -1)
  if (last.name === 'Comment') {
    const before = line.text.slice(0, last.from - line.from).trimEnd()
    last = tree.resolveInner(line.from + before.length, -1)
  }
  if (last.name === ':' && last.parent?.parent?.name === 'BlockMapping') {
    return context.column(last.parent.from, -1) + context.unit
  }
})

function position(doc: Text, offset: number) {
  const line = doc.lineAt(offset)
  return { line: line.number, column: Array.from(doc.sliceString(line.from, offset)).length + 1 }
}

// 与保存接口共用 YAML 解析规则。诊断只读本地草稿，缺少结尾字符时标记可落在文末。
function diagnostics(doc: Text): Diagnostic[] {
  const parsed = parseDocument(doc.toString(), { prettyErrors: false })
  return [...parsed.errors, ...parsed.warnings].map(issue => {
    const from = Math.max(0, Math.min(issue.pos[0], doc.length))
    const to = Math.max(from, Math.min(issue.pos[1], doc.length))
    // 解析器也用 BAD_INDENT 报告未闭合的行内集合，优先指出缺少的符号。
    const closing = issue.message.match(/end with a ([\]}])$|Missing closing (["'])quote$/)
    const key = 'pageSource.errors.' + issue.code
    const detail = closing
      ? t('pageSource.missingClose', { symbol: closing[1] ?? closing[2] })
      : te(key) ? t(key) : issue.message
    return {
      from, to, severity: issue.name === 'YAMLParseError' ? 'error' : 'warning',
      message: t('editor.caret', position(doc, from)) + ' · ' + detail
    }
  })
}

function permissions() {
  return [EditorState.readOnly.of(props.readonly), EditorView.editable.of(!props.readonly)]
}
function display() {
  // 手机上隐藏行号，给长链接和正文留出更多输入空间。
  return narrow.matches ? [] : [lineNumbers(), highlightActiveLineGutter()]
}
function syncLayout() {
  editor?.dispatch({ effects: layout.reconfigure(display()) })
}
watch(() => props.readonly, () => editor?.dispatch({ effects: access.reconfigure(permissions()) }))

// 编辑期间主内容的滚动进度由 CodeMirror 接管，切换文件或回到阅读时归还。
function bindScroll() {
  if (editor && !releaseScroll) releaseScroll = attachScroll?.(editor.scrollDOM, editor.contentDOM)
}
function unbindScroll() {
  releaseScroll?.()
  releaseScroll = undefined
}
onActivated(bindScroll)
onDeactivated(unbindScroll)

onMounted(() => {
  narrow = window.matchMedia('(max-width: 40rem)')
  // 只有打开或重新读取文件才创建新文档。切换主题、宽度和只读状态时保留选区与历史。
  editor = new EditorView({
    parent: host.value!,
    doc: props.initialSource,
    extensions: [
      // 将常量标记放在通用值样式的内层，保证布尔值等使用自己的颜色。
      yaml(), syntaxHighlighting(colors), Prec.highest(literals), history(), highlightActiveLine(),
      indentUnit.of('  '), nestedIndent, indentOnInput(), EditorView.lineWrapping,
      keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap, ...lintKeymap]),
      access.of(permissions()), layout.of(display()),
      EditorView.contentAttributes.of({ 'aria-label': props.filename, tabindex: '0' }),
      EditorState.phrases.of({
        Diagnostics: t('pageSource.diagnostics'), 'No diagnostics': t('pageSource.noIssues'), close: t('common.close')
      }),
      linter(view => diagnostics(view.state.doc), { delay: 300, autoPanel: true }),
      EditorView.updateListener.of(({ state, docChanged }) => {
        if (docChanged) emit('change', state.doc.toString())
      })
    ]
  })
  bindScroll()
  // 异步加载期间可能已开始切换文件，锁定时不抢焦点。
  if (!props.readonly) editor.focus()
  narrow.addEventListener('change', syncLayout)
})

onBeforeUnmount(() => {
  unbindScroll()
  narrow.removeEventListener('change', syncLayout)
  editor?.destroy()
  editor = undefined
})

async function format() {
  const view = editor
  if (!view || view.composing) return
  const { doc, selection } = view.state
  const issues = diagnostics(doc)
  const error = issues.find(issue => issue.severity === 'error')
  if (error) {
    view.dispatch(setDiagnostics(view.state, issues), { selection: { anchor: error.from }, scrollIntoView: true })
    view.focus()
    return
  }
  // 仅点击格式化时加载浏览器版 Prettier。格式化作为一次可撤销操作，保留光标且不触发写盘。
  const [{ formatWithCursor }, plugin] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/yaml')])
  const { formatted, cursorOffset } = await formatWithCursor(doc.toString(), {
    parser: 'yaml', plugins: [plugin], cursorOffset: selection.main.head,
    tabWidth: 2, useTabs: false, endOfLine: 'lf', proseWrap: 'preserve'
  })
  // 异步期间编辑器可能已销毁，或输入法刚提交了新文本。过期结果不能覆盖最新草稿。
  if (editor !== view || view.state.doc !== doc) return
  if (formatted !== doc.toString()) {
    view.dispatch({
      changes: { from: 0, to: doc.length, insert: formatted },
      selection: { anchor: Math.max(0, Math.min(cursorOffset, formatted.length)) },
      annotations: isolateHistory.of('full'), scrollIntoView: true
    })
  }
  view.focus()
}

// 目录使用草稿中的字符偏移量，切换文件时忽略超出新文档的旧位置。
function focusAt(anchor: number) {
  if (!editor || !Number.isInteger(anchor) || anchor < 0 || anchor > editor.state.doc.length) return
  editor.dispatch({ selection: { anchor }, effects: EditorView.scrollIntoView(anchor, { y: 'start', yMargin: 16 }) })
  editor.focus()
}

function prependEntry(entry: string) {
  const view = editor
  if (!view || props.readonly || view.composing) return
  // 只替换空列表占位符。已有正文和注释原样保留，整条模板可一次撤销。
  const doc = view.state.doc
  const empty = ['', '[]'].includes(doc.toString().trim())
  view.dispatch({
    changes: { from: 0, to: empty ? doc.length : 0, insert: entry + (empty ? '\n' : '\n\n') },
    selection: { anchor: entry.length },
    annotations: isolateHistory.of('full'), scrollIntoView: true
  })
  view.focus()
}

function addLink(page: 'sites' | 'friends') {
  const view = editor
  if (!view || props.readonly || view.composing) return
  const edit = linkInsertion(view.state.doc.toString(), page)
  if (!edit) return false
  // 插入与光标移动一起提交，让用户可直接填名称，且一次撤销即可恢复原文。
  view.dispatch({ ...edit, annotations: isolateHistory.of('full'), scrollIntoView: true })
  view.focus()
  return true
}

defineExpose({ format, focusAt, prependEntry, addLink, focus: () => editor?.focus() })
</script>

<style>
.local-yaml .cm-editor {
  height: 100%;
  outline: none;
}
.local-yaml .cm-scroller {
  font: inherit;
  overscroll-behavior: contain;
}
/* 桌面使用站点右侧的统一轨道，手机继续显示原生滚动条。 */
@media (width >= 52rem) {
  .local-yaml .cm-scroller {
    scrollbar-width: none;
  }
}
.local-yaml .cm-content {
  padding: 1rem 0;
  caret-color: var(--ui-accent-ink);
}
.local-yaml .cm-line {
  padding: 0 1rem;
}
.local-yaml .cm-content ::selection {
  background: color-mix(in srgb, var(--ui-accent) 26%, transparent);
}
.local-yaml .cm-gutters {
  border-color: var(--ui-border);
  background: var(--ui-surface-subtle);
  color: var(--ui-ink-muted);
  font-size: 0.75rem;
}
.local-yaml .cm-lineNumbers .cm-gutterElement {
  padding: 0 0.75rem;
}
.local-yaml .cm-activeLine,
.local-yaml .cm-activeLineGutter {
  background: color-mix(in srgb, var(--ui-accent) 7%, transparent);
}
.local-yaml .cm-activeLineGutter,
.local-yaml .yaml-key { color: var(--ui-accent-ink); }
.local-yaml .yaml-value { color: light-dark(#096754, #95dfc8); }
.local-yaml .yaml-string { color: light-dark(#1d60af, #8ac6ff); }
.local-yaml .yaml-symbol { color: light-dark(#a33469, #f39cc5); }
.local-yaml .yaml-comment { color: var(--ui-ink-muted); }
.local-yaml .yaml-meta,
.local-yaml .yaml-literal { color: light-dark(#9c4b0b, #ffc181); }
.local-yaml .cm-panels,
.local-yaml .cm-tooltip {
  background: var(--ui-surface-subtle);
  color: var(--ui-ink);
  border-color: var(--ui-border-strong);
  font-size: 0.8125rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.local-yaml .cm-panel.cm-panel-lint ul [aria-selected] {
  color: var(--ui-ink);
  background: var(--ui-accent-soft);
}
.local-yaml .cm-panel-lint li {
  cursor: pointer;
}
</style>
