import type { InjectionKey } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'

// 正文卡片和固定高度的编辑区可接管外置滚动条，停用或卸载时归还。
export const sheetScrollKey: InjectionKey<(viewport: HTMLElement, content: HTMLElement) => () => void> = Symbol('sheetScroll')

// 文库两种视图共用页面和滚动位置，保留语言前缀。只处理文库入口，避免误匹配同名文章。
export function sheetPagePath(route: RouteLocationNormalized) {
  return route.meta.libraryView ? route.path.replace(/\/(library|archive)\/?$/, '/library') : route.path
}

// 同一篇文章切换读写模式时由详情组件还原阅读位置，避免 Nuxt 在过渡结束后再次把手机窗口滚到顶部。
export function articleScrollToTop(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  return !to.params.slug || to.params.slug !== from.params.slug || !!to.hash
}

export function articleScrollHost(element: Element | null) {
  // 读写切换和文章信息表单共享定位逻辑。桌面滚动正文卡片，手机滚动整页。
  const pane = element?.closest('.article-reading-pane') ?? element?.querySelector('.article-reading-pane')
  return pane && getComputedStyle(pane).overflowY === 'auto' ? pane : document.scrollingElement ?? document.documentElement
}
