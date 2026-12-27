<template>
  <div class="blog-shell" :class="{ 'is-collapsed': sidebarCollapsed }">
    <a href="#blog-main" class="blog-skip fixed z-50 rounded-[10px]">{{ t('shell.skip') }}</a>

    <aside class="blog-rail min-w-0 min-h-0 h-full overflow-hidden">
      <BlogSidebar
        :theme="theme"
        :collapsed="sidebarCollapsed"
        @set-theme="setTheme"
        @collapse="sidebarCollapsed = true"
        @expand="sidebarCollapsed = false"
      />
    </aside>

    <!-- 右侧 2×2 卡片网格：Header + 回到顶部按钮 / Content + 外置 1:1 自定义滚动条 -->
    <div class="blog-workspace gap-1 min-w-0" :style="{ '--source-width': pageRailWidth }">
      <header class="blog-topbar flex items-center justify-between gap-3 min-w-0">
        <div class="blog-topbar-left flex items-center gap-1.5 min-w-0">
          <button
            ref="menuTrigger"
            type="button"
            class="blog-icon-btn blog-mobile-trigger min-h-8 min-w-8 place-items-center rounded-full cursor-pointer"
            :aria-label="t('shell.open')"
            aria-controls="blog-drawer"
            :aria-expanded="menuOpen"
            @click="openMenu"
          >
            <PanelLeftOpen :size="16" :stroke-width="1.75" aria-hidden="true" />
          </button>

          <nav class="blog-breadcrumb min-w-0" :aria-label="t('shell.breadcrumb')">
            <ol class="blog-breadcrumb-track m-0 inline-flex h-8 max-w-full min-w-0 list-none items-center rounded-full p-0.5 text-[12.5px] whitespace-nowrap">
              <li class="inline-flex shrink-0 items-center" :class="{ 'max-sm:hidden': readingSlug }">
                <NuxtLinkLocale
                  to="/"
                  class="blog-breadcrumb-link inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-ink-muted"
                  :title="siteConfig.name"
                >
                  <House :size="13" :stroke-width="1.85" class="blog-breadcrumb-home-icon shrink-0" aria-hidden="true" />
                  <span class="max-md:hidden">{{ siteConfig.name }}</span>
                </NuxtLinkLocale>
              </li>
              <li class="inline-flex shrink-0 items-center" :class="{ 'max-sm:hidden': readingSlug }" aria-hidden="true">
                <ChevronRight :size="12" :stroke-width="1.85" class="blog-breadcrumb-sep mx-0.5" />
              </li>
              <template v-if="breadcrumb.parent">
                <li class="inline-flex shrink-0 items-center">
                  <NuxtLinkLocale
                    :to="breadcrumb.parent.to"
                    class="blog-breadcrumb-link inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-ink-secondary"
                  >
                    <span>{{ breadcrumb.parent.label }}</span>
                  </NuxtLinkLocale>
                </li>
                <li class="inline-flex shrink-0 items-center" aria-hidden="true">
                  <ChevronRight :size="12" :stroke-width="1.85" class="blog-breadcrumb-sep mx-0.5" />
                </li>
              </template>
              <li class="inline-flex min-w-0 items-center">
                <span aria-current="page" class="blog-breadcrumb-current inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full px-2.5">
                  <component :is="breadcrumb.icon" v-if="breadcrumb.icon" :size="13" :stroke-width="1.85" class="blog-breadcrumb-current-icon shrink-0" aria-hidden="true" />
                  <span v-else class="blog-breadcrumb-dot size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  <span class="truncate">{{ breadcrumb.current }}</span>
                </span>
              </li>
            </ol>
          </nav>
        </div>

        <div class="blog-topbar-right flex items-center gap-1.5">
          <SwitchLocalePathLink
            v-if="nextLocale"
            :locale="nextLocale.code"
            :hreflang="nextLocale.language"
            :aria-label="t('shell.switchLanguage', { language: nextLocale.name })"
            :title="t('shell.switchLanguage', { language: nextLocale.name })"
            class="blog-icon-btn min-h-8 min-w-8 place-items-center rounded-full"
          >
            <Languages :size="16" :stroke-width="1.75" aria-hidden="true" />
          </SwitchLocalePathLink>
          <!-- 独立 FPS 实时帧率胶囊（配专属仪表盘图标） -->
          <div
            v-if="hasTelemetry && telemetry.fps.supported"
            class="blog-telemetry-pill blog-telemetry-fps items-center gap-1.25 h-7.5 rounded-full text-[11.5px] tabular-nums whitespace-nowrap cursor-default"
            :title="telemetry.fps.detail"
            :aria-label="t('shell.fps')"
          >
            <Gauge
              :size="13"
              :stroke-width="1.8"
              class="blog-fps-icon"
              :class="{
                'is-warn': (telemetry.fps.value ?? 60) < 50 && (telemetry.fps.value ?? 60) >= 30,
                'is-low': (telemetry.fps.value ?? 60) < 30
              }"
              aria-hidden="true"
            />
            <strong class="blog-fps-num">{{ telemetry.fps.value ?? 60 }}</strong>
            <span class="blog-fps-unit text-[10.5px] font-medium">FPS</span>
          </div>

          <!-- 独立内存数值胶囊 -->
          <div
            v-if="hasTelemetry && telemetry.memory.supported"
            class="blog-telemetry-pill blog-telemetry-mem items-center gap-1.25 h-7.5 rounded-full text-[11.5px] tabular-nums whitespace-nowrap cursor-default"
            :title="telemetry.memory.detail"
            :aria-label="t('shell.memory')"
          >
            <MemoryStick :size="12.5" :stroke-width="1.75" aria-hidden="true" />
            <span>{{ telemetry.memory.label }}</span>
          </div>

        </div>
      </header>

      <!-- Header 右侧独立圆形「回到顶部」按钮卡片（带实时紫色阅读进度环） -->
      <button
        type="button"
        class="blog-top-btn relative place-items-center w-11 h-11 p-0 rounded-full cursor-pointer overflow-hidden"
        :class="{ 'is-scrolled': isScrolled }"
        :title="isScrolled ? t('shell.topProgress', { percent: scrollPercent }) : t('shell.top')"
        :aria-label="t('shell.top')"
        @click="scrollToTop"
      >
        <svg class="blog-top-ring absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 44 44" aria-hidden="true">
          <circle class="blog-top-ring-track" cx="22" cy="22" :r="RING_RADIUS" />
          <circle
            class="blog-top-ring-bar"
            cx="22"
            cy="22"
            :r="RING_RADIUS"
            :stroke-dasharray="RING_CIRCUMFERENCE"
            :stroke-dashoffset="ringDashOffset"
          />
        </svg>
        <ArrowUp :size="15.5" :stroke-width="1.9" class="blog-top-arrow relative z-1" aria-hidden="true" />
      </button>

      <!-- 常驻宿主先于正文挂载，阅读筛选可在宽窄屏间移动，并保留同一个页面实例。 -->
      <div id="blog-reading-rail" class="contents" />

      <!-- 独立 Content 卡片（隐藏原生滚动条，由右侧外置轨道 1:1 映射） -->
      <div
        ref="sheet"
        class="blog-sheet min-w-0 min-h-0"
        :class="{ 'is-dragging': isDragging }"
        @scroll.passive="syncScrollbar"
      >
        <!-- 仅作用于内容区域正中央的转圈加载遮罩（零布局占位） -->
        <div class="blog-sheet-spinner-anchor sticky z-40 overflow-visible pointer-events-none" aria-hidden="true">
          <Transition name="loader-fade">
            <div
              v-if="contentLoading"
              class="blog-sheet-spinner-overlay grid place-items-center w-full"
              role="status"
              :aria-label="t('shell.loadingContent')"
            >
              <span class="app-loader-ring rounded-full" />
            </div>
          </Transition>
        </div>

        <main id="blog-main" ref="contentEl" tabindex="-1" class="blog-content w-full">
          <slot />
        </main>
      </div>

      <!-- 与 .blog-sheet 同网格格位的独立浮层宿主（覆盖整张内容卡片，不干扰正文排版与滚动高度） -->
      <div id="blog-sheet-overlay" class="blog-sheet-overlay-host min-w-0 min-h-0 overflow-hidden pointer-events-none" />

      <!-- Content 右侧独立 1:1 外置自定义滚动条卡片（支持滚轮与触控板滚动手势） -->
      <div
        class="blog-scroll-rail relative flex-col items-center gap-3 w-11 h-full min-h-0"
        :class="{ 'is-inactive': !canScroll, 'is-active-scroll': isScrolled || isDragging }"
        aria-hidden="true"
        @wheel="onRailWheel"
      >
        <div ref="scrollTrack" class="blog-scroll-track relative min-h-0 w-full" @pointerdown="onTrackPointerDown">
          <div class="blog-scroll-guide pointer-events-none">
            <div class="blog-scroll-fill absolute rounded-full pointer-events-none" :style="fillStyle" />
          </div>
          <div
            class="blog-scroll-thumb absolute z-2 grid place-items-center w-3 rounded-full"
            :class="{ 'is-dragging': isDragging }"
            :style="thumbStyle"
            @pointerdown="onThumbPointerDown"
            @pointermove="onThumbPointerMove"
            @pointerup="onThumbPointerUp"
            @pointercancel="onThumbPointerUp"
          >
            <span class="blog-scroll-grip w-1 h-1.75 pointer-events-none" aria-hidden="true" />
          </div>
        </div>
        <span class="blog-scroll-percent text-[9.5px] tabular-nums select-none">{{ canScroll ? `${scrollPercent}%` : '—' }}</span>
      </div>
    </div>

    <dialog id="blog-drawer" ref="drawer" class="blog-drawer" :aria-label="t('shell.sidebar')" @click.self="closeMenu" @close="menuOpen = false">
      <BlogSidebar :theme="theme" mobile @set-theme="setTheme" @navigate="closeMenu" @close="closeMenu" />
    </dialog>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  ArrowUp,
  BookOpen,
  ChevronRight,
  Compass,
  Feather,
  FilePenLine,
  FileText,
  Gauge,
  HeartHandshake,
  House,
  Languages,
  MemoryStick,
  NotebookPen,
  PanelLeftOpen
} from 'lucide-vue-next'
import { usePageRailWidth } from '~/composables/usePageRailWidth'
import { articles } from '~/utils/articles'
import { sheetPagePath, sheetScrollKey } from '~/utils/sheetScroll'

const routeBaseName = useRouteBaseName()
const { t, locales, locale } = useI18n()
// 单个入口按配置顺序切换语言，只有一种语言时隐藏。
const nextLocale = computed(() => {
  const available = locales.value
  if (available.length < 2) return
  const current = available.findIndex(language => language.code === locale.value)
  return available[(current + 1) % available.length]
})
const { siteConfig } = useBlogContent()
const route = useRoute()
const { width: pageRailWidth } = usePageRailWidth()
// 手机阅读时缩短面包屑，为文章标题留出空间。
const readingSlug = computed(() => routeBaseName(route) === 'library-slug' ? String(route.params.slug) : '')
const router = useRouter()
const { theme, setTheme } = useTheme()
const { telemetry, hasTelemetry } = useBrowserMemory()

const drawer = useTemplateRef<HTMLDialogElement>('drawer')
const menuTrigger = useTemplateRef<HTMLButtonElement>('menuTrigger')
const sheet = useTemplateRef<HTMLDivElement>('sheet')
const contentEl = useTemplateRef<HTMLElement>('contentEl')
const scrollTrack = useTemplateRef<HTMLDivElement>('scrollTrack')

const menuOpen = ref(false)
const sidebarCollapsed = ref(false)

// 外置 1:1 自定义滚动条状态
const scrollTop = ref(0)
const scrollProgress = ref(0)
const canScroll = ref(false)
const thumbHeight = ref(0)
const thumbOffset = ref(0)
const isDragging = ref(false)

const RING_RADIUS = 18.5
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

let mobileScreen: MediaQueryList | undefined
let resizeObserver: ResizeObserver | undefined
let dragStartY = 0
let dragStartScrollTop = 0
let dragMaxThumbY = 1
let dragMaxScroll = 0

// 归档是文库内的展示方式，切换时面包屑不增加层级。
const pageTitleKeys: Record<string, string> = {
  index: 'nav.home', library: 'nav.library', archive: 'nav.library', notes: 'nav.notes',
  sites: 'nav.sites', friends: 'nav.friends', about: 'nav.about',
  'library-new': 'library.newArticle', 'library-edit-slug': 'editor.editArticle'
}

const pageIcons: Record<string, Component> = {
  library: BookOpen,
  archive: BookOpen,
  notes: NotebookPen,
  sites: Compass,
  friends: HeartHandshake,
  about: Feather,
  'library-slug': FileText,
  'library-new': FilePenLine,
  'library-edit-slug': FilePenLine
}

const breadcrumb = computed(() => {
  // 使用不含语言后缀的路由名，避免语言前缀被误当成栏目或文章名。
  const name = String(routeBaseName(route) ?? '')
  const icon = pageIcons[name] ?? null
  if (name === 'library-slug' || name === 'library-edit-slug') {
    const found = articles.find(item => item.slug === route.params.slug)
    return {
      parent: { label: t('nav.library'), to: '/library' },
      current: found?.title ?? String(route.params.slug),
      icon
    }
  }
  return { parent: null, current: t(pageTitleKeys[name] ?? 'nav.page'), icon }
})

const isScrolled = computed(() => scrollTop.value > 32)
const scrollPercent = computed(() => Math.round(scrollProgress.value * 100))

const ringDashOffset = computed(() => {
  const ratio = canScroll.value ? scrollProgress.value : 0
  return RING_CIRCUMFERENCE * (1 - ratio)
})

const thumbStyle = computed(() => ({
  height: `${thumbHeight.value}px`,
  transform: `translateY(${thumbOffset.value}px)`
}))

const fillStyle = computed(() => ({
  height: `${canScroll.value ? Math.round(thumbOffset.value + thumbHeight.value * 0.5) : 0}px`
}))

// 文章和编辑器使用各自的滚动区，其他页面滚动整张内容卡片。
let innerScroller: HTMLElement | null = null
function scrollTarget() {
  return innerScroller ?? sheet.value
}

provide(sheetScrollKey, (viewport, content) => {
  isDragging.value = false
  innerScroller = viewport
  viewport.addEventListener('scroll', syncScrollbar, { passive: true })
  // 首屏正文可能先于布局挂载；同时观察卡片和内容，折行或图片加载后也能更新进度。
  resizeObserver ??= new ResizeObserver(syncScrollbar)
  resizeObserver.observe(viewport)
  resizeObserver.observe(content)
  syncScrollbar()
  return () => {
    viewport.removeEventListener('scroll', syncScrollbar)
    resizeObserver?.unobserve(viewport)
    resizeObserver?.unobserve(content)
    // 切换文件或缓存页时，旧实例的清理不能解除新编辑器的绑定。
    if (innerScroller !== viewport) return
    innerScroller = null
    isDragging.value = false
    syncScrollbar()
  }
})

function syncScrollbar() {
  const el = scrollTarget()
  const track = scrollTrack.value
  if (!el || !track) return

  const trackH = track.clientHeight
  const clientH = el.clientHeight
  const scrollH = el.scrollHeight
  const maxScroll = Math.max(0, scrollH - clientH)

  scrollTop.value = el.scrollTop
  canScroll.value = maxScroll > 2

  if (!canScroll.value || trackH <= 0) {
    scrollProgress.value = 0
    thumbHeight.value = Math.max(32, trackH)
    thumbOffset.value = 0
    return
  }

  const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll))
  scrollProgress.value = ratio

  const nextThumbH = Math.max(40, Math.round((clientH / scrollH) * trackH))
  const maxThumbY = Math.max(1, trackH - nextThumbH)
  thumbHeight.value = nextThumbH
  thumbOffset.value = ratio * maxThumbY
}

function scrollToTop() {
  scrollTarget()?.scrollTo({ top: 0, behavior: 'smooth' })
  if (typeof window !== 'undefined' && window.scrollY > 0) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function onTrackPointerDown(event: PointerEvent) {
  if ((event.target as HTMLElement | null)?.closest('.blog-scroll-thumb')) return
  const el = scrollTarget()
  const track = scrollTrack.value
  if (!el || !track || !canScroll.value) return

  const rect = track.getBoundingClientRect()
  const maxThumbY = Math.max(1, rect.height - thumbHeight.value)
  const clickY = event.clientY - rect.top - thumbHeight.value / 2
  const ratio = Math.max(0, Math.min(1, clickY / maxThumbY))
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
  el.scrollTo({ top: ratio * maxScroll, behavior: 'smooth' })
}

function onThumbPointerDown(event: PointerEvent) {
  const el = scrollTarget()
  const track = scrollTrack.value
  if (!el || !track || !canScroll.value) return

  event.preventDefault()
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)

  isDragging.value = true
  dragStartY = event.clientY
  dragStartScrollTop = el.scrollTop
  dragMaxThumbY = Math.max(1, track.clientHeight - thumbHeight.value)
  dragMaxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
}

function onThumbPointerMove(event: PointerEvent) {
  const el = scrollTarget()
  if (!isDragging.value || !el) return
  const deltaY = event.clientY - dragStartY
  const nextTop = dragStartScrollTop + (deltaY / dragMaxThumbY) * dragMaxScroll
  el.scrollTop = Math.max(0, Math.min(dragMaxScroll, nextTop))
}

function onThumbPointerUp(event: PointerEvent) {
  if (!isDragging.value) return
  isDragging.value = false
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) {
    target.releasePointerCapture(event.pointerId)
  }
}

function onRailWheel(event: WheelEvent) {
  const el = scrollTarget()
  if (!el || !canScroll.value || event.ctrlKey) return

  let deltaY = event.deltaY
  if (event.deltaMode === 1) {
    deltaY *= 32
  }
  else if (event.deltaMode === 2) {
    deltaY *= el.clientHeight
  }

  if (!deltaY) return
  event.preventDefault()
  el.scrollBy({ top: deltaY, behavior: 'instant' as ScrollBehavior })
}

function openMenu() {
  if (!drawer.value || drawer.value.open) return
  menuTrigger.value?.focus({ preventScroll: true })
  drawer.value.showModal()
  menuOpen.value = true
}

function closeMenu() {
  drawer.value?.close()
  menuOpen.value = false
}

function handleResize(event: MediaQueryListEvent) {
  if (!event.matches) closeMenu()
}

// 内容区专属居中转圈加载态（仅作用于 .blog-sheet 内部，不遮挡侧栏、顶栏与滚动条）
const contentLoading = ref(true)
let loadingStartedAt = 0
let loadingHideTimer: ReturnType<typeof setTimeout> | undefined
let removeBeforeEach: (() => void) | undefined
let removeAfterEach: (() => void) | undefined
let removeOnError: (() => void) | undefined

function startContentLoading() {
  if (loadingHideTimer) {
    clearTimeout(loadingHideTimer)
    loadingHideTimer = undefined
  }
  loadingStartedAt = performance.now()
  contentLoading.value = true
}

function finishContentLoading() {
  if (!contentLoading.value) return
  const elapsed = loadingStartedAt ? performance.now() - loadingStartedAt : 0
  const remaining = Math.max(0, 240 - elapsed)

  loadingHideTimer = setTimeout(() => {
    contentLoading.value = false
    loadingHideTimer = undefined
  }, remaining)
}

watch([() => sheetPagePath(route), () => route.params.slug], async ([, slug], [, previousSlug]) => {
  closeMenu()
  // 同一篇文章切换读写模式时保留位置。其余页面立即回顶，停止上一页的平滑滚动。
  if (!slug || slug !== previousSlug || route.hash) sheet.value?.scrollTo({ top: 0, behavior: 'instant' })
  await nextTick()
  syncScrollbar()
  window.setTimeout(syncScrollbar, 240)
})

onMounted(() => {
  mobileScreen = window.matchMedia('(width < 52rem)')
  mobileScreen.addEventListener('change', handleResize)

  // 首次加载时仅在内容区完成柔和转圈淡出，外框侧栏与顶栏立即可见
  loadingStartedAt = performance.now()
  requestAnimationFrame(() => {
    finishContentLoading()
  })

  // 同一文库内切换卡片与归档只更新列表与统计，避免加载遮罩闪过搜索框。
  removeBeforeEach = router.beforeEach((to, from) => {
    if (sheetPagePath(to) === sheetPagePath(from)) return
    startContentLoading()
  })
  removeAfterEach = router.afterEach(() => {
    finishContentLoading()
  })
  removeOnError = router.onError(() => {
    finishContentLoading()
  })

  resizeObserver ??= new ResizeObserver(syncScrollbar)
  if (sheet.value) resizeObserver.observe(sheet.value)
  if (contentEl.value) resizeObserver.observe(contentEl.value)
  if (scrollTrack.value) resizeObserver.observe(scrollTrack.value)
  syncScrollbar()
})

onBeforeUnmount(() => {
  mobileScreen?.removeEventListener('change', handleResize)
  resizeObserver?.disconnect()
  removeBeforeEach?.()
  removeAfterEach?.()
  removeOnError?.()
  if (loadingHideTimer) clearTimeout(loadingHideTimer)
})
</script>

<style>
/* 三独立圆角卡片布局：左侧菜单卡片 + 右上 Header 卡片 + 右下 Content 卡片，统一 22px 圆角与 4px 间距 */

.blog-shell {
  display: grid;
  grid-template-columns: 196px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 4px;
  height: 100dvh;
  padding: 4px;
  overflow: hidden;
  color: var(--ui-ink);
  background: var(--ui-chrome);
  transition: grid-template-columns 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 240ms ease;
}

/* 收起为左侧极简图标竖栏，与右侧活动条视觉对称，仅隐藏次要文字信息 */

.blog-shell.is-collapsed {
  grid-template-columns: 48px minmax(0, 1fr);
}

/* 卡片 1：左侧独立菜单区块 */

.blog-rail {
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-sheet);
  transition: border-color 240ms ease, background-color 240ms ease;
}

/* 精致轻薄单行侧栏品牌头（Logo 与菜单图标严格统一为 30×30px 垂直轴线对齐） */

.blog-icon-btn {
  display: inline-grid;
  width: 28px;
  height: 28px;
  border: 1px solid var(--ui-border);
  background: var(--ui-surface-subtle);
  color: var(--ui-ink-secondary);
  flex: none;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.blog-icon-btn:hover {
  border-color: var(--ui-border-strong);
  background: var(--ui-nav-active-bg);
  color: var(--ui-ink);
}

/* 蓝图虚线贯通菜单：沉底置于亮暗色切换上方，释放顶部品牌区呼吸感 */

/* 左侧 30×30 虚线外框图标卡（与上方 30×30 Logo 精准垂直对齐） */

/* 右侧双行信息区：紧贴图标卡右侧，由虚线中轴从图标框无缝延展穿过主标题与副信息之间 */

/* 从虚线图标卡右缘延续而出的水平虚线分割线 */

/* 激活态：虚线图标卡点亮品牌主色紫，延伸虚线同步染上紫韵 */

/* 收起态：右侧双行与延展虚线平滑收起，左侧 30×30 虚线图标卡与顶部 30×30 Logo 严格同轴居中 */

/* 收起模式下的精简圆形亮/暗色切换按钮 */

/* 底部紧凑双段式全圆角亮色/暗色滑动开关 */

/* 右侧 2×2 独立圆角卡片网格：Header + 回到顶部 / Content + 外置 1:1 滚动条 */

.blog-workspace {
  --source-width: clamp(24rem, 36%, 36rem);
  display: grid;
  grid-template-columns: minmax(0, 1fr) 44px;
  grid-template-rows: 44px minmax(0, 1fr);
  min-height: 0;
  height: 100%;
}

/* 卡片 2：独立 Header 卡片 */

.blog-topbar {
  grid-column: 1;
  grid-row: 1;
  height: 44px;
  padding: 0 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-sheet);
  transition: background-color 240ms ease, border-color 240ms ease;
}

/* Header 右侧独立圆形「回到顶部」按钮卡片（中性灰克制进度环，无发光与花哨悬停） */

.blog-top-btn {
  grid-column: 2;
  grid-row: 1;
  display: inline-grid;
  border: 1px solid var(--ui-border);
  background: var(--ui-canvas);
  color: var(--ui-ink-muted);
  box-shadow: var(--ui-shadow-sheet);
  transition: background-color 200ms ease, border-color 200ms ease, color 200ms ease;
}

.blog-top-ring {
  transform: rotate(-90deg);
}

.blog-top-ring-track {
  fill: none;
  stroke: var(--ui-scrollbar-track-edge);
  stroke-width: 1.5;
  opacity: 0.7;
  transition: stroke 200ms ease;
}

.blog-top-ring-bar {
  fill: none;
  stroke: var(--ui-scrollbar-ring);
  stroke-width: 1.75;
  stroke-linecap: round;
  transition: stroke-dashoffset 120ms linear, stroke 200ms ease;
}

.blog-top-btn.is-scrolled {
  color: var(--ui-ink-secondary);
}

.blog-breadcrumb-track {
  border: 1px solid color-mix(in srgb, var(--ui-border) 85%, transparent);
  background-color: var(--ui-surface-subtle);
  transition: background-color 200ms ease, border-color 200ms ease;
}

.blog-breadcrumb-link {
  transition: background-color 150ms ease, color 150ms ease;
}

.blog-breadcrumb-link:hover {
  background-color: color-mix(in srgb, var(--ui-canvas) 75%, transparent);
  color: var(--ui-ink);
}

.blog-breadcrumb-home-icon {
  color: var(--ui-ink-muted);
  transition: color 150ms ease;
}

.blog-breadcrumb-link:hover .blog-breadcrumb-home-icon {
  color: var(--ui-accent-ink);
}

.blog-breadcrumb-sep {
  color: color-mix(in srgb, var(--ui-ink-muted) 52%, transparent);
}

.blog-breadcrumb-current {
  border: 1px solid color-mix(in srgb, var(--ui-accent) 18%, var(--ui-border));
  background-color: var(--ui-canvas);
  color: var(--ui-ink);
  font-weight: 550;
  box-shadow: var(--ui-shadow-control);
  transition: background-color 200ms ease, border-color 200ms ease, color 200ms ease;
}

.blog-breadcrumb-current-icon {
  color: var(--ui-accent-ink);
}

.blog-breadcrumb-dot {
  background-color: var(--ui-accent);
}

.blog-topbar-right {
  flex: none;
}

/* 浏览器实时性能独立胶囊（FPS 与 内存 拆分展示） */

.blog-telemetry-pill {
  display: inline-flex;
  padding: 0 11px;
  border: 1px solid transparent;
  background: var(--ui-surface-subtle);
  color: var(--ui-ink-secondary);
  font-family: var(--font-mono);
}

.blog-telemetry-pill svg {
  color: var(--ui-ink-muted);
  flex: none;
}

.blog-telemetry-fps .blog-fps-icon {
  color: #16a34a;
}

.blog-telemetry-fps .blog-fps-icon.is-warn {
  color: #d97706;
}

.blog-telemetry-fps .blog-fps-icon.is-low {
  color: #dc2626;
}

.blog-fps-num {
  font-weight: 650;
  color: var(--ui-ink);
}

.blog-fps-unit {
  color: var(--ui-ink-muted);
  margin-left: -1px;
}

/* 卡片 3：独立 Content 卡片（隐藏内部原生滚动条，交给外置 1:1 轨道） */

.blog-sheet {
  grid-column: 1;
  grid-row: 2;
  overflow-y: auto;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-sheet);
  scrollbar-width: none;
  transition: background-color 240ms ease, border-color 240ms ease;
}

/* 编辑工具条挂在内容卡片的独立浮层中，正文滚动时保持可用。 */

.blog-sheet-overlay-host {
  grid-column: 1;
  grid-row: 2;
  position: relative;
  z-index: 30;
  border-radius: var(--ui-radius-panel);
}

.blog-sheet::-webkit-scrollbar {
  display: none;
}

.blog-sheet.is-dragging {
  scroll-behavior: auto !important;
  user-select: none;
}

/* 内容卡片局部居中转圈圈（零布局占位，仅覆盖 .blog-sheet 可视区） */

.blog-sheet-spinner-anchor {
  top: 0;
  left: 0;
  right: 0;
  height: 0;
}

.blog-sheet-spinner-overlay {
  height: calc(100dvh - 58px);
  background: color-mix(in srgb, var(--ui-canvas) 74%, transparent);
  backdrop-filter: blur(2px);
}

/* 卡片 4：Content 外置 1:1 调节器风格滚动竖轨（背后细线轨道 + 悬浮调节器滑块 + 底部读数） */

.blog-scroll-rail {
  grid-column: 2;
  grid-row: 2;
  display: flex;
  padding: 16px 0 11px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-sheet);
  transition: background-color 240ms ease, border-color 240ms ease;
}

.blog-scroll-track {
  flex: 1 1 auto;
  cursor: pointer;
}

/* 背后精简细线轨道（营造硬件调节器 / Fader 的滑动质感） */

.blog-scroll-guide {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  border-radius: 999px;
  background: var(--ui-scrollbar-line);
  transform: translateX(-50%);
  transition: background-color 220ms ease;
}

.blog-scroll-guide::before,
.blog-scroll-guide::after {
  content: "";
  position: absolute;
  left: 50%;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--ui-scrollbar-line);
  transform: translateX(-50%);
  transition: background-color 220ms ease;
}

.blog-scroll-guide::before {
  top: -2px;
}

.blog-scroll-guide::after {
  bottom: -2px;
}

.blog-scroll-fill {
  top: 0;
  left: 0;
  right: 0;
  background: var(--ui-scrollbar-line-fill);
}

/* 骑跨在细线之上的中性灰调节器滑块（无发光、无多余 hover 跳动） */

.blog-scroll-thumb {
  top: 0;
  left: 50%;
  margin-left: -6px;
  border: 1px solid var(--ui-scrollbar-thumb-border);
  background: var(--ui-scrollbar-thumb-bg);
  cursor: grab;
  touch-action: none;
  transition: border-color 180ms ease, background-color 180ms ease, opacity 180ms ease;
}

.blog-scroll-grip {
  border-top: 1.5px solid var(--ui-scrollbar-thumb-grip);
  border-bottom: 1.5px solid var(--ui-scrollbar-thumb-grip);
}

.blog-scroll-thumb.is-dragging {
  cursor: grabbing;
  background: var(--ui-nav-active-bg);
}

.blog-scroll-percent {
  font-family: var(--font-mono);
  font-weight: 550;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--ui-ink-muted);
  transition: color 180ms ease;
}

.blog-scroll-rail.is-active-scroll .blog-scroll-percent {
  color: var(--ui-accent-ink);
}

.blog-scroll-rail.is-inactive .blog-scroll-track {
  cursor: default;
}

.blog-scroll-rail.is-inactive .blog-scroll-thumb {
  opacity: 0.32;
  cursor: default;
  pointer-events: none;
}

.blog-content {
  min-height: 100%;
  padding: 18px 20px 28px;
  container: blog-content / inline-size;
}

/* 仅正文内容区平滑入场/退场过渡（短退场 + 柔和入场，避免明显空白闪烁） */

.page-content-enter-active {
  transition: opacity 210ms cubic-bezier(0.22, 1, 0.36, 1), transform 210ms cubic-bezier(0.22, 1, 0.36, 1);
}

.page-content-leave-active {
  transition: opacity 95ms ease-out;
}

.page-content-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.page-content-leave-to {
  opacity: 0;
}

.blog-mobile-trigger,
.blog-drawer {
  display: none;
}

.blog-skip {
  inset: 10px auto auto 10px;
  padding: 7px 12px;
  border: 1px solid var(--ui-border);
  color: var(--ui-ink);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-float);
  transform: translateY(calc(-100% - 16px));
}

.blog-skip:focus {
  transform: none;
}

.blog-shell :where(a, button, input, select, textarea):focus-visible {
  outline: 2px solid color-mix(in srgb, var(--ui-accent) 55%, transparent);
  outline-offset: 2px;
}

/* 胶囊式搜索框由外层容器呈现聚焦环，避免内层输入框重复绘制焦点外框。 */

.blog-shell :where(.sites-search-input, .library-search-input):focus-visible {
  outline: none;
}

@media (width < 58rem) {
  .blog-telemetry-mem {
    display: none;
  }
}

@media (width < 44rem) {
  .blog-telemetry-pill {
    display: none;
  }
}

/* 桌面端阻止正文触顶、触底后的惯性传给窗口，也避免在侧栏或顶栏滑动时整页回弹。 */
@media (width >= 52rem) {
  html:has(.blog-shell),
  .blog-sheet {
    overscroll-behavior-y: none;
  }
}

/* 移动端自适应 */

@media (width < 52rem) {
  html {
    scrollbar-gutter: stable;
  }
  .blog-shell,
  .blog-shell.is-collapsed {
    display: block;
    height: auto;
    min-height: 100dvh;
    padding: 4px;
    overflow: visible;
  }
  .blog-rail,
  .blog-desktop-toggle {
    display: none;
  }
  .blog-mobile-trigger {
    display: inline-grid;
  }
  .blog-workspace {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: calc(100dvh - 8px);
  }
  .blog-top-btn,
  .blog-scroll-rail {
    display: none;
  }
  .blog-topbar {
    position: sticky;
    top: 4px;
    z-index: 20;
    height: 44px;
    padding: 0 6px;
  }
  .blog-sheet {
    overflow: clip;
    scrollbar-width: auto;
  }
  .blog-sheet-overlay-host {
    position: fixed;
    inset: 52px 4px 4px 4px;
    z-index: 35;
  }
  .blog-content {
    padding: 14px 12px 24px;
  }
  .blog-drawer[open] {
    display: block;
    position: fixed;
    inset: 4px auto 4px 4px;
    width: min(268px, 84vw);
    height: calc(100dvh - 8px);
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-panel);
    color: var(--ui-ink);
    background: var(--ui-canvas);
    box-shadow: 0 14px 36px rgb(15 23 42 / 0.14);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .blog-drawer::backdrop {
    background: rgb(15 23 42 / 0.25);
    backdrop-filter: blur(2px);
  }
  body:has(.blog-drawer[open]) {
    overflow: hidden;
  }
}
</style>
