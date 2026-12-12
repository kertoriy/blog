import { defineEventHandler, createError, getMethod } from 'h3'
import { createLocalArticle, restoreLocalArticle, trashLocalArticle, updateLocalArticle } from '../server/utils/localArticles'
import { readLocalRequest } from './localRequest'

export default defineEventHandler(async (event) => {
  const method = getMethod(event)
  const input = await readLocalRequest(event, ['POST', 'PUT', 'PATCH', 'DELETE'], method === 'DELETE' ? 4096 : undefined)
  const editing = method === 'PUT'
  const field = (name: string, max: number) => {
    const value = input[name]
    if (typeof value !== 'string' || value.length > max || /[\r\n\u0000-\u001f]/.test(value)) {
      throw createError({ statusCode: 400, message: `${name} 格式不正确` })
    }
    return value.trim()
  }
  const slug = field('slug', 100)
  if (method === 'DELETE' || method === 'PATCH') {
    const revision = field('revision', 64)
    if (!slug || !/^[a-f0-9]{64}$/.test(revision)) throw createError({ statusCode: 400, message: '文章标识或版本无效' })
    if (method === 'DELETE') return trashLocalArticle(slug, revision)
    if (typeof input.raw !== 'string') throw createError({ statusCode: 400, message: '缺少文章原文' })
    return restoreLocalArticle(slug, revision, input.raw, field('signature', 64))
  }
  const title = field('title', 160)
  const date = field('date', 10)
  const category = field('category', 80)
  const summary = input.summary
  if (typeof summary !== 'string' || summary.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(summary)) {
    throw createError({ statusCode: 400, message: '摘要格式不正确' })
  }
  const cover = field('cover', 2048)
  const parsedDate = new Date(`${date}T00:00:00Z`)
  // 无日期的旧文章可以沿用原值；有日期时校验实际日历，避免 2 月 30 日被顺延。
  const validDate = editing && !date || /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date
  if (!title || !slug || !validDate) {
    throw createError({ statusCode: 400, message: '请填写标题、日期和有效的文章标识' })
  }
  if (!Array.isArray(input.tags) || input.tags.length > 20
    || input.tags.some(tag => typeof tag !== 'string' || !tag.trim() || tag.length > 50 || /[\r\n\u0000-\u001f]/.test(tag))) {
    throw createError({ statusCode: 400, message: '标签格式不正确' })
  }
  if (typeof input.body !== 'string' || input.body.length > 900000 || !input.body.trim()) {
    throw createError({ statusCode: 400, message: '请填写文章正文' })
  }

  const tags = (input.tags as string[]).map(tag => tag.trim())
  if (editing) {
    return updateLocalArticle(slug, field('revision', 64), { title, date, category, summary, cover, tags }, input.body)
  }

  const frontmatter = [
    '---', `title: ${JSON.stringify(title)}`, `slug: ${JSON.stringify(slug)}`,
    `date: ${JSON.stringify(date)}`, `category: ${JSON.stringify(category || '随笔')}`,
    `tags: ${JSON.stringify(tags)}`, `cover: ${JSON.stringify(cover)}`,
    `summary: ${JSON.stringify(summary)}`, '---'
  ].join('\n')
  return createLocalArticle(slug, `${frontmatter}\n${input.body.trim()}\n`)
})
