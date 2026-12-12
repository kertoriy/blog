<template>
  <div class="archive-page flex w-full flex-col gap-5 py-1">
    <h1 class="sr-only">{{ t('nav.archive') }}</h1>
    <section
      v-for="group in yearGroups"
      :key="group.year"
      class="archive-year-group flex flex-col gap-2"
      :aria-label="t('archive.label', { year: group.year })"
    >
      <div class="archive-year-bar flex items-center justify-between gap-2 px-0.5">
        <h2 class="archive-year-pill m-0 inline-flex items-center gap-2 px-3 py-1 text-[12.5px] font-semibold tabular-nums text-ink-secondary rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {{ t('archive.year', { year: group.year }) }}
        </h2>
        <span class="archive-year-stats font-mono text-[11.5px] tabular-nums text-ink-muted">{{ group.wordsText }} · {{ t('count.articles', group.items.length) }}</span>
      </div>

      <ul class="archive-list m-0 flex list-none flex-col gap-1.5 p-0">
        <li v-for="article in group.items" :key="article.id" v-bind="menuBindings(article)">
          <NuxtLinkLocale :to="`/library/${article.slug}`" class="archive-row flex w-full items-stretch gap-1.5 no-underline">
            <!-- 左侧独立日期 div -->
            <div class="archive-date-box flex h-8 shrink-0 items-center justify-center px-2 font-mono text-[12px] rounded-lg border font-medium tabular-nums transition-[border-color,background-color,color] duration-150">
              <time :datetime="article.date">{{ article.date }}</time>
            </div>

            <!-- 右侧独立内容 div -->
            <div class="archive-content-box flex h-8 min-w-0 flex-1 items-center justify-between gap-2.5 px-2.5 rounded-lg border transition-[border-color,background-color] duration-150">
              <div class="archive-row-main flex min-w-0 flex-1 items-center gap-1.5">
                <span class="archive-row-icon inline-flex shrink-0 items-center justify-center transition-colors duration-150" :title="article.category" aria-hidden="true">
                  <component :is="getCategoryIcon(article.category)" :size="13.5" :stroke-width="1.8" />
                </span>
                <span class="archive-row-title min-w-0 truncate text-[13.5px] font-medium leading-snug text-ink">{{ article.title }}</span>
              </div>

              <div class="archive-row-tags shrink-0 items-center gap-1 text-[11.5px] whitespace-nowrap transition-colors duration-150">
                <span class="archive-row-hash opacity-65" aria-hidden="true">#</span>
                <span>{{ article.tags.slice(0, 3).join(' ') }}</span>
              </div>
            </div>
          </NuxtLinkLocale>
        </li>
      </ul>
    </section>
    <component :is="ArticleMenu" v-if="isLocalEditor" ref="menu" />
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { BookOpen, Code2, Compass, FileText } from 'lucide-vue-next'
import { articles, type BlogArticle } from '~/utils/articles'


const { t, locale } = useI18n()
const { isLocalEditor, ArticleMenu, menu, menuBindings } = useLocalArticleMenu()

const categoryIcons: Record<string, Component> = {
  工程实践: Code2,
  产品设计: BookOpen,
  可视化: Compass
}

function getCategoryIcon(category: string): Component {
  return categoryIcons[category] ?? FileText
}

function formatYearWords(words: number): string {
  const count = new Intl.NumberFormat(locale.value, {
    notation: words >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 2
  }).format(words)
  return t('count.characters', { count })
}

const yearGroups = computed(() => {
  const map = new Map<string, BlogArticle[]>()
  for (const article of articles) {
    const year = article.date.slice(0, 4) || t('common.unknown')
    if (!map.has(year)) map.set(year, [])
    map.get(year)!.push(article)
  }

  return Array.from(map.entries()).map(([year, items]) => {
    const totalWords = items.reduce((sum, item) => sum + item.wordCount, 0)
    return {
      year,
      items,
      wordsText: formatYearWords(totalWords)
    }
  })
})
</script>

<style>
/* 归档页专属样式：固定边距无 max-w + 左侧日期 div 与右侧内容 div 分体 + 紧凑内边距 */

.archive-year-pill {
  background-color: var(--ui-bar-bg);
}

/* 紧凑单行分体：左日期 div + 右内容 div */

.archive-date-box {
  border-color: var(--ui-border);
  color: var(--ui-ink-muted);
  background-color: var(--ui-bar-bg);
}

.archive-content-box {
  border-color: var(--ui-border);
  background-color: var(--ui-bar-bg);
}

.archive-row-icon {
  color: var(--ui-ink-muted);
}

.archive-row-tags {
  display: flex;
  color: color-mix(in oklab, var(--ui-ink-muted) 80%, transparent);
}

.archive-row:hover .archive-date-box,
  .archive-row:hover .archive-content-box {
  border-color: var(--ui-border-strong);
  background-color: var(--ui-nav-active-bg);
}

.archive-row:hover .archive-date-box,
  .archive-row:hover .archive-row-icon {
  color: var(--ui-ink-secondary);
}

.archive-row:hover .archive-row-tags {
  color: var(--ui-ink-muted);
}

@container blog-content (width < 600px) {
  .archive-row-tags {
    display: none;
  }
}
</style>
