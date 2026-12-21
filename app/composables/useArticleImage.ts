import type { Editor } from '@tiptap/vue-3'
import { readArticleImageBlock } from '~/utils/articleImageMarkdown'

export function useArticleImage(editor: Ref<Editor | undefined>, body: Ref<string>, blocked: () => boolean) {
  const version = ref(0)
  // 上传期间若正文变动，原插入位置可能失效，必须重新定位，不能覆盖作者的新输入。
  watch(body, () => { version.value++ }, { flush: 'sync' })

  function capture() {
    const selection = editor.value?.state.selection
    return { version: version.value, imageAt: selection ? (selection.$to.depth ? selection.$to.after(1) : selection.to) : 0 }
  }

  function available(target: { version: number }) {
    return !!editor.value && !blocked() && target.version === version.value
  }

  function insertImage(target: { version: number, imageAt: number }, url: string, description: string) {
    if (!available(target)) return false
    const alt = description.replace(/[\[\]\\\r\n]/g, ' ').trim().slice(0, 160)
    if (!readArticleImageBlock('![' + alt + '](' + url + ')')?.src) return false
    return editor.value?.commands.insertContentAt(target.imageAt, { type: 'image', attrs: { src: url, alt } }) ?? false
  }
  return { capture, available, insertImage }
}
