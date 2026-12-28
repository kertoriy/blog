export interface VisitSample {
  at: number
  views: number
  visitors: number
}

export interface VisitBucket {
  label: string
  views: number | null
  visitors: number | null
}

export const hourSeconds = 3600
const daySeconds = hourSeconds * 24
const beijingOffset = hourSeconds * 8
const sampleGrace = 5 * 60

export function beijingTime(seconds: number) {
  return new Date((seconds + beijingOffset) * 1000).toISOString().slice(0, 16).replace('T', ' ')
}

export function uptimeAt(start: number, now: number) {
  const diff = Math.max(0, Math.floor(now - start))
  const days = Math.floor(diff / daySeconds)
  const clock = [Math.floor(diff % daySeconds / hourSeconds), Math.floor(diff % hourSeconds / 60), diff % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
  return { days, clock }
}

export function readVisitHistory(raw: unknown, host: string): VisitSample[] {
  if (!raw || typeof raw !== 'object' || !('host' in raw) || raw.host !== host
    || !('samples' in raw) || !Array.isArray(raw.samples)) return []
  const samples: VisitSample[] = []
  for (const sample of raw.samples) {
    if (!sample || ![sample.at, sample.views, sample.visitors].every(x => Number.isSafeInteger(x) && x >= 0)) continue
    if (sample.at > (samples.at(-1)?.at ?? 0) && Number.isFinite(new Date(sample.at * 1000).getTime())) samples.push(sample)
  }
  return samples
}

// Vercount 只提供累计值。按北京时间比较相邻边界，不能把停机期间的多日增量都算给恢复当天。
export function visitTrend(samples: VisitSample[], current: VisitSample | null, now: number, period: 'hour' | 'day'): VisitBucket[] {
  const hourly = period === 'hour'
  const size = hourly ? hourSeconds : daySeconds
  const length = hourly ? 24 : 30
  const boundary = (time: number) => Math.floor((time + beijingOffset) / size) * size - beijingOffset
  const last = boundary(now)
  const starts = new Map<number, VisitSample>()
  for (const sample of samples) {
    const start = boundary(sample.at)
    // 首次上线可能在小时或日期中间，只从首个实测值开始累计。
    if (!starts.has(start) && (sample === samples[0] || sample.at - start < sampleGrace)) starts.set(start, sample)
  }

  return Array.from({ length }, (_, i) => {
    const start = last - size * (length - 1 - i)
    const from = starts.get(start)
    const to = start === last ? current : starts.get(start + size)
    const label = hourly ? beijingTime(start).slice(11) : beijingTime(start).slice(5, 10)
    function delta(key: 'views' | 'visitors') {
      if (!from || !to || to.at <= from.at || to.at > start + size + sampleGrace || to[key] < from[key]) return null
      return to[key] - from[key]
    }
    return { label, views: delta('views'), visitors: delta('visitors') }
  })
}
