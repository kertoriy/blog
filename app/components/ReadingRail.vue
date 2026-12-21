<template>
  <Teleport to="#blog-reading-rail" :disabled="!wideRail">
    <aside
      :hidden="!currentPage"
      :class="wideRail ? 'page-reading-rail pointer-events-auto relative ml-auto flex h-full min-h-0 flex-col gap-2' : overlay ? 'pointer-events-none sticky top-0 z-30 h-0 max-[52rem]:top-13' : 'mb-3 flex flex-col gap-2'"
      :aria-label="label"
    >
      <RailResizeHandle v-if="wideRail" v-model="railWidth" :min-rem="minRailRem" />
      <!-- 操作区随内容定高，统计或目录独立滚动。只有展示内容的页面不预留工具栏。 -->
      <div v-if="$slots.actions" class="rail-actions @container/source-editor empty:hidden">
        <slot name="actions" :wide="wideRail" />
      </div>
      <div v-if="!overlay || wideRail" class="rail-content flex flex-col">
        <slot />
      </div>
    </aside>
  </Teleport>
</template>

<script setup lang="ts">
import { usePageRailWidth } from '~/composables/usePageRailWidth'

// 全幅封面在窄屏只悬浮控件，其他页面仍在列表上方给筛选栏留出空间。
defineProps<{ label: string, overlay?: boolean }>()

// Nuxt 按路径缓存页面。热更新可能在后台重新挂载组件，单靠停用钩子无法保证右栏只属于当前页。
// 切页时立即收回 Teleport。使用原生 hidden，避免保存刷新期间指令再访问已移走的节点。
const pagePath = useRoute().path
const router = useRouter()
const currentPage = computed(() => router.currentRoute.value.path === pagePath)
const wide = ref(false)
const wideRail = computed(() => currentPage.value && wide.value)
const { ratio: railWidth, minRem: minRailRem } = usePageRailWidth()
let railObserver: ResizeObserver | undefined

// 阅读和编辑共用这一个断点。静态首屏和窄屏先在列表上方提供筛选，页面停用时收回右栏。
function attachRail() {
  if (!currentPage.value || railObserver) return
  // KeepAlive 激活可以早于页面过渡插回正文，从常驻布局取宿主，避免返回时落入窄屏布局。
  const workspace = document.querySelector<HTMLElement>('.blog-workspace')
  if (!workspace) return
  const sync = () => {
    wide.value = workspace.clientWidth >= 59 * parseFloat(getComputedStyle(document.documentElement).fontSize)
  }
  sync()
  railObserver = new ResizeObserver(sync)
  railObserver.observe(workspace)
}
function detachRail() {
  railObserver?.disconnect()
  railObserver = undefined
  wide.value = false
}
onMounted(attachRail)
onActivated(attachRail)
onDeactivated(detachRail)
onBeforeUnmount(detachRail)
</script>

<style>
/* 宿主覆盖整个双栏区域，只有右栏和分隔线响应指针，左侧仍由正文或源码编辑器接收操作。 */
#blog-reading-rail:has(> .page-reading-rail) {
  display: block;
  grid-area: 2 / 1;
  min-width: 0;
  min-height: 0;
  pointer-events: none;
}
.page-reading-rail {
  container: reading-rail / inline-size;
  width: var(--source-width);
}
.blog-workspace:has(.page-reading-rail) > :is(.blog-sheet, .source-editor) {
  margin-inline-end: calc(var(--source-width) + 0.5rem);
}
</style>
