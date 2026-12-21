<template>
  <div
    class="article-editor-toolbar pointer-events-auto max-w-full border-border text-ink-secondary"
    :class="inRail ? 'article-toolbar-in-rail w-full' : 'mx-auto w-max rounded-full border bg-canvas/90 px-2 py-0.75 shadow-sm backdrop-blur-md @max-2xl/article-overlay:px-1 @max-[22rem]/article-overlay:px-0'"
    role="toolbar" :aria-label="label"
  >
    <!-- 右栏按工具区的实际宽度排版，单栏页面和矮窗口保留横向滚动。 -->
    <div ref="row" class="article-editor-toolbar-row flex items-center gap-1 @max-[22rem]/article-overlay:gap-0">
      <!-- 鼠标操作箭头时保留正文焦点，键盘仍可聚焦并触发可用箭头。 -->
      <button
        v-if="!wrapped && overflowing"
        type="button"
        class="article-editor-toolbar-arrow grid h-7 w-6 flex-none place-items-center rounded-lg border-0 bg-transparent p-0 text-accent-ink disabled:cursor-default disabled:opacity-40 enabled:hover:bg-surface-hover"
        :title="t('editor.toolsLeft')"
        :aria-label="t('editor.toolsLeft')"
        :disabled="!canScrollLeft"
        @mousedown.prevent
        @click="scrollTools(-1)"
      ><ChevronLeft :size="16" aria-hidden="true" /></button>

      <div
        ref="viewport" class="article-editor-toolbar-viewport min-w-0 flex-1"
        :class="{ 'overflow-x-auto overflow-y-hidden scroll-smooth motion-reduce:scroll-auto': !wrapped }"
        @scroll.passive="syncScroll"
      >
        <div
          ref="tools" class="article-editor-tools items-center"
          :class="[wrapped ? 'article-tools-wrapped grid justify-between' : 'flex w-max', inRail ? 'gap-1.5' : 'gap-0.5']"
          @mousedown.prevent
        ><slot /></div>
      </div>

      <button
        v-if="!wrapped && overflowing"
        type="button"
        class="article-editor-toolbar-arrow grid h-7 w-6 flex-none place-items-center rounded-lg border-0 bg-transparent p-0 text-accent-ink disabled:cursor-default disabled:opacity-40 enabled:hover:bg-surface-hover"
        :title="t('editor.toolsRight')"
        :aria-label="t('editor.toolsRight')"
        :disabled="!canScrollRight"
        @mousedown.prevent
        @click="scrollTools(1)"
      ><ChevronRight :size="16" aria-hidden="true" /></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

defineProps<{ label: string, wrapped?: boolean, inRail?: boolean }>()
const { t } = useI18n()

const row = ref<HTMLDivElement | null>(null)
const viewport = ref<HTMLDivElement | null>(null)
const tools = ref<HTMLDivElement | null>(null)
const overflowing = ref(false)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
let resizeObserver: ResizeObserver | undefined

function syncScroll() {
  if (!row.value || !viewport.value || !tools.value) return
  const { clientWidth, scrollLeft, scrollWidth } = viewport.value
  // 用整行宽度判断是否需要箭头，避免箭头占据的空间让工具栏无法恢复为完整显示。
  overflowing.value = row.value.clientWidth > 0 && tools.value.offsetWidth > row.value.clientWidth
  canScrollLeft.value = scrollLeft > 1
  canScrollRight.value = scrollWidth - clientWidth - scrollLeft > 1
}

function scrollTools(direction: -1 | 1) {
  const region = viewport.value
  if (!region || !(direction < 0 ? canScrollLeft.value : canScrollRight.value)) return
  // 每次保留一小段重叠，避免横移后失去刚才的位置。
  region.scrollBy({ left: direction * Math.max(1, Math.round(region.clientWidth * .8)) })
}

onMounted(() => {
  if (!row.value || !viewport.value || !tools.value) return
  syncScroll()
  if (typeof ResizeObserver === 'undefined') return
  // 窗口和工具区都可能改变宽度，缩放后也要重新判断两侧箭头。
  resizeObserver = new ResizeObserver(syncScroll)
  resizeObserver.observe(row.value)
  resizeObserver.observe(viewport.value)
  resizeObserver.observe(tools.value)
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<style scoped>
.article-editor-toolbar-viewport { scrollbar-width: none; }
.article-editor-tools { --article-tool-size: 2.125rem; }
.article-editor-tools :deep(.article-tool-group) {
  display: flex;
  align-items: center;
  gap: 0.125rem;
}
.article-editor-toolbar:not(.article-toolbar-in-rail) :deep(.article-tool-group + .article-tool-group) {
  margin-inline-start: 0.375rem;
  border-inline-start: 1px solid var(--ui-border);
  padding-inline-start: 0.375rem;
}
.article-editor-tools :deep(button) {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 999px;
  color: inherit;
  background: transparent;
  transition: background-color 150ms, border-color 150ms, color 150ms;
}
.article-editor-tools :deep(.article-heading-trigger) {
  width: 2.75rem;
  height: 2.125rem;
}
/* 单行滚动时，组内和组间保持相同间距。 */
.article-toolbar-in-rail :deep(.article-tool-group) {
  gap: inherit;
}
.article-toolbar-in-rail :deep(.article-tool-item) {
  display: grid;
  flex: none;
  width: var(--article-tool-size);
  height: var(--article-tool-size);
  place-items: center;
  border: 1px solid var(--ui-border);
  border-radius: 0.625rem;
  background: var(--ui-surface-subtle);
  transition: background-color 150ms, border-color 150ms;
}
/* 固定正方形列宽，剩余宽度只分配给列间距，保持卡片四边留白一致、末行按列对齐。 */
.article-tools-wrapped {
  grid-template-columns: repeat(auto-fit, var(--article-tool-size));
}
.article-tools-wrapped :deep(.article-tool-group) {
  display: contents;
}
.article-toolbar-in-rail :deep(.article-tool-item > button) {
  width: 100%;
  height: 100%;
  min-width: 0;
  border: 0;
  border-radius: inherit;
}
.article-editor-tools :deep(button:hover:enabled) {
  border-color: var(--ui-border);
  background: var(--ui-canvas);
  color: var(--ui-accent-ink);
}
.article-editor-tools :deep(button[aria-pressed="true"]) {
  background: var(--ui-nav-active-bg);
  color: var(--ui-accent-ink);
}
.article-toolbar-in-rail :deep(.article-tool-item:has(> button:hover:enabled)) {
  border-color: var(--ui-border-strong);
  background: var(--ui-surface-hover);
}
.article-toolbar-in-rail :deep(.article-tool-item:has(> button[aria-pressed="true"])) {
  border-color: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-border));
  background: var(--ui-accent-soft);
}
.article-toolbar-in-rail :deep(.article-tool-item > button:is(:hover:enabled, [aria-pressed="true"])) {
  background: transparent;
  color: var(--ui-accent-ink);
}
.article-editor-tools :deep(button:focus-visible) {
  outline: 2px solid var(--ui-accent);
  outline-offset: -2px;
}
.article-editor-tools :deep(button:disabled) { cursor: default; opacity: 0.35; }
/* 在封面上沿用阅读按钮的暗色玻璃底，避免浅色主题的图标融入背景。 */
.article-on-cover .article-editor-toolbar-arrow {
  color: inherit;
}
.article-on-cover .article-editor-tools :deep(button:hover:enabled),
.article-on-cover .article-editor-tools :deep(button[aria-pressed="true"]),
.article-on-cover .article-editor-toolbar-arrow:hover:enabled {
  background: rgb(255 255 255 / 18%);
  border-color: rgb(255 255 255 / 20%);
  color: white;
}
.article-on-cover .article-editor-tools :deep(.article-tool-group + .article-tool-group) {
  border-color: rgb(255 255 255 / 20%);
}
</style>
