<template>
  <ol class="toc-list m-0 list-none p-0" :class="{ 'toc-branches': nested }">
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
        <span v-if="!nested" aria-hidden="true" class="toc-number inline-grid size-6 shrink-0 place-items-center rounded-full border border-dashed font-mono text-xs leading-none tabular-nums">{{ index + 1 }}</span>
        <span class="toc-label min-w-0 break-words">{{ item.text }}</span>
      </component>
      <TocList
        v-if="item.children?.length && (!expandedId || expandedId === item.id)"
        :items="item.children"
        :active-id="activeId"
        :links="links"
        :highlight="highlight"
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
  expandedId?: string
  nested?: boolean
  links?: boolean
  highlight?: 'row' | 'text'
}>()
const emit = defineEmits<{ select: [id: string] }>()
</script>

<style scoped>
.toc-list {
  --toc-line: color-mix(in srgb, var(--ui-ink-muted) 60%, var(--ui-border));
}

.toc-number {
  border-color: var(--toc-line);
  color: var(--ui-ink-muted);
}

.toc-row[aria-current="location"] {
  color: var(--ui-accent-ink);
}

.toc-row:not(.toc-text)[aria-current="location"] {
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

/* 从父项圆心向下引线，每个子项在行高中点转弯。末项只画弯钩，避免尾部多出竖线。 */
.toc-branches {
  position: relative;
  margin-inline-start: 1.25rem;
}

.toc-list:not(.toc-branches) > li > .toc-branches::before {
  content: "";
  position: absolute;
  inset-block: -0.375rem 100%;
  border-inline-start: 1px dashed var(--toc-line);
}

.toc-branches > li:not(:last-child)::before {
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
