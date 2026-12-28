import { readArticleGalleryBlock, readArticleImageBlock, readArticleImageTextBlock } from './articleImageMarkdown.ts'
import { CALLOUT_OPEN_RE, calloutIconSvg, defaultCalloutTitle, readCalloutLines } from './articleCallout.ts'
import { parse as parseYaml } from 'yaml'

export interface TocHeading {
  id: string
  text: string
  level: 1 | 2 | 3 | 4 | 5 | 6
}

export interface ParsedFrontmatter {
  title: string
  slug: string
  date: string
  updated?: string
  tags: string[]
  readTime: string
  summary: string
  cover: string
  lang: string
  sources: { title: string, url: string }[]
  seo?: {
    title?: string
    description?: string
    noindex?: boolean
  }
}

export interface ParsedMarkdown {
  meta: ParsedFrontmatter
  body: string
  html: string
  headings: TocHeading[]
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderInlineText(raw: string, baseURL: string): string {
  // 先隔离代码和反斜杠转义，确保被转义的星号等字符不会被误当作格式标记。
  const codeTokens: string[] = []
  const escapeTokens: string[] = []
  // 占位符必须避开正文，避免用户输入的相同文字被误替换。
  let tokenPrefix = '@@BLOG_TOKEN_'
  while (raw.includes(tokenPrefix)) tokenPrefix += '_'
  let out = raw.replace(/`([^`]+)`/g, (_, code: string) => {
    const idx = codeTokens.length
    codeTokens.push(`<code class="md-inline-code">${escapeHtml(code)}</code>`)
    return `${tokenPrefix}C${idx}@@`
  })
  out = out.replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/g, (_, character: string) => {
    const idx = escapeTokens.length
    escapeTokens.push(escapeHtml(character))
    return `${tokenPrefix}E${idx}@@`
  })
  out = escapeHtml(out)

  out = out
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/g, (_, label: string, href: string) => {
      if (href.startsWith('/')) return `<a href="${escapeHtml(baseURL)}${href.slice(1)}" class="md-link">${label}</a>`
      return `<a href="${href}" class="md-link" target="_blank" rel="noreferrer">${label}</a>`
    })
    // 富文本编辑器允许加粗内再套斜体，先保留内层星号交给后续斜体规则处理。
    .replace(/\*\*((?:[^*]|\*[^*\n]+\*)+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')

  return out.replace(new RegExp(`${tokenPrefix}([CE])(\\d+)@@`, 'g'), (_, kind: string, idx: string) =>
    (kind === 'C' ? codeTokens : escapeTokens)[Number(idx)] ?? '')
}

function slugifyHeading(text: string, index: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
  return cleaned ? `${cleaned}-${index}` : `section-${index}`
}

function parseSources(value: unknown): ParsedFrontmatter['sources'] {
  // 只发布作者明确列出的出处。正文里的普通外链不自动当成证据，非法地址也不进入页面或 JSON-LD。
  if (!Array.isArray(value)) return []
  const sources = new Map<string, string>()
  for (const source of value) {
    if (typeof source?.title !== 'string' || !source.title.trim() || typeof source.url !== 'string') continue
    const url = URL.parse(source.url)
    if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) continue
    sources.set(url.href, source.title.trim())
  }
  return Array.from(sources, ([url, title]) => ({ title, url }))
}

// 旧分类可用「空格 - 空格」表示多级名称。只拆旧字段，保留标签内的连字符和逗号。
// 分类在前，原标签在后，同名只显示一次。没有标签时不自动补入「随笔」。
export function normalizeArticleTags(tags: unknown, legacyCategory?: unknown): string[] {
  const names = typeof legacyCategory === 'string' ? legacyCategory.split(/\s+-\s+/) : []
  if (Array.isArray(tags)) {
    for (const tag of tags) if (typeof tag === 'string') names.push(tag)
  }
  return [...new Set(names.map(name => name.trim()).filter(Boolean))]
}

export function parseFrontmatter(raw: string): { meta: ParsedFrontmatter, body: string } {
  const normalized = raw.replace(/\r\n/g, '\n').trimStart()
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)

  const data: Record<string, unknown> = Object.create(null)
  let body = normalized

  if (match) {
    const front = match[1] ?? ''
    body = (match[2] ?? '').trim()

    // 编辑器使用标准 YAML 转义标题和标签，解析时保留引号、逗号等合法内容。
    try {
      const parsed: unknown = parseYaml(front)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) Object.assign(data, parsed)
    }
    catch {
      // 旧文件的 Frontmatter 格式不完整时沿用宽松解析，避免影响已有文章。
      for (const line of front.split('\n')) {
        // 嵌套的 seo.title 不能在解析失败时覆盖文章标题。
        if (/^\s/.test(line)) continue
        const idx = line.indexOf(':')
        if (idx === -1) continue
        const key = line.slice(0, idx).trim()
        const value = line.slice(idx + 1).trim()
        if (!key) continue

        if (value.startsWith('[') && value.endsWith(']')) {
          data[key] = value
            .slice(1, -1)
            .split(',')
            .map(item => item.trim().replace(/^['"]|['"]$/g, ''))
            .filter(Boolean)
        }
        else {
          data[key] = value.replace(/^['"]|['"]$/g, '')
        }
      }
    }
  }

  // 只读取公开字段，禁止把整个 Frontmatter 展开到页面头部。仅布尔值 true 关闭索引。
  const seo = data.seo && typeof data.seo === 'object' && !Array.isArray(data.seo)
    ? data.seo as Record<string, unknown> : undefined
  const meta: ParsedFrontmatter = {
    title: typeof data.title === 'string' ? data.title : '未命名文章',
    slug: typeof data.slug === 'string' ? data.slug : 'untitled',
    date: typeof data.date === 'string' ? data.date : '',
    updated: typeof data.updated === 'string' ? data.updated : undefined,
    tags: normalizeArticleTags(data.tags, data.category),
    // 未手动指定时留空，让阅读页与本地草稿按各自的正文字数估算阅读时长。
    readTime: typeof data.readTime === 'string' ? data.readTime : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    cover: typeof data.cover === 'string' ? data.cover : '',
    // 文章在中英文界面共用同一份正文。未标注语言的旧稿按站点默认中文处理。
    lang: typeof data.lang === 'string' && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(data.lang) ? data.lang : 'zh-CN',
    sources: parseSources(data.sources),
    seo: seo ? {
      title: typeof seo.title === 'string' ? seo.title.trim() || undefined : undefined,
      description: typeof seo.description === 'string' ? seo.description.trim() || undefined : undefined,
      noindex: seo.noindex === true
    } : undefined
  }

  return { meta, body }
}

interface MarkdownOptions {
  baseURL?: string
  preserveLineBreaks?: boolean
  belowTitle?: boolean
  lang?: string
  resolveImage?: (src: string) => string
}

export function renderMarkdown(markdown: string, options: MarkdownOptions = {}): { html: string, headings: TocHeading[] } {
  const renderInline = (text: string) => renderInlineText(text, options.baseURL || '/')
  const imageSource = (src: string) => escapeHtml(options.resolveImage?.(src) ?? src)
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  const headings: TocHeading[] = []
  const codeFence = /^```(\w*)\s*$/

  let i = 0
  let headingIdx = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''

    if (!line.trim()) {
      i++
      continue
    }

    // Markdown 中的围栏可能还没写完。段落中断与代码块识别必须一致，否则游标会卡在同一行。
    const fence = line.match(codeFence)
    if (fence) {
      const lang = fence[1] || 'text'
      const displayLang = lang === 'text' ? 'terminal' : lang
      const codeLines: string[] = []
      i++
      while (i < lines.length && !(lines[i] ?? '').startsWith('```')) {
        codeLines.push(lines[i] ?? '')
        i++
      }
      i++ // skip closing ```
      blocks.push(
        `<div class="md-terminal" data-lang="${escapeHtml(lang)}"><div class="md-terminal-bar"><span class="md-terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="md-terminal-lang">${escapeHtml(displayLang)}</span><div class="md-terminal-actions"></div></div><pre class="md-pre" data-lang="${escapeHtml(lang)}"><code>${escapeHtml(codeLines.join('\n'))}</code></pre></div>`
      )
      continue
    }

    // 图文模板文字仍按 Markdown 行内格式渲染，图片地址与普通图片使用同一校验。
    if (!(lines[i - 1] ?? '').trim()) {
      const imageText = readArticleImageTextBlock(lines, i)
      if (imageText && !(lines[i + imageText.consumed] ?? '').trim()) {
        const image = imageText.item.src
          ? '<img class="md-image-text-image" src="' + imageSource(imageText.item.src) + '" alt="' + escapeHtml(imageText.item.alt) + '" loading="lazy" decoding="async">'
          : '<span class="md-image-text-empty" aria-hidden="true"></span>'
        const paragraphs = imageText.text.split(/\n{2,}/).filter(part => part.trim())
        const text = '<div class="md-image-text-content">' + paragraphs.map(part => '<p>' + part.split('\n').map(renderInline).join('<br>') + '</p>').join('') + '</div>'
        blocks.push('<div class="md-image-text md-image-text-' + imageText.side + '">' + (imageText.side === 'left' ? image + text : text + image) + '</div>')
        i += imageText.consumed
        continue
      }
    }

    // 图片模板仍以 Markdown 文字保存，只输出经过校验的图片地址和文字。
    if (!(lines[i - 1] ?? '').trim()) {
      const gallery = readArticleGalleryBlock(lines, i)
      if (gallery && !(lines[i + gallery.consumed] ?? '').trim()) {
        if (gallery.items.some(item => item.src)) {
          const items = gallery.items.map(item => item.src
            ? '<img src="' + imageSource(item.src) + '" alt="' + escapeHtml(item.alt) + '" loading="lazy" decoding="async">'
            : '<span class="md-gallery-empty" aria-hidden="true"></span>').join('')
          blocks.push('<div class="md-gallery md-gallery-' + gallery.columns + '">' + items + '</div>')
        }
        i += gallery.consumed
        continue
      }
    }

    // 保存的空框只用于 Studio 排版，博客跳过标记，保留前后两个正文段落。
    if (!(lines[i - 1] ?? '').trim() && !(lines[i + 1] ?? '').trim()) {
      const image = readArticleImageBlock(line)
      if (image?.slot) {
        i++
        continue
      }
      if (image?.src) {
        // 只输出解析器校验过的数值；显式高度保留整张图片，未设高度时沿用原比例。
        const height = image.height === null ? '' : ';height:' + image.height + 'px;object-fit:fill'
        const offset = image.offsetX || image.offsetY ? ';transform:translate(' + image.offsetX + 'px,' + image.offsetY + 'px);position:relative;z-index:1' : ''
        const layout = image.width === null ? '' : ' style="width:' + image.width + '%;margin-left:' + ((100 - image.width) * image.position / 100) + '%;margin-right:0' + height + offset + '"'
        blocks.push('<img class="md-image" src="' + imageSource(image.src) + '" alt="' + escapeHtml(image.alt) + '"' + layout + ' loading="lazy" decoding="async">')
        i++
        continue
      }
    }

    // Vue / VitePress 风格提示块（::: info / tip / warning / danger / details）
    const callout = readCalloutLines(lines, i)
    if (callout) {
      const titleText = callout.title || defaultCalloutTitle(callout.kind, options.lang)
      const inner = renderMarkdown(callout.bodyLines.join('\n'), options).html
      const icon = `<span class="md-callout-icon" aria-hidden="true">${calloutIconSvg[callout.kind]}</span>`
      const label = `<span class="md-callout-title-text">${renderInline(titleText)}</span>`
      if (callout.kind === 'details') {
        blocks.push(
          `<details class="md-callout md-callout-details" data-callout="details"><summary class="md-callout-title">${icon}${label}</summary><div class="md-callout-body">${inner}</div></details>`
        )
      }
      else {
        blocks.push(
          `<div class="md-callout md-callout-${callout.kind}" data-callout="${callout.kind}"><p class="md-callout-title">${icon}${label}</p><div class="md-callout-body">${inner}</div></div>`
        )
      }
      i += callout.consumed
      continue
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push('<hr class="md-hr" />')
      i++
      continue
    }

    // 标题只接受一至六个井号和非空正文，段落中断规则需与此保持一致。
    const heading = line.match(/^(#{1,6})[ \t]+(\S.*)$/)
    if (heading) {
      const level = heading[1]!.length as TocHeading['level']
      const rawText = heading[2]!.trim()
      headingIdx++
      const id = slugifyHeading(rawText, headingIdx)
      headings.push({ id, text: rawText, level })
      // 页面标题独占 H1。只调整 HTML 标签，保留编辑器层级、目录锚点和原有的视觉样式。
      const tag = options.belowTitle ? Math.min(6, level + 1) : level
      blocks.push(`<h${tag} id="${id}" class="md-h${level}">${renderInline(rawText)}</h${tag}>`)
      i++
      continue
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && (lines[i] ?? '').startsWith('>')) {
        quoteLines.push((lines[i] ?? '').replace(/^>\s?/, ''))
        i++
      }
      blocks.push(`<blockquote class="md-quote">${quoteLines.map(renderInline).join('<br />')}</blockquote>`)
      continue
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i] ?? '')) {
        items.push(`<li>${renderInline((lines[i] ?? '').replace(/^[-*]\s+/, ''))}</li>`)
        i++
      }
      blocks.push(`<ul class="md-ul">${items.join('')}</ul>`)
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i] ?? '')) {
        items.push(`<li>${renderInline((lines[i] ?? '').replace(/^\d+\.\s+/, ''))}</li>`)
        i++
      }
      blocks.push(`<ol class="md-ol">${items.join('')}</ol>`)
      continue
    }

    // Paragraph
    const paraLines: Array<{ text: string, hardBreak: boolean }> = []
    while (
      i < lines.length
      && (lines[i] ?? '').trim()
      && !codeFence.test(lines[i] ?? '')
      && !CALLOUT_OPEN_RE.test(lines[i] ?? '')
      && !(lines[i] ?? '').startsWith('>')
      && !/^(#{1,6})[ \t]+\S/.test(lines[i] ?? '')
      && !/^[-*]\s+/.test(lines[i] ?? '')
      && !/^\d+\.\s+/.test(lines[i] ?? '')
      && !/^---+$/.test((lines[i] ?? '').trim())
    ) {
      const rawLine = lines[i] ?? ''
      // 文章支持 Markdown 的显式硬换行；普通换行仍合并为空格。
      const hardBreak = !options.preserveLineBreaks && /(?: {2,}|\\)$/.test(rawLine)
      const text = hardBreak && rawLine.endsWith('\\') ? rawLine.slice(0, -1).trim() : rawLine.trim()
      paraLines.push({ text, hardBreak })
      i++
    }
    // 短内容需要保留原有换行；文章默认仍按普通 Markdown 段落合并行。
    const segments: string[] = []
    let segment: string[] = []
    for (const [index, part] of paraLines.entries()) {
      segment.push(part.text)
      if ((options.preserveLineBreaks || part.hardBreak) && index < paraLines.length - 1) {
        segments.push(renderInline(segment.join(' ')))
        segment = []
      }
    }
    if (segment.length) segments.push(renderInline(segment.join(' ')))
    const paragraph = segments.join('<br />')
    blocks.push(`<p class="md-p">${paragraph}</p>`)
  }

  return { html: blocks.join('\n'), headings }
}

export function parseMarkdownDocument(raw: string): ParsedMarkdown {
  const { meta, body } = parseFrontmatter(raw)
  const { html, headings } = renderMarkdown(body, { belowTitle: true, lang: meta.lang })
  return { meta, body, html, headings }
}
