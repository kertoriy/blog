import type { BlogArticle } from './articles'

// 把 glob 放在独立模块里，新增和移走文件时仅更新索引，避免热更新重新挂载正在输入的编辑器。
export const articleFiles = import.meta.glob<{
  default: string | null
  previews?: BlogArticle['previews']
  images?: BlogArticle['images']
}>('../content/articles/*.md', {
  query: '?blog-article',
  eager: true
})
