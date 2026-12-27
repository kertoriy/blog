const ARTICLE_READS_KEY = 'ker-blog-article-reads-v2'
const SESSION_RECORDED_KEY = 'ker-blog-article-session-reads-v1'
const VERCOUNT_API_URL = 'https://events.vercount.one/api/v2/log'

interface VercountResponse {
  page_pv?: number
  site_pv?: number
  site_uv?: number
  data?: {
    page_pv?: number
    site_pv?: number
    site_uv?: number
  }
}

function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  return host === 'localhost'
    || host === '127.0.0.1'
    || host === '::1'
    || host.endsWith('.local')
    || /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)
}

function readNumberMap(storage: Storage | undefined, key: string): Record<string, number> {
  if (!import.meta.client || !storage) return {}
  try {
    const raw = storage.getItem(key)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      const result: Record<string, number> = {}
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          result[k] = Math.floor(v)
        }
      }
      return result
    }
  }
  catch {
    // 隐私模式或存储受限时静默回退
  }
  return {}
}

function writeNumberMap(storage: Storage | undefined, key: string, data: Record<string, number>) {
  if (!import.meta.client || !storage) return
  try {
    storage.setItem(key, JSON.stringify(data))
  }
  catch {
    // 忽略本地写入受限
  }
}

function readSessionSet(): Set<string> {
  if (!import.meta.client) return new Set()
  try {
    const raw = window.sessionStorage.getItem(SESSION_RECORDED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [])
  }
  catch {
    return new Set()
  }
}

function writeSessionSet(set: Set<string>) {
  if (!import.meta.client) return
  try {
    window.sessionStorage.setItem(SESSION_RECORDED_KEY, JSON.stringify([...set]))
  }
  catch {
    // 忽略会话存储受限
  }
}

function canonicalArticleUrl(slug: string, siteUrl?: string): string {
  const cleanSlug = encodeURIComponent(slug)
  const fallbackOrigin = import.meta.client ? window.location.origin : ''
  const base = (siteUrl || fallbackOrigin).replace(/\/+$/, '')
  return `${base}/library/${cleanSlug}`
}

async function fetchVercountPagePv(url: string): Promise<number | null> {
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller ? setTimeout(() => controller.abort(), 4500) : undefined
    try {
      const response = await fetch(VERCOUNT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
        signal: controller?.signal
      })
      if (!response.ok) return null
      const json = await response.json() as VercountResponse
      const pv = json?.data?.page_pv ?? json?.page_pv
      return typeof pv === 'number' && Number.isFinite(pv) && pv >= 0 ? Math.floor(pv) : null
    }
    finally {
      if (timer) clearTimeout(timer)
    }
  }
  catch {
    return null
  }
}

let hydrated = false
const inflightSlugs = new Set<string>()

export function useContentMetrics() {
  const { siteConfig } = useBlogContent()
  const articleReads = useState<Record<string, number>>('ker-article-reads-v2', () => ({}))

  function ensureHydrated() {
    if (!import.meta.client || hydrated) return
    hydrated = true
    articleReads.value = readNumberMap(window.localStorage, ARTICLE_READS_KEY)
  }

  onMounted(() => {
    ensureHydrated()
  })

  function persistRead(slug: string, count: number) {
    const next = {
      ...articleReads.value,
      [slug]: Math.max(0, Math.floor(count))
    }
    articleReads.value = next
    writeNumberMap(window.localStorage, ARTICLE_READS_KEY, next)
  }

  function getArticleReads(slug: string): number {
    return articleReads.value[slug] ?? 0
  }

  async function recordArticleRead(slug: string) {
    if (!slug || !import.meta.client) return
    ensureHydrated()
    if (inflightSlugs.has(slug)) return

    const sessionSeen = readSessionSet()
    const alreadySeenInSession = sessionSeen.has(slug)
    const localEnv = isLocalHost(window.location.hostname)

    // 同一会话内反复刷新或切换语言不重复递增，防止本地与远端计数虚高。
    if (alreadySeenInSession) {
      return
    }

    sessionSeen.add(slug)
    writeSessionSet(sessionSeen)

    // 本地开发或局域网预览环境不上报公网 Vercount，直接使用本机真实记录。
    if (localEnv) {
      persistRead(slug, (articleReads.value[slug] ?? 0) + 1)
      return
    }

    inflightSlugs.add(slug)
    try {
      const url = canonicalArticleUrl(slug, siteConfig.value.siteUrl)
      const remotePv = await fetchVercountPagePv(url)
      if (remotePv !== null) {
        persistRead(slug, remotePv)
      }
      else {
        // 远端接口不可用或被广告拦截插件阻断时，平滑回退为本地计数。
        persistRead(slug, (articleReads.value[slug] ?? 0) + 1)
      }
    }
    finally {
      inflightSlugs.delete(slug)
    }
  }

  return {
    getArticleReads,
    recordArticleRead
  }
}
