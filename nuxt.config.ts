import { readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { parse } from 'yaml'
import { parseFrontmatter } from './app/utils/markdown'
import { coverPreviewImports } from './dev/coverPreviews'
import { monthlyNotesSchema } from './dev/sourceSchema'
import { noteMonthPattern } from './shared/pageSource'
import { configLocales } from './shared/contentLocale'
import type { NoteItem } from './shared/notes'

const localEditorHandlers = process.env.NODE_ENV !== 'production' ? [
  { route: '/api/local/page-source', handler: (await import('./dev/pageSource')).default },
  { route: '/api/local/articles/read', handler: (await import('./dev/readArticle')).default },
  { route: '/api/local/articles', handler: (await import('./dev/createArticle')).default },
  { route: '/api/local/cover', handler: (await import('./dev/articleCover')).default },
  { route: '/api/local/writing', handler: (await import('./dev/articleSuggestion')).default }
] : []

function getMarkdownArticleRoutes(): string[] {
  const articlesDir = join(process.cwd(), 'app/content/articles')
  try {
    return readdirSync(articlesDir)
      .filter(file => file.endsWith('.md'))
      .map((file) => {
        const raw = readFileSync(join(articlesDir, file), 'utf-8')
        // 预渲染与文库共用 YAML 解析结果，避免引号或行尾注释让公开链接与静态目录不一致。
        const { meta } = parseFrontmatter(raw)
        const slug = meta.slug && meta.slug !== 'untitled' ? meta.slug : file.replace(/\.md$/, '')
        return `/library/${slug}`
      })
  }
  catch {
    return []
  }
}

// 静态部署时每种语言都要有实际 HTML，直接访问译文或文章深链无需服务端重定向。
const defaultLocale = 'zh-CN'
const locales = configLocales.map(({ code, name }) => ({
  code, language: code, name, file: `${code}.json`
}))
const publicRoutes = ['/', '/library', '/notes', '/archive', '/sites', '/friends', '/about', ...getMarkdownArticleRoutes()]
// 多语言页面共用部署域名，规范链接的站点根地址取自默认语言。
const site = parse(readFileSync(new URL('./app/content/config/site/zh-CN.yaml', import.meta.url), 'utf8'))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxtjs/i18n'],
  i18n: {
    locales,
    defaultLocale,
    strategy: 'prefix_except_default',
    // 以链接语言为准，确保分享、刷新和预渲染页面使用同一种语言。
    detectBrowserLanguage: false,
    baseUrl: site.siteUrl
  },
  // 密钥只放在服务端 runtimeConfig，不能放入 public 或 appConfig。
  runtimeConfig: {
    cos: { secretId: '', secretKey: '', bucket: '', region: '', publicBaseUrl: '' },
    openai: { apiKey: '', baseUrl: 'https://api.openai.com/v1', model: '' },
    modelService: { apiKey: '', baseUrl: '', model: '' }
  },
  // 文章和可编辑的 YAML 由 Vite 监听，保存时保持本地写入服务在线。
  watch: ['content/config/site/zh-CN.yaml'],
  // 编辑页和写入接口只注册到开发服务，不进入生产路由或静态产物。
  hooks: {
    'build:manifest'(manifest) {
      // 文章索引由全站共享。关闭预览图的自动预取，否则仅打开首页也会下载全部封面和详情大图。
      for (const entry of Object.values(manifest)) {
        if (!entry.src?.startsWith('content/cover-previews/')) continue
        entry.prefetch = false
        const asset = manifest[entry.file]
        if (asset) asset.prefetch = false
      }
    },
    'vite:serverCreated'(server, { isClient }) {
      if (!isClient) return
      const articleDir = join(process.cwd(), 'app', 'content', 'articles')
      const index = join(process.cwd(), 'app', 'utils', 'articleFiles.ts').replaceAll('\\', '/')
      const notesDir = join(process.cwd(), 'app', 'content', 'notes')
      const configDir = join(process.cwd(), 'app', 'content', 'config')
      const content = join(process.cwd(), 'app', 'utils', 'content.ts').replaceAll('\\', '/')
      const feed = join(process.cwd(), 'app', 'components', 'NotesFeed.vue').replaceAll('\\', '/')
      // 新增或移走文件会改变 glob 的成员。Nuxt 的 SSR 模块缓存还需要收到索引变化，
      // 否则刷新后可能继续出现已删除的卡片，或找不到刚恢复的文章。
      server.watcher.on('all', (event, file) => {
        const membershipChanged = event === 'add' || event === 'unlink'
        if (file.endsWith('.md') && dirname(resolve(file)) === articleDir) {
          // 首次仅访问 SSR 时，带查询参数的文章模块也必须及时失效。
          if (event !== 'unlink') server.watcher.emit('all', 'change', resolve(file).replaceAll('\\', '/') + '?blog-article')
          if (membershipChanged) server.watcher.emit('all', 'change', index)
        }
        if (!file.endsWith('.yaml')) return
        // SSR 按带查询参数的模块标识缓存数据。首屏未加载客户端模块时，仅通知文件路径会漏掉这些缓存。
        const path = resolve(file).replaceAll('\\', '/')
        const directory = dirname(resolve(file))
        if (dirname(directory) === configDir) server.watcher.emit('all', 'change', path + '?raw')
        if (directory === notesDir) {
          server.watcher.emit('all', 'change', path + '?note-index')
          server.watcher.emit('all', 'change', path + '?note-body')
          // 月份增删同时改变索引和按需加载正文的两个 glob，二者必须一起更新。
          if (membershipChanged) {
            server.watcher.emit('all', 'change', content)
            server.watcher.emit('all', 'change', feed)
          }
        }
      })
    },
    'pages:extend'(pages) {
      if (process.env.NODE_ENV !== 'production') return
      for (let index = pages.length - 1; index >= 0; index--) {
        if (['library-new', 'library-edit-slug'].includes(String(pages[index]?.name))) pages.splice(index, 1)
      }
    }
  },
  css: ['~/assets/css/main.css'],
  nitro: { devHandlers: localEditorHandlers },
  // 只在构建静态站点时注册预渲染路由，避免首次新增文章触发开发页整页刷新、打断续写。
  $production: {
    nitro: {
      prerender: {
        crawlLinks: true,
        routes: locales.flatMap(({ code }) => publicRoutes.map(path =>
          code === defaultLocale ? path : '/' + code + (path === '/' ? '' : path)
        ))
      }
    }
  },
  vite: {
    server: {
      watch: {
        // 原子保存会先创建临时文件；它们不是页面资源，不应触发 Vite 整页刷新。
        ignored: ['**/app/content/**/*.md.editing', '**/app/content/**/*.yaml.editing', '**/app/content/articles/*.creating']
      }
    },
    plugins: [
      tailwindcss(),
      {
        name: 'blog-article',
        enforce: 'pre',
        hotUpdate({ type, file, modules }) {
          // 移走文章后仅更新 glob 索引。原文件和带查询参数的模块都不再被引用，
          // 让它们参与热更新会强制刷新所有标签页，打断另一篇文章的编辑。
          if (type === 'delete' && file.endsWith('.md') && dirname(resolve(file)) === join(process.cwd(), 'app/content/articles')) {
            return modules.filter(mod => mod.file !== file)
          }
        },
        load(id) {
          const [file, query] = id.split('?')
          if (!file?.endsWith('.md') || query !== 'blog-article') return
          this.addWatchFile(file)
          let raw: string
          try {
            raw = readFileSync(file, 'utf8')
          } catch (error) {
            // 取消新建后，路由预取可能早于 glob 的删除通知。只在开发环境忽略已移走的文章。
            if (process.env.NODE_ENV === 'development' && (error as NodeJS.ErrnoException).code === 'ENOENT') {
              return 'export default null'
            }
            throw error
          }
          const { meta } = parseFrontmatter(raw)
          // 仅在开发和构建时匹配已有预览。没有本地副本的封面沿用文章里的地址，不阻塞构建等网络。
          return coverPreviewImports(meta.cover, site.coverDomains) + '\nexport default ' + JSON.stringify(raw)
        }
      },
      {
        name: 'note-yaml',
        enforce: 'pre',
        hotUpdate: {
          // 等 Vite 收集完两个 glob 再失效缓存。创建空月份不会改变阅读内容，若立即推送热更新，
          // 共享索引会重新挂载刚刚获得焦点的编辑器。写入正文后仍按正常流程刷新。
          order: 'post',
          async handler({ type, file, read, modules, timestamp }) {
            if (type !== 'create' || !file.endsWith('.yaml') || dirname(resolve(file)) !== join(process.cwd(), 'app/content/notes')) return
            if ((await read()).trim() !== '[]') return
            const seen = new Set<typeof modules[number]>()
            for (const mod of modules) this.environment.moduleGraph.invalidateModule(mod, seen, timestamp, true)
            return []
          }
        },
        load(id) {
          const [file, query] = id.split('?')
          if (!file?.endsWith('.yaml') || (query !== 'note-index' && query !== 'note-body')) return
          this.addWatchFile(file)
          try {
            const month = basename(file, '.yaml')
            if (!noteMonthPattern.test(month)) throw new Error('请使用 YYYY-MM.yaml 作为月份文件名')
            const entries = monthlyNotesSchema(month).parse(parse(readFileSync(file, 'utf8')))
            // 月份用于定位正文模块，原始下标用于在筛选、排序后取回对应记录。
            const index = entries.map(({ date, tag, body }, offset): NoteItem => ({
              date, tag, offset, wordCount: body.replace(/\s+/g, '').length
            }))
            return 'export default ' + JSON.stringify(query === 'note-index' ? index : entries.map(entry => entry.body))
          }
          catch (error) {
            this.error(`[碎碎念] ${file}：${error instanceof Error ? error.message : String(error)}`)
          }
        }
      }
    ],
    optimizeDeps: {
      // YAML 预览校验、正文插图扩展与编辑器一起预构建，避免首次编辑时重新优化依赖并刷新页面。
      include: [
        'lucide-vue-next', 'chart.js', 'yaml', 'zod', '@tiptap/vue-3', '@tiptap/starter-kit', '@tiptap/markdown', '@tiptap/extension-image',
        '@codemirror/commands', '@codemirror/lang-yaml', '@codemirror/language', '@codemirror/lint',
        '@codemirror/state', '@codemirror/view', '@lezer/highlight', 'prettier/standalone', 'prettier/plugins/yaml'
      ]
    }
  }
})
