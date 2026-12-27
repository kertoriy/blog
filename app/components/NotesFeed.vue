<template>
  <div>
    <ol class="chat-feed mx-auto my-0 flex w-full max-w-[46rem] min-w-0 list-none flex-col gap-9 px-4 pt-3 pb-4 @max-[600px]/blog-content:gap-7 @max-[600px]/blog-content:px-1 @max-[600px]/blog-content:pt-1" :aria-label="t('notes.feed')">
      <li
        v-for="(note, index) in loaded"
        :key="`${note.date}:${note.offset}`"
        class="chat-entry flex w-full flex-col gap-5 @max-[600px]/blog-content:gap-3.5"
        :class="{ 'is-same-day': !showDayDivider(index) }"
      >
        <div v-if="showDayDivider(index)" class="chat-day-divider flex items-center justify-center gap-3.5">
          <span class="chat-day-line h-px flex-1 max-w-20" aria-hidden="true" />
          <span class="feed-date-pill">{{ noteDay(note.date) }}</span>
          <span class="chat-day-line h-px flex-1 max-w-20" aria-hidden="true" />
        </div>

        <div class="chat-row flex w-full min-w-0 items-start justify-end gap-3.5 @max-[600px]/blog-content:gap-2.5">
          <div class="flex min-w-0 flex-1 flex-col items-end gap-2">
            <div class="chat-sender-meta flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 pr-0.5">
              <time class="font-mono text-[11px] leading-none tabular-nums text-ink-muted" :datetime="note.date.replace(' ', 'T')">
                {{ noteTime(note.date) }}
              </time>
              <button
                type="button"
                class="chat-tag-chip inline-flex h-[22px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium leading-none transition-[background-color,border-color,color] duration-150"
                :class="{ 'is-active': filter === note.tag }"
                :style="{ '--tag-tint': noteTagColors[note.tag] }"
                :aria-pressed="filter === note.tag"
                @click="emit('select-tag', note.tag)"
              >
                <i class="chat-tag-dot size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                <span>{{ t('notes.tags.' + note.tag) }}</span>
              </button>
              <span class="text-[13px] font-semibold leading-none text-ink">{{ siteConfig.brand }}</span>
            </div>

            <article class="chat-bubble relative w-fit max-w-[min(88%,35rem)] px-5.5 py-4.5 text-left transition-[border-color,background-color,box-shadow] duration-200 ease-out @max-[600px]/blog-content:max-w-[94%] @max-[600px]/blog-content:px-4 @max-[600px]/blog-content:py-3.5">
              <!-- 渲染器会先转义原始 HTML，避免 Markdown 内容注入页面 -->
              <!-- eslint-disable-next-line vue/no-v-html -->
              <div class="chat-body relative z-10 flex min-w-0 flex-col gap-3 text-[14.5px] leading-[1.82] break-words text-ink" v-html="note.html" />
            </article>
          </div>

          <div class="chat-avatar-wrap relative mt-0.5 shrink-0" aria-hidden="true">
            <span class="chat-avatar-ring block size-10 overflow-hidden rounded-full @max-[600px]/blog-content:size-8.5">
              <img :src="authorAvatar" alt="" class="chat-avatar-img size-full select-none object-cover" loading="lazy">
            </span>
          </div>
        </div>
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
import { resolveSiteHeroImage, type NoteItem, type NoteTag } from '~/utils/content'
import { renderMarkdown } from '~/utils/markdown'
import { noteTagColors } from '~/utils/noteTagColors'

const { t } = useI18n()
const { siteConfig } = useBlogContent()
const baseURL = useRuntimeConfig().app.baseURL
const authorAvatar = computed(() => resolveSiteHeroImage(baseURL, siteConfig.value))

const props = defineProps<{ items: NoteItem[], filter: string }>()
const emit = defineEmits<{ 'select-tag': [tag: NoteTag] }>()

const renderBody = (body: string) => renderMarkdown(body, { preserveLineBreaks: true, belowTitle: true }).html
const pageSize = 5

const noteDay = (date: string) => date.slice(0, 10)
const noteTime = (date: string) => date.slice(11) || '00:00'

// 首批由 Nuxt 预渲染，后续复用同一份正文模块，每批仅渲染可见记录。
async function readBatch(start: number) {
  const { default: bodies } = await import('../content/notes/notes.yaml?note-body')
  return props.items.slice(start, start + pageSize).map(note => ({
    ...note, html: renderBody(bodies[note.offset]!)
  }))
}

const { data: first, status, refresh } = useAsyncData(`notes-feed-${props.filter}`, () => readBatch(0))
const following = shallowRef<Awaited<ReturnType<typeof readBatch>>>([])
// 阅读只使用已保存的正文，切换模式时保留已加载的批次。
const loaded = computed(() => [...(first.value ?? []), ...following.value])
const hasMore = computed(() => loaded.value.length < props.items.length)
const loading = ref(false)
const failed = ref(false)
const sentinel = ref<HTMLElement | null>(null)

function showDayDivider(index: number) {
  if (index === 0) return true
  const current = loaded.value[index]
  const previous = loaded.value[index - 1]
  return !current || !previous || noteDay(current.date) !== noteDay(previous.date)
}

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
</script>

<style>
.chat-entry.is-same-day {
  margin-top: -1rem;
}

.chat-day-line {
  background: linear-gradient(90deg, transparent, var(--ui-border), transparent);
}

.chat-entry:hover .feed-date-pill {
  border-color: var(--ui-border-strong);
  color: var(--ui-ink-secondary);
}

.chat-avatar-ring {
  border: 1px solid var(--ui-border-strong);
  background: var(--ui-surface-subtle);
  box-shadow: var(--ui-shadow-control);
}

.chat-avatar-img {
  object-position: 28% 8%;
  transform-origin: 30% 18%;
  transform: scale(1.68);
}

.chat-tag-chip {
  --tag-tint: var(--ui-accent);
  border-color: var(--ui-border);
  background-color: var(--ui-surface-subtle);
  color: var(--ui-ink-secondary);
}

.chat-tag-dot {
  background-color: var(--tag-tint);
}

.chat-tag-chip:hover {
  border-color: var(--ui-border-strong);
  background-color: var(--ui-surface-hover);
  color: var(--ui-ink);
}

.chat-tag-chip.is-active {
  border-color: color-mix(in srgb, var(--tag-tint) 42%, var(--ui-border-strong));
  background-color: var(--ui-canvas);
  color: var(--ui-ink);
}

.chat-bubble {
  border: 1px solid var(--ui-border);
  border-radius: 22px 4px 22px 22px;
  background-color: var(--ui-surface-subtle);
}

.chat-row:hover .chat-bubble {
  border-color: var(--ui-border-strong);
  background-color: var(--ui-canvas);
  box-shadow: var(--ui-shadow-control);
}

:root[data-theme="dark"] .chat-row:hover .chat-bubble {
  border-color: var(--ui-border-strong);
  background-color: var(--ui-surface-hover);
  box-shadow: none;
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
