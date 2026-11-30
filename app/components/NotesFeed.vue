<script setup lang="ts">
import type { NoteItem, NoteTag } from '~/utils/content'
import { renderMarkdown } from '~/utils/markdown'

const props = defineProps<{ items: NoteItem[]; filter: string }>()
const pageSize = 5
const bodies = import.meta.glob<string>('../content/notes/*.md', { query: '?raw', import: 'default' })

// 首批由 Nuxt 预渲染，后续批次按需读取构建产物，纯静态部署也能翻阅完整时间线。
function readBatch(start: number) {
  return Promise.all(props.items.slice(start, start + pageSize).map(async note => {
    const raw = await bodies[`../content/notes/${note.id}.md`]!()
    return { ...note, html: renderMarkdown(raw.replace(/\r\n?/g, '\n').trim(), { preserveLineBreaks: true }).html }
  }))
}

const { data: first, status, refresh } = useAsyncData(`notes-feed-${props.filter}`, () => readBatch(0))
const following = shallowRef<Awaited<ReturnType<typeof readBatch>>>([])
const loaded = computed(() => [...(first.value ?? []), ...following.value])
const hasMore = computed(() => loaded.value.length < props.items.length)
const loading = ref(false)
const failed = ref(false)
const sentinel = ref<HTMLElement | null>(null)

async function loadMore() {
  if (status.value !== 'success' || loading.value || !hasMore.value) return
  loading.value = true
  failed.value = false
  try {
    const batch = await readBatch(loaded.value.length)
    following.value = [...following.value, ...batch]
  } catch {
    // 已展示的记录继续可读；重试仍从同一批开始。
    failed.value = true
  } finally {
    loading.value = false
  }
}

// 每批完成后重新观察按钮，首屏未填满时也会继续加载。失败时等待手动重试。
watch(sentinel, (target, _, onCleanup) => {
  if (!target || !('IntersectionObserver' in window)) return
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) void loadMore()
  }, { rootMargin: '140px 0px' })
  observer.observe(target)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

const tagToneClass: Record<NoteTag, string> = {
  随想: 'is-tag-thought',
  折腾: 'is-tag-tinker',
  灵感: 'is-tag-idea',
  日常: 'is-tag-daily'
}
</script>

<template>
  <div>
    <ol class="chat-feed" aria-label="碎碎念消息流">
      <li v-for="note in loaded" :key="note.id" class="chat-entry">
        <div class="chat-meta-row">
          <time class="feed-date-pill" :datetime="note.date">{{ note.date }}</time>
        </div>

        <article class="chat-bubble" :class="tagToneClass[note.tag]">
          <!-- 标签低透明大字背景水印（呼应首页/关于页水印语言） -->
          <span class="chat-tag-watermark" aria-hidden="true">
            <span class="chat-tag-watermark-hash">#</span>{{ note.tag }}
          </span>

          <!-- 渲染器会先转义原始 HTML，避免 Markdown 内容注入页面 -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="chat-body" v-html="note.html" />
        </article>
      </li>
    </ol>
    <div class="scroll-load-sentinel" aria-live="polite">
      <button v-if="status === 'error'" type="button" class="scroll-load-trigger" @click="refresh()">加载失败，重试</button>
      <span v-else-if="status !== 'success' || loading" class="scroll-load-status">正在加载…</span>
      <button v-else-if="failed" type="button" class="scroll-load-trigger" @click="loadMore">加载失败，重试</button>
      <button v-else-if="hasMore" ref="sentinel" type="button" class="scroll-load-trigger" @click="loadMore">加载更早的碎碎念</button>
      <span v-else class="scroll-load-end">已到底部</span>
    </div>
  </div>
</template>
