<template>
  <div class="library-page flex w-full flex-col gap-3">
    <h1 class="sr-only">{{ t('nav.library') }}</h1>
    <aside class="library-tools contents min-w-0" :aria-label="t('nav.library')">
      <!-- 两种布局共用同一组控件，收起站点侧栏或旋转屏幕时保留搜索词和输入焦点。 -->
      <div class="library-search sticky top-0 z-15 flex min-w-0 items-center gap-2 bg-canvas py-2 max-[52rem]:top-13">
        <label for="library-search" class="sr-only text-sm font-semibold text-ink @4xl/blog-content:not-sr-only">{{ t('library.search') }}</label>
        <div
          class="flex h-10 min-w-0 grow cursor-text items-center gap-2.5 rounded-full border border-border bg-surface px-4 transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-border-strong focus-within:bg-canvas focus-within:shadow-[0_0_0_3px_var(--ui-hover-ring-fill),0_0_0_4px_var(--ui-hover-ring-edge)] @4xl/blog-content:grow-0"
          @click="focusSearchInput"
        >
          <Search :size="15" :stroke-width="1.8" class="shrink-0 text-ink-muted" aria-hidden="true" />
          <span v-if="linkedTags.length" class="max-w-1/2 truncate text-xs text-accent-ink">{{ linkedTags.map(tag => `#${tag}`).join(' ') }}</span>
          <input
            id="library-search" ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            class="library-search-input w-full min-w-0 border-0 bg-transparent text-[13.5px] leading-none text-ink outline-none placeholder:text-ink-muted"
            :placeholder="t('library.searchHint')"
            @keydown.esc="clearSearch"
          >
          <button
            v-if="searchQuery || linkedTags.length"
            type="button"
            class="inline-grid size-5 shrink-0 cursor-pointer place-items-center rounded-full bg-surface-hover text-ink-muted transition hover:text-ink"
            :aria-label="t('shell.clearSearch')"
            @click.stop="clearSearch"
          >
            <X :size="12" aria-hidden="true" />
          </button>
        </div>
        <NuxtLinkLocale
          v-if="isLocalEditor"
          to="/library/new"
          class="ui-btn-primary h-10 shrink-0 whitespace-nowrap @max-md/blog-content:w-10 @max-md/blog-content:px-0"
          :title="t('library.newArticle')"
        >
          <Plus :size="17" aria-hidden="true" />
          <span class="@max-md/blog-content:sr-only">{{ t('library.newArticle') }}</span>
        </NuxtLinkLocale>
      </div>
      <ReadingStats
        :title="t('readingStats.library')" :label="t('readingStats.articles')"
        :total="isFiltered ? articles.length : undefined"
        :metrics="[
          { label: t('readingStats.characters'), value: stats.totalWords },
          { label: t('readingStats.average'), value: stats.avgWords },
          { label: t('readingStats.categories'), value: stats.totalCategories },
          { label: t('chart.tags'), value: stats.totalTags }
        ]"
        :distribution="t('readingStats.byCategory')" :groups="stats.categories"
      />
    </aside>

    <!-- 自适应多列上下结构配图文章网格（支持触底滚动加载） -->
    <section class="library-list min-w-0" :aria-label="t('library.list')">
      <template v-if="filteredArticles.length">
        <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-6">
          <div v-for="(card, index) in visibleArticles" :key="card.id" class="group/card relative min-w-0" v-bind="menuBindings(card)">
            <NuxtLinkLocale
              :to="`/library/${card.slug}`"
              class="ui-card-subtle article-card-hover group flex h-full flex-col overflow-hidden"
            >
              <!-- 内嵌圆角画框封面：悬停不放大图片，保持画面沉稳清晰 -->
              <div class="p-2.5 pb-0">
                <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border/55 bg-surface">
                  <ArticleCoverImage
                    :cover="card.cover"
                    :preview="card.previews?.card"
                    :alt="card.title"
                    :loading="index === 0 ? 'eager' : 'lazy'"
                    :fetchpriority="index === 0 ? 'high' : 'auto'"
                    class="size-full object-cover"
                  />
                </div>
              </div>

              <!-- 居中悬浮分类与标签胶囊（悬停卡片时外圈逐渐闭合描边） -->
              <div class="article-tag-pill">
                <Tag :size="11.5" aria-hidden="true" />
                <span class="flex items-center gap-1.5 truncate">
                  <span>{{ card.category }}</span>
                  <template v-for="tag in card.tags.slice(0, 2)" :key="tag">
                    <span class="text-border-strong" aria-hidden="true">·</span>
                    <span>{{ tag }}</span>
                  </template>
                </span>
              </div>

              <div class="flex flex-1 flex-col px-4 pt-3 pb-4">
                <h2 class="m-0 text-[15.5px] font-semibold leading-[1.45] tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-accent-ink">
                  {{ card.title }}
                </h2>
                <p class="mt-2 line-clamp-2 text-[13px] leading-[1.68] text-ink-secondary">
                  {{ card.summary }}
                </p>
                <div class="mt-auto pt-4">
                  <div class="flex items-center justify-between gap-2 border-t border-dashed border-border/75 pt-3 text-[11.5px] tabular-nums text-ink-muted">
                    <span class="inline-flex items-center gap-3 whitespace-nowrap">
                      <span class="inline-flex items-center gap-1.5">
                        <Clock3 :size="12" class="shrink-0 opacity-80" aria-hidden="true" />
                        <span>{{ card.readTime }}</span>
                      </span>
                      <span class="inline-flex items-center gap-1.5" :title="t('library.readTotal', { count: n(getArticleReads(card.slug)) })">
                        <Eye :size="12" class="shrink-0 opacity-80" aria-hidden="true" />
                        <span>{{ t('count.reads', { count: n(getArticleReads(card.slug)) }) }}</span>
                      </span>
                    </span>
                    <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <CalendarDays :size="12" class="shrink-0 opacity-80" aria-hidden="true" />
                      <time :datetime="card.date">{{ card.date }}</time>
                    </span>
                  </div>
                </div>
              </div>
            </NuxtLinkLocale>
            <button
              v-if="isLocalEditor" type="button" aria-haspopup="menu"
              :aria-label="t('library.actions', { title: card.title })" :title="t('library.actions', { title: card.title })"
              class="absolute top-4 right-4 grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-canvas/95 text-ink-secondary shadow-sm transition hover:text-accent-ink pointer-fine:opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100"
              @click="menu?.open($event, card)"
            >
              <Ellipsis :size="17" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- 触底滚动加载哨兵 -->
        <div ref="loadMoreSentinel" class="scroll-load-sentinel" aria-live="polite">
          <span v-if="isLoadingMore" class="scroll-load-status">
            <span class="scroll-load-spinner" aria-hidden="true" />
            <span>{{ t('library.loadingMore') }}</span>
          </span>
          <button v-else-if="hasMore" type="button" class="scroll-load-trigger" @click="loadMore">
            {{ t('library.loadMore') }}
          </button>
          <span v-else class="scroll-load-end">{{ t('library.end') }}</span>
        </div>
      </template>

      <p v-else-if="isLocalEditor && !searchQuery && !linkedTags.length" class="py-14 text-center text-sm text-ink-muted">
        {{ t('library.newHint') }}
      </p>
      <div v-else class="py-14 text-center">
        <p class="text-sm font-medium text-ink">{{ t('library.noMatch') }}</p>
        <p class="mt-1 text-xs text-ink-muted">{{ t('library.tryAgain') }}</p>
        <button type="button" class="ui-btn mt-4" @click="clearSearch">
          {{ t('shell.clearSearch') }}
        </button>
      </div>
    </section>
    <component :is="ArticleMenu" v-if="isLocalEditor" ref="menu" />
  </div>
</template>

<script setup lang="ts">
import {
  CalendarDays,
  Clock3,
  Ellipsis,
  Eye,
  Plus,
  Search,
  Tag,
  X
} from 'lucide-vue-next'
import { articles, articleStats, siteArticleStats } from '~/utils/articles'

const { t, n } = useI18n()

const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const { getArticleReads } = useContentMetrics()
const { isLocalEditor, ArticleMenu, menu, menuBindings } = useLocalArticleMenu()

const searchInputRef = useTemplateRef<HTMLInputElement>('searchInputRef')
const loadMoreSentinel = ref<HTMLElement | null>(null)

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
// 已分享的 ?tag= 链接仍按标签精确匹配。搜索栏显示这些标签，并可一次清空。
const linkedTags = computed(() => typeof route.query.tag === 'string'
  ? route.query.tag.split(',').map(tag => tag.trim()).filter(Boolean)
  : [])

function focusSearchInput() {
  searchInputRef.value?.focus()
}

function tokenizeQuery(raw: string): string[] {
  return raw
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(token => token.replace(/^#+/, ''))
    .filter(Boolean)
}

watch(() => route.query.q, (val) => {
  searchQuery.value = typeof val === 'string' ? val : ''
})

function clearSearch() {
  searchQuery.value = ''
  if (route.query.q || route.query.tag) {
    const nextQuery = { ...route.query }
    delete nextQuery.q
    delete nextQuery.tag
    router.replace(localePath({ name: 'library', query: nextQuery }))
  }
}

const filteredArticles = computed(() => {
  const tokens = tokenizeQuery(searchQuery.value)
  return articles.filter((item) => {
    if (linkedTags.value.length && !linkedTags.value.some(tag => item.tags.includes(tag))) return false
    if (!tokens.length) return true

    const haystack = `${item.title} ${item.summary} ${item.category} ${item.date} ${item.tags.join(' ')} ${item.body}`.toLowerCase()
    return tokens.every(token => haystack.includes(token))
  })
})

// 搜索和分享的标签都作用于完整结果集，滚动加载更多卡片时统计不变。
const isFiltered = computed(() => !!searchQuery.value.trim() || linkedTags.value.length > 0)
const stats = computed(() => isFiltered.value ? articleStats(filteredArticles.value) : siteArticleStats)

const {
  visibleItems: visibleArticles,
  hasMore,
  isLoadingMore,
  loadMore
} = useScrollLoad(filteredArticles, loadMoreSentinel, {
  initialSize: 9,
  step: 6,
  resetKey: () => `${linkedTags.value.join(',')}|${searchQuery.value.trim()}`
})
</script>

<style>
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
    grid-template-columns: minmax(0, 1fr) min(30%, 28rem);
    gap: .5rem;
  }

  .library-list,
  .library-tools {
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-panel);
    background: var(--ui-canvas);
    box-shadow: var(--ui-shadow-sheet);
  }

  .library-list {
    grid-area: 1 / 1;
    padding: 1.25rem;
  }

  /* 列表沿用整张内容卡片的滚动和触底加载，右栏只占可视高度，筛选结果为空时仍可操作。 */
  .library-tools {
    container: reading-rail / inline-size;
    grid-area: 1 / 2;
    display: flex;
    position: sticky;
    top: 0;
    align-self: start;
    flex-direction: column;
    gap: 1rem;
    height: 100cqh;
    overflow-y: auto;
    padding: 1rem;
  }

  .library-search {
    position: static;
    flex: none;
    flex-direction: column;
    align-items: stretch;
    gap: .75rem;
    padding: 0;
  }
}
</style>
