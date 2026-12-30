<template>
  <article
    class="note-card relative flex h-full min-h-[13.5rem] min-w-0 flex-col px-4.5 pt-4 pb-3.5"
    :style="{ '--tag-tint': noteTagColors[note.tag] }"
  >
    <span class="note-card-tape pointer-events-none absolute -top-[5px] left-1/2 h-[10px] w-13 -translate-x-1/2" aria-hidden="true" />

    <header class="flex items-center justify-between gap-2 pb-2.5">
      <button
        type="button"
        class="note-tag-chip inline-flex h-[24px] cursor-pointer items-center gap-1.5 px-2.5"
        :class="{ 'is-active': filter === note.tag }"
        :aria-pressed="filter === note.tag"
        @click="emit('select-tag', note.tag)"
      >
        <i class="note-tag-dot size-1.5 shrink-0" aria-hidden="true" />
        <span>{{ t('notes.tags.' + note.tag) }}</span>
      </button>
    </header>

    <!-- 渲染器会先转义原始 HTML，避免 Markdown 内容注入页面 -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div lang="zh-CN" class="note-body flex min-w-0 flex-1 flex-col gap-2.5 overflow-x-auto break-words" v-html="note.html" />

    <footer class="note-card-footer mt-auto pt-3">
      <div class="note-footer-bar flex items-center justify-between gap-2 pt-2.5">
        <time
          class="note-footer-meta inline-flex min-w-0 items-center gap-1.5 truncate tabular-nums"
          :datetime="note.date.replace(' ', 'T')"
        >
          <CalendarDays :size="12" class="shrink-0 opacity-80" aria-hidden="true" />
          <span>{{ formattedDate }}</span>
        </time>
        <span class="note-footer-meta shrink-0 whitespace-nowrap tabular-nums">
          {{ t('count.characters', note.wordCount) }}
        </span>
      </div>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { CalendarDays } from 'lucide-vue-next'
import type { NoteItem, NoteTag } from '#shared/notes'
import { noteTagColors } from '~/utils/noteTagColors'

export interface RenderedNote extends NoteItem {
  html: string
}

const props = defineProps<{
  note: RenderedNote
  filter: string
}>()

const emit = defineEmits<{
  'select-tag': [tag: NoteTag]
}>()

const { t } = useI18n()

const formattedDate = computed(() => {
  const day = props.note.date.slice(0, 10)
  const time = props.note.date.slice(11)
  return time && time !== '00:00' ? `${day} · ${time}` : day
})
</script>

<style>
/* 需要跨根节点的 :root[data-theme="dark"] 选择器匹配暗色便签，沿用非 scoped 样式块避免 Vue 截断后缀选择器。 */
.note-card {
  --tag-tint: var(--ui-accent);
  --note-paper: var(--ui-canvas);
  --note-ink: var(--ui-ink);
  --note-ink-secondary: var(--ui-ink-secondary);
  --note-ink-muted: var(--ui-ink-muted);
  --note-border: var(--ui-border);
  --note-border-strong: var(--ui-border-strong);
  --note-accent-ink: var(--ui-accent-ink);
  --note-code-bg: var(--ui-code-bg);
  --note-code-ink: var(--ui-code-ink);
  --note-surface-subtle: var(--ui-surface-subtle);
  border: 1px solid color-mix(in srgb, var(--tag-tint) 18%, var(--note-border));
  border-radius: var(--ui-radius-card);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--tag-tint) 6.5%, var(--note-paper)) 0%,
    color-mix(in srgb, var(--tag-tint) 2%, var(--note-paper)) 38%,
    var(--note-paper) 100%
  );
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill), 0 0 0 5px var(--ui-hover-ring-edge);
  transition:
    border-color 220ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1),
    background 220ms ease;
}

/* 暗色模式下使用亮色便利贴纸面，像贴在深色面板上的彩色便签；亮色模式保持不变。 */
:root[data-theme="dark"] .note-card {
  color-scheme: light;
  --note-paper: #f7f6fa;
  --note-ink: #17141d;
  --note-ink-secondary: #4a4554;
  --note-ink-muted: #6f687c;
  --note-border: #e5e2ec;
  --note-border-strong: #d4cfe0;
  --note-accent-ink: #6a24d6;
  --note-code-bg: #eeecf4;
  --note-code-ink: #4e4959;
  --note-surface-subtle: #f1eff6;
  border-color: color-mix(in srgb, var(--tag-tint) 28%, var(--note-border));
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--tag-tint) 13%, var(--note-paper)) 0%,
    color-mix(in srgb, var(--tag-tint) 4.5%, var(--note-paper)) 42%,
    var(--note-paper) 100%
  );
  box-shadow:
    0 0 0 4px var(--ui-hover-ring-fill),
    0 0 0 5px var(--ui-hover-ring-edge),
    0 8px 20px rgb(0 0 0 / 0.24);
}

.note-card:hover {
  border-color: color-mix(in srgb, var(--tag-tint) 40%, var(--note-border-strong));
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill-strong), 0 0 0 5px var(--ui-hover-ring-edge-strong);
}

:root[data-theme="dark"] .note-card:hover {
  border-color: color-mix(in srgb, var(--tag-tint) 52%, var(--note-border-strong));
  box-shadow:
    0 0 0 4px var(--ui-hover-ring-fill-strong),
    0 0 0 5px var(--ui-hover-ring-edge-strong),
    0 10px 24px rgb(0 0 0 / 0.32);
}

.note-card-tape {
  border-radius: 3px;
  border: 1px solid color-mix(in srgb, var(--tag-tint) 40%, var(--note-border));
  background: color-mix(in srgb, var(--tag-tint) 26%, var(--note-paper));
  box-shadow: 0 1px 2px rgb(24 18 36 / 0.08);
  transition: background-color 200ms ease, border-color 200ms ease;
}

:root[data-theme="dark"] .note-card-tape {
  border-color: color-mix(in srgb, var(--tag-tint) 48%, var(--note-border));
  background: color-mix(in srgb, var(--tag-tint) 36%, #ffffff);
  box-shadow: 0 2px 4px rgb(0 0 0 / 0.22);
}

.note-card:hover .note-card-tape {
  border-color: color-mix(in srgb, var(--tag-tint) 56%, var(--note-border-strong));
  background: color-mix(in srgb, var(--tag-tint) 38%, var(--note-paper));
}

:root[data-theme="dark"] .note-card:hover .note-card-tape {
  border-color: color-mix(in srgb, var(--tag-tint) 62%, var(--note-border-strong));
  background: color-mix(in srgb, var(--tag-tint) 46%, #ffffff);
}

.note-tag-chip {
  border: 1px solid color-mix(in srgb, var(--tag-tint) 26%, var(--note-border));
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--tag-tint) 8%, var(--note-paper));
  color: var(--note-ink-secondary);
  font-size: 11.5px;
  font-weight: 550;
  line-height: 1;
  transition: border-color 150ms ease, background-color 150ms ease, color 150ms ease;
}

:root[data-theme="dark"] .note-tag-chip {
  background-color: color-mix(in srgb, var(--tag-tint) 11%, #ffffff);
}

.note-tag-chip:hover {
  border-color: color-mix(in srgb, var(--tag-tint) 48%, var(--note-border-strong));
  background-color: color-mix(in srgb, var(--tag-tint) 14%, var(--note-paper));
  color: var(--note-ink);
}

.note-tag-chip.is-active {
  border-color: color-mix(in srgb, var(--tag-tint) 56%, var(--note-border-strong));
  background-color: color-mix(in srgb, var(--tag-tint) 16%, var(--note-paper));
  color: var(--note-ink);
}

.note-tag-dot {
  border-radius: 999px;
  background-color: var(--tag-tint);
}

.note-body {
  color: var(--note-ink);
  font-size: 14px;
  line-height: 1.78;
}

.note-body .md-p,
.note-body .md-h1,
.note-body .md-h2,
.note-body .md-h3,
.note-body .md-h4,
.note-body .md-h5,
.note-body .md-h6 {
  margin: 0;
}

.note-body .md-h1,
.note-body .md-h2,
.note-body .md-h3,
.note-body .md-h4,
.note-body .md-h5,
.note-body .md-h6 {
  font-weight: 600;
  color: var(--note-ink);
}

.note-body .md-h1,
.note-body .md-h2 {
  font-size: 1.05rem;
  line-height: 1.5;
}

.note-body .md-h3,
.note-body .md-h4,
.note-body .md-h5,
.note-body .md-h6 {
  font-size: 0.95rem;
  line-height: 1.45;
}

.note-body .md-link {
  color: var(--note-accent-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.note-body .md-inline-code {
  padding: 0.1rem 0.35rem;
  border-radius: 0.375rem;
  background-color: var(--note-code-bg);
  color: var(--note-code-ink);
  font-family: var(--font-mono);
  font-size: 0.85em;
}

.note-body .md-terminal {
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--note-border);
  border-radius: 10px;
  background-color: var(--note-code-bg);
}

.note-body .md-terminal-bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.65rem;
  border-bottom: 1px solid var(--note-border);
  background-color: var(--note-surface-subtle);
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--note-ink-muted);
}

.note-body .md-terminal-dots {
  display: inline-flex;
  gap: 4px;
}

.note-body .md-terminal-dots i {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background-color: var(--note-border-strong);
}

.note-body .md-pre {
  margin: 0;
  padding: 0.65rem 0.75rem;
  overflow-x: auto;
  background-color: var(--note-code-bg);
  color: var(--note-code-ink);
  font-family: var(--font-mono);
  font-size: 0.82em;
  line-height: 1.6;
}

.note-body .md-quote {
  margin: 0;
  padding-left: 0.75rem;
  border-left: 2px solid color-mix(in srgb, var(--tag-tint) 65%, var(--note-border-strong));
  color: var(--note-ink-secondary);
}

.note-body .md-ul,
.note-body .md-ol {
  margin: 0;
  padding-left: 1.35rem;
}

.note-body .md-ul {
  list-style-type: disc;
}

.note-body .md-ol {
  list-style-type: decimal;
}

.note-body .md-hr {
  margin-block: 0.25rem;
  border: 0;
  border-top: 1px dashed var(--note-border-strong);
}

.note-body .md-image {
  max-width: 100%;
  border-radius: 10px;
  border: 1px solid var(--note-border);
}

.note-footer-bar {
  border-top: 1px dashed color-mix(in srgb, var(--note-border) 85%, transparent);
}

.note-footer-meta {
  color: var(--note-ink-muted);
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.25;
}
</style>
