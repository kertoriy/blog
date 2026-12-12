import { END, START, StateGraph } from '@langchain/langgraph'
import { createError } from 'h3'
import { z } from 'zod'
import { modelIdPattern } from '../../shared/articleAssistant'

const legacyRequest = z.object({
  task: z.enum(['polish', 'summary']),
  text: z.string().trim().min(1).max(32000)
})
const turn = z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(24000) })
const conversation = z.object({
  task: z.enum(['chat', 'rewrite']),
  model: z.string().trim().regex(modelIdPattern).optional(),
  title: z.string().max(160),
  text: z.string().max(32000),
  prompt: z.string().trim().min(1).max(4000),
  history: z.array(turn).max(10).refine(items => items.reduce((sum, item) => sum + item.content.length, 0) <= 24000)
})
export const writingRequest = z.union([legacyRequest, conversation])
const state = z.object({
  task: z.enum(['chat', 'rewrite', 'polish', 'summary']),
  model: z.string().optional(),
  messages: z.array(z.object({ role: z.enum(['system', 'user', 'assistant']), content: z.string() })),
  proposal: z.string().optional()
})
const completion = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().trim().min(1) }) })).min(1) })

// 模型地址和凭证只取自服务端同一组配置，避免把一个提供商的密钥发送给另一个提供商。
export function writingConfig() {
  const custom = Boolean(process.env.NUXT_MODEL_SERVICE_BASE_URL || process.env.NUXT_MODEL_SERVICE_MODEL)
  const prefix = custom ? 'NUXT_MODEL_SERVICE_' : 'NUXT_OPENAI_'
  const base = process.env[prefix + 'BASE_URL'] || (custom ? '' : 'https://api.openai.com/v1')
  const model = process.env[prefix + 'MODEL']
  const key = process.env[prefix + 'API_KEY']
  if (!base || !model || (!custom && !key)) return
  return { base: base.replace(/\/+$/, ''), model, key }
}

// 工作流只生成候选文字。接受建议和文件写入分别由编辑器和独立的保存接口完成。
const graph = new StateGraph(state)
  .addNode('generate', async ({ messages, model }, config) => {
    const provider = writingConfig()
    if (!provider) throw createError({ statusCode: 503, message: '请先配置本地模型服务' })
    const { base, key } = provider
    try {
      const response = await fetch(base + '/chat/completions', {
        method: 'POST', redirect: 'error', signal: config.signal,
        headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({ model: model || provider.model, messages })
      })
      if (!response.ok) throw new Error('Model request failed')
      const result = completion.parse(await response.json())
      return { proposal: result.choices[0]!.message.content }
    } catch {
      // 上游响应可能包含请求信息，只向界面返回可重试的错误。
      throw createError({ statusCode: config.signal?.aborted ? 504 : 502, message: '模型请求未完成' })
    }
  })
  .addNode('review', ({ task, proposal }) => {
    if (!proposal || proposal.length > (task === 'summary' ? 500 : 64000)) {
      throw createError({ statusCode: 422, message: '模型建议为空或超出长度限制，请重试' })
    }
    return { proposal }
  })
  .addEdge(START, 'generate').addEdge('generate', 'review').addEdge('review', END)
  .compile()

export async function suggestArticle(input: z.infer<typeof writingRequest>, signal: AbortSignal) {
  const instructions = {
    chat: '你是博客作者的写作伙伴。根据当前文章、选段和对话回答作者的问题，使用作者提问的语言。不要声称已修改文件。',
    rewrite: '根据作者的要求改写给定的文章或选段。保留未要求修改的事实、Markdown 格式、链接、代码和图片。只返回可直接替换的 Markdown，不添加说明或外层代码围栏。',
    polish: '用原文语言润色这段博客 Markdown，保留事实、语气、段落结构、链接、代码和自定义标记。只返回改好的正文。',
    summary: '用原文语言写一段适合作为博客摘要的纯文本，最多 500 个字符。忠于原文，不添加推测，只返回摘要。'
  }
  // 系统角色只由服务端构造。每轮附上发送时的文章片段，旧对话不充当当前选区。
  const messages: z.infer<typeof state>['messages'] = [{ role: 'system', content: instructions[input.task] }]
  if ('prompt' in input) {
    messages.push(...input.history, { role: 'user', content: JSON.stringify({ title: input.title, markdown: input.text, request: input.prompt }) })
  } else messages.push({ role: 'user', content: input.text })
  // 覆盖值只影响本轮请求，不能修改全局配置或让并行会话互相切换模型。
  const model = 'model' in input ? input.model : undefined
  const result = await graph.invoke({ task: input.task, model, messages }, { signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]) })
  return { proposal: result.proposal! }
}
