import { createError, defineEventHandler, setHeader } from 'h3'
import { suggestArticle, writingConfig, writingRequest } from '../server/utils/articleWriting'
import { assistantModels } from './assistantModels'
import { readLocalRequest } from './localRequest'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'no-store')
  const body = await readLocalRequest(event, ['POST'], 256 * 1024)
  if (body.action === 'status') return { model: writingConfig()?.model ?? '' }
  if (body.action === 'models') return assistantModels(writingConfig())
  const input = writingRequest.safeParse(body)
  if (!input.success) throw createError({ statusCode: 400, message: '请检查写作指令、正文和对话长度' })
  const controller = new AbortController()
  const cancel = () => controller.abort()
  event.node.res.once('close', cancel)
  try {
    return await suggestArticle(input.data, controller.signal)
  } finally { event.node.res.off('close', cancel) }
})
