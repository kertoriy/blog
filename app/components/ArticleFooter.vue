<template>
  <footer class="@container/article-footer">
    <section
      class="article-end-card grid items-center gap-5 rounded-2xl border border-border px-5 py-5
        @max-2xl/article-footer:gap-3
        @max-2xl/article-footer:px-4 @max-2xl/article-footer:py-4"
      :aria-label="t('article.authorNav')"
    >
      <div
        class="col-start-1 row-start-1 flex min-w-0 flex-col items-start gap-2.5 text-xs font-medium text-ink-secondary
          @max-2xl/article-footer:col-start-2"
      >
        <p class="m-0 text-xs font-semibold tracking-normal text-ink-muted">{{ t('article.source') }}</p>
        <NuxtLinkLocale to="/about" rel="author" class="inline-flex items-center gap-1.5 hover:text-accent-ink">
          <span class="article-source-avatar inline-grid shrink-0 place-items-center overflow-hidden rounded-full size-5 @max-2xl/article-footer:hidden" aria-hidden="true">
            <img :src="heroPortrait" alt="" class="size-full object-cover" loading="lazy">
          </span>
          <span>{{ siteConfig.brand }}</span>
        </NuxtLinkLocale>
      </div>

      <!-- 头像居中，右下角保留站点印记 -->
      <div class="col-start-2 row-start-1 flex flex-col items-center gap-2 @max-2xl/article-footer:col-start-1">
        <div class="relative shrink-0" aria-hidden="true">
          <div class="article-end-avatar-ring size-24 @max-2xl/article-footer:size-12 overflow-hidden rounded-full border-4 border-canvas">
            <img :src="heroPortrait" alt="" class="article-end-avatar size-full select-none object-cover" loading="lazy">
          </div>
          <img :src="logoSrc" alt="" class="article-end-seal absolute right-0.5 bottom-0.5 size-6 @max-2xl/article-footer:size-4 rounded-lg border-2 border-canvas object-cover" width="24" height="24">
        </div>
      </div>

      <!-- 正文附加信息随卡片宽度换行。 -->
      <div
        class="article-end-info col-start-3 row-start-1 flex min-w-0 flex-col gap-2.5
          @max-2xl/article-footer:col-span-full @max-2xl/article-footer:row-auto"
      >
        <p class="m-0 text-xs font-semibold tracking-normal text-ink-muted text-right @max-2xl/article-footer:text-left">{{ t('article.info') }}</p>

        <div class="flex flex-wrap items-center gap-4 text-xs font-medium text-ink-secondary justify-end @max-2xl/article-footer:justify-start">
          <span class="inline-flex items-center gap-1.5">
            <span class="article-fact-icon is-copyright inline-grid size-5 place-items-center rounded-full" aria-hidden="true">
              <Info :size="12.5" :stroke-width="2" />
            </span>
            <span>{{ t('article.original') }}</span>
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="article-fact-icon is-timeless inline-grid size-5 place-items-center rounded-full" aria-hidden="true">
              <Clock3 :size="12.5" :stroke-width="2" />
            </span>
            <span>{{ t('article.evergreen') }}</span>
          </span>
        </div>

      </div>

      <nav
        class="article-end-links col-span-full grid items-center gap-3 border-t border-border/75 pt-4 pb-3 @max-2xl/article-footer:pb-0
          @max-2xl/article-footer:gap-2"
        :aria-label="t('article.actions')"
      >
        <NuxtLinkLocale
          v-if="prevArticle"
          :to="`/library/${prevArticle.slug}`"
          :locale="articleLocale(prevArticle.lang)"
          class="article-end-pill flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-ink-secondary transition-colors duration-150 hover:text-ink"
          :title="t('article.prevTitle', { title: prevArticle.title })"
        >
          <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
          <span class="shrink-0 font-medium text-ink-muted">{{ t('article.previous') }}</span>
          <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ prevArticle.title }}</span>
        </NuxtLinkLocale>
        <div
          v-else
          class="article-end-pill is-muted flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-ink-secondary transition-colors duration-150 hover:text-ink"
          aria-disabled="true"
        >
          <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
          <span class="shrink-0 font-medium text-ink-muted">{{ t('article.previous') }}</span>
          <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ t('article.newest') }}</span>
        </div>

        <div
          class="relative flex items-center justify-center gap-2
            @max-2xl/article-footer:col-span-full @max-2xl/article-footer:row-start-1"
        >
          <button
            type="button"
            class="article-end-more inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-xs font-medium transition-colors duration-150"
            :class="{ 'is-done': downloaded }"
            :title="downloaded ? t('article.downloadStarted') : t('article.downloadFile')"
            :aria-label="t('article.downloadFile')"
            @click="downloadArticle"
          >
            <Check v-if="downloaded" :size="13" :stroke-width="2" aria-hidden="true" />
            <Download v-else :size="13" :stroke-width="2" aria-hidden="true" />
            <span>{{ downloaded ? t('article.downloaded') : t('article.download') }}</span>
          </button>
          <button
            type="button"
            class="article-end-more article-end-like inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-xs font-medium transition-colors duration-150"
            :class="{ 'is-liked': isLiked }"
            :aria-pressed="isLiked"
            :disabled="editing"
            :title="isLiked ? t('article.unlikeHint') : t('article.likeHint')"
            :aria-label="isLiked ? t('article.unlike') : t('article.likeHint')"
            @click="toggleLike"
          >
            <Heart :size="14" :stroke-width="1.8" :fill="isLiked ? 'currentColor' : 'none'" aria-hidden="true" />
            <span>{{ isLiked ? t('article.liked') : t('article.like') }}</span>
          </button>
          <span class="article-feedback-hint pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-xs font-medium text-ink-muted" aria-live="polite">{{ feedbackHint }}</span>
        </div>

        <NuxtLinkLocale
          v-if="nextArticle"
          :to="`/library/${nextArticle.slug}`"
          :locale="articleLocale(nextArticle.lang)"
          class="article-end-pill flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-right text-ink-secondary transition-colors duration-150 hover:text-ink"
          :title="t('article.nextTitle', { title: nextArticle.title })"
        >
          <span class="shrink-0 font-medium text-ink-muted">{{ t('article.next') }}</span>
          <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ nextArticle.title }}</span>
          <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
        </NuxtLinkLocale>
        <div
          v-else
          class="article-end-pill is-muted flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-right text-ink-secondary transition-colors duration-150 hover:text-ink"
          aria-disabled="true"
        >
          <span class="shrink-0 font-medium text-ink-muted">{{ t('article.next') }}</span>
          <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ t('article.oldest') }}</span>
          <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
        </div>
      </nav>
      <slot />
    </section>
  </footer>
</template>

<script setup lang="ts">
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Heart,
  Info
} from 'lucide-vue-next'
import { resolveSiteHeroImage } from '~/utils/content'
import type { BlogArticle } from '~/utils/articles'
import { articleLocale } from '~/utils/seo/canonical'

const { t } = useI18n()
const { siteConfig } = useBlogContent()

const props = defineProps<{
  article: BlogArticle
  editing?: boolean
  prevArticle?: BlogArticle | null
  nextArticle?: BlogArticle | null
}>()

const baseURL = useRuntimeConfig().app.baseURL
const heroPortrait = computed(() => resolveSiteHeroImage(baseURL, siteConfig.value))
const logoSrc = `${baseURL}logo.svg`

const FEEDBACK_STORAGE_KEY = 'ker-blog-article-feedback-v1'

interface ArticleFeedbackRecord {
  liked?: boolean
}

const downloaded = ref(false)
const isLiked = ref(false)
const feedbackHint = ref('')

let downloadTimer: ReturnType<typeof setTimeout> | undefined
let hintTimer: ReturnType<typeof setTimeout> | undefined

function readFeedbackMap(): Record<string, ArticleFeedbackRecord> {
  if (!import.meta.client) return {}
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY)
    return raw ? JSON.parse(raw) as Record<string, ArticleFeedbackRecord> : {}
  }
  catch {
    return {}
  }
}

function writeFeedbackRecord(slug: string, patch: ArticleFeedbackRecord) {
  if (!import.meta.client) return
  try {
    // 只更新当前文章的喜欢状态，保留已有记录，存储不可用时仍允许本次交互。
    const map = readFeedbackMap()
    map[slug] = { ...map[slug], ...patch }
    window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(map))
  }
  catch {
    // 忽略隐私模式存储限制
  }
}

function syncFeedbackState(slug: string) {
  const record = readFeedbackMap()[slug]
  isLiked.value = Boolean(record?.liked)
  downloaded.value = false
  feedbackHint.value = ''
}

function showHint(text: string) {
  feedbackHint.value = text
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => {
    feedbackHint.value = ''
  }, 2000)
}

function downloadArticle() {
  if (!import.meta.client) return
  const current = props.article
  const metaParts = [
    t('article.published', { date: current.date }),
    current.tags.length ? t('article.tags', { tags: current.tags.join(' / ') }) : '',
    t('article.by', { author: siteConfig.value.brand })
  ].filter(Boolean)

  const markdownContent = [
    `# ${current.title}`,
    '',
    `> ${metaParts.join(' · ')}`,
    '',
    current.summary ? `${current.summary}\n\n---\n` : '',
    current.body.trim(),
    // 下载后仍能追溯正文依据。用尖括号包裹网址，保留路径中的括号等合法字符。
    ...(current.sources.length ? [
      '', '## ' + t('article.references'), '',
      ...current.sources.map(source => '- ' + source.title.replace(/\s+/g, ' ') + ' <' + source.url + '>')
    ] : []),
    ''
  ].join('\n')

  const safeTitle = current.title.replace(/[\\/:*?"<>|]/g, '-').trim() || current.slug
  const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeTitle}.md`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)

  downloaded.value = true
  showHint(t('article.exported'))
  clearTimeout(downloadTimer)
  downloadTimer = setTimeout(() => {
    downloaded.value = false
  }, 1800)
}

function toggleLike() {
  isLiked.value = !isLiked.value
  writeFeedbackRecord(props.article.slug, { liked: isLiked.value })
  showHint(isLiked.value ? t('article.thanks') : t('article.unliked'))
}

onMounted(() => {
  syncFeedbackState(props.article.slug)
})

watch(() => props.article.slug, (slug) => {
  syncFeedbackState(slug)
})

onBeforeUnmount(() => {
  clearTimeout(downloadTimer)
  clearTimeout(hintTimer)
})
</script>

<style>
/* 文章卡片与导航的中间列按内容宽度居中，两侧保持等宽。 */

.article-end-card,
.article-end-links {
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
}

@container article-footer (width < 42rem) {
  .article-end-card {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .article-end-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 侧栏够宽时并排放置署名和附加信息，给上方目录多留一行。 */
@container article-footer (22rem <= width < 42rem) {
  .article-end-card { grid-template-columns: auto minmax(0, 1fr) auto; }
  .article-end-info {
    grid-column: 3;
    grid-row: 1;
    align-items: flex-end;
  }
}

/* 提示出现时给反馈文字留出空间。 */
@container article-footer (width < 42rem) {
  .article-end-links > div:has(.article-feedback-hint:not(:empty)) {
    margin-bottom: 1.25rem;
  }
}

@container article-footer (width < 22rem) {
  .article-end-links { grid-template-columns: minmax(0, 1fr); }
  .article-end-info {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }
}

.article-end-card {
  background-color: var(--ui-bar-bg);
}

.article-end-more {
  color: var(--ui-ink-secondary);
  background-color: var(--ui-nav-active-bg);
}

@media (hover: hover) {
  .article-end-more:hover {
    color: var(--ui-ink);
  }
}

.article-end-more.is-done {
  background-color: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

.article-end-like.is-liked {
  background-color: rgb(244 63 94 / 0.12);
  color: #f43f5e;
}

.article-source-avatar img {
  object-position: 28% 10%;
  transform: scale(1.42);
}

.article-end-avatar-ring {
  background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--ui-accent) 16%, var(--ui-canvas)) 0%, var(--ui-surface-subtle) 78%);
  box-shadow: 0 0 0 1px var(--ui-border-strong);
}

.article-end-avatar {
  object-position: 28% 10%;
  transform: scale(1.42);
}

.article-end-seal {
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.14);
}

.article-fact-icon.is-copyright {
  background-color: color-mix(in srgb, var(--ui-accent) 12%, transparent);
  color: var(--ui-accent-ink);
}

.article-fact-icon.is-timeless {
  background-color: rgb(34 197 94 / 0.12);
  color: #16a34a;
}

.article-end-pill {
  background-color: var(--ui-nav-active-bg);
}

.article-end-pill-title {
  font-weight: 500;
  color: var(--ui-ink-secondary);
  transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

.article-end-pill:hover .article-end-pill-title {
  color: var(--ui-ink);
}

.article-end-pill.is-muted {
  cursor: default;
  opacity: 75%;
}

.article-end-pill.is-muted .article-end-pill-title,
  .article-end-pill.is-muted:hover .article-end-pill-title {
  font-weight: 400;
  color: var(--ui-ink-muted);
}
</style>
