import { isCollection, type PageMetadata } from './metadata'

export function structuredData(
  metadata: PageMetadata,
  root: string,
  pageUrl: (path: string) => string,
  libraryLabel: string
) {
  const { page, url, site, label, description, image, date, modified, lang, article } = metadata
  const profile = page === 'about'
  const website = {
    '@type': 'WebSite', '@id': root + '#website', url: root, name: site.name
  }
  // 所有语言共享同一个站点和作者标识。
  const author = {
    '@type': 'Person', '@id': new URL('about#author', root).href, name: site.brand, url: pageUrl('/about')
  }
  const crumbs = [{ name: site.name, item: pageUrl('/') }]
  if (article || page === 'archive') crumbs.push({ name: libraryLabel, item: pageUrl('/library') })
  if (page !== 'index') crumbs.push({ name: label, item: url })

  const posting = article && {
    '@type': 'BlogPosting', '@id': url + '#article', url, headline: article.title,
    description, image, datePublished: date, dateModified: modified, inLanguage: lang,
    keywords: article.tags, author: { '@id': author['@id'] },
    citation: article.sources.length ? article.sources.map(({ title, url }) => ({ '@type': 'CreativeWork', name: title, url })) : undefined,
    mainEntityOfPage: { '@id': url }
  }
  const webpage = {
    '@type': profile ? 'ProfilePage' : isCollection(page) ? 'CollectionPage' : 'WebPage',
    '@id': url, url, name: label, description, inLanguage: lang,
    isPartOf: { '@id': website['@id'] },
    mainEntity: posting ? { '@id': posting['@id'] } : profile ? { '@id': author['@id'] } : undefined,
    breadcrumb: page === 'index' ? undefined : {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb }))
    }
  }
  const graph = [website, webpage, ...(profile || posting ? [author] : []), ...(posting ? [posting] : [])]
  // JSON-LD 嵌入 script 标签，避免正文或标题中的结束标签提前截断脚本。
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
