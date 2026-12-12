import { isLocalArticleOrigin } from '#shared/localArticleOrigin'

export function useLocalArticleAccess() {
  // SSR 和客户端使用相同的地址规则，静态构建和局域网预览均不展示写入操作。
  return import.meta.dev && isLocalArticleOrigin(useRequestURL())
}
