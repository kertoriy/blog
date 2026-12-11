<template>
  <div ref="pageRef" class="notes-page flex w-full flex-col gap-3 py-1">
    <!-- 吸顶居中标签筛选栏：悬停平滑跟随，滚动时固定于内容区顶部 -->
    <div class="notes-sticky-bar sticky z-15 flex flex-col top-0 -mx-5 -mt-5.5 px-5 pt-5.5 pb-3 max-[52rem]:top-13 max-[52rem]:-mx-3 max-[52rem]:-mt-4.5 max-[52rem]:px-3 max-[52rem]:pt-3.5 border-b backdrop-blur-md transition-[border-color,background-color] duration-150" :class="isToolbarStuck ? 'is-stuck' : 'border-transparent'">
      <div class="notes-toolbar flex w-full items-center justify-center">
        <div
          ref="tabsWrapRef"
          class="notes-tabs relative inline-flex flex-wrap items-center gap-0.5 rounded-full border border-border/75 p-0.75"
          :class="{ 'has-glider': gliderReady }"
          role="tablist"
          aria-label="碎碎念标签筛选"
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
            class="notes-tab relative z-10 inline-flex h-7.5 cursor-pointer items-center justify-center rounded-full border border-transparent px-3.5 text-[12.5px] transition-colors duration-150"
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

    <div v-else class="notes-empty flex w-full min-w-0 flex-col items-center justify-center rounded-card border border-dashed border-border py-14 text-center">
      <p class="m-0 text-sm font-medium text-ink">当前标签下还没有碎碎念</p>
      <button v-if="activeTag !== '全部'" type="button" class="ui-btn mt-4" @click="selectTag('全部')">
        查看全部
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { noteTags, notes, siteConfig, type NoteItem, type NoteTag } from '~/utils/content'

useSeoMeta({
  title: `碎碎念 · ${siteConfig.name}`,
  description: siteConfig.pageSeoDescriptions?.notes ?? '居中轻盈排布的日常碎碎念与随手想法。'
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

<style>
/* 碎碎念（单中轴居中便签流）：居中吸顶标签滑块栏 + 居中时间胶囊 + 虚线点阵便签卡 + 右下角标签排版水印 */

/* 吸顶固定标签筛选栏（覆盖内容区顶部与左右内边距，滚动时无缝贴合且带磨砂底） */

.notes-sticky-bar {
  background-color: color-mix(in srgb, var(--ui-canvas) 92%, transparent);
}

.notes-sticky-bar.is-stuck {
  border-bottom-color: color-mix(in srgb, var(--ui-border) 88%, transparent);
}

/* 居中单行标签栏，与下方中轴时间胶囊和便签卡保持同一视觉轴线 */

.notes-tabs {
  background-color: var(--ui-bar-bg);
}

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

/* =========================================================
碎碎念卡片填满内容区，左右留白由页面容器统一控制。
========================================================= */

/* 居中时间胶囊行 */

/* 居中对称圆角虚线点阵便签卡（内置标签低透明大字背景水印 + 极淡角隅氛围光） */

/* 标签背景大字水印（位于卡片右下角，文字之下，克制低透明不干扰阅读） */

/* Markdown 正文位于水印之上，保持便签原有的字号与段间距 */

/* 空状态 */

.notes-empty {
  background-color: var(--ui-bar-bg);
}
</style>
