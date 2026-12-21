<template>
  <!-- 保留统计组件实例，窄屏切换视图时沿用用户的展开状态。 -->
  <ReadingStats v-bind="stats" :item-count="items.length" :total="filtered ? articles.length : undefined" />
</template>

<script setup lang="ts">
import { archiveStats } from '~/utils/archiveStats'
import { articles, articleStats, siteArticleStats, type BlogArticle } from '~/utils/articles'

const props = defineProps<{ items: BlogArticle[], filtered: boolean, archive: boolean }>()
const { t, n } = useI18n()

// 固定季节顺序和配色，零篇的季节仍保留图例，方便比较不同时间段。
const seasons = [
  { key: 'spring', color: 'light-dark(#15966e, #55cf9c)' },
  { key: 'summer', color: 'light-dark(#e55875, #fb839d)' },
  { key: 'autumn', color: 'light-dark(#db8625, #ffb65c)' },
  { key: 'winter', color: 'light-dark(#4886dc, #80b6ff)' }
] as const

function formatAverage(value: number | null, unit: 'articles' | 'days') {
  if (value === null) return '—'
  // 稀疏更新的月均值也要区别于 0，同一天发布多篇时平均间隔才可能为 0。
  const rounded = Math.round(value * 10) / 10
  const count = value > 0 && rounded === 0 ? `<${n(0.1)}` : n(rounded)
  return t(`count.${unit}`, { count }, rounded)
}

// 两种统计共用完整筛选结果，卡片的分批加载不影响统计范围。
const stats = computed(() => {
  if (!props.archive) {
    const data = props.filtered ? articleStats(props.items) : siteArticleStats
    return {
      title: t('readingStats.library'),
      label: t('readingStats.articles'),
      summary: t('count.articles', props.items.length),
      metrics: [
        { label: t('readingStats.characters'), value: data.totalWords },
        { label: t('readingStats.average'), value: data.avgWords },
        { label: t('chart.tags'), value: data.totalTags }
      ],
      distribution: t('readingStats.byTag'),
      groups: data.tags
    }
  }

  const { counts, monthlyAverage, averageGap } = archiveStats(props.items)
  const groups = seasons.map(({ key, color }) => ({
    name: `${t(`archive.${key}`)} · ${t(`archive.${key}Months`)}`,
    count: counts[key],
    color
  }))
  const max = Math.max(...Object.values(counts))
  const peaks = seasons.filter(({ key }) => counts[key] === max)
  const peak = max === 0 ? '—' : peaks.length === 1
    ? t(`archive.${peaks[0]!.key}`)
    : t('archive.tie', { count: peaks.length })
  const monthly = formatAverage(monthlyAverage, 'articles')
  return {
    title: t('archive.rhythm'),
    label: t('archive.peak'),
    highlight: peak,
    summary: t('archive.perMonth', { value: monthly }),
    metrics: [
      { label: t('archive.monthly'), value: monthly },
      { label: t('archive.interval'), value: formatAverage(averageGap, 'days') }
    ],
    distribution: t('archive.distribution'),
    groups
  }
})
</script>
