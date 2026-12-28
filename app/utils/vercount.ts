const endpoint = 'https://events.vercount.one/api/v2/log'
const requestTimeout = 4500

export interface VisitCounts {
  views: number | null
  visitors: number | null
  pageViews: number | null
}

function count(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

export function parseVisitCounts(value: unknown): VisitCounts | null {
  if (!value || typeof value !== 'object' || ('status' in value && value.status !== 'success')) return null
  const data = 'data' in value ? value.data : value
  if (!data || typeof data !== 'object') return null
  const views = count('site_pv' in data && data.site_pv)
  const visitors = count('site_uv' in data && data.site_uv)
  const pageViews = count('page_pv' in data && data.page_pv)
  return views === null && visitors === null && pageViews === null ? null : { views, visitors, pageViews }
}

// 与 Vercount 官方浏览器客户端共用第一方 Cookie。禁用 Cookie 时不把每次翻页算成新访客。
export function markNewVisitor(host: string) {
  const key = 'vercount_uv_' + host.replace(/[^a-zA-Z0-9_-]/g, '_')
  const marked = () => document.cookie.split(';').some(entry => entry.trim() === key + '=1')
  try {
    if (marked()) return false
    document.cookie = key + '=1; Path=/; Max-Age=31536000; SameSite=Lax'
    return marked()
  }
  catch {
    return false
  }
}

// POST 会同时累加站点和当前页面的 PV。预览只用 GET 查询，写入超时也不能重试。
export async function requestVisitCounts(url: string, record: boolean): Promise<VisitCounts | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), requestTimeout)
  try {
    const response = record
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, isNewUv: markNewVisitor(window.location.host) }),
          signal: controller.signal
        })
      : await fetch(endpoint + '?url=' + encodeURIComponent(url), { cache: 'no-store', signal: controller.signal })
    return response.ok ? parseVisitCounts(await response.json()) : null
  }
  catch {
    return null
  }
  finally {
    clearTimeout(timer)
  }
}
