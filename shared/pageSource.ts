// 只传页面标识和月份。实际路径由开发服务拼出，前端不能指定任意文件。
export const sourcePages = ['notes', 'sites', 'friends', 'about'] as const
export type SourcePage = typeof sourcePages[number]

export function isSourcePage(value: unknown): value is SourcePage {
  return sourcePages.some(page => page === value)
}

export const noteMonthPattern = /^\d{4}-(0[1-9]|1[0-2])$/

export interface PageSource {
  month?: string
  months: string[]
  source: string
  /** 仅尚未创建的月份没有文件版本。 */
  revision: string | null
}
