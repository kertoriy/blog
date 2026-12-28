<template>
  <div class="article-cover-picker min-w-0">
    <header class="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
      <div class="ui-tag article-field-heading">
        <ImageIcon :size="15" aria-hidden="true" />{{ t('editor.cover') }}
      </div>
      <button v-if="panel !== 'ai' && busy" type="button" class="ui-btn ml-auto h-7 rounded-[10px] px-2.5 text-xs" @click="cancel">
        <LoaderCircle :size="15" class="animate-spin" /><span class="sr-only">{{ t('cover.uploading') }}</span>{{ t('common.cancel') }}
      </button>
      <!-- 按钮和字段标题等高，拉宽右栏时图标仍保持正方形。 -->
      <div v-else role="group" :aria-label="t('editor.cover')"
        class="ml-auto flex shrink-0 items-center gap-1.5 *:size-7 *:rounded-[10px] *:px-0 *:shadow-none">
        <button ref="uploadButton" type="button" class="ui-btn border-border text-ink-secondary hover:text-accent-ink disabled:cursor-default disabled:opacity-40"
          :title="t('cover.upload')" :aria-label="t('cover.upload')" :disabled="busy" @click="pick">
          <Upload :size="15" aria-hidden="true" />
        </button>
        <button ref="aiButton" type="button" class="ui-btn border-accent/20 bg-accent-soft text-accent-ink hover:bg-accent/15 disabled:cursor-default disabled:opacity-40"
          :title="t('cover.ai')" :aria-label="t('cover.ai')" :disabled="busy" aria-haspopup="dialog"
          @click="openPanel('ai')">
          <EggFried :size="15" aria-hidden="true" />
        </button>
        <button type="button" class="ui-btn border-border text-ink-secondary enabled:hover:text-accent-ink disabled:cursor-default disabled:opacity-40 disabled:hover:border-border"
          :disabled="busy || !cover" :title="t('cover.reset')" :aria-label="t('cover.reset')" @click="reset">
          <RotateCcw :size="15" aria-hidden="true" />
        </button>
      </div>
    </header>
    <button
      type="button" class="relative grid aspect-video max-h-56 w-full cursor-pointer place-items-center overflow-hidden rounded-xl border border-border bg-surface text-ink-muted transition-colors hover:border-accent"
      :class="{ 'ring-2 ring-accent': dragging }" :aria-label="t('cover.preview')" :disabled="busy"
      :title="t(broken ? 'cover.broken' : !cover ? 'cover.default' : 'cover.preview')"
      @click="pick" @dragover.prevent="dragging = !busy" @dragleave="dragging = false"
      @drop.prevent="dragging = false; upload($event.dataTransfer?.files[0])" @paste="paste"
    >
      <ImageOff v-if="broken" :size="17" aria-hidden="true" />
      <LoaderCircle v-else-if="loadedPreview !== preview" :size="16" class="motion-safe:animate-spin" aria-hidden="true" />
      <img
        v-if="!broken" :key="preview" :src="preview" alt="" class="pointer-events-none absolute size-full object-cover transition-opacity"
        :class="{ 'opacity-0': loadedPreview !== preview }"
        @error="failedPreviews.add(preview)" @load="loadedPreview = preview"
      >
    </button>
    <input ref="fileInput" hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="fileSelected">
    <p v-if="!panel && error" role="alert" class="mt-1.5 text-xs text-ink-secondary">{{ t(error) }}</p>
    <p v-if="!panel && notice" role="status" class="mt-1.5 text-xs text-accent-ink">{{ notice }}</p>

    <!-- 文章信息会在侧栏和移动端弹窗之间迁移。封面弹窗独立挂载，切换布局不打断生成。 -->
    <Teleport v-if="panel" to="body">
      <dialog
        id="cover-panel" ref="panelContent" aria-labelledby="cover-heading"
        class="m-auto max-h-[calc(100dvh-1.5rem)] w-11/12 overflow-y-auto overscroll-contain scroll-pt-16 rounded-panel border border-border bg-canvas p-0 text-[13px] wrap-anywhere text-ink-secondary shadow-xl backdrop:bg-black/30 backdrop:backdrop-blur-sm"
        :class="showPreview ? 'max-w-5xl' : 'max-w-xl'"
        @cancel.prevent="leavePanel" @click.self="!busy && closePanel()"
      >
        <div class="px-4 pb-4 sm:px-5 sm:pb-5">
          <header class="sticky top-0 z-10 flex items-center gap-2 bg-canvas py-4">
            <button v-if="returnToAI" type="button" class="ui-btn size-8 shrink-0 px-0 shadow-none"
              :aria-label="t('article.back')" :title="t('article.back')" @click="leavePanel">
              <ArrowLeft :size="16" aria-hidden="true" />
            </button>
            <h2 id="cover-heading" ref="panelHeading" tabindex="-1" autofocus class="mr-auto flex min-w-0 items-center gap-2 text-base font-semibold text-balance text-ink outline-none max-[24rem]:text-sm">
              <component :is="panel === 'ai' ? EggFried : Settings2" :size="18" class="shrink-0 text-accent-ink" aria-hidden="true" />
              {{ t(panel === 'ai' ? 'cover.aiTitle' : 'cover.settings') }}
            </h2>
            <button v-if="panel === 'ai'" type="button" class="flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs transition-colors hover:text-accent-ink focus-visible:outline-accent disabled:cursor-default max-sm:w-8 max-sm:shrink-0 max-sm:justify-center max-sm:px-0"
              :title="t('cover.settings')" :aria-label="t('cover.settings')" :disabled="busy" @click="openPanel('settings')">
              <Settings2 :size="15" class="shrink-0" aria-hidden="true" />
              <span class="max-w-60 truncate max-sm:hidden">{{ preferences.model || status?.model || t('cover.settings') }}</span>
            </button>
            <button type="button" class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-surface-hover hover:text-ink focus-visible:outline-accent"
              :aria-label="t('common.close')" :title="t('common.close')" @click="closePanel">
              <X :size="17" aria-hidden="true" />
            </button>
          </header>

          <div class="grid grid-cols-1 gap-4 md:gap-5" :class="{ 'md:grid-cols-[minmax(0,7fr)_minmax(20rem,5fr)]': showPreview }">
            <!-- 预览与生成参数分离。修改尺寸或重新生成时，保留上次成功的图片，原图始终完整显示。 -->
            <figure v-if="showPreview" class="flex min-w-0 flex-col gap-1.5" :class="{ 'max-md:hidden': returnToAI }">
              <figcaption class="ui-tag" aria-live="polite">
                <ImageIcon :size="15" aria-hidden="true" />{{ previewLabel }}
              </figcaption>
              <div class="relative grid aspect-3/2 max-h-[32dvh] w-full grow place-items-center overflow-hidden rounded-2xl bg-surface md:max-h-none">
                <img v-if="candidateUrl || !broken" :src="candidateUrl || preview" :alt="previewLabel"
                  class="absolute inset-0 size-full object-contain">
                <span v-else class="flex items-center gap-2 text-ink-muted">
                  <ImageOff :size="16" aria-hidden="true" />{{ t('cover.broken') }}
                </span>
                <div v-if="busy" role="status" class="absolute inset-0 grid place-items-center bg-black/25">
                  <span class="flex items-center gap-2 rounded-full bg-canvas/95 px-4 py-2 text-ink">
                    <LoaderCircle :size="16" class="text-accent-ink motion-safe:animate-spin" aria-hidden="true" />
                    {{ t(uploading ? 'cover.uploading' : 'cover.generating') }}
                  </span>
                </div>
              </div>
            </figure>

            <form v-if="panel === 'settings'" class="new-fields flex min-w-0 flex-col gap-1.5" @submit.prevent="saveSettings">
              <div class="flex flex-wrap items-center justify-between gap-1">
                <label for="cover-folder" class="ui-tag"><Folder :size="15" aria-hidden="true" />{{ t('cover.folder') }}</label>
                <span class="text-xs text-ink-muted">COS · {{ t(status?.upload ? 'cover.ready' : 'cover.missing') }}</span>
              </div>
              <div class="flex items-center gap-2 text-sm text-ink-secondary">
                <span class="shrink-0 whitespace-nowrap">covers/</span>
                <input id="cover-folder" v-model.trim="settings.folder" maxlength="48" :placeholder="t('cover.folderHint')" spellcheck="false">
              </div>
              <p v-if="!status?.upload" class="text-xs leading-relaxed text-ink-secondary">{{ t('cover.cosHelp') }}</p>
              <template v-if="status?.domains">
                <label for="cover-domain" class="ui-tag mt-2.5"><Globe :size="15" aria-hidden="true" />{{ t('cover.domain') }}</label>
                <select id="cover-domain" v-model="settings.useBucket" class="h-9 min-w-0 rounded-full border border-border bg-surface px-3 text-sm">
                  <option :value="false">{{ status.domains.custom }}</option>
                  <option :value="true">{{ t('cover.bucket') }}</option>
                </select>
              </template>
              <div class="mt-2.5 flex flex-wrap items-center justify-between gap-1">
                <label for="cover-model" class="ui-tag"><Cpu :size="15" aria-hidden="true" />{{ t('cover.model') }}</label>
                <span class="text-xs text-ink-muted">AI · {{ t(status?.generate ? 'cover.ready' : 'cover.missing') }}</span>
              </div>
              <input id="cover-model" v-model.trim="settings.model" maxlength="128" required :placeholder="t('cover.modelHint')" spellcheck="false">
              <p v-if="!status?.generate" class="text-xs leading-relaxed text-ink-secondary">{{ t('cover.aiHelp') }}</p>
              <div class="mt-auto pt-2.5">
                <div class="flex justify-end border-t border-border pt-4">
                  <button type="submit" class="ui-btn-primary"><Save :size="15" aria-hidden="true" />{{ t('cover.save') }}</button>
                </div>
              </div>
            </form>

            <div v-else class="flex min-w-0 flex-col gap-4">
              <div class="flex grow flex-col gap-1.5">
                <div class="flex items-center justify-between gap-2">
                  <label for="cover-prompt" class="ui-tag">
                    <AlignLeft :size="15" aria-hidden="true" />{{ t('cover.prompt') }}
                  </label>
                  <span class="text-xs text-ink-muted tabular-nums">{{ prompt.length }} / 4000</span>
                </div>
                <textarea
                  id="cover-prompt" v-model="prompt" :disabled="busy" rows="4" maxlength="4000"
                  class="field-sizing-content max-h-48 min-h-28 w-full min-w-0 grow resize-y rounded-2xl border border-border bg-surface p-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none md:field-sizing-fixed md:max-h-none md:min-h-32 md:resize-none"
                  :placeholder="t('cover.promptHint')"
                />
              </div>
              <div role="radiogroup" :aria-label="t('cover.size')" class="grid gap-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="ui-tag"><Scan :size="15" aria-hidden="true" />{{ t('cover.size') }}</span>
                  <span class="text-xs text-ink-muted tabular-nums">{{ size.replace('x', ' × ') }}</span>
                </div>
                <div class="grid grid-cols-4 gap-1.5">
                  <label v-for="option in coverSizes" :key="option" :title="option.replace('x', ' × ')"
                    class="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-medium transition-colors hover:border-accent/40 has-checked:border-accent/50 has-checked:bg-accent-soft has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-default max-[24rem]:flex-col max-[24rem]:gap-1 max-[24rem]:py-1.5">
                    <input v-model="size" type="radio" name="cover-size" :value="option" :disabled="busy" class="sr-only">
                    <span class="shrink-0 rounded-[3px] border border-current" :class="ratios[option].shape" aria-hidden="true" />
                    {{ ratios[option].label }}
                  </label>
                </div>
              </div>
              <p v-if="!status?.upload || !status.generate" class="text-xs leading-relaxed text-ink-muted">{{ t('cover.configure') }}</p>
              <div class="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                <span v-if="!busy && status?.upload && status.generate" class="mr-auto text-xs text-ink-muted">{{ t('cover.cost') }}</span>
                <button v-if="busy" type="button" class="ui-btn shadow-none" @click="cancel">
                  <LoaderCircle :size="15" class="motion-safe:animate-spin" aria-hidden="true" />{{ t('common.cancel') }}
                </button>
                <div v-else class="flex flex-wrap justify-end gap-2 *:px-3 max-sm:*:px-2.5">
                  <button type="button" :class="candidate ? 'ui-btn shadow-none' : 'ui-btn-primary'" class="disabled:opacity-50" :disabled="!prompt.trim() || !status?.upload || !status.generate" @click="generate">
                    <EggFried :size="15" aria-hidden="true" />{{ t(candidate ? 'cover.regenerate' : 'cover.generate') }}
                  </button>
                  <button v-if="candidate" type="button" class="ui-btn-primary" @click="upload(candidate)">
                    <Check :size="15" aria-hidden="true" />{{ t('cover.apply') }}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <p v-if="error" role="alert" class="mt-3 rounded-xl bg-surface p-3 text-sm text-ink-secondary">{{ t(error) }}</p>
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  AlignLeft, ArrowLeft, Check, Cpu, EggFried, Folder, Globe, Image as ImageIcon, ImageOff,
  LoaderCircle, RotateCcw, Save, Scan, Settings2, Upload, X
} from 'lucide-vue-next'
import { bucketCoverAddress, coverFolderPattern, coverMaxBytes, coverModelPattern, coverSizes, imageSavingsPercent, type ArticleImageUpload, type CoverStatus } from '#shared/articleCover'
import { resolveArticleCover } from '~/utils/articles'

const props = defineProps<{ title: string, summary: string }>()
const cover = defineModel<string>({ required: true })
const busy = defineModel<boolean>('busy', { required: true })
const { t } = useI18n()
const baseURL = useRuntimeConfig().app.baseURL
const endpoint = baseURL + 'api/local/cover'
const status = ref<CoverStatus>()
const failedPreviews = reactive(new Set<string>())
const loadedPreview = ref('')
const source = computed(() => resolveArticleCover(cover.value, baseURL))
const previewSource = useArticleImageSource()
// 签名读取不可用时仍尝试已保存的公开地址和桶地址。
const preview = computed(() => {
  const sources = [previewSource(source.value), source.value, bucketCoverAddress(source.value, status.value?.domains)]
  return sources.find(url => url && !failedPreviews.has(url)) || ''
})
const broken = computed(() => !preview.value)
const dragging = ref(false)
watch(source, () => {
  // 切换封面后再允许加载之前失败的地址。
  failedPreviews.clear()
  if (loadedPreview.value !== source.value) loadedPreview.value = ''
})

type Panel = 'settings' | 'ai'
const panelContent = useTemplateRef<HTMLDialogElement>('panelContent')
const panelHeading = useTemplateRef<HTMLElement>('panelHeading')
const uploadButton = useTemplateRef<HTMLButtonElement>('uploadButton')
const aiButton = useTemplateRef<HTMLButtonElement>('aiButton')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const panel = ref<Panel>()
const error = ref('')
const notice = ref('')
let noticeTimer: ReturnType<typeof setTimeout> | undefined
const settingsKey = 'ker-blog-cover-preferences'
const preferences = reactive({ folder: '', model: '', useBucket: false })
const settings = reactive({ ...preferences })
const prompt = ref('')
// 选项顺序和请求值来自共用的尺寸清单，新增尺寸时必须一并补齐比例和图示。
const ratios: Record<typeof coverSizes[number], { label: string, shape: string }> = {
  '1536x1024': { label: '3:2', shape: 'w-4.5 h-3' },
  '1536x864': { label: '16:9', shape: 'w-4.5 h-2.5' },
  '1024x1024': { label: '1:1', shape: 'size-3.5' },
  '1024x1536': { label: '2:3', shape: 'w-3 h-4.5' }
}
const size = ref<string>(coverSizes[0])
const candidate = shallowRef<Blob>()
const candidateUrl = ref('')
const uploading = ref(false)
let request: AbortController | undefined
const returnToAI = ref(false)
// 从 AI 生成进入设置时保留预览，直接上传遇到配置缺失时只展示设置表单。
const showPreview = computed(() => panel.value === 'ai' || returnToAI.value)
const previewLabel = computed(() => t(candidateUrl.value ? 'cover.candidate' : cover.value ? 'cover.current' : 'cover.default'))

onMounted(async () => {
  // 只持久化非敏感偏好，密钥、服务地址和桶配置始终由本地开发服务管理。
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}')
    if (typeof saved.folder === 'string' && coverFolderPattern.test(saved.folder)) preferences.folder = saved.folder
    if (typeof saved.model === 'string' && coverModelPattern.test(saved.model)) preferences.model = saved.model
    preferences.useBucket = saved.useBucket === true
  } catch { /* 浏览器禁用本地存储时仍可使用服务端默认设置。 */ }
  try {
    status.value = await $fetch<CoverStatus>(endpoint, { method: 'POST', body: { action: 'status' }, retry: 0 })
    // 打开设置早于状态返回时补上默认模型，已有手动输入保持不变。
    if (panel.value === 'settings' && !settings.model) settings.model = status.value.model
  } catch { error.value = 'cover.unavailable' }
})

// 两个视图共用一个模态层。只聚焦标题，避免手机打开弹窗时自动弹出键盘。
watch(panel, next => {
  const dialog = panelContent.value
  if (!next || !dialog) return
  if (!dialog.open) dialog.showModal()
  else panelHeading.value?.focus({ preventScroll: true })
  dialog.scrollTop = 0
}, { flush: 'post' })

function openPanel(next: Panel) {
  if (request || panel.value === next) return
  error.value = ''
  notice.value = ''
  clearTimeout(noticeTimer)
  // 从生图进入设置时只切换面板，保留提示词（包括主动清空的内容）和候选图。
  if (next === 'ai' && !returnToAI.value && !prompt.value) {
    const subject = [props.title.trim(), props.summary.trim()].filter(Boolean).join('\n')
    if (subject) prompt.value = t('cover.seed', { subject })
  }
  returnToAI.value = next === 'settings' && panel.value === 'ai'
  if (next === 'settings') Object.assign(settings, preferences, { model: preferences.model || status.value?.model || '' })
  panel.value = next
}

function showNotice(message: string) {
  notice.value = message
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 4000)
}

// 从生成页进入设置时，返回、Esc 和保存设置都回到原预览，关闭按钮则退出整个弹窗。
function leavePanel() {
  if (returnToAI.value) openPanel('ai')
  else closePanel()
}

function closePanel() {
  cancel()
  error.value = ''
  const trigger = panel.value === 'ai' || returnToAI.value ? aiButton : uploadButton
  panelContent.value?.close()
  panel.value = undefined
  returnToAI.value = false
  // 上传完成时入口还处于禁用状态，等 Vue 更新按钮后再恢复焦点。
  nextTick(() => trigger.value?.focus({ preventScroll: true }))
}

function saveSettings() {
  if (!coverFolderPattern.test(settings.folder)) { error.value = 'cover.folderError'; return }
  if (!settings.model.trim() || !coverModelPattern.test(settings.model)) { error.value = 'cover.modelError'; return }
  Object.assign(preferences, settings)
  leavePanel()
  try {
    localStorage.setItem(settingsKey, JSON.stringify(preferences))
    if (!panel.value) showNotice(t('cover.settingsApplied'))
  }
  catch { error.value = 'cover.storageError' }
}

function reset() {
  error.value = ''
  notice.value = ''
  clearTimeout(noticeTimer)
  cover.value = ''
}

function pick() {
  if (!status.value?.upload) return openPanel('settings')
  fileInput.value?.click()
}

function fileSelected() {
  const input = fileInput.value
  if (!input) return
  const file = input.files?.[0]
  input.value = ''
  void upload(file)
}

function paste(event: ClipboardEvent) {
  const image = Array.from(event.clipboardData?.files ?? []).find(file => file.type.startsWith('image/'))
  if (!image) return
  event.preventDefault()
  void upload(image)
}

// 取消请求后立即解除表单锁。即使旧响应晚于下次操作到达，也不能提交旧图或解除新请求的锁。
function cancel() {
  request?.abort()
  request = undefined
  busy.value = false
}

async function run(action: 'generate' | 'upload', work: (signal: AbortSignal) => Promise<void>) {
  if (request) return
  const controller = new AbortController()
  request = controller
  busy.value = true
  uploading.value = action === 'upload'
  notice.value = ''
  error.value = ''
  try {
    await work(controller.signal)
  } catch {
    if (!controller.signal.aborted) error.value = uploading.value ? 'cover.uploadError' : 'cover.generateError'
  } finally {
    if (request === controller) {
      request = undefined
      busy.value = false
    }
  }
}

function generate() {
  if (!prompt.value.trim() || !status.value?.generate || !status.value.upload) return
  return run('generate', async signal => {
    const response = await fetch(endpoint, {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate', size: size.value, model: preferences.model || status.value?.model, prompt: prompt.value.trim() })
    })
    if (!response.ok) throw new Error()
    const image = await response.blob()
    // 先解码再替换上一次的成功结果，模型异常或重试失败时仍能选用原候选图。
    const url = await decodedPreview(image, signal)
    discardCandidate()
    candidate.value = image
    candidateUrl.value = url
  })
}

// 本地图片先验证能否解码，避免把损坏的文件上传。服务端另按文件签名判断实际格式。
async function decodedPreview(image: Blob, signal: AbortSignal) {
  if (!image.size || image.size > coverMaxBytes || !/^image\/(jpeg|png|webp|gif|avif)$/.test(image.type)) throw new Error()
  const url = URL.createObjectURL(image)
  try {
    const check = new Image()
    check.src = url
    await check.decode()
    signal.throwIfAborted()
    return url
  } catch (cause) {
    URL.revokeObjectURL(url)
    throw cause
  }
}

function discardCandidate() {
  if (candidateUrl.value) URL.revokeObjectURL(candidateUrl.value)
  candidateUrl.value = ''
  candidate.value = undefined
}

function upload(image?: Blob) {
  if (!image || request) return
  if (!status.value?.upload) return openPanel('settings')
  return run('upload', async signal => {
    if (image !== candidate.value) {
      try { URL.revokeObjectURL(await decodedPreview(image, signal)) }
      catch {
        if (!signal.aborted) error.value = 'cover.invalid'
        return
      }
    }
    const result = await $fetch<ArticleImageUpload>(endpoint, {
      method: 'PUT', body: image, retry: 0, signal,
      headers: { 'Content-Type': 'application/octet-stream', 'X-Cover-Folder': preferences.folder }
    })
    signal.throwIfAborted()
    // 仅成功上传后更新父表单。失败时保留旧地址和 AI 候选图，可直接重试上传。
    const { url } = result
    cover.value = preferences.useBucket ? bucketCoverAddress(url, status.value?.domains) || url : url
    if (image === candidate.value) discardCandidate()
    if (panel.value) closePanel()
    const percent = imageSavingsPercent(result)
    if (percent) showNotice(t('imagePanel.compressed', { percent }))
  })
}

function cleanup() {
  cancel()
  panelContent.value?.close()
  clearTimeout(noticeTimer)
  notice.value = ''
  discardCandidate()
  panel.value = undefined
  returnToAI.value = false
}
onDeactivated(cleanup)
onBeforeUnmount(cleanup)
</script>

<style>
/* 移动端正文跟随窗口滚动，弹窗打开时在遮罩上滑动也应保持原阅读位置。 */
html:has(#cover-panel:modal) {
  overflow: hidden;
}
</style>
