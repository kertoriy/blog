import { shallowReactive } from 'vue'
import { articleFiles } from './articleFiles'
import { parseMarkdownDocument, type ParsedFrontmatter, type ParsedMarkdown, type TocHeading } from './markdown'
import { countArticleWords } from './articleMetrics'
import { stripArticleImageBlocks } from './articleImageMarkdown'

export interface BlogArticle {
  id: string
  slug: string
  title: string
  date: string
  category: string
  tags: string[]
  readTime: string
  wordCount: number
  summary: string
  lang: string
  sources: ParsedFrontmatter['sources']
  seo?: ParsedFrontmatter['seo']
  cover: string
  previews?: { card: string, hero: string }
  body: string
  html: string
  headings: TocHeading[]
}

// 编辑预览、文库卡片和阅读页共用相同的默认图及站点子路径。
export function resolveArticleCover(cover: string, baseURL: string) {
  if (!cover) return `${baseURL}blog-desk.webp`
  return /^https?:\/\//i.test(cover) ? cover : `${baseURL}${cover.replace(/^\//, '')}`
}

function extractSummary(body: string): string {
  const plain = stripArticleImageBlocks(body.replace(/```[\s\S]*?```/g, ''))
    .replace(/^#+\s+.+$/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_`~[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > 110 ? `${plain.slice(0, 110)}…` : plain
}

function estimateReadTime(wordCount: number): string {
  return `${Math.max(1, Math.ceil(wordCount / 300))} min`
}

// 构建时的文章和编辑预览使用同一套摘要、字数与阅读时长规则，不把自动推导的值写回文件。
export function createBlogArticle({ meta, body, html, headings }: ParsedMarkdown, previews?: BlogArticle['previews']): BlogArticle {
  const wordCount = countArticleWords(body)
  return {
    ...meta,
    id: meta.slug,
    readTime: meta.readTime || estimateReadTime(wordCount),
    wordCount,
    summary: meta.summary.trim() || extractSummary(body),
    previews,
    body,
    html,
    headings
  }
}

function parseArticles(files: typeof articleFiles) {
  return Object.entries(files)
    .flatMap(([path, { default: raw, previews }], index) => {
      if (raw === null) return []
      const fileSlug = path.split('/').pop()?.replace(/\.md$/, '') ?? `article-${index + 1}`
      const parsed = parseMarkdownDocument(raw)
      if (!parsed.meta.slug || parsed.meta.slug === 'untitled') parsed.meta.slug = fileSlug
      return createBlogArticle(parsed, previews)
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

// 文库全集与筛选结果共用统计口径，输入沿用文章索引的日期倒序。
export function articleStats(articles: BlogArticle[]) {
  const totalArticles = articles.length
  const totalWords = articles.reduce((sum, article) => sum + article.wordCount, 0)
  const totalTags = new Set(articles.flatMap(article => article.tags)).size
  const categoryMap = new Map<string, number>()

  for (const article of articles) {
    categoryMap.set(article.category, (categoryMap.get(article.category) ?? 0) + 1)
  }

  const categories = Array.from(categoryMap.entries())
    .map(([name, count]) => ({
      name,
      count,
      percent: totalArticles ? Math.round((count / totalArticles) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  return {
    totalArticles,
    totalWords,
    avgWords: totalArticles ? Math.round(totalWords / totalArticles) : 0,
    totalTags,
    totalCategories: categories.length,
    categories,
    latestDate: articles[0]?.date ?? '—'
  }
}

export const articles = shallowReactive(parseArticles(articleFiles))
export const siteArticleStats = shallowReactive(articleStats(articles))

if (import.meta.hot) {
  // 原地更新文库与统计数据，阻断 Markdown 变动向编辑器传播。保留光标、撤销历史和本次原文。
  import.meta.hot.accept('./articleFiles', (updated) => {
    if (!updated) return
    const next = parseArticles(updated.articleFiles)
    articles.splice(0, articles.length, ...next)
    Object.assign(siteArticleStats, articleStats(next))
  })
}

export function getArticleBySlug(slug: string) {
  return articles.find(item => item.slug === slug)
}

export function getArchiveGroups() {
  const map = new Map<string, Map<string, BlogArticle[]>>()
  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']

  for (const article of articles) {
    const [year = '未知', monthStr = '01'] = article.date.split('-')
    const monthName = monthNames[Math.max(0, Number(monthStr) - 1)] ?? monthStr

    if (!map.has(year)) map.set(year, new Map())
    const yearMap = map.get(year)!
    if (!yearMap.has(monthName)) yearMap.set(monthName, [])
    yearMap.get(monthName)!.push(article)
  }

  return Array.from(map.entries()).map(([year, months]) => ({
    year,
    months: Array.from(months.entries()).map(([name, items]) => ({
      name,
      count: items.length,
      items
    }))
  }))
}
