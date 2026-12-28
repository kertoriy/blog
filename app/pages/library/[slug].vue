<template>
  <ArticleDetail v-if="article" :article="article" />
</template>

<script setup lang="ts">
import { getArticleBySlug } from '~/utils/articles'
import { articleScrollToTop } from '~/utils/sheetScroll'

definePageMeta({ scrollToTop: articleScrollToTop })

const route = useRoute()

// 详情页按路径独立缓存，不能因路由切换把当前文章替换成另一篇。
const slug = computed(() => String(route.params.slug ?? ''))
const article = computed(() => getArticleBySlug(slug.value))
if (!article.value) throw createError({ statusCode: 404 })
</script>
