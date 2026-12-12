// 仅接受开发服务的本机地址。页面用它决定是否渲染入口，请求还要在服务端验证来源和直连地址。
export function isLocalArticleOrigin(url: URL) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}
