import { stripArticleImageBlocks } from './articleImageMarkdown.ts'

/** 按博客现有口径统计正文；代码和 Markdown 标记不计入，链接目标仍计入。 */
export function countArticleWords(body: string): number {
  return stripArticleImageBlocks(body.replace(/```[\s\S]*?```/g, ' '))
    .replace(/`[^`]+`/g, ' ')
    .replace(/[#>*_\-[\]()]/g, ' ')
    .replace(/\s+/g, '')
    .length
}
