<template>
  <Teleport to="#blog-reading-rail" :disabled="!wideRail">
    <aside
      v-show="currentPage"
      :class="wideRail ? 'page-reading-rail' : overlay ? 'pointer-events-none sticky top-0 z-30 h-0 max-[52rem]:top-13' : 'mb-3'"
      :aria-label="label"
    >
      <slot :wide="wideRail" />
    </aside>
  </Teleport>
</template>

<script setup lang="ts">
// 全幅封面在窄屏只悬浮控件，其他页面仍在列表上方给筛选栏留出空间。
defineProps<{ label: string, overlay?: boolean }>()

// Nuxt 按路径缓存页面。热更新可能在后台重新挂载组件，单靠停用钩子无法保证右栏只属于当前页。
// 用页面实例的路径和路由器实际路径比对，切页时立即收回 Teleport，保留原有的筛选状态。
const pagePath = useRoute().path
const router = useRouter()
const currentPage = computed(() => router.currentRoute.value.path === pagePath)
const wide = ref(false)
const wideRail = computed(() => currentPage.value && wide.value)
let railObserver: ResizeObserver | undefined

// 与源码栏按同一工作区宽度分栏。静态首屏和窄屏先在列表上方提供筛选，页面停用时收回右栏。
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
/* 阅读栏和源码编辑器共享宽度，工具栏移动时保留筛选与编辑器实例。 */
.page-reading-rail {
  container: reading-rail / inline-size;
  grid-area: 2 / 1;
  justify-self: end;
  width: var(--source-width);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1.375rem 1rem;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-sheet);
}
.blog-workspace:has(.page-reading-rail):not(:has(> .source-editor)) > .blog-sheet {
  margin-inline-end: calc(var(--source-width) + 0.5rem);
}
.blog-workspace:has(> .source-editor) .page-reading-rail {
  display: none;
}
.page-reading-rail .page-reading-controls {
  gap: .75rem;
}
.page-reading-rail .page-filter-tabs {
  width: 100%;
  box-shadow: none;
}
.page-reading-rail .page-filter-tabs > [role="tab"] {
  flex-grow: 1;
}
</style>
