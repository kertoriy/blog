// 布局通过相对路径拿到 Nuxt I18n 的 useI18n，避免在页面脚本里解析 #i18n。
export function useLayoutI18n() {
  return useI18n()
}
