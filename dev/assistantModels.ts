import { modelIdPattern } from '../shared/articleAssistant'

// 只访问本机配置的提供商，不接受浏览器指定的地址，也不向它返回凭据、上游错误或其他模型元数据。
export async function assistantModels(provider?: { base: string, key?: string }) {
  if (!provider) return { models: [] }
  try {
    const response = await fetch(provider.base + '/models', {
      headers: provider.key ? { Authorization: `Bearer ${provider.key}` } : {},
      signal: AbortSignal.timeout(5000), redirect: 'error'
    })
    if (!response.ok) {
      await response.body?.cancel()
      return { models: [] }
    }
    const { data } = await response.json()
    const models = new Set<string>()
    if (Array.isArray(data)) {
      for (const item of data) {
        const id = item?.id
        if (typeof id === 'string' && id && modelIdPattern.test(id)) models.add(id)
      }
    }
    return { models: [...models] }
  } catch {
    // 部分兼容服务只有生成接口，缺少列表时仍允许选默认值或手动指定模型。
    return { models: [] }
  }
}
