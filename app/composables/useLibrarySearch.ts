import { articles, siteArticleStats } from '~/utils/articles'

export function useLibrarySearch() {
  const route = useRoute()
  // 视图切换复用同一页，输入随页面缓存保留，只有链接中的 q 变化时才重新同步。
  const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
  // 先精确匹配完整标签（允许逗号），再兼容旧链接中逗号分隔的多个标签。
  const linkedTags = computed(() => {
    const raw = route.query.tag
    if (typeof raw !== 'string') return []
    if (siteArticleStats.tags.some(tag => tag.name === raw)) return [raw]
    return raw.split(',').map(tag => tag.trim()).filter(Boolean)
  })

  function tokenizeQuery(raw: string): string[] {
    return raw
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map(token => token.replace(/^#+/, ''))
      .filter(Boolean)
  }

  watch(() => route.query.q, (val) => {
    searchQuery.value = typeof val === 'string' ? val : ''
  })

  const filteredArticles = computed(() => {
    const tokens = tokenizeQuery(searchQuery.value)
    return articles.filter((item) => {
      if (linkedTags.value.length && !linkedTags.value.some(tag => item.tags.includes(tag))) return false
      if (!tokens.length) return true

      const haystack = `${item.title} ${item.summary} ${item.date} ${item.tags.join(' ')} ${item.body}`.toLowerCase()
      return tokens.every(token => haystack.includes(token))
    })
  })

  const isFiltered = computed(() => !!searchQuery.value.trim() || linkedTags.value.length > 0)

  return { searchQuery, linkedTags, filteredArticles, isFiltered }
}
