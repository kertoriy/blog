/**
 * 站点内容统一加载入口。
 *
 * 所有可维护数据都以文件形式存放在 `app/content/` 下，组件与页面只读取这里导出的结果：
 * - 文章正文：`app/content/articles/*.md`（由 `~/utils/articles` 解析）
 * - 站点配置：`app/content/site.md`
 * - 常用网站：`app/content/sites.md`
 * - 友链：`app/content/friends.md`
 * - 碎碎念：`app/content/notes/*.md`（一条记录一个文件，文件名格式见下方注释）
 * - 关于页面：`app/content/about.md`
 * - 作息计划与打卡：`app/content/routine.md`
 *
 * 日常维护只需编辑上述数据文件，无需改动组件代码。
 */

import { parse } from 'yaml'
import aboutRaw from '~/content/about.md?raw'
import friendsRaw from '~/content/friends.md?raw'
import routineRaw from '~/content/routine.md?raw'
import siteRaw from '~/content/site.md?raw'
import sitesRaw from '~/content/sites.md?raw'
import { renderMarkdown } from './markdown'

// 结构化页面依赖稳定的字段和关联 ID；从 Markdown 的 YAML 配置区读取，
// 配置缺失或格式错误时直接提示文件名，避免静默丢失数据。
function parseContentDocument(raw: string, filename: string): Record<string, unknown> {
  const match = raw.replace(/^\uFEFF/, '').match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) throw new Error(`[内容配置] ${filename} 缺少 YAML 配置区`)
  try {
    const data: unknown = parse(match[1]!)
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('配置区必须是键值映射')
    }
    return data as Record<string, unknown>
  }
  catch (error) {
    throw new Error(`[内容配置] ${filename} 解析失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

function contentItems<T>(data: Record<string, unknown>, filename: string): T[] {
  if (!Array.isArray(data.items)) throw new Error(`[内容配置] ${filename} 的 items 必须是列表`)
  return data.items as T[]
}

const aboutFile = parseContentDocument(aboutRaw, 'about.md')
const friendsFile = parseContentDocument(friendsRaw, 'friends.md')
const routineFile = parseContentDocument(routineRaw, 'routine.md')
const siteFile = parseContentDocument(siteRaw, 'site.md')
const sitesFile = parseContentDocument(sitesRaw, 'sites.md')

/* -------------------------------------------------------------------------- */
/* 站点基础配置                                                                */
/* -------------------------------------------------------------------------- */

export interface SiteConfig {
  brand: string
  /** 站点/系统全名，用于页面标题、面包屑与首页主标题 */
  name: string
  subtitle: string
  siteUrl: string
  githubUrl?: string | null
  avatar: string
  fanGroupQr: string
  fanGroupName: string
  fanGroupDesc: string
  fanGroupNote: string
  heroImage: string
  launchedAt: string
  baseViews: number
  baseVisitors: number
  copyright: string
  icp: string
  icpUrl: string
}

export const siteConfig = siteFile as unknown as SiteConfig
export const defaultSiteHeroImage = 'hero-keqing.jpg'

function resolveSiteGitHubLink(configured = siteConfig.githubUrl) {
  // 旧文件缺少字段时沿用原地址；清空字段则隐藏入口。公开页面同样校验原文里的链接。
  const value = configured === undefined ? 'https://github.com/kertoriy/blog' : configured
  if (typeof value !== 'string') return null
  const link = URL.parse(value.trim())
  if (!link || link.protocol !== 'https:' || link.host !== 'github.com' || link.username || link.password
    || !/^\/[\w-]+(?:\/[\w.-]+)?\/?$/.test(link.pathname)) return null

  const label = link.pathname.replace(/^\//, '').replace(/\/$/, '')
  return { href: link.href, label, isRepository: label.includes('/') }
}

export const siteGitHubLink = resolveSiteGitHubLink()

export function resolveSiteHeroImage(baseURL: string) {
  const configured = typeof siteConfig.heroImage === 'string' ? siteConfig.heroImage.trim() : ''
  const image = configured || defaultSiteHeroImage
  // Studio 上传的是公开地址，只有 public 目录中的相对路径才需要加部署前缀。
  return /^https?:\/\//i.test(image) ? image : `${baseURL}${image.replace(/^\//, '')}`
}

/* -------------------------------------------------------------------------- */
/* 常用网站                                                                    */
/* -------------------------------------------------------------------------- */

export interface SiteLinkItem {
  title: string
  desc: string
  category: string
  url: string
  /** 网站 Logo 路径（支持 public/sites/*.svg 本地路径或在线 favicon URL） */
  logo: string
  /** 深色模式下是否自动反色（适用于 ChatGPT、GitHub 等纯黑单色品牌图标） */
  invertDark?: boolean
}

export const siteLinks = contentItems<SiteLinkItem>(sitesFile, 'sites.md').map(item => ({
  ...item,
  invertDark: item.invertDark === true
}))

/* -------------------------------------------------------------------------- */
/* 友链                                                                        */
/* -------------------------------------------------------------------------- */

export interface FriendItem {
  name: string
  desc: string
  url: string
  /** 博主头像路径（支持 public/friends/*.svg 或在线图片 URL，加载失败回退首字母） */
  avatar: string
  group: string
  tag: string
}

export const friends = contentItems<FriendItem>(friendsFile, 'friends.md')

/* -------------------------------------------------------------------------- */
/* 碎碎念                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * 一条碎碎念 = 一个 Markdown 文件，放在 `app/content/notes/` 下。
 * 文件名固定格式：`YYYY-MM-DD-标签.md`，例如：
 *
 * - `2026-11-23-随想.md` → 2026-11-23 / 随想
 * - `2026-11-22-折腾.md` → 2026-11-22 / 折腾
 *
 * 同一天需要记多条时，在末尾追加序号区分：`2026-11-23-随想-2.md`。
 * 文件正文直接使用 Markdown，无需 frontmatter；保留单换行与空行分段。
 */

const NOTE_TAGS = ['随想', '折腾', '灵感', '日常'] as const

export type NoteTag = typeof NOTE_TAGS[number]

export const noteTags: NoteTag[] = [...NOTE_TAGS]

export interface NoteItem {
  id: string
  /** 发布日期，格式：YYYY-MM-DD */
  date: string
  /** 统一标签（与顶部筛选栏一一对应） */
  tag: NoteTag
  /** Markdown 源文，用于站点统计 */
  content: string
  /** 经过 HTML 转义和 Markdown 渲染的正文 */
  html: string
}

const noteFileModules = import.meta.glob<string>('../content/notes/*.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

const NOTE_FILE_PATTERN = /^(\d{4}-\d{2}-\d{2})-([^\s-]+)(?:-(\d+))?$/

function parseNoteFile(baseName: string, raw: string): NoteItem | null {
  const matched = baseName.match(NOTE_FILE_PATTERN)
  const [, date, tag] = matched ?? []
  const month = date ? Number(date.slice(5, 7)) : 0
  const day = date ? Number(date.slice(8, 10)) : 0

  if (
    !matched
    || !date
    || !NOTE_TAGS.includes(tag as NoteTag)
    || month < 1
    || month > 12
    || day < 1
    || day > 31
  ) {
    if (import.meta.dev) {
      console.warn(
        `[碎碎念] 跳过无法解析的文件：${baseName}.md，文件名应为 YYYY-MM-DD-标签.md（标签限：${NOTE_TAGS.join(' / ')}）`
      )
    }
    return null
  }

  const content = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()

  if (!content) {
    if (import.meta.dev) {
      console.warn(`[碎碎念] 跳过内容为空的文件：${baseName}.md`)
    }
    return null
  }

  return {
    id: baseName,
    date,
    tag: tag as NoteTag,
    content,
    html: renderMarkdown(content, { preserveLineBreaks: true }).html
  }
}

export const notes: NoteItem[] = Object.entries(noteFileModules)
  .map(([path, raw]) => parseNoteFile(path.split('/').pop()?.replace(/\.md$/, '') ?? '', raw))
  .filter((note): note is NoteItem => note !== null)
  .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))

/* -------------------------------------------------------------------------- */
/* 关于页面                                                                    */
/* -------------------------------------------------------------------------- */

export interface AboutProfile {
  greeting: string
  tagline: string
  birthTag: string
  badges: string[]
  portrait?: string
  seoDescription?: string
}

export type AboutDeviceIcon =
  | 'laptop'
  | 'server'
  | 'monitor'
  | 'keyboard'
  | 'mouse'
  | 'gamepad'
  | 'mic'
  | 'headphones'
  | 'smartphone'

export interface AboutDevice {
  id: string
  role: string
  name: string
  shortName: string
  desc: string
  image: string
  icon: AboutDeviceIcon
  deskPos: {
    x: number
    y: number
  }
}

export interface AboutTech {
  name: string
  note: string
  logo: string
  invertDark?: boolean
}

export interface AboutGame {
  name: string
  genre: string
  desc: string
  image: string
}

export interface IntpDimension {
  letter: 'I' | 'E' | 'N' | 'S' | 'T' | 'F' | 'J' | 'P'
  title: string
  desc: string
}

export interface AboutPersonality {
  mbti: string
  archetype: string
  mascot: string
  summary: string
  dimensions: IntpDimension[]
}

export interface AboutFutureStatus {
  title: string
  badge: string
  subtitle: string
}

export interface AboutSocial {
  key: string
  name: string
  handle: string
  logo?: string
  invertDark?: boolean
  icon?: 'mail' | 'message' | 'tv' | 'globe'
}

type AboutSectionCopy = { title: string, description: string }
const aboutSectionDefaults = {
  devices: {
    title: '开发 の 设备',
    description: '双主机与双屏桌搭全览，点击桌面标记查看对应配置与分工。'
  },
  techs: {
    title: '喜欢 の 技术',
    description: '从后端业务、前端界面到移动端、数据库中间件与容器运维，都是日常真正写得顺手的工具。'
  },
  tools: {
    title: '喜欢 の 工具',
    description: '顺手的编辑器与 AI 编程智能体协同工作，把重复劳动交给工具，把时间留给架构与细节。'
  },
  models: {
    title: '钟爱 の 模型',
    description: '不同模型各有锋芒——写代码、看设计、理思路、聊创意，按场景切换最合拍的思考伙伴。'
  },
  games: {
    title: '喜欢 の 游戏',
    description: '写代码之余的放松片刻——漫步提瓦特的山水与灯火，在原声里慢下来。'
  },
  socials: {
    title: '联系方式',
    description: '可复制账号或邮箱，欢迎交流技术、设计与折腾日常。'
  },
} satisfies Record<string, AboutSectionCopy>
type AboutSectionKey = keyof typeof aboutSectionDefaults

// 旧内容未配置章节文案时保留原展示。显式清空说明则隐藏该段落。
const aboutSectionOverrides = aboutFile.sections as Partial<Record<AboutSectionKey, Partial<AboutSectionCopy>>> | undefined
export const aboutSectionCopy = Object.fromEntries(
  (Object.keys(aboutSectionDefaults) as AboutSectionKey[]).map((key) => {
    const defaults = aboutSectionDefaults[key]
    const custom = aboutSectionOverrides?.[key]
    return [key, {
      title: (typeof custom?.title === 'string' && custom.title.trim()) || defaults.title,
      description: typeof custom?.description === 'string' ? custom.description : defaults.description
    }]
  })
) as Record<AboutSectionKey, AboutSectionCopy>

export const aboutProfile = aboutFile.profile as AboutProfile
export const aboutDeskImage = aboutFile.deskImage as string
export const aboutDevices = aboutFile.devices as AboutDevice[]
export const aboutTechs = aboutFile.techs as AboutTech[]
export const aboutTools = aboutFile.tools as AboutTech[]
export const aboutModels = aboutFile.models as AboutTech[]
export const aboutGames = aboutFile.games as AboutGame[]
export const aboutPersonality = aboutFile.personality as AboutPersonality
export const aboutFutureStatus = aboutFile.futureStatus as AboutFutureStatus
export const aboutSocials = aboutFile.socials as AboutSocial[]

/* -------------------------------------------------------------------------- */
/* 作息打卡                                                                    */
/* -------------------------------------------------------------------------- */

export interface RoutinePlanItem {
  id: string
  time: string
  start: string
  end: string
  title: string
  desc: string
  advice?: string
  category: '生活' | '工作' | '休整' | '就餐' | '学习' | '娱乐' | '睡眠'
  icon: string
}

// Studio 确认实际时间后写入 completed，保留旧状态以读取历史记录。
export type RoutineCheckStatus = 'completed' | 'on-time' | 'early' | 'delayed' | 'pending' | 'skipped'

export interface RoutineCheckItem {
  planId: string
  actualTime: string
  status: RoutineCheckStatus
  statusText: string
  note: string
}

export interface RoutineDailyLog {
  date: string
  weekday: string
  tag: string
  summary: string
  completionRate: number
  items: RoutineCheckItem[]
}

export interface RoutineMeta {
  title: string
  subtitle: string
  targetWakeup: string
  targetBedtime: string
  targetSleepHours: number
  targetDeepWorkHours: number
  streakDays: number
}

export const routineMeta = routineFile.meta as RoutineMeta
export const routinePlans = routineFile.plans as RoutinePlanItem[]
export const routineDailyLogs = routineFile.dailyLogs as RoutineDailyLog[]
