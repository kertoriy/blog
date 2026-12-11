<template>
  <div ref="list" class="routine-day-feed grid gap-7 py-3">
    <button v-if="newest < lastDay" :key="'newer-' + days.length" ref="before" type="button" class="routine-load-days mx-auto min-h-8 cursor-pointer rounded-full border border-border bg-surface px-3 text-xs text-ink-secondary hover:text-ink" @click="extend(true)">加载更新的日期</button>
    <section v-for="day in days" :key="day.date" :data-routine-day="day.date" :aria-label="day.date" class="routine-day">
      <h2 class="routine-day-heading m-0 mb-2.5 flex justify-center"><time class="feed-date-pill" :datetime="day.date" :title="day.weekday" :aria-label="day.date + ' ' + day.weekday">{{ day.date }}</time></h2>
      <div class="routine-day-card rounded-card border border-border bg-canvas px-3 py-3 sm:px-4"><slot :date="day.date" /></div>
    </section>
    <button v-if="oldest > firstDay" :key="'older-' + days.length" ref="after" type="button" class="routine-load-days mx-auto min-h-8 cursor-pointer rounded-full border border-border bg-surface px-3 text-xs text-ink-secondary hover:text-ink" @click="extend(false)">加载更早的日期</button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps<{ initialDate?: string | null; firstDate: string; today: string; header?: HTMLElement | null }>()
const dayMs = 86_400_000
const pageSize = 7
const windowSize = 35
// 按日历日计算批次。上下界均包含在内，没有历史时只生成今天这一张卡。
const dayNumber = (date: string) => Date.parse(date + 'T00:00:00Z') / dayMs
const lastDay = computed(() => dayNumber(props.today))
const firstDay = computed(() => Math.min(lastDay.value, dayNumber(props.firstDate)))
const clamp = (day: number) => Math.max(firstDay.value, Math.min(lastDay.value, day))
const initialDay = clamp(dayNumber(props.initialDate || props.today))
const newest = ref(clamp(initialDay + pageSize))
const oldest = ref(clamp(initialDay - pageSize + 1))
const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const days = computed(() => Array.from({ length: newest.value - oldest.value + 1 }, (_, index) => {
  const date = new Date((newest.value - index) * dayMs)
  return { date: date.toISOString().slice(0, 10), weekday: weekdays[date.getUTCDay()] }
}))

const list = ref<HTMLElement | null>(null)
const before = ref<HTMLElement | null>(null)
const after = ref<HTMLElement | null>(null)
let updating = false

function scrollRoot() {
  let node = list.value?.parentElement
  while (node && node !== document.body) {
    if (['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) return node
    node = node.parentElement
  }
  return document.scrollingElement ?? document.documentElement
}

function readingTop(root: Element) {
  return Math.max(root === document.scrollingElement ? 0 : root.getBoundingClientRect().top,
    props.header?.getBoundingClientRect().bottom ?? 0)
}

function visibleCard() {
  if (!list.value) return
  const top = readingTop(scrollRoot())
  return Array.from(list.value.querySelectorAll<HTMLElement>('[data-routine-day]'))
    .find(node => node.getBoundingClientRect().bottom > top)
}

function currentDate() {
  return visibleCard()?.dataset.routineDay ?? days.value[0]!.date
}
defineExpose({ currentDate })

watch([firstDay, lastDay], ([, last], [, previousLast]) => {
  // 跨日时，停在顶部就跟随今天；在历史中阅读时保留当前窗口。修改 YAML 后也重新约束边界。
  if (last !== previousLast && dayNumber(currentDate()) === previousLast) {
    newest.value = last
    oldest.value = clamp(last - pageSize + 1)
  } else {
    newest.value = clamp(newest.value)
    oldest.value = clamp(oldest.value)
  }
})

async function extend(newer: boolean) {
  if (updating || (newer ? newest.value >= lastDay.value : oldest.value <= firstDay.value)) return
  updating = true
  const anchor = visibleCard()
  const top = anchor?.getBoundingClientRect().top
  // 只保留附近五周。插入新日期或移除远端卡片后，用原可见卡片的像素位置校正滚动。
  if (newer) {
    newest.value = clamp(newest.value + pageSize)
    oldest.value = Math.max(oldest.value, newest.value - windowSize + 1)
  } else {
    oldest.value = clamp(oldest.value - pageSize)
    newest.value = Math.min(newest.value, oldest.value + windowSize - 1)
  }
  await nextTick()
  if (anchor?.isConnected && top !== undefined) scrollRoot().scrollTop += anchor.getBoundingClientRect().top - top
  updating = false
}

onMounted(async () => {
  // 从统计或 YAML 返回时对齐原来的日期；首次进入直接从今天开始。
  if (initialDay === lastDay.value) return
  await nextTick()
  const first = list.value?.querySelector<HTMLElement>(`[data-routine-day="${new Date(initialDay * dayMs).toISOString().slice(0, 10)}"]`)
  if (first) {
    const root = scrollRoot()
    root.scrollTop += first.getBoundingClientRect().top - readingTop(root)
  }
})

// 卡片数量增加后重新观察边缘，宽屏初次未填满也能继续加载。到达日期边界后移除按钮。
watch([before, after], ([upper, lower], _, onCleanup) => {
  if ((!upper && !lower) || typeof IntersectionObserver === 'undefined') return
  const root = scrollRoot()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.target === before.value) void extend(true)
      if (entry.isIntersecting && entry.target === after.value) void extend(false)
    }
  }, { root: root === document.scrollingElement ? null : root, rootMargin: '100px 0px' })
  if (upper) observer.observe(upper)
  if (lower) observer.observe(lower)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })
</script>

<style>
.routine-day-feed {
  overflow-anchor: none;
}
</style>
