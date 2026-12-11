<template>
  <article class="article-detail flex min-h-full w-full flex-col bg-canvas">
    <!-- 吸顶不随正文滚动的「目录」悬浮栏（零占位高度，随滚动自动适配明暗对比度） -->
    <div v-if="article.headings.length" class="article-sticky-nav pointer-events-none sticky top-0 max-[52rem]:top-13 z-30 h-0 w-full overflow-visible" :class="{ 'is-stuck': pastHero }">
      <div class="article-hero-top relative flex w-full items-center justify-end gap-2 px-5 pt-4">
        <button
          type="button"
          class="article-glass-nav pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs rounded-full border font-medium backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-200"
          :aria-expanded="tocOpen"
          aria-label="切换文章目录"
          @click="tocOpen = !tocOpen"
        >
          <ListTree :size="13.5" aria-hidden="true" />
          目录
        </button>
      </div>

      <!-- 浮动目录抽屉（固定跟随悬浮栏，任意阅读位置均可展开） -->
      <nav v-if="tocOpen && article.headings.length" class="article-toc-popover pointer-events-auto absolute top-14 right-5 z-30 w-[min(280px,calc(100%-2.5rem))] rounded-card border border-border bg-canvas/95 p-4 text-left text-ink shadow-lg backdrop-blur-md" aria-label="文章目录">
        <div class="article-toc-title mb-2.5 flex items-center justify-between text-xs font-semibold text-ink-muted">
          <span>文章目录</span>
          <button
            type="button"
            class="grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted hover:bg-surface hover:text-ink"
            aria-label="关闭目录"
            @click="tocOpen = false"
          >
            <X :size="13" aria-hidden="true" />
          </button>
        </div>
        <ol class="article-toc-list m-0 grid max-h-65 list-none gap-1 overflow-y-auto p-0 text-[13px]">
          <li
            v-for="(heading, idx) in article.headings"
            :key="heading.id"
            :style="{ paddingLeft: `${Math.max(0, heading.level - 2) * 0.5}rem` }"
          >
            <a :href="`#${heading.id}`" class="article-toc-link flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink-secondary transition-colors duration-150 hover:bg-surface hover:text-ink" @click="tocOpen = false">
              <span class="font-mono text-[11px] text-ink-muted">{{ String(idx + 1).padStart(2, '0') }}</span>
              <span class="truncate">{{ heading.text }}</span>
            </a>
          </li>
        </ol>
      </nav>
    </div>

    <!-- 全幅氛围暗幕封面头图（复刻居中标题 + 磨砂元信息胶囊 + 底部柔和弧形过渡） -->
    <header ref="heroEl" class="article-hero relative flex h-95 w-full flex-col justify-between overflow-hidden text-white px-5 pt-14 pb-12 @max-[680px]/blog-content:px-4 @max-[680px]/blog-content:pb-11">
      <div class="article-hero-bg pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img :src="coverSrc" :alt="article.title" class="size-full object-cover object-center">
      </div>
      <div class="article-hero-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <div class="article-hero-center relative z-10 my-auto flex w-full flex-col items-center px-4 pt-5 pb-3 text-center min-h-0 overflow-y-auto" tabindex="0" aria-label="文章封面信息">
        <h1 class="article-hero-title m-0 text-[clamp(24px,3.2cqi,36px)] font-bold leading-[1.3] tracking-[-0.015em] text-white">
          {{ article.title }}
        </h1>

        <div class="article-hero-cats mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-white/75">
          <NuxtLink :to="{ path: '/library', query: { q: article.category } }" class="article-hero-cat-link transition-colors duration-150 hover:text-white">
            {{ article.category }}
          </NuxtLink>
          <template v-for="tag in article.tags" :key="tag">
            <span class="article-hero-cat-dot text-white/35" aria-hidden="true">·</span>
            <NuxtLink :to="{ path: '/library', query: { q: tag } }" class="article-hero-cat-link transition-colors duration-150 hover:text-white">
              {{ tag }}
            </NuxtLink>
          </template>
        </div>

        <span class="article-hero-divider mt-2.5 inline-flex items-center justify-center text-white/50" aria-hidden="true">
          <CornerDownRight :size="13" :stroke-width="1.7" />
        </span>

        <p class="article-hero-summary mt-2 mb-0 max-w-190 text-[13px] leading-[1.7] text-white/80">
          {{ article.summary }}
        </p>

        <!-- 底部悬浮暗色磨砂元信息胶囊条 -->
        <div class="article-hero-dock relative z-10 mt-5 flex w-full flex-wrap items-center justify-center gap-2 @max-[680px]/blog-content:gap-1.5">
          <span class="article-meta-chip article-author-chip pl-1.5 pr-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88">
            <img :src="logoSrc" :alt="siteConfig.brand" class="article-author-avatar size-5 rounded-full object-cover ring-1 ring-white/25" width="20" height="20">
            <span>{{ siteConfig.brand }}</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" title="发布日期">
            <CalendarDays :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <time :datetime="article.date">{{ article.date }}</time>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" title="累计阅读次数">
            <Eye :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <span>{{ articleReads.toLocaleString() }} 阅读</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" title="正文约计字数">
            <FileText :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <span>{{ article.wordCount.toLocaleString() }} 字</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" title="预计阅读时长">
            <Clock3 :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <span>{{ article.readTime }}</span>
          </span>

        </div>
      </div>

      <!-- 底部柔和上拱弧线，自然衔接正文画布 -->
      <svg class="article-hero-curve pointer-events-none absolute inset-x-0 -bottom-px z-10 h-7 w-full" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,36 L0,18 Q720,-10 1440,18 L1440,36 Z" />
      </svg>
    </header>

    <ArticleReader :article="article" :prev-article="prevArticle" :next-article="nextArticle" />
  </article>
</template>

<script setup lang="ts">
import {
  CalendarDays,
  Clock3,
  CornerDownRight,
  Eye,
  FileText,
  ListTree,
  X
} from 'lucide-vue-next'
import { siteConfig } from '~/utils/content'
import { getArticleBySlug, articles } from '~/utils/articles'

const route = useRoute()
const baseURL = useRuntimeConfig().app.baseURL
const { getArticleReads, recordArticleRead } = useContentMetrics()

const article = computed(() => getArticleBySlug(String(route.params.slug ?? '')))
const currentIndex = computed(() => articles.findIndex(item => item.slug === article.value.slug))
const prevArticle = computed(() => (currentIndex.value > 0 ? articles[currentIndex.value - 1] ?? null : null))
const nextArticle = computed(() => (currentIndex.value >= 0 && currentIndex.value < articles.length - 1 ? articles[currentIndex.value + 1] ?? null : null))

const logoSrc = `${baseURL}logo.svg`
const coverSrc = computed(() => {
  const cover = article.value.cover
  if (!cover) return `${baseURL}blog-desk.webp`
  return /^https?:\/\//.test(cover) ? cover : `${baseURL}${cover.replace(/^\//, '')}`
})

// 文章实时累计阅读次数（每次打开正文自动累计并持久化）
const articleReads = computed(() => getArticleReads(article.value.slug))

const tocOpen = ref(false)
const pastHero = ref(false)
const heroEl = useTemplateRef<HTMLElement>('heroEl')

let scrollRootEl: Element | null = null

function updateHeroSticky() {
  const hero = heroEl.value
  if (!hero) return
  const rootTop = scrollRootEl ? scrollRootEl.getBoundingClientRect().top : 0
  pastHero.value = hero.getBoundingClientRect().bottom <= rootTop + 84
}

onMounted(() => {
  recordArticleRead(article.value.slug)
  if (!heroEl.value) return
  scrollRootEl = heroEl.value.closest('.blog-sheet')
  scrollRootEl?.addEventListener('scroll', updateHeroSticky, { passive: true })
  window.addEventListener('scroll', updateHeroSticky, { passive: true })
  updateHeroSticky()
})

onActivated(() => {
  updateHeroSticky()
})

onDeactivated(() => {
  tocOpen.value = false
})

watch(() => route.params.slug, () => {
  tocOpen.value = false
  recordArticleRead(article.value.slug)
})

onBeforeUnmount(() => {
  scrollRootEl?.removeEventListener('scroll', updateHeroSticky)
  window.removeEventListener('scroll', updateHeroSticky)
})

useSeoMeta({
  title: () => `${article.value.title} · ${siteConfig.name}`,
  description: () => article.value.summary
})
</script>

<style>
/* 文章详情页专属样式：全幅氛围暗幕封面 + 弧形过渡 + 居中精致排版 + 灰圆中文序号标题 */

/* 进入文章详情页时，主内容区取消默认内边距以实现封面全幅贴边 */

.blog-content:has(.article-detail) {
  padding: 0;
}

/* 吸顶不随正文滚动的「下载 / 目录」零占位悬浮栏 */

.article-glass-nav {
  border-color: color-mix(in oklab, #fff 15%, transparent);
  background-color: color-mix(in oklab, #000 32%, transparent);
  color: color-mix(in oklab, #fff 88%, transparent);
}

@media (hover: hover) {
  .article-glass-nav:hover {
    border-color: color-mix(in oklab, #fff 28%, transparent);
  }
}

@media (hover: hover) {
  .article-glass-nav:hover {
    background-color: color-mix(in oklab, #000 48%, transparent);
  }
}

@media (hover: hover) {
  .article-glass-nav:hover {
    color: #fff;
  }
}

/* 滚过暗色封面进入正文后，自动切换为与画布和谐的高对比度磨砂胶囊 */

.article-sticky-nav.is-stuck .article-glass-nav {
  border-color: var(--ui-border);
  background-color: color-mix(in srgb, var(--ui-canvas) 88%, transparent);
  color: var(--ui-ink-secondary);
  box-shadow: var(--ui-shadow-control);
}

.article-sticky-nav.is-stuck .article-glass-nav:hover {
  border-color: var(--ui-border-strong);
  background-color: var(--ui-canvas);
  color: var(--ui-ink);
}

/* =========================================================
1. 全幅氛围封面头图（参考图居中斜体标题 + 暗色磨砂胶囊栏 + 柔和底弧）
========================================================= */

.article-hero {
  background-color: #14121b;
}

.article-hero-bg img {
  filter: blur(3px) saturate(0.88) brightness(0.62);
  transform: scale(1.07);
}

.article-hero-scrim {
  background: radial-gradient(circle at 50% 38%, rgb(20 16 32 / 0.16) 0%, rgb(10 9 16 / 0.62) 78%),
      linear-gradient(180deg, rgb(12 10 18 / 0.56) 0%, rgb(14 12 22 / 0.52) 48%, rgb(10 9 16 / 0.84) 100%);
}

/* 居中标题、分类标签与摘要 */

.article-hero-center {
  max-height: 100%;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.article-hero-center > * {
  flex-shrink: 0;
}

.article-hero-center:focus-visible {
  outline: 2px solid rgb(255 255 255 / 75%);
  outline-offset: -2px;
}

.article-hero-title {
  font-style: italic;
  text-shadow: 0 4px 20px rgb(0 0 0 / 0.42);
  overflow-wrap: anywhere;
}

.article-hero-summary {
  text-shadow: 0 1px 10px rgb(0 0 0 / 0.35);
  overflow-wrap: anywhere;
}

/* 底部悬浮暗色磨砂元信息胶囊条 */

/* 封面底部柔和弧形过渡，与正文画布无缝衔接 */

.article-hero-curve {
  fill: var(--ui-canvas);
  transition: fill 240ms ease;
}

/* 浮动目录面板（点击顶栏「目录」展开，不打扰正文居中阅读） */

/* =========================================================
2. 居中精致正文排版（复刻参考图灰圆中文序号 h2 / h3 与留白节奏）
========================================================= */

/* H1：左侧品牌紫竖条 + 底部细分割线，作为一级章节标题与 H2/H3 序号层级呼应。 */

/* H2：浅灰圆形中文序号（一、二、三） + 粗体无下划线标题 */

/* H3：浅灰圆形括弧序号（(一)、(二)） + 次级标题 */

/* 作者信息位于上方，底部用对称网格保持操作区居中 */

/* 中间：刻晴圆形立绘双环徽章 + 右下角 Kr 印记 */

/* 右侧：附加信息 */
</style>
