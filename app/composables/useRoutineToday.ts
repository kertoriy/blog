import { onBeforeUnmount, onMounted, ref } from 'vue'

const calendar = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Shanghai' })

export function routineToday() {
  return calendar.format(new Date())
}

export function useRoutineToday(initialDate = routineToday()) {
  const today = ref(initialDate)
  let timer: ReturnType<typeof setTimeout>

  function sync() {
    clearTimeout(timer)
    today.value = routineToday()
    // 静态博客可能在前一天构建。挂载、回到前台和北京时间零点都重新核对日期。
    const nextMidnight = Date.parse(today.value + 'T00:00:00+08:00') + 86_400_000
    timer = setTimeout(sync, Math.max(1, nextMidnight - Date.now()))
  }
  onMounted(() => {
    sync()
    document.addEventListener('visibilitychange', sync)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', sync)
  })
  return today
}
