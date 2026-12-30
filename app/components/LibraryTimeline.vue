<template>
  <section
    v-for="group in yearGroups"
    :key="group.year"
    class="archive-year-group flex flex-col gap-2 not-last:mb-5"
    :aria-label="t('archive.label', { year: group.year })"
  >
    <h2 class="archive-year-pill ms-0.5 inline-flex self-start items-center gap-2 px-3 py-1 text-[12.5px] font-semibold tabular-nums text-ink-secondary rounded-full">
      <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
      {{ t('archive.year', { year: group.year }) }}
    </h2>

    <ul class="archive-list m-0 flex list-none flex-col gap-1.5 p-0">
      <li v-for="article in group.items" :key="article.id" v-bind="menuBindings(article)">
        <NuxtLinkLocale
          :to="`/library/${article.slug}`"
          :locale="articleLocale(article.lang)"
          class="archive-row flex w-full items-stretch gap-1.5 no-underline"
        >
          <!-- 左侧独立日期 div -->
          <div class="archive-date-box flex h-8 shrink-0 items-center justify-center px-2 font-mono text-[12px] rounded-lg border font-medium tabular-nums transition-[border-color,background-color,color] duration-150">
            <time :datetime="article.date">{{ article.date }}</time>
          </div>

          <!-- 右侧独立内容 div -->
          <div class="archive-content-box flex h-8 min-w-0 flex-1 items-center justify-between gap-2.5 px-2.5 rounded-lg border transition-[border-color,background-color] duration-150">
            <div class="archive-row-main flex min-w-0 flex-1 items-center gap-1.5">
              <span class="archive-row-icon inline-flex shrink-0 items-center justify-center transition-colors duration-150" aria-hidden="true">
                <component :is="getTagIcon(article.tags)" :size="13.5" :stroke-width="1.8" />
              </span>
              <span class="archive-row-title min-w-0 truncate text-[13.5px] font-medium leading-snug text-ink">{{ article.title }}</span>
            </div>

            <!-- 分栏后按正文实际宽度显示标签，长标签最多占内容区的四成。 -->
            <div v-if="article.tags.length" class="archive-row-tags hidden max-w-2/5 shrink-0 items-center gap-1 text-[11.5px] whitespace-nowrap transition-colors duration-150 @lg/blog-content:flex">
              <span class="archive-row-hash opacity-65" aria-hidden="true">#</span>
              <span class="truncate">{{ article.tags.slice(0, 3).join(' ') }}</span>
            </div>
          </div>
        </NuxtLinkLocale>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { BookOpen, Code2, Compass, FileText } from 'lucide-vue-next'
import type { BlogArticle } from '~/utils/articles'
import { articleLocale } from '~/utils/seo/canonical'

const props = defineProps<{
  items: BlogArticle[]
  menuBindings: ReturnType<typeof useLocalArticleMenu>['menuBindings']
}>()
const { t } = useI18n()

const tagIcons: Record<string, Component> = {
  工程实践: Code2,
  产品设计: BookOpen,
  可视化: Compass
}

function getTagIcon(tags: string[]): Component {
  for (const name of tags) {
    const icon = tagIcons[name]
    if (Object.hasOwn(tagIcons, name) && icon) return icon
  }
  return FileText
}

// 文章索引已按日期倒序排列，按插入顺序分组即可保留年份和年内文章的顺序。
const yearGroups = computed(() => {
  const map = new Map<string, BlogArticle[]>()
  for (const article of props.items) {
    const year = article.date.slice(0, 4) || t('common.unknown')
    if (!map.has(year)) map.set(year, [])
    map.get(year)!.push(article)
  }

  return Array.from(map, ([year, items]) => ({ year, items }))
})
</script>

<style>
/* 归档视图沿用文库的内容宽度，日期和标题分栏显示。 */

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
</style>
