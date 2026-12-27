export const calloutKinds = ['info', 'tip', 'warning', 'danger', 'details'] as const
export type CalloutKind = typeof calloutKinds[number]

export const CALLOUT_OPEN_RE = /^(:{3,})[ \t]+(info|tip|warning|danger|details)(?:[ \t]+(.*?))?[ \t]*$/i
const CODE_FENCE_RE = /^[ \t]*(`{3,}|~{3,})/

export function isCalloutKind(value: unknown): value is CalloutKind {
  return typeof value === 'string' && (calloutKinds as readonly string[]).includes(value)
}

const defaultTitles: Record<'zh' | 'en', Record<CalloutKind, string>> = {
  zh: {
    info: '说明',
    tip: '提示',
    warning: '注意',
    danger: '警告',
    details: '详情'
  },
  en: {
    info: 'Info',
    tip: 'Tip',
    warning: 'Warning',
    danger: 'Danger',
    details: 'Details'
  }
}

export function defaultCalloutTitle(kind: CalloutKind, lang = 'zh-CN'): string {
  const bucket = lang.toLowerCase().startsWith('en') ? 'en' : 'zh'
  return defaultTitles[bucket][kind]
}

// 与 Lucide 图标保持一致的静态 SVG，确保静态阅读页与 Tiptap 编辑态视觉完全统一。
export const calloutIconSvg: Record<CalloutKind, string> = {
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
  tip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  danger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16h.01"/><path d="M12 8v4"/><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/></svg>',
  details: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>'
}

export interface ParsedCalloutLines {
  kind: CalloutKind
  title: string
  bodyLines: string[]
  consumed: number
}

// 从指定行起匹配 Vue / VitePress 风格的 `::: kind 标题` 容器，自动跳过内部代码围栏。
export function readCalloutLines(lines: string[], startIndex: number): ParsedCalloutLines | null {
  const firstLine = lines[startIndex] ?? ''
  const open = firstLine.match(CALLOUT_OPEN_RE)
  if (!open) return null

  const fenceLen = open[1]!.length
  const kind = open[2]!.toLowerCase() as CalloutKind
  const title = (open[3] ?? '').trim()
  const closeRe = new RegExp(`^:{${fenceLen},}[ \\t]*$`)

  let activeCodeFence: { char: string, len: number } | null = null
  const bodyLines: string[] = []

  for (let i = startIndex + 1; i < lines.length; i++) {
    const current = lines[i] ?? ''
    const codeMatch = current.match(CODE_FENCE_RE)
    if (codeMatch) {
      const marker = codeMatch[1]!
      if (!activeCodeFence) {
        activeCodeFence = { char: marker[0]!, len: marker.length }
      }
      else if (marker[0] === activeCodeFence.char && marker.length >= activeCodeFence.len && current.trim().replace(new RegExp(`^\\${marker[0]}+`), '') === '') {
        activeCodeFence = null
      }
    }
    if (!activeCodeFence && closeRe.test(current)) {
      return { kind, title, bodyLines, consumed: i - startIndex + 1 }
    }
    bodyLines.push(current)
  }

  return null
}

// 供 Tiptap / marked 自定义词法器使用：从字符串开头匹配完整提示块并返回 raw 切片。
export function matchCalloutBlock(src: string): { kind: CalloutKind, title: string, body: string, raw: string } | null {
  const lines = src.split('\n')
  const parsed = readCalloutLines(lines, 0)
  if (!parsed) return null

  const matchedLines = lines.slice(0, parsed.consumed)
  return {
    kind: parsed.kind,
    title: parsed.title,
    body: parsed.bodyLines.join('\n').trim(),
    raw: matchedLines.join('\n')
  }
}

// 序列化时若正文出现同长度冒号围栏，自动增加外层冒号数量，保证往返无损。
export function calloutFenceFor(body: string): string {
  let len = 3
  for (const match of body.matchAll(/^(:{3,})/gm)) {
    const count = match[1]?.length ?? 0
    if (count >= len) len = count + 1
  }
  return ':'.repeat(len)
}
