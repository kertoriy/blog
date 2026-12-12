<template>
  <div class="blog-stats-detail grid grid-cols-3 gap-4 @max-[920px]/blog-content:grid-cols-2 @max-[560px]/blog-content:grid-cols-1">
    <div
      v-for="(meta, key) in panelMeta"
      :key="key"
      class="blog-stat-card flex min-w-0 flex-col rounded-card border bg-canvas p-4 transition-[border-color,box-shadow] duration-200 ease-out"
    >
      <div class="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <h3 class="m-0 text-sm font-semibold text-ink">{{ t('chart.' + key) }}</h3>
        <span class="shrink-0 text-xs tabular-nums text-ink-muted">{{ meta }}</span>
      </div>
      <div class="relative mt-auto h-[clamp(10rem,19dvh,13rem)] w-full">
        <canvas
          :ref="el => bindCanvas(key, el)"
          class="block size-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          role="img"
          :tabindex="indicators[key] ? 0 : undefined"
          :aria-label="key === 'visits' ? t('chart.visitsLabel') : t('chart.' + key)"
          :aria-describedby="indicators[key] ? 'chart-tip-' + key : undefined"
          @keydown.left.prevent="stepIndicator(key, -1)"
          @keydown.right.prevent="stepIndicator(key, 1)"
        />
        <div
          v-if="indicators[key]"
          :id="'chart-tip-' + key"
          class="blog-chart-tip pointer-events-none absolute inset-0 select-none tabular-nums"
          :style="indicators[key].style"
        >
          <div v-if="indicators[key].share" class="blog-ring-tip absolute grid place-content-center text-center">
            <span class="sr-only">{{ indicators[key].label }}</span>
            <strong class="text-base font-semibold leading-tight text-ink">{{ indicators[key].share }}</strong>
            <span class="text-[11px] leading-tight text-ink-muted">{{ indicators[key].value }}</span>
          </div>
          <template v-else>
            <div class="blog-point-tip absolute flex w-max max-w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] leading-4">
              <span class="truncate text-ink-secondary">{{ indicators[key].label }}</span>
              <strong class="shrink-0 font-semibold text-accent-ink">{{ indicators[key].value }}</strong>
            </div>
            <i class="blog-point-caret absolute" aria-hidden="true" />
          </template>
        </div>
        <span v-if="!chartClass" class="absolute inset-0 grid place-items-center text-xs text-ink-muted">
          {{ t('home.chartLoading') }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ArcElement, Chart, ChartConfiguration, Plugin } from 'chart.js'
import { articles, siteArticleStats } from '~/utils/articles'
import { notes, noteTags } from '~/utils/content'

const props = defineProps<{ noteTotalWords: number }>()
const { t, n, locale } = useI18n()
const { friends } = useBlogContent()
const { theme } = useTheme()

// 宽屏上排对比趋势和字数，下排按文库、碎碎念、友链的顺序展示构成。
const panelMeta = computed(() => ({
  visits: '7D',
  notesByDate: t('count.characters', { count: n(props.noteTotalWords) }),
  length: t('count.characters', { count: n(siteArticleStats.totalWords) }),
  library: t('count.articles', articles.length),
  notesByTag: t('count.notes', notes.length),
  friends: t('count.friends', friends.value.length)
}))

type PanelKey = keyof typeof panelMeta.value
const canvases = new Map<PanelKey, HTMLCanvasElement>()
const chartClass = shallowRef<typeof Chart>()

// 按统计维度绑定画布，避免依赖 v-for 模板引用数组的顺序。
function bindCanvas(key: PanelKey, el: unknown) {
  if (el instanceof HTMLCanvasElement) canvases.set(key, el)
  else canvases.delete(key)
}

const visitLabels = computed(() => {
  // 样本按周一至周日排列。固定 UTC 周一起点，避免时区使横轴错位。
  const weekday = new Intl.DateTimeFormat(locale.value, { weekday: 'short', timeZone: 'UTC' })
  return Array.from({ length: 7 }, (_, index) => weekday.format(Date.UTC(2024, 0, 1 + index)))
})
const visitValues = [312, 428, 386, 514, 492, 635, 588]

const noteTagDistribution = computed(() => {
  return noteTags
    .map(tag => ({
      name: t('notes.tags.' + tag),
      count: notes.filter(item => item.tag === tag).length
    }))
    .filter(item => item.count > 0)
})

const noteDateDistribution = computed(() => {
  const map = new Map<string, { count: number, words: number }>()
  for (const item of [...notes].reverse()) {
    const label = item.date.slice(5)
    const entry = map.get(label) ?? { count: 0, words: 0 }
    entry.count += 1
    entry.words += item.wordCount
    map.set(label, entry)
  }
  return Array.from(map.entries()).map(([date, stats]) => ({
    date,
    count: stats.count,
    words: stats.words
  }))
})

const friendGroupDistribution = computed(() => {
  const map = new Map<string, number>()
  for (const item of friends.value) {
    map.set(item.group, (map.get(item.group) ?? 0) + 1)
  }
  return Array.from(map.entries()).map(([name, count]) => ({ name, count }))
})

interface ChartIndicator {
  index: number
  label: string
  value: string
  share?: string
  style: Record<string, string>
}

// 指示器独立于 Chart.js 的临时悬浮状态，离开画布、重建主题或调整尺寸都保留最后选择。
const indicators = shallowReactive<Partial<Record<PanelKey, ChartIndicator>>>({})
const ringUnits = { library: 'articles', notesByTag: 'notes', friends: 'friends' } as const
type RingKey = keyof typeof ringUnits

function showIndicator(chart: Chart, key: PanelKey, index: number) {
  const element = chart.getDatasetMeta(0).data[index]
  const amount = Number(chart.data.datasets[0]?.data[index])
  if (!element || !Number.isFinite(amount)) {
    delete indicators[key]
    return
  }

  const label = String(chart.data.labels?.[index] ?? '')
  if (key === 'visits' || key === 'notesByDate' || key === 'length') {
    // 用动画结束时的逻辑像素定位，避免初次绘制时气泡停在坐标轴底部。
    const { x, y } = element.tooltipPosition(true)
    const row = key === 'notesByDate' ? noteDateDistribution.value[index] : undefined
    const value = row
      ? t('chart.noteRow', { notes: row.count, characters: n(row.words) })
      : t(key === 'visits' ? 'chart.viewCount' : 'count.characters', { count: n(amount) })
    indicators[key] = {
      index,
      label: key === 'length' ? articles[index]?.title ?? label : label,
      value,
      style: { '--x': `${x}px`, '--y': `${y}px`, '--width': `${chart.width}px` }
    }
    return
  }

  // 环形图的图例可隐藏分组。用实际弧度计算可见占比和指针方向，圆心不受图例换行影响。
  const arc = (element as ArcElement).getProps(['x', 'y', 'innerRadius', 'startAngle', 'endAngle'], true)
  const angle = (arc.startAngle + arc.endAngle) / 2
  indicators[key] = {
    index, label,
    value: t('count.' + ringUnits[key], amount),
    share: n((arc.endAngle - arc.startAngle) / (2 * Math.PI), { style: 'percent' }),
    style: {
      '--x': `${arc.x}px`, '--y': `${arc.y}px`,
      '--radius': `${arc.innerRadius}px`, '--angle': `${angle}rad`
    }
  }
}

function indicatorPlugin(key: PanelKey): Plugin {
  return {
    id: 'home-indicator',
    afterUpdate(chart) {
      const data = chart.data.datasets[0]?.data ?? []
      let index = indicators[key]?.index
      if (index === undefined || index >= data.length || !chart.getDataVisibility(index)) {
        // 文章按新到旧排列，访问样本与每日碎碎念按时间正序。环形图默认选最大的可见分组。
        if (key === 'length') index = 0
        else if (key === 'visits' || key === 'notesByDate') index = data.length - 1
        else {
          index = -1
          for (const [i, value] of data.entries()) {
            if (chart.getDataVisibility(i) && Number(value) > Number(data[index] ?? 0)) index = i
          }
        }
      }
      showIndicator(chart, key, index)
    },
    afterEvent(chart, { inChartArea, replay }) {
      // Chart.js 会在缩放时重放旧指针事件。只接受真实命中的新数据，空白区和移出不清除指示器。
      if (replay || !inChartArea) return
      const index = chart.getActiveElements()[0]?.index
      if (index !== undefined && index !== indicators[key]?.index && chart.getDataVisibility(index)) {
        showIndicator(chart, key, index)
      }
    }
  }
}

function stepIndicator(key: PanelKey, direction: number) {
  const canvas = canvases.get(key)
  const chart = canvas && chartClass.value?.getChart(canvas)
  const current = indicators[key]
  if (!chart || !current) return

  // 键盘操作和指针共用同一个选择，循环时跳过由图例隐藏的扇区。
  const count = chart.getDatasetMeta(0).data.length
  for (let step = 1; step <= count; step++) {
    const index = (current.index + direction * step + count) % count
    if (!chart.getDataVisibility(index)) continue
    showIndicator(chart, key, index)
    break
  }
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
    pointBorder: dark ? '#1f1b24' : '#ffffff',
    series: dark
      ? ['#9147ff', '#b98eff', '#7c6fa0', '#544b68']
      : ['#8238f5', '#a979ff', '#7f788f', '#c2bcd0']
  }
}

function createDoughnutConfig(
  items: { name: string, count: number }[],
  key: RingKey,
  p: ReturnType<typeof getChartStyle>
): ChartConfiguration<'doughnut'> {
  return {
    type: 'doughnut',
    plugins: [indicatorPlugin(key)],
    data: {
      labels: items.map(item => item.name),
      datasets: [
        {
          data: items.map(item => item.count),
          backgroundColor: items.map((_, idx) => p.series[idx % p.series.length]!),
          borderWidth: 0,
          hoverOffset: 4
        }
      ]
    },
    options: {
      ...p.options,
      cutout: '66%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: p.tick,
            boxWidth: 7,
            boxHeight: 7,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 10,
            font: { size: 11 }
          }
        },
        tooltip: { enabled: false }
      }
    }
  }
}

function createVisitConfig(el: HTMLCanvasElement, p: ReturnType<typeof getChartStyle>): ChartConfiguration<'line'> {
  const ctx = el.getContext('2d')
  let gradient: CanvasGradient | string = p.accentSoft
  if (ctx) {
    gradient = ctx.createLinearGradient(0, 0, 0, 210)
    gradient.addColorStop(0, p.accentSoft)
    gradient.addColorStop(1, p.accentFade)
  }

  return {
    type: 'line',
    plugins: [indicatorPlugin('visits')],
    data: {
      labels: visitLabels.value,
      datasets: [
        {
          label: t('chart.pageViews'),
          data: visitValues,
          borderColor: p.accent,
          backgroundColor: gradient,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 2.8,
          pointHoverRadius: 5,
          pointBackgroundColor: p.accent,
          pointBorderColor: p.pointBorder,
          pointBorderWidth: 1.5
        }
      ]
    },
    options: {
      ...p.options,
      layout: { padding: { top: 38 } },
      interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: p.tick, font: { size: 11 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: p.grid },
          border: { display: false },
          ticks: { color: p.tick, maxTicksLimit: 4, font: { size: 11 } }
        }
      }
    }
  }
}

function createBarConfig(source: 'notesByDate' | 'length', p: ReturnType<typeof getChartStyle>): ChartConfiguration<'bar'> {
  const byDate = source === 'notesByDate'
  const rows = noteDateDistribution.value
  return {
    type: 'bar',
    plugins: [indicatorPlugin(source)],
    data: {
      labels: byDate
        ? rows.map(item => item.date)
        : articles.map(item => item.title.length > 6 ? `${item.title.slice(0, 6)}…` : item.title),
      datasets: [
        {
          label: byDate ? t('chart.noteLength') : t('chart.articleLength'),
          data: byDate ? rows.map(item => item.words) : articles.map(item => item.wordCount),
          backgroundColor: p.accent,
          borderRadius: 999,
          borderSkipped: false,
          maxBarThickness: byDate ? 22 : 24
        }
      ]
    },
    options: {
      ...p.options,
      layout: { padding: { top: 38 } },
      interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: p.tick, font: { size: 10.5 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: p.grid },
          border: { display: false },
          ticks: { color: p.tick, maxTicksLimit: 4, font: { size: 10.5 } }
        }
      }
    }
  }
}

// 服务端先输出六张等高卡片，浏览器再加载绘图库，避免加载完成后把技术栈板块向下推。
onMounted(async () => {
  const {
    Chart, LineController, LineElement, PointElement, BarController, BarElement,
    DoughnutController, ArcElement, CategoryScale, LinearScale, Filler, Legend
  } = await import('chart.js')
  Chart.register(
    LineController, LineElement, PointElement, BarController, BarElement,
    DoughnutController, ArcElement, CategoryScale, LinearScale, Filler, Legend
  )
  chartClass.value = Chart
})

// 监听器随组件卸载而停止。即使用户在加载时离开首页，也不会在已移除的画布上绘图。
watch([chartClass, theme, locale], ([Chart], [previousChart], onCleanup) => {
  if (!Chart) return
  // 仅首次绘制播放入场动画，换肤和切换语言时直接呈现新图，避免六张图一起闪空。
  const p = getChartStyle(!previousChart && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const charts = Array.from(canvases, ([key, el]) => {
    switch (key) {
      case 'visits':
        return new Chart(el, createVisitConfig(el, p))
      case 'notesByDate':
      case 'length':
        return new Chart(el, createBarConfig(key, p))
      case 'library':
        return new Chart(el, createDoughnutConfig(siteArticleStats.categories, key, p))
      case 'notesByTag':
        return new Chart(el, createDoughnutConfig(noteTagDistribution.value, key, p))
      case 'friends':
        return new Chart(el, createDoughnutConfig(friendGroupDistribution.value, key, p))
    }
  })

  // 换肤、切换语言或离开首页时，先释放各自的画布及 Chart.js 尺寸监听器。
  onCleanup(() => charts.forEach(chart => chart.destroy()))
}, { flush: 'post' })
</script>

<style scoped>
.blog-chart-tip {
  --tip-bg: color-mix(in srgb, var(--ui-accent) 9%, var(--ui-canvas));
  --tip-border: color-mix(in srgb, var(--ui-accent) 22%, var(--ui-canvas));
}

/* 使用绘图区上方 38px 放置气泡。只做水平避让，避免矮柱的提示覆盖相邻高柱和纵轴刻度。 */
.blog-point-tip {
  background: var(--tip-bg);
  border: 1px solid var(--tip-border);
  box-shadow: var(--ui-shadow-control);
  transform: translateX(clamp(0px, var(--x) - 50%, var(--width) - 100%));
}

/* 虚线和箭头跟随真实坐标，在图表两端仍能对准选中点。 */
.blog-point-caret {
  top: 26px;
  height: max(0px, var(--y) - 36px);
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

/* 指针沿内圈移动，始终留出圆心给百分比和数量。 */
.blog-ring-tip {
  left: var(--x);
  top: var(--y);
  transform: translate(-50%, -50%);
  width: calc(2 * var(--radius));
  height: calc(2 * var(--radius));
}

.blog-ring-tip::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 7px;
  height: 10px;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  background: var(--ui-accent-ink);
  transform: translate(-50%, -50%) rotate(var(--angle)) translateX(calc(var(--radius) - 7px));
}

@media (prefers-reduced-motion: no-preference) {
  .blog-point-tip, .blog-point-caret, .blog-ring-tip::after {
    transition: transform 160ms ease-out, height 160ms ease-out;
  }
}
</style>
