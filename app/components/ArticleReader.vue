<template>
  <div
    class="w-full px-6 pt-9 pb-16 sm:px-10
      @max-2xl/blog-content:px-4 @max-2xl/blog-content:pt-7 @max-2xl/blog-content:pb-12"
  >
    <!-- 纯净居中的 Markdown 渲染正文 -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="md-prose text-base leading-loose text-ink" v-html="article.html" />

    <!-- 文末作者信息与居中的文章操作、上下篇导览 -->
    <footer class="mt-12 pt-2">
      <section
        class="article-end-card grid items-center gap-5 rounded-2xl border border-border px-5 py-5
          @max-2xl/blog-content:gap-4
          @max-2xl/blog-content:px-4 @max-2xl/blog-content:py-4"
        aria-label="文章作者与上下篇导览"
      >
        <div
          class="col-start-1 row-start-1 flex min-w-0 flex-col items-start gap-2.5 text-xs font-medium text-ink-secondary
            @max-2xl/blog-content:row-auto"
        >
          <p class="m-0 text-xs font-semibold tracking-normal text-ink-muted">文章来源</p>
          <span class="inline-flex items-center gap-1.5">
            <span class="article-source-avatar inline-grid shrink-0 place-items-center overflow-hidden rounded-full size-5" aria-hidden="true">
              <img :src="heroPortrait" alt="" class="size-full object-cover" loading="lazy">
            </span>
            <span>{{ siteConfig.brand }}</span>
          </span>
        </div>

        <!-- 头像居中，右下角保留站点印记 -->
        <div class="col-start-2 row-start-1 flex flex-col items-center gap-2 @max-2xl/blog-content:col-start-1">
          <div class="relative shrink-0" aria-hidden="true">
            <div class="article-end-avatar-ring size-24 overflow-hidden rounded-full border-4 border-canvas">
              <img :src="heroPortrait" alt="" class="article-end-avatar size-full select-none object-cover" loading="lazy">
            </div>
            <img :src="logoSrc" alt="" class="article-end-seal absolute right-0.5 bottom-0.5 size-6 rounded-lg border-2 border-canvas object-cover" width="24" height="24">
          </div>
        </div>

        <!-- 右侧：本文附加信息 -->
        <div
          class="col-start-3 row-start-1 flex min-w-0 flex-col gap-2.5
            @max-2xl/blog-content:col-start-1 @max-2xl/blog-content:row-auto"
        >
          <p class="m-0 text-xs font-semibold tracking-normal text-ink-muted text-right @max-2xl/blog-content:text-left">本文附加信息</p>

          <div class="flex flex-wrap items-center gap-4 text-xs font-medium text-ink-secondary justify-end @max-2xl/blog-content:justify-start">
            <span class="inline-flex items-center gap-1.5">
              <span class="article-fact-icon is-copyright inline-grid size-5 place-items-center rounded-full" aria-hidden="true">
                <Info :size="12.5" :stroke-width="2" />
              </span>
              <span>原创沉淀</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="article-fact-icon is-timeless inline-grid size-5 place-items-center rounded-full" aria-hidden="true">
                <Clock3 :size="12.5" :stroke-width="2" />
              </span>
              <span>长期有效</span>
            </span>
          </div>

        </div>

        <nav
          class="article-end-links col-span-full grid items-center gap-3 border-t border-border/75 pt-4 pb-3
            @max-2xl/blog-content:gap-2"
          aria-label="文章操作与上下篇导航"
        >
            <NuxtLink
              v-if="prevArticle"
              :to="`/library/${prevArticle.slug}`"
              class="article-end-pill flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-ink-secondary transition-colors duration-150 hover:text-ink"
              :title="`上一篇：${prevArticle.title}`"
            >
              <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
              <span class="shrink-0 font-medium text-ink-muted">上一篇</span>
              <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ prevArticle.title }}</span>
            </NuxtLink>
            <div
              v-else
              class="article-end-pill is-muted flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-ink-secondary transition-colors duration-150 hover:text-ink"
              aria-disabled="true"
            >
              <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
              <span class="shrink-0 font-medium text-ink-muted">上一篇</span>
              <span class="article-end-pill-title min-w-0 flex-1 truncate">已是最新一篇</span>
            </div>

            <div
              class="relative flex items-center justify-center gap-2
                @max-2xl/blog-content:col-span-2 @max-2xl/blog-content:row-start-1 @max-2xl/blog-content:mb-5"
            >
              <button
                type="button"
                class="article-end-more inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-xs font-medium transition-colors duration-150"
                :class="{ 'is-done': downloaded }"
                :title="downloaded ? '已开始下载 Markdown 文件' : '下载本文 Markdown 文件'"
                aria-label="下载本文 Markdown 文件"
                @click="downloadArticle"
              >
                <Check v-if="downloaded" :size="13" :stroke-width="2" aria-hidden="true" />
                <Download v-else :size="13" :stroke-width="2" aria-hidden="true" />
                <span>{{ downloaded ? '已下载' : '下载' }}</span>
              </button>
              <button
                type="button"
                class="article-end-more article-end-like inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-xs font-medium transition-colors duration-150"
                :class="{ 'is-liked': isLiked }"
                :aria-pressed="isLiked"
                :title="isLiked ? '已喜欢 · 点击取消' : '喜欢这篇文章'"
                :aria-label="isLiked ? '取消喜欢' : '喜欢这篇文章'"
                @click="toggleLike"
              >
                <Heart :size="14" :stroke-width="1.8" :fill="isLiked ? 'currentColor' : 'none'" aria-hidden="true" />
                <span>{{ isLiked ? '已喜欢' : '喜欢' }}</span>
              </button>
              <span class="pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-xs font-medium text-ink-muted" aria-live="polite">{{ feedbackHint }}</span>
            </div>

            <NuxtLink
              v-if="nextArticle"
              :to="`/library/${nextArticle.slug}`"
              class="article-end-pill flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-right text-ink-secondary transition-colors duration-150 hover:text-ink"
              :title="`下一篇：${nextArticle.title}`"
            >
              <span class="shrink-0 font-medium text-ink-muted">下一篇</span>
              <span class="article-end-pill-title min-w-0 flex-1 truncate">{{ nextArticle.title }}</span>
              <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
            </NuxtLink>
            <div
              v-else
              class="article-end-pill is-muted flex h-8 w-full min-w-0 items-center gap-2 rounded-full px-3 text-xs text-right text-ink-secondary transition-colors duration-150 hover:text-ink"
              aria-disabled="true"
            >
              <span class="shrink-0 font-medium text-ink-muted">下一篇</span>
              <span class="article-end-pill-title min-w-0 flex-1 truncate">已读至最早一篇</span>
              <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
            </div>
        </nav>
      </section>
    </footer>
  </div>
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
import { resolveSiteHeroImage, siteConfig } from '~/utils/content'
import type { BlogArticle } from '~/utils/articles'

const props = defineProps<{
  article: BlogArticle
  prevArticle?: BlogArticle | null
  nextArticle?: BlogArticle | null
}>()

const baseURL = useRuntimeConfig().app.baseURL
const heroPortrait = resolveSiteHeroImage(baseURL)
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
    `发布日期：${current.date}`,
    `分类：${current.category}`,
    current.tags.length ? `标签：${current.tags.join(' / ')}` : '',
    `作者：${siteConfig.brand}`
  ].filter(Boolean)

  const markdownContent = [
    `# ${current.title}`,
    '',
    `> ${metaParts.join(' · ')}`,
    '',
    current.summary ? `${current.summary}\n\n---\n` : '',
    current.body.trim(),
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
  showHint('已导出 Markdown')
  clearTimeout(downloadTimer)
  downloadTimer = setTimeout(() => {
    downloaded.value = false
  }, 1800)
}

function toggleLike() {
  isLiked.value = !isLiked.value
  writeFeedbackRecord(props.article.slug, { liked: isLiked.value })
  showHint(isLiked.value ? '感谢喜欢' : '已取消喜欢')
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
.md-prose {
  counter-reset: md-h2;
}

.md-prose .md-h1 {
  position: relative;
  margin-top: 2.5rem;
  margin-bottom: 1.25rem;
  scroll-margin-top: 1.5rem;
  border-bottom-style: solid;
  border-bottom-width: 1px;
  border-color: var(--ui-border);
  padding-bottom: 0.625rem;
  padding-left: 0.875rem;
  font-size: 1.5rem;
  line-height: var(--leading-snug, 1.375);
  font-weight: 700;
  letter-spacing: var(--tracking-tight, -0.025em);
  color: var(--ui-ink);
}

.md-prose .md-h1::before {
  content: "";
  position: absolute;
  top: 4px;
  left: 0;
  width: 4px;
  height: 24px;
  border-radius: 999px;
  background: linear-gradient(180deg, var(--ui-accent), color-mix(in srgb, var(--ui-accent) 45%, #c59eff));
}

.md-prose .md-h1:first-child {
  margin-top: 0.5rem;
}

.md-prose .md-h4 {
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
  scroll-margin-top: 1.5rem;
  font-size: 1rem;
  line-height: var(--leading-normal, 1.5);
  font-weight: 600;
  color: var(--ui-ink);
}

.md-prose .md-h5 {
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
  scroll-margin-top: 1.5rem;
  font-size: 1rem;
  line-height: var(--leading-normal, 1.5);
  font-weight: 600;
  color: var(--ui-ink);
}

.md-prose .md-h6 {
  margin-top: 1rem;
  margin-bottom: 0.5rem;
  scroll-margin-top: 1.5rem;
  font-size: 0.875rem;
  line-height: var(--leading-normal, 1.5);
  font-weight: 600;
  color: var(--ui-ink-secondary);
}

.md-prose .md-h2 {
  counter-increment: md-h2;
  counter-reset: md-h3;
  margin-top: 2.5rem;
  margin-bottom: 1rem;
  display: flex;
  scroll-margin-top: 1.5rem;
  align-items: center;
  gap: 0.625rem;
  font-size: 1.25rem;
  line-height: var(--leading-snug, 1.375);
  font-weight: 700;
  letter-spacing: var(--tracking-tight, -0.025em);
  color: var(--ui-ink);
}

.md-prose .md-h2:first-child {
  margin-top: 0.5rem;
}

.md-prose .md-h2::before {
  content: counter(md-h2, cjk-ideographic);
  display: inline-grid;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 700;
  color: var(--ui-ink-secondary);
  background-color: var(--ui-nav-active-bg, var(--ui-bar-bg));
}

.md-prose .md-h3 {
  counter-increment: md-h3;
  margin-top: 1.75rem;
  margin-bottom: 0.75rem;
  display: flex;
  scroll-margin-top: 1.5rem;
  align-items: center;
  gap: 0.5rem;
  font-size: 1rem;
  line-height: var(--leading-normal, 1.5);
  font-weight: 700;
  letter-spacing: var(--tracking-normal, 0em);
  color: var(--ui-ink);
}

.md-prose .md-h3::before {
  content: "(" counter(md-h3, cjk-ideographic) ")";
  display: inline-flex;
  height: 1.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  padding-inline: 0.5rem;
  font-size: 0.75rem;
  line-height: 1rem;
  font-weight: 600;
  color: var(--ui-ink-secondary);
  background-color: var(--ui-nav-active-bg, var(--ui-bar-bg));
}

.md-prose .md-p {
  margin-block: 1rem;
  color: var(--ui-ink-secondary);
}

.md-prose .md-image {
  margin-inline: auto;
  margin-block: 1.5rem;
  display: block;
  height: auto;
  max-width: 100%;
  border-radius: var(--ui-radius-inner);
}

.md-prose .md-gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 24px 0;
}

.md-prose .md-gallery-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.md-prose .md-gallery img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
}

@container blog-content (width < 480px) {
  .md-prose .md-gallery-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.md-prose .md-image-text {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  align-items: center;
  gap: 24px;
  margin: 24px 0;
}

.md-prose .md-image-text-image, .md-prose .md-image-text-empty {
  display: block;
  width: 100%;
  aspect-ratio: 4/3;
  border-radius: 12px;
  object-fit: cover;
}

.md-prose .md-image-text-content {
  min-width: 0;
  overflow-wrap: anywhere;
}

.md-prose .md-image-text-content p {
  margin: 0 0 1em;
}

.md-prose .md-image-text-content p:last-child {
  margin-bottom: 0;
}

@container blog-content (width < 480px) {
  .md-prose .md-image-text {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}

.md-prose .md-p strong,
  .md-prose li strong {
  font-weight: 600;
  color: var(--ui-ink);
}

.md-prose .md-quote {
  margin-block: 1.5rem;
  border-radius: var(--ui-radius-inner);
  border-style: solid;
  border-width: 1px;
  border-color: var(--ui-border);
  padding-inline: 1.25rem;
  padding-block: 1rem;
  font-size: 0.875rem;
  line-height: var(--leading-loose, 2);
  color: var(--ui-ink-secondary);
  background-color: var(--ui-bar-bg);
}

.md-prose .md-ul {
  margin-block: 1rem;
  list-style-type: disc;
  padding-left: 1.5rem;
  color: var(--ui-ink-secondary);
}

:where(.md-prose .md-ul > :not(:last-child)) {
  margin-block-start: 0;
  margin-block-end: 0.375rem;
}

.md-prose .md-ol {
  margin-block: 1rem;
  list-style-type: decimal;
  padding-left: 1.5rem;
  color: var(--ui-ink-secondary);
}

:where(.md-prose .md-ol > :not(:last-child)) {
  margin-block-start: 0;
  margin-block-end: 0.375rem;
}

.md-prose li {
  line-height: var(--leading-loose, 2);
}

.md-prose .md-inline-code {
  border-radius: 0.375rem;
  padding-inline: 0.375rem;
  padding-block: 0.125rem;
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: var(--ui-code-ink);
  background-color: var(--ui-bar-bg);
}

.md-prose .md-pre {
  margin-block: 1.5rem;
  overflow-x: auto;
  border-radius: var(--ui-radius-inner);
  border-style: solid;
  border-width: 1px;
  border-color: var(--ui-border);
  padding-inline: 1.125rem;
  padding-block: 1rem;
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.875rem;
  line-height: var(--leading-relaxed, 1.625);
  color: var(--ui-ink);
  background-color: var(--ui-bar-bg);
}

.md-prose .md-link {
  color: var(--ui-accent-ink);
  text-decoration-line: underline;
  text-decoration-color: color-mix(in oklab, var(--ui-accent) 35%, transparent);
  text-underline-offset: 4px;
  transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

@media (hover: hover) {
  .md-prose .md-link:hover {
    text-decoration-color: var(--ui-accent);
  }
}

.md-prose .md-hr {
  margin-block: 2.25rem;
  border-style: solid;
  border-width: 0px;
  border-top-style: solid;
  border-top-width: 1px;
  border-color: var(--ui-border);
}

/* 文章卡片与导航的中间列按内容宽度居中，两侧保持等宽。 */

.article-end-card,
.article-end-links {
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
}

@container blog-content (width < 42rem) {
  .article-end-card {
    grid-template-columns: minmax(0, 1fr);
  }

  .article-end-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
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
