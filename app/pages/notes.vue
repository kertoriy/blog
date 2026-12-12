<template>
  <div class="notes-page flex w-full flex-col py-1">
    <h1 class="sr-only">{{ t('nav.notes') }}</h1>
    <PageToolbar class="notes-toolbar" source-page="notes" :filter-key="activeTag">
      <div
        ref="tabsWrapRef"
        class="notes-tabs page-filter-tabs pointer-events-auto relative ml-auto inline-flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-border/75 p-0.75 backdrop-blur-md"
        :class="{ 'has-glider': gliderReady }"
        role="tablist"
        :aria-label="t('notes.filter')"
        @mouseleave="hoveredTag = null"
      >
        <span
          v-if="gliderReady"
          class="notes-tab-glider pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-canvas"
          :class="{ 'is-animated': gliderAnimated }"
          :style="tabGliderStyle"
          aria-hidden="true"
        />
        <button
          v-for="tab in tagTabs"
          :key="tab"
          :ref="el => setTabBtnRef(tab, el)"
          type="button"
          role="tab"
          class="notes-tab relative z-10 inline-flex h-7.5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent px-3.5 text-[12.5px] whitespace-nowrap transition-colors duration-150 @max-md/blog-content:px-2"
          :class="{ 'is-active': activeTag === tab, 'is-hovered': hoveredTag === tab }"
          :aria-selected="activeTag === tab"
          @mouseenter="hoveredTag = tab"
          @focus="hoveredTag = tab"
          @blur="hoveredTag = null"
          @click="activeTag = tab"
        >
          {{ tab === '全部' ? t('common.all') : t('notes.tags.' + tab) }}
        </button>
      </div>
    </PageToolbar>

    <NotesFeed v-if="displayNotes.length" :key="activeTag" :items="displayNotes" :filter="activeTag" />

    <div v-else class="notes-empty flex w-full min-w-0 flex-col items-center justify-center rounded-card border border-dashed border-border py-14 text-center">
      <p class="m-0 text-sm font-medium text-ink">{{ t('notes.empty') }}</p>
      <button v-if="activeTag !== '全部'" type="button" class="ui-btn mt-4" @click="activeTag = '全部'">
        {{ t('notes.viewAll') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { noteTags, notes, type NoteItem, type NoteTag } from '~/utils/content'

const { t } = useI18n()

const tabsWrapRef = ref<HTMLElement | null>(null)
const tabBtnRefs = ref<Record<string, HTMLButtonElement | null>>({})

const activeTag = ref<'全部' | NoteTag>('全部')
const hoveredTag = ref<'全部' | NoteTag | null>(null)

const gliderReady = ref(false)
const gliderAnimated = ref(false)
const gliderRect = ref({ x: 0, y: 0, width: 0, height: 0 })

let tabsResizeObserver: ResizeObserver | undefined

function setTabBtnRef(tab: string, el: Element | ComponentPublicInstance | null) {
  tabBtnRefs.value[tab] = el instanceof HTMLButtonElement ? el : null
}

function updateTabGlider(instant = false) {
  if (!import.meta.client) return
  const targetTab = hoveredTag.value ?? activeTag.value
  const el = tabBtnRefs.value[targetTab]
  if (!el) return

  if (instant) {
    gliderAnimated.value = false
  }
  gliderRect.value = {
    x: el.offsetLeft,
    y: el.offsetTop,
    width: el.offsetWidth,
    height: el.offsetHeight
  }
  gliderReady.value = true

  if (instant) {
    requestAnimationFrame(() => {
      gliderAnimated.value = true
    })
  }
}

const tabGliderStyle = computed(() => ({
  width: `${gliderRect.value.width}px`,
  height: `${gliderRect.value.height}px`,
  transform: `translate3d(${gliderRect.value.x}px, ${gliderRect.value.y}px, 0)`
}))

onMounted(() => {
  nextTick(() => {
    updateTabGlider(true)
    if (tabsWrapRef.value && 'ResizeObserver' in window) {
      tabsResizeObserver = new ResizeObserver(() => updateTabGlider(true))
      tabsResizeObserver.observe(tabsWrapRef.value)
    }
  })
})

onActivated(() => nextTick(() => updateTabGlider(true)))

onBeforeUnmount(() => tabsResizeObserver?.disconnect())

watch([activeTag, hoveredTag], () => {
  nextTick(() => updateTabGlider(false))
})

const tagTabs = computed<Array<'全部' | NoteTag>>(() => ['全部', ...noteTags])

// 索引已按日期倒序排列，同日保留文件内顺序。换标签后从该分类的第一批重新浏览。
const displayNotes = computed<NoteItem[]>(() => activeTag.value === '全部'
  ? notes
  : notes.filter(note => note.tag === activeTag.value))
</script>

<style>
/* 悬停/选中平滑跟随胶囊滑块 */

.notes-tab-glider {
  box-shadow: var(--ui-shadow-control);
  will-change: transform, width, height;
}

.notes-tab-glider.is-animated {
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
      width 240ms cubic-bezier(0.22, 1, 0.36, 1),
      height 240ms cubic-bezier(0.22, 1, 0.36, 1),
      background-color 180ms ease;
}

.notes-tab {
  font-weight: 500;
  color: var(--ui-ink-secondary);
  background-color: transparent;
}

.notes-tab:hover,
  .notes-tab.is-hovered {
  color: var(--ui-ink);
}

.notes-tab.is-active {
  background-color: var(--ui-canvas);
  color: var(--ui-accent-ink);
  font-weight: 600;
  box-shadow: var(--ui-shadow-control);
}

/* 滑块就绪后由 .notes-tab-glider 统一绘制背景，避免与静态激活底重叠 */

.notes-tabs.has-glider .notes-tab.is-active {
  background-color: transparent;
  box-shadow: none;
}

.notes-tabs.has-glider .notes-tab.is-active:hover,
  .notes-tabs.has-glider .notes-tab.is-active.is-hovered {
  color: var(--ui-accent-ink);
}

/* 宽屏给英文筛选栏留足空间后，首条日期可与它同排。加载中和空列表仍由工具栏正常占位。 */
@container blog-content (width >= 58rem) {
  .notes-page:has(.chat-entry) > .notes-toolbar {
    height: 1.375rem; /* 仅保留工具栏顶部内边距 */
  }

  .notes-page .chat-entry:first-child .chat-meta-row {
    min-height: 2.375rem; /* 与筛选胶囊等高，日期随正文滚动 */
  }
}

.notes-empty {
  background-color: var(--ui-bar-bg);
}
</style>
