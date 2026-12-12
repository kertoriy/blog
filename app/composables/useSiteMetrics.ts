export interface UptimeSnapshot {
  days: number
  hours: number
  minutes: number
  seconds: number
}

const historyKey = 'ker-blog-daily-views'
const windowDays = 30

// 先取本地年月日，再用 UTC 做日历加减，避免夏令时切换导致日期重复或缺失。
function calendarDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}

function readHistory() {
  const counts: Record<string, number> = {}
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey) ?? '{}')
    for (const [date, count] of Object.entries(stored)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0) {
        counts[date] = count
      }
    }
  }
  catch {
    // 旧版没有每日记录，损坏或不可读的历史也不能从累计值反推。
  }
  return counts
}

function recentViews(end: number, counts: Record<string, number>) {
  // 窗口包含今天和前 29 天，旧版没有明细的日期与未访问日统一记为 0。
  return Array.from({ length: windowDays }, (_, i) => {
    const date = new Date(end - (windowDays - 1 - i) * 86400000).toISOString().slice(0, 10)
    return { date, count: counts[date] ?? 0 }
  })
}

export function useSiteMetrics() {
  const { siteConfig } = useBlogContent()
  const now = shallowRef<Date>()
  const ready = computed(() => !!now.value)
  let timer: ReturnType<typeof setInterval> | undefined
  // 两种语言共用当前浏览器的增量，基数取自各自的站点配置，切换语言不重复计数。
  const localViews = useState('ker-site-local-views', () => 0)
  const localVisitors = useState('ker-site-local-visitors', () => 0)
  const views = computed(() => siteConfig.value.baseViews + localViews.value)
  const visitors = computed(() => siteConfig.value.baseVisitors + localVisitors.value)
  const history = useState<Record<string, number>>('ker-site-daily-views', () => ({}))
  const counted = useState('ker-site-view-counted', () => false)
  // 秒钟跳动时日期值不变，只有跨日或访问记录变化才重新计算图表。
  const today = computed(() => now.value && calendarDay(now.value))
  const dailyViews = computed(() => today.value === undefined ? [] : recentViews(today.value, history.value))
  // 日均与趋势来自同一段本地明细，不能把累计访问的预设基数分摊到最近 30 天。
  const recentTotal = computed(() => dailyViews.value.reduce((sum, day) => sum + day.count, 0))
  const dailyAverage = computed(() => recentTotal.value / windowDays)

  const uptime = computed<UptimeSnapshot>(() => {
    const start = new Date(siteConfig.value.launchedAt).getTime()
    const diffSec = Math.max(0, Math.floor(((now.value?.getTime() ?? start) - start) / 1000))
    const days = Math.floor(diffSec / 86400)
    const hours = Math.floor((diffSec % 86400) / 3600)
    const minutes = Math.floor((diffSec % 3600) / 60)
    const seconds = diffSec % 60
    return { days, hours, minutes, seconds }
  })

  function recordVisit(day: number) {
    // 只持久化窗口内有访问的日期，避免本地历史无限增长。
    const counts = readHistory()
    const key = new Date(day).toISOString().slice(0, 10)
    counts[key] = (counts[key] ?? 0) + 1
    const recent: Record<string, number> = {}
    for (const entry of recentViews(day, counts)) {
      if (entry.count > 0) recent[entry.date] = entry.count
    }
    history.value = recent

    localViews.value = 1
    localVisitors.value = 1
    try {
      const viewKey = 'ker-blog-local-views'
      const prevViews = Number(localStorage.getItem(viewKey))
      if (Number.isSafeInteger(prevViews) && prevViews >= 0) localViews.value += prevViews
      localStorage.setItem(viewKey, String(localViews.value))
      localStorage.setItem(historyKey, JSON.stringify(recent))
      localStorage.setItem('ker-blog-local-visitor', '1')
    }
    catch {
      // 存储被禁用时仍展示本次访问，只在当前页面会话中有效。
    }
  }

  function startClock() {
    if (timer !== undefined) return
    now.value = new Date()
    timer = setInterval(() => { now.value = new Date() }, 1000)
  }

  function stopClock() {
    clearInterval(timer)
    timer = undefined
  }

  // 预渲染时不读取客户端时区。缓存页恢复时只校准时钟，不补记一次访问。
  onMounted(() => {
    startClock()
    if (!counted.value && today.value !== undefined) {
      counted.value = true
      recordVisit(today.value)
    }
  })
  onActivated(startClock)
  onDeactivated(stopClock)
  onBeforeUnmount(stopClock)

  return {
    uptime, views, visitors, ready, now, dailyViews, dailyAverage, recentTotal
  }
}
