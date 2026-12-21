import { createError, defineEventHandler } from 'h3'
import { findLocalArticle, signArticleOriginal } from '../server/utils/localArticles'
import { readLocalRequest } from './localRequest'

export default defineEventHandler(async event => {
  const { slug, includeOriginal } = await readLocalRequest(event, ['POST'], 4096)
  if (typeof slug !== 'string' || !slug) throw createError({ statusCode: 400, message: '文章地址无效' })
  const { filename, meta, body, revision, raw } = await findLocalArticle(slug)
  // 删除确认等只读场景不分发可用于撤销的原文。
  const original = includeOriginal === true ? { raw, signature: signArticleOriginal(slug, raw) } : undefined
  return { filename, meta, body, revision, original }
})
