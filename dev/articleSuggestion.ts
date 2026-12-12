import { createError, defineEventHandler } from 'h3'
import { suggestArticle, writingRequest } from '../server/utils/articleWriting'
import { readLocalRequest } from './localRequest'

export default defineEventHandler(async event => {
  const input = writingRequest.safeParse(await readLocalRequest(event, ['POST'], 256 * 1024))
  if (!input.success) throw createError({ statusCode: 400, message: '请输入 1 至 32000 个字符' })
  const controller = new AbortController()
  const cancel = () => controller.abort()
  event.node.res.once('close', cancel)
  try {
    return await suggestArticle(input.data, controller.signal)
  } finally { event.node.res.off('close', cancel) }
})
