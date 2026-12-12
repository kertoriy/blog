import type { InjectionKey } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'

// 固定高度的编辑区可临时接管内容卡片的外置滚动条，卸载或更换文档时归还。
export const sheetScrollKey: InjectionKey<(viewport: HTMLElement, content: HTMLElement) => () => void> = Symbol('sheetScroll')

// 同一篇文章切换读写模式时由详情组件还原阅读位置，避免 Nuxt 在过渡结束后再次把手机窗口滚到顶部。
export function articleScrollToTop(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  return !to.params.slug || to.params.slug !== from.params.slug || !!to.hash
}

export function articleScrollHost(element: Element | null) {
  const sheet = element?.closest('.blog-sheet')
  return sheet && getComputedStyle(sheet).overflowY === 'auto' ? sheet : window
}
