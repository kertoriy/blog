<template>
  <div
    class="library-fog-overlay absolute inset-px flex flex-col justify-between select-none pointer-events-auto"
    role="dialog"
    aria-modal="true"
    :aria-label="t('library.filters')"
    @click="handleBackdropClick"
  >
    <span class="library-fog-aura pointer-events-none absolute inset-0 z-0" aria-hidden="true" />

    <!-- 顶部轻悬浮控制条：直接浮于雾化画布上，无厚重边框盒 -->
    <div class="library-fog-head relative z-20 flex flex-none flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-1 @max-[820px]/library-overlay:px-4 @max-[820px]/library-overlay:pt-4">
      <div class="library-honeycomb-title-wrap flex flex-wrap items-center gap-2.5">
        <span class="library-honeycomb-pill inline-flex items-center gap-2 px-3.5 text-xs text-ink border border-border/90 font-semibold h-8 rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {{ t('library.filters') }}
        </span>
        <span class="library-fog-match inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11.5px] tabular-nums text-ink-secondary">
          <i18n-t keypath="library.matched" scope="global">
            <template #matched><strong class="font-mono text-[12px] font-semibold text-accent-ink">{{ matchedCount }}</strong></template>
            <template #total>{{ totalCount }}</template>
          </i18n-t>
        </span>
      </div>

      <div class="library-honeycomb-controls flex flex-wrap items-center gap-2">
        <div class="library-sort-switch inline-flex h-8 items-center gap-0.5 rounded-full border border-border/90 p-0.5" role="group" :aria-label="t('library.sort')">
          <button
            type="button"
            class="library-sort-btn h-full cursor-pointer rounded-full border-0 px-3 text-[11.5px] font-medium transition-colors duration-150"
            :class="activeSort === 'latest' ? 'bg-accent-soft text-accent-ink' : 'bg-transparent text-ink-muted hover:text-ink'"
            @click="emit('update:sort', 'latest')"
          >
            {{ t('library.byDate') }}
          </button>
          <button
            type="button"
            class="library-sort-btn h-full cursor-pointer rounded-full border-0 px-3 text-[11.5px] font-medium transition-colors duration-150"
            :class="activeSort === 'title' ? 'bg-accent-soft text-accent-ink' : 'bg-transparent text-ink-muted hover:text-ink'"
            @click="emit('update:sort', 'title')"
          >
            {{ t('library.byTitle') }}
          </button>
        </div>

        <button
          type="button"
          class="library-head-action inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border/90 px-3 text-[12px] font-medium text-ink-secondary transition-[border-color,color,background-color] duration-150 hover:border-border-strong hover:text-ink"
          :aria-label="t('library.closeFilter')"
          @click="emit('close')"
        >
          <X :size="12.5" aria-hidden="true" />
          <span>{{ t('common.close') }}</span>
        </button>
      </div>
    </div>

    <!-- 居中全幅渐隐六边形标签蜂巢舞台 -->
    <div class="library-honeycomb-stage relative z-10 flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
      <div class="library-honeycomb-hive relative z-10 flex flex-col items-center" role="group" :aria-label="t('library.selector')">
        <div
          v-for="(row, rowIdx) in honeycombRows"
          :key="rowIdx"
          class="library-honeycomb-row flex items-center justify-center"
        >
          <template v-for="cell in row" :key="cell.id">
            <!-- 外围渐隐环境六边形 -->
            <div
              v-if="cell.kind === 'ambient'"
              class="lib-hex-cell is-ambient relative place-items-center p-0 select-none"
              aria-hidden="true"
            >
              <svg class="lib-hex-svg absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 120 138">
                <path :d="HEX_PATH" class="lib-hex-shape" vector-effect="non-scaling-stroke" />
              </svg>
            </div>

            <!-- 中央蜂巢标识格（静态中性样式，避免与已选紫态混淆） -->
            <div
              v-else-if="cell.kind === 'hub'"
              class="lib-hex-cell is-hub relative place-items-center p-0 select-none"
              aria-live="polite"
            >
              <svg class="lib-hex-svg absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 120 138" aria-hidden="true">
                <path :d="HEX_PATH" class="lib-hex-shape" vector-effect="non-scaling-stroke" />
              </svg>

              <span class="lib-hex-body relative z-2 flex flex-col items-center justify-center gap-0.75 text-center">
                <span class="lib-hex-icon inline-grid place-items-center rounded-full" aria-hidden="true">
                  <component :is="cell.icon" :size="12.5" :stroke-width="1.8" />
                </span>
                <span class="lib-hex-name font-semibold max-w-full whitespace-nowrap overflow-hidden">{{ cell.label }}</span>
                <span class="lib-hex-meta inline-flex items-center justify-center rounded-full text-[9.5px] font-medium tabular-nums">{{ cell.meta }}</span>
              </span>
            </div>

            <!-- 可交互六边形筛选节点（标签 / 分类） -->
            <button
              v-else
              type="button"
              class="lib-hex-cell is-selectable relative place-items-center p-0 select-none"
              :class="{ 'is-selected': isCellSelected(cell) }"
              :aria-pressed="isCellSelected(cell)"
              @click="handleCellClick(cell)"
            >
              <svg class="lib-hex-svg absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 120 138" aria-hidden="true">
                <path :d="HEX_PATH" class="lib-hex-shape" vector-effect="non-scaling-stroke" />
              </svg>

              <span class="lib-hex-body relative z-2 flex flex-col items-center justify-center gap-0.75 text-center">
                <span class="lib-hex-icon inline-grid place-items-center rounded-full" aria-hidden="true">
                  <Check v-if="isCellSelected(cell)" :size="12.5" :stroke-width="2.4" />
                  <component :is="cell.icon" v-else :size="12.5" :stroke-width="1.8" />
                </span>
                <span class="lib-hex-name font-semibold max-w-full whitespace-nowrap overflow-hidden">{{ cell.label }}</span>
                <span class="lib-hex-meta inline-flex items-center justify-center rounded-full text-[9.5px] font-medium tabular-nums">{{ cell.meta }}</span>
              </span>
            </button>
          </template>
        </div>
      </div>
    </div>

    <!-- 底部操作区：清空筛选按钮 + 快捷退出提示 -->
    <div class="library-fog-footer relative z-20 flex flex-none flex-col items-center justify-center gap-2.5 px-6 pt-1 pb-5">
      <button
        type="button"
        class="library-clear-btn inline-flex h-8.5 items-center gap-1.5 px-4 text-[12.5px] rounded-full"
        :class="{ 'is-active': hasActiveFilter }"
        :disabled="!hasActiveFilter"
        @click="emit('reset')"
      >
        <RotateCcw :size="12.5" aria-hidden="true" />
        <span>{{ t('library.clearFilter') }}</span>
      </button>

      <span class="library-fog-hint inline-flex items-center gap-1.5 text-[11.5px] text-ink-muted" aria-hidden="true">
        <i18n-t keypath="library.dismiss" scope="global">
          <template #key><kbd class="library-fog-kbd inline-flex h-4.5 items-center rounded border border-dashed border-border-strong/85 px-1.5 font-mono text-[10px] font-medium leading-none text-ink-secondary">Esc</kbd></template>
        </i18n-t>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  BookOpen,
  Check,
  Code2,
  Compass,
  FileCode2,
  FolderKanban,
  Hash,
  Hexagon,
  Layers,
  RotateCcw,
  Sparkles,
  Tag,
  Workflow,
  X
} from 'lucide-vue-next'
import { articles, siteArticleStats } from '~/utils/articles'

const { t, locale } = useI18n()

const props = defineProps<{
  activeCategory: string
  selectedTags: string[]
  activeSort: 'latest' | 'title'
  hasActiveFilter: boolean
  matchedCount: number
  totalCount: number
}>()

const emit = defineEmits<{
  (e: 'toggle-tag', tag: string): void
  (e: 'toggle-category', category: string): void
  (e: 'update:sort', sort: 'latest' | 'title'): void
  (e: 'reset'): void
  (e: 'close'): void
}>()

interface FilterHexCell {
  id: string
  kind: 'ambient' | 'tag' | 'category' | 'hub'
  label: string
  meta: string
  value: string
  icon: Component
}

const HEX_PATH = 'M 51.34 9 Q 60 4 68.66 9 L 107.64 31.5 Q 116.3 36.5 116.3 46.5 L 116.3 91.5 Q 116.3 101.5 107.64 106.5 L 68.66 129 Q 60 134 51.34 129 L 12.36 106.5 Q 3.7 101.5 3.7 91.5 L 3.7 46.5 Q 3.7 36.5 12.36 31.5 Z'

const iconMap: Record<string, Component> = {
  Markdown: FileCode2,
  Nuxt: Code2,
  'Vue Flow': Layers,
  知识库: BookOpen,
  博客系统: Layers,
  工作流: Workflow,
  知识图谱: Compass,
  产品设计: Sparkles,
  工程实践: FolderKanban,
  可视化: Compass
}

// 5 行 13 - 12 - 13 - 12 - 13 交错蜂巢，中央 (2, 6) 为核心主控六边形
const ROW_LENGTHS = [13, 12, 13, 12, 13] as const

// 由中心向外逐圈对称扩展的槽位顺序
const RING_SLOTS: ReadonlyArray<readonly [number, number]> = [
  // Ring 1：紧邻中心主控的 6 个直接邻格
  [1, 5], [1, 6], [2, 5], [2, 7], [3, 5], [3, 6],
  // Ring 2：外扩对称 6 格
  [1, 4], [1, 7], [2, 4], [2, 8], [3, 4], [3, 7],
  // Ring 3：更多标签时继续对称外扩
  [1, 3], [1, 8], [2, 3], [2, 9], [3, 3], [3, 8]
]

const selectedCount = computed(() =>
  props.selectedTags.length + (props.activeCategory !== '全部内容' ? 1 : 0)
)

const honeycombRows = computed<FilterHexCell[][]>(() => {
  const tagCounts = new Map<string, number>()
  for (const article of articles) {
    for (const tag of article.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }

  const tagCells: FilterHexCell[] = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], locale.value))
    .map(([name, count]) => ({
      id: `tag-${name}`,
      kind: 'tag',
      label: name,
      meta: t('count.articles', count),
      value: name,
      icon: iconMap[name] ?? Hash
    }))

  const categoryCells: FilterHexCell[] = siteArticleStats.categories.map(cat => ({
    id: `cat-${cat.name}`,
    kind: 'category',
    label: cat.name,
    meta: t('library.categoryCount', { count: cat.count }),
    value: cat.name,
    icon: iconMap[cat.name] ?? Tag
  }))

  const interactiveCells = [...tagCells, ...categoryCells].slice(0, RING_SLOTS.length)

  const grid: FilterHexCell[][] = ROW_LENGTHS.map((len, rowIdx) =>
    Array.from({ length: len }, (_, colIdx) => ({
      id: `ambient-${rowIdx}-${colIdx}`,
      kind: 'ambient',
      label: '',
      meta: '',
      value: '',
      icon: Hexagon
    }))
  )

  // 中央蜂巢标识锚点（纯状态展示，清空操作移至底部便于触达）
  grid[2]![6] = {
    id: 'hub-center',
    kind: 'hub',
    label: t('library.honeycomb'),
    meta: selectedCount.value > 0 ? t('library.selected', { count: selectedCount.value }) : t('count.tags', siteArticleStats.totalTags),
    value: '__hub__',
    icon: Hexagon
  }

  interactiveCells.forEach((cell, idx) => {
    const slot = RING_SLOTS[idx]
    if (!slot) return
    const [r, c] = slot
    if (grid[r] && grid[r]![c]) {
      grid[r]![c] = cell
    }
  })

  return grid
})

function isCellSelected(cell: FilterHexCell): boolean {
  if (cell.kind === 'tag') return props.selectedTags.includes(cell.value)
  if (cell.kind === 'category') return props.activeCategory === cell.value
  return false
}

function handleCellClick(cell: FilterHexCell) {
  if (cell.kind === 'tag') {
    emit('toggle-tag', cell.value)
  }
  else if (cell.kind === 'category') {
    emit('toggle-category', cell.value)
  }
}

function handleBackdropClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!target) return
  if (target.closest('.lib-hex-cell:not(.is-ambient), button, [role="group"], .library-honeycomb-title-wrap')) return
  emit('close')
}
</script>

<style>
/* 文库页专属样式：吸顶检索条 + 整张内容卡片雾化覆盖式标签蜂巢筛选 */

/* 整张内容卡片雾化遮罩层（完全脱离文档流，覆盖 .blog-sheet 全视口） */

.library-fog-overlay {
  overflow: hidden;
  border-radius: calc(var(--ui-radius-panel) - 1px);
  container: library-overlay / size;
  overscroll-behavior: contain;
  background-color: color-mix(in srgb, var(--ui-canvas) 70%, transparent);
  -webkit-backdrop-filter: blur(20px) saturate(135%);
  backdrop-filter: blur(20px) saturate(135%);
}

.library-fog-aura {
  background: radial-gradient(
        ellipse 60% 54% at 50% 50%,
        color-mix(in srgb, var(--ui-accent) 11%, transparent) 0%,
        color-mix(in srgb, var(--ui-accent) 4%, transparent) 44%,
        transparent 74%
      );
}

/* 顶部悬浮轻控栏（直接悬浮于雾化背景上，无卡片分隔线） */

.library-honeycomb-pill {
  background-color: color-mix(in srgb, var(--ui-canvas) 82%, transparent);
  box-shadow: var(--ui-shadow-control);
}

.library-fog-match {
  background-color: color-mix(in srgb, var(--ui-canvas) 58%, transparent);
}

.library-sort-switch {
  background-color: color-mix(in srgb, var(--ui-canvas) 78%, transparent);
  box-shadow: var(--ui-shadow-control);
}

.library-head-action {
  background-color: color-mix(in srgb, var(--ui-canvas) 82%, transparent);
  box-shadow: var(--ui-shadow-control);
}

/* 全幅居中渐隐六边形蜂巢舞台（自适应内容区宽高，完整舒展于雾化画布中央） */

.library-honeycomb-stage {
  --hex-w: clamp(94px, min(11cqi, 14.2cqh), 108px);
  --hex-h: calc(var(--hex-w) * 1.135);
  --hex-gap: 4px;
  -webkit-mask-image: radial-gradient(
      ellipse 70% 78% at 50% 50%,
      #000 50%,
      rgb(0 0 0 / 0.72) 72%,
      rgb(0 0 0 / 0.28) 88%,
      rgb(0 0 0 / 0.06) 96%,
      transparent 100%
    );
  mask-image: radial-gradient(
      ellipse 70% 78% at 50% 50%,
      #000 50%,
      rgb(0 0 0 / 0.72) 72%,
      rgb(0 0 0 / 0.28) 88%,
      rgb(0 0 0 / 0.06) 96%,
      transparent 100%
    );
}

.library-honeycomb-row {
  gap: var(--hex-gap);
}

.library-honeycomb-row + .library-honeycomb-row {
  margin-top: calc(var(--hex-h) * -0.25 + var(--hex-gap) * 0.85);
}

/* 单个圆角六边形筛选节点 */

.lib-hex-cell {
  display: inline-grid;
  width: var(--hex-w);
  height: var(--hex-h);
  flex: none;
  border: 0;
  background: transparent;
  cursor: pointer;
  z-index: 2;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), z-index 0ms;
}

.lib-hex-cell.is-ambient {
  cursor: default;
  pointer-events: none;
  z-index: 1;
  opacity: 0.72;
}

.lib-hex-cell.is-ambient .lib-hex-shape {
  fill: color-mix(in srgb, var(--ui-canvas) 34%, transparent);
  stroke: color-mix(in srgb, var(--ui-border) 82%, transparent);
  stroke-width: 1;
}

/* 中央蜂巢标识格：静态虚线中性框，不参与点击且不染紫色，避免与选中态混淆 */

.lib-hex-cell.is-hub {
  cursor: default;
  z-index: 2;
}

.lib-hex-cell.is-hub .lib-hex-shape {
  fill: color-mix(in srgb, var(--ui-canvas) 72%, transparent);
  stroke: color-mix(in srgb, var(--ui-border-strong) 88%, transparent);
  stroke-dasharray: 3.5 3.5;
  stroke-width: 1;
}

.lib-hex-cell.is-hub .lib-hex-icon {
  background: var(--ui-bar-bg);
  color: var(--ui-ink-secondary);
}

.lib-hex-cell.is-hub .lib-hex-name {
  color: var(--ui-ink-secondary);
}

/* 单层 1px 极细发丝描边六边形（默认未选中态：中性柔雾） */

.lib-hex-shape {
  fill: color-mix(in srgb, var(--ui-canvas) 86%, transparent);
  stroke: color-mix(in srgb, var(--ui-border-strong) 78%, transparent);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
  transition: fill 160ms ease, stroke 160ms ease, filter 160ms ease;
}

/* 未选中悬停态：严格保持中性色调（不染主题紫），一眼区分「悬停预览」与「已选中」 */

.lib-hex-cell.is-selectable:not(.is-selected):hover,
  .lib-hex-cell.is-selectable:not(.is-selected):focus-visible {
  z-index: 12;
  transform: translateY(-2px) scale(1.03);
  outline: none;
}

.lib-hex-cell.is-selectable:not(.is-selected):hover .lib-hex-shape,
  .lib-hex-cell.is-selectable:not(.is-selected):focus-visible .lib-hex-shape {
  fill: var(--ui-canvas);
  stroke: color-mix(in srgb, var(--ui-ink-muted) 58%, var(--ui-border-strong));
  filter: drop-shadow(0 6px 14px color-mix(in srgb, var(--ui-ink) 8%, transparent));
}

.lib-hex-cell.is-selectable:not(.is-selected):hover .lib-hex-icon,
  .lib-hex-cell.is-selectable:not(.is-selected):focus-visible .lib-hex-icon {
  background: var(--ui-surface-hover);
  color: var(--ui-ink);
}

.lib-hex-cell.is-selectable:not(.is-selected):hover .lib-hex-name,
  .lib-hex-cell.is-selectable:not(.is-selected):focus-visible .lib-hex-name {
  color: var(--ui-ink);
}

/* 选中态（及选中态悬停）：醒目紫调底色 + 1px 主题紫描边 + 实心紫勾选标，悬停时不被未选样式覆盖 */

.lib-hex-cell.is-selected {
  z-index: 8;
  transform: translateY(-1px) scale(1.015);
}

.lib-hex-cell.is-selected:hover,
  .lib-hex-cell.is-selected:focus-visible {
  z-index: 12;
  transform: translateY(-2px) scale(1.035);
  outline: none;
}

.lib-hex-cell.is-selected .lib-hex-shape {
  fill: color-mix(in srgb, var(--ui-accent) 16%, var(--ui-canvas));
  stroke: var(--ui-accent);
  stroke-width: 1;
  filter: drop-shadow(0 5px 12px color-mix(in srgb, var(--ui-accent) 18%, transparent));
}

.lib-hex-cell.is-selected:hover .lib-hex-shape,
  .lib-hex-cell.is-selected:focus-visible .lib-hex-shape {
  fill: color-mix(in srgb, var(--ui-accent) 22%, var(--ui-canvas));
  stroke: var(--ui-accent);
  filter: drop-shadow(0 7px 16px color-mix(in srgb, var(--ui-accent) 24%, transparent));
}

.lib-hex-body {
  width: 88%;
  padding: 0 2px;
}

.lib-hex-icon {
  width: 24px;
  height: 24px;
  background: var(--ui-bar-bg);
  color: var(--ui-ink-muted);
  transition: background-color 160ms ease, color 160ms ease;
}

.lib-hex-cell.is-selected .lib-hex-icon {
  background: var(--ui-accent);
  color: #fff;
}

.lib-hex-cell.is-selected:hover .lib-hex-icon,
  .lib-hex-cell.is-selected:focus-visible .lib-hex-icon {
  background: var(--ui-accent-hover);
  color: #fff;
}

.lib-hex-name {
  font-size: 12px;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--ui-ink);
  text-overflow: ellipsis;
  transition: color 160ms ease;
}

.lib-hex-cell.is-selected .lib-hex-name {
  color: var(--ui-accent-ink);
}

.lib-hex-meta {
  padding: 1px 6px;
  background: var(--ui-bar-bg);
  line-height: 1.45;
  color: var(--ui-ink-muted);
  transition: background-color 160ms ease, color 160ms ease;
}

.lib-hex-cell.is-selected .lib-hex-meta {
  background: color-mix(in srgb, var(--ui-accent) 16%, var(--ui-canvas));
  color: var(--ui-accent-ink);
}

/* 底部操作区：居中清空筛选按钮 + 轻量快捷键提示 */

.library-clear-btn {
  border-style: solid;
  border-width: 1px;
  border-color: color-mix(in oklab, var(--ui-border) 90%, transparent);
  font-weight: 500;
  color: var(--ui-ink-muted);
  transition-property: border-color,background-color,color,opacity,transform;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
  background-color: color-mix(in srgb, var(--ui-canvas) 72%, transparent);
  opacity: 0.48;
  cursor: not-allowed;
}

.library-clear-btn.is-active {
  cursor: pointer;
  opacity: 100%;
  border-color: color-mix(in srgb, var(--ui-accent) 42%, transparent);
  background-color: color-mix(in srgb, var(--ui-accent) 12%, var(--ui-canvas));
  color: var(--ui-accent-ink);
  box-shadow: var(--ui-shadow-control);
}

.library-clear-btn.is-active:hover {
  border-color: var(--ui-accent);
  background-color: color-mix(in srgb, var(--ui-accent) 18%, var(--ui-canvas));
}

.library-fog-kbd {
  background-color: color-mix(in srgb, var(--ui-canvas) 75%, transparent);
}

/* 整页雾化柔光入场 / 退场过渡 */

.library-fog-enter-active {
  transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.library-fog-leave-active {
  transition: opacity 165ms ease-out;
}

.library-fog-enter-active .library-honeycomb-hive,
  .library-fog-leave-active .library-honeycomb-hive {
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
}

.library-fog-enter-active .library-fog-head,
  .library-fog-leave-active .library-fog-head,
  .library-fog-enter-active .library-fog-footer,
  .library-fog-leave-active .library-fog-footer {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease;
}

.library-fog-enter-from,
  .library-fog-leave-to {
  opacity: 0;
}

.library-fog-enter-from .library-honeycomb-hive,
  .library-fog-leave-to .library-honeycomb-hive {
  transform: scale(0.96);
  opacity: 0;
}

.library-fog-enter-from .library-fog-head,
  .library-fog-leave-to .library-fog-head {
  transform: translateY(-6px);
  opacity: 0;
}

.library-fog-enter-from .library-fog-footer,
  .library-fog-leave-to .library-fog-footer {
  transform: translateY(6px);
  opacity: 0;
}

@container library-overlay (width < 820px) {
  .library-honeycomb-stage {
    --hex-w: clamp(88px, min(13.5cqi, 14cqh), 98px);
    --hex-gap: 4px;
  }
  .lib-hex-name {
    font-size: 11px;
  }
  .lib-hex-icon {
    width: 21px;
    height: 21px;
  }
}

@container library-overlay (width < 600px) {
  .library-fog-overlay {
    overflow-y: auto;
  }
  .library-honeycomb-stage {
    height: auto;
    padding: 18px 12px;
    --hex-w: 88px;
    --hex-h: 100px;
    -webkit-mask-image: none;
    mask-image: none;
  }
  .lib-hex-cell.is-ambient {
    display: none;
  }
  .library-honeycomb-row {
    flex-wrap: wrap;
  }
  .library-honeycomb-row + .library-honeycomb-row {
    margin-top: 8px;
  }
}
</style>
