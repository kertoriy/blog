// 编辑器和本地写入接口共用日历校验。按 UTC 回读，排除 2 月 30 日等会被自动顺延的日期。
export function isArticleDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// 旧稿可以没有日期。结构化数据和站点地图仅输出合法的日历日期。
export function publishedDate(value?: string) {
  return value && isArticleDate(value) ? value : undefined
}

// 只在输入完成时补齐月、日。空白项必须保持空白，以免被当成有效的日期保存。
export function padArticleDate(value: string) {
  return value.replace(/-(\d)(?=-|$)/g, '-0$1')
}
