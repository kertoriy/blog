import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

// 站点版本以 README 为准。构建时只提取版本值，避免把整份说明打包进前端。
const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8')
const blogVersion = readme.match(/^<p>博客版本：<code>([^<\r\n]+)<\/code><\/p>/m)?.[1]?.trim() ?? ''

function getMarkdownArticleRoutes(): string[] {
  const articlesDir = join(process.cwd(), 'app/content/articles')
  try {
    return readdirSync(articlesDir)
      .filter(file => file.endsWith('.md'))
      .map((file) => {
        const raw = readFileSync(join(articlesDir, file), 'utf-8')
        const slugMatch = raw.match(/^---\r?\n[\s\S]*?^slug:\s*['"]?([^\r\n'"]+)['"]?[\s\S]*?^---/m)
        const slug = slugMatch?.[1]?.trim() || file.replace(/\.md$/, '')
        return `/library/${slug}`
      })
  }
  catch {
    return []
  }
}

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  appConfig: { blogVersion },
  // 开发时内容文件变化后重启 Nuxt，
  // 避免服务端模块缓存继续输出旧内容。生产构建不依赖这个监听。
  watch: ['../README.md', /^content\/(?:articles|notes)\/.*\.md$/],
  css: [
    '~/assets/css/main.css',
    '~/assets/css/blog-shell.css',
    '~/assets/css/blog-home.css',
    '~/assets/css/library-honeycomb.css',
    '~/assets/css/blog-archive.css',
    '~/assets/css/blog-notes.css',
    '~/assets/css/blog-sites.css',
    '~/assets/css/blog-friends.css',
    '~/assets/css/blog-trash.css',
    '~/assets/css/blog-about.css',
    '~/assets/css/article-reader.css'
  ],
  nitro: {
    serverAssets: [{ baseName: 'routine', dir: join(process.cwd(), 'app/content'), pattern: 'routine.md' }],
    prerender: {
      crawlLinks: true,
      routes: [
        '/',
        '/library',
        '/notes',
        '/routine',
        '/archive',
        '/sites',
        '/friends',
        '/trash',
        '/about',
        ...getMarkdownArticleRoutes()
      ]
    }
  },
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: 'note-word-count',
        enforce: 'pre',
        load(id) {
          if (!id.endsWith('.md?note-word-count')) return
          // 首页统计和筛选只需字数与文件名，正文保留为独立的懒加载模块。
          const raw = readFileSync(id.split('?')[0]!, 'utf8')
          return 'export default ' + raw.replace(/\s+/g, '').length
        }
      }
    ],
    optimizeDeps: {
      include: ['lucide-vue-next', 'chart.js']
    }
  }
})
