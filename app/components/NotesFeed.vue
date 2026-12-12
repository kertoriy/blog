<template>
  <div>
    <ol class="chat-feed my-0 flex w-full min-w-0 list-none flex-col gap-7 pb-2 pl-0" :aria-label="t('notes.feed')">
      <li v-for="note in loaded" :key="`${note.date}:${note.offset}`" class="chat-entry flex w-full flex-col items-center gap-2.5">
        <div class="chat-meta-row flex items-center justify-center">
          <time class="feed-date-pill" :datetime="note.date">{{ note.date }}</time>
        </div>

        <article class="chat-bubble relative w-full overflow-hidden text-left rounded-2xl border border-dashed transition-[border-color,background-color,box-shadow] duration-200 ease-out px-5 py-4.5 @max-[600px]/blog-content:px-4 @max-[600px]/blog-content:py-3.5" :class="tagToneClass[note.tag]">
          <!-- 标签低透明大字背景水印（呼应首页/关于页水印语言） -->
          <span class="chat-tag-watermark pointer-events-none absolute right-4 bottom-2 z-0 select-none font-sans text-[clamp(38px,5.2cqi,54px)] font-extrabold leading-none tracking-[0.04em] whitespace-nowrap transition-opacity duration-200" aria-hidden="true">
            <span class="chat-tag-watermark-hash mr-0.5 text-[0.74em] font-bold opacity-75">#</span>{{ t('notes.tags.' + note.tag) }}
          </span>

          <!-- 渲染器会先转义原始 HTML，避免 Markdown 内容注入页面 -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="chat-body relative z-10 flex min-w-0 flex-col gap-2.5 text-[15.5px] leading-[1.8] break-words text-ink" v-html="note.html" />
        </article>
      </li>
    </ol>
    <div class="scroll-load-sentinel" aria-live="polite">
      <button v-if="status === 'error'" type="button" class="scroll-load-trigger" @click="refresh()">{{ t('notes.retry') }}</button>
      <span v-else-if="status !== 'success' || loading" class="scroll-load-status">{{ t('notes.loading') }}</span>
      <button v-else-if="failed" type="button" class="scroll-load-trigger" @click="loadMore">{{ t('notes.retry') }}</button>
      <button v-else-if="hasMore" ref="sentinel" type="button" class="scroll-load-trigger" @click="loadMore">{{ t('notes.older') }}</button>
      <span v-else class="scroll-load-end">{{ t('library.end') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NoteItem, NoteTag } from '~/utils/content'
import { renderMarkdown } from '~/utils/markdown'

const { t } = useI18n()

const props = defineProps<{ items: NoteItem[]; filter: string }>()
const pageSize = 5
const bodies = import.meta.glob<string[]>('../content/notes/*.yaml', { query: '?note-body', import: 'default' })

// 首批由 Nuxt 预渲染，后续批次按需读取构建产物，纯静态部署也能翻阅完整时间线。
function readBatch(start: number) {
  return Promise.all(props.items.slice(start, start + pageSize).map(async note => {
    const month = note.date.slice(0, 7)
    const monthBodies = await bodies[`../content/notes/${month}.yaml`]!()
    const body = monthBodies[note.offset]!
    return { ...note, html: renderMarkdown(body, { preserveLineBreaks: true, belowTitle: true }).html }
  }))
}

const { data: first, status, refresh } = useAsyncData(`notes-feed-${props.filter}`, () => readBatch(0))
const following = shallowRef<Awaited<ReturnType<typeof readBatch>>>([])
const loaded = computed(() => [...(first.value ?? []), ...following.value])
const hasMore = computed(() => loaded.value.length < props.items.length)
const loading = ref(false)
const failed = ref(false)
const sentinel = ref<HTMLElement | null>(null)

async function loadMore() {
  if (status.value !== 'success' || loading.value || !hasMore.value) return
  loading.value = true
  failed.value = false
  try {
    const batch = await readBatch(loaded.value.length)
    following.value = [...following.value, ...batch]
  } catch {
    // 已展示的记录继续可读；重试仍从同一批开始。
    failed.value = true
  } finally {
    loading.value = false
  }
}

// 每批完成后重新观察按钮，首屏未填满时也会继续加载。失败时等待手动重试。
watch(sentinel, (target, _, onCleanup) => {
  if (!target || !('IntersectionObserver' in window)) return
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) void loadMore()
  }, { rootMargin: '140px 0px' })
  observer.observe(target)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

const tagToneClass: Record<NoteTag, string> = {
  随想: 'is-tag-thought',
  折腾: 'is-tag-tinker',
  灵感: 'is-tag-idea',
  日常: 'is-tag-daily'
}
</script>

<style>
.chat-entry:hover .feed-date-pill {
  border-color: var(--ui-border-strong);
  color: var(--ui-ink-secondary);
}

.chat-bubble {
  --tag-tint: var(--ui-accent);
  border-color: color-mix(in srgb, var(--ui-border-strong) 88%, transparent);
  background-color: color-mix(in srgb, var(--ui-bar-bg) 52%, var(--ui-canvas));
  background-image: radial-gradient(color-mix(in srgb, var(--ui-ink) 7%, transparent) 1px, transparent 1px),
      radial-gradient(circle at 96% 96%, color-mix(in srgb, var(--tag-tint) 9%, transparent) 0%, transparent 56%);
  background-size: 16px 16px, 100% 100%;
  background-position: 8px 8px, center;
}

.chat-bubble.is-tag-thought {
  --tag-tint: var(--ui-accent);
}

.chat-bubble.is-tag-tinker {
  --tag-tint: #2563eb;
}

.chat-bubble.is-tag-idea {
  --tag-tint: #d97706;
}

.chat-bubble.is-tag-daily {
  --tag-tint: #059669;
}

:root[data-theme="dark"] .chat-bubble {
  background-color: color-mix(in srgb, var(--ui-surface-subtle) 62%, var(--ui-canvas));
  background-image: radial-gradient(color-mix(in srgb, var(--ui-ink) 6%, transparent) 1px, transparent 1px),
      radial-gradient(circle at 96% 96%, color-mix(in srgb, var(--tag-tint) 11%, transparent) 0%, transparent 58%);
}

:root[data-theme="dark"] .chat-bubble.is-tag-tinker {
  --tag-tint: #60a5fa;
}

:root[data-theme="dark"] .chat-bubble.is-tag-idea {
  --tag-tint: #fbbf24;
}

:root[data-theme="dark"] .chat-bubble.is-tag-daily {
  --tag-tint: #34d399;
}

.chat-entry:hover .chat-bubble {
  border-color: color-mix(in srgb, var(--tag-tint) 46%, var(--ui-border-strong));
  background-color: var(--ui-canvas);
  box-shadow: 0 6px 18px -10px color-mix(in srgb, var(--tag-tint) 22%, transparent);
}

.chat-tag-watermark {
  color: var(--tag-tint);
  opacity: 0.1;
}

:root[data-theme="dark"] .chat-tag-watermark {
  opacity: 0.12;
}

.chat-entry:hover .chat-tag-watermark {
  opacity: 0.16;
}

.chat-body .md-p,
  .chat-body .md-h1,
  .chat-body .md-h2,
  .chat-body .md-h3,
  .chat-body .md-h4,
  .chat-body .md-h5,
  .chat-body .md-h6 {
  margin: 0px;
}

.chat-body .md-h1,
  .chat-body .md-h2,
  .chat-body .md-h3,
  .chat-body .md-h4,
  .chat-body .md-h5,
  .chat-body .md-h6 {
  font-weight: 600;
  color: var(--ui-ink);
}

.chat-body .md-h1,
  .chat-body .md-h2 {
  font-size: 1.125rem;
  line-height: 1.75rem;
}

.chat-body .md-h3,
  .chat-body .md-h4,
  .chat-body .md-h5,
  .chat-body .md-h6 {
  font-size: 1rem;
  line-height: 1.5rem;
}

.chat-body .md-link {
  color: var(--ui-accent-ink);
  text-decoration-line: underline;
  text-underline-offset: 4px;
}

.chat-body .md-inline-code,
  .chat-body .md-pre {
  border-radius: 0.375rem;
  background-color: var(--ui-canvas);
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.86em;
}

.chat-body .md-inline-code {
  padding-inline: 0.375rem;
  padding-block: 0.125rem;
}

.chat-body .md-pre {
  margin: 0px;
  overflow-x: auto;
  border-style: solid;
  border-width: 1px;
  border-color: var(--ui-border);
  padding: 0.75rem;
}

.chat-body .md-quote {
  margin: 0px;
  border-left-style: solid;
  border-left-width: 2px;
  border-color: var(--ui-accent);
  padding-left: 0.75rem;
  color: var(--ui-ink-secondary);
}

.chat-body .md-ul,
  .chat-body .md-ol {
  margin: 0px;
  padding-left: 1.5rem;
}

.chat-body .md-ul {
  list-style-type: disc;
}

.chat-body .md-ol {
  list-style-type: decimal;
}

.chat-body .md-hr {
  margin-block: 0.25rem;
  border-style: solid;
  border-width: 0px;
  border-top-style: solid;
  border-top-width: 1px;
  border-color: var(--ui-border);
}
</style>
