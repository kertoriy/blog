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

<template>
  <div class="routine-axis-body" :aria-busy="status === 'pending'" role="table" :aria-label="`${date} 作息时间对照`">
    <div class="sr-only" role="row"><span role="columnheader">计划时间</span><span role="columnheader">作息事件</span><span role="columnheader">实际时间</span></div>
    <div v-for="plan in plans" :key="plan.id" class="routine-axis-row" role="row">
      <div class="routine-time-cell routine-column-plan" role="cell"><div class="routine-time routine-row-label">{{ plan.time }}</div></div>
      <div class="routine-event-cell routine-column-event" role="cell"><div class="routine-event routine-row-label">{{ plan.title }}</div></div>
      <div class="routine-time-cell routine-column-actual" role="cell"><div class="routine-time routine-row-label">{{ recorded && !data ? '…' : times[plan.id] ?? '—' }}</div></div>
    </div>
  </div>
  <button v-if="recorded && status === 'error'" type="button" class="routine-load-days" @click="refresh()">加载失败，重试</button>
</template>
