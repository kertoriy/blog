import type { TocHeading } from './markdown'

export interface TocEntry {
  id: string
  text: string
  level?: TocHeading['level']
  children?: TocEntry[]
}

export function groupTocHeadings(headings: readonly TocHeading[]): TocEntry[] {
  const roots: TocEntry[] = []
  const parents: { level: number, children: TocEntry[] }[] = []

  // 每个标题归到前面最近的较浅标题；跳级时也直接连接实际父项。
  for (const { id, text, level } of headings) {
    while (parents.length && parents[parents.length - 1]!.level >= level) parents.pop()
    const siblings = parents.at(-1)?.children ?? roots
    const children: TocEntry[] = []
    siblings.push({ id, text, level, children })
    parents.push({ level, children })
  }
  return roots
}
