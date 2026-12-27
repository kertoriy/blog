import { stripArticleImageBlocks } from './articleImageMarkdown.ts'

const CODE_FENCE_BLOCK_RE = /```[\s\S]*?```/g
const CALLOUT_FENCE_LINE_RE = /^:{3,}[^\n]*$/gm
const IMAGE_MD_RE = /!\[[^\]]*\]\([^)]+\)/g
const STUDIO_IMAGE_RE = /<!--\s*(?:image|gallery|image-text)\b/gi
const CJK_CHAR_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g

/** 按博客现有口径统计正文；代码、提示块围栏和 Markdown 标记不计入。 */
export function countArticleWords(body: string): number {
  return stripArticleImageBlocks(body.replace(CODE_FENCE_BLOCK_RE, ' '))
    .replace(CALLOUT_FENCE_LINE_RE, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/[#>*_\-[\]()]/g, ' ')
    .replace(/\s+/g, '')
    .length
}

/**
 * 动态估算文章阅读分钟数（保底 1 分钟）：
 * - 中日韩字符按 350 字/分钟估算
 * - 英文与数字词按 200 词/分钟估算
 * - 代码块非空行按 18 行/分钟估算
 * - 正文图片每张计 10 秒浏览时间
 */
export function estimateArticleReadMinutes(body: string): number {
  let codeLines = 0
  const withoutCode = body.replace(CODE_FENCE_BLOCK_RE, (block) => {
    const inner = block.replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '')
    codeLines += inner.split('\n').filter(line => line.trim()).length
    return ' '
  })

  const mdImages = withoutCode.match(IMAGE_MD_RE)?.length ?? 0
  const studioImages = withoutCode.match(STUDIO_IMAGE_RE)?.length ?? 0
  const imageCount = mdImages + studioImages

  const plainText = stripArticleImageBlocks(withoutCode)
    .replace(IMAGE_MD_RE, ' ')
    .replace(CALLOUT_FENCE_LINE_RE, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[#>*_~|]/g, ' ')

  const cjkCount = plainText.match(CJK_CHAR_RE)?.length ?? 0
  const latinWords = plainText.replace(CJK_CHAR_RE, ' ').match(LATIN_WORD_RE)?.length ?? 0

  const minutes = (cjkCount / 350) + (latinWords / 200) + (codeLines / 18) + (imageCount / 6)
  return Math.max(1, Math.ceil(minutes))
}
