interface PerformanceMemory {
  usedJSHeapSize: number
  totalJSHeapSize: number
  jsHeapSizeLimit: number
}

interface ExtendedPerformance extends Performance {
  memory?: PerformanceMemory
}

interface ExtendedNavigator extends Navigator {
  deviceMemory?: number
}

export interface TelemetryItem {
  supported: boolean
  label: string
  detail: string
  value?: number
}

export interface BrowserTelemetry {
  fps: TelemetryItem
  memory: TelemetryItem
}

function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function useBrowserMemory() {
  const { t } = useI18n()
  const telemetry = ref<BrowserTelemetry>({
    fps: { supported: false, label: '', detail: '', value: 60 },
    memory: { supported: false, label: '', detail: '' }
  })

  let rafId = 0
  let intervalId: ReturnType<typeof setInterval> | undefined

  function sampleMemory(): TelemetryItem {
    if (!import.meta.client) {
      return { supported: false, label: '', detail: '' }
    }

    const perf = performance as ExtendedPerformance
    const nav = navigator as ExtendedNavigator
    const heap = perf.memory
    const deviceRam = nav.deviceMemory

    if (heap && heap.usedJSHeapSize > 0) {
      const usedMB = heap.usedJSHeapSize / (1024 * 1024)
      const used = `${usedMB.toFixed(1)} MB`
      const total = formatMB(heap.totalJSHeapSize)
      const limitGB = (heap.jsHeapSizeLimit / (1024 * 1024 * 1024)).toFixed(1)
      const deviceText = deviceRam ? ` · ${t('shell.deviceMemory', { ram: deviceRam })}` : ''

      return {
        supported: true,
        label: used,
        value: Number(usedMB.toFixed(1)),
        detail: t('shell.heap', { used, total, limit: limitGB }) + deviceText
      }
    }

    return {
      supported: false,
      label: '',
      detail: t('shell.noHeap')
    }
  }

  onMounted(() => {
    let frameCount = 0
    let windowStart = performance.now()
    let smoothFps = 60

    function tick() {
      frameCount++
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    const updateMetrics = () => {
      const now = performance.now()
      const elapsed = now - windowStart
      if (elapsed >= 250) {
        const rawFps = Math.min(240, (frameCount * 1000) / elapsed)
        smoothFps = Math.round(smoothFps * 0.35 + rawFps * 0.65)
        frameCount = 0
        windowStart = now
      }

      const fps = Math.max(1, smoothFps)
      const frameMs = (1000 / fps).toFixed(1)

      telemetry.value = {
        fps: {
          supported: true,
          label: `${fps} FPS`,
          value: fps,
          detail: t('shell.liveFps', { fps, ms: frameMs })
        },
        memory: sampleMemory()
      }
    }

    telemetry.value = {
      fps: {
        supported: true,
        label: '60 FPS',
        value: 60,
        detail: t('shell.sampling')
      },
      memory: sampleMemory()
    }

    intervalId = setInterval(updateMetrics, 700)
  })

  onBeforeUnmount(() => {
    if (rafId) cancelAnimationFrame(rafId)
    if (intervalId) clearInterval(intervalId)
  })

  const hasTelemetry = computed(() =>
    telemetry.value.fps.supported || telemetry.value.memory.supported
  )

  return {
    telemetry: readonly(telemetry),
    memory: computed(() => telemetry.value.memory),
    hasTelemetry
  }
}
