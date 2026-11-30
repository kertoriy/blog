import { parse } from 'yaml'
import type { RoutineDailyLog, RoutinePlanItem } from '#shared/types/routine'

function buildFeed(raw: string) {
  const block = raw.replace(/^\uFEFF/, '').match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!block) throw new Error('routine.md 缺少 YAML 配置区')
  const doc = parse(block[1]!) as { plans: RoutinePlanItem[]; dailyLogs: RoutineDailyLog[] }
  const plans = doc.plans.map(({ id, title, time }) => ({ id, title, time }))
  const planIds = new Set(plans.map(plan => plan.id))
  const completed = new Set(['completed', 'on-time', 'early', 'delayed'])
  const months: Record<string, Record<string, Record<string, string>>> = {}
  const byDate = new Map(doc.dailyLogs.map(log => [log.date, log]))

  // 统计只需每日完成数，实际时间按月单独发布；未打卡的占位项不会把空卡变成整份排程。
  const days = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)).map(log => {
    const items = log.items.filter(item => planIds.has(item.planId))
    const count = new Set(items.filter(item => completed.has(item.status)).map(item => item.planId)).size
    const recorded = items.some(item => item.status !== 'pending' || (item.actualTime && item.actualTime !== '—') || item.note?.trim())
    if (recorded) {
      const month = months[log.date.slice(0, 7)] ??= {}
      month[log.date] = Object.fromEntries(items.map(item => [item.planId, item.actualTime || '—']))
    }
    return { date: log.date, count, recorded }
  })
  return { index: { plans, days }, months }
}

let cached: ReturnType<typeof buildFeed> | undefined
export async function readRoutineFeed() {
  if (cached) return cached
  const raw = await useStorage('assets:routine').getItem<string>('routine.md')
  if (typeof raw !== 'string') throw new Error('无法读取作息打卡文件')
  const feed = buildFeed(raw)
  // 生产构建的资源是只读快照；开发时重新读取，以反映 Studio 保存的修改。
  if (!import.meta.dev) cached = feed
  return feed
}
