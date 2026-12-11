<template>
  <div ref="routinePage" class="routine-page relative w-full pb-2">
    <h1 ref="routineHeading" tabindex="-1" class="sr-only">作息打卡</h1>
    <div class="routine-axis-stage w-full">
      <div ref="stickyHeader" class="routine-sticky-head sticky z-20 grid gap-1 rounded-t-panel bg-canvas pb-1">
        <div class="routine-topbar grid items-center gap-x-2 gap-y-1.5 pt-2 pb-0.5">
          <button type="button" class="routine-stats-button relative z-10 row-start-1 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs font-medium whitespace-nowrap text-ink-secondary hover:bg-surface-hover hover:text-ink col-start-1 justify-self-start" @click="toggleStatsView">
            <ArrowLeft v-if="showStats" :size="14" aria-hidden="true" />
            <ChartNoAxesColumnIncreasing v-else :size="14" aria-hidden="true" />
            {{ showStats ? '返回作息' : '统计' }}
          </button>

          <div v-if="showStats" class="routine-week-picker routine-period-picker relative z-10 max-w-xs flex w-full min-w-0 items-center justify-self-center gap-1.5 col-span-full row-start-2 @min-[40rem]/blog-content:col-start-2 @min-[40rem]/blog-content:col-end-3 @min-[40rem]/blog-content:row-start-1" role="group" aria-label="统计范围">
            <div class="routine-date-tabs routine-period-tabs grid grid-cols-4 min-w-0 flex-1 items-center gap-0.5 rounded-card border border-border/85 p-0.5">
              <label v-for="(period, key) in statsPeriods" :key="key" class="routine-date-tab relative flex min-h-9 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-xs leading-none whitespace-nowrap transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-accent" :class="statsPeriod === key ? 'bg-canvas text-accent-ink' : 'text-ink-secondary hover:text-ink'">
                <input v-model="statsPeriod" class="sr-only" type="radio" name="routine-stats-period" :value="key">
                {{ period.label }}
              </label>
            </div>
          </div>
        </div>
        <div v-if="!showStats" class="routine-axis-header grid w-full gap-2 sm:gap-4 min-h-9 items-center rounded-full text-center text-xs font-medium leading-tight whitespace-nowrap text-ink-secondary" aria-hidden="true">
          <span class="routine-column-plan">计划时间</span><span class="routine-column-event">作息事件</span><span class="routine-column-actual">实际时间</span>
        </div>
      </div>
      <section v-if="showStats" class="routine-stats-view mt-3 mb-4 w-full rounded-card border border-white bg-canvas p-3 sm:mt-4 sm:p-4" aria-labelledby="routine-stats-title">
        <h2 id="routine-stats-title" ref="statsHeading" class="sr-only" tabindex="-1">作息统计</h2>
        <header class="routine-stats-panel-header flex flex-wrap items-center justify-between gap-2">
          <h3 class="m-0 text-[13.5px] font-semibold text-ink">{{ statsPeriods[statsPeriod].chartTitle }}</h3>
          <span class="routine-stats-date-range text-xs text-ink-muted tabular-nums">{{ statsDateRange }}</span>
        </header>
        <ul
          class="routine-stats-chart relative mt-3 h-48 grid rounded-inner bg-surface px-1 pt-6 sm:h-60 sm:px-3"
          :class="{ 'is-dense': statsPeriod === 'month' || statsPeriod === 'year' }"
          :style="{ '--routine-chart-columns': statsSeries.length }"
          role="list"
        >
          <li
            class="relative grid min-w-0 text-center"
            v-for="bucket in statsSeries"
            :key="bucket.start"
            :style="{ '--routine-bar-height': `${((bucket.count ?? 0) / statsScaleMax) * 100}%` }"
          >
            <div class="routine-stats-bar-slot relative flex items-end justify-center" aria-hidden="true">
              <span v-if="bucket.count" class="routine-stats-bar w-3/5 max-w-10 rounded-t-full bg-accent" />
              <span class="routine-stats-bar-value absolute text-ink-secondary">{{ bucket.count ?? '—' }}</span>
            </div>
            <span class="routine-stats-chart-label self-end whitespace-nowrap text-ink-muted" aria-hidden="true">{{ bucket.label }}</span>
            <span class="sr-only">{{ formatDateRange(bucket.start, bucket.end) }}，{{ bucket.count === null ? '暂无记录' : `完成 ${bucket.count} 项` }}</span>
          </li>
        </ul>
      </section>

      <RoutineDayFeed v-else ref="feed" :initial-date="readingDate" :first-date="firstDate" :today="today" :header="stickyHeader" v-slot="{ date }">
        <RoutineDayRecord v-if="date === today || recordedDates.has(date)" :date="date" :plans="plans" :recorded="recordedDates.has(date)" />
        <div v-else class="routine-blank-day min-h-12"><span class="sr-only">当天暂无打卡记录</span></div>
      </RoutineDayFeed>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, ChartNoAxesColumnIncreasing } from 'lucide-vue-next'
import RoutineDayFeed from '~/components/RoutineDayFeed.vue'

import { siteConfig } from '~/utils/content'

useSeoMeta({
  title: `作息打卡 · ${siteConfig.name}`,
  description: siteConfig.pageSeoDescriptions?.routine ?? '按事件对照每日作息，左侧是计划时间，中间是事件，右侧是实际时间。'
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

<style>
/* 作息打卡：中心事件与左右时间保持同一行对照。 */

/* 沿用站点的左右留白，只去掉会导致吸顶位移的上边距。 */

.blog-content:has(> .routine-page) {
  padding-block-start: 0;
}

.routine-page {
  --routine-sticky-offset: 0px;
  scroll-margin-block-start: var(--routine-sticky-offset);
}

.routine-sticky-head {
  inset-block-start: var(--routine-sticky-offset);
}

.routine-topbar {
  grid-template-columns: minmax(0, 1fr) auto;
}

.routine-date-tabs {
  background-color: var(--ui-bar-bg);
}

.routine-date-tab:has(:checked) {
  box-shadow: var(--ui-shadow-control);
}

.routine-axis-stage {
  --routine-time-width: clamp(3.25rem, 22%, 9rem);
  --routine-plan-tone: #7fa8fb;
  --routine-actual-tone: #66c8b8;
}

:root[data-theme='light'] .routine-axis-stage {
  --routine-plan-tone: #3464bc;
  --routine-actual-tone: #167568;
}

.routine-column-plan {
  --routine-column-tone: var(--routine-plan-tone);
}

.routine-column-event {
  --routine-column-tone: var(--ui-accent);
}

.routine-column-actual {
  --routine-column-tone: var(--routine-actual-tone);
}

.routine-axis-header,
  .routine-axis-row {
  grid-template-columns: var(--routine-time-width) minmax(0, 1fr) var(--routine-time-width);
}

.routine-axis-header {
  background-color: var(--ui-bar-bg);
}

.routine-axis-header > span {
  color: color-mix(in srgb, var(--routine-column-tone) 62%, var(--ui-ink));
}

/* 顶栏和记录行共用渐变虚线；背景不透明的控件和信息框遮住经过文字的部分。 */

.routine-topbar::before,
  .routine-axis-row::before {
  content: '';
  pointer-events: none;
  height: 1px;
  opacity: 55%;
  background-image: linear-gradient(90deg, var(--routine-plan-tone), var(--ui-accent), var(--routine-actual-tone));
  mask-image: repeating-linear-gradient(90deg, #000 0 4px, transparent 4px 7px);
}

.routine-topbar::before {
  grid-column: 1 / -1;
  grid-row-start: 1;
  margin-inline: 1rem;
  align-self: center;
}

.routine-axis-row::before {
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  inset-inline: calc(var(--routine-time-width) / 2);
}

:root[data-theme='light'] .routine-stats-view {
  /* 白色描边在白底上需要一层对比色，外描边不占用布局空间。 */
  outline: 1px solid color-mix(in srgb, var(--ui-border-strong) 88%, var(--ui-ink));
}

.routine-stats-chart {
  --routine-chart-label-height: 1.5rem;
  --routine-chart-bottom-padding: 0.5rem;
  --routine-chart-guide: color-mix(in srgb, var(--ui-border-strong) 75%, var(--ui-surface-subtle));
  grid-template-columns: repeat(var(--routine-chart-columns), minmax(0, 1fr));
  padding-block-end: var(--routine-chart-bottom-padding);
}

.routine-stats-chart::before {
  content: '';
  pointer-events: none;
  position: absolute;
  inset-inline: 0.25rem;
  top: 1.5rem;
  border-bottom-style: solid;
  border-bottom-width: 1px;
  /* 底线扣除灰底内边距和横轴标签高度，与柱底对齐。 */
  inset-block-end: calc(var(--routine-chart-bottom-padding) + var(--routine-chart-label-height));
  border-color: var(--routine-chart-guide);
  background-image: repeating-linear-gradient(to top, transparent 0 calc(25% - 1px), var(--routine-chart-guide) calc(25% - 1px) 25%);
}

@media (width >= 40rem) {
  .routine-stats-chart::before {
    inset-inline: 0.75rem;
  }
}

.routine-stats-chart li {
  grid-template-rows: minmax(0, 1fr) var(--routine-chart-label-height);
}

.routine-stats-bar {
  height: var(--routine-bar-height);
}

.routine-stats-bar-value {
  font-size: 0.75rem;
  line-height: 1rem;
  font-variant-numeric: tabular-nums;
  inset-block-end: calc(var(--routine-bar-height) + 0.25rem);
}

.routine-stats-chart-label {
  font-size: 0.75rem;
  line-height: 1rem;
}

@media (width < 52rem) {
  .routine-page {
    /* 手机用整页滚动，吸顶栏留在站点顶栏和内容卡片上边框下方。 */
    --routine-sticky-offset: 53px;
  }
}

@container blog-content (width >= 40rem) {
  .routine-topbar {
    grid-template-columns: minmax(0, 1fr) minmax(0, 20rem) minmax(0, 1fr);
  }
}

@container blog-content (width < 32rem) {
  .routine-stats-chart.is-dense :is(.routine-stats-chart-label, .routine-stats-bar-value) {
    font-size: 10px;
    letter-spacing: var(--tracking-tight, -0.025em);
  }
}
</style>
