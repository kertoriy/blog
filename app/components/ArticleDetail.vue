<template>
  <article class="article-detail flex min-h-full w-full flex-col">
    <!-- 窄屏目录与编辑工具共用悬浮栏；阅读页的返回和编辑入口位于站点顶栏。 -->
    <PageToolbar overlay>
      <div
        ref="readingNav" class="grid h-9.5 w-full min-w-0 grid-cols-[1fr_minmax(0,max-content)_1fr] items-center gap-2 @max-sm/blog-content:gap-1"
        :class="{ 'article-on-cover': !pastHero }"
      >
        <div class="flex items-center gap-2 justify-self-start @max-sm/blog-content:gap-1">
          <slot name="actions" />
        </div>
        <div class="min-w-0 justify-self-stretch text-center">
          <slot name="tools" />
        </div>
        <div class="flex items-center gap-2 justify-self-end @max-sm/blog-content:gap-1">
          <slot name="status" />
          <button
            v-if="article.headings.length"
            type="button"
            class="article-toc-trigger ui-floating-btn"
            :class="{ '@max-xl/blog-content:w-8 @max-xl/blog-content:px-0': editing }"
            :aria-expanded="tocOpen"
            :aria-label="t('article.toggleToc')"
            @click="tocOpen = !tocOpen"
          >
            <ListTree :size="13.5" aria-hidden="true" />
            <span :class="{ '@max-xl/blog-content:sr-only': editing }">{{ t('common.toc') }}</span>
          </button>
        </div>
      </div>

      <!-- 预渲染出可直接引用的章节链接，展开时只改变面板可见性。 -->
      <nav
        v-if="article.headings.length"
        v-show="tocOpen"
        class="article-toc-popover pointer-events-auto absolute top-full right-5 z-30 flex max-h-[min(26rem,calc(100dvh_-_9rem))] w-70 max-w-[calc(100%_-_2.5rem)] flex-col rounded-card border border-border bg-canvas/95 p-4 text-left text-ink shadow-lg backdrop-blur-md max-[52rem]:right-3"
        :aria-label="t('article.toc')"
      >
        <div class="article-toc-title mb-2.5 flex shrink-0 items-center justify-between text-xs font-semibold text-ink-muted">
          <span>{{ t('article.toc') }}</span>
          <button
            type="button"
            class="grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted hover:bg-surface hover:text-ink"
            :aria-label="t('article.closeToc')"
            @click="tocOpen = false"
          >
            <X :size="13" aria-hidden="true" />
          </button>
        </div>
        <div :lang="article.lang" class="min-h-0 overflow-y-auto overscroll-contain">
          <TocList :items="tocEntries" :active-id="activeHeadingId" :links="!editing" @select="selectHeading" />
        </div>
      </nav>
    </PageToolbar>

    <!-- 全幅氛围暗幕封面头图（复刻居中标题 + 磨砂元信息胶囊 + 底部柔和弧形过渡） -->
    <header ref="heroEl" class="article-hero relative flex h-95 w-full flex-col justify-between overflow-hidden text-white px-5 pt-14 pb-12 @max-[680px]/blog-content:px-4 @max-[680px]/blog-content:pb-11">
      <div class="article-hero-bg pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <ArticleCoverImage
          :cover="article.cover" :preview="article.previews?.hero" :alt="article.title"
          fetchpriority="high" class="size-full object-cover object-center"
        />
      </div>
      <div class="article-hero-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <div class="article-hero-center relative z-10 my-auto flex w-full flex-col items-center px-4 pt-5 pb-3 text-center min-h-0 overflow-y-auto" tabindex="0" :aria-label="t('article.cover')">
        <h1 :lang="article.lang" class="article-hero-title m-0 text-[clamp(24px,3.2cqi,36px)] font-bold leading-[1.3] tracking-[-0.015em] text-white">
          {{ article.title }}
        </h1>

        <div class="article-hero-cats mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-white/75">
          <NuxtLinkLocale :to="{ path: '/library', query: { q: article.category } }" class="article-hero-cat-link transition-colors duration-150 hover:text-white">
            {{ article.category }}
          </NuxtLinkLocale>
          <template v-for="(tag, index) in article.tags" :key="index">
            <span class="article-hero-cat-dot text-white/35" aria-hidden="true">·</span>
            <NuxtLinkLocale :to="{ path: '/library', query: { q: tag } }" class="article-hero-cat-link transition-colors duration-150 hover:text-white">
              {{ tag }}
            </NuxtLinkLocale>
          </template>
        </div>

        <span class="article-hero-divider mt-2.5 inline-flex items-center justify-center text-white/50" aria-hidden="true">
          <CornerDownRight :size="13" :stroke-width="1.7" />
        </span>

        <p :lang="article.lang" class="article-hero-summary mt-2 mb-0 max-w-190 text-[13px] leading-[1.7] text-white/80">
          {{ article.summary }}
        </p>

        <!-- 底部悬浮暗色磨砂元信息胶囊条 -->
        <div class="article-hero-dock relative z-10 mt-5 flex w-full flex-wrap items-center justify-center gap-2 @max-[680px]/blog-content:gap-1.5">
          <span class="article-meta-chip article-author-chip pl-1.5 pr-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88">
            <img :src="logoSrc" :alt="siteConfig.brand" class="article-author-avatar size-5 rounded-full object-cover ring-1 ring-white/25" width="20" height="20">
            <span>{{ siteConfig.brand }}</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" :title="t('article.date')">
            <CalendarDays :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <time :datetime="article.date">{{ article.date }}</time>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" :title="t('article.readsLabel')">
            <Eye :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <span>{{ t('count.reads', { count: n(articleReads) }) }}</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" :title="t('article.characters')">
            <FileText :size="12.5" class="shrink-0 text-white/65" aria-hidden="true" />
            <span>{{ t('count.characters', { count: n(article.wordCount) }) }}</span>
          </span>

          <span class="article-meta-chip px-3 inline-flex h-7.5 items-center gap-1.5 rounded-full border border-white/14 bg-black/38 text-[11.5px] font-medium tabular-nums backdrop-blur-md text-white/88" :title="t('article.duration')">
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

    <!-- 按内容卡片的可用宽度分栏；没有标题的文章沿用居中的单栏。 -->
    <div
      class="article-layout mx-auto w-full max-w-208 px-6 pt-9 pb-16 sm:px-10
        @max-2xl/blog-content:px-4 @max-2xl/blog-content:pt-7 @max-2xl/blog-content:pb-12"
      :class="{ 'has-toc': tocEntries.length }"
    >
      <ArticleReader :article="article" :prev-article="prevArticle" :next-article="nextArticle" :editing="editing">
        <template v-if="$slots.body" #default><slot name="body" /></template>
      </ArticleReader>
      <nav
        v-if="tocEntries.length"
        ref="tocRail"
        class="article-toc-rail sticky top-20 hidden max-h-[calc(100dvh_-_10rem)] min-w-0 flex-col self-start border-l border-border-strong pl-4"
        :aria-label="t('article.toc')"
      >
        <div class="mb-3 flex items-center gap-2 px-2 text-sm font-semibold text-ink">
          <ListTree :size="16" class="text-accent-ink" aria-hidden="true" />
          {{ t('article.toc') }}
        </div>
        <div :lang="article.lang" class="min-h-0 overflow-y-auto overscroll-contain">
          <TocList :items="tocEntries" :active-id="activeHeadingId" :links="!editing" @select="selectHeading" />
        </div>
      </nav>
    </div>
  </article>
</template>

<script setup lang="ts">
import { CalendarDays, Clock3, CornerDownRight, Eye, FileText, ListTree, X } from 'lucide-vue-next'
import { groupTocHeadings } from '~/utils/toc'
import { articles, type BlogArticle } from '~/utils/articles'
import { articleScrollHost, articleScrollToTop } from '~/utils/sheetScroll'

const props = defineProps<{
  article: BlogArticle
  editing?: boolean
  resolveHeading?: (id: string) => Element | null
}>()
const { t, n } = useI18n()
const { siteConfig } = useBlogContent()
const { getArticleReads } = useContentMetrics()
const logoSrc = useRuntimeConfig().app.baseURL + 'logo.svg'

const tocEntries = computed(() => groupTocHeadings(props.article.headings))
const currentIndex = computed(() => articles.findIndex(item => item.slug === props.article.slug))
const prevArticle = computed(() => (currentIndex.value > 0 ? articles[currentIndex.value - 1] ?? null : null))
const nextArticle = computed(() => (currentIndex.value >= 0 && currentIndex.value < articles.length - 1 ? articles[currentIndex.value + 1] ?? null : null))
const articleReads = computed(() => currentIndex.value < 0 ? 0 : getArticleReads(props.article.slug))

const tocOpen = ref(false)
const activeHeadingId = ref('')
const pastHero = ref(false)
const heroEl = useTemplateRef<HTMLElement>('heroEl')
const readingNav = useTemplateRef<HTMLElement>('readingNav')
const tocRail = useTemplateRef<HTMLElement>('tocRail')

let scrollRootEl: Element | null = null

// 只在本次读写切换中传递位置，不能让另一篇文章或从文库重新进入时沿用旧偏移。
const pendingPosition = useState<{ path: string, top: number } | null>('article-mode-position', () => null)
const route = useRoute()
onBeforeRouteLeave((to, from) => {
  pendingPosition.value = articleScrollToTop(to, from)
    ? null
    : { path: to.fullPath, top: scrollRootEl?.scrollTop || window.scrollY }
})

async function restorePosition() {
  if (!pendingPosition.value) return
  // Tiptap 在下一次 DOM 更新时挂接正文，提前还原会被尚未撑开的滚动区域截断。
  await nextTick()
  if (!heroEl.value?.isConnected || pendingPosition.value?.path !== route.fullPath) return
  articleScrollHost(heroEl.value).scrollTo({ top: pendingPosition.value.top, behavior: 'instant' })
  pendingPosition.value = null
  syncReadingPosition()
}

// 缓存的阅读页可能先激活、后插入滚动容器。等待退场过渡结束，再还原尚未消费的位置。
useRuntimeHook('page:transition:finish', restorePosition)

function headingElement(id: string) {
  return props.resolveHeading ? props.resolveHeading(id) : document.getElementById(id)
}

function selectHeading(id: string) {
  tocOpen.value = false
  // 正式文章使用可分享的锚点。编辑中的标题会随输入变化，定位时不改网址或编辑器选区。
  if (props.editing) headingElement(id)?.scrollIntoView({ block: 'start' })
}

function syncReadingPosition() {
  const hero = heroEl.value
  if (!hero || !readingNav.value) return
  // 以实际吸顶栏下沿为准，手机上还要让出站点顶栏的高度。
  const readingLine = readingNav.value.getBoundingClientRect().bottom + 28
  pastHero.value = hero.getBoundingClientRect().bottom <= readingLine
  if (!tocOpen.value && !tocRail.value?.offsetWidth) return
  // 短末节在滚到底时可能仍未抵达阅读线，这时目录应指向最后一节。
  const scroller = scrollRootEl?.scrollTop ? scrollRootEl : document.scrollingElement
  if (scroller && scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
    activeHeadingId.value = props.article.headings.at(-1)?.id ?? ''
    return
  }
  // 常驻和弹出目录共享阅读线，窄屏目录收起时跳过标题定位。
  const current = props.article.headings.findLast(({ id }) => {
    const heading = headingElement(id)
    return heading && heading.getBoundingClientRect().top <= readingLine
  })
  activeHeadingId.value = current?.id ?? ''
}

watch(tocOpen, (open) => { if (open) syncReadingPosition() })
watch(() => props.article.headings, syncReadingPosition, { flush: 'post' })
watch(tocRail, (rail, _, onCleanup) => {
  if (!rail) return
  // 折叠站点侧栏也会改变文章可用宽度，此时窗口本身可能没有触发 resize。
  const observer = new ResizeObserver(() => {
    if (rail.offsetWidth) tocOpen.value = false
    syncReadingPosition()
  })
  observer.observe(rail)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

onMounted(() => {
  if (!heroEl.value) return
  scrollRootEl = heroEl.value.closest('.blog-sheet')
  scrollRootEl?.addEventListener('scroll', syncReadingPosition, { passive: true })
  window.addEventListener('scroll', syncReadingPosition, { passive: true })
  window.addEventListener('resize', syncReadingPosition)
  syncReadingPosition()
  void restorePosition()
})

onActivated(() => {
  syncReadingPosition()
  void restorePosition()
})

onDeactivated(() => {
  tocOpen.value = false
})

onBeforeUnmount(() => {
  scrollRootEl?.removeEventListener('scroll', syncReadingPosition)
  window.removeEventListener('scroll', syncReadingPosition)
  window.removeEventListener('resize', syncReadingPosition)
})
</script>

<style>
/* 读写模式都由内容区铺满文章底色，短文下方的留白也与封面弧线同色。 */
.blog-content:has(.article-detail) {
  padding: 0;
  background-color: var(--ui-article-canvas);
  transition: background-color 240ms ease;
}

/* 正文最多约 47 个全角字。只有能同时容纳正文、栏距和目录时才显示右栏。 */
@container blog-content (min-width: 64rem) {
  .article-layout.has-toc {
    display: grid;
    max-width: 72rem;
    grid-template-columns: minmax(0, 47rem) minmax(0, 16rem);
    justify-content: center;
    column-gap: clamp(2rem, 4cqi, 4rem);
  }

  .article-toc-rail { display: flex; }
  .article-toc-rail .toc-row > :last-child { text-wrap: balance; }
  .article-toc-trigger,
  .article-toc-popover { display: none; }
}

/* 目录跳转后，标题与阅读栏之间保留一段空隙。移动端还有站点顶栏。 */
.article-detail .md-prose :is(h1, h2, h3, h4, h5, h6) {
  scroll-margin-top: 4.5rem;
}

@media (width < 52rem) {
  .article-detail .md-prose :is(h1, h2, h3, h4, h5, h6) {
    scroll-margin-top: 7.75rem;
  }
}

/* 封面有暗色遮罩，两种主题都用白字。进入正文后沿用通用悬浮按钮的主题色。 */
.article-on-cover :is(.ui-floating-btn, .article-save-status, .article-editor-toolbar) {
  border-color: color-mix(in oklab, #fff 15%, transparent);
  background-color: color-mix(in oklab, #000 32%, transparent);
  color: color-mix(in oklab, #fff 88%, transparent);
  box-shadow: none;
}

@media (hover: hover) {
  .article-on-cover .ui-floating-btn:hover {
    border-color: color-mix(in oklab, #fff 28%, transparent);
    background-color: color-mix(in oklab, #000 48%, transparent);
    color: #fff;
  }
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

/* 封面底部柔和弧形过渡，与正文画布无缝衔接 */

.article-hero-curve {
  fill: var(--ui-article-canvas);
  transition: fill 240ms ease;
}
</style>
