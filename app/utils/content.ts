/**
 * 站点内容统一加载入口。
 *
 * 所有可维护数据都以文件形式存放在 `app/content/` 下，组件与页面只读取这里导出的结果：
 * - 文章正文：`app/content/articles/*.md`（由 `~/utils/articles` 解析）
 * - 站点、常用网站、友链与关于页：`app/content/config/<页面>/<语言>.yaml`
 * - 碎碎念：`app/content/notes/notes.yaml`（按记录时间排序）
 *
 * 日常维护只需编辑上述数据文件，无需改动组件代码。
 */

import { shallowReactive } from 'vue'
import { parse } from 'yaml'
import { configFiles, noteItems } from './pageFiles'
import type { CoverDomains } from '#shared/articleCover'
import type { ConfigLocale } from '#shared/contentLocale'

// 页面配置必须是 YAML 映射；解析失败时报告文件名，方便定位配置错误。
function readConfig(files: typeof configFiles, filename: string): Record<string, unknown> {
  const raw = files['../content/config/' + filename]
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
  tags: string[]
}

function linkText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

// 友链标签兼容单字符串与字符串数组，过滤空项并去重保留原有顺序。
function readFriendTags(value: unknown): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? [trimmed] : []
  }
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const tags: string[] = []
  for (const entry of value) {
    const trimmed = linkText(entry)
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    tags.push(trimmed)
  }
  return tags
}

// 两类链接都允许保存空模板。只在读取时过滤未填完的条目，确保卡片、分类筛选与侧栏计数一致。
function readLinks(files: typeof configFiles, filename: string, nameKey: 'title' | 'name') {
  const { items } = readConfig(files, filename)
  if (items === null) return [] // 删掉最后一条，留下单独的 items: 也是空配置。
  if (!Array.isArray(items)) throw new Error(`[内容配置] ${filename} 的 items 必须是列表`)
  return items.flatMap((item: Record<string, unknown>) => {
    const name = linkText(item?.[nameKey])
    const url = linkText(item?.url)
    if (!name || !/^https?:\/\//i.test(url) || !URL.canParse(url)) return []
    return [{ name, url, desc: linkText(item.desc), item }]
  })
}

/* -------------------------------------------------------------------------- */
/* 碎碎念                                                                      */
/* -------------------------------------------------------------------------- */

export { noteTags, type NoteItem, type NoteTag } from '#shared/notes'

export const notes = shallowReactive(noteItems)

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
function loadContent(files: typeof configFiles, locale: ConfigLocale) {
  const siteConfig = readConfig(files, `site/${locale}.yaml`) as unknown as SiteConfig
  const about = readConfig(files, `about/${locale}.yaml`) as unknown as AboutConfig
  return {
    siteConfig,
    siteGitHubLink: resolveSiteGitHubLink(siteConfig.githubUrl),
    siteLinks: readLinks(files, `sites/${locale}.yaml`, 'title').map(({ name, url, desc, item }): SiteLinkItem => ({
      title: name, url, desc, category: linkText(item.category), logo: linkText(item.logo), invertDark: item.invertDark === true
    })),
    friends: readLinks(files, `friends/${locale}.yaml`, 'name').map(({ name, url, desc, item }): FriendItem => ({
      name, url, desc, avatar: linkText(item.avatar), group: linkText(item.group), tags: readFriendTags(item.tag)
    })),
    about: { ...about, sections: sectionCopy(about.sections) }
  }
}

function loadLocales(files: typeof configFiles) {
  return { 'zh-CN': loadContent(files, 'zh-CN'), 'en-US': loadContent(files, 'en-US') }
}

export const contentByLocale = shallowReactive(loadLocales(configFiles))

if (import.meta.hot) {
  // 原地更新已保存的阅读数据，避免 Vite 重建布局并打断编辑器中的保存或切换。
  import.meta.hot.accept('./pageFiles', (updated) => {
    if (!updated) return
    Object.assign(contentByLocale, loadLocales(updated.configFiles))
    const next: typeof noteItems = updated.noteItems
    if (next.length !== notes.length || next.some((item, i) => item !== notes[i])) {
      notes.splice(0, notes.length, ...next)
    }
  })
}
