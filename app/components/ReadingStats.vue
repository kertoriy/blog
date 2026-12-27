<template>
  <section class="reading-stats pointer-events-auto flex w-full min-w-0 flex-col gap-1.5 text-ink tabular-nums" :aria-label="title">
    <header class="stats-heading @container/stats relative flex shrink-0 items-center gap-2">
      <h2 class="ui-tag shrink-0">
        <ChartColumn :size="15" aria-hidden="true" />{{ title }}
      </h2>
      <span class="ml-auto rounded-xl bg-accent-soft px-2.5 py-1 text-center text-xs font-medium text-balance wrap-anywhere text-accent-ink @max-3xs/stats:px-1.5">{{ summaryText }}</span>
      <!-- 窄屏将按钮的点击范围扩展到整行。宽屏仅隐藏按钮，保留窄屏的展开状态。 -->
      <button
        type="button" class="stats-toggle flex h-10 shrink-0 cursor-pointer items-center text-ink-secondary before:absolute before:inset-0 before:rounded-inner focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-accent"
        :aria-label="title" :aria-expanded="expanded" :aria-controls="panelId" @click="expanded = !expanded"
      >
        <ChevronDown :size="14" :class="{ 'rotate-180': expanded }" aria-hidden="true" />
      </button>
    </header>

    <div :id="panelId" class="stats-panel shrink-0 flex-col gap-4 rounded-card border border-border bg-surface p-4" :class="[expanded ? 'flex' : 'hidden', { 'stats-compact': compact }]">
      <div class="stats-overview grid items-center justify-items-center gap-4 text-center" :class="{ 'grid-cols-2': compact }">
        <div class="grid place-items-center rounded-full" :class="groupTotal > 0 && (compact ? 'size-28' : 'size-34')" :style="{ backgroundImage: gradient }">
          <div class="flex flex-col items-center justify-center gap-1 rounded-full bg-surface" :class="groupTotal > 0 && (compact ? 'size-22' : 'size-27')">
            <strong class="leading-tight font-semibold tracking-tight" :class="highlight ? 'text-xl' : 'text-2xl'">{{ highlight ?? n(count) }}</strong>
            <span class="text-xs text-ink-secondary">{{ label }}</span>
          </div>
        </div>

        <dl v-if="metrics?.length" class="m-0 grid w-full gap-x-2 gap-y-3" :class="!compact && (metrics.length === 3 ? 'grid-cols-3' : 'grid-cols-2')">
          <div v-for="item in metrics" :key="item.label">
            <dt class="text-xs text-ink-muted">{{ item.label }}</dt>
            <dd class="mt-1 text-base font-semibold">{{ typeof item.value === 'number' ? n(item.value) : item.value }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="groupTotal" class="border-t border-border pt-3">
        <h3 class="mb-3 text-xs font-medium text-ink-secondary">{{ distribution }}</h3>
        <ul class="m-0 grid list-none gap-x-4 gap-y-2.5 p-0 text-xs">
          <li v-for="group in slices" :key="group.name" class="flex items-center gap-2">
            <i class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: group.color }" aria-hidden="true" />
            <span class="min-w-0 flex-1 wrap-anywhere text-ink-secondary">{{ group.name }}</span>
            <span class="font-semibold">{{ n(group.count) }}</span>
            <span class="w-9 text-right text-ink-muted">{{ n(group.count / groupTotal, { style: 'percent' }) }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ChartColumn, ChevronDown } from 'lucide-vue-next'

const props = defineProps<{
  title: string
  label: string
  // 归档可单独提供圆心和月均摘要，分组总数仍用于计算扇区和占比。
  highlight?: string
  summary: string
  itemCount?: number
  total?: number
  compact?: boolean
  metrics?: { label: string, value: number | string }[]
  distribution: string
  groups: { name: string, count: number, color?: string }[]
}>()
const { t, n } = useI18n()
const panelId = useId()
const expanded = ref(false)
// 多标签和无标签文章都只计一篇。圆环与图例按标签出现总次数分配，其他页面仍按分组求和。
const groupTotal = computed(() => props.groups.reduce((sum, group) => sum + group.count, 0))
const count = computed(() => props.itemCount ?? groupTotal.value)
// 筛选时徽标统一显示匹配范围，清空后恢复各页带单位的摘要。
const summaryText = computed(() => props.total === undefined
  ? props.summary
  : t('readingStats.matched', { count: n(count.value), total: n(props.total) }))

// 优先沿用正文或页面指定的分组色。
const slices = computed(() => props.groups.map((group, index) => ({
  ...group,
  color: group.color ?? readingGroupColor(index)
})))
const gradient = computed(() => {
  if (!groupTotal.value) return
  let end = 0
  const stops = slices.value.map(group => {
    const start = end
    end += group.count
    return `${group.color} ${start / groupTotal.value * 100}% ${end / groupTotal.value * 100}%`
  })
  return `conic-gradient(${stops.join(', ')})`
})
</script>

<style scoped>
@container reading-rail (width > 0px) {
  .stats-toggle { display: none; }
  .stats-panel { display: flex; }
}

/* 8:2 等较窄右栏下收紧统计面板内边距与指标字号，避免三位以上数字拥挤换行。 */
@container reading-rail (width < 17rem) {
  .stats-panel {
    gap: 0.875rem;
    padding: 0.75rem;
  }

  .stats-panel dd {
    font-size: 0.875rem;
  }
}

/* 矮屏下用两列展示标签分布，减少统计卡片的占用高度。 */
@media (height < 52rem) {
  @container reading-rail (width >= 21rem) {
    .stats-compact { gap: .75rem; }
    .stats-compact ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
}
</style>
