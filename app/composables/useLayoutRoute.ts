// 布局通过相对路径拿到 Nuxt 的 useRoute，避免在页面脚本里直接解析 vue-router。
export function useLayoutRoute() {
  return useRoute()
}
