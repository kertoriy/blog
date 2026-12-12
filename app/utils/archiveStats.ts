/** 归档只统计有效的发布日期。按 UTC 日历计算，避免时区和夏令时改变日期或间隔。 */
export function archiveStats(articles: readonly { date: string }[]) {
  const counts = { spring: 0, summer: 0, autumn: 0, winter: 0 }
  let first: Date | undefined
  let last: Date | undefined
  let count = 0

  for (const { date } of articles) {
    const day = new Date(date)
    // 编辑器使用 YYYY-MM-DD。回读日期可排除被自动进位的 2 月 30 日等无效值。
    if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) continue
    if (!first || day < first) first = day
    if (!last || day > last) last = day
    count++

    const month = day.getUTCMonth() + 1
    if (month >= 3 && month <= 5) counts.spring++
    else if (month >= 6 && month <= 8) counts.summer++
    else if (month >= 9 && month <= 11) counts.autumn++
    else counts.winter++
  }

  if (!first || !last) return { counts, monthlyAverage: null, averageGap: null }

  // 首尾两个月均计入，跨年和中间没有发文的月份也占一个自然月。
  const months = (last.getUTCFullYear() - first.getUTCFullYear()) * 12
    + last.getUTCMonth() - first.getUTCMonth() + 1
  // 相邻发文间隔之和就是首尾日期之差。同日多篇的间隔为 0，单篇则尚无可计算的间隔。
  const days = (last.getTime() - first.getTime()) / 86_400_000
  return {
    counts,
    monthlyAverage: count / months,
    averageGap: count > 1 ? days / (count - 1) : null
  }
}
