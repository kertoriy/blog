<template>
  <div :inert="leaving || cancelling" class="new-article w-full min-w-0">
    <PageToolbar v-if="!ready" floating class="mb-3">
      <NuxtLinkLocale to="/library" class="ui-floating-btn">
        <ArrowLeft :size="14" aria-hidden="true" />{{ t('editor.back') }}
      </NuxtLinkLocale>
    </PageToolbar>

    <!-- 写入异常在长文中也要可见，失败时留在原处，允许继续编辑和复制。 -->
    <div v-if="message" role="alert" class="sticky top-18 z-40 mx-auto mb-3 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-border bg-canvas px-4 py-2 text-sm text-ink-secondary shadow-md max-[52rem]:top-28">
      {{ message }}
      <button v-if="loadFailed || conflict" type="button" class="ui-btn" :disabled="coverBusy" @click="reloadArticle">{{ t('editor.reload') }}</button>
      <button v-else-if="writeFailed" type="button" class="ui-btn" :disabled="saving" @click="flushChanges">{{ t('editor.retry') }}</button>
    </div>
    <p v-if="!ready && !loadFailed" role="status">{{ t('editor.loading') }}</p>
    <!-- 正文和文章信息共享同一份草稿。切换右栏只改变可见区域，保留正文选区、撤销栈和待保存的输入。 -->
    <ArticleDetail
      v-if="ready" :article="currentArticle" editing
      :resolve-heading="sourceMode ? undefined : resolveEditorHeading"
    >
      <template #info>
        <section :aria-label="t('editor.infoStep')" class="flex min-h-0 flex-1 flex-col">
          <div class="@container/fields min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-1">
            <div class="new-fields grid grid-cols-1 gap-4 @xs/fields:grid-cols-2">
              <div class="grid min-w-0 gap-1.5 @xs/fields:col-span-2">
                <label for="article-title"><Type :size="15" aria-hidden="true" />{{ t('editor.title') }}</label>
                <input id="article-title" v-model="form.title" maxlength="160" :placeholder="t('editor.titleHint')">
              </div>
              <div class="grid min-w-0 gap-1.5 @xs/fields:col-span-2">
                <label for="article-summary"><AlignLeft :size="15" aria-hidden="true" />{{ t('editor.summary') }}</label>
                <textarea id="article-summary" v-model="form.summary" rows="2" maxlength="500" :placeholder="t('editor.summaryHint')"
                  class="w-full resize-y rounded-2xl border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted" />
              </div>
              <div class="grid min-w-0 gap-1.5 @xs/fields:col-span-2">
                <label for="article-slug"><Link2 :size="15" aria-hidden="true" />{{ t('editor.slug') }}</label>
                <div class="relative min-w-0">
                  <input id="article-slug" v-model="form.slug" :readonly="slugLocked" maxlength="100" spellcheck="false"
                    :placeholder="t('editor.slugHint')" :title="t(slugLocked ? 'editor.fixedSlug' : 'editor.slugHelp')"
                    :aria-description="t(slugLocked ? 'editor.fixedSlug' : 'editor.slugHelp')">
                  <LockKeyhole v-if="slugLocked" :size="14" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                </div>
              </div>
              <div class="grid min-w-0 gap-1.5">
                <label for="article-date"><CalendarDays :size="15" aria-hidden="true" />{{ t('editor.date') }}</label>
                <input id="article-date" v-model="form.date" type="date">
              </div>
              <div class="grid min-w-0 gap-1.5">
                <label for="article-category"><Folder :size="15" aria-hidden="true" />{{ t('editor.category') }}</label>
                <input id="article-category" v-model="form.category" maxlength="80" :placeholder="t('editor.essay')">
              </div>
              <div class="grid min-w-0 gap-1.5 @xs/fields:col-span-2">
                <label for="article-tags"><Tags :size="15" aria-hidden="true" />{{ t('chart.tags') }}</label>
                <input id="article-tags" v-model="form.tags" maxlength="500" :placeholder="t('editor.tagsHint')">
              </div>
              <div class="grid min-w-0 gap-1.5 @xs/fields:col-span-2">
                <label for="cover-upload"><ImageIcon :size="15" aria-hidden="true" />{{ t('editor.cover') }}</label>
                <ArticleCoverPicker v-model="form.cover" v-model:busy="coverBusy" :title="form.title" :summary="form.summary" />
              </div>
            </div>
          </div>
          <footer class="mt-3 shrink-0 border-t border-border px-1 pt-3">
            <p role="status" class="mb-2 text-xs leading-relaxed text-ink-muted">{{ saveStatus }}</p>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <NuxtLinkLocale :to="backTo" class="ui-btn h-8 px-3 text-xs">
                <ArrowLeft :size="14" aria-hidden="true" />{{ t(slug ? 'article.back' : 'editor.back') }}
              </NuxtLinkLocale>
              <button v-if="canCancel" type="button" class="ui-btn h-8 px-3 text-xs" @click="cancelChanges">
                <RotateCcw :size="14" aria-hidden="true" />{{ t('editor.cancelChanges') }}
              </button>
            </div>
          </footer>
        </section>
      </template>
      <template #assistant>
        <ArticleWritingPanel :title="form.title" :session="assistant" />
      </template>
      <template #actions="{ inPanel, openInfo }">
        <NuxtLinkLocale
          :to="backTo"
          :class="{ 'ui-floating-btn @max-xl/article-overlay:w-8 @max-xl/article-overlay:px-0': !inPanel }"
          :title="t(slug ? 'article.back' : 'editor.back')"
        >
          <ArrowLeft :size="14" aria-hidden="true" />
          <span class="@max-xl/article-overlay:sr-only">{{ t(slug ? 'article.back' : 'editor.back') }}</span>
        </NuxtLinkLocale>
        <button
          type="button" :class="{ 'ui-floating-btn @max-xl/article-overlay:w-8 @max-xl/article-overlay:px-0': !inPanel }"
          :title="t('editor.infoStep')" @click="openInfo"
        >
          <FileText :size="14" aria-hidden="true" />
          <span class="@max-xl/article-overlay:sr-only">{{ t('editor.infoStep') }}</span>
        </button>
      </template>
      <template #tools="{ inRail }">
        <button
          v-if="sourceMode" type="button" class="ui-floating-btn max-w-full @max-sm/article-overlay:px-2"
          :title="t('editor.sourceMode')" @click="toggleSource"
        >
          <CodeXml :size="15" class="shrink-0 @max-xs/article-overlay:hidden" aria-hidden="true" />
          <span class="truncate">{{ t(editingSource ? 'editor.preview' : 'editor.markdown') }}</span>
        </button>
        <ArticleToolbar v-else-if="editor" :label="t('editor.format')" :wrapped="inRail">
          <div class="article-tool-group" role="group" :aria-label="t('editor.paragraphTools')">
            <button type="button" :title="t('editor.paragraph')" :aria-label="t('editor.paragraph')" :aria-pressed="editor.isActive('paragraph')" @click="editor.chain().focus().setParagraph().run()"><Pilcrow :size="16" /></button>
            <button v-for="heading in headings" :key="heading.level" type="button" :title="t('editor.heading', { level: heading.level })" :aria-label="t('editor.heading', { level: heading.level })" :aria-pressed="editor.isActive('heading', { level: heading.level })" @click="editor.chain().focus().toggleHeading({ level: heading.level }).run()">
              <component :is="heading.icon" :size="17" />
            </button>
          </div>
          <div class="article-tool-group" role="group" :aria-label="t('editor.inlineTools')">
            <button type="button" :title="t('editor.bold')" :aria-label="t('editor.bold')" :aria-pressed="editor.isActive('bold')" @click="editor.chain().focus().toggleBold().run()"><Bold :size="16" /></button>
            <button type="button" :title="t('editor.italic')" :aria-label="t('editor.italic')" :aria-pressed="editor.isActive('italic')" @click="editor.chain().focus().toggleItalic().run()"><Italic :size="16" /></button>
            <button type="button" :title="t('editor.strike')" :aria-label="t('editor.strike')" :aria-pressed="editor.isActive('strike')" @click="editor.chain().focus().toggleStrike().run()"><Strikethrough :size="16" /></button>
            <button type="button" :title="t('editor.inlineCode')" :aria-label="t('editor.inlineCode')" :aria-pressed="editor.isActive('code')" @click="editor.chain().focus().toggleCode().run()"><Code :size="16" /></button>
            <button type="button" :title="t('editor.link')" :aria-label="t('editor.link')" :aria-pressed="editor.isActive('link')" @click="editLink"><Link2 :size="16" /></button>
            <button type="button" :title="t('editor.unlink')" :aria-label="t('editor.unlink')" :disabled="!editor.isActive('link')" @click="editor.chain().focus().extendMarkRange('link').unsetLink().run()"><Unlink :size="16" /></button>
          </div>
          <div class="article-tool-group article-block-tools" role="group" :aria-label="t('editor.blockTools')">
            <button type="button" :title="t('editor.bullets')" :aria-label="t('editor.bullets')" :aria-pressed="editor.isActive('bulletList')" @click="editor.chain().focus().toggleBulletList().run()"><List :size="16" /></button>
            <button type="button" :title="t('editor.ordered')" :aria-label="t('editor.ordered')" :aria-pressed="editor.isActive('orderedList')" @click="editor.chain().focus().toggleOrderedList().run()"><ListOrdered :size="16" /></button>
            <button type="button" :title="t('editor.quote')" :aria-label="t('editor.quote')" :aria-pressed="editor.isActive('blockquote')" @click="editor.chain().focus().toggleBlockquote().run()"><Quote :size="16" /></button>
            <button type="button" :title="t('editor.code')" :aria-label="t('editor.code')" :aria-pressed="editor.isActive('codeBlock')" @click="editor.chain().focus().toggleCodeBlock().run()"><CodeXml :size="16" /></button>
            <button type="button" :title="t('editor.rule')" :aria-label="t('editor.rule')" @click="editor.chain().focus().setHorizontalRule().run()"><Minus :size="16" /></button>
          </div>
          <div class="article-tool-group article-history-tools" role="group" :aria-label="t('editor.historyTools')">
            <button type="button" :title="t('editor.undo')" :aria-label="t('editor.undo')" :disabled="!editor.can().undo()" @click="editor.chain().focus().undo().run()"><Undo2 :size="16" /></button>
            <button type="button" :title="t('editor.redo')" :aria-label="t('editor.redo')" :disabled="!editor.can().redo()" @click="editor.chain().focus().redo().run()"><Redo2 :size="16" /></button>
          </div>
        </ArticleToolbar>
      </template>
      <template #status>
        <span
          role="status" :title="saveStatus"
          class="article-save-status pointer-events-auto inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border border-border/85 bg-canvas/85 px-3 text-xs whitespace-nowrap text-ink-muted shadow-xs backdrop-blur-md @max-4xl/article-overlay:w-8 @max-4xl/article-overlay:px-0 @max-sm/article-overlay:sr-only"
        >
          <CircleAlert v-if="writeFailed || conflict" :size="15" class="text-amber-500" aria-hidden="true" />
          <LoaderCircle v-else-if="saving || cancelling" :size="15" class="animate-spin" aria-hidden="true" />
          <FilePenLine v-else-if="dirty || !revision" :size="15" aria-hidden="true" />
          <CircleCheck v-else :size="15" aria-hidden="true" />
          <span class="@max-4xl/article-overlay:sr-only">{{ saveStatus }}</span>
        </span>
        <button
          type="button" class="ui-floating-btn disabled:opacity-50 @max-2xl/article-overlay:w-8 @max-2xl/article-overlay:px-0"
          :title="t('editor.cancelChanges')" :disabled="!canCancel" @click="cancelChanges"
        >
          <RotateCcw :size="14" aria-hidden="true" />
          <span class="@max-2xl/article-overlay:sr-only">{{ t('editor.cancelChanges') }}</span>
        </button>
      </template>
      <template v-if="!sourceMode || editingSource" #body>
        <EditorContent v-if="!sourceMode" :editor="editor" />
        <template v-else>
          <textarea
            id="article-markdown" ref="markdownInput" v-model="body" rows="16"
            class="block min-h-40 w-full resize-y bg-transparent font-mono text-sm leading-loose text-ink"
            :aria-label="t('editor.markdown')"
            :aria-description="t('editor.sourceMode')" @scroll.passive="syncBodyScroll"
            @focus="syncCaret" @select="assistant.syncSelection" @selectionchange="syncCaret" @input="syncCaret" @blur="caret = null"
          />
          <footer class="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border py-2 text-xs text-ink-muted tabular-nums">
            <div class="flex items-center gap-2">
              <span :title="t('article.characters')">{{ t('count.characters', { count: n(currentArticle.wordCount) }) }}</span>
              <span class="border-l border-border-strong pl-2">
                {{ caret ? t('editor.caret', caret) : t('editor.lineCount', lineCount) }}
              </span>
            </div>
            <span class="inline-flex items-center gap-2">
              <span v-if="bodyScroll !== null" class="hidden h-1 w-16 overflow-hidden rounded-full bg-border-strong @sm/blog-content:block" aria-hidden="true">
                <span class="block h-full rounded-full bg-accent" :style="{ width: bodyScroll + '%' }" />
              </span>
              {{ bodyPosition }}
            </span>
          </footer>
        </template>
      </template>
    </ArticleDetail>
  </div>
</template>

<script setup lang="ts">
import { EditorContent, useEditor, type EditorEvents } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import ImageExtension from '@tiptap/extension-image'
import {
  AlignLeft, ArrowLeft, Bold, CalendarDays, CircleAlert, CircleCheck, Code, CodeXml, FilePenLine, FileText, Folder,
  Heading1, Heading2, Heading3, Heading4, Heading5, Heading6, Image as ImageIcon, Italic, Link2, List,
  ListOrdered, LoaderCircle, LockKeyhole, Minus, Pilcrow, Quote, Redo2, RotateCcw, Strikethrough, Tags, Type, Undo2, Unlink
} from 'lucide-vue-next'
import type { RouteLocationNormalized } from 'vue-router'
import { createBlogArticle, getArticleBySlug } from '~/utils/articles'
import { renderMarkdown, type ParsedFrontmatter, type TocHeading } from '~/utils/markdown'

const props = defineProps<{ slug?: string }>()

const { t, n, locale } = useI18n()
const backTo = computed(() => props.slug ? { name: 'library-slug' as const, params: { slug: props.slug } } : '/library')

const headings = [
  { level: 1, icon: Heading1 }, { level: 2, icon: Heading2 }, { level: 3, icon: Heading3 },
  { level: 4, icon: Heading4 }, { level: 5, icon: Heading5 }, { level: 6, icon: Heading6 }
] as const

useSeoMeta({ title: () => t(props.slug ? 'editor.editArticle' : 'library.newArticle') })
const routeBaseName = useRouteBaseName()
const router = useRouter()
const localePath = useLocalePath()
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const form = reactive({ title: '', slug: '', date: today, category: '', tags: '', cover: '', summary: '' })
const body = ref('')
const coverBusy = ref(false)
const message = ref('')
const saving = ref(false)
const cancelling = ref(false)
const leaving = ref(false)
let cancelled = false
const writeFailed = ref(false)
const endpoint = useRuntimeConfig().app.baseURL + 'api/local/articles'
const ready = ref(false)
const loadFailed = ref(false)
const conflict = ref(false)
const revision = ref('')
const sourceMode = ref(false)
const markdownInput = useTemplateRef<HTMLTextAreaElement>('markdownInput')
const editingSource = ref(false)
const lineCount = computed(() => body.value.split(/\r\n?|\n/).length)
const caret = ref<{ line: number, column: number } | null>(null)
const bodyScroll = ref<number | null>(null)
const bodyPosition = computed(() => {
  if (bodyScroll.value === null || bodyScroll.value === 100) return t('editor.bodyEnd')
  if (bodyScroll.value === 0) return t('editor.bodyStart')
  return t('editor.bodyProgress', { percent: bodyScroll.value })
})

function syncCaret() {
  assistant.syncSelection()
  const input = markdownInput.value
  if (!input || document.activeElement !== input) return
  // 按原文换行定位，软换行不另算一行。反向选中时，光标在选区起点。
  const offset = input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd
  const before = input.value.slice(0, offset)
  const column = Array.from(before.slice(before.lastIndexOf('\n') + 1)).length + 1
  caret.value = { line: before.split('\n').length, column }
}

function syncBodyScroll() {
  const input = markdownInput.value
  if (!input) return
  // 页面与原文框各自滚动。仅在确实到达边缘时显示开头或末尾，避免长文四舍五入后误报。
  const range = input.scrollHeight - input.clientHeight
  if (range <= 1) bodyScroll.value = null
  else if (input.scrollTop <= 0) bodyScroll.value = 0
  else if (range - input.scrollTop <= 1) bodyScroll.value = 100
  else bodyScroll.value = Math.max(1, Math.min(99, Math.round(input.scrollTop / range * 100)))
}

watch(markdownInput, (input, _, onCleanup) => {
  caret.value = null
  bodyScroll.value = null
  if (!input) return
  // 拖动文本框改高或窗口变窄引起折行时，滚动范围会变，但不一定触发 scroll。
  const observer = new ResizeObserver(syncBodyScroll)
  observer.observe(input)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })
watch(body, syncBodyScroll, { flush: 'post' })

const originalMeta = shallowRef<ParsedFrontmatter>()
// 进入时的原文仅用于本次撤销。baseline 指向最后一次成功写入的内容，不能随输入提前更新。
let original: { raw: string, signature: string } | undefined
const initialRevision = ref('')
const snapshot = () => JSON.stringify({ form, body: body.value })
const baseline = ref(snapshot())
const dirty = computed(() => ready.value && baseline.value !== snapshot())
const slugLocked = computed(() => Boolean(props.slug || revision.value || saving.value))
const canCancel = computed(() => !cancelling.value && !leaving.value && !coverBusy.value
  && (dirty.value || saving.value || revision.value !== initialRevision.value))
const saveStatus = computed(() => {
  if (conflict.value) return t('editor.fileChanged')
  if (writeFailed.value) return t('editor.failed')
  if (cancelling.value) return t('editor.cancelling')
  if (saving.value) return t('editor.saving')
  if (!revision.value && missingField()) return t('editor.autoSave')
  if (dirty.value) return t('editor.pending')
  return t(revision.value === initialRevision.value ? 'editor.clean' : 'editor.saved')
})

function articleMarkdown(current: EditorEvents['update']['editor']) {
  if (!current.markdown) return current.getMarkdown()
  const doc = current.getJSON()
  // ProseMirror 省略空节点的 content，Markdown 导出器会因此丢掉单独的「# 」。
  // 仅在导出副本中补齐，载入校验和自动写入都走同一条转换路径。
  for (const block of doc.content ?? []) {
    if (block.type === 'heading') block.content ??= []
  }
  return current.markdown.serialize(doc)
}

const editor = useEditor({
  extensions: [StarterKit.configure({ link: { openOnClick: false }, trailingNode: { notAfter: ['heading'] } }),
    ImageExtension.configure({ HTMLAttributes: { class: 'md-image' } }), Markdown],
  content: '',
  contentType: 'markdown',
  editorProps: {
    // 键盘移动选区时给顶部悬浮工具和移动端导航留出空间。
    scrollThreshold: { top: 72, bottom: 12, left: 0, right: 0 },
    scrollMargin: { top: 80, bottom: 24, left: 0, right: 0 },
    attributes: () => ({
      class: 'md-prose',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': t('editor.body'),
      'data-placeholder': t('editor.bodyHint')
    })
  },
  onUpdate: ({ editor: current }) => { body.value = articleMarkdown(current) }
})

const assistant = useArticleAssistant(editor, body, sourceMode, editingSource, markdownInput,
  () => !ready.value || cancelling.value || leaving.value || conflict.value)

// 标签原样保留时不能按逗号拆分，预览和实际保存必须使用同一份数组。
const articleTags = computed(() => {
  const original = originalMeta.value?.tags
  return original && form.tags === original.join(', ')
    ? original
    : form.tags.split(/[,，]/).map(tag => tag.trim()).filter(Boolean)
})
const published = props.slug ? getArticleBySlug(props.slug) : undefined

// 富文本目录直接定位文档节点，避免每次输入都重新渲染整篇 Markdown，也不会因两个标题同名而跳错。
const editorDocument = computed(() => editor.value?.state.doc)
const editorHeadings = computed(() => {
  const entries: TocHeading[] = []
  editorDocument.value?.forEach((node, position) => {
    if (node.type.name !== 'heading') return
    const text = node.textContent.trim()
    if (text) entries.push({ id: String(position), text, level: node.attrs.level })
  })
  return entries
})

function resolveEditorHeading(id: string) {
  const node = editor.value?.view.nodeDOM(Number(id))
  return node instanceof Element ? node : null
}

const currentArticle = computed(() => {
  const meta: ParsedFrontmatter = {
    ...form,
    title: form.title.trim() || t('editor.untitled'),
    slug: form.slug,
    category: form.category.trim() || (props.slug ? '' : '随笔'),
    tags: articleTags.value,
    readTime: originalMeta.value?.readTime ?? '',
    lang: originalMeta.value?.lang ?? 'zh-CN',
    sources: originalMeta.value?.sources ?? []
  }
  // 自定义语法只在预览时交给阅读页的安全渲染器，原文不经过富文本转换。
  const rendered = sourceMode.value && !editingSource.value
    ? renderMarkdown(body.value, { belowTitle: true })
    : { html: '', headings: sourceMode.value ? [] : editorHeadings.value }
  const previews = published?.cover === form.cover ? published.previews : undefined
  return createBlogArticle({ meta, body: body.value, ...rendered }, previews)
})

async function toggleSource() {
  editingSource.value = !editingSource.value
  await nextTick()
  if (editingSource.value) {
    markdownInput.value?.focus({ preventScroll: true })
    markdownInput.value?.scrollIntoView({ block: 'nearest' })
  }
}

function editLink() {
  const current = editor.value
  if (!current) return
  const existing = current.getAttributes('link').href as string | undefined
  const input = window.prompt(t('editor.linkHint'), existing ?? 'https://')
  if (input === null) return
  const href = input.trim()
  if (!href) {
    current.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  // 与正文渲染支持的地址保持一致；无选区时把地址作为链接文字插入。
  if (!/^(?:https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(href)) {
    message.value = t('editor.linkHint')
    return
  }
  if (current.state.selection.empty && !existing) {
    current.chain().focus().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run()
    return
  }
  current.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

watch(locale, () => editor.value?.view.updateState(editor.value.state))

function loadBody(text: string) {
  body.value = text
  editingSource.value = false
  // 图片模板等 Studio 语法不能保证经过 Tiptap 无损往返，遇到差异就保留原文编辑。
  sourceMode.value = true
  try {
    const current = editor.value
    if (!current) return
    // 载入文件不属于用户输入，避免第一次撤销时清空整篇文章。
    current.chain().setContent(text, { contentType: 'markdown', emitUpdate: false }).setMeta('addToHistory', false).run()
    sourceMode.value = articleMarkdown(current).trim() !== text.trim()
  } catch { /* 解析失败时仍可在 Markdown 模式中编辑。 */ }
}

async function loadArticle() {
  ready.value = false
  loadFailed.value = false
  message.value = ''
  if (props.slug) {
    try {
      const data = await $fetch<{
        meta: ParsedFrontmatter, body: string, revision: string, original: NonNullable<typeof original>
      }>(endpoint + '/read', { method: 'POST', body: { slug: props.slug, includeOriginal: true } })
      const { title, slug, date, category, summary, cover, tags } = data.meta
      originalMeta.value = data.meta
      original = data.original
      Object.assign(form, { title, slug, date, category, summary, cover, tags: tags.join(', ') })
      loadBody(data.body)
      revision.value = data.revision
    } catch {
      loadFailed.value = true
      message.value = t('editor.loadError')
      return
    }
  }
  initialRevision.value = revision.value
  baseline.value = snapshot()
  conflict.value = false
  writeFailed.value = false
  ready.value = true
}

function reloadArticle() {
  if (dirty.value && !window.confirm(t('editor.discardReload'))) return
  // 重新从磁盘开始一次编辑，旧的撤销栈不能带回冲突前的内容。
  if (conflict.value) {
    ready.value = false
    if (!props.slug && revision.value) {
      window.location.replace(localePath({ name: 'library-edit-slug', params: { slug: form.slug } }))
    } else window.location.reload()
  } else void loadArticle()
}

function missingField() {
  if (!form.title.trim() || !body.value.trim()) return t('editor.missing')
  if (!props.slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) || form.slug === 'new')) return t('editor.invalidSlug')
  if (!props.slug && !form.date) return t('editor.missingDate')
  return ''
}

let timer: ReturnType<typeof setTimeout> | undefined
let pendingSave: Promise<boolean> | undefined

function reportFailure(error: unknown, restoring = false) {
  const cause = error as { status?: number, data?: { message?: string } }
  // 新建重名时仍可改标识。已有文件发生冲突时停止自动写入，不能用过期内容重试。
  conflict.value = Boolean(revision.value && (cause.status === 409 || cause.status === 404))
  writeFailed.value = !restoring
  message.value = conflict.value ? t('editor.conflict') : restoring ? t('editor.cancelError') : cause.data?.message || t('editor.error')
}

async function saveOnce() {
  const submitted = snapshot()
  saving.value = true
  writeFailed.value = false
  message.value = ''
  try {
    // 新文章第一次写入后立即改用 PUT 和服务端返回的新版本，避免重复创建或覆盖外部修改。
    const result = await $fetch<{ revision: string }>(endpoint, {
      method: revision.value ? 'PUT' : 'POST', retry: 0,
      body: {
        ...form, category: form.category.trim() || (props.slug ? '' : '随笔'),
        tags: articleTags.value, revision: revision.value, body: body.value
      }
    })
    revision.value = result.revision
    baseline.value = submitted
    return true
  } catch (error) {
    reportFailure(error)
    return false
  } finally {
    saving.value = false
    pendingSave = undefined
  }
}

// 自动保存和站内离开共用一条串行写入路径。请求期间仍可以输入，
// 收到响应后只确认当时发出的版本，离开前再补齐后来输入的部分。
async function flushChanges() {
  clearTimeout(timer)
  while (pendingSave || dirty.value) {
    if (cancelled || cancelling.value || conflict.value || coverBusy.value) return false
    if (!pendingSave) {
      const warning = missingField()
      if (warning) {
        message.value = warning
        return false
      }
      pendingSave = saveOnce()
    }
    if (!await pendingSave) return false
  }
  return !cancelling.value
}

watch([form, body, coverBusy], () => {
  clearTimeout(timer)
  if (!ready.value || cancelled || cancelling.value || conflict.value) return
  message.value = ''
  writeFailed.value = false
  // 填写新文章或临时清空正文时不创建空文件，也不把填写过程当成保存失败。
  if (!dirty.value || coverBusy.value || missingField()) return
  timer = setTimeout(flushChanges, 800)
}, { deep: true })

async function cancelChanges() {
  if (!canCancel.value) return
  const prompt = conflict.value ? 'editor.confirmConflict'
    : props.slug ? 'editor.confirmCancel'
    : revision.value || saving.value ? 'editor.confirmRemove' : 'editor.confirmDiscard'
  if (!window.confirm(t(prompt))) return
  clearTimeout(timer)
  cancelling.value = true
  try {
    // 已经发出的请求无法靠取消 fetch 撤销，先等它落盘，再用最新版本号恢复原文或回收新文件。
    await pendingSave
    if (conflict.value && prompt !== 'editor.confirmConflict') return
    if (!conflict.value && revision.value !== initialRevision.value) {
      await $fetch(endpoint, {
        method: props.slug ? 'PATCH' : 'DELETE', retry: 0,
        body: { slug: form.slug, revision: revision.value, ...original }
      })
    }
    cancelled = true
    await router.replace(localePath(props.slug ? { name: 'library-slug', params: { slug: props.slug } } : '/library'))
  } catch (error) {
    reportFailure(error, true)
  } finally {
    cancelling.value = false
  }
}

async function saveBeforeLeave(to: RouteLocationNormalized) {
  if (!ready.value || cancelled) return true
  // 切换语言沿用同一个编辑器，不打断尚未完成的输入或封面上传。
  const sameArticle = props.slug
    ? routeBaseName(to) === 'library-edit-slug' && to.params.slug === props.slug
    : routeBaseName(to) === 'library-new'
  if (sameArticle) return true
  if (coverBusy.value || cancelling.value || conflict.value) return false
  if (!await flushChanges()) return false
  // 目标页加载期间锁住输入，避免点击返回后又输入的文字漏掉。导航被其他守卫取消时解除锁定。
  leaving.value = true
  return true
}

const stopNavigationWatch = router.afterEach((_to, _from, failure) => {
  if (failure) leaving.value = false
})

function saveWhenHidden() {
  if (document.hidden && !cancelled && dirty.value && !missingField()) void flushChanges()
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  // 关闭标签页无法等待异步写入，仅在内容仍有丢失风险时触发浏览器的离开保护。
  if (ready.value && !cancelled && (dirty.value || saving.value || cancelling.value || coverBusy.value)) {
    event.preventDefault()
    if (!missingField()) void flushChanges()
  }
}

onBeforeRouteLeave(saveBeforeLeave)
onBeforeRouteUpdate(saveBeforeLeave)
onMounted(() => {
  void loadArticle()
  document.addEventListener('visibilitychange', saveWhenHidden)
  window.addEventListener('beforeunload', warnBeforeUnload)
})
onBeforeUnmount(() => {
  stopNavigationWatch()
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', saveWhenHidden)
  window.removeEventListener('beforeunload', warnBeforeUnload)
  editor.value?.destroy()
})
</script>

<style>
.new-fields label {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--ui-ink-secondary);
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  transition: color 150ms ease;
}
.new-fields label svg { color: var(--ui-ink-muted); }
.new-fields label:has(+ :focus-within),
.new-fields label:has(+ :focus-within) svg { color: var(--ui-accent-ink); }
.new-fields input {
  width: 100%;
  min-width: 0;
  height: 2.25rem;
  padding: 0 0.75rem;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-control);
  background: var(--ui-surface-subtle);
  color: var(--ui-ink);
  caret-color: var(--ui-accent);
  font-size: 0.875rem;
  text-overflow: ellipsis;
  transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
}
.new-fields input::placeholder { color: var(--ui-ink-muted); }
/* 已有文章的标识可选中复制，长文本在右侧锁图标前截断。 */
.new-fields #article-slug[readonly] { padding-right: 2.5rem; }
.new-fields input:hover { border-color: var(--ui-border-strong); }
.new-article .new-fields :is(input, #article-summary):focus {
  outline: none;
  border-color: var(--ui-accent);
  background: var(--ui-canvas);
  box-shadow: 0 0 0 3px var(--ui-accent-soft);
  text-overflow: clip;
}
@container fields (width < 18rem) {
  .new-fields label { font-size: 0.75rem; }
  .new-fields label svg { display: none; }
  .new-fields input { padding-inline: 0.625rem; }
}
@media (pointer: coarse) {
  .new-fields input { height: 2.5rem; }
}
/* 原文框沿用站点细滚动条，避免聚焦时正文重新折行。 */
.new-article #article-markdown {
  --ui-scrollbar-thumb: var(--ui-scrollbar-thumb-border);
  --ui-scrollbar-thumb-hover: var(--ui-scrollbar-thumb-grip);
}
.new-article #article-markdown:focus { outline: none; }
.new-action { cursor: pointer; border: 1px solid var(--ui-border); border-radius: 999px; padding: 0.55rem 1rem; background: var(--ui-surface); color: var(--ui-ink-secondary); font-size: 0.8125rem; }
.new-action:hover { border-color: var(--ui-border-strong); color: var(--ui-ink); }
.new-action.is-primary { border-color: var(--ui-accent); background: var(--ui-accent); color: white; }
.new-action:disabled { cursor: wait; opacity: 0.6; }
/* 正文边距由共享阅读布局提供，只有空白文档需要额外的可点击书写区域。 */
.new-article .tiptap {
  outline: none;
}
.new-article .tiptap:has(> p:only-child > br.ProseMirror-trailingBreak:only-child) {
  min-height: 12rem;
}
.new-article .tiptap:has(> p:only-child > br.ProseMirror-trailingBreak:only-child)::before {
  float: left;
  height: 0;
  color: var(--ui-ink-muted);
  content: attr(data-placeholder);
  pointer-events: none;
}

/* 阅读页将没有文字的 Markdown 标题视为普通段落。只显示对应的井号，不往正文插入文字或消耗章节序号。 */
.new-article .tiptap :is(h1, h2, h3, h4, h5, h6):has(> br.ProseMirror-trailingBreak:only-child) {
  margin-block: var(--article-paragraph-gap);
  padding: 0;
  border: 0;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  counter-increment: none;
  counter-reset: none;

  &:first-child { margin-block-start: 0; }

  &::before {
    all: unset;
    content: "#";
    pointer-events: none;
  }
  &:is(h2)::before { content: "##"; }
  &:is(h3)::before { content: "###"; }
  &:is(h4)::before { content: "####"; }
  &:is(h5)::before { content: "#####"; }
  &:is(h6)::before { content: "######"; }
}
</style>
