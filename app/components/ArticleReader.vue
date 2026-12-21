<template>
  <div class="article-reader min-w-0">
    <!-- 读写模式共用同一正文栏，长代码块在栏内滚动。 -->
    <div :lang="article.lang">
      <slot>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div ref="readingProse" class="md-prose" v-html="article.html" />
      </slot>
    </div>

    <section v-if="article.sources.length" class="article-sources mt-10 border-t border-border pt-5" aria-labelledby="article-sources">
      <h2 id="article-sources" class="m-0 text-sm font-semibold text-ink">{{ t('article.references') }}</h2>
      <ol :lang="article.lang" class="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-secondary">
        <li v-for="source in article.sources" :key="source.url">
          <a :href="source.url" target="_blank" rel="noopener noreferrer" class="wrap-anywhere underline decoration-border underline-offset-4 hover:text-accent-ink">{{ source.title }}</a>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { BlogArticle } from '~/utils/articles'

const props = defineProps<{ article: BlogArticle }>()
const { t, locale } = useI18n()
const readingProse = ref<HTMLElement | null>(null)
const copyTimers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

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
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('fill', 'none')
    icon.setAttribute('stroke', 'currentColor')
    icon.setAttribute('stroke-width', '1.8')
    icon.setAttribute('stroke-linecap', 'round')
    icon.setAttribute('stroke-linejoin', 'round')
    icon.setAttribute('aria-hidden', 'true')
    const back = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    back.setAttribute('x', '8')
    back.setAttribute('y', '8')
    back.setAttribute('width', '12')
    back.setAttribute('height', '12')
    back.setAttribute('rx', '2')
    const front = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    front.setAttribute('d', 'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2')
    icon.append(back, front)
    const label = document.createElement('span')
    label.setAttribute('aria-live', 'polite')
    label.textContent = t('common.copy')
    button.append(icon, label)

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
      } catch {
        label.textContent = t('article.copyFailed')
        button.dataset.state = 'error'
      } finally {
        button.disabled = false
        if (button.isConnected) {
          const timer = setTimeout(() => {
            label.textContent = t('common.copy')
            delete button.dataset.state
            copyTimers.delete(button)
          }, 2000)
          copyTimers.set(button, timer)
        }
      }
    })
    code.before(button)
  })
}

// 正文由 v-html 更新；按钮仅附加到阅读内容，避免改动 Tiptap 的文档和保存结果。
onMounted(() => {
  watch([() => props.article.html, locale, readingProse], addCodeCopyButtons, { immediate: true, flush: 'post' })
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
  border-radius: var(--ui-radius-inner);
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
