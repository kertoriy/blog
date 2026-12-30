// 独立于构建和容器启动。默认只读本地清单，部署完成后显式加 --submit 才会联网。
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const manifestFile = 'seo-manifest.json'
const maxBatch = 10_000

function pageUrl(url, root) {
  const page = URL.parse(url)
  if (!page || page.origin !== root.origin || !page.pathname.startsWith(root.pathname)
    || /[?#]/.test(page.href) || page.username || page.password) throw new Error('发布清单含有越界或无效的网址。')
  return page.href
}

function pageMap(manifest, root) {
  if (manifest?.site !== root.href || !Array.isArray(manifest.pages)) throw new Error('发布清单与站点不匹配。')
  const pages = new Map()
  for (const { url, hash } of manifest.pages) {
    const href = pageUrl(url, root)
    if (pages.has(href) || !/^[0-9a-f]{64}$/i.test(hash)) throw new Error('发布清单含有重复网址或无效摘要。')
    pages.set(href, hash)
  }
  return pages
}

// 旧清单只有 pages。已发布的其他语言版本退出主动推送时，不能把它们当作死链。
function alternateUrls(manifest, root, pages) {
  const urls = manifest.alternateUrls ?? []
  if (!Array.isArray(urls)) throw new Error('语言版本清单格式错误。')
  const result = new Set(urls.map(url => pageUrl(url, root)))
  if (result.size !== urls.length || [...result].some(url => pages.has(url))) throw new Error('语言版本清单含有重复网址。')
  return result
}

function save(file, site, pages) {
  const body = { site, pages: Array.from(pages, ([url, hash]) => ({ url, hash })) }
  const tmp = file + '.' + process.pid + '.tmp'
  writeFileSync(tmp, JSON.stringify(body), { mode: 0o600 })
  renameSync(tmp, file)
}

// 只允许已验证的实际网址，不能把登录页、重定向或回落首页误报成新文章。
async function isIndexable(response, url) {
  if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') ?? '')) {
    throw new Error('页面未上线或未返回 HTML，停止提交。' + url)
  }
  const head = (await response.text()).split(/<\/head>/i, 1)[0]
  const tags = head.match(/<(?:meta|link)\s[^>]*>/gi) ?? []
  const canonical = tags.filter(tag => /\srel\s*=\s*["']canonical["']/i.test(tag))
  const href = canonical[0]?.match(/\shref\s*=\s*["']([^"']+)["']/i)?.[1]
  const blocked = /\b(?:noindex|none)\b/i
  const noindex = blocked.test(response.headers.get('x-robots-tag') ?? '') || tags.some(tag =>
    /\sname\s*=\s*["'](?:robots|bingbot|googlebot|baiduspider)["']/i.test(tag) && blocked.test(tag))
  return !noindex && canonical.length === 1 && URL.parse(href)?.href === url
}

async function request(url, options) {
  try {
    return await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15_000), ...options })
  }
  catch {
    // URL 可能包含令牌，绝不输出原始请求、响应或底层异常。
    throw new Error(new URL(url).hostname + ' 请求失败，请检查 HTTPS 证书、重定向和网络。')
  }
}

async function pushIndexNow(root, key, urls) {
  const keyLocation = new URL(key + '.txt', root).href
  const response = await request(keyLocation)
  if (response.status !== 200 || (await response.text()).trim() !== key) throw new Error('IndexNow 验证文件未上线或内容不符。')
  const result = await request('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: root.host, key, keyLocation, urlList: urls })
  })
  if (![200, 202].includes(result.status)) throw new Error('IndexNow 提交失败，HTTP ' + result.status)
  if (result.status === 202) console.log('IndexNow 已接收，正在验证站点密钥。')
}

async function pushBaidu(root, token, urls) {
  // 不允许降级到明文 HTTP。百度 HTTPS 不可用时可在搜索资源平台手动提交站点地图。
  const endpoint = new URL('https://data.zz.baidu.com/urls')
  endpoint.searchParams.set('site', root.origin)
  endpoint.searchParams.set('token', token)
  const result = await request(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: urls.join('\n')
  })
  const data = await result.json().catch(() => null)
  if (result.status !== 200 || data?.success !== urls.length || data.error || data.not_same_site?.length || data.not_valid?.length) {
    throw new Error('百度未接收全部网址，请检查站点验证、令牌和当日配额。')
  }
}

export async function submitPages({ submit = false, directory = '.', env = process.env } = {}) {
  const indexNow = env.INDEXNOW_KEY?.trim()
  const baidu = env.BAIDU_PUSH_TOKEN?.trim()
  if (submit && !indexNow && !baidu) throw new Error('请设置 INDEXNOW_KEY 或 BAIDU_PUSH_TOKEN。')
  if (indexNow && !/^[a-zA-Z0-9-]{8,128}$/.test(indexNow)) throw new Error('INDEXNOW_KEY 格式错误。')

  const config = parse(readFileSync(join(directory, 'app/content/config/site/zh-CN.yaml'), 'utf8'))
  const root = new URL(env.NUXT_APP_BASE_URL || '/', config.siteUrl)
  if (root.origin !== new URL(config.siteUrl).origin || root.protocol !== 'https:' || root.username || root.password
    || root.search || root.hash) throw new Error('搜索推送需使用本站 HTTPS 规范地址。')
  if (!root.pathname.endsWith('/')) root.pathname += '/'
  const local = JSON.parse(readFileSync(join(directory, '.output/public', manifestFile), 'utf8'))
  const pages = pageMap(local, root)
  const alternates = alternateUrls(local, root, pages)
  if (!pages.size) throw new Error('发布清单为空，请先完成静态构建。')

  const directoryName = join(directory, '.data', 'search-submissions')
  const siteId = createHash('sha256').update(root.href).digest('hex').slice(0, 24)
  const engines = [
    { name: 'IndexNow', key: indexNow, push: pushIndexNow },
    { name: 'Baidu', key: baidu, push: pushBaidu }
  ].filter(engine => engine.key || (!indexNow && !baidu))
  const updates = new Set()
  const removals = new Set()
  for (const engine of engines) {
    engine.file = join(directoryName, siteId + '-' + engine.name + '.json')
    engine.previous = existsSync(engine.file) ? pageMap(JSON.parse(readFileSync(engine.file, 'utf8')), root) : new Map()
    engine.changed = [...pages.keys()].filter(url => pages.get(url) !== engine.previous.get(url))
    engine.removed = [...engine.previous.keys()].filter(url => !pages.has(url) && !alternates.has(url))
    for (const url of engine.changed) updates.add(url)
    if (engine.name === 'IndexNow') for (const url of engine.removed) removals.add(url)
    console.log(engine.name + (engine.key ? '' : '（未配置）') + ' 新增或更新 ' + engine.changed.length
      + (engine.name === 'IndexNow' ? '，待核实删除 ' + engine.removed.length : ''))
  }
  if (!submit) {
    for (const url of updates) console.log('+ ' + url)
    for (const url of removals) console.log('- ' + url)
    console.log('仅预览，未联网。确认新版本上线后加 --submit 提交。')
    return
  }
  if (!engines.some(engine => engine.changed.length || engine.removed.length)) return

  const response = await request(new URL(manifestFile, root))
  if (response.status !== 200) throw new Error('线上发布清单不可用。')
  const remote = await response.json().catch(() => ({}))
  const online = pageMap(remote, root)
  const onlineAlternates = alternateUrls(remote, root, online)
  if (online.size !== pages.size || [...pages].some(([url, hash]) => online.get(url) !== hash)
    || onlineAlternates.size !== alternates.size || [...alternates].some(url => !onlineAlternates.has(url))) {
    throw new Error('线上版本与本次构建不一致，未提交网址。')
  }
  for (const url of updates) {
    if (!await isIndexable(await request(url), url)) throw new Error('页面禁止索引或规范网址不匹配，停止提交。' + url)
  }
  for (const url of removals) {
    const result = await request(url)
    if ([404, 410].includes(result.status)) continue
    // 文章改为 noindex 或切换到另一规范网址时，只从本地状态移除，不当作死链提交。
    if (result.status !== 200 || await isIndexable(result, url)) throw new Error('无法确认页面已删除，停止提交。' + url)
    removals.delete(url)
  }

  mkdirSync(directoryName, { recursive: true })
  for (const engine of engines) {
    // 两家分别落盘，百度失败不影响已经接收的 IndexNow 批次。百度普通收录不接受删除。
    const urls = engine.changed.concat(engine.name === 'IndexNow' ? [...removals] : [])
    for (let start = 0; start < urls.length; start += maxBatch) {
      const batch = urls.slice(start, start + maxBatch)
      await engine.push(root, engine.key, batch)
      for (const url of batch) {
        if (pages.has(url)) engine.previous.set(url, pages.get(url))
        else engine.previous.delete(url)
      }
      save(engine.file, root.href, engine.previous)
      console.log(engine.name + ' 已接收 ' + batch.length + ' 个网址。')
    }
    if (engine.removed.length && engine.previous.size !== pages.size) save(engine.file, root.href, pages)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (existsSync('.env')) process.loadEnvFile()
    const args = process.argv.slice(2).filter(arg => arg !== '--')
    if (args.some(arg => arg !== '--submit')) throw new Error('用法为 node scripts/submit-indexnow.mjs [--submit]')
    await submitPages({ submit: args.includes('--submit') })
  }
  catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
