import { sheetPagePath } from '~/utils/sheetScroll'

const MIN_LOADING_DURATION = 240

export function useContentLoading() {
  const route = useRoute()
  const router = useRouter()
  const contentLoading = ref(true)

  let loadingStartedAt = 0
  let loadingHideTimer: ReturnType<typeof setTimeout> | undefined
  let removeBeforeEach: (() => void) | undefined
  let removeAfterEach: (() => void) | undefined
  let removeOnError: (() => void) | undefined

  function clearHideTimer() {
    if (!loadingHideTimer) return
    clearTimeout(loadingHideTimer)
    loadingHideTimer = undefined
  }

  function startContentLoading() {
    clearHideTimer()
    loadingStartedAt = performance.now()
    contentLoading.value = true
  }

  function finishContentLoading() {
    if (!contentLoading.value) return

    const elapsed = loadingStartedAt ? performance.now() - loadingStartedAt : 0
    const remaining = Math.max(0, MIN_LOADING_DURATION - elapsed)

    // 重复结束请求只保留最后一次定时，避免旧定时器提前收起遮罩。
    clearHideTimer()
    loadingHideTimer = setTimeout(() => {
      contentLoading.value = false
      loadingHideTimer = undefined
    }, remaining)
  }

  onMounted(() => {
    loadingStartedAt = performance.now()
    finishContentLoading()

    // 同一文库内切换卡片与归档只更新列表与统计，避免加载遮罩闪过搜索框。
    removeBeforeEach = router.beforeEach((to, from) => {
      if (sheetPagePath(to) === sheetPagePath(from)) return
      startContentLoading()
    })
    removeAfterEach = router.afterEach(() => {
      finishContentLoading()
    })
    removeOnError = router.onError(() => {
      finishContentLoading()
    })
  })

  onBeforeUnmount(() => {
    removeBeforeEach?.()
    removeAfterEach?.()
    removeOnError?.()
    clearHideTimer()
  })

  return { contentLoading: readonly(contentLoading) }
}
