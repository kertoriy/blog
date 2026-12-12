<template>
  <!-- 全幅页面的悬浮栏不挤占封面。透明区域允许选中正文或点击下方卡片，只有控件接收点击。 -->
  <div
    v-if="$slots.default || (sourcePage && canEditSource)"
    v-show="!toolbarHost"
    ref="bar"
    :class="[
      $slots.reading ? 'relative' : ['sticky top-0 max-[52rem]:top-13', overlay ? 'h-0' : '-mx-5 -mt-5.5 max-[52rem]:-mx-3 max-[52rem]:-mt-4.5'],
      isFloating
        ? 'pointer-events-none z-30'
        : ['z-15 border-b bg-canvas/90 backdrop-blur-md transition-colors duration-150', stuck ? 'border-border' : 'border-transparent']
    ]"
  >
    <div class="relative flex items-center gap-2" :class="$slots.reading ? 'page-reading-controls flex-wrap' : 'page-filter-toolbar justify-between px-5 pt-5.5 pb-3 max-[52rem]:px-3 max-[52rem]:pt-3.5'">
      <DevOnly>
        <LocalSourceEditor v-if="sourcePage && canEditSource" ref="sourceEditor" v-model:month="sourceMonth" :page="sourcePage" />
      </DevOnly>
      <!-- 移动原有控件以保留分类选中态和标签滑块。右栏接管后整条空工具栏不再占位。 -->
      <Teleport v-if="sourcePage && canEditSource" :to="toolbarHost ?? 'body'" :disabled="!toolbarHost">
        <slot />
      </Teleport>
      <slot v-else />
      <slot v-if="!sourceEditor?.opened" name="reading" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SourcePage } from '#shared/pageSource'
import type LocalSourceEditor from './LocalSourceEditor.vue'

const props = defineProps<{ sourcePage?: SourcePage, filterKey?: string, overlay?: boolean, floating?: boolean }>()
const sourceMonth = defineModel<string>('sourceMonth')
// 编辑器需要给首行控件留出高度，只有全幅封面使用零占位的 overlay。
const isFloating = computed(() => props.floating || props.overlay || !!props.sourcePage)
const canEditSource = useLocalArticleAccess()
const sourceEditor = useTemplateRef<InstanceType<typeof LocalSourceEditor>>('sourceEditor')
defineExpose({ editing: computed(() => !!sourceEditor.value?.opened) })
const toolbarHost = computed(() => sourceEditor.value?.toolbarHost)
const bar = useTemplateRef<HTMLElement>('bar')
const stuck = ref(false)
let sheet: HTMLElement | null = null

// 桌面滚动内容卡片，手机滚动窗口。两处都监听，跨断点时不依赖初次挂载的视口大小。
function syncStuck() {
  stuck.value = (sheet?.scrollTop ?? 0) > 8 || window.scrollY > 8
}

function connect() {
  if (!bar.value || sheet) return
  sheet = document.querySelector<HTMLElement>('.blog-workspace > .blog-sheet')
  // 悬浮控件无需监听滚动来切换分隔线，但切换分类时仍要用到当前滚动容器。
  if (isFloating.value) return
  sheet?.addEventListener('scroll', syncStuck, { passive: true })
  window.addEventListener('scroll', syncStuck, { passive: true })
  syncStuck()
}

function disconnect() {
  sheet?.removeEventListener('scroll', syncStuck)
  window.removeEventListener('scroll', syncStuck)
  sheet = null
}

// 只在切换分类时回到列表起点，从编辑器返回仍保留原来的阅读位置。
watch(() => props.filterKey, () => {
  if (!sheet) return
  sheet.scrollTop = 0
  if (window.scrollY) window.scrollTo(0, 0)
})

onMounted(connect)
onActivated(connect)
onDeactivated(disconnect)
onBeforeUnmount(disconnect)
</script>

<style>
/* 只模糊胶囊下方的内容。窄屏长分类在胶囊内横向滚动，左侧编辑入口保持可见。 */
.page-filter-tabs {
  background-color: color-mix(in srgb, var(--ui-bar-bg) 88%, transparent);
  box-shadow: var(--ui-shadow-control);
  scrollbar-width: none;
}
</style>
