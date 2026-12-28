import { z } from 'zod'
import { noteTags } from '../shared/notes'

const text = z.string()
const required = text.trim().min(1)

// 保存和构建共用校验。分别检查公历日期与 24 小时时间，不经 Date 转换或自动进位。
const day = z.iso.date()
const minute = z.iso.time({ precision: -1 })
export function notesSchema(english = false) {
  return z.array(z.object({
    date: z.string().refine(value => value[10] === ' '
      && day.safeParse(value.slice(0, 10)).success && minute.safeParse(value.slice(11)).success, {
      message: english ? 'Enter a valid date and time (YYYY-MM-DD HH:mm).' : '请填写有效的日期和时间（YYYY-MM-DD HH:mm）'
    }),
    tag: z.enum(noteTags),
    // 多段正文只在读取时合并，写入时保留原始列表、注释与空行。
    body: z.union([required, z.array(required).min(1).transform(parts => parts.join('\n\n'))])
  }))
}

// 网站和友链都允许先存空模板。空引号、留空的键和省略的字段都有效，已填的网址仍须是 HTTP(S)。
const linkUrl = z.union([text.trim().length(0), z.url({ protocol: /^https?$/ })]).nullish()
const friendTag = z.union([text, z.array(text.nullish())]).nullish()
const techs = z.array(z.object({ name: required, note: text, logo: text, invertDark: z.boolean().optional() }))
const position = z.number().min(0).max(100)
const section = z.object({ title: text.optional(), description: text.optional() })

// 按页面实际消费的字段校验。校验结果不参与序列化，保留 Studio 或作者添加的扩展字段。
export const configSchemas = {
  sites: z.object({
    items: z.array(z.object({
      title: text.nullish(), desc: text.nullish(), category: text.nullish(), url: linkUrl,
      logo: text.nullish(), invertDark: z.union([z.boolean(), z.literal('')]).nullish()
    })).nullable()
  }),
  friends: z.object({
    items: z.array(z.object({
      name: text.nullish(), url: linkUrl,
      desc: text.nullish(), avatar: text.nullish(), group: text.nullish(), tag: friendTag
    })).nullable()
  }),
  about: z.object({
    profile: z.object({
      greeting: required, tagline: text, birthTag: text, badges: z.array(text),
      portrait: text.optional(), seoDescription: text.optional()
    }),
    sections: z.record(text, section).optional(),
    deskImage: text,
    devices: z.array(z.object({
      id: required, role: text, name: required, shortName: text, desc: text, image: text,
      icon: z.enum(['laptop', 'server', 'monitor', 'keyboard', 'mouse', 'gamepad', 'mic', 'headphones', 'smartphone']),
      deskPos: z.object({ x: position, y: position })
    })),
    techs, tools: techs, models: techs,
    games: z.array(z.object({ name: required, genre: text, desc: text, image: text })),
    personality: z.object({
      mbti: text, archetype: text, mascot: text, summary: text,
      dimensions: z.array(z.object({ letter: z.enum(['I', 'E', 'N', 'S', 'T', 'F', 'J', 'P']), title: text, desc: text }))
    }),
    futureStatus: z.object({ title: text, badge: text, subtitle: text }),
    socials: z.array(z.object({
      key: required, name: required, handle: text, logo: text.optional(), invertDark: z.boolean().optional(),
      icon: z.enum(['mail', 'message', 'tv', 'globe']).optional()
    }))
  })
}
