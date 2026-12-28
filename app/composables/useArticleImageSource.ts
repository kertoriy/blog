import { bucketCoverAddress, localImageSource } from '#shared/articleCover'

// 正文和封面共用站点域名映射。只在本机开发时签名，文档及导出内容始终保留原始 URL。
export function useArticleImageSource() {
  const { siteConfig } = useBlogContent()
  const { app, public: { localImageBases } } = useRuntimeConfig()
  const local = import.meta.dev && useLocalArticleAccess() && localImageBases.length > 0
  return (src: string) => {
    if (local) {
      const preview = localImageSource(src, localImageBases, app.baseURL)
      if (preview !== src) return preview
    }
    return bucketCoverAddress(src, siteConfig.value.coverDomains) || src
  }
}
