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
      :resolve-heading="resolveEditorHeading"
    >
      <template #info>
        <section :aria-label="t('editor.infoStep')" class="flex min-h-0 flex-1 flex-col">
          <div class="@container/fields min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-1">
            <div class="new-fields grid grid-cols-1 gap-3.5">
              <ArticleCoverPicker v-model="form.cover" v-model:busy="coverBusy" :title="form.title" :summary="form.summary" />
              <div class="grid min-w-0 gap-1.5">
                <div class="ui-tag article-field-heading">
                  <label for="article-title"><Type :size="15" aria-hidden="true" />{{ t('editor.title') }}</label>
                </div>
                <input id="article-title" v-model="form.title" maxlength="160" :placeholder="t('editor.titleHint')">
              </div>
              <div class="grid min-w-0 gap-1.5">
                <div class="ui-tag article-field-heading">
                  <label for="article-summary"><AlignLeft :size="15" aria-hidden="true" />{{ t('editor.summary') }}</label>
                </div>
                <textarea id="article-summary" v-model="form.summary" rows="2" maxlength="500" :placeholder="t('editor.summaryHint')"
                  class="w-full resize-y rounded-2xl border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted" />
              </div>
              <div class="grid min-w-0 gap-1.5">
                <div class="ui-tag article-field-heading">
                  <label for="article-filename"><FileText :size="15" aria-hidden="true" />{{ t('editor.filename') }}</label>
                </div>
                <div class="relative min-w-0">
                  <input id="article-filename" :value="filename" readonly spellcheck="false"
                    :title="`${filename} · ${filenameHint}`" :aria-description="filenameHint">
                  <LockKeyhole :size="14" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                </div>
              </div>
              <div role="group" aria-labelledby="article-date-label" class="grid min-w-0 gap-1.5">
                <div id="article-date-label" class="ui-tag article-field-heading">
                  <CalendarDays :size="15" aria-hidden="true" />{{ t('editor.date') }}
                </div>
                <div class="article-date-parts grid min-w-0 grid-cols-[1.35fr_1fr_1fr] gap-2 @max-xs/fields:gap-1.5">
                  <label v-for="(part, index) in dateParts" :key="part.key" class="relative min-w-0 text-ink-muted focus-within:text-accent-ink">
                    <input type="text" inputmode="numeric" autocomplete="off" class="text-center tabular-nums"
                      :placeholder="part.hint" :maxlength="part.hint.length" :aria-label="t('editor.dateParts.' + part.key)"
                      :aria-invalid="showDateError" :aria-describedby="showDateError ? 'article-date-error' : undefined"
                      :value="dateValues[index]" @focus="selectDatePart" @input="editDatePart(index, $event)"
                      @blur="finishDateInput" @keydown.enter.prevent="finishDateInput">
                    <span aria-hidden="true" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs @max-xs/fields:right-2">
                      {{ t('editor.dateParts.' + part.key).slice(0, 1) }}
                    </span>
                  </label>
                </div>
                <p v-if="showDateError" id="article-date-error" role="status" class="m-0 text-xs text-amber-600">{{ dateError }}</p>
              </div>
              <div class="grid min-w-0 gap-1.5">
                <!-- 添加按钮排在标题右侧，键盘仍可从输入框按 Tab 到达按钮。 -->
                <div class="grid min-w-0 grid-cols-[1fr_auto] items-center gap-1.5">
                  <div class="ui-tag article-field-heading">
                    <label for="article-tags"><Tags :size="15" aria-hidden="true" />{{ t('chart.tags') }}</label>
                  </div>
                  <input id="article-tags" v-model="tagInput" class="col-span-2 row-start-2 min-w-0" maxlength="50" :placeholder="t('editor.tagsHint')"
                    @keydown.enter.prevent="addTag">
                  <button type="button" class="ui-btn col-start-2 row-start-1 h-7 rounded-[10px] border-border px-2.5 text-xs shadow-none enabled:hover:text-accent-ink disabled:cursor-default disabled:opacity-50"
                    :disabled="!tagInput.trim()" @click="addTag">{{ t('editor.addTag') }}</button>
                </div>
                <p v-if="tagError" role="alert" class="m-0 text-xs text-amber-600">{{ tagError }}</p>
                <div v-if="form.tags.length" class="flex flex-wrap gap-2 pt-1">
                  <span v-for="(tag, index) in form.tags" :key="index" class="inline-flex min-w-0 items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary">
                    <span class="break-all">{{ tag }}</span>
                    <button type="button" class="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-accent-soft hover:text-accent-ink"
                      :aria-label="t('editor.removeTag', { tag })" @click="removeTag(index)"><X :size="13" aria-hidden="true" /></button>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </template>
      <template #editBack>
        <NuxtLinkLocale :to="backTo" class="ui-btn size-8 shrink-0 px-0 @xs/edit-card:size-9"
          :title="t(slug ? 'article.back' : 'editor.back')" :aria-label="t(slug ? 'article.back' : 'editor.back')">
          <ArrowLeft :size="17" aria-hidden="true" />
        </NuxtLinkLocale>
      </template>
      <template #editActions="{ floating }">
        <div class="pointer-events-auto flex shrink-0 items-center justify-end gap-1 @xs/edit-card:gap-2">
          <button type="button" class="size-8 px-0 disabled:cursor-default disabled:opacity-50 @xs/edit-card:size-9"
            :class="floating ? 'ui-floating-btn' : 'ui-btn'"
            :title="t('editor.cancelChanges')" :aria-label="t('editor.cancelChanges')" :disabled="!canCancel" @click="cancelChanges">
            <RotateCcw :size="16" aria-hidden="true" />
          </button>
          <button type="button" class="ui-btn-primary size-8 px-0 disabled:cursor-default disabled:opacity-50 @xs/edit-card:size-9"
            :title="[t('pageSource.save') + ' (Ctrl+S / ⌘S)', saveStatus].filter(Boolean).join(' · ')"
            :aria-label="t('pageSource.save')" aria-keyshortcuts="Control+s Meta+s"
            :disabled="!canSave" :aria-busy="saving" @click="flushChanges">
            <LoaderCircle v-if="saving" :size="17" class="motion-safe:animate-spin" aria-hidden="true" />
            <Save v-else :size="17" aria-hidden="true" />
          </button>
          <span v-if="!floating" role="status" class="sr-only">{{ saveStatus }}</span>
        </div>
      </template>
      <template #assistant>
        <ArticleImagePanel :session="imageSession" />
      </template>
      <template #actions="{ openInfo }">
        <NuxtLinkLocale
          :to="backTo"
          class="ui-floating-btn @max-xl/article-overlay:w-8 @max-xl/article-overlay:px-0"
          :title="t(slug ? 'article.back' : 'editor.back')"
        >
          <ArrowLeft :size="14" aria-hidden="true" />
          <span class="@max-xl/article-overlay:sr-only">{{ t(slug ? 'article.back' : 'editor.back') }}</span>
        </NuxtLinkLocale>
        <button
          type="button" class="ui-floating-btn @max-xl/article-overlay:w-8 @max-xl/article-overlay:px-0"
          :title="t('editor.infoStep')" @click="openInfo"
        >
          <FileText :size="14" aria-hidden="true" />
          <span class="@max-xl/article-overlay:sr-only">{{ t('editor.infoStep') }}</span>
        </button>
      </template>
      <template #tools="{ wrapped, inRail }">
        <ArticleToolbar v-if="editor" :label="t('editor.format')" :wrapped="wrapped" :in-rail="inRail">
          <div class="article-tool-group" role="group" :aria-label="t('editor.paragraphTools')">
            <!-- 窄屏第一屏放不下七个段落工具，保留一个可见入口，避免逐个横滑寻找深层标题。 -->
            <div v-if="!inRail" class="article-tool-item @2xl/article-overlay:hidden">
              <button type="button" class="article-heading-trigger" :popovertarget="headingMenuId" aria-haspopup="dialog"
                :title="t('editor.paragraphTools')" :aria-label="t('editor.paragraphTools')" :aria-pressed="!!activeHeading">
                <span class="flex items-center">
                  <component :is="activeHeading?.icon ?? Heading" :size="18" aria-hidden="true" />
                  <ChevronDown :size="13" aria-hidden="true" />
                </span>
              </button>
            </div>
            <div class="article-tool-item @max-2xl/article-overlay:hidden">
              <button type="button" :title="t('editor.paragraph')" :aria-label="t('editor.paragraph')" :aria-pressed="editor.isActive('paragraph')" @click="editor.chain().focus().setParagraph().run()"><Pilcrow :size="16" /></button>
            </div>
            <div v-for="heading in headings" :key="heading.level" class="article-tool-item @max-2xl/article-overlay:hidden">
              <button type="button" :title="t('editor.heading', { level: heading.level })" :aria-label="t('editor.heading', { level: heading.level })" :aria-pressed="editor.isActive('heading', { level: heading.level })" @click="editor.chain().focus().toggleHeading({ level: heading.level }).run()">
                <component :is="heading.icon" :size="17" />
              </button>
            </div>
          </div>
          <div class="article-tool-group" role="group" :aria-label="t('editor.inlineTools')">
            <div class="article-tool-item">
              <button type="button" :title="t('editor.bold')" :aria-label="t('editor.bold')" :aria-pressed="editor.isActive('bold')" @click="editor.chain().focus().toggleBold().run()"><Bold :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.italic')" :aria-label="t('editor.italic')" :aria-pressed="editor.isActive('italic')" @click="editor.chain().focus().toggleItalic().run()"><Italic :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.strike')" :aria-label="t('editor.strike')" :aria-pressed="editor.isActive('strike')" @click="editor.chain().focus().toggleStrike().run()"><Strikethrough :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.inlineCode')" :aria-label="t('editor.inlineCode')" :aria-pressed="editor.isActive('code')" @click="editor.chain().focus().toggleCode().run()"><Code :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.link')" :aria-label="t('editor.link')" :aria-pressed="editor.isActive('link')" @click="editLink"><Link2 :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.unlink')" :aria-label="t('editor.unlink')" :disabled="!editor.isActive('link')" @click="editor.chain().focus().extendMarkRange('link').unsetLink().run()"><Unlink :size="16" /></button>
            </div>
          </div>
          <div class="article-tool-group" role="group" :aria-label="t('editor.blockTools')">
            <div class="article-tool-item">
              <button type="button" :title="t('editor.bullets')" :aria-label="t('editor.bullets')" :aria-pressed="editor.isActive('bulletList')" @click="editor.chain().focus().toggleBulletList().run()"><List :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.ordered')" :aria-label="t('editor.ordered')" :aria-pressed="editor.isActive('orderedList')" @click="editor.chain().focus().toggleOrderedList().run()"><ListOrdered :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.quote')" :aria-label="t('editor.quote')" :aria-pressed="editor.isActive('blockquote')" @click="editor.chain().focus().toggleBlockquote().run()"><Quote :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.code')" :aria-label="t('editor.code')" :aria-pressed="editor.isActive('codeBlock')" @click="editor.chain().focus().toggleCodeBlock().run()"><CodeXml :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.rule')" :aria-label="t('editor.rule')" @click="editor.chain().focus().setHorizontalRule().run()"><Minus :size="16" /></button>
            </div>
          </div>
          <div class="article-tool-group" role="group" :aria-label="t('editor.historyTools')">
            <div class="article-tool-item">
              <button type="button" :title="t('editor.undo')" :aria-label="t('editor.undo')" :disabled="!editor.can().undo()" @click="editor.chain().focus().undo().run()"><Undo2 :size="16" /></button>
            </div>
            <div class="article-tool-item">
              <button type="button" :title="t('editor.redo')" :aria-label="t('editor.redo')" :disabled="!editor.can().redo()" @click="editor.chain().focus().redo().run()"><Redo2 :size="16" /></button>
            </div>
          </div>
        </ArticleToolbar>
        <div v-if="editor && !inRail" :id="headingMenuId" ref="headingMenu" popover="auto" role="dialog"
          :aria-label="t('editor.paragraphTools')" class="article-heading-menu pointer-events-auto m-auto w-64 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-card border border-border bg-canvas p-2 text-sm text-ink" @mousedown.prevent>
          <div class="grid grid-cols-2 gap-1">
            <button type="button" class="col-span-2" :aria-pressed="editor.isActive('paragraph')" @click="chooseBlock()">
              <Pilcrow :size="17" aria-hidden="true" />{{ t('editor.paragraph') }}
            </button>
            <button v-for="heading in headings" :key="heading.level" type="button"
              :aria-pressed="activeHeading?.level === heading.level" @click="chooseBlock(heading.level)">
              <component :is="heading.icon" :size="18" aria-hidden="true" />{{ t('editor.heading', { level: heading.level }) }}
            </button>
          </div>
        </div>
      </template>
      <template #status>
        <span
          v-if="saveStatus" role="status" :title="saveStatus"
          class="article-save-status pointer-events-auto inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border border-border/85 bg-canvas/85 px-3 text-xs whitespace-nowrap text-ink-muted shadow-xs backdrop-blur-md @max-4xl/article-overlay:w-8 @max-4xl/article-overlay:px-0 @max-sm/article-overlay:sr-only"
        >
          <CircleAlert v-if="writeFailed || conflict" :size="15" class="text-amber-500" aria-hidden="true" />
          <LoaderCircle v-else-if="saving || cancelling" :size="15" class="animate-spin" aria-hidden="true" />
          <FilePenLine v-else-if="dirty || !revision" :size="15" aria-hidden="true" />
          <CircleCheck v-else :size="15" aria-hidden="true" />
          <span class="@max-4xl/article-overlay:sr-only">{{ saveStatus }}</span>
        </span>
      </template>
      <template #body>
        <EditorContent :editor="editor" />
      </template>
    </ArticleDetail>
  </div>
</template>

<script setup lang="ts">
import { Selection } from '@tiptap/extensions'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import {
  AlignLeft, ArrowLeft, Bold, CalendarDays, ChevronDown, CircleAlert, CircleCheck, Code, CodeXml, FilePenLine, FileText, Heading,
  Heading1, Heading2, Heading3, Heading4, Heading5, Heading6, Italic, Link2, List,
  ListOrdered, LoaderCircle, LockKeyhole, Minus, Pilcrow, Quote, Redo2, RotateCcw, Save, Strikethrough, Tags, Type, Undo2, Unlink, X
} from 'lucide-vue-next'
import type { RouteLocationNormalized } from 'vue-router'
import { isArticleDate, padArticleDate } from '#shared/articleDate'
import { useArticleImage } from '~/composables/useArticleImage'
import { createBlogArticle, getArticleBySlug } from '~/utils/articles'
import type { ParsedFrontmatter, TocHeading } from '~/utils/markdown'
import { articleEditorExtensions, parseEditorBody, serializeEditorBody } from '~/utils/articleEditorMarkdown'

const props = defineProps<{ slug?: string }>()

const { t, locale } = useI18n()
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
const form = reactive({ title: '', slug: '', date: today, tags: [] as string[], cover: '', summary: '' })
const tagInput = ref('')
const tagError = ref('')
watch(tagInput, () => { tagError.value = '' }, { flush: 'sync' })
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
// 只有首次创建前才按命名规则预览。已保存的文件名由服务端确认，不写入 Frontmatter 或参与草稿比较。
const savedFilename = ref('')
const filename = computed(() => savedFilename.value || `${form.slug}.md`)
const filenameHint = computed(() => t(savedFilename.value ? 'editor.fixedFilename' : 'editor.autoFilename'))
const originalMeta = shallowRef<ParsedFrontmatter>()
const dateParts = [
  { key: 'year', hint: 'YYYY' }, { key: 'month', hint: 'MM' }, { key: 'day', hint: 'DD' }
]
const dateValues = computed(() => form.date.split('-'))
const editingDate = ref(false)
const dateError = computed(() => {
  if (!form.date) return props.slug && !originalMeta.value?.date ? '' : t('editor.missingDate')
  return isArticleDate(form.date) ? '' : t('editor.invalidDate')
})
const showDateError = computed(() => !editingDate.value && !!dateError.value)
// 三个框共用草稿日期，缺项也要计入未保存修改。正文只显示最近一次有效日期。
const previewDate = computed<string>(previous => dateError.value ? previous ?? '' : form.date)

// 已有日期通常占满输入位数，点击或 Tab 切入时选中原值，便于直接键入替换。
function selectDatePart(event: FocusEvent) {
  const input = event.target as HTMLInputElement
  input.select()
}

function editDatePart(index: number, event: Event) {
  editingDate.value = true
  const input = event.target as HTMLInputElement
  const parts = dateParts.map((_, i) => dateValues.value[i] ?? '')
  // 兼容中文输入法的全角数字，剔除非数字时同步清理输入框里的字符。
  const value = input.value.normalize('NFKC').replace(/\D/g, '').slice(0, input.maxLength)
  if (input.value !== value) input.value = value
  parts[index] = value
  form.date = parts.some(Boolean) ? parts.join('-') : ''
}

function finishDateInput() {
  editingDate.value = false
  form.date = padArticleDate(form.date)
}

// 进入时的原文仅用于本次撤销。baseline 指向最后一次成功写入的内容，不能随输入提前更新。
let original: { raw: string, signature: string } | undefined
const initialRevision = ref('')
const snapshot = () => JSON.stringify({ form, body: body.value })
const baseline = ref(snapshot())
const dirty = computed(() => ready.value && baseline.value !== snapshot())
// 按钮只提交未落盘的修改，与快捷键和自动保存共用串行队列，避免重复写入或覆盖外部修改。
const canSave = computed(() => dirty.value && !saving.value && !cancelling.value && !leaving.value && !coverBusy.value && !conflict.value)
const canCancel = computed(() => !cancelling.value && !leaving.value && !coverBusy.value
  && (dirty.value || saving.value || revision.value !== initialRevision.value))
const saveStatus = computed(() => {
  if (conflict.value) return t('editor.fileChanged')
  if (writeFailed.value) return t('editor.failed')
  if (cancelling.value) return t('editor.cancelling')
  if (saving.value) return t('editor.saving')
  if (!revision.value && missingField()) return t('editor.autoSave')
  if (dirty.value) return t('editor.pending')
  return ''
})

// 已有文章和新文章共用同一个可编辑正文，Markdown 只用于文件读写。
const editor = useEditor({
  // 焦点移到配图面板时保留选区高亮，便于确认插入位置。
  extensions: [...articleEditorExtensions, Selection.configure({ className: 'article-selection' })],
  content: '',
  contentType: 'markdown',
  editorProps: {
    handleDOMEvents: {
      mousedown(view, event) {
        if (event.button !== 0 || !view.editable || view.hasFocus() || view.state.selection.empty) return false
        // 回到正文时先定位光标，避免首次点击恢复旧选区，或拖选时移走旧文字。Shift 扩选保留原锚点。
        const point = view.posAtCoords({ left: event.clientX, top: event.clientY })
        if (point && !event.shiftKey) editor.value?.commands.setTextSelection(point.pos)
        view.focus()
        return false
      }
    },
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
  onUpdate: ({ editor: current }) => { body.value = serializeEditorBody(current) }
})

const imageSession = useArticleImage(editor, body,
  () => !ready.value || cancelling.value || leaving.value || conflict.value)

const headingMenuId = useId()
const headingMenu = useTemplateRef<HTMLElement>('headingMenu')
const activeHeading = computed(() => headings.find(({ level }) => editor.value?.isActive('heading', { level })))

function chooseBlock(level?: typeof headings[number]['level']) {
  // 先收起原生弹层，再把焦点交回原选区。重复选择同一级保持原格式，转回正文有独立选项。
  headingMenu.value?.hidePopover()
  const chain = editor.value?.chain().focus()
  if (level) chain?.setHeading({ level }).run()
  else chain?.setParagraph().run()
}

// 每次确认只新增一个标签，已有标签中的逗号不会被拆开。限制与本地保存接口一致。
function addTag() {
  const value = tagInput.value.trim()
  tagError.value = ''
  if (!value) return
  if (form.tags.includes(value)) { tagError.value = t('editor.duplicateTag'); return }
  if (form.tags.length >= 20) { tagError.value = t('editor.tagLimit'); return }
  if (/[\r\n\u0000-\u001f]/.test(value)) { tagError.value = t('editor.invalidTag'); return }
  form.tags.push(value)
  tagInput.value = ''
}
function removeTag(index: number) {
  form.tags.splice(index, 1)
  tagError.value = ''
}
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
    date: previewDate.value,
    title: form.title.trim() || t('editor.untitled'),
    readTime: originalMeta.value?.readTime ?? '',
    lang: originalMeta.value?.lang ?? 'zh-CN',
    sources: originalMeta.value?.sources ?? []
  }
  const previews = published?.cover === form.cover ? published.previews : undefined
  return createBlogArticle({ meta, body: body.value, html: '', headings: editorHeadings.value }, previews)
})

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
  const current = editor.value
  if (!current) throw new Error('正文编辑器尚未初始化')
  // 读入不触发自动保存，也不进入撤销栈。作者开始输入之前，保存元信息仍沿用磁盘正文。
  const doc = parseEditorBody(current, text)
  current.chain().setContent(doc, { emitUpdate: false, errorOnInvalidContent: true }).setMeta('addToHistory', false).run()
  body.value = text
}

async function loadArticle() {
  ready.value = false
  loadFailed.value = false
  message.value = ''
  if (props.slug) {
    try {
      const data = await $fetch<{
        filename: string, meta: ParsedFrontmatter, body: string, revision: string, original: NonNullable<typeof original>
      }>(endpoint + '/read', { method: 'POST', body: { slug: props.slug, includeOriginal: true } })
      const { title, slug, date, summary, cover, tags } = data.meta
      savedFilename.value = data.filename
      originalMeta.value = data.meta
      original = data.original
      Object.assign(form, { title, slug, date, summary, cover, tags: [...tags] })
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
  if (!props.slug && !/^[a-z0-9]{8}$/.test(form.slug)) return t('editor.invalidFilename')
  return dateError.value
}

let timer: ReturnType<typeof setTimeout> | undefined
let pendingSave: Promise<boolean> | undefined

function reportFailure(error: unknown, restoring = false) {
  const cause = error as { status?: number, data?: { message?: string } }
  // 新建重名时可重新生成文件名。已有文件发生冲突时停止自动写入，不能用过期内容重试。
  conflict.value = Boolean(revision.value && (cause.status === 409 || cause.status === 404))
  writeFailed.value = !restoring
  message.value = conflict.value ? t('editor.conflict') : restoring ? t('editor.cancelError') : cause.data?.message || t('editor.error')
}

// 8 位小写字母和数字来自浏览器的安全随机数。拒绝多余区间以避免字符概率不均。
function createArticleId() {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'
  let result = ''
  while (result.length < 8) {
    const bytes = crypto.getRandomValues(new Uint8Array(12))
    for (const byte of bytes) {
      if (byte >= 252) continue
      result += alphabet.charAt(byte % alphabet.length)
      if (result.length === 8) break
    }
  }
  return result
}

async function saveOnce() {
  saving.value = true
  writeFailed.value = false
  message.value = ''
  try {
    // 首次创建遇到文件名或地址冲突时重新生成，两者随同一次重试更新。已有文章始终沿用原地址。
    for (let attempt = 0; attempt < 8; attempt++) {
      const submitted = snapshot()
      try {
        const result = await $fetch<{ filename: string, revision: string }>(endpoint, {
          method: revision.value ? 'PUT' : 'POST', retry: 0,
          body: { ...form, tags: [...form.tags], revision: revision.value, body: body.value }
        })
        savedFilename.value = result.filename
        revision.value = result.revision
        baseline.value = submitted
        return true
      } catch (error) {
        if (!revision.value && !props.slug && (error as { status?: number }).status === 409 && attempt < 7) {
          form.slug = createArticleId()
          continue
        }
        throw error
      }
    }
    return false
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

function handleSaveShortcut(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 's' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
  // 拦截浏览器保存网页，并复用串行保存队列。保存进行中再次按下也会等待新输入落盘。
  event.preventDefault()
  if (event.repeat || event.isComposing || !ready.value || cancelled || cancelling.value || leaving.value) return
  if (editingDate.value) finishDateInput()
  if (!revision.value && !dirty.value) {
    const warning = missingField()
    if (warning) message.value = warning
    return
  }
  void flushChanges()
}

onBeforeRouteLeave(saveBeforeLeave)
onBeforeRouteUpdate(saveBeforeLeave)
onActivated(() => window.addEventListener('keydown', handleSaveShortcut, true))
onDeactivated(() => window.removeEventListener('keydown', handleSaveShortcut, true))
onMounted(() => {
  window.addEventListener('keydown', handleSaveShortcut, true)
  if (!props.slug) form.slug = createArticleId()
  void loadArticle()
  document.addEventListener('visibilitychange', saveWhenHidden)
  window.addEventListener('beforeunload', warnBeforeUnload)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleSaveShortcut, true)
  stopNavigationWatch()
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', saveWhenHidden)
  window.removeEventListener('beforeunload', warnBeforeUnload)
  editor.value?.destroy()
})
</script>

<style>
.article-heading-menu {
  max-height: calc(100dvh - 2rem);
  box-shadow: var(--ui-shadow-float);
}
@supports (position-area: bottom) {
  .article-heading-menu {
    inset: auto;
    position-area: bottom;
    justify-self: anchor-center;
    margin-block: 0.5rem;
    position-try-fallbacks: flip-block;
  }
}
.article-heading-menu button {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 0.75rem;
  cursor: pointer;
}
.article-heading-menu button:hover { background: var(--ui-surface-hover); }
.article-heading-menu button[aria-pressed="true"] {
  background: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

/* 标签外观由 .ui-tag 统一，编辑器只处理表单关联和聚焦反馈。 */
.article-field-heading label {
  display: inline-flex;
  align-items: center;
  gap: inherit;
}
.article-field-heading:has(+ :focus-within),
.article-cover-picker:focus-within > header > .article-field-heading {
  color: var(--ui-accent-ink);
  border-color: var(--ui-accent-soft);
  background: var(--ui-accent-soft);
}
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
.new-fields .article-date-parts input {
  padding-inline: 0.375rem 1.625rem;
  text-overflow: clip;
}
/* 文件名可选中复制，长文本在右侧锁图标前截断。 */
.new-fields #article-filename[readonly] { padding-right: 2.5rem; }
.new-fields input:hover { border-color: var(--ui-border-strong); }
.new-article .new-fields :is(input, #article-summary):focus {
  outline: none;
  border-color: var(--ui-accent);
  background: var(--ui-canvas);
  box-shadow: 0 0 0 3px var(--ui-accent-soft);
  text-overflow: clip;
}
@container fields (width < 18rem) {
  .new-fields .article-field-heading { font-size: 0.75rem; }
  .new-fields input { padding-inline: 0.625rem; }
  .new-fields .article-date-parts input { padding-inline: 0.25rem 1.25rem; font-size: 0.8125rem; }
}
@media (pointer: coarse) {
  .new-fields input { height: 2.5rem; }
}
.new-action { cursor: pointer; border: 1px solid var(--ui-border); border-radius: 999px; padding: 0.55rem 1rem; background: var(--ui-surface); color: var(--ui-ink-secondary); font-size: 0.8125rem; }
.new-action:hover { border-color: var(--ui-border-strong); color: var(--ui-ink); }
.new-action.is-primary { border-color: var(--ui-accent); background: var(--ui-accent); color: white; }
.new-action:disabled { cursor: wait; opacity: 0.6; }
/* 正文边距由共享阅读布局提供，只有空白文档需要额外的可点击书写区域。 */
.new-article .tiptap {
  outline: none;
}
.new-article .tiptap .article-selection,
.new-article .tiptap ::selection {
  background-color: var(--article-selection);
}
.new-article .tiptap .ProseMirror-selectednode {
  outline: 2px solid var(--article-muted);
  outline-offset: 2px;
}
.new-article .tiptap:has(> p:only-child > br.ProseMirror-trailingBreak:only-child) {
  min-height: 12rem;
}
.new-article .tiptap:has(> p:only-child > br.ProseMirror-trailingBreak:only-child)::before {
  float: left;
  height: 0;
  color: var(--article-muted);
  content: attr(data-placeholder);
  pointer-events: none;
}

/* 空标题按普通段落显示井号；输入文字后再应用对应的标题样式并加入目录。 */
.new-article .tiptap :is(h1, h2, h3, h4, h5, h6):has(> br.ProseMirror-trailingBreak:only-child) {
  margin-block: var(--article-paragraph-gap);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;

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
