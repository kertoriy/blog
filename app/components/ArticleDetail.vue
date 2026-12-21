<template>
  <article class="article-detail @container/article-layout flex min-h-0 w-full gap-2">
    <!-- 读写共用正文滚动区，切换模式时保留相同的封面与段落位置。 -->
    <div ref="readingPane" class="article-reading-pane min-w-0 flex-1" @scroll.passive="syncReadingPosition">
      <div ref="readingContent" class="@container/blog-content">
        <!-- 窄屏目录与编辑工具共用悬浮栏。 -->
        <PageToolbar overlay class="@container/article-overlay">
          <div
            ref="readingNav" class="flex h-9.5 w-full min-w-0 items-center justify-end gap-2 @max-sm/blog-content:gap-1"
            :class="{ 'article-on-cover': !pastHero }"
          >
            <!-- 同一组控件在两栏间移动，窗口缩放时不重建编辑器或工具栏。 -->
            <Teleport v-if="editing" :to="railEditor ?? 'body'" :disabled="!editorInRail">
              <div
                class="min-w-0"
                :class="{ 'flex flex-1 items-center justify-between gap-2 @max-sm/blog-content:gap-1': !editorInRail }"
              >
                <div v-if="!editorInRail" class="flex items-center gap-2 @max-sm/article-overlay:gap-1"><slot name="actions" :open-info="openInfo" /></div>
                <div class="min-w-0"><slot name="tools" :wrapped="editorInRail && wrapTools" :in-rail="editorInRail" /></div>
                <div v-if="!editorInRail" class="flex items-center gap-2 @max-sm/article-overlay:gap-1">
                  <slot name="status" />
                </div>
              </div>
            </Teleport>
            <button
              v-if="article.headings.length"
              type="button" class="article-toc-trigger ui-floating-btn"
              :class="{ '@max-xl/blog-content:w-8 @max-xl/blog-content:px-0': editing }"
              :aria-expanded="tocOpen"
              :aria-label="t('article.toggleToc')"
              @click="tocOpen = !tocOpen"
            >
              <ListTree :size="13.5" aria-hidden="true" />
              <span :class="{ '@max-xl/blog-content:sr-only': editing }">{{ t('common.toc') }}</span>
            </button>
            <!-- 窄屏将目录放在保存之前，复用右栏的保存动作和禁用状态。 -->
            <slot v-if="editing && !editorInRail" name="editActions" :floating="true" />
          </div>

          <!-- 预渲染出可直接引用的章节链接，展开时只改变面板可见性。 -->
          <nav
            v-if="article.headings.length"
            v-show="tocOpen"
            class="article-toc-popover pointer-events-auto absolute top-full right-5 z-30 flex max-h-[min(26rem,calc(100dvh_-_9rem))] w-70 max-w-[calc(100%_-_2.5rem)] flex-col rounded-card border border-border bg-canvas/95 p-4 text-left text-ink shadow-lg backdrop-blur-md max-[52rem]:right-3"
            :aria-label="t('article.toc')"
          >
            <div class="mb-1 flex shrink-0 justify-end">
              <button
                type="button"
                class="grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted hover:bg-surface hover:text-ink"
                :aria-label="t('article.closeToc')"
                @click="tocOpen = false"
              >
                <X :size="13" aria-hidden="true" />
              </button>
            </div>
            <div ref="popoverTocList" :lang="article.lang" class="min-h-0 overflow-y-auto overscroll-contain">
              <TocList class="toc-connected article-toc-list" :items="tocEntries" :active-id="activeHeadingId" :links="!editing" highlight="text" show-heading-level @select="selectHeading" />
            </div>
          </nav>
        </PageToolbar>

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

            <div v-if="article.tags.length" class="article-hero-cats mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-white/75">
              <template v-for="(tag, index) in article.tags" :key="tag">
                <span v-if="index" class="article-hero-cat-dot text-white/35" aria-hidden="true">·</span>
                <NuxtLinkLocale :to="{ path: '/library', query: { tag } }" class="article-hero-cat-link wrap-anywhere transition-colors duration-150 hover:text-white">
                  {{ tag }}
                </NuxtLinkLocale>
              </template>
            </div>

            <p v-if="article.summary" :lang="article.lang" class="article-hero-summary mt-2 mb-0 max-w-190 text-[13px] leading-[1.7] text-white/80">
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

        <div class="mx-auto w-full max-w-208 px-6 pt-9 pb-16 sm:px-10 @max-2xl/blog-content:px-4 @max-2xl/blog-content:pt-7 @max-2xl/blog-content:pb-12">
          <ArticleReader :article="article">
            <template v-if="$slots.body" #default><slot name="body" /></template>
          </ArticleReader>
          <!-- 静态 HTML 在文末提供作者链接。宽屏移动同一张卡片，切换宽度时保留喜欢和下载反馈。 -->
          <Teleport :to="railFooter ?? 'body'" :disabled="!footerInRail">
            <ArticleFooter
              :article="article" :prev-article="prevArticle" :next-article="nextArticle" :editing="editing"
              :class="{ 'mt-12 pt-2': !footerInRail }"
            >
              <!-- 没有独立右栏时才在文末提供操作，避免宽屏出现两处返回。 -->
              <ArticleReadActions v-if="!editing && !railVisible" :back-path="backPath" :slug="article.slug" :show-edit="canEdit" />
            </ArticleFooter>
          </Teleport>
        </div>
      </div>
    </div>

    <aside v-if="canEdit || editing || tocEntries.length" ref="tocRail" class="article-toc-rail relative hidden min-h-0 shrink-0 flex-col gap-2"
      :style="{ width: railWidthCss(railWidth) ?? 'clamp(15rem, 30%, 28rem)' }">
      <RailResizeHandle v-if="railVisible" v-model="railWidth" />
      <!-- 返回始终是操作栏的第一个控件，视觉位置与键盘顺序在读写切换后保持一致。 -->
      <section v-if="railVisible" class="article-edit-card @container/edit-card flex shrink-0 items-center justify-between gap-1 rounded-panel border border-border bg-canvas px-2.5 py-2"
        :aria-label="editing ? t('editor.bodyEditor') : t('library.actions', { title: article.title })">
        <template v-if="editing">
          <slot name="editBack" />
          <div class="flex shrink-0 gap-0.5 rounded-full border border-border bg-surface p-0.5">
            <button v-for="tab in railTabs" :key="tab.key" type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-full text-ink-muted transition-colors hover:text-ink aria-pressed:bg-canvas aria-pressed:text-accent-ink aria-pressed:shadow-sm @xs/edit-card:size-9"
              :aria-label="t(tab.label)" :title="t(tab.label)"
              :aria-pressed="railTab === tab.key" @click="railTab = tab.key">
              <component :is="tab.icon" :size="17" aria-hidden="true" />
            </button>
          </div>
          <slot name="editActions" :floating="false" />
        </template>
        <ArticleReadActions v-else :back-path="backPath" :slug="article.slug" :show-edit="canEdit" compact />
      </section>

      <!-- 正文格式独立成卡，切换下方信息、配图或目录时保留编辑器选区和工具状态。 -->
      <div v-if="editing" ref="railEditor" class="article-format-card shrink-0 rounded-panel border border-border bg-canvas p-2.5" />

      <div class="article-rail-content flex min-h-0 flex-1 flex-col rounded-panel border border-border bg-canvas p-4">
        <div v-if="editing" v-show="railTab === 'info'" ref="infoRail" class="flex min-h-0 flex-1 flex-col" />
        <div v-if="$slots.assistant" v-show="railTab === 'assistant'" ref="assistantRail" class="flex min-h-0 flex-1 flex-col" />
        <div v-show="!editing || railTab === 'toc'" class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain">
          <nav v-if="tocEntries.length" class="flex min-h-28 flex-col rounded-2xl border border-border bg-(--ui-bar-bg) px-2 py-4" :aria-label="t('article.toc')">
            <div ref="railTocList" :lang="article.lang" class="min-h-0 overflow-y-auto overscroll-contain">
              <TocList class="toc-connected article-toc-list" :items="tocEntries" :active-id="activeHeadingId" :links="!editing" highlight="text" show-heading-level @select="selectHeading" />
            </div>
          </nav>
          <div ref="railFooter" class="mt-auto max-h-7/10 shrink-0 overflow-y-auto overscroll-contain" />
        </div>
      </div>
    </aside>
    <template v-if="$slots.assistant">
      <button v-if="!railVisible" type="button" class="ui-btn-primary fixed right-5 bottom-5 z-30" @click="openMobilePanel('assistant')">
        <EggFried :size="16" aria-hidden="true" />{{ t('imagePanel.title') }}
      </button>
      <dialog ref="panelDialog" :aria-label="mobileTitle" class="article-panel-dialog m-auto rounded-panel border border-border bg-canvas p-4 text-ink backdrop:bg-black/35">
        <div class="mb-3 flex items-center justify-between">
          <strong class="text-sm">{{ mobileTitle }}</strong>
          <button type="button" class="ui-btn" :aria-label="t('common.close')" @click="panelDialog?.close()"><X :size="16" /></button>
        </div>
        <div v-show="mobilePanel === 'info'" ref="infoMobile" class="flex min-h-0 flex-1 flex-col" />
        <div v-if="!railVisible && mobilePanel === 'info'" class="mt-3 flex shrink-0 items-center justify-between gap-1 border-t border-border pt-3">
          <slot name="editBack" />
          <slot name="editActions" :floating="false" />
        </div>
        <div v-show="mobilePanel === 'assistant'" ref="assistantMobile" class="flex min-h-0 flex-1 flex-col" />
      </dialog>
      <!-- 宽窄屏共用一个会话实例，旋转屏幕或切换目录时保留草稿和进行中的请求。 -->
      <Teleport v-if="assistantTarget" :to="assistantTarget"><slot name="assistant" /></Teleport>
      <Teleport v-if="infoTarget" :to="infoTarget"><slot name="info" /></Teleport>
    </template>
  </article>
</template>

<script setup lang="ts">
import { CalendarDays, Clock3, EggFried, Eye, FileText, ListTree, X } from 'lucide-vue-next'
import { groupTocHeadings } from '~/utils/toc'
import { articles, type BlogArticle } from '~/utils/articles'
import { articleScrollHost, articleScrollToTop, sheetScrollKey } from '~/utils/sheetScroll'
import { railWidthCss } from '~/utils/railWidth'

const props = defineProps<{
  article: BlogArticle
  editing?: boolean
  resolveHeading?: (id: string) => Element | null
}>()
const { t, n } = useI18n()
const canEdit = useLocalArticleAccess()
const route = useRoute()
const localePath = useLocalePath()
const backPath = ref(localePath('/library'))

// 返回地址由文章页保管。切换分栏会重建操作按钮，从编辑页返回时仍需保留原来的列表筛选。
function syncBackPath() {
  if (props.editing) return
  const previous = window.history.state?.back
  const path = typeof previous === 'string' ? previous.split(/[?#]/, 1)[0] : undefined
  if (path === localePath({ name: 'library-edit-slug', params: { slug: props.article.slug } })) return
  backPath.value = path === localePath('/library') || path === localePath('/archive') ? previous : localePath('/library')
}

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
const readingPane = useTemplateRef<HTMLElement>('readingPane')
const readingContent = useTemplateRef<HTMLElement>('readingContent')
const heroEl = useTemplateRef<HTMLElement>('heroEl')
const readingNav = useTemplateRef<HTMLElement>('readingNav')
const tocRail = useTemplateRef<HTMLElement>('tocRail')
const railTocList = useTemplateRef<HTMLElement>('railTocList')
const popoverTocList = useTemplateRef<HTMLElement>('popoverTocList')
const railEditor = useTemplateRef<HTMLElement>('railEditor')
const railFooter = useTemplateRef<HTMLElement>('railFooter')
const pageActive = ref(false)
const railVisible = ref(false)
const wrapTools = ref(false)
const railWidth = ref<number | null>(null)
const railTabs = [
  { key: 'info', label: 'editor.infoStep', icon: FileText },
  { key: 'assistant', label: 'imagePanel.title', icon: EggFried },
  { key: 'toc', label: 'common.toc', icon: ListTree }
] as const
// 入口只决定首次打开哪个面板，编辑中切换标签无需导航，也不会重建正文和配图面板。
const railTab = ref<typeof railTabs[number]['key']>(railTabs.find(tab => tab.key === route.query.panel)?.key ?? 'info')
const mobilePanel = ref<'info' | 'assistant'>('info')
const mobileTitle = computed(() => t(mobilePanel.value === 'info' ? 'editor.infoStep' : 'imagePanel.title'))
const infoRail = useTemplateRef<HTMLElement>('infoRail')
const infoMobile = useTemplateRef<HTMLElement>('infoMobile')
const infoTarget = computed(() => railVisible.value ? infoRail.value : infoMobile.value)
const assistantRail = useTemplateRef<HTMLElement>('assistantRail')
const assistantMobile = useTemplateRef<HTMLElement>('assistantMobile')
const panelDialog = useTemplateRef<HTMLDialogElement>('panelDialog')
const assistantTarget = computed(() => railVisible.value ? assistantRail.value : assistantMobile.value)
// 从窄屏弹层回到双栏时继续展示刚才的面板；表单和配图面板各自只挂载一份。
watch(railVisible, wide => {
  if (wide && panelDialog.value?.open) {
    railTab.value = mobilePanel.value
    panelDialog.value.close()
  }
})
async function openMobilePanel(panel: typeof mobilePanel.value) {
  mobilePanel.value = panel
  await nextTick()
  if (!railVisible.value) panelDialog.value?.showModal()
}
function openInfo() {
  if (railVisible.value) railTab.value = 'info'
  else void openMobilePanel('info')
}
const editorInRail = computed(() => railVisible.value && !!railEditor.value)
const footerInRail = computed(() => pageActive.value && railVisible.value && !!railFooter.value)

const attachScroll = inject(sheetScrollKey, null)
let releaseScroll: (() => void) | undefined

// 富文本保留了阅读页折叠的额外空行。用阅读线上的非空段落及同文出现次序定位，
// 相对封面测量距离，排除路由过渡动画带来的整体位移。
function articleBlocks() {
  return Array.from(readingContent.value?.querySelectorAll('.md-prose > *') ?? [])
}
function blockAnchor() {
  if (!pastHero.value || !heroEl.value || !readingNav.value) return
  const line = readingNav.value.getBoundingClientRect().bottom + 28
  const blocks = articleBlocks()
  const block = blocks.find(el => el.textContent?.trim() && el.getBoundingClientRect().bottom >= line)
  if (!block) return
  return {
    text: block.textContent,
    occurrence: blocks.filter(el => el.textContent === block.textContent).indexOf(block),
    offset: block.getBoundingClientRect().top - heroEl.value.getBoundingClientRect().top
  }
}

// 位置只在同一篇文章的读写切换中传递，从文库重新进入时不复用。
const pendingPosition = useState<{
  path: string, top: number, width: number | null, anchor: ReturnType<typeof blockAnchor>
} | null>('article-mode-position', () => null)
onBeforeRouteLeave((to, from) => {
  pendingPosition.value = articleScrollToTop(to, from)
    ? null
    : { path: to.fullPath, top: articleScrollHost(readingPane.value).scrollTop, width: railWidth.value, anchor: blockAnchor() }
})

async function restorePosition() {
  if (pendingPosition.value?.path !== route.fullPath) return
  // 先恢复拖动后的分栏比例，再等待正文挂接和换行完成，避免读写切换后同一滚动位置对应不同段落。
  railWidth.value = pendingPosition.value.width
  await nextTick()
  if (!heroEl.value?.isConnected || pendingPosition.value?.path !== route.fullPath) return
  const { top, anchor } = pendingPosition.value
  const block = anchor && articleBlocks().filter(el => el.textContent === anchor.text)[anchor.occurrence]
  // 图片、特殊语法等找不到对应块时，仍按原来的滚动距离还原。
  const delta = anchor && block ? block.getBoundingClientRect().top - heroEl.value.getBoundingClientRect().top - anchor.offset : 0
  articleScrollHost(heroEl.value).scrollTo({ top: top + delta, behavior: 'instant' })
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
  const scroller = articleScrollHost(readingPane.value)
  if (scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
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
// 等悬浮栏插槽里的 v-show 生效后再测量。只滚动目录自身，让当前项可见且正文保持原位。
watch([activeHeadingId, railTab, railVisible, tocOpen], async () => {
  await nextTick()
  const list = tocOpen.value ? popoverTocList.value : railTocList.value
  const current = list?.querySelector('[aria-current="location"]')
  if (!list?.clientHeight || !current) return
  const row = current.getBoundingClientRect()
  const bounds = list.getBoundingClientRect()
  if (row.top < bounds.top) list.scrollTop += row.top - bounds.top
  else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom
})
function syncRail() {
  // 以文章实际可用宽度为准，站点侧栏折叠也可能触发分栏切换。
  railVisible.value = !!tocRail.value?.offsetWidth
  // 矮窗口复用单行横向工具栏，为两张操作卡下方的内容留出空间。
  wrapTools.value = (tocRail.value?.clientHeight ?? 0) >= 420
  if (railVisible.value) tocOpen.value = false
  syncReadingPosition()
}

watch(tocRail, (rail, _, onCleanup) => {
  syncRail()
  if (!rail) return
  const observer = new ResizeObserver(syncRail)
  observer.observe(rail)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

// 阅读进度、拖动和回顶都跟随正文卡片。缓存页停用时归还外置滚动条。
function connectScroll() {
  if (!readingPane.value || !readingContent.value || releaseScroll) return
  pageActive.value = true
  syncBackPath()
  releaseScroll = attachScroll?.(readingPane.value, readingContent.value)
  window.addEventListener('scroll', syncReadingPosition, { passive: true })
  window.addEventListener('resize', syncReadingPosition)
  syncRail()
  void restorePosition()
}

function disconnectScroll() {
  // 页面进入缓存时将作者卡片收回正文，重新激活后按可用宽度放置。
  pageActive.value = false
  releaseScroll?.()
  releaseScroll = undefined
  tocOpen.value = false
  window.removeEventListener('scroll', syncReadingPosition)
  window.removeEventListener('resize', syncReadingPosition)
}

onMounted(connectScroll)
onActivated(connectScroll)
onDeactivated(disconnectScroll)
onBeforeUnmount(disconnectScroll)
</script>

<style>
.article-panel-dialog[open] {
  display: flex;
  flex-direction: column;
  width: min(32rem, calc(100vw - 1.5rem));
  height: min(44rem, calc(100dvh - 2rem));
}
/* 读写模式都由内容区铺满文章底色，短文下方的留白也与封面弧线同色。 */
.blog-content:has(.article-detail) {
  --ui-article-canvas: #171717;
  padding: 0;
  background-color: var(--ui-article-canvas);
  transition: background-color 240ms ease;
}
:root[data-theme="light"] .blog-content:has(.article-detail) {
  --ui-article-canvas: #ffffff;
}

/* 桌面内容格只负责分配高度，卡片各自绘制四边与圆角。正文在卡内滚动，栏间露出站点底色。 */
@media (width >= 52rem) {
  .blog-sheet:has(.article-detail) {
    overflow: clip;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  .blog-content:has(.article-detail) {
    display: flex;
    height: 100%;
    min-height: 0;
    background: transparent;
  }

  .new-article:has(.article-detail) {
    display: flex;
    min-height: 0;
    flex-direction: column;
  }

  .article-detail { flex: 1; }

  .article-reading-pane {
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: none;
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-panel);
    background: var(--ui-article-canvas);
  }

  .article-reading-pane,
  .article-edit-card,
  .article-format-card,
  .article-rail-content { box-shadow: var(--ui-shadow-sheet); }
}

/* 可用宽度足够时显示独立目录卡片；长目录只滚动列表。 */
@container article-layout (min-width: 56rem) {
  .article-toc-rail { display: flex; }
  .article-toc-rail .toc-label { text-wrap: balance; }
  .article-toc-trigger,
  .article-toc-popover { display: none; }
}

/* 矮窗口收紧留白，保留操作按钮的点击范围。 */
@media (height < 48rem) {
  .article-rail-content { padding-block: .75rem; }
  .article-edit-card { padding-block: .375rem; }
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
1. 文章封面（居中斜体标题、暗色磨砂胶囊栏与柔和底弧）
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

/* 居中标题、标签与摘要 */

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
