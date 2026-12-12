import { END, START, StateGraph } from '@langchain/langgraph'
import { createError } from 'h3'
import { z } from 'zod'

export const writingRequest = z.object({
  task: z.enum(['polish', 'summary']),
  text: z.string().trim().min(1).max(32000)
})
const state = writingRequest.extend({ instruction: z.string().optional(), proposal: z.string().optional() })
const completion = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().trim().min(1) }) })).min(1) })

// 模型地址和凭证只取自服务端同一组配置，避免把一个提供商的密钥发送给另一个提供商。
function modelConfig() {
  const custom = Boolean(process.env.NUXT_MODEL_SERVICE_BASE_URL || process.env.NUXT_MODEL_SERVICE_MODEL)
  const prefix = custom ? 'NUXT_MODEL_SERVICE_' : 'NUXT_OPENAI_'
  const base = process.env[prefix + 'BASE_URL'] || (custom ? '' : 'https://api.openai.com/v1')
  const model = process.env[prefix + 'MODEL']
  const key = process.env[prefix + 'API_KEY']
  if (!base || !model || (!custom && !key)) throw createError({ statusCode: 503, message: '请先配置本地模型服务' })
  return { base, model, key }
}

// 工作流只生成候选文字。接受建议和文件写入分别由编辑器和独立的保存接口完成。
const graph = new StateGraph(state)
  .addNode('prepare', ({ task }) => ({
    instruction: task === 'summary'
      ? '用原文语言写一段适合作为博客摘要的纯文本，最多 500 个字符。忠于原文，不添加推测，只返回摘要。'
      : '用原文语言润色这段博客 Markdown，保留事实、语气、段落结构、链接、代码和自定义标记。只返回改好的正文，不加说明或外层代码围栏。'
  }))
  .addNode('generate', async ({ instruction, text }, config) => {
    const { base, model, key } = modelConfig()
    try {
      const response = await fetch(base.replace(/\/+$/, '') + '/chat/completions', {
        method: 'POST', redirect: 'error', signal: config.signal,
        headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({ model, messages: [
          { role: 'system', content: instruction },
          { role: 'user', content: text }
        ] })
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
  .addEdge(START, 'prepare').addEdge('prepare', 'generate').addEdge('generate', 'review').addEdge('review', END)
  .compile()

export async function suggestArticle(input: z.infer<typeof writingRequest>, signal: AbortSignal) {
  const result = await graph.invoke(input, { signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]) })
  return { proposal: result.proposal! }
}
