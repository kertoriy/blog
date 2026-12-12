import type { Editor } from '@tiptap/vue-3'
import { readArticleImageBlock } from '~/utils/articleImageMarkdown'

export interface AssistantTarget {
  version: number
  selected: boolean
  from: number
  to: number
  imageAt: number
  text: string
}

export function useArticleAssistant(
  editor: Ref<Editor | undefined>, body: Ref<string>, sourceMode: Ref<boolean>,
  editingSource: Ref<boolean>, input: Readonly<Ref<HTMLTextAreaElement | null>>, blocked: () => boolean
) {
  const version = ref(0)
  const rawSelected = ref(false)
  // 自动保存只更新文件版本。建议绑定正文的版本，避免模型等待期间覆盖新输入或写到移动后的选区。
  watch([body, sourceMode], () => { version.value++ }, { flush: 'sync' })
  function syncSelection() {
    rawSelected.value = !!input.value && input.value.selectionStart !== input.value.selectionEnd
  }
  watch(input, syncSelection, { flush: 'post' })
  const selected = computed(() => sourceMode.value
    ? editingSource.value && rawSelected.value
    : !!editor.value && !editor.value.state.selection.empty)

  function capture(): AssistantTarget {
    const current = editor.value
    if (sourceMode.value || !current) {
      const area = editingSource.value ? input.value : null
      const from = area?.selectionStart ?? 0
      const to = area?.selectionEnd ?? from
      return { version: version.value, selected: from !== to, from, to, imageAt: area ? to : body.value.length,
        text: from !== to ? body.value.slice(from, to) : body.value }
    }
    const { selection, doc } = current.state
    const selectedMarkdown = selection.empty ? '' : current.markdown?.serialize({
      type: 'doc', content: selection.content().content.toJSON()
    })
    // 富文本图片作为独立块放在当前顶层段落之后，不拆开列表、代码块，也不删除选中文字。
    return { version: version.value, selected: !selection.empty, from: selection.from, to: selection.to,
      imageAt: selection.$to.depth ? selection.$to.after(1) : selection.to,
      text: selection.empty ? body.value : selectedMarkdown ?? doc.textBetween(selection.from, selection.to, '\n') }
  }

  function available(target: Pick<AssistantTarget, 'version'>) {
    return !blocked() && target.version === version.value
  }

  function replace(target: AssistantTarget, markdown: string) {
    if (!available(target) || !markdown.trim()) return false
    if (sourceMode.value) {
      body.value = target.selected ? body.value.slice(0, target.from) + markdown + body.value.slice(target.to) : markdown
      return true
    }
    const current = editor.value
    if (!current?.markdown) return false
    const doc = current.markdown.parse(markdown)
    // 富文本无法无损表达的 Studio 标记交给原文模式。局部替换遇到此情况保留原稿供作者复制建议。
    if (current.markdown.serialize(doc).trim() !== markdown.trim()) {
      if (target.selected) return false
      sourceMode.value = true
      body.value = markdown
      return true
    }
    if (!target.selected) return current.commands.setContent(doc, { emitUpdate: true })
    const blocks = doc.content ?? []
    const start = current.state.doc.resolve(target.from)
    const end = current.state.doc.resolve(target.to)
    const inline = start.sameParent(end) && start.parent.inlineContent && blocks.length === 1 && blocks[0]?.type === 'paragraph'
    return current.commands.insertContentAt({ from: target.from, to: target.to }, inline ? blocks[0]!.content ?? [] : blocks)
  }

  function insertImage(target: AssistantTarget, url: string, description: string) {
    if (!available(target)) return false
    const alt = description.replace(/[\[\]\\\r\n]/g, ' ').trim().slice(0, 160)
    const markdown = '![' + alt + '](' + url + ')'
    if (!readArticleImageBlock(markdown)?.src) return false
    if (!sourceMode.value) {
      return editor.value?.commands.insertContentAt(target.imageAt, { type: 'image', attrs: { src: url, alt } }) ?? false
    }
    const before = body.value.slice(0, target.imageAt)
    const after = body.value.slice(target.imageAt)
    body.value = before + (before ? '\n\n' : '') + markdown + (after ? '\n\n' : '') + after
    return true
  }
  return { capture, available, replace, insertImage, selected, syncSelection }
}
