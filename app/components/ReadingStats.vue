<template>
  <section class="reading-stats pointer-events-auto w-full min-w-0 text-ink tabular-nums" :aria-label="title">
    <!-- 窄屏只留一行摘要。宽屏始终展开，切换布局不会重置窄屏的选择。 -->
    <button
      type="button" class="stats-toggle flex w-full cursor-pointer items-center gap-2 rounded-inner px-2 py-2 text-xs text-ink-secondary hover:bg-surface focus-visible:outline-accent"
      :aria-expanded="expanded" @click="expanded = !expanded"
    >
      <ChartPie :size="15" class="text-accent-ink" aria-hidden="true" />
      {{ title }}
      <span class="ml-auto">{{ summaryText }}</span>
      <ChevronDown :size="14" :class="{ 'rotate-180': expanded }" aria-hidden="true" />
    </button>

    <div class="stats-panel flex-col gap-4 rounded-card border border-border bg-surface p-4" :class="[expanded ? 'flex' : 'hidden', { 'stats-compact': compact }]">
      <div class="stats-heading hidden flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 inline-flex items-center gap-2 text-sm font-semibold">
          <ChartPie :size="16" class="text-accent-ink" aria-hidden="true" />{{ title }}
        </h2>
        <span v-if="total !== undefined" class="text-xs text-ink-muted">{{ summaryText }}</span>
      </div>

      <div class="grid items-center justify-items-center gap-4 text-center" :class="{ 'grid-cols-2': compact }">
        <div class="grid place-items-center rounded-full" :class="count && (compact ? 'size-28' : 'size-34')" :style="{ backgroundImage: gradient }">
          <div class="flex flex-col items-center justify-center gap-1 rounded-full bg-surface" :class="count && (compact ? 'size-22' : 'size-27')">
            <strong class="leading-tight font-semibold tracking-tight" :class="highlight ? 'text-xl' : 'text-2xl'">{{ highlight ?? n(count) }}</strong>
            <span class="text-xs text-ink-secondary">{{ label }}</span>
          </div>
        </div>

        <dl v-if="metrics?.length" class="m-0 grid w-full gap-x-2 gap-y-3" :class="{ 'grid-cols-2': !compact }">
          <div v-for="item in metrics" :key="item.label">
            <dt class="text-xs text-ink-muted">{{ item.label }}</dt>
            <dd class="mt-1 text-base font-semibold">{{ typeof item.value === 'number' ? n(item.value) : item.value }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="count" class="border-t border-border pt-3">
        <h3 class="mb-3 text-xs font-medium text-ink-secondary">{{ distribution }}</h3>
        <ul class="m-0 grid list-none gap-x-4 gap-y-2.5 p-0 text-xs">
          <li v-for="group in slices" :key="group.name" class="flex items-center gap-2">
            <i class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: group.color }" aria-hidden="true" />
            <span class="min-w-0 flex-1 wrap-anywhere text-ink-secondary">{{ group.name }}</span>
            <span class="font-semibold">{{ n(group.count) }}</span>
            <span class="w-9 text-right text-ink-muted">{{ n(group.count / count, { style: 'percent' }) }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ChartPie, ChevronDown } from 'lucide-vue-next'

const props = defineProps<{
  title: string
  label: string
  // 时间分布等场景可单独提供圆心和窄屏摘要，分组总数仍用于计算扇区和占比。
  highlight?: string
  summary?: string
  total?: number
  compact?: boolean
  metrics?: { label: string, value: number | string }[]
  distribution: string
  groups: { name: string, count: number, color?: string }[]
}>()
const { t, n } = useI18n()
const expanded = ref(false)
// 每项内容只归入一个分类。用同一份分组推导总数、圆环和图例，筛选后不会混入未命中的条目。
const count = computed(() => props.groups.reduce((sum, group) => sum + group.count, 0))
const summaryText = computed(() => props.summary ?? (props.total === undefined
  ? n(count.value)
  : t('readingStats.matched', { count: n(count.value), total: n(props.total) })))

// 优先沿用正文的标签色。没有指定颜色的分组从主题色开始，按黄金角错开相邻色相。
const slices = computed(() => props.groups.map((group, index) => ({
  ...group,
  color: group.color ?? (index === 0 ? 'var(--ui-accent)' : `oklch(70% 0.14 ${(290 - index * 137.5) % 360})`)
})))
const gradient = computed(() => {
  if (!count.value) return
  let end = 0
  const stops = slices.value.map(group => {
    const start = end
    end += group.count
    return `${group.color} ${start / count.value * 100}% ${end / count.value * 100}%`
  })
  return `conic-gradient(${stops.join(', ')})`
})
</script>

<style scoped>
@container reading-rail (width > 0px) {
  .stats-toggle { display: none; }
  .stats-panel,
  .stats-heading { display: flex; }
}

/* 矮屏下为月份选择器留出高度，标签和数量并排展示。 */
@media (height < 52rem) {
  @container reading-rail (width >= 21rem) {
    .stats-compact { gap: .75rem; }
    .stats-compact ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
}
</style>
