<template>
  <div class="@container/cover min-w-0">
    <div class="flex items-center justify-between gap-2 @max-xs/cover:gap-1">
      <button
        type="button" class="relative grid aspect-video w-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-border bg-surface text-ink-muted transition-colors hover:border-accent @max-sm/cover:w-18 @max-xs/cover:w-16"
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
      <button v-if="!panel && busy" type="button" class="ui-btn px-3" @click="cancel">
        <LoaderCircle :size="15" class="animate-spin" /><span class="sr-only">{{ t('cover.uploading') }}</span>{{ t('common.cancel') }}
      </button>
      <div v-else class="flex items-center gap-2 @max-xs/cover:gap-1">
        <button id="cover-upload" type="button" class="ui-btn px-3 @max-xs/cover:w-9 @max-xs/cover:px-0" :title="t('cover.upload')" :aria-label="t('cover.upload')" @click="pick">
          <Upload :size="15" aria-hidden="true" /><span class="@max-xs/cover:sr-only">{{ t('cover.upload') }}</span>
        </button>
        <button type="button" class="ui-btn border-transparent bg-accent-soft px-3 text-accent-ink shadow-none @max-xs/cover:px-2.5" :aria-label="t('cover.ai')" @click="openPanel('ai')">
          <Sparkles :size="15" aria-hidden="true" /><span class="@max-xs/cover:hidden">{{ t('cover.ai') }}</span><span class="@xs/cover:hidden">AI</span>
        </button>
        <button
          type="button" :popovertarget="moreId" :aria-label="t('cover.more')" :title="t(showFallback ? 'cover.fallback' : 'cover.more')"
          class="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink aria-expanded:bg-surface-hover"
        >
          <Ellipsis :size="18" aria-hidden="true" />
          <span v-if="showFallback" class="absolute top-1 right-1 size-1.5 rounded-full bg-amber-500" role="status"><span class="sr-only">{{ t('cover.fallback') }}</span></span>
        </button>
      </div>
    </div>
    <p v-if="!panel && error" role="alert" class="mt-1.5 text-xs text-ink-secondary">{{ t(error) }}</p>

    <div
      :id="moreId" ref="more" popover="auto" role="group" :aria-label="t('cover.more')"
      class="cover-more m-auto w-max min-w-36 rounded-2xl border border-border bg-canvas p-1.5 text-[13px] text-ink shadow-lg *:flex *:h-9 *:w-full *:cursor-pointer *:items-center *:gap-2.5 *:rounded-xl *:px-3 *:hover:bg-surface-hover"
      @click="more?.hidePopover()"
    >
      <button v-for="item in actions" :key="item.name" type="button" @click="openPanel(item.name)">
        <component :is="item.icon" :size="15" aria-hidden="true" />{{ t('cover.' + item.name) }}
      </button>
      <button v-if="showFallback" type="button" :title="t('cover.fallback')" @click="cover = fallback">
        <Cloud :size="15" aria-hidden="true" />{{ t('cover.useBucket') }}
      </button>
      <button v-if="cover" type="button" @click="reset">
        <RotateCcw :size="15" aria-hidden="true" />{{ t('cover.reset') }}
      </button>
    </div>

    <dialog
      ref="dialog" aria-labelledby="cover-heading" class="m-auto max-h-9/10 w-11/12 max-w-lg overflow-y-auto rounded-3xl border border-border bg-canvas p-5 wrap-anywhere text-ink shadow-xl backdrop:bg-black/35 backdrop:backdrop-blur-sm"
      @cancel.prevent="closePanel"
    >
      <header class="mb-4 flex items-center gap-2">
        <component :is="panel === 'ai' ? Sparkles : panel === 'settings' ? Settings2 : Link2" :size="18" class="text-accent-ink" aria-hidden="true" />
        <h2 id="cover-heading" class="text-base font-semibold">{{ panel && t('cover.' + panel) }}</h2>
        <button type="button" class="ml-auto grid size-8 cursor-pointer place-items-center rounded-full bg-surface text-ink-secondary hover:text-ink" :aria-label="t('common.close')" @click="closePanel"><X :size="16" /></button>
      </header>

      <form v-if="panel === 'link'" class="grid gap-3" @submit.prevent="applyLink">
        <input id="article-cover" v-model="link" :aria-label="t('cover.link')" maxlength="2048" autofocus spellcheck="false" placeholder="https://">
        <button type="submit" class="ui-btn-primary justify-self-end">{{ t('cover.applyLink') }}</button>
      </form>

      <form v-else-if="panel === 'settings'" class="grid min-w-0 gap-3" @submit.prevent="saveSettings">
        <div class="flex items-center justify-between gap-2">
          <label for="cover-folder">{{ t('cover.folder') }}</label>
          <span class="text-xs text-ink-muted">COS · {{ t(status?.upload ? 'cover.ready' : 'cover.missing') }}</span>
        </div>
        <div class="flex items-center gap-2 text-sm text-ink-secondary">
          <span class="shrink-0 whitespace-nowrap">covers/</span>
          <input id="cover-folder" v-model.trim="settings.folder" autofocus maxlength="48" :placeholder="t('cover.folderHint')" spellcheck="false">
        </div>
        <p v-if="!status?.upload" class="text-xs leading-relaxed text-ink-secondary">{{ t('cover.cosHelp') }}</p>
        <template v-if="status?.domains">
          <label for="cover-domain">{{ t('cover.domain') }}</label>
          <select id="cover-domain" v-model="settings.useBucket" class="h-9 min-w-0 rounded-full border border-border bg-surface px-3 text-sm">
            <option :value="false">{{ status.domains.custom }}</option>
            <option :value="true">{{ t('cover.bucket') }}</option>
          </select>
        </template>
        <div class="mt-1 flex items-center justify-between gap-2">
          <label for="cover-model">{{ t('cover.model') }}</label>
          <span class="text-xs text-ink-muted">AI · {{ t(status?.generate ? 'cover.ready' : 'cover.missing') }}</span>
        </div>
        <input id="cover-model" v-model.trim="settings.model" maxlength="128" :placeholder="status?.model || t('cover.modelHint')" spellcheck="false">
        <p v-if="!status?.generate" class="text-xs leading-relaxed text-ink-secondary">{{ t('cover.aiHelp') }}</p>
        <button type="submit" class="ui-btn-primary justify-self-end">{{ t('cover.save') }}</button>
      </form>

      <div v-else-if="panel === 'ai'" class="grid gap-3">
        <img v-if="candidateUrl" class="max-h-72 w-full rounded-2xl bg-surface object-contain" :src="candidateUrl" :alt="t('cover.candidate')">
        <label for="cover-prompt">{{ t('cover.prompt') }}</label>
        <textarea
          id="cover-prompt" v-model="prompt" :disabled="busy" autofocus rows="4" maxlength="4000"
          class="min-h-24 w-full resize-y rounded-2xl border border-border bg-surface p-3 text-sm leading-relaxed focus:border-accent focus:outline-none"
          :placeholder="t('cover.promptHint')"
        />
        <div class="flex flex-wrap items-center justify-between gap-2">
          <select v-model="size" :aria-label="t('cover.size')" :disabled="busy" class="h-9 rounded-full border border-border bg-surface px-3 text-[13px]">
            <option v-for="option in coverSizes" :key="option" :value="option">{{ option.replace('x', ' × ') }}</option>
          </select>
          <button type="button" class="inline-flex min-w-0 cursor-pointer items-center gap-1.5 text-xs text-ink-secondary hover:text-accent-ink" :disabled="busy" @click="openPanel('settings')">
            <Settings2 :size="14" class="shrink-0" /><span class="truncate">{{ preferences.model || status?.model || t('cover.settings') }}</span>
          </button>
        </div>
        <p v-if="!status?.upload || !status.generate" class="text-sm text-ink-secondary">{{ t('cover.configure') }}</p>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <span v-if="!busy && status?.upload && status.generate" class="mr-auto text-xs text-ink-muted">{{ t('cover.cost') }}</span>
          <button v-if="busy" type="button" class="ui-btn" @click="cancel">
            <LoaderCircle :size="15" class="animate-spin" />{{ t(uploading ? 'cover.uploading' : 'cover.generating') }} {{ t('common.cancel') }}
          </button>
          <template v-else>
            <button type="button" :class="candidate ? 'ui-btn' : 'ui-btn-primary'" class="disabled:opacity-50" :disabled="!prompt.trim() || !status?.upload || !status.generate" @click="generate">
              <Sparkles :size="15" />{{ t(candidate ? 'cover.regenerate' : 'cover.generate') }}
            </button>
            <button v-if="candidate" type="button" class="ui-btn-primary" @click="upload(candidate)">
              <Check :size="15" />{{ t('cover.apply') }}
            </button>
          </template>
        </div>
      </div>
      <p v-if="error" role="alert" class="mt-3 rounded-xl bg-surface p-3 text-sm text-ink-secondary">{{ t(error) }}</p>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { Check, Cloud, Ellipsis, ImageOff, Link2, LoaderCircle, RotateCcw, Settings2, Sparkles, Upload, X } from 'lucide-vue-next'
import { bucketCoverAddress, coverFolderPattern, coverMaxBytes, coverModelPattern, coverSizes, type CoverStatus } from '#shared/articleCover'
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
// 自定义域名失效时先尝试预览原图。只有作者主动选择替换时，才把备用地址写入文章草稿。
const fallback = computed(() => failedPreviews.has(source.value) ? bucketCoverAddress(source.value, status.value?.domains) : '')
const showFallback = computed(() => Boolean(fallback.value && loadedPreview.value === fallback.value))
const preview = computed(() => fallback.value || source.value)
const broken = computed(() => failedPreviews.has(preview.value))
const dragging = ref(false)
watch(source, () => {
  // 两个地址均失败时停止重试，切换封面后再允许加载。
  failedPreviews.clear()
  if (loadedPreview.value !== source.value) loadedPreview.value = ''
})

// 缓存中的不同文章各自持有弹层，避免触发另一篇文章的菜单。
const moreId = useId()
const more = useTemplateRef<HTMLDivElement>('more')
const actions = [{ name: 'link', icon: Link2 }, { name: 'settings', icon: Settings2 }] as const
type Panel = 'link' | 'settings' | 'ai'
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const panel = ref<Panel>()
const link = ref('')
const error = ref('')
const settingsKey = 'ker-blog-cover-preferences'
const preferences = reactive({ folder: '', model: '', useBucket: false })
const settings = reactive({ ...preferences })
const prompt = ref('')
const size = ref<string>(coverSizes[0])
const candidate = shallowRef<Blob>()
const candidateUrl = ref('')
const uploading = ref(false)
let request: AbortController | undefined
let returnToAI = false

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
  } catch { error.value = 'cover.unavailable' }
})

async function openPanel(next: Panel) {
  if (request) return
  error.value = ''
  if (next === 'settings') {
    returnToAI = panel.value === 'ai'
    Object.assign(settings, preferences)
  }
  if (next === 'link') link.value = cover.value
  if (next === 'ai' && !prompt.value) {
    const subject = [props.title.trim(), props.summary.trim()].filter(Boolean).join('\n')
    if (subject) prompt.value = t('cover.seed', { subject })
  }
  panel.value = next
  await nextTick()
  dialog.value?.showModal()
}

function closePanel() {
  cancel()
  error.value = ''
  if (panel.value === 'settings' && returnToAI) {
    returnToAI = false
    panel.value = 'ai'
    return
  }
  dialog.value?.close()
  panel.value = undefined
}

function saveSettings() {
  if (!coverFolderPattern.test(settings.folder)) { error.value = 'cover.folderError'; return }
  if (!coverModelPattern.test(settings.model)) { error.value = 'cover.modelError'; return }
  Object.assign(preferences, settings)
  closePanel()
  try { localStorage.setItem(settingsKey, JSON.stringify(preferences)) }
  catch { error.value = 'cover.storageError' }
}

function applyLink() {
  const value = link.value.trim()
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value) && !(/^https?:\/\//i.test(value) && URL.canParse(value))) {
    error.value = 'editor.linkHint'
    return
  }
  cover.value = value
  closePanel()
}

function reset() {
  error.value = ''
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
      body: JSON.stringify({ action: 'generate', size: size.value, model: preferences.model, prompt: prompt.value.trim() })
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
    const { url } = await $fetch<{ url: string }>(endpoint, {
      method: 'PUT', body: image, retry: 0, signal,
      headers: { 'Content-Type': 'application/octet-stream', 'X-Cover-Folder': preferences.folder }
    })
    signal.throwIfAborted()
    // 仅成功上传后更新父表单。失败时保留旧地址和 AI 候选图，可直接重试上传。
    cover.value = preferences.useBucket ? bucketCoverAddress(url, status.value?.domains) || url : url
    if (image === candidate.value) discardCandidate()
    if (panel.value) closePanel()
  })
}

function cleanup() {
  cancel()
  discardCandidate()
  more.value?.hidePopover()
  dialog.value?.close()
  panel.value = undefined
  returnToAI = false
}
onDeactivated(cleanup)
onBeforeUnmount(cleanup)
</script>

<style scoped>
/* 封面是最后一项，菜单优先向上展开，给下方的「下一步」留出空间。 */
@supports (position-area: bottom span-left) {
  .cover-more {
    inset: auto;
    margin: 0.375rem 0;
    position-area: top span-left;
    justify-self: end;
    position-try-fallbacks: flip-block;
  }
}
</style>
