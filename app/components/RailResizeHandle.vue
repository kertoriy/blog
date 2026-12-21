<template>
  <div
    ref="handle" role="separator" tabindex="0" aria-orientation="vertical"
    :aria-label="t('editor.resizeRail')" :aria-valuenow="value" :aria-valuemin="min" :aria-valuemax="max"
    class="rail-resize-handle group absolute inset-y-0 -start-2 z-20 grid w-2 cursor-col-resize touch-none place-items-center select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    @pointerdown="start" @pointermove="move" @pointerup="stop" @pointercancel="stop" @lostpointercapture="stop"
    @keydown="onKey" @dblclick="ratio = null"
  >
    <span class="h-12 w-0.75 rounded-full bg-accent opacity-0 transition-opacity group-hover:opacity-65 group-focus-visible:opacity-65 group-active:opacity-65" />
  </div>
</template>

<script setup lang="ts">
import { railLimits } from '~/utils/railWidth'

const { minRem = 15 } = defineProps<{ minRem?: number }>()
const ratio = defineModel<number | null>({ required: true })
const { t } = useI18n()
const handle = useTemplateRef<HTMLElement>('handle')
const value = ref(30)
const min = ref(0)
const max = ref(55)
let drag: { id: number, offset: number } | undefined

// 手柄直接放在右栏内，右栏的父元素横跨两栏。即使右栏通过 Teleport 挂载也使用实际布局宽度。
function measure() {
  const rail = handle.value?.parentElement
  const layout = rail?.parentElement
  if (!rail || !layout) return
  const total = layout.getBoundingClientRect().width
  const rect = rail.getBoundingClientRect()
  if (!total || !rect.width) return
  return { total, rect, ...railLimits(total, minRem) }
}

// 默认宽度和用户选择的比例都可能被 CSS 限制，读屏数值跟随实际尺寸。
onMounted(() => {
  const rail = handle.value?.parentElement
  if (!rail?.parentElement) return
  const observer = new ResizeObserver(() => {
    const size = measure()
    if (!size) return
    min.value = Math.round(size.min / size.total * 100)
    max.value = Math.round(size.max / size.total * 100)
    value.value = Math.round(size.rect.width / size.total * 100)
  })
  observer.observe(rail)
  observer.observe(rail.parentElement)
  onBeforeUnmount(() => observer.disconnect())
})

function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || drag || !handle.value) return
  const size = measure()
  if (!size) return
  event.preventDefault()
  // 保留按下位置与栏边的偏差，拖动首帧不跳动。捕获指针后移出窄缝仍可连续调整。
  drag = { id: event.pointerId, offset: size.rect.left - event.clientX }
  handle.value.setPointerCapture(event.pointerId)
}

function move(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const size = measure()
  if (size) resize(size, size.rect.right - event.clientX - drag.offset)
}

function stop(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = undefined
}

function onKey(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return
  event.preventDefault()
  if (event.key === 'Home') {
    ratio.value = null
    return
  }
  const size = measure()
  if (size) resize(size, size.rect.width + (event.key === 'ArrowLeft' ? 16 : -16))
}

function resize(size: NonNullable<ReturnType<typeof measure>>, width: number) {
  ratio.value = Math.max(size.min, Math.min(size.max, width)) / size.total * 100
}
</script>
