export type AssistantMode = 'chat' | 'rewrite' | 'image'

// 文字与图片接口共用模型 ID 约束。空字符串表示使用服务端配置的默认模型。
export const modelIdPattern = /^[a-zA-Z0-9._:/-]{0,128}$/

export function assistantService(mode: AssistantMode) {
  return mode === 'image' ? 'cover' : 'writing'
}
