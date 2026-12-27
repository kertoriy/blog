<template>
  <NodeViewWrapper as="div" class="md-terminal md-terminal-editor" :class="{ 'is-selected': selected }" :data-lang="language || 'terminal'">
    <div class="md-terminal-bar" contenteditable="false">
      <span class="md-terminal-dots" aria-hidden="true">
        <i /><i /><i />
      </span>
      <input
        type="text"
        class="md-terminal-lang md-terminal-lang-input"
        spellcheck="false"
        :value="language"
        placeholder="terminal"
        aria-label="Language"
        @input="onLangInput"
        @keydown.enter.prevent="focusCode"
        @mousedown.stop
      >
      <div class="md-terminal-actions">
        <button
          type="button"
          class="article-code-copy"
          :data-state="copyState || undefined"
          :aria-label="t('article.copyCode')"
          :disabled="copying"
          @mousedown.prevent
          @click="copyCode"
        >
          <Check v-if="copyState === 'success'" :size="13" aria-hidden="true" />
          <Copy v-else :size="13" aria-hidden="true" />
          <span aria-live="polite">{{ copyLabel }}</span>
        </button>
      </div>
    </div>
    <pre class="md-pre"><NodeViewContent as="code" /></pre>
  </NodeViewWrapper>
</template>

<script setup lang="ts">
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import { Check, Copy } from 'lucide-vue-next'

const props = defineProps(nodeViewProps)
const { t } = useI18n()

const language = computed(() => typeof props.node.attrs.language === 'string' ? props.node.attrs.language : '')
const copying = ref(false)
const copyState = ref<'' | 'success' | 'error'>('')
let resetTimer: ReturnType<typeof setTimeout> | undefined

const copyLabel = computed(() => {
  if (copyState.value === 'success') return t('common.copied')
  if (copyState.value === 'error') return t('article.copyFailed')
  return t('common.copy')
})

function onLangInput(event: Event) {
  const value = (event.target as HTMLInputElement).value.replace(/[^a-zA-Z0-9_+#.-]/g, '').slice(0, 24)
  props.updateAttributes({ language: value || null })
}

function focusCode() {
  const pos = props.getPos()
  if (typeof pos !== 'number') return
  const target = Math.min(pos + 1, props.editor.state.doc.content.size)
  props.editor.chain().focus(target).run()
}

async function copyCode() {
  if (copying.value) return
  clearTimeout(resetTimer)
  copying.value = true
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(props.node.textContent ?? '')
    copyState.value = 'success'
  }
  catch {
    copyState.value = 'error'
  }
  finally {
    copying.value = false
    resetTimer = setTimeout(() => {
      copyState.value = ''
    }, 2000)
  }
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<style>
.md-prose .md-terminal-editor.is-selected {
  outline: 2px solid color-mix(in srgb, var(--ui-accent) 50%, transparent);
  outline-offset: 2px;
}

.md-prose .md-terminal-lang-input {
  width: 7.5rem;
  max-width: 100%;
  border: 0;
  border-radius: 0.3rem;
  background: transparent;
  padding: 0.125rem 0.35rem;
  text-align: center;
  outline: none;
  transition: background-color 140ms ease, color 140ms ease;
}

.md-prose .md-terminal-lang-input:hover,
.md-prose .md-terminal-lang-input:focus {
  background: var(--article-terminal-hover-bg);
  color: var(--article-terminal-ink);
}

.md-prose .md-terminal-lang-input::placeholder {
  color: inherit;
  opacity: 0.65;
}
</style>
