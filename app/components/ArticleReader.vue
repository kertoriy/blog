<template>
  <div class="article-reader min-w-0">
    <!-- 读写模式共用同一正文栏，长代码块在栏内滚动。 -->
    <div :lang="article.lang">
      <slot>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div ref="readingProse" class="md-prose" v-html="readingHtml" />
      </slot>
    </div>

    <section v-if="article.sources.length" class="article-sources mt-12 pt-6" aria-labelledby="article-sources">
      <div class="article-sources-head flex items-center gap-2">
        <Link2 class="article-sources-icon h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <h2 id="article-sources" class="m-0 text-xs font-semibold tracking-wider">
          {{ t('article.references') }}
        </h2>
      </div>

      <ol :lang="article.lang" class="article-sources-list m-0 mt-3 grid list-none gap-0.5 p-0">
        <li v-for="(source, index) in article.sources" :key="source.url">
          <a
            :href="source.url"
            target="_blank"
            rel="noopener noreferrer"
            class="article-source-link group flex items-baseline gap-3 rounded-lg px-2.5 py-2 no-underline"
          >
            <span class="article-source-index shrink-0 font-mono text-xs tabular-nums">
              {{ String(index + 1).padStart(2, '0') }}
            </span>
            <span class="article-source-title min-w-0 flex-1 wrap-anywhere text-sm leading-relaxed">
              {{ source.title }}
            </span>
            <span class="article-source-host inline-flex shrink-0 items-center gap-1 font-mono text-xs">
              <span>{{ formatSourceHost(source.url) }}</span>
              <ArrowUpRight class="article-source-arrow h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </a>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ArrowUpRight, Link2 } from 'lucide-vue-next'
import type { BlogArticle } from '~/utils/articles'
import { renderMarkdown } from '~/utils/markdown'

const props = defineProps<{ article: BlogArticle }>()
const { t, locale } = useI18n()
const { baseURL } = useRuntimeConfig().app
const resolveImage = useArticleImageSource()
const readingHtml = computed(() => {
  const { article } = props
  if (baseURL === '/' && !article.html.includes('src="https://')) return article.html
  // 生产构建优先使用站内资源。只替换渲染地址，下载的 Markdown 仍保留永久链接。
  return renderMarkdown(article.body, {
    baseURL, belowTitle: true, lang: article.lang,
    resolveImage: src => article.images?.[src] ?? resolveImage(src)
  }).html
})
const readingProse = ref<HTMLElement | null>(null)
const copyTimers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

function formatSourceHost(rawUrl: string) {
  try {
    return new URL(rawUrl).host.replace(/^www\./i, '')
  }
  catch {
    return rawUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
  }
}

function clearCopyTimers() {
  copyTimers.forEach(timer => clearTimeout(timer))
  copyTimers.clear()
}

function addCodeCopyButtons() {
  clearCopyTimers()
  const prose = readingProse.value
  if (!prose) return

  prose.querySelectorAll<HTMLButtonElement>('.article-code-copy').forEach(button => button.remove())
  prose.querySelectorAll<HTMLElement>('pre > code').forEach((code) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'article-code-copy'
    button.setAttribute('aria-label', t('article.copyCode'))
    const createSvgIcon = (kind: 'copy' | 'check') => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('fill', 'none')
      svg.setAttribute('stroke', 'currentColor')
      svg.setAttribute('stroke-width', '2')
      svg.setAttribute('stroke-linecap', 'round')
      svg.setAttribute('stroke-linejoin', 'round')
      svg.setAttribute('aria-hidden', 'true')
      if (kind === 'check') {
        const check = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        check.setAttribute('d', 'M20 6 9 17l-5-5')
        svg.append(check)
      }
      else {
        const back = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
        back.setAttribute('x', '8')
        back.setAttribute('y', '8')
        back.setAttribute('width', '12')
        back.setAttribute('height', '12')
        back.setAttribute('rx', '2')
        const front = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        front.setAttribute('d', 'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2')
        svg.append(back, front)
      }
      return svg
    }
    let icon = createSvgIcon('copy')
    const label = document.createElement('span')
    label.setAttribute('aria-live', 'polite')
    label.textContent = t('common.copy')
    button.append(icon, label)

    const setIcon = (kind: 'copy' | 'check') => {
      const next = createSvgIcon(kind)
      icon.replaceWith(next)
      icon = next
    }

    button.addEventListener('click', async () => {
      const previousTimer = copyTimers.get(button)
      if (previousTimer) clearTimeout(previousTimer)
      copyTimers.delete(button)
      button.disabled = true
      try {
        // 只读取 code 的原始文本，避免将终端装饰或按钮文字写入剪贴板。
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
        await navigator.clipboard.writeText(code.textContent ?? '')
        label.textContent = t('common.copied')
        button.dataset.state = 'success'
        setIcon('check')
      } catch {
        label.textContent = t('article.copyFailed')
        button.dataset.state = 'error'
      } finally {
        button.disabled = false
        if (button.isConnected) {
          const timer = setTimeout(() => {
            label.textContent = t('common.copy')
            delete button.dataset.state
            setIcon('copy')
            copyTimers.delete(button)
          }, 2000)
          copyTimers.set(button, timer)
        }
      }
    })
    const actionsSlot = code.closest('.md-terminal')?.querySelector<HTMLElement>('.md-terminal-actions')
    if (actionsSlot) actionsSlot.append(button)
    else code.before(button)
  })
}

// 正文由 v-html 更新；按钮仅附加到阅读内容，避免改动 Tiptap 的文档和保存结果。
onMounted(() => {
  watch([readingHtml, locale, readingProse], addCodeCopyButtons, { immediate: true, flush: 'post' })
})
onBeforeUnmount(clearCopyTimers)
</script>

<style>
.md-prose .md-image {
  margin-inline: auto;
  margin-block: 1.5rem;
  display: block;
  height: auto;
  max-width: 100%;
  border: 1px solid var(--article-border);
  border-radius: var(--ui-radius-inner);
  box-shadow: var(--ui-shadow-sheet);
}

.md-prose .md-gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 24px 0;
}

.md-prose .md-gallery-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.md-prose .md-gallery img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
}

@container blog-content (width < 480px) {
  .md-prose .md-gallery-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.md-prose .md-image-text {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  align-items: center;
  gap: 24px;
  margin: 24px 0;
}

.md-prose .md-image-text-image, .md-prose .md-image-text-empty {
  display: block;
  width: 100%;
  aspect-ratio: 4/3;
  border-radius: 12px;
  object-fit: cover;
}

.md-prose .md-image-text-content {
  min-width: 0;
  overflow-wrap: anywhere;
}

.md-prose .md-image-text-content p {
  margin: 0 0 1em;
}

.md-prose .md-image-text-content p:last-child {
  margin-bottom: 0;
}

@container blog-content (width < 480px) {
  .md-prose .md-image-text {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>
