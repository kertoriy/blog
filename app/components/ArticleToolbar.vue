<template>
  <div
    class="article-editor-toolbar pointer-events-auto max-w-full border-border text-ink-secondary"
    :class="wrapped ? 'w-full' : 'mx-auto w-max rounded-full border bg-canvas/90 px-2 py-0.75 shadow-sm backdrop-blur-md'"
    role="toolbar" :aria-label="label"
  >
    <!-- 右栏按工具组换行。单栏页面只有一行空间，保留横向滚动和两侧箭头。 -->
    <div ref="row" class="article-editor-toolbar-row flex items-center gap-1">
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

      <div ref="viewport" class="article-editor-toolbar-viewport min-w-0 flex-1" :class="{ 'overflow-x-auto overflow-y-hidden scroll-smooth motion-reduce:scroll-auto': !wrapped }" @scroll.passive="syncScroll">
        <div
          ref="tools" class="article-editor-tools items-center gap-0.5"
          :class="wrapped ? 'article-tools-wrapped grid grid-cols-7' : 'flex w-max'"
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

defineProps<{ label: string, wrapped?: boolean }>()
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
.article-editor-tools :deep(.article-tool-group) {
  display: flex;
  align-items: center;
  gap: 0.125rem;
}
.article-editor-tools:not(.article-tools-wrapped) :deep(.article-tool-group + .article-tool-group) {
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
}
/* 右栏沿用七列工具网格。每组共用列宽，区块命令和撤销、重做合占最后一行。 */
.article-tools-wrapped :deep(.article-tool-group) {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}
.article-tools-wrapped :deep(.article-block-tools) { grid-column: span 5; }
.article-tools-wrapped :deep(.article-history-tools) { grid-column: span 2; }
.article-tools-wrapped :deep(button) {
  width: 100%;
  max-width: 2.5rem;
  justify-self: center;
  border-radius: 0.5rem;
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
