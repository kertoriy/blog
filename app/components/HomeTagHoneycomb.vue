<template>
  <section id="tag-honeycomb" class="blog-honeycomb-section relative flex w-full flex-col justify-between overflow-hidden px-5 py-4 pb-6" aria-labelledby="blog-honeycomb-title">
    <div class="blog-honeycomb-bar relative z-20 flex w-full flex-wrap items-center justify-between gap-3 py-2 pointer-events-none">
      <h2 id="blog-honeycomb-title" class="blog-pill-label m-0 inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary rounded-full">
        <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
        {{ t('library.honeycomb') }}
      </h2>
      <NuxtLinkLocale to="/library" class="blog-text-link inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] text-ink-secondary hover:text-ink font-medium transition-[background-color,color] duration-200">
        {{ t('home.browse') }}
        <ArrowRight :size="14" aria-hidden="true" />
      </NuxtLinkLocale>
    </div>

    <!-- 全域满铺蜂巢矩阵：四周环境六边形由外向内渐隐浮现，中央 13 枚为真实可交互核心 -->
    <div class="blog-honeycomb-stage z-10 flex items-center justify-center overflow-hidden absolute inset-0 @max-[600px]/blog-content:my-4 @max-[600px]/blog-content:relative @max-[600px]/blog-content:inset-auto">
      <span class="blog-honeycomb-aura pointer-events-none absolute inset-0" aria-hidden="true" />

      <div class="blog-honeycomb-hive relative z-10 flex flex-col items-center" role="list" :aria-label="t('library.hexIndex')">
        <div
          v-for="(row, rowIdx) in honeycombRows"
          :key="rowIdx"
          class="blog-honeycomb-row flex items-center justify-center"
        >
          <template v-for="cell in row" :key="cell.id">
            <!-- 外围渐隐环境六边形 -->
            <div
              v-if="cell.ambient"
              class="blog-hex-cell is-ambient relative place-items-center select-none"
              aria-hidden="true"
            >
              <svg class="blog-hex-svg absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 120 138">
                <path :d="HEX_PATH" class="blog-hex-outer" />
                <path
                  :d="HEX_PATH"
                  class="blog-hex-inner"
                  transform="translate(60 69) scale(0.915) translate(-60 -69)"
                />
              </svg>
            </div>

            <!-- 中央核心可交互六边形标签 -->
            <NuxtLinkLocale
              v-else
              :to="cell.to"
              role="listitem"
              class="blog-hex-cell relative place-items-center select-none"
              :class="{ 'is-hub': cell.isHub }"
            >
              <svg class="blog-hex-svg absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 120 138" aria-hidden="true">
                <path :d="HEX_PATH" class="blog-hex-outer" />
                <path
                  :d="HEX_PATH"
                  class="blog-hex-inner"
                  transform="translate(60 69) scale(0.915) translate(-60 -69)"
                />
              </svg>

              <span class="blog-hex-body relative z-2 flex flex-col items-center justify-center gap-1 text-center">
                <span class="blog-hex-icon inline-grid place-items-center rounded-full" aria-hidden="true">
                  <component :is="cell.icon" :size="13.5" :stroke-width="1.8" />
                </span>
                <span class="blog-hex-name font-semibold max-w-full whitespace-nowrap overflow-hidden">{{ cell.label }}</span>
                <span class="blog-hex-meta inline-flex items-center justify-center rounded-full text-[10px] font-medium tabular-nums">{{ cell.meta }}</span>
              </span>
            </NuxtLinkLocale>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  Archive,
  ArrowRight,
  BookOpen,
  Code2,
  Compass,
  FileCode2,
  FolderKanban,
  Hash,
  Hexagon,
  Layers,
  Sparkles,
  Tag,
  Workflow
} from 'lucide-vue-next'
import { articles, siteArticleStats } from '~/utils/articles'

const { t } = useI18n()

interface HexCell {
  id: string
  ambient?: boolean
  label: string
  meta: string
  to: string | { path: string, query?: Record<string, string> }
  icon: Component
  isHub?: boolean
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

function makeAmbientCells(prefix: string, count: number): HexCell[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `ambient-${prefix}-${idx}`,
    ambient: true,
    label: '',
    meta: '',
    to: '/library',
    icon: Hexagon
  }))
}

// 7 行 12 - 13 - 12 - 13 - 12 - 13 - 12 满屏蜂巢阵列（87 格无缝咬合）
const honeycombRows = computed<HexCell[][]>(() => {
  const tagCounts = new Map<string, number>()
  for (const article of articles) {
    for (const tag of article.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }

  const tagCells: HexCell[] = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      id: `tag-${name}`,
      label: name,
      meta: t('count.articles', count),
      to: { path: '/library', query: { q: name } },
      icon: iconMap[name] ?? Hash
    }))

  const categoryCells: HexCell[] = siteArticleStats.categories.map(cat => ({
    id: `cat-${cat.name}`,
    label: cat.name,
    meta: t('library.categoryCount', { count: cat.count }),
    to: { path: '/library', query: { q: cat.name } },
    icon: iconMap[cat.name] ?? Tag
  }))

  const extraCells: HexCell[] = [
    {
      id: 'topic-archive',
      label: t('library.timeArchive'),
      meta: t('library.monthIndex'),
      to: '/archive',
      icon: Archive
    },
    {
      id: 'topic-sites',
      label: t('nav.sites'),
      meta: t('library.directory'),
      to: '/sites',
      icon: Compass
    }
  ]

  const surrounding = [...tagCells, ...categoryCells, ...extraCells].slice(0, 12)

  const hubCell: HexCell = {
    id: 'hub-center',
    label: t('library.honeycomb'),
    meta: t('count.tags', siteArticleStats.totalTags),
    to: '/library',
    icon: Hexagon,
    isHub: true
  }

  // 四周环境六边形铺满整屏并由外向内渐隐浮现，正中央 4 - 5 - 4 共 13 格为可交互真实标签
  const row0 = makeAmbientCells('r0', 12)
  const row1 = makeAmbientCells('r1', 13)
  const row2 = [...makeAmbientCells('r2l', 4), ...surrounding.slice(0, 4), ...makeAmbientCells('r2r', 4)]
  const row3 = [
    ...makeAmbientCells('r3l', 4),
    ...surrounding.slice(4, 6),
    hubCell,
    ...surrounding.slice(6, 8),
    ...makeAmbientCells('r3r', 4)
  ]
  const row4 = [...makeAmbientCells('r4l', 4), ...surrounding.slice(8, 12), ...makeAmbientCells('r4r', 4)]
  const row5 = makeAmbientCells('r5', 13)
  const row6 = makeAmbientCells('r6', 12)

  return [row0, row1, row2, row3, row4, row5, row6]
})
</script>

<style>
/* 首页 Section 4：全域满铺渐隐六边形蜂巢标签独立全屏区 */

.blog-honeycomb-section {
  min-height: var(--home-screen-h, calc(100dvh - 58px));
}

.blog-honeycomb-bar > * {
  pointer-events: auto;
}

/* 全屏满铺蜂巢主舞台：7 行无缝六边形阵列铺满整屏，从四边向中心渐隐浮现 */

.blog-honeycomb-stage {
  --hex-w: 112px;
  --hex-h: 128px;
  --hex-gap: 8px;
  -webkit-mask-image: radial-gradient(
      ellipse 64% 62% at 50% 50%,
      #000 44%,
      rgb(0 0 0 / 0.68) 66%,
      rgb(0 0 0 / 0.28) 84%,
      rgb(0 0 0 / 0.06) 94%,
      transparent 100%
    );
  mask-image: radial-gradient(
      ellipse 64% 62% at 50% 50%,
      #000 44%,
      rgb(0 0 0 / 0.68) 66%,
      rgb(0 0 0 / 0.28) 84%,
      rgb(0 0 0 / 0.06) 94%,
      transparent 100%
    );
}

.blog-honeycomb-aura {
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--ui-accent) 10%, transparent) 0%, transparent 56%);
}

/* 12 - 13 - 12 - 13 - 12 - 13 - 12 交错嵌套行 */

.blog-honeycomb-row {
  gap: var(--hex-gap);
}

.blog-honeycomb-row + .blog-honeycomb-row {
  margin-top: calc(var(--hex-h) * -0.25 + var(--hex-gap) * 0.85);
}

/* 单个圆角六边形节点 */

.blog-hex-cell {
  display: inline-grid;
  width: var(--hex-w);
  height: var(--hex-h);
  flex: none;
  text-decoration: none;
  cursor: pointer;
  z-index: 2;
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), z-index 0ms;
}

/* 外围环境六边形：与核心完全同构无缝咬合，清晰勾勒外圈蜂窝层次 */

.blog-hex-cell.is-ambient {
  cursor: default;
  pointer-events: none;
  z-index: 1;
  opacity: 0.92;
}

.blog-hex-cell.is-ambient .blog-hex-outer {
  fill: var(--ui-hover-ring-fill);
  stroke: var(--ui-hover-ring-edge);
}

.blog-hex-cell.is-ambient .blog-hex-inner {
  fill: color-mix(in srgb, var(--ui-surface-subtle) 65%, var(--ui-canvas));
  stroke: var(--ui-border);
}

.blog-hex-cell:not(.is-ambient):hover,
  .blog-hex-cell:not(.is-ambient):focus-visible {
  z-index: 12;
  transform: translateY(-4px) scale(1.045);
  outline: none;
}

/* 外层 #F9F9F9 轻柔垫层六边形 */

.blog-hex-outer {
  fill: var(--ui-hover-ring-fill);
  stroke: var(--ui-hover-ring-edge);
  stroke-width: 1.25;
  transition: fill 220ms ease, stroke 220ms ease;
}

/* 内层主卡面六边形 */

.blog-hex-inner {
  fill: var(--ui-canvas);
  stroke: var(--ui-border);
  stroke-width: 1.25;
  transition: fill 220ms ease, stroke 220ms ease, filter 220ms ease;
}

.blog-hex-cell:not(.is-ambient):hover .blog-hex-outer,
  .blog-hex-cell:not(.is-ambient):focus-visible .blog-hex-outer {
  fill: var(--ui-accent-soft);
  stroke: color-mix(in srgb, var(--ui-accent) 26%, transparent);
}

.blog-hex-cell:not(.is-ambient):hover .blog-hex-inner,
  .blog-hex-cell:not(.is-ambient):focus-visible .blog-hex-inner {
  stroke: color-mix(in srgb, var(--ui-accent) 62%, var(--ui-border));
  filter: drop-shadow(0 6px 14px color-mix(in srgb, var(--ui-accent) 16%, transparent));
}

/* 中心主控六边形（品牌紫韵核心） */

.blog-hex-cell.is-hub .blog-hex-outer {
  fill: var(--ui-accent-soft);
  stroke: color-mix(in srgb, var(--ui-accent) 28%, transparent);
}

.blog-hex-cell.is-hub .blog-hex-inner {
  fill: color-mix(in srgb, var(--ui-accent) 12%, var(--ui-canvas));
  stroke: color-mix(in srgb, var(--ui-accent) 52%, var(--ui-border));
}

.blog-hex-cell.is-hub:hover .blog-hex-inner,
  .blog-hex-cell.is-hub:focus-visible .blog-hex-inner {
  fill: color-mix(in srgb, var(--ui-accent) 18%, var(--ui-canvas));
  stroke: var(--ui-accent);
}

/* 六边形内部排版 */

.blog-hex-body {
  width: 82%;
  padding: 0 4px;
}

.blog-hex-icon {
  width: 26px;
  height: 26px;
  background: var(--ui-bar-bg);
  color: var(--ui-ink-muted);
  transition: background-color 200ms ease, color 200ms ease, transform 200ms ease;
}

.blog-hex-cell:not(.is-ambient):hover .blog-hex-icon,
  .blog-hex-cell:not(.is-ambient):focus-visible .blog-hex-icon,
  .blog-hex-cell.is-hub .blog-hex-icon {
  background: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

.blog-hex-name {
  font-size: 12.5px;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--ui-ink);
  text-overflow: ellipsis;
  transition: color 180ms ease;
}

.blog-hex-cell:not(.is-ambient):hover .blog-hex-name,
  .blog-hex-cell:not(.is-ambient):focus-visible .blog-hex-name,
  .blog-hex-cell.is-hub .blog-hex-name {
  color: var(--ui-accent-ink);
}

.blog-hex-meta {
  padding: 1px 6.5px;
  background: var(--ui-bar-bg);
  line-height: 1.45;
  color: var(--ui-ink-muted);
  transition: background-color 200ms ease, color 200ms ease;
}

.blog-hex-cell.is-hub .blog-hex-meta,
  .blog-hex-cell:not(.is-ambient):hover .blog-hex-meta,
  .blog-hex-cell:not(.is-ambient):focus-visible .blog-hex-meta {
  background: color-mix(in srgb, var(--ui-accent) 12%, var(--ui-canvas));
  color: var(--ui-accent-ink);
}

@media (width < 52rem) {
  .blog-honeycomb-bar {
    top: 52px;
  }
  .blog-honeycomb-section {
    min-height: auto;
  }
}

@container blog-content (width < 820px) {
  .blog-honeycomb-stage {
    --hex-w: 96px;
    --hex-h: 110px;
    --hex-gap: 6px;
  }
  .blog-hex-name {
    font-size: 11.5px;
  }
  .blog-hex-icon {
    width: 22px;
    height: 22px;
  }
}

@container blog-content (width < 600px) {
  .blog-honeycomb-stage {
    -webkit-mask-image: none;
    mask-image: none;
  }
  .blog-honeycomb-hive {
    transform: none;
  }
  .blog-hex-cell.is-ambient {
    display: none;
  }
  .blog-honeycomb-row {
    flex-wrap: wrap;
  }
  .blog-honeycomb-row + .blog-honeycomb-row {
    margin-top: 8px;
  }
}
</style>
