<template>
  <section class="assistant-chat flex min-h-0 flex-1 flex-col text-sm text-ink" :aria-label="t('assistant.assistant')">
    <div ref="feed" role="log" :aria-label="t('assistant.assistant')" class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
      <div v-if="!entries.length && !pending" class="mx-auto flex min-h-full max-w-72 flex-col items-center justify-center gap-4 text-center">
        <span class="grid size-13 place-items-center rounded-card bg-accent-soft text-accent-ink">
          <Feather :size="25" :stroke-width="1.75" aria-hidden="true" />
        </span>
        <p class="m-0 text-sm leading-relaxed text-balance text-ink-secondary">{{ t('assistant.start' + mode) }}</p>
      </div>
      <div v-for="entry in entries" :key="entry.id" class="mb-4 last:mb-0">
        <p v-if="entry.role === 'user'" class="assistant-question">{{ entry.text }}</p>
        <template v-else>
          <p class="mb-1 flex items-center gap-1.5 text-xs font-medium text-accent-ink"><Sparkles :size="13" />{{ t('assistant.' + entry.mode) }}</p>
          <img v-if="entry.image" :src="entry.image.preview" :alt="entry.text" class="mb-2 block max-h-56 w-full rounded-xl bg-surface object-contain">
          <p v-else class="m-0 leading-7 wrap-anywhere whitespace-pre-wrap">{{ entry.text }}</p>
          <p v-if="entry.applied" class="mt-2 flex items-center gap-1 text-xs text-ink-muted"><Check :size="14" />{{ t('assistant.applied') }}</p>
          <template v-else-if="entry.target">
            <button v-if="session.available(entry.target)" type="button" class="ui-btn mt-2" :disabled="!!busy" @click="applyText(entry)">
              <Replace :size="14" />{{ t(entry.target.selected ? 'assistant.replaceSelection' : 'assistant.replaceArticle') }}
            </button>
            <p v-else class="mt-2 text-xs leading-relaxed text-ink-muted">{{ t('assistant.stale') }}</p>
          </template>
          <button v-else-if="entry.image" type="button" class="ui-btn mt-1" :disabled="!!busy" @click="insert(entry)">
            <ImagePlus :size="15" />{{ t('assistant.insert') }}
          </button>
        </template>
      </div>
      <p v-if="pending" class="assistant-question">{{ pending }}</p>
    </div>
    <p v-if="busy" role="status" class="my-2 flex items-center gap-2 text-xs text-ink-muted"><LoaderCircle :size="14" class="motion-safe:animate-spin" />{{ t(busy === 'upload' ? 'cover.uploading' : 'assistant.working') }}</p>
    <p v-if="error" role="alert" class="my-2 text-xs leading-relaxed text-ink-secondary">{{ t(error) }}</p>
    <div v-if="entries.length || showContext" class="mb-2 flex items-center gap-2 px-1 text-xs text-ink-muted">
      <span v-if="mode === 'image'">{{ sendDescription }}</span>
      <span v-else-if="session.selected.value" class="flex items-center gap-1 text-accent-ink"><TextSelect :size="14" />{{ sendDescription }}</span>
      <button v-if="entries.length" type="button" :aria-label="t('assistant.clear')" :title="t('assistant.clear')"
        class="ml-auto flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 hover:bg-surface-hover hover:text-ink" :disabled="!!busy" @click="clear">
        <ListRestart :size="15" /><span v-if="!showContext">{{ t('assistant.clear') }}</span>
      </button>
    </div>
    <form class="shrink-0 rounded-3xl border border-border-strong bg-surface p-2.5 shadow-xs transition-shadow focus-within:border-accent/60 focus-within:ring-3 focus-within:ring-accent-soft" @submit.prevent="send">
      <textarea v-model="draft" rows="3" maxlength="4000" :aria-label="t('assistant.prompt')" :aria-description="sendDescription" :placeholder="t('assistant.hint' + mode)"
        class="block field-sizing-content max-h-40 min-h-16 w-full resize-none bg-transparent px-1.5 pt-1 text-sm leading-relaxed placeholder:text-ink-muted" @keydown="shortcut" />
      <div class="assistant-controls @container/controls mt-2 flex items-center gap-1.5">
        <ArticleAssistantControls v-model:mode="mode" v-model:model="models[service]" :disabled="!!busy" @update:mode="error = ''" @update:model="error = ''" />
        <button v-if="busy" type="button" class="assistant-send" :aria-label="t('common.cancel')" :title="t('common.cancel')" @click="cancel"><Square :size="14" /></button>
        <button v-else type="submit" class="assistant-send" :aria-label="t('assistant.send')" :title="sendDescription" :disabled="!draft.trim()">
          <ArrowUp :size="18" :stroke-width="2.25" />
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { ArrowUp, Check, Feather, ImagePlus, ListRestart, LoaderCircle, Replace, Sparkles, Square, TextSelect } from 'lucide-vue-next'
import type { AssistantTarget, useArticleAssistant } from '~/composables/useArticleAssistant'
import { assistantService, type AssistantMode } from '#shared/articleAssistant'
import { coverMaxBytes, coverSizes } from '#shared/articleCover'

interface Entry {
  id: number
  role: 'user' | 'assistant'
  mode: AssistantMode
  text: string
  target?: AssistantTarget
  image?: { blob: Blob, preview: string, uploaded?: string }
  applied?: boolean
}
const props = defineProps<{ title: string, session: ReturnType<typeof useArticleAssistant> }>()
const { t } = useI18n()
const api = useRuntimeConfig().app.baseURL + 'api/local/'
const mode = ref<AssistantMode>('chat')
// 对话和改写共用文字服务。配图单独记住本次编辑选定的模型，留空时沿用服务端默认值。
const service = computed(() => assistantService(mode.value))
const models = reactive({ writing: '', cover: '' })
const showContext = computed(() => mode.value === 'image' || props.session.selected.value)
const sendDescription = computed(() => t(mode.value === 'image' ? 'cover.cost' : props.session.selected.value ? 'assistant.selection' : 'assistant.article'))
const draft = ref('')
const entries = ref<Entry[]>([])
const pending = ref('')
const error = ref('')
const busy = ref<'generate' | 'upload'>()
const feed = useTemplateRef<HTMLElement>('feed')
let active: AbortController | undefined
let sequence = 0

function scrollEnd() {
  nextTick(() => { if (feed.value) feed.value.scrollTop = feed.value.scrollHeight })
}

function clear() {
  for (const item of entries.value) if (item.image) URL.revokeObjectURL(item.image.preview)
  entries.value = []
  pending.value = ''
  error.value = ''
}

function cancel() {
  active?.abort()
  active = undefined
  busy.value = undefined
  if (pending.value && !draft.value) draft.value = pending.value
  pending.value = ''
}

// 历史只发送最近完整的文字轮次。图片的二进制数据和 COS 地址不随文字会话提交。
function history() {
  const result: { role: 'user' | 'assistant', content: string }[] = []
  let size = 0
  for (let i = entries.value.length - 2; i >= 0 && result.length < 10; i -= 2) {
    const question = entries.value[i]!
    const reply = entries.value[i + 1]!
    if (reply.mode === 'image') continue
    size += question.text.length + reply.text.length
    if (size > 24000) break
    result.unshift({ role: 'user', content: question.text }, { role: 'assistant', content: reply.text })
  }
  return result
}

async function picture(prompt: string, model: string, signal: AbortSignal) {
  // 生成接口会在调用上游前检查生图与上传配置。这里只传本轮模型和画面描述，不附带正文。
  const blob = await $fetch<Blob>(api + 'cover', { method: 'POST', responseType: 'blob', retry: 0, signal,
    body: { action: 'generate', prompt, size: coverSizes[0], model } })
  if (!blob.size || blob.size > coverMaxBytes || !blob.type.startsWith('image/')) throw new Error('cover.generateError')
  const preview = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = preview
    await image.decode()
    signal.throwIfAborted()
    return { blob, preview }
  } catch (cause) { URL.revokeObjectURL(preview); throw cause }
}

async function send() {
  const prompt = draft.value.trim()
  if (active || !prompt) return
  const task = mode.value
  const model = models[service.value]
  const target = props.session.capture()
  error.value = ''
  if (task !== 'image' && target.text.length > 32000) { error.value = 'assistant.tooLong'; return }
  const controller = new AbortController()
  active = controller
  const signal = controller.signal
  busy.value = 'generate'
  pending.value = prompt
  draft.value = ''
  scrollEnd()
  try {
    const reply: Entry = { id: ++sequence, role: 'assistant', mode: task, text: prompt }
    if (task === 'image') reply.image = await picture(prompt, model, signal)
    else {
      const result = await $fetch<{ proposal: string }>(api + 'writing', { method: 'POST', retry: 0, signal,
        body: { task, model, prompt, text: target.text, title: props.title, history: history() } })
      reply.text = result.proposal
      if (task === 'rewrite') reply.target = { ...target, text: '' }
    }
    signal.throwIfAborted()
    entries.value.push({ id: ++sequence, role: 'user', mode: task, text: prompt }, reply)
    scrollEnd()
  } catch (cause) {
    if (signal.aborted) return
    if (!draft.value) draft.value = prompt
    const missingConfig = (cause as { status?: number }).status === 503
    error.value = task === 'image'
      ? (missingConfig ? 'cover.configure' : 'cover.generateError')
      : (missingConfig ? 'editor.noModel' : 'editor.aiError')
  } finally {
    if (active === controller) { active = undefined; busy.value = undefined; pending.value = '' }
  }
}

function applyText(entry: Entry) {
  if (!entry.target || busy.value) return
  if (props.session.replace(entry.target, entry.text)) { entry.applied = true; error.value = '' }
  else error.value = 'assistant.applyFailed'
}

async function insert(entry: Entry) {
  const image = entry.image
  if (active || !image) return
  const target = props.session.capture()
  if (!props.session.available(target)) { error.value = 'assistant.stale'; return }
  const controller = new AbortController()
  active = controller
  busy.value = 'upload'
  error.value = ''
  try {
    // 先确认再上传。上传时若正文改变则保留已上传地址，重试插入不会再次创建 COS 对象。
    if (!image.uploaded) {
      const { url } = await $fetch<{ url: string }>(api + 'cover', { method: 'PUT', retry: 0, signal: controller.signal,
        headers: { 'Content-Type': 'application/octet-stream', 'X-Article-Image': 'body' }, body: image.blob })
      image.uploaded = url
    }
    controller.signal.throwIfAborted()
    if (props.session.insertImage(target, image.uploaded, entry.text)) entry.applied = true
    else error.value = 'assistant.imageMoved'
  } catch {
    if (!controller.signal.aborted) error.value = 'assistant.uploadError'
  } finally {
    if (active === controller) { active = undefined; busy.value = undefined }
  }
}

function shortcut(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  void send()
}

onDeactivated(cancel)
onBeforeUnmount(() => { cancel(); clear() })
</script>

<style scoped>
.assistant-question {
  width: fit-content;
  max-width: 90%;
  margin-inline-start: auto;
  padding: .55rem .8rem;
  border-radius: .9rem .9rem .3rem .9rem;
  background: var(--ui-accent-soft);
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
/* 输入区与工具行共用外层焦点环，避免站点默认轮廓在文本区内再画一个方框。 */
.assistant-chat textarea:focus-visible { outline: none; }
.assistant-controls { anchor-name: --article-assistant-controls; }
.assistant-send {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  margin-inline-start: auto;
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
  background: var(--ui-accent);
  color: white;
  cursor: pointer;
}
.assistant-send:hover:enabled { background: var(--ui-accent-hover); }
button:disabled { opacity: .5; cursor: default; }
</style>
