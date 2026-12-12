import { contentByLocale } from '~/utils/content'

// 配置快照可复用，但当前语言属于本次请求。常驻侧栏与缓存页面切换语言时一起更新。
export function useBlogContent() {
  const { locale } = useI18n()
  const content = computed(() => contentByLocale[locale.value])
  return {
    siteConfig: computed(() => content.value.siteConfig),
    siteGitHubLink: computed(() => content.value.siteGitHubLink),
    siteLinks: computed(() => content.value.siteLinks),
    friends: computed(() => content.value.friends),
    about: computed(() => content.value.about)
  }
}
