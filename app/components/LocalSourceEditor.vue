<template>
  <div v-if="!opened" class="flex h-9.5 shrink-0 items-center">
    <!-- 碎碎念在编辑器内按月份标记草稿，阅读页只在按钮提示中说明未保存状态。 -->
    <button
      ref="trigger" type="button" :disabled="!currentPage"
      :title="page === 'notes' && drafts.size ? `${title} · ${t('pageSource.unsaved')}` : title"
      class="ui-floating-btn relative text-accent-ink hover:border-accent hover:text-accent-ink"
      :class="page === 'sites' ? '@max-md/blog-content:w-8 @max-md/blog-content:px-0' : '@max-xs/blog-content:w-8 @max-xs/blog-content:px-0'"
      @click="openEditor"
    >
      <CodeXml :size="16" aria-hidden="true" />
      <span :class="page === 'sites' ? '@max-md/blog-content:sr-only' : '@max-xs/blog-content:sr-only'">{{ t('pageSource.open') }}</span>
      <span v-if="page !== 'notes' && drafts.size" class="absolute top-0 right-0 size-2 rounded-full bg-amber-500" :title="t('pageSource.unsaved')" />
    </button>
  </div>

  <!-- 入口随工具栏吸顶，编辑面板挂到内容区根节点，避免被工具栏限制高度或随阅读页一起隐藏。 -->
  <Teleport v-else to="#blog-main">
    <section
      class="source-editor flex h-full min-h-0 flex-col overflow-hidden rounded-panel px-5 text-ink max-[52rem]:px-3"
      :aria-label="title" :aria-busy="busy" @keydown.ctrl.s.prevent="save" @keydown.meta.s.prevent="save"
      @keydown.alt.shift.f.prevent="formatSource"
    >
      <!-- 返回按钮与阅读页入口对齐，文件标签换行或出现滚动条时也保持原位。 -->
      <div class="source-bar flex items-center gap-4 pt-5.5 pb-3 max-[52rem]:pt-3.5">
        <div class="flex h-9.5 shrink-0 items-center gap-2 self-start text-xs text-ink-secondary">
          <button type="button" class="ui-btn h-8 px-3 text-xs" :disabled="busy" @click="closeEditor">
            <ArrowLeft :size="14" aria-hidden="true" />{{ t('pageSource.exit') }}
          </button>
          <button
            type="button" class="ui-btn-primary h-8 px-3 text-xs disabled:cursor-default disabled:opacity-50"
            :disabled="!canSave" aria-keyshortcuts="Control+s Meta+s" :title="t('pageSource.save') + ' (Ctrl+S)'" @click="save"
          >
            <Save :size="14" aria-hidden="true" />{{ t(saving ? 'editor.saving' : 'pageSource.save') }}
          </button>
          <button
            v-if="file" type="button" class="ui-btn h-8 px-3 text-xs disabled:cursor-default disabled:opacity-50"
            :disabled="!editor || busy || picking" aria-keyshortcuts="Alt+Shift+f"
            :title="t('pageSource.format') + ' (Shift+Alt+F)'" @click="formatSource"
          >
            <AlignLeft :size="14" aria-hidden="true" />{{ t(formatting ? 'pageSource.formatting' : 'pageSource.format') }}
          </button>
        </div>
        <!-- 同一页的配置按语言切换，碎碎念按月份切换。文件读入成功后再移动选中态。 -->
        <div v-if="page !== 'notes' || file" class="source-files ml-auto flex min-h-9.5 min-w-0 items-center justify-end gap-2">
          <div
            ref="tabs" role="tablist" :aria-label="t(page === 'notes' ? 'pageSource.month' : 'pageSource.switchFile')"
            class="source-tabs inline-flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-surface p-0.75"
            @keydown="onTabKey"
          >
            <button
              v-for="id in fileIds" :id="'source-file-' + id" :key="id" type="button" role="tab"
              :aria-selected="id === activeId" aria-controls="source-panel" :tabindex="id === activeId ? 0 : -1"
              class="inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-xs font-medium text-ink-secondary hover:text-ink aria-selected:bg-canvas aria-selected:font-semibold aria-selected:text-accent-ink aria-selected:shadow-sm"
              :disabled="busy" @click="switchFile(id)"
            >
              {{ page === 'notes' ? id : id + '.yaml' }}
              <span v-if="drafts.has(id)" class="size-1.5 rounded-full bg-amber-500" :title="t('pageSource.unsaved')">
                <span class="sr-only">{{ t('pageSource.unsaved') }}</span>
              </span>
            </button>
          </div>
          <NoteMonthPicker v-if="page === 'notes'" v-model:opened="picking" :disabled="busy" @select="switchFile" />
        </div>
      </div>

      <div
        v-if="file" id="source-panel" role="tabpanel" :aria-labelledby="'source-file-' + activeId"
        class="flex min-h-0 flex-1 overflow-hidden rounded-inner border border-border bg-canvas font-mono text-sm leading-6 transition-colors focus-within:border-accent/40 focus-within:ring-2 focus-within:ring-accent/10"
      >
        <!-- 每次读盘独立建立撤销历史，避免跨文件撤回旧内容。 -->
        <LazyLocalYamlEditor
          :key="editorSession" ref="editor" :filename="filename" :initial-source="source"
          :start-at-end="file.revision === null" :readonly="busy || picking"
          @change="updateSource" @caret="caret = $event"
        />
      </div>
      <div v-else-if="loading" class="mb-3 grid flex-1 place-items-center rounded-inner border border-border text-sm text-ink-secondary" role="status">
        {{ t('editor.loading') }}
      </div>
      <div v-if="conflict || message" role="alert" class="flex max-h-32 flex-wrap items-center gap-2 overflow-auto py-2 text-xs text-amber-700 dark:text-amber-400">
        <div class="flex min-w-0 items-start gap-2">
          <CircleAlert :size="16" class="shrink-0" aria-hidden="true" />
          <span class="wrap-anywhere whitespace-pre-wrap">{{ conflict ? t('pageSource.conflict') : message }}</span>
        </div>
        <!-- 首次读取失败时正常重试，冲突时重新读盘仍需先确认是否放弃草稿。 -->
        <button v-if="conflict || !file" type="button" class="ui-btn h-8 shrink-0 px-3 text-xs" :disabled="busy" @click="load(activeId, conflict)">
          {{ t('editor.reload') }}
        </button>
      </div>
      <div v-if="file" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 py-3 text-xs text-ink-muted">
        <span class="truncate font-mono">{{ filename }}</span>
        <span role="status" class="inline-flex items-center gap-1.5">
          <span class="size-1.5 rounded-full" :class="dirty ? 'bg-amber-500' : 'bg-accent'" />
          {{ status }}
        </span>
        <span class="ml-auto tabular-nums">{{ t('editor.caret', caret) }}</span>
      </div>
    </section>
  </Teleport>
</template>

<script setup lang="ts">
import { AlignLeft, ArrowLeft, CircleAlert, CodeXml, Save } from 'lucide-vue-next'
import { noteMonthPattern, type PageSource, type SourcePage } from '#shared/pageSource'
import { configLocales, resolveConfigLocale, type ConfigLocale } from '#shared/contentLocale'
import type LocalYamlEditor from './LocalYamlEditor.vue'

const props = defineProps<{ page: SourcePage }>()
const { t, locale } = useI18n()
const router = useRouter()
// 页面按路径缓存，淡出时旧入口还在 DOM 中。只允许当前路由的入口挂载编辑面板。
const pagePath = useRoute().path
const currentPage = computed(() => router.currentRoute.value.path === pagePath)
const title = computed(() => t('pageSource.title', { page: t('nav.' + props.page) }))
const endpoint = useRuntimeConfig().app.baseURL + 'api/local/page-source'
// 路由语言只决定初次打开的配置。实际读入的语言与版本一起保存，切换文件不改变阅读页语言。
const pageLocale = resolveConfigLocale(locale.value)
if (!pageLocale) throw new Error('未知的内容语言')
const opened = ref(false)
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const tabs = useTemplateRef<HTMLDivElement>('tabs')
const editor = useTemplateRef<InstanceType<typeof LocalYamlEditor>>('editor')
const editorSession = ref(0)
const file = shallowRef<PageSource & { locale: ConfigLocale }>()
const source = ref('')
const loading = ref(false)
const saving = ref(false)
const formatting = ref(false)
const busy = computed(() => loading.value || saving.value || formatting.value)
const conflict = ref(false)
const message = ref('')
const picking = ref(false)
let readPosition = 0
const caret = ref({ line: 1, column: 1 })
const dirty = computed(() => !!file.value && source.value !== file.value.source)
// 选择新月份时仍显示旧文件，确认打开之前不能误把内容保存到旧月份。
const canSave = computed(() => dirty.value && !busy.value && !conflict.value && !picking.value)
const status = computed(() => {
  if (conflict.value) return t('editor.fileChanged')
  if (dirty.value) return t('pageSource.unsaved')
  return t(file.value?.revision === null ? 'pageSource.newFile' : 'editor.clean')
})
const activeId = computed(() => props.page === 'notes' ? file.value?.month : file.value?.locale ?? pageLocale)
const filename = computed(() => props.page === 'notes'
  ? `app/content/notes/${activeId.value}.yaml`
  : `app/content/config/${props.page}/${activeId.value}.yaml`)
const fileIds = computed<string[]>(() => {
  if (props.page !== 'notes') return configLocales.map(({ code }) => code)
  const names = new Set([...(file.value?.months ?? []), ...drafts.keys()])
  if (file.value?.month) names.add(file.value.month)
  return [...names].sort().reverse()
})

function updateSource(value: string) {
  source.value = value
  message.value = ''
  persistDraft()
}

async function formatSource() {
  if (!editor.value || busy.value || picking.value) return
  // 格式化只更新当前草稿。等待 Prettier 时锁定文件切换和保存，避免覆盖并发修改。
  formatting.value = true
  message.value = ''
  try {
    await editor.value.format()
  } catch {
    message.value = t('pageSource.formatError')
  } finally {
    formatting.value = false
  }
}

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 每个文件独立保留草稿及读入时的版本。切换标签不写入磁盘，保存只提交当前文件。
type Draft = Pick<PageSource, 'month' | 'source' | 'revision'>
const drafts = shallowReactive(new Map<string, Draft>())
const draftFailed = ref(false)

// 沿用已有的会话键和数组格式。中文配置没有语言后缀，碎碎念跨语言共用一个月份列表。
function draftKey(code: ConfigLocale) {
  return 'ker-blog-source:' + props.page + (props.page === 'notes' || code === 'zh-CN' ? '' : ':' + code)
}

function persistDraft() {
  if (!file.value) return
  const { month, revision, locale } = file.value
  const key = month ?? locale
  drafts.delete(key)
  const draft = dirty.value ? { month, revision, source: source.value } : undefined
  if (draft) drafts.set(key, draft)
  try {
    // 配置只更新正在编辑的语言，不能把其他语言的草稿写进同一个存储键。
    const entries = props.page === 'notes' ? [...drafts.values()] : draft ? [draft] : []
    if (entries.length) sessionStorage.setItem(draftKey(locale), JSON.stringify(entries))
    else sessionStorage.removeItem(draftKey(locale))
    draftFailed.value = false
  } catch {
    draftFailed.value = true
    message.value = t('editor.draftUnavailable')
  }
}

function restoreDrafts() {
  // 返回缓存页时重读会话，另一语言入口也可能修改过这些文件。
  drafts.clear()
  for (const { code } of configLocales) {
    try {
      const raw = sessionStorage.getItem(draftKey(code))
      for (const draft of raw ? JSON.parse(raw) as Draft[] : []) {
        if (typeof draft?.source !== 'string') continue
        if (props.page === 'notes') {
          if (draft.month && noteMonthPattern.test(draft.month)) drafts.set(draft.month, draft)
        } else if (!draft.month) drafts.set(code, draft)
      }
    } catch { /* 单份草稿损坏不影响读取其他语言或磁盘原文。 */ }
    if (props.page === 'notes') break
  }
}

function openEditor() {
  if (!currentPage.value || !removeGuard) return
  const sheet = trigger.value?.closest('.blog-sheet')
  readPosition = sheet?.scrollTop || window.scrollY
  opened.value = true
  sheet?.scrollTo({ top: 0, behavior: 'instant' })
  window.scrollTo({ top: 0, behavior: 'instant' })
  void load()
}

function switchFile(id: string) {
  if (!file.value || id !== activeId.value) void load(id)
}

async function onTabKey(event: KeyboardEvent) {
  const names = fileIds.value
  const index = names.indexOf(activeId.value ?? '')
  const positions: Record<string, number> = {
    ArrowRight: (index + 1) % names.length, ArrowLeft: (index + names.length - 1) % names.length,
    Home: 0, End: names.length - 1
  }
  const next = positions[event.key]
  if (next === undefined) return
  event.preventDefault()
  if (next !== index) await load(names[next])
  tabs.value?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus()
}

async function load(id?: string, reload = false) {
  if (busy.value || (reload && dirty.value && !window.confirm(t('editor.discardReload')))) return
  if (!reload && dirty.value && draftFailed.value) return
  loading.value = true
  message.value = ''
  try {
    // 配置默认打开页面语言，碎碎念恢复上次编辑的月份。切换时重新核对磁盘版本。
    const notes = props.page === 'notes'
    const targetLocale = notes || id === undefined ? pageLocale : resolveConfigLocale(id)
    if (!targetLocale) throw new Error('未知的内容语言')
    const key = notes ? id : targetLocale
    const draft = reload ? undefined : key ? drafts.get(key) : [...drafts.values()].at(-1)
    const next = await $fetch<PageSource>(endpoint, {
      method: 'POST', body: { page: props.page, month: notes ? id ?? draft?.month : undefined, locale: targetLocale }, timeout: 10000
    })
    if (!opened.value) return
    // 首次写入只生成编辑模板，不在打开月份时创建空文件。
    if (next.revision === null) {
      const date = today()
      next.month ??= date.slice(0, 7)
      next.source = `- date: ${date.startsWith(next.month) ? date : next.month + '-01'}\n  tag: 随想\n  body: `
    }
    // 发生冲突时草稿仍绑定编辑开始时的版本，反复刷新也不能以新版本号覆盖外部修改。
    conflict.value = !!draft && draft.source !== next.source && draft.revision !== next.revision
    file.value = { ...next, locale: targetLocale, revision: draft && conflict.value ? draft.revision : next.revision }
    picking.value = false
    source.value = draft?.source ?? next.source
    editorSession.value++
    persistDraft()
  } catch {
    // 读取失败时保留当前文本和文件标识，用户可以复制或重试。
    message.value = t('pageSource.loadError')
  } finally { loading.value = false }
  await nextTick()
  tabs.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function closeEditor() {
  if (busy.value) return false
  if (drafts.size && !window.confirm(t(draftFailed.value ? 'pageSource.discard' : 'pageSource.leave'))) return false
  opened.value = false
  file.value = undefined
  conflict.value = false
  picking.value = false
  nextTick(() => {
    const sheet = trigger.value?.closest('.blog-sheet')
    // 关于页启用了平滑滚动。退出编辑时直接还原章节位置，避免从第一屏重新滑过全文。
    const host = sheet && getComputedStyle(sheet).overflowY === 'auto' ? sheet : window
    if (sheet) host.scrollTo({ top: readPosition, behavior: 'instant' })
    trigger.value?.focus({ preventScroll: true })
  })
  return true
}

let pendingSave: Promise<void> | undefined
const waitForSave = () => pendingSave
function save() {
  if (!file.value || !canSave.value) return
  if (draftFailed.value && drafts.size > 1) {
    message.value = t('editor.draftUnavailable')
    return
  }
  saving.value = true
  message.value = ''
  const { month, revision, locale } = file.value
  pendingSave = $fetch(endpoint, {
    method: 'PUT', retry: 0,
    body: { page: props.page, month, revision, source: source.value, locale }
  }).then(() => {
    // 只清除当前文件的草稿。刷新阅读页后，其他语言或月份仍可从源代码入口继续编辑。
    file.value = { ...file.value!, source: source.value }
    persistDraft()
    window.location.reload()
  }).catch((error: { status?: number, data?: { message?: string } }) => {
    conflict.value = error.status === 409
    message.value = error.status === 422
      ? [t('pageSource.invalid'), error.data?.message].filter(Boolean).join('\n')
      : t('editor.error')
  }).finally(() => {
    saving.value = false
    pendingSave = undefined
  })
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  // 切到干净的文件也可能留有其他草稿；保存成功后的主动刷新会从会话恢复它们。
  if (dirty.value || (!saving.value && drafts.size)) event.preventDefault()
}
let removeGuard: (() => void) | undefined
// 工具栏会随页面被 KeepAlive 缓存。只在当前页面监听离开和热更新，避免重复拦截。
function activateEditor() {
  if (removeGuard) return
  if (!draftFailed.value) restoreDrafts()
  removeGuard = router.beforeEach(() => !opened.value || closeEditor())
  window.addEventListener('beforeunload', warnBeforeUnload)
  import.meta.hot?.on('vite:beforeFullReload', waitForSave)
}
function deactivateEditor() {
  if (!removeGuard) return
  // 导航守卫放行后到旧页面停用前仍可能收到点击，避免残留的 Teleport 覆盖新页面。
  opened.value = false
  file.value = undefined
  removeGuard()
  removeGuard = undefined
  window.removeEventListener('beforeunload', warnBeforeUnload)
  import.meta.hot?.off('vite:beforeFullReload', waitForSave)
}
onMounted(activateEditor)
onActivated(activateEditor)
onDeactivated(deactivateEditor)
onBeforeUnmount(deactivateEditor)
</script>

<style>
/* 源码独占内容区，阅读页留在原位，退出后可恢复筛选条件和阅读位置。 */
.blog-sheet .blog-content:has(> .source-editor) {
  height: 100%;
  padding: 0;
}
.blog-content:has(> .source-editor) > :not(.source-editor) {
  display: none;
}
@media (width < 52rem) {
  .blog-sheet .blog-content:has(> .source-editor) {
    height: calc(100dvh - 58px);
  }
}
.source-editor {
  --ui-scrollbar-thumb: var(--ui-scrollbar-thumb-border);
  --ui-scrollbar-thumb-hover: var(--ui-scrollbar-thumb-grip);
}
.source-tabs {
  scrollbar-width: thin;
}
.source-tabs button:focus-visible {
  outline-offset: -2px;
}
@container blog-content (width < 38rem) {
  .source-bar {
    flex-wrap: wrap;
    gap: 8px;
  }
  .source-files {
    width: 100%;
  }
}
</style>
