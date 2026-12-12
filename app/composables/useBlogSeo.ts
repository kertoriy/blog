import { bucketCoverAddress } from '#shared/articleCover'
import { getArticleBySlug, resolveArticleCover } from '~/utils/articles'
import { resolveSiteHeroImage } from '~/utils/content'

const collectionDescriptions = {
  library: '浏览通过 Markdown 发布的全部文章、分类与标签索引。',
  archive: '按年份时间线快速浏览全部 Markdown 文章。',
  notes: '居中轻盈排布的日常碎碎念与随手想法。',
  sites: '个人高频使用的 AI、开发与设计资源导航。',
  friends: '朋友、独立开发者与长期维护的个人博客站点。'
}

// 只发布作者填写的有效日期，不能把构建时间当成文章更新时间。
function publishedDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  const date = new Date(value)
  if (Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)) return value
}

export function useBlogSeo(canonicalUrl: () => string | undefined) {
  const { t, locale } = useI18n()
  const { siteConfig, about } = useBlogContent()
  const route = useRoute()
  const routeBaseName = useRouteBaseName()
  const localePath = useLocalePath()
  const base = useRuntimeConfig().app.baseURL
  const error = useError()

  // 全站只注册一次。切换语言、返回缓存页或进入本地编辑器时同时替换整组元信息。
  useHead(() => {
    const url = canonicalUrl()
    const page = String(routeBaseName(route) ?? '')
    const article = page === 'library-slug' ? getArticleBySlug(String(route.params.slug)) : undefined
    const home = page === 'index'
    const profile = page === 'about'
    const collection = Object.hasOwn(collectionDescriptions, page)
    if (error.value || !url || !(home || profile || collection || article)) {
      return { meta: [{ name: 'robots', content: 'noindex' }] }
    }

    const site = siteConfig.value
    const label = article?.title ?? (home ? site.name : t('nav.' + page))
    const title = article?.seo?.title || (home ? site.name : label + ' · ' + site.name)
    const key = page as keyof typeof collectionDescriptions
    const description = article
      ? article.seo?.description || article.summary || article.title
      : profile ? about.value.profile.seoDescription?.trim() || about.value.profile.tagline
        : home ? site.homeSeoDescription?.trim() || site.homeDescription || site.subtitle
          : site.pageSeoDescriptions?.[key]?.trim() || collectionDescriptions[key]

    // HTML 头图优先使用和阅读页相同的本地预览，分享平台需要完整的公开地址。
    const cover = article
      ? article.previews?.hero || bucketCoverAddress(article.cover, site.coverDomains) || resolveArticleCover(article.cover, base)
      : resolveSiteHeroImage(base, site)
    const imageUrl = URL.parse(cover, url)
    const image = imageUrl && /^https?:$/.test(imageUrl.protocol) && !imageUrl.username && !imageUrl.password
      ? imageUrl.href : new URL(resolveArticleCover('', base), url).href
    const date = article && publishedDate(article.date)
    const root = new URL(base, url)
    const pageUrl = (path: string) => new URL(localePath(path).replace(/^\//, ''), root).href
    const website = {
      '@type': 'WebSite', '@id': root.href + '#website', url: root.href, name: site.name
    }
    // 两种界面指向同一个作者，展示链接使用当前界面的关于页。
    const author = {
      '@type': 'Person', '@id': new URL('about#author', root).href, name: site.brand, url: pageUrl('/about')
    }
    const crumbs = [{ name: site.name, item: pageUrl('/') }]
    if (article) crumbs.push({ name: t('nav.library'), item: pageUrl('/library') })
    if (!home) crumbs.push({ name: label, item: url })

    const posting = article && {
      '@type': 'BlogPosting', '@id': url + '#article', url, headline: article.title,
      description: article.summary || undefined, image, datePublished: date, inLanguage: article.lang,
      articleSection: article.category, keywords: article.tags, author: { '@id': author['@id'] },
      citation: article.sources.length ? article.sources.map(({ title, url }) => ({ '@type': 'CreativeWork', name: title, url })) : undefined,
      mainEntityOfPage: { '@id': url }
    }
    const webpage = {
      '@type': profile ? 'ProfilePage' : collection ? 'CollectionPage' : 'WebPage',
      '@id': url, url, name: label, description, inLanguage: locale.value,
      isPartOf: { '@id': website['@id'] },
      mainEntity: posting ? { '@id': posting['@id'] } : profile ? { '@id': author['@id'] } : undefined,
      breadcrumb: home ? undefined : {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb }))
      }
    }
    const graph = [website, webpage, ...(profile || posting ? [author] : []), ...(posting ? [posting] : [])]
    // JSON-LD 处于 HTML 的 script 上下文。标题或摘要里的结束标签不能提前截断脚本。
    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
    return {
      title,
      meta: [
        { name: 'description', content: description },
        ...(article?.seo?.noindex ? [{ name: 'robots', content: 'noindex' }] : []),
        { property: 'og:type', content: article ? 'article' : 'website' },
        { property: 'og:site_name', content: site.name },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:image', content: image },
        { property: 'og:image:alt', content: label },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: image },
        { name: 'twitter:image:alt', content: label },
        ...(article ? [
          { name: 'author', content: site.brand },
          { property: 'article:section', content: article.category },
          ...(date ? [{ property: 'article:published_time', content: date }] : [])
        ] : [])
      ],
      script: [{ key: 'blog-schema', type: 'application/ld+json', innerHTML: json }]
    }
  })
}
