// 构建时的配置校验和页面筛选共用这组标签，确保每条碎碎念都有对应的筛选项。
export const noteTags = ['随想', '折腾', '灵感', '日常'] as const
export type NoteTag = typeof noteTags[number]

export interface NoteItem {
  /** 在原始 YAML 列表中的下标，排序和筛选后仍用它取回正文。 */
  offset: number
  /** 作者记录的本地时间 YYYY-MM-DD HH:mm，不随读者时区换算。 */
  date: string
  tag: NoteTag
  wordCount: number
}
