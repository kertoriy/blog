<template>
  <section class="mb-5 grid gap-3 rounded-2xl border border-border bg-surface p-4" :aria-label="t('editor.ai')">
    <p class="m-0 text-sm text-ink-secondary">{{ t('editor.aiHelp') }}</p>
    <div class="flex flex-wrap gap-2">
      <button v-for="task in tasks" :key="task" type="button" class="new-action" :disabled="busy || !text.trim() || text.length > 32000" @click="generate(task)">{{ t(task === 'summary' ? 'editor.summaryAction' : 'editor.polish') }}</button>
      <button v-if="busy" type="button" class="new-action" @click="reset">{{ t('common.cancel') }}</button>
    </div>
    <p v-if="busy || error || text.length > 32000" class="m-0 text-sm text-ink-muted" role="status">{{ busy ? t('editor.generating') : error || t('editor.aiLength') }}</p>
    <template v-if="suggestion">
      <pre class="m-0 max-h-64 overflow-auto rounded-xl border border-border bg-canvas p-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap">{{ suggestion.text }}</pre>
      <div class="flex gap-2">
        <button type="button" class="new-action is-primary" @click="apply">{{ t('editor.apply') }}</button>
        <button type="button" class="new-action" @click="reset">{{ t('editor.discard') }}</button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
type Task = 'polish' | 'summary'
const tasks = ['polish', 'summary'] as const
const props = defineProps<{ text: string, summary: string }>()
const emit = defineEmits<{ apply: [task: Task, suggestion: string] }>()
const { t } = useI18n()
const endpoint = useRuntimeConfig().app.baseURL + 'api/local/writing'
const busy = ref(false)
const error = ref('')
const suggestion = ref<{ task: Task, text: string } | null>(null)
let request: AbortController | undefined

function reset() {
  request?.abort()
  request = undefined
  busy.value = false
  error.value = ''
  suggestion.value = null
}

async function generate(task: Task) {
  reset()
  const current = new AbortController()
  request = current
  busy.value = true
  try {
    const result = await $fetch<{ proposal: string }>(endpoint, {
      method: 'POST', body: { task, text: props.text }, signal: current.signal, retry: 0
    })
    if (request === current) suggestion.value = { task, text: result.proposal }
  } catch (cause) {
    if (request === current) error.value = t((cause as { status?: number }).status === 503 ? 'editor.noModel' : 'editor.aiError')
  } finally {
    if (request === current) busy.value = false
  }
}

function apply() {
  if (suggestion.value) emit('apply', suggestion.value.task, suggestion.value.text)
  reset()
}

// 文本或摘要变化后旧建议立即失效，迟到的响应也不能覆盖作者的新输入。
watch(() => [props.text, props.summary], reset, { flush: 'sync' })
onDeactivated(reset)
onBeforeUnmount(reset)
</script>
