import { beijingTime, hourSeconds, readVisitHistory, uptimeAt, visitTrend, type VisitSample } from '~/utils/visitHistory'

export function useSiteMetrics() {
  const { siteConfig } = useBlogContent()
  const { siteCounts } = useContentMetrics()
  const launchedAt = Date.parse(useRuntimeConfig().public.siteLaunchedAt) / 1000
  const launchTime = Number.isFinite(launchedAt) ? beijingTime(launchedAt) : null
  const now = shallowRef<number>()
  const uptime = computed(() => now.value !== undefined && launchTime ? uptimeAt(launchedAt, now.value) : null)
  const samples = shallowRef<VisitSample[]>([])
  const loading = ref(true)
  const latest = computed(() => samples.value.at(-1))
  const counts = computed(() => {
    const live = siteCounts.value
    const sample = latest.value
    return sample && sample.at > live.at ? sample : live
  })
  const current = computed<VisitSample | null>(() => {
    const { at, views, visitors } = counts.value
    return views === null || visitors === null ? null : { at, views, visitors }
  })

  // 时钟每秒更新，图表仅在跨小时或拿到新的全站数据时重算。
  const hour = computed(() => Math.floor((now.value ?? 0) / hourSeconds) * hourSeconds)
  const daily = computed(() => visitTrend(samples.value, current.value, hour.value, 'day'))
  const hourly = computed(() => visitTrend(samples.value, current.value, hour.value, 'hour'))
  const firstToday = computed(() => {
    const first = samples.value[0]
    return first && beijingTime(first.at).slice(0, 10) === beijingTime(hour.value).slice(0, 10)
      ? beijingTime(first.at).slice(11) : null
  })

  let timer: ReturnType<typeof setInterval> | undefined
  let request: AbortController | undefined
  async function loadHistory() {
    if (import.meta.dev) {
      loading.value = false
      return
    }
    request?.abort()
    const controller = new AbortController()
    request = controller
    const timeout = setTimeout(() => controller.abort(), 5000)
    try {
      const result = await fetch('/_metrics/visits.json', { cache: 'no-store', signal: controller.signal })
      if (!result.ok) return
      const data = readVisitHistory(await result.json(), new URL(siteConfig.value.siteUrl).hostname)
      if (!controller.signal.aborted && data.length) samples.value = data
    }
    catch {
      // 静态预览、首次采样或网络异常时保留已知记录，缺失区间不补零。
    }
    finally {
      clearTimeout(timeout)
      if (controller === request) loading.value = false
    }
  }

  // 整点后留出采集时间。首次启动若早于容器的第一个快照，下一分钟再读一次。
  function refreshSlot(time: number) {
    return Math.floor((time - 60) / hourSeconds)
  }

  function tick() {
    const seconds = Math.floor(Date.now() / 1000)
    const previous = now.value
    const retry = !latest.value && Math.floor((previous ?? 0) / 60) !== Math.floor(seconds / 60)
    if (previous === undefined || retry || refreshSlot(previous) !== refreshSlot(seconds)) void loadHistory()
    now.value = seconds
  }

  function startClock() {
    if (timer !== undefined) return
    tick()
    timer = setInterval(tick, 1000)
  }

  function stopClock() {
    clearInterval(timer)
    timer = undefined
    request?.abort()
    now.value = undefined
  }

  onMounted(startClock)
  onActivated(startClock)
  onDeactivated(stopClock)
  onBeforeUnmount(stopClock)

  return { counts, uptime, launchTime, daily, hourly, firstToday, loading }
}
