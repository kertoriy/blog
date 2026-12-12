// 路由、界面语言包和 YAML 文件共用同一语言代码，避免各处单独维护别名。
export const configLocales = [
  { code: 'zh-CN', name: '简体中文' },
  { code: 'en-US', name: 'English' }
] as const
export type ConfigLocale = typeof configLocales[number]['code']

// 本地编辑接口只接受完整且已注册的代码，不能把外部输入直接拼入文件路径。
export function resolveConfigLocale(locale: unknown): ConfigLocale | undefined {
  return configLocales.find(({ code }) => code === locale)?.code
}
