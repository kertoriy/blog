import { getArticleBySlug } from '~/utils/articles'
import { requestVisitCounts, type VisitCounts } from '~/utils/vercount'

const articleReadsKey = 'ker-blog-article-reads-v2'
const sessionReadsKey = 'ker-blog-article-session-reads-v1'
const publicPages = new Set(['index', 'library', 'archive', 'notes', 'sites', 'friends', 'about'])

function loadArticleReads(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(articleReadsKey) ?? '{}')
    return Object.fromEntries(Object.entries(raw).filter(([, n]) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)) as Record<string, number>
  }
  catch {
    return {}
  }
}

function loadSessionReads(): Set<string> {
  try {
    const raw = JSON.parse(sessionStorage.getItem(sessionReadsKey) ?? '[]')
    if (Array.isArray(raw)) return new Set(raw.filter(value => typeof value === 'string'))
  }
  catch { /* 存储受限时，仍在当前页面内去重。 */ }
  return new Set()
}

export function useContentMetrics() {
  const articleReads = useState<Record<string, number>>('ker-article-reads-v2', () => ({}))
  const siteCounts = useState<Pick<VisitCounts, 'views' | 'visitors'> & { at: number }>('ker-site-counts', () => ({
    views: null, visitors: null, at: 0
  }))

  function getArticleReads(slug: string) {
    return articleReads.value[slug] ?? 0
  }

  return { articleReads, getArticleReads, siteCounts }
}

// 只在应用根组件注册。一个公开页面对应一个规范路径，切语言、改筛选和跳锚点均不重复上报。
export function usePageTracking() {
  const route = useRoute()
  const error = useError()
  const routeBaseName = useRouteBaseName()
  const { siteConfig } = useBlogContent()
  const { articleReads, getArticleReads, siteCounts } = useContentMetrics()
  const baseURL = useRuntimeConfig().app.baseURL

  const pagePath = computed(() => {
    if (error.value) return
    const name = routeBaseName(route)
    if (name === 'library-slug') {
      const article = getArticleBySlug(String(route.params.slug))
      if (article) return '/library/' + encodeURIComponent(article.slug)
    }
    if (name && publicPages.has(name)) return name === 'index' ? '/' : '/' + name
  })

  function saveArticleReads(slug: string, count: number) {
    articleReads.value[slug] = count
    try {
      localStorage.setItem(articleReadsKey, JSON.stringify(articleReads.value))
    }
    catch { /* 禁用持久化时仅保留在当前页面。 */ }
  }

  onMounted(() => {
    articleReads.value = loadArticleReads()
    const sessionReads = loadSessionReads()
    const site = new URL(baseURL, siteConfig.value.siteUrl)
    const production = !import.meta.dev && location.hostname === site.hostname
    let requestId = 0

    watch(pagePath, async (path) => {
      if (!path) return
      const slug = path.startsWith('/library/') ? String(route.params.slug) : ''
      if (slug) {
        // 延续文章原有规则，同一标签页会话中每篇文章只上报一次。
        if (sessionReads.has(slug)) return
        sessionReads.add(slug)
        try {
          sessionStorage.setItem(sessionReadsKey, JSON.stringify([...sessionReads]))
        }
        catch { /* 仍可依靠内存中的集合去重。 */ }
      }

      if (!production && path !== '/') {
        if (slug) saveArticleReads(slug, getArticleReads(slug) + 1)
        return
      }

      const id = ++requestId
      const counts = await requestVisitCounts(new URL(path.slice(1), site).href, production)
      if (slug && counts?.pageViews != null) saveArticleReads(slug, counts.pageViews)
      // 快速切换页面时，旧请求只更新对应文章，不回写过期的全站统计。
      if (counts && id === requestId && (counts.views !== null || counts.visitors !== null)) {
        siteCounts.value = {
          at: Math.floor(Date.now() / 1000),
          views: counts.views ?? siteCounts.value.views,
          visitors: counts.visitors ?? siteCounts.value.visitors
        }
      }
    }, { immediate: true })
  })
}
