import { getArticleBySlug } from '~/utils/articles'
import { contentByLocale } from '~/utils/content'
import { canonicalUrl, originalLocale } from '~/utils/seo/canonical'
import { isCollection, pageMetadata, socialMetadata } from '~/utils/seo/metadata'
import { structuredData } from '~/utils/seo/structuredData'

export function useBlogSeo() {
  const { t, locale, localeCodes } = useI18n()
  const route = useRoute()
  const routeBaseName = useRouteBaseName()
  const base = useRuntimeConfig().app.baseURL
  const error = useError()
  // HTML 的界面方向和语言由 i18n 维护。规范网址和分享信息按正文语言统一生成。
  const localeHead = useLocaleHead({ seo: false })

  useHead(() => {
    const { htmlAttrs } = localeHead.value
    const page = routeBaseName(route) ?? ''
    const article = page === 'library-slug' ? getArticleBySlug(String(route.params.slug)) : undefined
    if (error.value || !(page === 'index' || page === 'about' || isCollection(page) || article)) {
      return { htmlAttrs, meta: [{ name: 'robots', content: 'noindex' }] }
    }

    const path = article ? '/library/' + encodeURIComponent(article.slug) : page === 'index' ? '/' : '/' + page
    const original = originalLocale(path, article?.lang)
    const language = original ?? locale.value
    const { siteConfig: site, about } = contentByLocale[language]
    const origin = contentByLocale['zh-CN'].siteConfig.siteUrl
    const pageUrl = (path: string, code: string = language) => canonicalUrl(origin, base, path, code)
    const url = pageUrl(path)
    const label = article?.title ?? (page === 'index' ? site.name : t('nav.' + page, {}, { locale: language }))
    const metadata = pageMetadata({ page, url, base, site, profile: about.profile, label, lang: article?.lang ?? language, article })

    // 多语言界面不代表文章有译文。只有独立维护的双语页面才声明互相对应的语言版本。
    const alternatives = original ? [] : ['x-default', ...localeCodes.value].map(hreflang => ({
      rel: 'alternate' as const, hreflang, href: pageUrl(path, hreflang === 'x-default' ? 'zh-CN' : hreflang)
    }))
    const ogLocales = original ? [] : localeCodes.value.filter(code => code !== language).map(code => ({
      property: 'og:locale:alternate', content: code.replaceAll('-', '_')
    }))
    const json = structuredData(metadata, pageUrl('/', 'zh-CN'), pageUrl, t('nav.library'))
    return {
      htmlAttrs,
      title: metadata.title,
      link: [{ rel: 'canonical', href: url }, ...alternatives],
      meta: [...socialMetadata(metadata), ...ogLocales],
      script: [{ key: 'blog-schema', type: 'application/ld+json', innerHTML: json }]
    }
  })
}
