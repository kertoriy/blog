<template>
  <ol class="m-0 list-none p-0" :class="highlight === 'chapter' ? 'toc-chapters' : ['toc-list', { 'toc-branches': nested }]">
    <li v-for="(item, index) in items" :key="item.id" class="relative">
      <component
        :is="links ? 'a' : 'button'"
        :type="links ? undefined : 'button'"
        :href="links ? '#' + item.id : undefined"
        :aria-current="item.id === activeId ? 'location' : undefined"
        class="toc-row relative flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13px] leading-snug font-medium text-ink-secondary hover:text-ink"
        :class="highlight === 'text' ? 'toc-text w-fit max-w-full' : 'w-full transition-colors hover:bg-surface'"
        @click="emit('select', item.id)"
      >
        <span v-if="showHeadingLevel && item.level" class="toc-number toc-heading-level inline-grid size-6 shrink-0 place-items-center rounded-full border border-dashed font-mono leading-none">H{{ item.level }}</span>
        <template v-else-if="highlight === 'chapter'">
          <span v-if="nested" aria-hidden="true" class="toc-dot size-1.5 shrink-0 rounded-full bg-border-strong" />
          <span v-else aria-hidden="true" class="toc-index w-5 shrink-0 text-center text-xs font-semibold text-ink-muted tabular-nums">{{ String(index + 1).padStart(2, '0') }}</span>
        </template>
        <span v-else-if="!nested" aria-hidden="true" class="toc-number inline-grid size-6 shrink-0 place-items-center rounded-full border border-dashed font-mono text-xs leading-none tabular-nums">{{ index + 1 }}</span>
        <span class="toc-label min-w-0 break-words">{{ item.text }}</span>
      </component>
      <TocList
        v-if="item.children?.length"
        :items="item.children"
        :active-id="activeId"
        :links="links"
        :highlight="highlight"
        :show-heading-level="showHeadingLevel"
        nested
        @select="emit('select', $event)"
      />
    </li>
  </ol>
</template>

<script setup lang="ts">
import type { TocEntry } from '~/utils/toc'

defineProps<{
  items: readonly TocEntry[]
  activeId?: string
  nested?: boolean
  links?: boolean
  showHeadingLevel?: boolean
  highlight?: 'row' | 'text' | 'chapter'
}>()
const emit = defineEmits<{ select: [id: string] }>()
</script>

<style scoped>
.toc-list {
  --toc-line: color-mix(in srgb, var(--ui-ink-muted) 60%, var(--ui-border));
  /* 编号圆心位于行内边距（px-2）加半个编号（size-6）处，主线和分支共用这条轴。 */
  --toc-axis: 1.25rem;
}

.toc-number {
  border-color: var(--toc-line);
  color: var(--ui-ink-muted);
}

.toc-heading-level {
  font-size: 0.625rem;
  font-weight: 600;
}

.toc-row[aria-current="location"] {
  color: var(--ui-accent-ink);
}

.toc-list > li > .toc-row:not(.toc-text)[aria-current="location"] {
  background: var(--ui-accent-soft);
  font-weight: 650;
}

.toc-row[aria-current="location"] .toc-number {
  border-color: currentColor;
  color: inherit;
}

/* 文章阅读时频繁切换当前章节，只改标记的颜色和线型，长标题的字宽和换行位置保持一致。 */
.toc-text[aria-current="location"] .toc-number {
  border-style: solid;
  background: var(--ui-accent-soft);
}

.toc-branches .toc-text[aria-current="location"] .toc-label {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.toc-row:focus-visible {
  outline: 2px solid var(--ui-accent);
  outline-offset: -2px;
}

/* 文章只在一级目录下保留一条引导线。更深的层级逐级小幅缩进，窄栏仍给标题留出足够宽度。 */
.toc-chapters > li > .toc-row {
  gap: 0.75rem;
  padding: 0.5625rem 0.625rem;
  font-size: 0.875rem;
  line-height: 1.5;
}

.toc-chapters .toc-chapters {
  margin-block: 0.25rem;
  margin-inline-start: 1.25rem;
  padding-inline-start: 0.25rem;
  border-inline-start: 1px solid var(--ui-border-strong);
}

.toc-chapters .toc-chapters .toc-chapters {
  margin-block: 0;
  margin-inline-start: 0.75rem;
  padding: 0;
  border: 0;
}

.toc-chapters .toc-chapters > li > .toc-row {
  gap: 0.5rem;
  padding-block: 0.4375rem;
  font-size: 0.8125rem;
}

/* 触屏上为各级目录保留同样的点按高度，缩进只改变可用行宽。 */
@media (pointer: coarse) {
  .toc-chapters .toc-row { min-height: 2.75rem; }
}

/* 滚动切换当前项只改变颜色，避免长标题因字重变化而换行。 */
.toc-chapters .toc-row[aria-current="location"] {
  background: var(--ui-accent-soft);

  & .toc-index { color: inherit; }
  & .toc-dot { background: var(--ui-accent); }
}

/* 编号上下各画半行，扣除圆的半径。标题换行时连线仍止于圆边，不穿过数字。 */
.toc-connected > li + li > .toc-row::before,
.toc-connected > li:not(:last-child) > .toc-row::after,
.toc-list:not(.toc-branches) > li:has(> .toc-branches) > .toc-row::after {
  content: "";
  pointer-events: none;
  position: absolute;
  inset-inline-start: var(--toc-axis);
  height: calc(50% - 0.75rem);
  border-inline-start: 1px dashed var(--toc-line);
}

.toc-connected > li + li > .toc-row::before {
  inset-block-start: 0;
}

.toc-list:not(.toc-branches) > li > .toc-row::after {
  inset-block-end: 0;
}

.toc-branches {
  position: relative;
  margin-inline-start: var(--toc-axis);
}

/* 子级分支的起点对齐父级标签圆心；紧凑缩进为六级标题留出文字空间。 */
.article-toc-list .toc-branches .toc-branches {
  margin-inline-start: 1.5rem;
}
.article-toc-list .toc-branches > li > .toc-row {
  padding-inline-start: 0.75rem;
}
.article-toc-list .toc-branches > li > .toc-row::before {
  width: 0.5rem;
}
.article-toc-list .toc-branches > li:has(> .toc-branches) > .toc-row::after {
  content: "";
  pointer-events: none;
  position: absolute;
  inset-inline-start: 1.5rem;
  inset-block-end: 0;
  height: calc(50% - 0.75rem);
  border-inline-start: 1px dashed var(--toc-line);
}

/* 连续目录的末个子项还要接到下一章。整棵树的末项只保留弯钩。 */
.toc-branches > li:not(:last-child)::before,
.toc-connected > li:not(:last-child) > .toc-branches > li:last-child::before {
  content: "";
  pointer-events: none;
  position: absolute;
  inset-block: 0;
  border-inline-start: 1px dashed var(--toc-line);
}

.toc-branches > li > .toc-row {
  padding-inline-start: 1.5rem;
  font-size: 0.75rem;
}

.toc-branches > li > .toc-row::before {
  content: "";
  pointer-events: none;
  position: absolute;
  inset-inline-start: 0;
  inset-block-start: 0;
  width: 1rem;
  height: 50%;
  border-inline-start: 1px dashed var(--toc-line);
  border-block-end: 1px dashed var(--toc-line);
  border-end-start-radius: 0.65rem;
}
</style>
