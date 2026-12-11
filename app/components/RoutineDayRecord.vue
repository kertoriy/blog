<template>
  <div class="routine-axis-body grid gap-1.5 select-none" :aria-busy="status === 'pending'" role="table" :aria-label="`${date} 作息时间对照`">
    <div class="sr-only" role="row"><span role="columnheader">计划时间</span><span role="columnheader">作息事件</span><span role="columnheader">实际时间</span></div>
    <div v-for="plan in plans" :key="plan.id" class="routine-axis-row relative grid w-full gap-2 sm:gap-4 min-h-11 items-stretch py-1.5" role="row">
      <div class="routine-time-cell routine-column-plan grid min-w-0" role="cell"><div class="routine-time text-xs leading-[1.4] font-medium tabular-nums routine-row-label relative z-10 grid border px-1.5 py-0.5 min-h-8 min-w-0 max-w-full place-items-center text-center w-full font-mono rounded-inner">{{ plan.time }}</div></div>
      <div class="routine-event-cell routine-column-event grid min-w-0 justify-items-center px-2" role="cell"><div class="routine-event routine-row-label relative z-10 grid border px-3 py-0.5 text-sm leading-[1.45] font-normal @max-[32rem]/blog-content:px-2 @max-[32rem]/blog-content:text-[13px] min-h-8 min-w-0 max-w-full place-items-center text-center text-ink rounded-inner">{{ plan.title }}</div></div>
      <div class="routine-time-cell routine-column-actual grid min-w-0" role="cell"><div class="routine-time text-xs leading-[1.4] font-medium tabular-nums routine-row-label relative z-10 grid border px-1.5 py-0.5 min-h-8 min-w-0 max-w-full place-items-center text-center w-full font-mono rounded-inner">{{ recorded && !data ? '…' : times[plan.id] ?? '—' }}</div></div>
    </div>
  </div>
  <button v-if="recorded && status === 'error'" type="button" class="routine-load-days mx-auto min-h-8 cursor-pointer rounded-full border border-border bg-surface px-3 text-xs text-ink-secondary hover:text-ink" @click="refresh()">加载失败，重试</button>
</template>

<script setup lang="ts">
import type { RoutinePlanItem } from '#shared/types/routine'
const props = defineProps<{ date: string; recorded: boolean; plans: Pick<RoutinePlanItem, 'id' | 'time' | 'title'>[] }>()
const month = props.date.slice(0, 7)
// 有记录才请求当月实际时间。今天还未打卡时可直接展示计划，新月份也无需请求不存在的文件。
const { data, status, refresh } = useFetch<Record<string, Record<string, string>>>(`/api/routine/${month}/days.json`, {
  baseURL: useRuntimeConfig().app.baseURL, key: `routine-month-${month}`, dedupe: 'defer', immediate: props.recorded
})
const times = computed(() => data.value?.[props.date] ?? {})
</script>

<style>
.routine-row-label {
  background-color: color-mix(in srgb, var(--routine-column-tone) 8%, var(--ui-canvas));
  border-color: color-mix(in srgb, var(--routine-column-tone) 38%, transparent);
}

.routine-time {
  color: color-mix(in srgb, var(--routine-column-tone) 32%, var(--ui-ink));
  text-wrap: balance;
}

.routine-event {
  text-wrap: balance;
  line-break: strict;
  overflow-wrap: anywhere;
}
</style>
