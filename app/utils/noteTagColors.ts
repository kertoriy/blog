import type { NoteTag } from '#shared/notes'

// 正文和统计图按标签取色，切换月份后没有出现的标签不占位，其余标签仍保留原色。
export const noteTagColors: Record<NoteTag, string> = {
  随想: 'var(--ui-accent)',
  折腾: 'light-dark(#2563eb, #60a5fa)',
  灵感: 'light-dark(#d97706, #fbbf24)',
  日常: 'light-dark(#059669, #34d399)'
}
