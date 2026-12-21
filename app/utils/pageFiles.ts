// 全站只加载索引，碎碎念正文由 NotesFeed 单独读取。
export { default as noteItems } from '../content/notes/notes.yaml?note-index'

// 将可编辑的 YAML 文件集中在同一个热更新边界，保存时无需卸载整页及其工具栏。
export const configFiles = import.meta.glob<string>('../content/config/*/*.yaml', {
  eager: true, query: '?raw', import: 'default'
})
