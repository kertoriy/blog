// 构建时的配置校验和页面筛选共用这组标签，确保每条碎碎念都有对应的筛选项。
export const noteTags = ['随想', '折腾', '灵感', '日常'] as const
export type NoteTag = typeof noteTags[number]

export interface NoteItem {
  /** 记录在当月 YAML 列表中的下标，用于按需取回正文。 */
  offset: number
  date: string
  tag: NoteTag
  wordCount: number
}
