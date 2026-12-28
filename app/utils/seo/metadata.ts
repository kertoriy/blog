import { bucketCoverAddress } from '#shared/articleCover'
import { publishedDate } from '#shared/articleDate'
import { resolveArticleCover, type BlogArticle } from '~/utils/articles'
import { resolveSiteHeroImage, type AboutProfile, type SiteConfig } from '~/utils/content'

const collectionDescriptions = {
  library: '浏览通过 Markdown 发布的全部文章与标签索引。',
  archive: '按年份时间线快速浏览全部 Markdown 文章。',
  notes: '居中轻盈排布的日常碎碎念与随手想法。',
  sites: '个人高频使用的 AI、开发与设计资源导航。',
  friends: '朋友、独立开发者与长期维护的个人博客站点。'
}

export function isCollection(page: string): page is keyof typeof collectionDescriptions {
  return Object.hasOwn(collectionDescriptions, page)
}

interface PageInput {
  page: string
  url: string
  base: string
  site: SiteConfig
  profile: AboutProfile
  label: string
  lang: string
  article?: BlogArticle
}

export function pageMetadata({ page, url, base, site, profile, label, lang, article }: PageInput) {
  const title = article?.seo?.title || (page === 'index' ? site.name : label + ' · ' + site.name)
  const description = article
    ? article.seo?.description || article.summary || article.title
    : page === 'about' ? profile.seoDescription?.trim() || profile.tagline
      : isCollection(page) ? site.pageSeoDescriptions?.[page]?.trim() || collectionDescriptions[page]
        : site.homeSeoDescription?.trim() || site.homeDescription || site.subtitle

  // 头图优先使用站内封面预览，和正文共享同一份可公开访问的图片。
  const cover = article
    ? article.previews?.hero || bucketCoverAddress(article.cover, site.coverDomains) || resolveArticleCover(article.cover, base)
    : resolveSiteHeroImage(base, site)
  const imageUrl = URL.parse(cover, url)
  const image = imageUrl && /^https?:$/.test(imageUrl.protocol) && !imageUrl.username && !imageUrl.password
    ? imageUrl.href : new URL(resolveArticleCover('', base), url).href

  const date = publishedDate(article?.date)
  const updated = publishedDate(article?.updated)
  const modified = updated && (!date || updated >= date) ? updated : undefined
  return { page, url, site, label, lang, article, title, description, image, date, modified }
}

export type PageMetadata = ReturnType<typeof pageMetadata>

export function socialMetadata({ title, description, url, site, lang, image, label, date, modified, article }: PageMetadata) {
  return [
    { name: 'description', content: description },
    ...(article?.seo?.noindex ? [{ name: 'robots', content: 'noindex' }] : []),
    { property: 'og:type', content: article ? 'article' : 'website' },
    { property: 'og:url', content: url },
    { property: 'og:locale', content: lang.replaceAll('-', '_') },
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
      ...article.tags.map(tag => ({ property: 'article:tag', content: tag })),
      ...(date ? [{ property: 'article:published_time', content: date }] : []),
      ...(modified ? [{ property: 'article:modified_time', content: modified }] : [])
    ] : [])
  ]
}
