<template>
  <div ref="page" class="library-page flex w-full flex-col gap-3" :style="{ '--library-width': railWidthCss(railWidth, 14) }">
    <h1 class="sr-only">{{ t(archive ? 'nav.archive' : 'nav.library') }}</h1>
    <aside class="library-tools contents min-w-0" :aria-label="t('nav.library')">
      <RailResizeHandle v-model="railWidth" :min-rem="14" />
      <!-- 在最窄的本地侧栏给搜索框单独留一行，避免标签和新建按钮挤掉输入位置。 -->
      <div class="library-search rail-actions sticky top-0 z-15 flex min-w-0 flex-wrap items-center justify-between gap-2 @max-4xl/blog-content:py-2 max-[52rem]:top-13">
        <!-- 同一文库的两种视图保留各自的静态地址，直接打开归档链接也能看到完整时间线。 -->
        <nav class="library-views inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-surface/85 p-0.5 backdrop-blur-md" :aria-label="t('library.view')">
          <NuxtLinkLocale
            v-for="view in views" :key="view.path"
            :to="{ path: view.path, query: route.query }"
            :title="t(view.label)" :aria-label="t(view.label)"
            class="grid size-8 place-items-center rounded-full text-ink-secondary transition-colors hover:text-accent-ink aria-[current=page]:bg-canvas aria-[current=page]:text-accent-ink aria-[current=page]:shadow-sm"
          >
            <component :is="view.icon" :size="16" aria-hidden="true" />
          </NuxtLinkLocale>
        </nav>
        <label for="library-search" class="sr-only">{{ t('library.search') }}</label>
        <div
          class="library-search-box @container/search flex h-10 min-w-0 flex-1 cursor-text items-center gap-2 rounded-full border border-border bg-surface/85 px-3 backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-border-strong focus-within:bg-canvas focus-within:shadow-[0_0_0_3px_var(--ui-hover-ring-fill),0_0_0_4px_var(--ui-hover-ring-edge)] @max-xs/reading-rail:order-last @max-xs/reading-rail:basis-full"
          @click="searchInputRef?.focus()"
        >
          <Search :size="15" :stroke-width="1.8" class="shrink-0 text-ink-muted @max-[10rem]/search:hidden" aria-hidden="true" />
          <span v-if="linkedTags.length" class="max-w-1/3 shrink-0 truncate text-xs text-accent-ink">{{ linkedTags.map(tag => `#${tag}`).join(' ') }}</span>
          <input
            id="library-search" ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            class="library-search-input min-w-0 flex-1 border-0 bg-transparent text-[13.5px] leading-none text-ellipsis text-ink outline-none placeholder:text-ink-muted"
            :placeholder="t('library.searchHint')" :title="t('library.searchHint')"
            @keydown.esc="clearSearch"
          >
          <button
            v-if="searchQuery || linkedTags.length"
            type="button"
            class="inline-grid size-5 shrink-0 cursor-pointer place-items-center rounded-full bg-surface-hover text-ink-muted transition hover:text-ink"
            :aria-label="t('shell.clearSearch')" :title="t('shell.clearSearch')"
            @click.stop="clearSearch"
          >
            <X :size="12" aria-hidden="true" />
          </button>
        </div>
        <NuxtLinkLocale
          v-if="canEdit"
          to="/library/new"
          class="ui-btn-primary size-8 shrink-0 px-0"
          :aria-label="t('library.newArticle')" :title="t('library.newArticle')"
        >
          <Plus :size="16" aria-hidden="true" />
        </NuxtLinkLocale>
      </div>
      <slot name="stats" />
    </aside>

    <section class="library-list min-w-0" :aria-label="t('library.list')">
      <div v-if="empty && (searchQuery.trim() || linkedTags.length)" class="py-14 text-center">
        <p class="text-sm font-medium text-ink">{{ t('library.noMatch') }}</p>
        <p class="mt-1 text-xs text-ink-muted">{{ t('library.tryAgain') }}</p>
        <button type="button" class="ui-btn mt-4" @click="clearSearch">
          {{ t('shell.clearSearch') }}
        </button>
      </div>
      <p v-else-if="empty" class="py-14 text-center text-sm text-ink-muted">
        {{ t(canEdit ? 'library.newHint' : 'archive.empty') }}
      </p>
      <div v-else class="library-results">
        <slot />
      </div>
    </section>
    <slot name="menu" />
  </div>
</template>

<script setup lang="ts">
import { Archive, LayoutGrid, Plus, Search, X } from 'lucide-vue-next'
import { railWidthCss } from '~/utils/railWidth'

const props = defineProps<{ archive: boolean, empty: boolean, linkedTags: string[] }>()
const searchQuery = defineModel<string>({ required: true })
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const canEdit = useLocalArticleAccess()
const page = useTemplateRef<HTMLElement>('page')
const railWidth = ref<number | null>(null)
const searchInputRef = useTemplateRef<HTMLInputElement>('searchInputRef')
const views = [
  { path: '/library', label: 'library.cards', icon: LayoutGrid },
  { path: '/archive', label: 'library.timeArchive', icon: Archive }
]

// 只在视图切换后柔和显示新数据，筛选栏和面板外框保持静止，逐字搜索不重复播放。
watch(() => props.archive, () => {
  if (!page.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const panel of page.value.querySelectorAll('.library-results, .stats-panel')) {
    panel.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' })
  }
}, { flush: 'post' })

// 清空只影响检索条件，保持当前视图、语言和其他查询参数。
function clearSearch() {
  searchQuery.value = ''
  if (route.query.q === undefined && route.query.tag === undefined) return
  const query = { ...route.query }
  delete query.q
  delete query.tag
  router.replace({ path: route.path, query })
}
</script>

<style>
.library-tools > .rail-resize-handle { display: none; }

/* 窄屏吸顶筛选栏保持外层透明，仅内部悬浮胶囊接收点击，避免实心底色横切滚动卡片。 */
.library-search {
  pointer-events: none;
}

.library-search > * {
  pointer-events: auto;
}

.library-views,
.library-search-box {
  box-shadow: var(--ui-shadow-control);
}

/* 内容区和详情页一样达到 56rem 才分栏，工作区还包含 3rem 的外置滚动条和间距。 */
@media (width >= 59rem) {
  .blog-workspace:has(.library-page) {
    container: library-workspace / inline-size;
  }
}

@container library-workspace (min-width: 59rem) {
  .blog-sheet:has(.library-page) {
    container-type: size;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  .blog-content:has(> .library-page) {
    display: grid;
    padding: 0;
  }

  .library-page {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--library-width, clamp(14rem, 20%, 24rem));
    gap: .5rem;
  }

  .library-list {
    grid-area: 1 / 1;
    padding: 1.25rem;
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-panel);
    background: var(--ui-canvas);
    box-shadow: var(--ui-shadow-sheet);
  }

  /* 右栏整体吸顶，统计在下方卡片内滚动，不带走搜索框，也不改变列表的触底位置。 */
  .library-tools {
    container: reading-rail / inline-size;
    grid-area: 1 / 2;
    display: flex;
    position: sticky;
    top: 0;
    align-self: start;
    flex-direction: column;
    gap: .5rem;
    height: 100cqh;
  }

  .library-tools > .rail-resize-handle { display: grid; }

  .library-search {
    position: static;
    pointer-events: auto;
  }

  .library-views,
  .library-search-box {
    box-shadow: none;
  }
}
</style>
