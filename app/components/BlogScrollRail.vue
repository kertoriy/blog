<template>
  <div class="contents">
    <button
      type="button"
      class="blog-top-btn relative inline-grid h-11 w-11 place-items-center overflow-hidden p-0"
      :class="{ 'is-scrolled': isScrolled }"
      :title="topButtonTitle"
      :aria-label="t('shell.top')"
      @click="scrollToTop"
    >
      <svg class="blog-top-ring pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 44 44" aria-hidden="true">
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

    <div
      class="blog-panel blog-scroll-rail relative flex h-full min-h-0 w-11 flex-col items-center gap-3"
      :class="railStateClass"
      aria-hidden="true"
      @wheel="onRailWheel"
    >
      <div ref="scrollTrack" class="blog-scroll-track relative min-h-0 w-full flex-1" @pointerdown="onTrackPointerDown">
        <div class="blog-scroll-guide pointer-events-none">
          <div class="blog-scroll-fill pointer-events-none absolute rounded-full" :style="fillStyle" />
        </div>
        <div
          class="blog-scroll-thumb absolute z-2 grid w-3 place-items-center rounded-full"
          :class="{ 'is-dragging': isDragging }"
          :style="thumbStyle"
          @pointerdown="onThumbPointerDown"
          @pointermove="onThumbPointerMove"
          @pointerup="onThumbPointerUp"
          @pointercancel="onThumbPointerUp"
        >
          <span class="blog-scroll-grip pointer-events-none" aria-hidden="true" />
        </div>
      </div>
      <span class="blog-scroll-percent select-none tabular-nums">{{ percentLabel }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowUp } from 'lucide-vue-next'
import { blogScrollKey } from '~/composables/useBlogScroll'

const RING_RADIUS = 18.5
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const { t } = useI18n()
const scroll = inject(blogScrollKey)
if (!scroll) throw new Error('BlogScrollRail requires the layout scroll context')

const {
  canScroll,
  isDragging,
  isScrolled,
  scrollPercent,
  thumbStyle,
  fillStyle,
  setScrollTrack,
  scrollToTop,
  onTrackPointerDown,
  onThumbPointerDown,
  onThumbPointerMove,
  onThumbPointerUp,
  onRailWheel
} = scroll

const scrollTrack = useTemplateRef<HTMLDivElement>('scrollTrack')

const ringDashOffset = computed(() => {
  const ratio = canScroll.value ? scroll.scrollProgress.value : 0
  return RING_CIRCUMFERENCE * (1 - ratio)
})

const topButtonTitle = computed(() =>
  isScrolled.value ? t('shell.topProgress', { percent: scrollPercent.value }) : t('shell.top')
)

const percentLabel = computed(() => canScroll.value ? `${scrollPercent.value}%` : '—')

const railStateClass = computed(() => ({
  'is-inactive': !canScroll.value,
  'is-active-scroll': isScrolled.value || isDragging.value
}))

watch(scrollTrack, track => {
  setScrollTrack(track)
}, { flush: 'post', immediate: true })

onBeforeUnmount(() => {
  setScrollTrack(null)
})
</script>

<style scoped>
@reference "../assets/css/main.css";

.blog-top-btn {
  @apply rounded-full border border-border bg-canvas text-ink-muted;
  grid-column: 2;
  grid-row: 1;
  box-shadow: var(--ui-shadow-sheet);
  cursor: pointer;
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
  @apply text-ink-secondary;
}

.blog-scroll-rail {
  grid-column: 2;
  grid-row: 2;
  padding: 16px 0 11px;
}

.blog-scroll-track {
  cursor: pointer;
}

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
  width: 4px;
  height: 7px;
  border-top: 1.5px solid var(--ui-scrollbar-thumb-grip);
  border-bottom: 1.5px solid var(--ui-scrollbar-thumb-grip);
}

.blog-scroll-thumb.is-dragging {
  cursor: grabbing;
  background: var(--ui-nav-active-bg);
}

.blog-scroll-percent {
  font-family: var(--font-mono);
  font-size: 9.5px;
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

@media (width < 52rem) {
  .blog-top-btn,
  .blog-scroll-rail {
    display: none;
  }
}
</style>
