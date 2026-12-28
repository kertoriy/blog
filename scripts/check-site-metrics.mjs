import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { parseVisitCounts, requestVisitCounts } from '../app/utils/vercount.ts'
import { beijingTime, readVisitHistory, uptimeAt, visitTrend } from '../app/utils/visitHistory.ts'

const launch = Date.parse('2026-12-28T12:00:00+08:00') / 1000
assert.equal(beijingTime(launch), '2026-12-28 12:00')
assert.deepEqual(uptimeAt(launch, launch - 1), { days: 0, clock: '00:00:00' })
assert.deepEqual(uptimeAt(launch, launch + 90061), { days: 1, clock: '01:01:01' })

const sample = (at, views, visitors) => ({ at, views, visitors })
const first = sample(launch + 1500, 7, 2)
const second = sample(launch + 3601, 10, 3)
const midnight = launch + 12 * 3600
const start = sample(midnight + 2, 10, 4)
const next = sample(midnight + 3601, 10, 4)
const history = readVisitHistory({ host: 'blog.example', samples: [first, first, null, {}, second, start, next] }, 'blog.example')
assert.deepEqual(history, [first, second, start, next])
assert.deepEqual(readVisitHistory({ host: 'other.example', samples: history }, 'blog.example'), [])
const current = sample(midnight + 3800, 12, 5)
const hourly = visitTrend(history, current, current.at, 'hour')
assert.equal(hourly.length, 24)
assert.deepEqual(hourly.at(-1), { label: '01:00', views: 2, visitors: 1 })
assert.deepEqual(hourly.at(-2), { label: '00:00', views: 0, visitors: 0 })
assert.deepEqual(hourly.at(-3), { label: '23:00', views: null, visitors: null })
assert.deepEqual(hourly.at(-14), { label: '12:00', views: 3, visitors: 1 })
const daily = visitTrend(history, current, current.at, 'day')
assert.equal(daily.length, 30)
assert.deepEqual(daily.at(-1), { label: '12-29', views: 2, visitors: 1 })
assert.deepEqual(daily.at(-2), { label: '12-28', views: 3, visitors: 2 })
assert.deepEqual(daily.at(-3), { label: '12-27', views: null, visitors: null })
assert.equal(visitTrend([first, second, next], current, current.at, 'day').at(-2).views, null)
assert.equal(visitTrend(history, sample(current.at, 3, 5), current.at, 'day').at(-1).views, null)
assert.ok(visitTrend([], current, current.at, 'hour').every(p => p.views === null))
assert.equal(visitTrend(history, current, midnight + 86400, 'day').at(-1).views, null)

const payload = { status: 'success', data: { site_pv: 74, site_uv: 0, page_pv: 9 } }
const totals = { views: 74, visitors: 0, pageViews: 9 }
assert.deepEqual(parseVisitCounts(payload), totals)
assert.deepEqual(parseVisitCounts(payload.data), totals)
assert.equal(parseVisitCounts({ ...payload, status: 'error' }), null)
assert.equal(parseVisitCounts({ site_pv: -1, site_uv: false, page_pv: '2' }), null)

// 全程使用模拟响应，测试本身不增加任何公网计数。
globalThis.window = { location: { host: 'blog.example' } }
globalThis.document = { cookie: '' }
const fetch = mock.method(globalThis, 'fetch', async () => Response.json(payload))
const url = 'https://blog.example/library/start'
try {
  assert.deepEqual(await requestVisitCounts(url, false), totals)
  assert.equal(new URL(fetch.mock.calls[0].arguments[0]).searchParams.get('url'), url)
  assert.equal(document.cookie, '')
  for (const isNewUv of [true, false]) {
    assert.deepEqual(await requestVisitCounts(url, true), totals)
    const [, request] = fetch.mock.calls.at(-1).arguments
    assert.equal(request.method, 'POST')
    assert.deepEqual(JSON.parse(request.body), { url, isNewUv })
  }
  fetch.mock.mockImplementationOnce(async () => { throw new Error('offline') })
  assert.equal(await requestVisitCounts(url, true), null)
  assert.equal(fetch.mock.callCount(), 4)
} finally {
  fetch.mock.restore()
  delete globalThis.window
  delete globalThis.document
}
console.log('运行时间、北京时间跨日、缺测、重置、只读查询和访客去重检查通过。')
