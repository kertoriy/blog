import { defineEventHandler, createError, getMethod } from 'h3'
import { normalizeArticleTags } from '../app/utils/markdown'
import { isArticleDate } from '../shared/articleDate'
import { assertArticleTagLimits, createLocalArticle, restoreLocalArticle, trashLocalArticle, updateLocalArticle } from '../server/utils/localArticles'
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
    if (!slug || !/^[a-f0-9]{64}$/.test(revision)) throw createError({ statusCode: 400, message: '文章地址或版本无效' })
    if (method === 'DELETE') return trashLocalArticle(slug, revision)
    if (typeof input.raw !== 'string') throw createError({ statusCode: 400, message: '缺少文章原文' })
    return restoreLocalArticle(slug, revision, input.raw, field('signature', 64))
  }
  const title = field('title', 160)
  const date = field('date', 10)
  const summary = input.summary
  if (typeof summary !== 'string' || summary.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(summary)) {
    throw createError({ statusCode: 400, message: '摘要格式不正确' })
  }
  const cover = field('cover', 2048)
  // 允许无日期的旧稿沿用原值，新文章必须填写完整日期。
  const validDate = (editing && !date) || isArticleDate(date)
  if (!title || !slug || !validDate) {
    throw createError({ statusCode: 400, message: '请检查文章标题、日期和地址' })
  }
  if (!Array.isArray(input.tags)
    || input.tags.some(tag => typeof tag !== 'string' || !tag.trim() || /[\r\n\u0000-\u001f]/.test(tag))) {
    throw createError({ statusCode: 400, message: '标签格式不正确' })
  }
  if (typeof input.body !== 'string' || input.body.length > 900000 || !input.body.trim()) {
    throw createError({ statusCode: 400, message: '请填写文章正文' })
  }

  // 兼容仍提交分类的旧版编辑器，新的文章文件只保存一份标签。
  const tags = normalizeArticleTags(input.tags, input.category === undefined ? undefined : field('category', 80))
  if (editing) {
    return updateLocalArticle(slug, field('revision', 64), { title, date, summary, cover, tags }, input.body)
  }

  assertArticleTagLimits(tags)
  const frontmatter = [
    '---', `title: ${JSON.stringify(title)}`, `slug: ${JSON.stringify(slug)}`,
    `date: ${JSON.stringify(date)}`,
    `tags: ${JSON.stringify(tags)}`, `cover: ${JSON.stringify(cover)}`,
    `summary: ${JSON.stringify(summary)}`, '---'
  ].join('\n')
  return createLocalArticle(slug, `${frontmatter}\n${input.body.trim()}\n`)
})
