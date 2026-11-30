<script setup lang="ts">
import { ArrowLeft, ChartNoAxesColumnIncreasing } from 'lucide-vue-next'
import RoutineDayFeed from '~/components/RoutineDayFeed.vue'
import '~/assets/css/blog-routine.css'

useSeoMeta({
  title: '作息打卡 · kertoriy 的研发空间',
  description: '按事件对照每日作息，左侧是计划时间，中间是事件，右侧是实际时间。'
})

// 记录是 YYYY-MM-DD 的日历日期。用 UTC 做日期运算，避免跨时区或夏令时造成偏移。
function shiftDate(date: string, days: number) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

function startOfWeek(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  return shiftDate(date, -((weekday + 6) % 7))
}

const { data: index, error } = await useFetch('/api/routine/index.json', { baseURL: useRuntimeConfig().app.baseURL })
if (!index.value) throw createError({ statusCode: 500, statusMessage: 'Unable to load routine index', cause: error.value })
const { plans, days } = index.value
const recordedDates = new Set(days.filter(day => day.recorded).map(day => day.date))
// 静态托管也能按需取历史月份；没有记录的日期直接渲染空白卡。
const months = new Set([...recordedDates].map(date => date.slice(0, 7)))
prerenderRoutes(['/api/routine/index.json', ...[...months].map(month => `/api/routine/${month}/days.json`)])
// 水合时先沿用静态 HTML 的日期，挂载后以访问当天为准。
const renderedDay = useState('routine-render-day', routineToday)
const today = useRoutineToday(renderedDay.value)
const earliestRecord = days.findLast(day => day.recorded)?.date
const firstDate = computed(() => earliestRecord && earliestRecord < today.value ? earliestRecord : today.value)
const readingDate = useState<string | null>('routine-reading-date', () => null)
const selectedDate = computed(() => {
  const date = readingDate.value ?? today.value
  if (date < firstDate.value) return firstDate.value
  return date > today.value ? today.value : date
})
onBeforeRouteLeave((to, from) => {
  if (to.name !== from.name) readingDate.value = null
})
const feed = useTemplateRef<InstanceType<typeof RoutineDayFeed>>('feed')
const stickyHeader = useTemplateRef<HTMLElement>('stickyHeader')
const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const route = useRoute()
const router = useRouter()
const routinePage = useTemplateRef<HTMLDivElement>('routinePage')
const routineHeading = useTemplateRef<HTMLHeadingElement>('routineHeading')
const statsHeading = useTemplateRef<HTMLHeadingElement>('statsHeading')
const hydrated = ref(false)
const showStats = computed(() => hydrated.value && route.query.view === 'stats')

// 静态页面先按记录视图水合，再读取 URL；这样直达统计也不会产生水合差异。
onMounted(() => {
  hydrated.value = true
})

function toggleStatsView() {
  const query = { ...route.query }
  if (showStats.value) delete query.view
  else {
    // 统计以点击时正在阅读的日期为准，返回后仍能接着浏览。
    readingDate.value = feed.value?.currentDate() ?? selectedDate.value
    query.view = 'stats'
  }
  return router.push({ query })
}

watch(showStats, async (showing) => {
  await nextTick()
  if (showing) routinePage.value?.scrollIntoView({ block: 'start', behavior: 'instant' })
  const heading = showing ? statsHeading.value : routineHeading.value
  heading?.focus({ preventScroll: true })
})

const planIds = new Set(plans.map(plan => plan.id))

const statsPeriods = {
  week: { label: '本周', chartTitle: '每日打卡' },
  month: { label: '本月', chartTitle: '每周打卡' },
  quarter: { label: '本季度', chartTitle: '每月打卡' },
  year: { label: '本年', chartTitle: '每月打卡' }
} as const
const statsPeriod = ref<keyof typeof statsPeriods>('week')

type StatsBucket = { start: string, end: string, label: string }

function endOfMonth(monthStart: string) {
  const date = new Date(`${monthStart}T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + 1, 0)
  return date.toISOString().slice(0, 10)
}

const statsBuckets = computed<StatsBucket[]>(() => {
  if (statsPeriod.value === 'week') {
    const monday = startOfWeek(selectedDate.value)
    return weekdays.map((label, index) => {
      const date = shiftDate(monday, index)
      return { start: date, end: date, label }
    })
  }

  const year = selectedDate.value.slice(0, 4)
  const month = Number(selectedDate.value.slice(5, 7))
  const monthStartFor = (value: number) => `${year}-${String(value).padStart(2, '0')}-01`

  // 月视图按周一到周日分组，首尾周只统计落在当月的日期。
  if (statsPeriod.value === 'month') {
    const monthStart = monthStartFor(month)
    const lastDay = Number(endOfMonth(monthStart).slice(8))
    const firstSunday = Number(shiftDate(startOfWeek(monthStart), 6).slice(8))
    const buckets: StatsBucket[] = []
    for (let first = 1, sunday = firstSunday; first <= lastDay; first = sunday + 1, sunday += 7) {
      const last = Math.min(sunday, lastDay)
      buckets.push({
        start: shiftDate(monthStart, first - 1),
        end: shiftDate(monthStart, last - 1),
        label: first === last ? `${first}日` : `${first}–${last}日`
      })
    }
    return buckets
  }

  // 季度和全年都按自然月汇总，图表最多保留十二列。
  const isYear = statsPeriod.value === 'year'
  const firstMonth = isYear ? 1 : Math.floor((month - 1) / 3) * 3 + 1
  return Array.from({ length: isYear ? 12 : 3 }, (_, index) => {
    const columnMonth = firstMonth + index
    const start = monthStartFor(columnMonth)
    return { start, end: endOfMonth(start), label: `${columnMonth}月` }
  })
})

function formatDateRange(start: string, end: string) {
  if (start === end) return start
  const endLabel = start.slice(0, 4) === end.slice(0, 4) ? end.slice(5) : end
  return `${start} — ${endLabel}`
}

const statsDateRange = computed(() => {
  const first = statsBuckets.value[0]
  const last = statsBuckets.value.at(-1)
  return first && last ? formatDateRange(first.start, last.end) : ''
})

const statsSeries = computed(() => statsBuckets.value.map(bucket => {
  const records = days.filter(record => record.date <= today.value && record.date >= bucket.start && record.date <= bucket.end)
  // 无记录用空值表示，保留有记录但完成数为零的情况。
  const count = records.length ? records.reduce((total, record) => total + record.count, 0) : null
  return { ...bucket, count }
}))
const statsScaleMax = computed(() => Math.max(1, statsPeriod.value === 'week' ? planIds.size : 0,
  ...statsSeries.value.map(bucket => bucket.count ?? 0)))
</script>

<template>
  <div ref="routinePage" class="routine-page">
    <h1 ref="routineHeading" tabindex="-1" class="sr-only">作息打卡</h1>
    <div class="routine-axis-stage">
      <div ref="stickyHeader" class="routine-sticky-head">
        <div class="routine-topbar">
          <button type="button" class="routine-stats-button" @click="toggleStatsView">
            <ArrowLeft v-if="showStats" :size="14" aria-hidden="true" />
            <ChartNoAxesColumnIncreasing v-else :size="14" aria-hidden="true" />
            {{ showStats ? '返回作息' : '统计' }}
          </button>

          <div v-if="showStats" class="routine-week-picker routine-period-picker" role="group" aria-label="统计范围">
            <div class="routine-date-tabs routine-period-tabs">
              <label v-for="(period, key) in statsPeriods" :key="key" class="routine-date-tab">
                <input v-model="statsPeriod" class="sr-only" type="radio" name="routine-stats-period" :value="key">
                {{ period.label }}
              </label>
            </div>
          </div>
        </div>
        <div v-if="!showStats" class="routine-axis-header" aria-hidden="true">
          <span class="routine-column-plan">计划时间</span><span class="routine-column-event">作息事件</span><span class="routine-column-actual">实际时间</span>
        </div>
      </div>
      <section v-if="showStats" class="routine-stats-view" aria-labelledby="routine-stats-title">
        <h2 id="routine-stats-title" ref="statsHeading" class="sr-only" tabindex="-1">作息统计</h2>
        <header class="routine-stats-panel-header">
          <h3 class="blog-stats-panel-title">{{ statsPeriods[statsPeriod].chartTitle }}</h3>
          <span class="routine-stats-date-range">{{ statsDateRange }}</span>
        </header>
        <ul
          class="routine-stats-chart"
          :class="{ 'is-dense': statsPeriod === 'month' || statsPeriod === 'year' }"
          :style="{ '--routine-chart-columns': statsSeries.length }"
          role="list"
        >
          <li
            v-for="bucket in statsSeries"
            :key="bucket.start"
            :style="{ '--routine-bar-height': `${((bucket.count ?? 0) / statsScaleMax) * 100}%` }"
          >
            <div class="routine-stats-bar-slot" aria-hidden="true">
              <span v-if="bucket.count" class="routine-stats-bar" />
              <span class="routine-stats-bar-value">{{ bucket.count ?? '—' }}</span>
            </div>
            <span class="routine-stats-chart-label" aria-hidden="true">{{ bucket.label }}</span>
            <span class="sr-only">{{ formatDateRange(bucket.start, bucket.end) }}，{{ bucket.count === null ? '暂无记录' : `完成 ${bucket.count} 项` }}</span>
          </li>
        </ul>
      </section>

      <RoutineDayFeed v-else ref="feed" :initial-date="readingDate" :first-date="firstDate" :today="today" :header="stickyHeader" v-slot="{ date }">
        <RoutineDayRecord v-if="date === today || recordedDates.has(date)" :date="date" :plans="plans" :recorded="recordedDates.has(date)" />
        <div v-else class="routine-blank-day"><span class="sr-only">当天暂无打卡记录</span></div>
      </RoutineDayFeed>
    </div>
  </div>
</template>
