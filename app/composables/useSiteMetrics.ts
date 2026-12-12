export interface UptimeSnapshot {
  days: number
  hours: number
  minutes: number
  seconds: number
}

let metricsTimer: ReturnType<typeof setInterval> | undefined
let viewsCounted = false

export function useSiteMetrics() {
  const { siteConfig } = useBlogContent()
  const uptime = useState<UptimeSnapshot>('ker-site-uptime', () => ({ days: 0, hours: 0, minutes: 0, seconds: 0 }))
  // 两种语言共用当前浏览器的增量，基数取自各自的站点配置，切换语言不重复计数。
  const localViews = useState('ker-site-local-views', () => 0)
  const localVisitors = useState('ker-site-local-visitors', () => 0)
  const views = computed(() => siteConfig.value.baseViews + localViews.value)
  const visitors = computed(() => siteConfig.value.baseVisitors + localVisitors.value)
  const ready = useState<boolean>('ker-site-metrics-ready', () => false)

  function updateUptime() {
    const start = new Date(siteConfig.value.launchedAt).getTime()
    const diffSec = Math.max(0, Math.floor((Date.now() - start) / 1000))
    const days = Math.floor(diffSec / 86400)
    const hours = Math.floor((diffSec % 86400) / 3600)
    const minutes = Math.floor((diffSec % 3600) / 60)
    const seconds = diffSec % 60
    uptime.value = { days, hours, minutes, seconds }
  }

  onMounted(() => {
    updateUptime()
    ready.value = true

    if (!viewsCounted) {
      viewsCounted = true
      try {
        const viewKey = 'ker-blog-local-views'
        const visitorKey = 'ker-blog-local-visitor'
        const prevViews = Number(localStorage.getItem(viewKey) || '0')
        const nextViews = prevViews + 1
        localStorage.setItem(viewKey, String(nextViews))
        localViews.value = nextViews

        const isKnownVisitor = localStorage.getItem(visitorKey) === '1'
        if (!isKnownVisitor) {
          localStorage.setItem(visitorKey, '1')
        }
        localVisitors.value = 1
      }
      catch {
        // 隐私模式下忽略本地计数
      }
    }

    if (!metricsTimer) {
      metricsTimer = setInterval(updateUptime, 1000)
    }
  })

  return {
    uptime: readonly(uptime),
    views: readonly(views),
    visitors: readonly(visitors),
    ready: readonly(ready)
  }
}
