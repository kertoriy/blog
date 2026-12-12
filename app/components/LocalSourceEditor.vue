<template>
  <div ref="origin" class="flex shrink-0 items-center">
    <SourceModeSwitch v-if="!opened" v-bind="modeProps" @source="openEditor" />
  </div>

  <!-- 编辑器与阅读卡片同级。宽屏左右独立滚动，窄屏由编辑器独占内容区。 -->
  <Teleport v-if="opened" to=".blog-workspace">
    <section
      class="source-editor @container/source-editor flex min-h-0 min-w-0 flex-col overflow-hidden rounded-panel border border-border bg-canvas px-4 pb-4 text-ink max-[52rem]:px-3 max-[52rem]:pb-3"
      :class="{ 'is-split': split }"
      :aria-label="title" :aria-busy="busy" @keydown.ctrl.s.prevent="save" @keydown.meta.s.prevent="save"
      @keydown.alt.shift.f.prevent="formatSource"
    >
      <div class="shrink-0 space-y-2 pt-5.5 pb-4 max-[52rem]:py-3">
        <div class="flex min-h-9.5 flex-wrap items-center gap-2 text-xs text-ink-secondary @max-sm/source-editor:*:px-2">
          <SourceModeSwitch v-bind="modeProps" class="px-0.5!" @read="closeEditor" />
          <button
            type="button" class="ui-btn ml-auto h-8 px-3 text-xs disabled:cursor-default disabled:opacity-50 @max-xs/source-editor:w-8 @max-xs/source-editor:px-0"
            :disabled="!editor || busy || picking" aria-keyshortcuts="Alt+Shift+f"
            :title="t('pageSource.format') + ' (Shift+Alt+F)'" @click="formatSource"
          >
            <AlignLeft :size="14" aria-hidden="true" />
            <span class="@max-xs/source-editor:sr-only">{{ t(formatting ? 'pageSource.formatting' : 'pageSource.format') }}</span>
          </button>
          <button
            type="button" class="ui-btn-primary h-8 px-3 text-xs disabled:cursor-default disabled:opacity-50"
            :disabled="!canSave" aria-keyshortcuts="Control+s Meta+s" :title="t('pageSource.save') + ' (Ctrl+S)'" @click="save"
          >
            <Save :size="14" aria-hidden="true" />{{ t(saving ? 'editor.saving' : 'pageSource.save') }}
          </button>
        </div>
        <!-- 分栏时接收筛选标签或友链操作。关于页的目录只在阅读模式显示，无需预留空行。 -->
        <div v-if="split && page !== 'about'" ref="toolbarHost" class="source-toolbar-host @container/blog-content relative z-10 flex min-w-0 items-center" />
        <!-- 选中值只跟随已成功读入的文件，翻年、取消或读取失败都不会切换保存目标。 -->
        <NoteMonthPicker
          v-if="page === 'notes' && file?.month" allow-create :disabled="busy" @update:opened="picking = $event"
          :selected="file.month" :months="file.months" :drafts="draftMonths" @select="switchFile"
        />
        <div
          v-else-if="page !== 'notes'" ref="tabs" role="tablist" :aria-label="t('pageSource.switchFile')"
          class="source-tabs flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-surface p-0.75"
          @keydown="onTabKey"
        >
          <button
            v-for="id in configIds" :id="'source-file-' + id" :key="id" type="button" role="tab"
            :aria-selected="id === activeId" aria-controls="source-panel" :tabindex="id === activeId ? 0 : -1"
            class="inline-flex h-7.5 grow shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 font-mono text-xs font-medium text-ink-secondary hover:text-ink aria-selected:bg-canvas aria-selected:font-semibold aria-selected:text-accent-ink aria-selected:shadow-sm"
            :disabled="busy" @click="switchFile(id)"
          >
            {{ id }}.yaml
            <span v-if="drafts.has(id)" class="size-1.5 rounded-full bg-amber-500" :title="t('pageSource.unsaved')">
              <span class="sr-only">{{ t('pageSource.unsaved') }}</span>
            </span>
          </button>
        </div>
      </div>

      <div
        v-if="file" id="source-panel" :role="page === 'notes' ? 'region' : 'tabpanel'"
        :aria-labelledby="page === 'notes' ? undefined : 'source-file-' + activeId" :aria-label="page === 'notes' ? filename : undefined"
        class="flex min-h-0 flex-1 overflow-hidden rounded-inner border border-border bg-canvas font-mono text-sm leading-6 transition-colors focus-within:border-accent/40 focus-within:ring-2 focus-within:ring-accent/10"
      >
        <!-- 每次读盘独立建立撤销历史，避免跨文件撤回旧内容。 -->
        <LazyLocalYamlEditor
          :key="editorSession" ref="editor" :filename="filename" :initial-source="source"
          :start-at-end="file.template" :readonly="busy || picking" :use-rail="!split"
          @change="updateSource"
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
        <button v-if="conflict || !file" type="button" class="ui-btn h-8 shrink-0 px-3 text-xs" :disabled="busy" @click="load(activeId, conflict ? 'reload' : 'open')">
          {{ t('editor.reload') }}
        </button>
      </div>
    </section>
  </Teleport>
</template>

<script setup lang="ts">
import { AlignLeft, CircleAlert, Save } from 'lucide-vue-next'
import { noteMonthPattern, type PageSource, type SourcePage } from '#shared/pageSource'
import { configLocales, resolveConfigLocale, type ConfigLocale } from '#shared/contentLocale'
import type LocalYamlEditor from './LocalYamlEditor.vue'

const props = defineProps<{ page: SourcePage }>()
const selectedMonth = defineModel<string>('month')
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
const split = ref(false)
const toolbarHost = useTemplateRef<HTMLDivElement>('toolbarHost')
defineExpose({ toolbarHost, opened })
const origin = useTemplateRef<HTMLElement>('origin')
const tabs = useTemplateRef<HTMLDivElement>('tabs')
const editor = useTemplateRef<InstanceType<typeof LocalYamlEditor>>('editor')
const editorSession = ref(0)
const file = shallowRef<PageSource & { locale: ConfigLocale, template: boolean }>()
const source = ref('')
const loading = ref(false)
const saving = ref(false)
const formatting = ref(false)
const busy = computed(() => loading.value || saving.value || formatting.value)
const conflict = ref(false)
const message = ref('')
const picking = ref(false)
const dirty = computed(() => !!file.value && source.value !== file.value.source)
// 月份下拉框打开和切换文件期间锁定编辑、保存，避免将新输入写到旧月份。
const canSave = computed(() => dirty.value && !busy.value && !conflict.value && !picking.value)
const activeId = computed(() => props.page === 'notes' ? file.value?.month : file.value?.locale ?? pageLocale)
const filename = computed(() => props.page === 'notes'
  ? `app/content/notes/${activeId.value}.yaml`
  : `app/content/config/${props.page}/${activeId.value}.yaml`)
const configIds: string[] = configLocales.map(({ code }) => code)

// 输入只更新当前文件的会话草稿，保存成功并刷新后才更新阅读内容。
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

// 每个文件独立保留草稿及读入时的版本。切换月份不会提交上一份草稿。
type Draft = Pick<PageSource, 'month' | 'source' | 'revision'>
const drafts = shallowReactive(new Map<string, Draft>())
const draftMonths = computed(() => [...drafts.keys()])
const modeProps = computed(() => ({
  editing: opened.value, disabled: busy.value || !currentPage.value, unsaved: !!drafts.size,
  sourceTitle: drafts.size ? title.value + ' · ' + t('pageSource.unsaved') : title.value
}))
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

// 按工作区实际宽度判断能否并排，侧栏折叠时也会触发。观察外框可避免分栏本身反复改变断点。
watch(opened, (active, _, onCleanup) => {
  const workspace = origin.value?.closest<HTMLElement>('.blog-workspace')
  if (!active || !workspace) return
  const syncWidth = () => {
    // 与文库一致，扣除外置滚动条后至少给两张卡片留出 56rem。
    split.value = workspace.clientWidth >= 59 * parseFloat(getComputedStyle(document.documentElement).fontSize)
  }
  syncWidth()
  const observer = new ResizeObserver(syncWidth)
  observer.observe(workspace)
  onCleanup(() => observer.disconnect())
})

function openEditor() {
  if (!currentPage.value || !removeGuard) return
  opened.value = true
  void load(selectedMonth.value || undefined)
}

function switchFile(id: string) {
  if (id !== activeId.value || !file.value || file.value.revision === null) void load(id, 'select')
  else nextTick(() => editor.value?.focus())
}

async function onTabKey(event: KeyboardEvent) {
  const names = configIds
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

async function load(id?: string, action: 'open' | 'select' | 'reload' = 'open') {
  const reload = action === 'reload'
  if (busy.value || (reload && dirty.value && !window.confirm(t('editor.discardReload')))) return
  if (!reload && dirty.value && draftFailed.value) return
  loading.value = true
  message.value = ''
  let creating = false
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
    // 仅主动选择缺失月份时创建合法空列表。恢复草稿、首次打开或冲突重读都不隐式写盘。
    // 已有版本的草稿若遇到文件被外部删除，仍走冲突提示，不能静默重建。
    if (notes && action === 'select' && next.month && next.revision === null && !draft?.revision) {
      creating = true
      next.source = '[]\n'
      const result = await $fetch<{ revision: string }>(endpoint, {
        method: 'PUT', retry: 0, timeout: 10000,
        body: { page: 'notes', month: next.month, locale: targetLocale, revision: null, source: next.source }
      })
      if (!opened.value) return
      next.revision = result.revision
      next.months.push(next.month)
    }
    // 空列表在编辑器中显示可直接输入的模板，未填写的占位内容不参与构建和阅读统计。
    const template = notes && (next.revision === null || next.source.trim() === '[]')
    if (template) {
      const date = today()
      next.month ??= date.slice(0, 7)
      next.source = `- date: ${date.startsWith(next.month) ? date : next.month + '-01'}\n  tag: 随想\n  body: `
    }
    // 发生冲突时草稿仍绑定编辑开始时的版本，反复刷新也不能以新版本号覆盖外部修改。
    conflict.value = !creating && !!draft && draft.source !== next.source && draft.revision !== next.revision
    file.value = { ...next, template, locale: targetLocale, revision: draft && conflict.value ? draft.revision : next.revision }
    // 成功打开后再同步筛选。取消选择、读取失败或创建失败时，左右两栏都保持原月份。
    if (notes && next.month) selectedMonth.value = next.month
    picking.value = false
    source.value = draft?.source ?? next.source
    editorSession.value++
    persistDraft()
  } catch {
    // 读盘或创建失败时保留当前文本和文件标识，重选月份会重新读盘，避免覆盖并发创建的内容。
    message.value = t(creating ? 'pageSource.createMonthError' : 'pageSource.loadError')
  } finally { loading.value = false }
  await nextTick()
  tabs.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function focusSourceMode() {
  origin.value?.querySelector<HTMLButtonElement>('button:last-of-type')?.focus({ preventScroll: true })
}

function closeEditor() {
  if (busy.value) return false
  if (drafts.size && !window.confirm(t(draftFailed.value ? 'pageSource.discard' : 'pageSource.leave'))) return false
  opened.value = false
  file.value = undefined
  conflict.value = false
  picking.value = false
  nextTick(focusSourceMode)
  return true
}

// 保存会整页刷新。只在本标签页传递一次刚保存的月份，之后正常进入阅读页仍默认展示全部。
const savedMonthKey = 'ker-blog-source:notes:saved-month'
onMounted(() => {
  if (props.page !== 'notes') return
  try {
    const month = sessionStorage.getItem(savedMonthKey)
    sessionStorage.removeItem(savedMonthKey)
    if (month && noteMonthPattern.test(month)) selectedMonth.value = month
  } catch { /* 浏览器禁用会话存储时仍可正常阅读和切换月份。 */ }
})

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
    if (month) {
      try { sessionStorage.setItem(savedMonthKey, month) }
      catch { /* 文件已经写入，筛选状态无法保留不影响保存结果。 */ }
    }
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
// 热更新也会重新挂载缓存页的工具栏，只有当前页面可以注册离开守卫和草稿提醒。
function activateEditor() {
  if (!currentPage.value || removeGuard) return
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
/* 同一网格内为右侧编辑卡留出宽度，阅读区继续用自身的容器查询、吸顶栏和滚动位置。 */
.blog-workspace:has(> .source-editor.is-split) > .blog-sheet {
  margin-inline-end: calc(var(--source-width) + 0.5rem);
}
.source-editor {
  grid-area: 2 / 1;
  box-shadow: var(--ui-shadow-sheet);
  --ui-scrollbar-thumb: var(--ui-scrollbar-thumb-border);
  --ui-scrollbar-thumb-hover: var(--ui-scrollbar-thumb-grip);
}
.source-editor.is-split {
  width: var(--source-width);
  justify-self: end;
}
/* 筛选与文件标签共用右栏宽度，分类名过长时仍允许沿横向滚动。 */
.source-toolbar-host .page-filter-tabs {
  width: 100%;
  box-shadow: none;
}
.source-toolbar-host .page-filter-tabs > [role="tab"] {
  flex-grow: 1;
  justify-content: center;
}
.blog-workspace:has(> .source-editor:not(.is-split)) > .blog-sheet {
  visibility: hidden;
}
@media (width < 52rem) {
  .source-editor {
    position: fixed;
    inset: 52px 4px 4px;
  }
  html:has(.source-editor) {
    overflow-y: hidden;
  }
}
.source-tabs {
  scrollbar-width: thin;
}
.source-tabs button:focus-visible {
  outline-offset: -2px;
}
</style>
