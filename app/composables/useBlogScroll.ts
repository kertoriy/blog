import type { InjectionKey, Ref } from 'vue'
import { sheetPagePath, sheetScrollKey } from '~/utils/sheetScroll'

const SCROLL_ACTIVE_THRESHOLD = 32
const SCROLL_TOLERANCE = 2
const MIN_THUMB_HEIGHT = 40
const FALLBACK_THUMB_HEIGHT = 32
const WHEEL_LINE_HEIGHT = 32
const SCROLL_SYNC_DELAY = 240
const THUMB_FILL_RATIO = 0.5

export interface BlogScrollApi {
  scrollTop: Ref<number>
  scrollProgress: Ref<number>
  canScroll: Ref<boolean>
  isDragging: Ref<boolean>
  isScrolled: ComputedRef<boolean>
  scrollPercent: ComputedRef<number>
  thumbStyle: ComputedRef<{ height: string, transform: string }>
  fillStyle: ComputedRef<{ height: string }>
  setScrollTrack: (track: HTMLDivElement | null) => void
  syncScrollbar: () => void
  scrollToTop: () => void
  onTrackPointerDown: (event: PointerEvent) => void
  onThumbPointerDown: (event: PointerEvent) => void
  onThumbPointerMove: (event: PointerEvent) => void
  onThumbPointerUp: (event: PointerEvent) => void
  onRailWheel: (event: WheelEvent) => void
}

export const blogScrollKey: InjectionKey<BlogScrollApi> = Symbol('blogScroll')

export function useBlogScroll(
  sheet: Ref<HTMLDivElement | null | undefined>,
  contentEl: Ref<HTMLElement | null | undefined>
) {
  const route = useRoute()

  const scrollTop = ref(0)
  const scrollProgress = ref(0)
  const canScroll = ref(false)
  const thumbHeight = ref(0)
  const thumbOffset = ref(0)
  const isDragging = ref(false)
  const scrollTrack = shallowRef<HTMLDivElement | null>(null)

  let resizeObserver: ResizeObserver | undefined
  let syncTimer: ReturnType<typeof setTimeout> | undefined
  let dragStartY = 0
  let dragStartScrollTop = 0
  let dragMaxThumbY = 1
  let dragMaxScroll = 0

  // 文章和编辑器使用各自的滚动区，其他页面滚动整张内容卡片。
  let innerScroller: HTMLElement | null = null

  const isScrolled = computed(() => scrollTop.value > SCROLL_ACTIVE_THRESHOLD)
  const scrollPercent = computed(() => Math.round(scrollProgress.value * 100))
  const thumbStyle = computed(() => ({
    height: `${thumbHeight.value}px`,
    transform: `translateY(${thumbOffset.value}px)`
  }))
  const fillStyle = computed(() => ({
    height: `${canScroll.value ? Math.round(thumbOffset.value + thumbHeight.value * THUMB_FILL_RATIO) : 0}px`
  }))

  function scrollTarget() {
    return innerScroller ?? sheet.value
  }

  function clearSyncTimer() {
    if (!syncTimer) return
    clearTimeout(syncTimer)
    syncTimer = undefined
  }

  function scheduleSync() {
    clearSyncTimer()
    syncTimer = setTimeout(() => {
      syncTimer = undefined
      syncScrollbar()
    }, SCROLL_SYNC_DELAY)
  }

  function observe(element: HTMLElement | null | undefined) {
    if (!element) return
    resizeObserver ??= new ResizeObserver(syncScrollbar)
    resizeObserver.observe(element)
  }

  function unobserve(element: HTMLElement | null | undefined) {
    if (!element) return
    resizeObserver?.unobserve(element)
  }

  function setScrollTrack(track: HTMLDivElement | null) {
    if (scrollTrack.value === track) return
    unobserve(scrollTrack.value)
    scrollTrack.value = track
    observe(track)
    syncScrollbar()
  }

  function syncScrollbar() {
    const el = scrollTarget()
    const track = scrollTrack.value
    if (!el || !track) return

    const trackH = track.clientHeight
    const clientH = el.clientHeight
    const scrollH = el.scrollHeight
    const maxScroll = Math.max(0, scrollH - clientH)

    scrollTop.value = el.scrollTop
    canScroll.value = maxScroll > SCROLL_TOLERANCE

    if (!canScroll.value || trackH <= 0) {
      scrollProgress.value = 0
      thumbHeight.value = Math.max(FALLBACK_THUMB_HEIGHT, trackH)
      thumbOffset.value = 0
      return
    }

    const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll))
    scrollProgress.value = ratio

    const nextThumbH = Math.max(MIN_THUMB_HEIGHT, Math.round((clientH / scrollH) * trackH))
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
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
      deltaY *= WHEEL_LINE_HEIGHT
    }
    else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
      deltaY *= el.clientHeight
    }

    if (!deltaY) return
    event.preventDefault()
    el.scrollBy({ top: deltaY, behavior: 'instant' as ScrollBehavior })
  }

  provide(sheetScrollKey, (viewport, content) => {
    isDragging.value = false
    innerScroller = viewport
    viewport.addEventListener('scroll', syncScrollbar, { passive: true })
    // 首屏正文可能先于布局挂载；同时观察卡片和内容，折行或图片加载后也能更新进度。
    observe(viewport)
    observe(content)
    syncScrollbar()
    return () => {
      viewport.removeEventListener('scroll', syncScrollbar)
      unobserve(viewport)
      unobserve(content)
      // 切换文件或缓存页时，旧实例的清理不能解除新编辑器的绑定。
      if (innerScroller !== viewport) return
      innerScroller = null
      isDragging.value = false
      syncScrollbar()
    }
  })

  watch([() => sheetPagePath(route), () => route.params.slug], async ([, slug], [, previousSlug]) => {
    // 同一篇文章切换读写模式时保留位置。其余页面立即回顶，停止上一页的平滑滚动。
    if (!slug || slug !== previousSlug || route.hash) sheet.value?.scrollTo({ top: 0, behavior: 'instant' })
    await nextTick()
    syncScrollbar()
    scheduleSync()
  })

  onMounted(() => {
    observe(sheet.value)
    observe(contentEl.value)
    observe(scrollTrack.value)
    syncScrollbar()
  })

  onBeforeUnmount(() => {
    clearSyncTimer()
    resizeObserver?.disconnect()
  })

  const api: BlogScrollApi = {
    scrollTop,
    scrollProgress,
    canScroll,
    isDragging,
    isScrolled,
    scrollPercent,
    thumbStyle,
    fillStyle,
    setScrollTrack,
    syncScrollbar,
    scrollToTop,
    onTrackPointerDown,
    onThumbPointerDown,
    onThumbPointerMove,
    onThumbPointerUp,
    onRailWheel
  }

  provide(blogScrollKey, api)
  return api
}
