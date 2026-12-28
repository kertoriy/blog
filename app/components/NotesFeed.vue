<template>
  <div class="notes-feed-wrap flex w-full min-w-0 flex-col">
    <section
      class="notes-board grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-5.5 gap-y-6 pt-2 pb-2"
      :aria-label="t('notes.feed')"
    >
      <NoteStickyCard
        v-for="note in loaded"
        :key="`${note.date}:${note.offset}`"
        :note="note"
        :filter="filter"
        @select-tag="emit('select-tag', $event)"
      />
    </section>

    <div class="scroll-load-sentinel" aria-live="polite">
      <button v-if="status === 'error'" type="button" class="scroll-load-trigger" @click="refresh()">
        {{ t('notes.retry') }}
      </button>
      <span v-else-if="status !== 'success' || loading" class="scroll-load-status">
        <span class="scroll-load-spinner" aria-hidden="true" />
        <span>{{ t('notes.loading') }}</span>
      </span>
      <button v-else-if="failed" type="button" class="scroll-load-trigger" @click="loadMore">
        {{ t('notes.retry') }}
      </button>
      <button v-else-if="hasMore" ref="sentinel" type="button" class="scroll-load-trigger" @click="loadMore">
        {{ t('notes.older') }}
      </button>
      <span v-else class="scroll-load-end">{{ t('library.end') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NoteItem, NoteTag } from '~/utils/content'
import { renderMarkdown } from '~/utils/markdown'
import type { RenderedNote } from './NoteStickyCard.vue'

// 12 可被 1/2/3/4 列整除，减少宽屏卡片网格每批末尾出现空缺。
const PAGE_SIZE = 12

const { t } = useI18n()
const props = defineProps<{ items: NoteItem[], filter: string }>()
const emit = defineEmits<{ 'select-tag': [tag: NoteTag] }>()

const resolveImage = useArticleImageSource()
const renderBody = (body: string) =>
  renderMarkdown(body, { preserveLineBreaks: true, belowTitle: true, resolveImage }).html

// 首批由 Nuxt 预渲染，后续复用同一份正文模块，每批仅渲染可见记录。
async function readBatch(start: number): Promise<RenderedNote[]> {
  const { default: bodies } = await import('../content/notes/notes.yaml?note-body')
  return props.items.slice(start, start + PAGE_SIZE).map(note => ({
    ...note,
    html: renderBody(bodies[note.offset] ?? '')
  }))
}

const { data: first, status, refresh } = useAsyncData(`notes-feed-${props.filter}`, () => readBatch(0))
const following = shallowRef<RenderedNote[]>([])
// 阅读只使用已保存的正文，切换模式时保留已加载的批次。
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
  }
  catch {
    // 已展示的记录继续可读；重试仍从同一批开始。
    failed.value = true
  }
  finally {
    loading.value = false
  }
}

// 每批完成后重新观察按钮，首屏未填满时也会继续加载。失败时等待手动重试。
watch(sentinel, (target, _, onCleanup) => {
  if (!target || !('IntersectionObserver' in window)) return
  const observer = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) void loadMore()
  }, { rootMargin: '140px 0px' })
  observer.observe(target)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })
</script>
