<template>
  <section class="@container/image-panel flex min-h-0 flex-1 flex-col text-sm text-ink" :aria-label="t('imagePanel.title')">
    <!-- 预览和参数共用滚动区，生成按钮与预览标题保持在一起。 -->
    <div class="image-panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-1">
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <div class="ui-tag"><ImageIcon :size="15" aria-hidden="true" />{{ t('imagePanel.preview') }}</div>
        <button v-if="busy" type="button" class="ui-btn h-7 rounded-[10px] px-2.5 text-xs shadow-none" @click="cancel">
          <LoaderCircle :size="14" class="motion-safe:animate-spin" aria-hidden="true" />{{ t('common.cancel') }}
        </button>
        <div v-else class="image-preview-actions ml-auto flex flex-wrap items-center justify-end gap-1.5">
          <button type="button" class="ui-btn h-7 px-2.5" @click="localInput?.click()">
            <FolderOpen :size="14" aria-hidden="true" />{{ t('imagePanel.local') }}
          </button>
          <button type="submit" :form="formId" class="ui-btn h-7 px-2.5"
            :disabled="!prompt.trim() || !model.trim() || referenceChecking">
            <EggFried :size="14" aria-hidden="true" />{{ t(preview && !preview.local ? 'cover.regenerate' : 'cover.generate') }}
          </button>
        </div>
        <input ref="localInput" type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="selectLocal">
      </div>

      <div class="image-preview relative flex min-h-36 w-full items-center justify-center overflow-hidden rounded-2xl border border-border">
        <img v-if="preview" :src="preview.url" :alt="imageDescription" class="image-preview-result block w-full object-contain">
        <div v-else class="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <span class="grid size-11 place-items-center rounded-2xl border border-accent/15 bg-canvas/80 text-accent-ink shadow-sm">
            <ImageIcon :size="20" :stroke-width="1.6" aria-hidden="true" />
          </span>
          <span class="text-sm font-medium text-ink-secondary">{{ t('imagePanel.emptyTitle') }}</span>
          <span class="text-xs leading-relaxed text-ink-muted">{{ t('imagePanel.empty') }}</span>
        </div>
        <div v-if="busy" role="status" class="absolute inset-0 grid place-items-center bg-canvas/75 backdrop-blur-sm">
          <span class="flex items-center gap-2 rounded-full border border-border bg-canvas px-3 py-2 text-xs text-ink-secondary shadow-sm">
            <LoaderCircle :size="15" class="text-accent-ink motion-safe:animate-spin" aria-hidden="true" />
            {{ t(operation) }}
          </span>
        </div>
      </div>
      <p v-if="preview" class="mt-1.5 text-xs tabular-nums text-ink-muted">{{ preview.width }} × {{ preview.height }} px</p>
      <input v-if="preview?.local" v-model="imageDescription" class="image-field image-description mt-2 h-9 w-full px-3"
        :disabled="busy" maxlength="160" :aria-label="t('imagePanel.alt')" :placeholder="t('imagePanel.alt')">
      <p v-if="resultMessage" role="status" class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-accent-ink">
        <CircleCheck :size="14" aria-hidden="true" />{{ t(resultMessage) }}
        <span v-if="savedPercent">{{ t('imagePanel.compressed', { percent: savedPercent }) }}</span>
      </p>

      <form :id="formId" class="mt-4 flex min-w-0 flex-col gap-4" @submit.prevent="prepareImage()">
        <div class="min-w-0">
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span class="ui-tag"><ImagePlus :size="15" aria-hidden="true" />{{ t('imagePanel.reference') }}</span>
            <button v-if="referencePreview" type="button" class="ui-btn h-7 rounded-[10px] px-2.5 text-xs shadow-none"
              :disabled="busy || referenceChecking" @click="removeReference">{{ t('imagePanel.referenceRemove') }}</button>
          </div>
          <button type="button" class="reference-picker flex w-full min-w-0 items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface p-2.5 text-left transition-colors hover:border-accent/50 disabled:cursor-default disabled:opacity-60"
            :disabled="busy || referenceChecking" @click="referenceInput?.click()">
            <img v-if="referencePreview" :src="referencePreview" :alt="t('imagePanel.reference')" class="size-12 shrink-0 rounded-lg object-cover">
            <span v-else class="grid size-12 shrink-0 place-items-center rounded-lg bg-canvas text-accent-ink"><ImagePlus :size="19" aria-hidden="true" /></span>
            <span class="min-w-0">
              <span class="block truncate text-xs font-medium text-ink-secondary">{{ referenceFile?.name || t('imagePanel.referenceChoose') }}</span>
              <span class="mt-1 block text-xs text-ink-muted">{{ t(referencePreview ? 'imagePanel.referenceReplace' : 'imagePanel.referenceHelp') }}</span>
            </span>
          </button>
          <input ref="referenceInput" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" :disabled="busy || referenceChecking" @change="selectReference">
          <p v-if="referenceError" role="alert" class="mt-1.5 text-xs text-ink-secondary">{{ t(referenceError) }}</p>
        </div>
        <div class="min-w-0">
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label :for="promptId" class="ui-tag">
              <AlignLeft :size="15" aria-hidden="true" />{{ t('cover.prompt') }}
            </label>
            <span class="text-xs tabular-nums text-ink-muted">{{ prompt.length }} / 4000</span>
          </div>
          <textarea :id="promptId" v-model="prompt" rows="3" maxlength="4000" :disabled="busy" :placeholder="t('imagePanel.hint')"
            class="image-field min-h-24 w-full resize-y rounded-2xl border border-border bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted hover:border-border-strong disabled:opacity-60" />
        </div>

        <fieldset class="min-w-0" :disabled="busy">
          <legend class="ui-tag mb-1.5">
            <Scan :size="15" aria-hidden="true" />{{ t('cover.size') }}
          </legend>
          <div class="grid grid-cols-4 gap-1.5 @max-[19rem]/image-panel:grid-cols-2">
            <label v-for="option in coverSizes" :key="option" :title="option.replace('x', ' × ')"
              class="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs text-ink-secondary transition-colors hover:border-accent/40 has-checked:border-accent/50 has-checked:bg-accent-soft has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-default">
              <input v-model="size" type="radio" :name="sizeId" :value="option" class="sr-only">
              <span class="shrink-0 rounded-[3px] border border-current" :class="ratios[option].shape" aria-hidden="true" />
              {{ ratios[option].label }}
            </label>
          </div>
          <p class="mt-1.5 text-xs tabular-nums text-ink-muted">{{ size.replace('x', ' × ') }} px</p>
        </fieldset>

        <div class="min-w-0">
          <label :for="modelId" class="ui-tag mb-1.5">
            <Cpu :size="15" aria-hidden="true" />{{ t('cover.model') }}
          </label>
          <div class="model-field relative flex min-w-0 items-center">
            <input :id="modelId" ref="modelInput" v-model.trim="model" maxlength="128" required :disabled="busy" :placeholder="t('imagePanel.modelPlaceholder')"
              role="combobox" aria-autocomplete="list" aria-haspopup="listbox" :aria-controls="modelListId" :aria-expanded="modelOpen"
              :aria-activedescendant="modelOpen && modelCursor >= 0 ? modelListId + '-' + modelCursor : undefined"
              spellcheck="false" autocomplete="off" class="image-field h-10 w-full min-w-0 rounded-xl border border-border bg-surface pr-10 pl-3 text-sm text-ink placeholder:text-ink-muted hover:border-border-strong disabled:opacity-60"
              @focus="openModels" @click="openModels" @input="filterModels" @blur="finishModel" @keydown="modelKey">
            <button ref="modelTrigger" type="button" :popovertarget="modelListId" :disabled="busy"
              :aria-label="t('imagePanel.modelChoices')" :aria-expanded="modelOpen"
              class="absolute right-1 grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-accent-ink disabled:cursor-default"
              @pointerdown.prevent>
              <ChevronDown :size="16" class="transition-transform" :class="{ 'rotate-180': modelOpen }" aria-hidden="true" />
            </button>
            <!-- 顶层弹层避开侧栏裁切，列表限制高度；手动输入仍可用于没有模型列表的服务。 -->
            <div :id="modelListId" ref="modelMenu" popover="auto" role="listbox" :aria-label="t('cover.model')"
              class="model-menu m-auto overflow-hidden rounded-2xl border border-border bg-canvas p-1.5 text-sm text-ink"
              @beforetoggle="toggleModels">
              <p class="px-2 py-1.5 text-xs leading-relaxed text-ink-muted">{{ t('imagePanel.modelHint') }}</p>
              <div class="model-options overflow-y-auto overscroll-contain">
                <div v-for="(item, index) in modelOptions" :id="modelListId + '-' + index" :key="item" role="option"
                  :aria-selected="model === item" class="flex min-h-9 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs text-ink-secondary wrap-anywhere hover:bg-surface-hover aria-selected:text-accent-ink"
                  :class="{ 'bg-accent-soft text-accent-ink': modelCursor === index }"
                  @pointermove="modelCursor = index" @pointerdown.prevent @click="chooseModel(item)">
                  <span class="min-w-0 flex-1">{{ item }}</span>
                  <span v-if="item === defaultModel" class="shrink-0 text-ink-muted">{{ t('imagePanel.defaultModel') }}</span>
                  <Check v-if="model === item" :size="14" class="shrink-0 text-accent-ink" aria-hidden="true" />
                </div>
                <p v-if="modelsLoading" role="status" class="flex items-center gap-2 px-2.5 py-2 text-xs text-ink-muted">
                  <LoaderCircle :size="14" class="motion-safe:animate-spin" aria-hidden="true" />{{ t('imagePanel.loadingModels') }}
                </p>
                <p v-else-if="!modelOptions.length" class="px-2.5 py-2 text-xs text-ink-muted">{{ t('imagePanel.noModels') }}</p>
              </div>
            </div>
          </div>
        </div>

      </form>
    </div>

    <div v-if="error || preview" class="mt-3 shrink-0 border-t border-border pt-3">
      <p v-if="error" role="alert" :class="{ 'mb-2': preview }" class="text-xs leading-relaxed text-ink-secondary">{{ t(error) }}</p>
      <div v-if="preview" class="flex flex-wrap justify-end gap-2">
        <button type="button" class="ui-btn disabled:cursor-default disabled:opacity-50" :disabled="busy" @click="downloadCompressed">
          <Download :size="15" aria-hidden="true" />{{ t('imagePanel.download') }}
        </button>
        <button type="button" class="ui-btn-primary disabled:cursor-default disabled:opacity-50" :disabled="busy" @click="insert">
          <ImagePlus :size="15" aria-hidden="true" />{{ t('imagePanel.insert') }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { AlignLeft, Check, ChevronDown, CircleCheck, Cpu, Download, EggFried, FolderOpen, Image as ImageIcon, ImagePlus, LoaderCircle, Scan } from 'lucide-vue-next'
import { coverMaxBytes, coverModelPattern, coverSizes, imageSavingsPercent, referenceMaxBytes, type ArticleImageUpload, type CoverStatus } from '#shared/articleCover'
import type { useArticleImage } from '~/composables/useArticleImage'

const props = defineProps<{ session: ReturnType<typeof useArticleImage> }>()
const { t } = useI18n()
const endpoint = useRuntimeConfig().app.baseURL + 'api/local/cover'
const formId = useId(), promptId = useId(), modelId = useId(), modelListId = useId(), sizeId = useId()
const prompt = ref('')
const referenceFile = shallowRef<File>()
const referencePreview = ref('')
const referenceInput = useTemplateRef<HTMLInputElement>('referenceInput')
const referenceError = ref('')
const referenceChecking = ref(false)
let referenceVersion = 0
const model = ref('')
const defaultModel = ref('')
const modelQuery = ref('')
let modelEdited = false
const size = ref<typeof coverSizes[number]>(coverSizes[0])
const ratios: Record<typeof coverSizes[number], { label: string, shape: string }> = {
  '1536x1024': { label: '3:2', shape: 'h-3 w-4.5' },
  '1536x864': { label: '16:9', shape: 'h-2.5 w-4.5' },
  '1024x1024': { label: '1:1', shape: 'size-3.5' },
  '1024x1536': { label: '2:3', shape: 'h-4.5 w-3' }
}
const models = ref<string[]>([])
const modelsLoading = ref(false)
const modelOpen = ref(false)
const modelCursor = ref(-1)
const modelInput = useTemplateRef<HTMLInputElement>('modelInput')
const modelTrigger = useTemplateRef<HTMLButtonElement>('modelTrigger')
const modelMenu = useTemplateRef<HTMLDivElement>('modelMenu')
// 不猜测提供商的命名规则；只按作者输入筛选，未列出的模型也能直接使用。
const modelOptions = computed(() => {
  const query = modelQuery.value.toLowerCase()
  return [...new Set([defaultModel.value, ...models.value])].filter(item => item && item.toLowerCase().includes(query)).slice(0, 100)
})
const localInput = useTemplateRef<HTMLInputElement>('localInput')
const preview = shallowRef<{ url: string, image: Blob, local: boolean, width: number, height: number }>()
const imageDescription = ref('')
const operation = ref('cover.generating')
const busy = ref(false)
const error = ref('')
const resultMessage = ref('')
const savedPercent = ref<number | string>(0)
const uploaded = shallowRef<ArticleImageUpload>()
let uploadConfigured: boolean | undefined
let request: AbortController | undefined
let modelsLoaded = false
onMounted(async () => {
  try {
    // 默认值来自服务端；若作者已开始输入，迟到的状态响应不能覆盖手动选择。
    const status = await $fetch<CoverStatus>(endpoint, { method: 'POST', body: { action: 'status' }, retry: 0 })
    uploadConfigured = status.upload
    if (status.model && coverModelPattern.test(status.model)) {
      defaultModel.value = status.model
      if (!modelEdited || !model.value.trim()) model.value = status.model
    } else error.value = 'imagePanel.modelUnavailable'
  } catch { error.value = 'cover.unavailable' }
})
async function selectReference() {
  const input = referenceInput.value
  const file = input?.files?.[0]
  if (input) input.value = ''
  if (!file) return
  const version = ++referenceVersion
  referenceError.value = ''
  if (!file.size || file.size > referenceMaxBytes || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    referenceError.value = 'imagePanel.referenceInvalid'
    referenceChecking.value = false
    return
  }
  referenceChecking.value = true
  const url = URL.createObjectURL(file)
  try {
    // 先解码新图再替换旧图，失败时保留已有参考图；较晚完成的选择不能覆盖新选择。
    const check = new Image()
    check.src = url
    await check.decode()
    if (version !== referenceVersion) { URL.revokeObjectURL(url); return }
    if (referencePreview.value) URL.revokeObjectURL(referencePreview.value)
    referencePreview.value = url
    referenceFile.value = file
  } catch {
    URL.revokeObjectURL(url)
    if (version === referenceVersion) referenceError.value = 'imagePanel.referenceInvalid'
  } finally {
    if (version === referenceVersion) referenceChecking.value = false
  }
}
function removeReference() {
  referenceVersion++
  if (referencePreview.value) URL.revokeObjectURL(referencePreview.value)
  referencePreview.value = ''
  referenceFile.value = undefined
  referenceError.value = ''
  referenceChecking.value = false
}
async function loadModels() {
  if (modelsLoaded || modelsLoading.value) return
  modelsLoaded = true
  modelsLoading.value = true
  try { models.value = (await $fetch<{ models: string[] }>(endpoint, { method: 'POST', body: { action: 'models' }, retry: 0 })).models }
  catch { modelsLoaded = false }
  finally { modelsLoading.value = false }
}
function openModels() {
  if (!modelOpen.value && !busy.value) modelTrigger.value?.click()
}
function toggleModels(event: ToggleEvent) {
  modelOpen.value = event.newState === 'open'
  modelCursor.value = -1
  if (modelOpen.value) { modelQuery.value = ''; void loadModels() }
}
function filterModels() {
  modelEdited = true
  modelQuery.value = model.value.trim()
  modelCursor.value = -1
  if (!modelOpen.value) {
    openModels()
    modelQuery.value = model.value.trim()
  }
}
function finishModel() {
  // 保留可编辑状态；失焦时若删空则恢复服务端默认值，不悄悄覆盖非空的手动输入。
  if (!model.value.trim() && defaultModel.value) model.value = defaultModel.value
}
function chooseModel(item: string) {
  model.value = item
  modelEdited = true
  modelMenu.value?.hidePopover()
  modelInput.value?.focus({ preventScroll: true })
}
function modelKey(event: KeyboardEvent) {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === 'Tab') { modelMenu.value?.hidePopover(); return }
  if (event.key === 'Escape' && modelOpen.value) { event.preventDefault(); modelMenu.value?.hidePopover(); return }
  if (event.key === 'Enter' && modelOpen.value) {
    event.preventDefault()
    const item = modelOptions.value[modelCursor.value]
    if (item !== undefined) chooseModel(item)
    else modelMenu.value?.hidePopover()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  openModels()
  const last = modelOptions.value.length - 1
  if (last < 0) return
  modelCursor.value = modelCursor.value < 0 ? (event.key === 'ArrowDown' ? 0 : last)
    : Math.max(0, Math.min(last, modelCursor.value + (event.key === 'ArrowDown' ? 1 : -1)))
  nextTick(() => document.getElementById(modelListId + '-' + modelCursor.value)?.scrollIntoView({ block: 'nearest' }))
}
function cancel() { request?.abort() }

function selectLocal() {
  const input = localInput.value
  const file = input?.files?.[0]
  if (input) input.value = ''
  if (file) void prepareImage(file)
}

function generate(description: string, signal: AbortSignal) {
  const selectedReference = referenceFile.value
  let body: FormData | { action: string, prompt: string, size: string, model: string }
  if (selectedReference) {
    body = new FormData()
    body.set('action', 'generate')
    body.set('prompt', description)
    body.set('size', size.value)
    body.set('model', model.value)
    body.set('image', selectedReference)
  } else body = { action: 'generate', prompt: description, size: size.value, model: model.value }
  return $fetch<Blob>(endpoint, { method: 'POST', responseType: 'blob', retry: 0, signal, body })
}

async function prepareImage(file?: File) {
  if (request) return
  // 本地图片不发送给生图服务，也不把文件名或之前的提示词写入文章。
  const description = file ? '' : prompt.value.trim()
  if (!file && (!description || referenceChecking.value)) return
  if (!file && (!model.value.trim() || !coverModelPattern.test(model.value))) { error.value = 'cover.modelError'; return }
  const controller = new AbortController()
  operation.value = file ? 'imagePanel.loading' : 'cover.generating'
  request = controller; busy.value = true; error.value = ''; resultMessage.value = ''
  try {
    const blob = file ?? await generate(description, controller.signal)
    if (!blob.size || blob.size > coverMaxBytes || !/^image\/(jpeg|png|webp|gif|avif)$/.test(blob.type)) throw new Error()
    const url = URL.createObjectURL(blob)
    const check = new Image()
    try {
      check.src = url
      await check.decode()
      controller.signal.throwIfAborted()
    } catch (cause) { URL.revokeObjectURL(url); throw cause }
    // 成功解码后才替换候选图，失败或取消时保留原图。
    if (preview.value) URL.revokeObjectURL(preview.value.url)
    preview.value = { url, image: blob, local: Boolean(file), width: check.naturalWidth, height: check.naturalHeight }
    imageDescription.value = description
    uploaded.value = undefined
  } catch (cause) {
    if (controller.signal.aborted) return
    if (file) error.value = 'cover.invalid'
    else error.value = (cause as { status?: number }).status === 503 ? 'cover.configure'
      : referenceFile.value ? 'imagePanel.referenceServiceError' : 'cover.generateError'
  } finally { if (request === controller) { request = undefined; busy.value = false } }
}
const imageHeaders = { 'Content-Type': 'application/octet-stream', 'X-Article-Image': 'body' }

async function downloadCompressed() {
  if (request || !preview.value) return
  const { image } = preview.value
  const controller = new AbortController()
  operation.value = 'imagePanel.compressing'
  request = controller; busy.value = true; error.value = ''; resultMessage.value = ''
  try {
    const blob = await $fetch<Blob>(endpoint, {
      method: 'POST', headers: imageHeaders, body: image, responseType: 'blob', signal: controller.signal, retry: 0
    })
    controller.signal.throwIfAborted()
    if (!blob.size || !/^image\/(jpeg|png|webp|gif|avif)$/.test(blob.type)) throw new Error()
    const link = document.createElement('a')
    const name = image instanceof File ? image.name.replace(/\.[^.]+$/, '') : 'article-image'
    link.download = name + '-compressed.' + blob.type.slice(6).replace('jpeg', 'jpg')
    link.href = URL.createObjectURL(blob)
    try { link.click() } finally { URL.revokeObjectURL(link.href) }
    savedPercent.value = imageSavingsPercent({ originalBytes: image.size, uploadedBytes: blob.size })
    resultMessage.value = savedPercent.value ? 'imagePanel.downloaded' : 'imagePanel.original'
  } catch {
    if (!controller.signal.aborted) error.value = 'imagePanel.compressionError'
  } finally { if (request === controller) { request = undefined; busy.value = false } }
}

async function insert() {
  if (request || !preview.value) return
  resultMessage.value = ''
  if (uploadConfigured === false) { error.value = 'cover.cosHelp'; return }
  const target = props.session.capture()
  if (!props.session.available(target)) { error.value = 'imagePanel.moved'; return }
  const controller = new AbortController()
  operation.value = 'cover.uploading'
  request = controller; busy.value = true; error.value = ''
  try {
    // 只在作者采用图片时上传。位置失效后保留已上传地址，重新插入不会创建重复对象。
    if (!uploaded.value) {
      uploaded.value = await $fetch<ArticleImageUpload>(endpoint, { method: 'PUT', retry: 0, signal: controller.signal,
        headers: imageHeaders, body: preview.value.image })
    }
    controller.signal.throwIfAborted()
    if (props.session.insertImage(target, uploaded.value.url, imageDescription.value)) {
      savedPercent.value = imageSavingsPercent(uploaded.value)
      resultMessage.value = 'imagePanel.inserted'
    } else error.value = 'imagePanel.moved'
  } catch (cause) {
    if (!controller.signal.aborted) error.value = (cause as { status?: number }).status === 503 ? 'cover.cosHelp' : 'imagePanel.uploadError'
  }
  finally { if (request === controller) { request = undefined; busy.value = false } }
}
onDeactivated(() => { cancel(); modelMenu.value?.hidePopover() })
onBeforeUnmount(() => { cancel(); removeReference(); if (preview.value) URL.revokeObjectURL(preview.value.url) })
</script>

<style scoped>
@reference "../assets/css/main.css";

.image-preview-actions .ui-btn {
  @apply rounded-[10px] text-xs shadow-none disabled:cursor-default disabled:opacity-50;
}
.image-description {
  @apply rounded-xl border border-border bg-surface text-sm text-ink placeholder:text-ink-muted hover:border-border-strong disabled:opacity-60;
}
/* 预览区始终保留清晰边界；亮暗主题共用语义色，生成后完整展示原图。 */
.image-preview {
  background: radial-gradient(ellipse at 50% 20%, var(--ui-accent-soft), transparent 70%), var(--ui-surface-subtle);
}
.image-preview-result {
  max-height: min(32vh, 18rem);
}
/* 固定预留滚动条槽，内容高度变化时不改变面板和按钮的可用宽度。 */
.image-panel-scroll, .model-options {
  scrollbar-gutter: stable;
}
/* 滚动区为焦点环预留空间，输入框沿用文章信息表单的焦点样式。 */
.image-field:focus {
  border-color: var(--ui-accent);
  background: var(--ui-canvas);
  box-shadow: 0 0 0 3px var(--ui-accent-soft);
}
.image-field:focus-visible {
  outline: none;
}
.model-field {
  anchor-name: --image-model-field;
}
.model-menu {
  width: min(24rem, calc(100vw - 1.5rem));
  max-height: min(17rem, calc(100dvh - 2rem));
  box-shadow: var(--ui-shadow-float);
}
.model-options {
  max-height: min(12rem, 50dvh);
  scrollbar-width: thin;
}
/* 支持锚点定位时贴近输入框，空间不足时让浏览器翻转到另一侧。 */
@supports (position-area: top) {
  .model-menu {
    position-anchor: --image-model-field;
    position-area: top;
    position-try-fallbacks: flip-block;
    position-try-order: most-height;
    inset: auto;
    width: min(anchor-size(width), calc(100vw - 1.5rem));
    margin: 0.5rem 0;
  }
}
</style>
