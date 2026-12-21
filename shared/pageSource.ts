// 客户端只选页面和配置语言，实际文件路径由开发服务确定。
export const sourcePages = ['notes', 'sites', 'friends', 'about'] as const
export type SourcePage = typeof sourcePages[number]

export function isSourcePage(value: unknown): value is SourcePage {
  return sourcePages.some(page => page === value)
}

export interface PageSource {
  source: string
  revision: string
}
