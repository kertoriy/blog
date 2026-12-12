<template>
  <div class="blog-stats-detail grid grid-cols-3 gap-5 @max-[864px]/blog-content:grid-cols-1 @max-[680px]/blog-content:gap-4">
    <!-- 宽屏右栏与趋势图共享行高。收窄时把三张摘要卡放到图下，给日期轴留出空间。 -->
    <div class="blog-stats-grid col-start-3 row-start-1 grid min-w-0 grid-rows-3 gap-5 text-sm @max-[864px]/blog-content:col-span-full @max-[864px]/blog-content:row-start-2 @max-[864px]/blog-content:grid-cols-3 @max-[864px]/blog-content:grid-rows-none @max-[680px]/blog-content:grid-cols-2 @max-[680px]/blog-content:gap-4 @max-[680px]/blog-content:text-xs">
      <slot />
    </div>
    <div class="blog-stat-card col-span-2 row-start-1 flex min-w-0 flex-col rounded-card border bg-canvas p-6 transition-[border-color,box-shadow] duration-200 ease-out @max-[864px]/blog-content:col-span-full @max-[680px]/blog-content:p-4">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 class="m-0 text-lg font-semibold text-ink @max-[680px]/blog-content:text-base">{{ t('chart.visits') }}</h3>
        <span class="text-sm tabular-nums text-ink-muted @max-[680px]/blog-content:text-xs">{{ visitRange }}</span>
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
          <div class="blog-point-tip absolute flex w-max max-w-full items-center gap-2 rounded-lg px-3 py-1 text-sm leading-5 @max-[680px]/blog-content:text-xs @max-[680px]/blog-content:leading-5">
            <span class="truncate text-ink-secondary">{{ indicator.label }}</span>
            <strong class="shrink-0 font-semibold text-accent-ink">{{ indicator.value }}</strong>
          </div>
          <i class="blog-point-caret absolute" aria-hidden="true" />
        </div>
        <span v-if="!chartClass" class="absolute inset-0 grid place-items-center text-xs text-ink-muted">
          {{ t('home.chartLoading') }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Chart, ChartConfiguration, Plugin } from 'chart.js'

const props = defineProps<{ dailyViews: { date: string, count: number }[] }>()
const { t, n, locale } = useI18n()
const { theme } = useTheme()

// 日期已经按浏览器本地日历生成，直接截取月日，避免字符串再转时区导致错位。
const visitLabels = computed(() => props.dailyViews.map(day => day.date.slice(5)))
const visitRange = computed(() => visitLabels.value.length
  ? t('chart.localRange', { start: visitLabels.value[0], end: visitLabels.value.at(-1) })
  : '—')
const visitCanvas = useTemplateRef<HTMLCanvasElement>('visitCanvas')
const chartClass = shallowRef<typeof Chart>()
let visitChart: Chart<'line'> | undefined

interface ChartIndicator {
  index: number
  label: string
  value: string
  style: Record<string, string>
}

// 指示器独立于 Chart.js 的临时悬浮状态，离开画布、重建主题或调整尺寸都保留最后选择。
const indicator = shallowRef<ChartIndicator>()

function showIndicator(chart: Chart<'line'>, index: number) {
  const element = chart.getDatasetMeta(0).data[index]
  const amount = Number(chart.data.datasets[0]?.data[index])
  if (!element || !Number.isFinite(amount)) {
    indicator.value = undefined
    return
  }

  // 用动画结束时的逻辑像素定位，避免初次绘制时气泡停在坐标轴底部。
  const { x, y } = element.tooltipPosition(true)
  indicator.value = {
    index,
    label: String(chart.data.labels?.[index] ?? ''),
    value: t('chart.viewCount', { count: n(amount) }, amount),
    style: { '--x': `${x}px`, '--y': `${y}px`, '--width': `${chart.width}px` }
  }
}

const indicatorPlugin: Plugin<'line'> = {
  id: 'home-indicator',
  afterUpdate(chart) {
    const last = chart.getDatasetMeta(0).data.length - 1
    showIndicator(chart, Math.min(indicator.value?.index ?? last, last))
  },
  afterEvent(chart, { inChartArea, replay }) {
    // 忽略缩放时重放的指针事件，让选中的日期在调整窗口后仍然可见。
    if (replay || !inChartArea) return
    const index = chart.getActiveElements()[0]?.index
    if (index !== undefined && index !== indicator.value?.index) {
      showIndicator(chart, index)
    }
  }
}

function stepIndicator(direction: number) {
  if (!visitChart || !indicator.value) return
  const count = visitChart.getDatasetMeta(0).data.length
  showIndicator(visitChart, (indicator.value.index + direction + count) % count)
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
      labels: visitLabels.value,
      datasets: [
        {
          label: t('chart.pageViews'),
          data: props.dailyViews.map(day => day.count),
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
          // 连续零值和突增之间使用单调插值，避免曲线画出负访问量。
          cubicInterpolationMode: 'monotone',
          pointRadius: 3.5,
          pointHoverRadius: 6,
          pointBackgroundColor: p.accent,
          pointBorderColor: p.pointBorder,
          pointBorderWidth: 1.5
        }
      ]
    },
    options: {
      ...p.options,
      layout: { padding: { top: 44 } },
      interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          // 自动跳过刻度可能隐藏今天。按可用宽度均匀取样，保留首尾日期和全部 30 个可选数据点。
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

// 跨过本地午夜时平移访问窗口，指示器默认指向新的一天。
watch(() => props.dailyViews, days => {
  if (!visitChart) return
  visitChart.data.labels = visitLabels.value
  visitChart.data.datasets[0]!.data = days.map(day => day.count)
  indicator.value = undefined
  visitChart.update('none')
}, { flush: 'post' })
</script>

<style scoped>
.blog-chart-tip {
  --tip-bg: color-mix(in srgb, var(--ui-accent) 9%, var(--ui-canvas));
  --tip-border: color-mix(in srgb, var(--ui-accent) 22%, var(--ui-canvas));
}

/* 绘图区上方预留 44px 给气泡与箭头，首尾日期的提示向内避让。 */
.blog-point-tip {
  background: var(--tip-bg);
  border: 1px solid var(--tip-border);
  box-shadow: var(--ui-shadow-control);
  transform: translateX(clamp(0px, var(--x) - 50%, var(--width) - 100%));
}

/* 虚线和箭头跟随真实坐标，在图表两端仍能对准选中点。 */
.blog-point-caret {
  top: 30px;
  height: max(0px, var(--y) - 42px);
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
