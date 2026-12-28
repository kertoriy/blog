<template>
  <div class="blog-stats-detail grid grid-cols-3 gap-5 @max-[864px]/blog-content:grid-cols-1 @max-[680px]/blog-content:gap-4">
    <!-- 宽屏右栏与趋势图共享行高。收窄时把三张摘要卡放到图下，给日期轴留出空间。 -->
    <div class="blog-stats-grid col-start-3 row-start-1 grid min-w-0 grid-rows-3 gap-5 text-sm @max-[864px]/blog-content:col-span-full @max-[864px]/blog-content:row-start-2 @max-[864px]/blog-content:grid-cols-3 @max-[864px]/blog-content:grid-rows-none @max-[680px]/blog-content:grid-cols-2 @max-[680px]/blog-content:gap-4 @max-[680px]/blog-content:text-xs">
      <slot />
    </div>
    <div class="blog-stat-card col-span-2 row-start-1 flex min-w-0 flex-col rounded-card border bg-canvas p-6 transition-[border-color,box-shadow] duration-200 ease-out @max-[864px]/blog-content:col-span-full @max-[680px]/blog-content:p-4">
      <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h3 class="m-0 text-lg font-semibold text-ink @max-[680px]/blog-content:text-base">{{ t('chart.visits') }}</h3>
        <div class="trend-periods inline-flex items-center gap-1 p-1" role="group" :aria-label="t('chart.visits')">
          <button
            v-for="period in periods" :key="period" type="button"
            class="trend-period px-3 py-1.5" :aria-pressed="activePeriod === period"
            @click="selectedPeriod = period"
          >{{ t('chart.' + period) }}</button>
        </div>
      </div>
      <div class="trend-legend mt-2 mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span class="inline-flex items-center gap-1.5"><i class="trend-dot size-2" />{{ t('chart.pageViews') }}</span>
        <span class="inline-flex items-center gap-1.5"><i class="trend-dot is-visitors size-2" />{{ t('chart.newVisitors') }}</span>
        <span class="ml-auto">{{ t('chart.timezone') }}</span>
      </div>
      <!-- 画布脱离文档流，宽屏行高由右边三张卡片决定，避免画布固有宽高比反向撑高网格。 -->
      <div class="relative min-h-80 w-full flex-1 @max-[680px]/blog-content:min-h-60">
        <canvas
          ref="visitCanvas"
          class="absolute inset-0 block size-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          role="img"
          :tabindex="indicator ? 0 : undefined"
          :aria-label="t('chart.visitsLabel')"
          :aria-describedby="indicator ? 'chart-tip-visits' : undefined"
          @keydown.left.prevent="stepIndicator(-1)"
          @keydown.right.prevent="stepIndicator(1)"
        />
        <div
          v-if="indicator"
          id="chart-tip-visits"
          class="blog-chart-tip pointer-events-none absolute inset-0 select-none tabular-nums"
          :style="indicator.style"
        >
          <div class="blog-point-tip absolute flex w-max max-w-full flex-wrap items-center gap-x-2 px-2.5 py-1" aria-live="polite">
            <span>{{ indicator.label }}</span>
            <strong v-if="indicator.views">{{ indicator.views }}</strong>
            <strong v-if="indicator.visitors" class="is-visitors">{{ indicator.visitors }}</strong>
          </div>
          <i class="blog-point-caret absolute" aria-hidden="true" />
        </div>
        <span v-if="!indicator" class="trend-empty pointer-events-none absolute inset-0 grid place-items-center px-6">
          <span class="px-3 py-2">{{ t(loading || !chartClass ? 'home.chartLoading' : 'chart.noData') }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Chart, ChartConfiguration, Plugin } from 'chart.js'
import type { VisitBucket } from '~/utils/visitHistory'

const props = defineProps<{ daily: VisitBucket[], hourly: VisitBucket[], loading: boolean }>()
const { t, n, locale } = useI18n()
const { theme } = useTheme()

const periods = ['hourly', 'daily'] as const
const selectedPeriod = ref<typeof periods[number]>()
const hasData = (point: VisitBucket) => point.views !== null || point.visitors !== null
// 上线初期优先展示小时变化。手动切换后，后续采样不改变用户正在查看的时间范围。
const activePeriod = computed(() => {
  if (selectedPeriod.value) return selectedPeriod.value
  const days = props.daily.filter(hasData).length
  return days >= 3 || (days && !props.hourly.some(hasData)) ? 'daily' : 'hourly'
})
const buckets = computed(() => props[activePeriod.value])
const available = computed(() => buckets.value.flatMap((point, index) => hasData(point) ? [index] : []))
const visitCanvas = useTemplateRef<HTMLCanvasElement>('visitCanvas')
const chartClass = shallowRef<typeof Chart>()
let visitChart: Chart<'line'> | undefined

interface ChartIndicator {
  index: number
  label: string
  views: string
  visitors: string
  style: Record<string, string>
}

// 指示器独立于 Chart.js 的临时悬浮状态，离开画布、重建主题或调整尺寸都保留最后选择。
const indicator = shallowRef<ChartIndicator>()

function showIndicator(chart: Chart<'line'>, index: number | undefined) {
  const point = buckets.value[index ?? -1]
  if (index === undefined || !point || !hasData(point)) {
    indicator.value = undefined
    return
  }

  // 缺测值留空。两条曲线都有数据时，将指示箭头对准较高的点。
  const series = (point.views ?? -1) >= (point.visitors ?? -1) ? 0 : 1
  const element = chart.getDatasetMeta(series).data[index]
  if (!element) return
  const { x, y } = element.tooltipPosition(true)
  indicator.value = {
    index,
    label: point.label,
    views: point.views === null ? '' : t('chart.viewCount', { count: n(point.views) }, point.views),
    visitors: point.visitors === null ? '' : t('chart.visitorCount', { count: n(point.visitors) }, point.visitors),
    style: { '--x': `${x}px`, '--y': `${y}px`, '--width': `${chart.width}px` }
  }
}

const indicatorPlugin: Plugin<'line'> = {
  id: 'home-indicator',
  afterUpdate(chart) {
    showIndicator(chart, indicator.value?.index ?? available.value.at(-1))
  },
  afterEvent(chart, { inChartArea, replay }) {
    if (replay || !inChartArea) return
    const index = chart.getActiveElements()[0]?.index
    if (index !== undefined && index !== indicator.value?.index) showIndicator(chart, index)
  }
}

function stepIndicator(direction: number) {
  if (!visitChart || !indicator.value) return
  const indices = available.value
  const current = indices.indexOf(indicator.value.index)
  showIndicator(visitChart, indices[(current + direction + indices.length) % indices.length])
}

function getChartStyle(animate: boolean) {
  const dark = theme.value === 'dark'
  return {
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: animate ? { duration: 400 } : false as const
    },
    accent: dark ? '#9147ff' : '#8238f5',
    visitors: dark ? '#56dacc' : '#087f79',
    accentSoft: dark ? 'rgba(145, 71, 255, 0.24)' : 'rgba(130, 56, 245, 0.16)',
    accentFade: dark ? 'rgba(145, 71, 255, 0.01)' : 'rgba(130, 56, 245, 0.01)',
    grid: dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)',
    tick: dark ? '#928d9a' : '#756e82',
    pointBorder: dark ? '#1f1b24' : '#ffffff'
  }
}

function createVisitConfig(p: ReturnType<typeof getChartStyle>): ChartConfiguration<'line'> {
  return {
    type: 'line',
    plugins: [indicatorPlugin],
    data: {
      labels: buckets.value.map(point => point.label),
      datasets: [
        {
          label: t('chart.pageViews'),
          data: buckets.value.map(point => point.views),
          borderColor: p.accent,
          backgroundColor: ({ chart }) => {
            if (!chart.chartArea) return p.accentSoft
            const { top, bottom } = chart.chartArea
            const gradient = chart.ctx.createLinearGradient(0, top, 0, bottom)
            gradient.addColorStop(0, p.accentSoft)
            gradient.addColorStop(1, p.accentFade)
            return gradient
          },
          borderWidth: 2.5,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: p.accent
        },
        {
          label: t('chart.newVisitors'),
          data: buckets.value.map(point => point.visitors),
          borderColor: p.visitors,
          pointBackgroundColor: p.visitors,
          borderWidth: 2,
          pointRadius: 3,
          borderDash: [5, 3],
          fill: false,
          order: -1
        }
      ]
    },
    options: {
      ...p.options,
      layout: { padding: { top: 56 } },
      // 缺少快照的时段必须断开，不能将缺测解释为 0 或跨过缺口插值。
      spanGaps: false,
      elements: {
        line: { cubicInterpolationMode: 'monotone' },
        point: { hoverRadius: 6, borderColor: p.pointBorder, borderWidth: 1.5 }
      },
      interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          // 自动跳过刻度可能隐藏今天。按可用宽度均匀取样，保留首尾时间和全部可选数据点。
          afterBuildTicks(scale) {
            const { ticks, width } = scale
            const intervals = Math.max(1, Math.min(9, Math.floor(width / 64)))
            if (ticks.length <= intervals + 1) return
            scale.ticks = Array.from({ length: intervals + 1 }, (_, i) => ticks[Math.round(i * (ticks.length - 1) / intervals)]!)
          },
          ticks: { color: p.tick, maxRotation: 0, autoSkip: false, font: { size: 13 } }
        },
        y: {
          beginAtZero: true,
          suggestedMax: 4,
          grid: { color: p.grid },
          border: { display: false },
          ticks: { color: p.tick, precision: 0, maxTicksLimit: 6, font: { size: 13 } }
        }
      }
    }
  }
}

// 先预留卡片高度，再在浏览器加载趋势图，避免异步绘制挤动后面的技术栈。
onMounted(async () => {
  const {
    Chart, LineController, LineElement, PointElement,
    CategoryScale, LinearScale, Filler
  } = await import('chart.js')
  Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler)
  chartClass.value = Chart
})

// 监听器随组件卸载而停止。即使用户在加载时离开首页，也不会在已移除的画布上绘图。
watch([chartClass, theme, locale], ([Chart], [previousChart], onCleanup) => {
  if (!Chart || !visitCanvas.value) return
  // 仅首次绘制播放入场动画，换肤和切换语言时保持已选中的数据点。
  const p = getChartStyle(!previousChart && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  visitChart = new Chart(visitCanvas.value, createVisitConfig(p))
  onCleanup(() => {
    visitChart?.destroy()
    visitChart = undefined
  })
}, { flush: 'post' })

// 切换时段或整点刷新时复用图表，避免重复挂载画布和事件监听。
watch(buckets, points => {
  if (!visitChart) return
  visitChart.data.labels = points.map(point => point.label)
  visitChart.data.datasets[0]!.data = points.map(point => point.views)
  visitChart.data.datasets[1]!.data = points.map(point => point.visitors)
  indicator.value = undefined
  visitChart.update('none')
}, { flush: 'post' })
</script>

<style scoped>
@reference "../assets/css/main.css";

.blog-stats-detail {
  --trend-visitors: light-dark(#087f79, #56dacc);
}

.trend-periods {
  @apply rounded-full bg-surface;
}

.trend-period {
  @apply cursor-pointer rounded-full text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-accent;
}

.trend-period[aria-pressed="true"] {
  @apply bg-canvas text-accent-ink;
  box-shadow: var(--ui-shadow-control);
}

.trend-legend, .trend-empty {
  @apply text-xs text-ink-muted;
}

.trend-empty {
  @apply text-center;
}

.trend-empty span {
  @apply rounded-lg bg-canvas;
}

.trend-dot {
  @apply rounded-full bg-accent;
}

.trend-dot.is-visitors {
  background-color: var(--trend-visitors);
}

.blog-chart-tip {
  isolation: isolate;
  --tip-bg: color-mix(in srgb, var(--ui-accent) 9%, var(--ui-canvas));
  --tip-border: color-mix(in srgb, var(--ui-accent) 22%, var(--ui-canvas));
}

/* 首尾时间的提示向内避让，窄屏时允许两行显示。 */
.blog-point-tip {
  @apply rounded-lg text-xs leading-5 text-ink-secondary;
  background: var(--tip-bg);
  border: 1px solid var(--tip-border);
  box-shadow: var(--ui-shadow-control);
  transform: translateX(clamp(0px, var(--x) - 50%, var(--width) - 100%));
}

.blog-point-tip strong {
  @apply font-semibold text-accent-ink;
}

.blog-point-tip .is-visitors {
  color: var(--trend-visitors);
}

/* 虚线和箭头跟随真实坐标，在图表两端仍能对准选中点。 */
.blog-point-caret {
  top: 32px;
  height: max(0px, var(--y) - 44px);
  z-index: -1;
  border-left: 1px dashed color-mix(in srgb, var(--ui-accent) 45%, transparent);
  transform: translateX(var(--x));
}

.blog-point-caret::after {
  content: '';
  position: absolute;
  left: -5px;
  top: 100%;
  width: 9px;
  height: 6px;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  background: var(--ui-accent-ink);
}

@media (prefers-reduced-motion: no-preference) {
  .blog-point-tip, .blog-point-caret {
    transition: transform 160ms ease-out, height 160ms ease-out;
  }
}
</style>
