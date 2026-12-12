/**
 * 站点内容统一加载入口。
 *
 * 所有可维护数据都以文件形式存放在 `app/content/` 下，组件与页面只读取这里导出的结果：
 * - 文章正文：`app/content/articles/*.md`（由 `~/utils/articles` 解析）
 * - 站点、常用网站、友链与关于页：`app/content/config/<页面>/<语言>.yaml`
 * - 碎碎念：`app/content/notes/YYYY-MM.yaml`（按月归档）
 *
 * 日常维护只需编辑上述数据文件，无需改动组件代码。
 */

import { parse } from 'yaml'
import type { CoverDomains } from '#shared/articleCover'
import type { ConfigLocale } from '#shared/contentLocale'
import type { NoteItem } from '#shared/notes'

const configFiles = import.meta.glob<string>('../content/config/*/*.yaml', {
  eager: true, query: '?raw', import: 'default'
})

// 页面配置必须是 YAML 映射；解析失败时报告文件名，方便定位配置错误。
function readConfig(filename: string): Record<string, unknown> {
  const raw = configFiles['../content/config/' + filename]
  if (raw === undefined) throw new Error(`[内容配置] 缺少 ${filename}`)
  try {
    const data: unknown = parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('配置必须是键值映射')
    }
    return data as Record<string, unknown>
  }
  catch (error) {
    throw new Error(`[内容配置] ${filename} 解析失败：${error instanceof Error ? error.message : String(error)}`)
  }
}

function contentItems<T>(filename: string): T[] {
  const data = readConfig(filename)
  if (!Array.isArray(data.items)) throw new Error(`[内容配置] ${filename} 的 items 必须是列表`)
  return data.items as T[]
}

/* -------------------------------------------------------------------------- */
/* 站点基础配置                                                                */
/* -------------------------------------------------------------------------- */

export interface SiteConfig {
  brand: string
  /** 站点/系统全名，用于页面标题、面包屑与首页主标题 */
  name: string
  subtitle: string
  homeDescription?: string
  homeSeoDescription?: string
  pageSeoDescriptions?: Partial<Record<'library' | 'archive' | 'notes' | 'sites' | 'friends', string>>
  siteUrl: string
  coverDomains?: CoverDomains
  githubUrl?: string | null
  avatar: string
  /** 群号是可复制的标识，旧配置没有群号时仍可按群名查找。 */
  fanGroupNumber?: string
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

export const defaultSiteHeroImage = 'hero-keqing.jpg'

function resolveSiteGitHubLink(configured: SiteConfig['githubUrl']) {
  // 旧文件缺少字段时沿用原地址；清空字段则隐藏入口。公开页面同样校验原文里的链接。
  const value = configured === undefined ? 'https://github.com/kertoriy/blog' : configured
  if (typeof value !== 'string') return null
  const link = URL.parse(value.trim())
  if (!link || link.protocol !== 'https:' || link.host !== 'github.com' || link.username || link.password
    || !/^\/[\w-]+(?:\/[\w.-]+)?\/?$/.test(link.pathname)) return null

  const label = link.pathname.replace(/^\//, '').replace(/\/$/, '')
  return { href: link.href, label, isRepository: label.includes('/') }
}

export function resolveSiteHeroImage(baseURL: string, siteConfig: SiteConfig) {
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

/* -------------------------------------------------------------------------- */
/* 碎碎念                                                                      */
/* -------------------------------------------------------------------------- */

export { noteTags, type NoteItem, type NoteTag } from '#shared/notes'

const noteIndex = import.meta.glob<NoteItem[]>('../content/notes/*.yaml', {
  query: '?note-index',
  import: 'default',
  eager: true
})

// 各月合成一条时间线，同日多条记录按作者在 YAML 中的排列顺序展示。
export const notes = Object.values(noteIndex).flat()
  .sort((a, b) => b.date.localeCompare(a.date) || a.offset - b.offset)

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
function sectionCopy(overrides: Partial<Record<AboutSectionKey, Partial<AboutSectionCopy>>> | undefined) {
  return Object.fromEntries(
    (Object.keys(aboutSectionDefaults) as AboutSectionKey[]).map((key) => {
      const defaults = aboutSectionDefaults[key]
      const custom = overrides?.[key]
      return [key, {
        title: (typeof custom?.title === 'string' && custom.title.trim()) || defaults.title,
        description: typeof custom?.description === 'string' ? custom.description : defaults.description
      }]
    })
  ) as Record<AboutSectionKey, AboutSectionCopy>
}

interface AboutConfig {
  profile: AboutProfile
  sections?: Partial<Record<AboutSectionKey, Partial<AboutSectionCopy>>>
  deskImage: string
  devices: AboutDevice[]
  techs: AboutTech[]
  tools: AboutTech[]
  models: AboutTech[]
  games: AboutGame[]
  personality: AboutPersonality
  futureStatus: AboutFutureStatus
  socials: AboutSocial[]
}

// 各语言独立维护完整配置，列表的顺序、数量与链接可以不同，不能按下标套用另一份内容。
function loadContent(locale: ConfigLocale) {
  const siteConfig = readConfig(`site/${locale}.yaml`) as unknown as SiteConfig
  const about = readConfig(`about/${locale}.yaml`) as unknown as AboutConfig
  return {
    siteConfig,
    siteGitHubLink: resolveSiteGitHubLink(siteConfig.githubUrl),
    siteLinks: contentItems<SiteLinkItem>(`sites/${locale}.yaml`).map(item => ({
      ...item, invertDark: item.invertDark === true
    })),
    friends: contentItems<FriendItem>(`friends/${locale}.yaml`),
    about: { ...about, sections: sectionCopy(about.sections) }
  }
}

export const contentByLocale = {
  'zh-CN': loadContent('zh-CN'),
  'en-US': loadContent('en-US')
}
