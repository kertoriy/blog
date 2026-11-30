<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { noteTags, notes, type NoteItem, type NoteTag } from '~/utils/content'
import '~/assets/css/blog-notes.css'

useSeoMeta({
  title: '碎碎念 · kertoriy 的研发空间',
  description: '居中轻盈排布的日常碎碎念与随手想法。'
})

const pageRef = ref<HTMLElement | null>(null)
const tabsWrapRef = ref<HTMLElement | null>(null)
const tabBtnRefs = ref<Record<string, HTMLButtonElement | null>>({})
const isToolbarStuck = ref(false)

const activeTag = ref<'全部' | NoteTag>('全部')
const hoveredTag = ref<'全部' | NoteTag | null>(null)

const gliderReady = ref(false)
const gliderAnimated = ref(false)
const gliderRect = ref({ x: 0, y: 0, width: 0, height: 0 })

let scrollHost: HTMLElement | null = null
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

function syncToolbarStuck() {
  if (!import.meta.client) return
  isToolbarStuck.value = scrollHost ? scrollHost.scrollTop > 8 : window.scrollY > 8
}

onMounted(() => {
  const sheet = pageRef.value?.closest('.blog-sheet') as HTMLElement | null
  if (sheet) {
    const overflowY = window.getComputedStyle(sheet).overflowY
    scrollHost = overflowY === 'auto' || overflowY === 'scroll' ? sheet : null
  }
  if (scrollHost) {
    scrollHost.addEventListener('scroll', syncToolbarStuck, { passive: true })
  }
  window.addEventListener('scroll', syncToolbarStuck, { passive: true })
  syncToolbarStuck()

  nextTick(() => {
    updateTabGlider(true)
    if (tabsWrapRef.value && 'ResizeObserver' in window) {
      tabsResizeObserver = new ResizeObserver(() => updateTabGlider(true))
      tabsResizeObserver.observe(tabsWrapRef.value)
    }
  })
})

onActivated(() => {
  syncToolbarStuck()
  nextTick(() => updateTabGlider(true))
})

onBeforeUnmount(() => {
  scrollHost?.removeEventListener('scroll', syncToolbarStuck)
  tabsResizeObserver?.disconnect()
  if (import.meta.client) {
    window.removeEventListener('scroll', syncToolbarStuck)
  }
})

watch([activeTag, hoveredTag], () => {
  nextTick(() => updateTabGlider(false))
})

const tagTabs = computed<Array<'全部' | NoteTag>>(() => ['全部', ...noteTags])

// 索引已按日期和同日序号排序；换标签时从该分类的第一批重新浏览。
const displayNotes = computed<NoteItem[]>(() => activeTag.value === '全部'
  ? notes
  : notes.filter(note => note.tag === activeTag.value))

function selectTag(tag: '全部' | NoteTag) {
  if (activeTag.value === tag) return
  activeTag.value = tag
  const sheet = pageRef.value?.closest('.blog-sheet')
  if (sheet && getComputedStyle(sheet).overflowY === 'auto') sheet.scrollTop = 0
  else window.scrollTo(0, 0)
}

</script>

<template>
  <div ref="pageRef" class="notes-page">
    <!-- 吸顶居中标签筛选栏：悬停平滑跟随，滚动时固定于内容区顶部 -->
    <div class="notes-sticky-bar" :class="{ 'is-stuck': isToolbarStuck }">
      <div class="notes-toolbar">
        <div
          ref="tabsWrapRef"
          class="notes-tabs"
          :class="{ 'has-glider': gliderReady }"
          role="tablist"
          aria-label="碎碎念标签筛选"
          @mouseleave="hoveredTag = null"
        >
          <span
            v-if="gliderReady"
            class="notes-tab-glider"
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
            class="notes-tab"
            :class="{ 'is-active': activeTag === tab, 'is-hovered': hoveredTag === tab }"
            :aria-selected="activeTag === tab"
            @mouseenter="hoveredTag = tab"
            @focus="hoveredTag = tab"
            @blur="hoveredTag = null"
            @click="selectTag(tab)"
          >
            {{ tab }}
          </button>
        </div>
      </div>
    </div>

    <NotesFeed v-if="displayNotes.length" :key="activeTag" :items="displayNotes" :filter="activeTag" />

    <div v-else class="notes-empty">
      <p class="m-0 text-sm font-medium text-ink">当前标签下还没有碎碎念</p>
      <button v-if="activeTag !== '全部'" type="button" class="ui-btn mt-4" @click="selectTag('全部')">
        查看全部
      </button>
    </div>
  </div>
</template>
