<template>
  <LibraryView v-model="searchQuery" :archive="archive" :linked-tags="linkedTags" :empty="!filteredArticles.length">
    <template #stats>
      <LibraryStats class="rail-content" :items="filteredArticles" :filtered="isFiltered" :archive="archive" />
    </template>

    <LibraryTimeline v-if="archive" :items="filteredArticles" :menu-bindings="menuBindings" />
    <template v-else>
      <!-- 图文视图仅按需加载卡片，统计仍覆盖全部匹配文章。 -->
      <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-6">
        <div v-for="(card, index) in visibleArticles" :key="card.id" class="group/card relative min-w-0" v-bind="menuBindings(card)">
          <NuxtLinkLocale
            :to="`/library/${card.slug}`"
            :locale="articleLocale(card.lang)"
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

            <!-- 标签较多时卡片只展示前三个，详情页保留完整列表。 -->
            <div v-if="card.tags.length" class="article-tag-pill">
              <Tag :size="11.5" aria-hidden="true" />
              <span class="truncate">{{ card.tags.slice(0, 3).join(' · ') }}</span>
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
                      <span>{{ t('count.readMinutes', { count: card.readMinutes }) }}</span>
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

    <template #menu>
      <component :is="ArticleMenu" v-if="isLocalEditor" ref="menu" />
    </template>
  </LibraryView>
</template>

<script setup lang="ts">
import { CalendarDays, Clock3, Ellipsis, Eye, Tag } from 'lucide-vue-next'
import { articleLocale } from '~/utils/seo/canonical'
import { sheetPagePath } from '~/utils/sheetScroll'

// 两个地址共享文库实例。手机由窗口滚动，也只在离开或进入文库时回顶。
definePageMeta({
  libraryView: true,
  scrollToTop: (to, from) => sheetPagePath(to) !== sheetPagePath(from)
})

const route = useRoute()
const routeBaseName = useRouteBaseName()
const archive = computed(() => routeBaseName(route) === 'archive')
const { t, n } = useI18n()
const { getArticleReads } = useContentMetrics()
const { isLocalEditor, ArticleMenu, menu, menuBindings } = useLocalArticleMenu()
const { searchQuery, linkedTags, filteredArticles, isFiltered } = useLibrarySearch()
const loadMoreSentinel = ref<HTMLElement | null>(null)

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
