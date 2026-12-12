import { z } from 'zod'
import { noteTags } from '../shared/notes'

const text = z.string()
const required = text.trim().min(1)

// 开发时保存与 Vite 构建共用日期、月份和正文规则，避免写出页面无法加载的记录。
export function monthlyNotesSchema(month: string, english = false) {
  return z.array(z.object({
    date: z.iso.date().refine(date => date.startsWith(month + '-'), {
      message: english ? `Date must be in ${month}` : `日期必须属于 ${month}`
    }),
    tag: z.enum(noteTags),
    // 多段正文只在读取时合并，写入时保留原始列表、注释与空行。
    body: z.union([required, z.array(required).min(1).transform(parts => parts.join('\n\n'))])
  }))
}

const url = z.url({ protocol: /^https?$/ })
const techs = z.array(z.object({ name: required, note: text, logo: text, invertDark: z.boolean().optional() }))
const position = z.number().min(0).max(100)
const section = z.object({ title: text.optional(), description: text.optional() })

// 按页面实际消费的字段校验。校验结果不参与序列化，保留 Studio 或作者添加的扩展字段。
export const configSchemas = {
  sites: z.object({
    items: z.array(z.object({
      title: required, desc: text, category: required, url, logo: text, invertDark: z.boolean().optional()
    }))
  }),
  friends: z.object({
    items: z.array(z.object({ name: required, desc: text, url, avatar: text, group: required, tag: text }))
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
