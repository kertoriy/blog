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
import '~/assets/css/article-reader.css'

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

<template>
  <div class="article-body-shell">
    <!-- 纯净居中的 Markdown 渲染正文 -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="md-prose" v-html="article.html" />

    <!-- 文末作者信息与居中的文章操作、上下篇导览 -->
    <footer class="article-footer-panel">
      <section class="article-end-card" aria-label="文章作者与上下篇导览">
        <div class="article-end-source">
          <p class="article-end-label">文章来源</p>
          <span class="article-end-fact">
            <span class="article-source-avatar" aria-hidden="true">
              <img :src="heroPortrait" alt="" loading="lazy">
            </span>
            <span>{{ siteConfig.brand }}</span>
          </span>
        </div>

        <!-- 头像居中，右下角保留站点印记 -->
        <div class="article-end-medallion">
          <div class="article-end-portrait" aria-hidden="true">
            <div class="article-end-avatar-ring">
              <img :src="heroPortrait" alt="" class="article-end-avatar" loading="lazy">
            </div>
            <img :src="logoSrc" alt="" class="article-end-seal" width="24" height="24">
          </div>
        </div>

        <!-- 右侧：本文附加信息 -->
        <div class="article-end-nav">
          <p class="article-end-label article-end-label-right">本文附加信息</p>

          <div class="article-end-facts">
            <span class="article-end-fact">
              <span class="article-fact-icon is-copyright" aria-hidden="true">
                <Info :size="12.5" :stroke-width="2" />
              </span>
              <span>原创沉淀</span>
            </span>
            <span class="article-end-fact">
              <span class="article-fact-icon is-timeless" aria-hidden="true">
                <Clock3 :size="12.5" :stroke-width="2" />
              </span>
              <span>长期有效</span>
            </span>
          </div>

        </div>

        <nav class="article-end-links" aria-label="文章操作与上下篇导航">
            <NuxtLink
              v-if="prevArticle"
              :to="`/library/${prevArticle.slug}`"
              class="article-end-pill"
              :title="`上一篇：${prevArticle.title}`"
            >
              <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
              <span class="article-end-pill-tag">上一篇</span>
              <span class="article-end-pill-title">{{ prevArticle.title }}</span>
            </NuxtLink>
            <div
              v-else
              class="article-end-pill is-muted"
              aria-disabled="true"
            >
              <ChevronLeft :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
              <span class="article-end-pill-tag">上一篇</span>
              <span class="article-end-pill-title">已是最新一篇</span>
            </div>

            <div class="article-end-actions">
              <button
                type="button"
                class="article-end-more"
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
                class="article-end-more article-end-like"
                :class="{ 'is-liked': isLiked }"
                :aria-pressed="isLiked"
                :title="isLiked ? '已喜欢 · 点击取消' : '喜欢这篇文章'"
                :aria-label="isLiked ? '取消喜欢' : '喜欢这篇文章'"
                @click="toggleLike"
              >
                <Heart :size="14" :stroke-width="1.8" :fill="isLiked ? 'currentColor' : 'none'" aria-hidden="true" />
                <span>{{ isLiked ? '已喜欢' : '喜欢' }}</span>
              </button>
              <span class="article-end-feedback" aria-live="polite">{{ feedbackHint }}</span>
            </div>

            <NuxtLink
              v-if="nextArticle"
              :to="`/library/${nextArticle.slug}`"
              class="article-end-pill article-end-pill-next"
              :title="`下一篇：${nextArticle.title}`"
            >
              <span class="article-end-pill-tag">下一篇</span>
              <span class="article-end-pill-title">{{ nextArticle.title }}</span>
              <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
            </NuxtLink>
            <div
              v-else
              class="article-end-pill article-end-pill-next is-muted"
              aria-disabled="true"
            >
              <span class="article-end-pill-tag">下一篇</span>
              <span class="article-end-pill-title">已读至最早一篇</span>
              <ChevronRight :size="14" class="shrink-0 text-ink-muted" aria-hidden="true" />
            </div>
        </nav>
      </section>
    </footer>
  </div>
</template>
