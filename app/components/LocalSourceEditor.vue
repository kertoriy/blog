<template>
  <!-- 阅读时铅笔靠右，按下拉框高度留位。即使没有筛选框，切换到保存时也不会上下跳动。 -->
  <div ref="origin" class="pointer-events-auto flex min-w-0 items-center" :class="opened ? 'w-full' : 'ml-auto min-h-9.5 shrink-0'">
    <SourceModeSwitch v-if="!opened" v-bind="modeProps" @click="openEditor" />
  </div>

  <!-- 编辑器始终占据正文的位置。跨断点时只移动工具栏，不重建文档、光标或撤销历史。 -->
  <Teleport v-if="opened" to=".blog-workspace">
    <main
      class="source-editor @container/reading-rail flex min-h-0 min-w-0 flex-col gap-2 text-ink"
      :aria-label="title" :aria-busy="busy" tabindex="-1"
    >
      <Teleport :to="origin" :disabled="!wide">
        <div class="@container/source-editor flex w-full min-w-0 items-center gap-1.5 max-[23rem]:gap-1 @max-xs/reading-rail:gap-1"
          :class="{ 'rail-actions max-[52rem]:px-3': !wide }"
          @keydown.ctrl.s.prevent="save()" @keydown.meta.s.prevent="save()" @keydown.alt.shift.f.prevent="formatSource">
          <SourceModeSwitch v-bind="modeProps" @click="closeEditor" />
          <!-- 只在成功读入后更新选中项。取消切换或读盘失败时，文件名和保存目标始终一致。 -->
          <PageFilterSelect
            v-if="page !== 'notes'" :label="t('pageSource.switchFile')" :options="configOptions"
            :class="{ '@max-xs/source-editor:min-w-16': page === 'sites' }"
            :model-value="file?.locale ?? pageLocale" :disabled="busy" @update:model-value="switchFile"
          />
          <slot />
          <button
            v-if="page === 'notes' || page === 'friends' || page === 'sites'" type="button" :disabled="!editor || busy"
            class="ui-btn size-9 shrink-0 px-0 disabled:cursor-default disabled:opacity-50 @max-xs/source-editor:size-8"
            :title="t(page + '.add')" :aria-label="t(page + '.add')" @click="addEntry"
          >
            <Plus :size="17" aria-hidden="true" />
          </button>
          <button
            type="button" class="ui-btn size-9 shrink-0 px-0 disabled:cursor-default disabled:opacity-50 @max-xs/source-editor:size-8"
            :disabled="!editor || busy" aria-keyshortcuts="Alt+Shift+f"
            :aria-label="t(formatting ? 'pageSource.formatting' : 'pageSource.format')" :aria-busy="formatting"
            :title="t('pageSource.format') + ' (Shift+Alt+F)'" @click="formatSource"
          >
            <LoaderCircle v-if="formatting" :size="17" class="motion-safe:animate-spin" aria-hidden="true" />
            <SprayCan v-else :size="17" aria-hidden="true" />
          </button>
          <button
            type="button" class="ui-btn-primary size-9 shrink-0 px-0 disabled:cursor-default disabled:opacity-50 @max-xs/source-editor:size-8"
            :disabled="!canSave" aria-keyshortcuts="Control+s Meta+s"
            :aria-label="t(saving ? 'editor.saving' : 'pageSource.save')" :aria-busy="saving"
            :title="t('pageSource.save') + ' (Ctrl+S / ⌘S)'" @click="save()"
          >
            <LoaderCircle v-if="saving" :size="17" class="motion-safe:animate-spin" aria-hidden="true" />
            <Save v-else :size="17" aria-hidden="true" />
          </button>
        </div>
      </Teleport>

      <div class="rail-content flex flex-col overflow-hidden max-[52rem]:p-3"
        @keydown.ctrl.s.prevent="save()" @keydown.meta.s.prevent="save()" @keydown.alt.shift.f.prevent="formatSource">
        <div
          v-if="file" role="region" :aria-label="filename"
          class="flex min-h-0 flex-1 overflow-hidden rounded-inner border border-border bg-canvas font-mono text-sm leading-6 transition-colors focus-within:border-accent/40 focus-within:ring-2 focus-within:ring-accent/10"
        >
          <!-- 每次读盘独立建立撤销历史，避免跨文件撤回旧内容。 -->
          <LazyLocalYamlEditor
            :key="editorSession" ref="editor" :filename="filename" :initial-source="source"
            :readonly="busy"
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
          <button v-if="conflict || !file" type="button" class="ui-btn h-8 shrink-0 px-3 text-xs" :disabled="busy" @click="load(file?.locale, conflict)">
            {{ t('editor.reload') }}
          </button>
        </div>
      </div>

      <dialog
        ref="switchDialog" aria-labelledby="source-switch-title" aria-describedby="source-switch-help"
        class="m-auto w-11/12 max-w-sm rounded-3xl border border-border bg-canvas p-4 text-ink shadow-xl backdrop:bg-black/30 backdrop:backdrop-blur-sm sm:p-5"
        @cancel.prevent="decideSwitch('cancel')"
      >
        <h2 id="source-switch-title" class="text-base font-semibold">
          {{ t(conflict ? 'pageSource.discard' : 'pageSource.saveChanges', { file: activeId + '.yaml' }) }}
        </h2>
        <p id="source-switch-help" class="mt-2 text-sm leading-relaxed text-ink-secondary">
          {{ t(conflict ? 'pageSource.conflict' : 'pageSource.discardHint') }}
        </p>
        <div class="mt-5 flex flex-wrap items-center justify-end gap-2 *:px-2 sm:*:px-3">
          <button type="button" class="ui-btn mr-auto" autofocus @click="decideSwitch('cancel')">{{ t('common.cancel') }}</button>
          <button type="button" class="ui-btn" @click="decideSwitch('discard')">{{ t('pageSource.dontSave') }}</button>
          <button v-if="!conflict" type="button" class="ui-btn-primary" @click="decideSwitch('save')">
            {{ t('pageSource.saveAndSwitch') }}
          </button>
        </div>
      </dialog>
    </main>
  </Teleport>
</template>

<script setup lang="ts">
import { CircleAlert, LoaderCircle, Plus, Save, SprayCan } from 'lucide-vue-next'
import type { PageSource, SourcePage } from '#shared/pageSource'
import { noteTags } from '#shared/notes'
import { configLocales, resolveConfigLocale, type ConfigLocale } from '#shared/contentLocale'
import type LocalYamlEditor from './LocalYamlEditor.vue'

const props = defineProps<{ page: SourcePage, wide: boolean, filterKey?: string }>()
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
const origin = useTemplateRef<HTMLElement>('origin')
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
const dirty = computed(() => !!file.value && source.value !== file.value.source)
const canSave = computed(() => dirty.value && !busy.value && !conflict.value)
const activeId = computed(() => props.page === 'notes' ? 'notes' : file.value?.locale ?? pageLocale)
const filename = computed(() => props.page === 'notes'
  ? 'app/content/notes/notes.yaml'
  : `app/content/config/${props.page}/${activeId.value}.yaml`)

// 关于页的目录取自当前草稿的顶层键。只识别独占行首的配置名，输入中 YAML 暂时不完整也能定位。
const sections = computed(() => !file.value ? [] : Array.from(source.value.matchAll(/^([a-zA-Z][\w-]*):(?=\s|$)/gm),
  match => ({ id: String(match.index), text: match[1]! })))
function jumpToSection(id: string) {
  if (!busy.value) editor.value?.focusAt(Number(id))
}
defineExpose({ opened, sections, jumpToSection })

// 输入只更新当前文件的会话草稿，阅读内容始终来自已保存的文件。
function updateSource(value: string) {
  source.value = value
  message.value = ''
  persistDraft()
}

async function formatSource() {
  if (!editor.value || busy.value) return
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

function addEntry() {
  if (busy.value || !editor.value) return
  if (props.page === 'friends' || props.page === 'sites') {
    if (editor.value.addLink(props.page) === false) message.value = t(props.page + '.invalidItems')
    return
  }
  if (props.page !== 'notes') return
  // 点击新增时才取作者的本机时间，避免跨分钟写作或 UTC 换日造成时间偏差。
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  const time = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
  const tag = noteTags.find(tag => tag === props.filterKey) ?? noteTags[0]
  editor.value.prependEntry(`- date: ${time}\n  tag: ${tag}\n  body: `)
}

// 每个文件独立保留草稿及读入时的版本，切换时只处理当前文件。
const drafts = shallowReactive(new Map<string, PageSource>())
const configOptions = computed(() => configLocales.map(({ code }) => ({
  value: code, name: code + '.yaml', shortName: code,
  description: drafts.has(code) ? t('pageSource.unsaved') : undefined
})))
const modeProps = computed(() => ({
  editing: opened.value, disabled: busy.value || !currentPage.value, unsaved: !!drafts.size
}))
const draftFailed = ref(false)

// 单文件草稿独立存放，不能把旧版某个月的草稿当成完整时间线覆盖保存。
function draftKey(code: ConfigLocale) {
  if (props.page === 'notes') return 'ker-blog-source:notes:notes.yaml'
  return 'ker-blog-source:' + props.page + (code === 'zh-CN' ? '' : ':' + code)
}

function persistDraft(action: 'sync' | 'discard' = 'sync') {
  if (!file.value) return
  const { revision, locale } = file.value
  const key = activeId.value
  drafts.delete(key)
  const draft = action === 'sync' && dirty.value ? { revision, source: source.value } : undefined
  if (draft) drafts.set(key, draft)
  try {
    // 每个文件仅维护自己的草稿，沿用已有配置草稿的数组格式。
    if (draft) sessionStorage.setItem(draftKey(locale), JSON.stringify([draft]))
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
      const [draft] = raw ? JSON.parse(raw) as PageSource[] : []
      if (typeof draft?.source === 'string' && typeof draft.revision === 'string') {
        drafts.set(props.page === 'notes' ? 'notes' : code, draft)
      }
    } catch { /* 单份草稿损坏不影响读取其他语言或磁盘原文。 */ }
    if (props.page === 'notes') break
  }
}

function openEditor() {
  if (!currentPage.value || !removeGuard) return
  opened.value = true
  void load()
}

type SwitchChoice = 'cancel' | 'discard' | 'save'
const switchDialog = useTemplateRef<HTMLDialogElement>('switchDialog')
let resolveSwitch: ((choice: SwitchChoice) => void) | undefined

function decideSwitch(choice: SwitchChoice) {
  switchDialog.value?.close()
  resolveSwitch?.(choice)
  resolveSwitch = undefined
}

// 配置语言、阅读模式和站内导航共用同一次决策。只有明确选择放弃才能清除未保存的草稿。
async function confirmSwitch() {
  if (busy.value || resolveSwitch) return 'cancel'
  if (!dirty.value) return 'continue'
  const dialog = switchDialog.value
  if (!dialog) return 'cancel'
  const choice = await new Promise<SwitchChoice>((resolve) => {
    resolveSwitch = resolve
    dialog.showModal()
  })
  if (choice !== 'save') return choice
  return await save(false) && !dirty.value ? 'continue' : 'cancel'
}

function switchFile(id: ConfigLocale) {
  if (id === activeId.value) return nextTick(() => editor.value?.focus())
  return load(id)
}

async function load(targetLocale: ConfigLocale = pageLocale!, reload = false) {
  const decision = await confirmSwitch()
  if (decision === 'cancel') return
  loading.value = true
  message.value = ''
  try {
    // 碎碎念的语言只用于校验提示，中英文入口读写同一份内容和草稿。
    const key = props.page === 'notes' ? 'notes' : targetLocale
    const draft = reload ? undefined : drafts.get(key)
    const next = await $fetch<PageSource>(endpoint, {
      method: 'POST', body: { page: props.page, locale: targetLocale }, timeout: 10000
    })
    if (!opened.value) return
    // 读取成功后才放弃旧草稿，失败时保留原文和保存目标。
    if (decision === 'discard') persistDraft('discard')
    // 发生冲突时草稿仍绑定编辑开始时的版本，不能用新版本号覆盖外部修改。
    conflict.value = !!draft && draft.source !== next.source && draft.revision !== next.revision
    file.value = { ...next, locale: targetLocale, revision: draft && conflict.value ? draft.revision : next.revision }
    source.value = draft?.source ?? next.source
    editorSession.value++
    persistDraft()
  } catch {
    message.value = t('pageSource.loadError')
  } finally { loading.value = false }
}

async function closeEditor() {
  const decision = await confirmSwitch()
  if (decision === 'cancel') return false
  if (decision === 'discard') persistDraft('discard')
  opened.value = false
  file.value = undefined
  conflict.value = false
  // 返回后等编辑入口重新挂载，再恢复键盘焦点，保留原来的阅读位置。
  nextTick(() => origin.value?.querySelector('button')?.focus({ preventScroll: true }))
  return true
}

let pendingSave: Promise<boolean> | undefined
const waitForSave = async () => { await pendingSave }
function save(refresh = true) {
  if (!file.value || !canSave.value) return false
  if (draftFailed.value && drafts.size > 1) {
    message.value = t('editor.draftUnavailable')
    return false
  }
  saving.value = true
  message.value = ''
  const { revision, locale } = file.value
  const text = source.value
  pendingSave = $fetch<{ revision: string }>(endpoint, {
    method: 'PUT', retry: 0, timeout: 10000,
    body: { page: props.page, revision, source: text, locale }
  }).then((result) => {
    if (!file.value) return false
    // 更新保存基线和版本。即使下一份文件加载失败，也能在原文件上继续保存。
    file.value = { ...file.value, revision: result.revision, source: text }
    persistDraft()
    // 弹窗保存后由原操作继续切换，刷新会打断导航并丢失用户刚选择的目标。
    if (!refresh) return true
    window.location.reload()
    return true
  }).catch((error: { status?: number, data?: { message?: string } }) => {
    conflict.value = error.status === 409
    message.value = error.status === 422
      ? [t('pageSource.invalid'), error.data?.message].filter(Boolean).join('\n')
      : t('editor.error')
    return false
  }).finally(() => {
    saving.value = false
    pendingSave = undefined
  })
  return pendingSave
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
  if (resolveSwitch) decideSwitch('cancel')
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
.source-editor {
  grid-area: 2 / 1;
  --ui-scrollbar-thumb: var(--ui-scrollbar-thumb-border);
  --ui-scrollbar-thumb-hover: var(--ui-scrollbar-thumb-grip);
}
/* 隐藏阅读内容但保留卡片尺寸和滚动位置，返回阅读时不需要重新加载列表。 */
.blog-workspace:has(> .source-editor) > .blog-sheet {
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
</style>
