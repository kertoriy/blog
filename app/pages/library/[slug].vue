<template>
  <ArticleDetail v-if="article" :article="article" />
</template>

<script setup lang="ts">
import { getArticleBySlug } from '~/utils/articles'
import { articleScrollToTop } from '~/utils/sheetScroll'

definePageMeta({ scrollToTop: articleScrollToTop })

const { recordArticleRead } = useContentMetrics()

// 详情页按路径独立缓存，不能因路由切换把当前文章替换成另一篇。
const slug = String(useRoute().params.slug ?? '')
const article = computed(() => getArticleBySlug(slug))
if (!article.value) throw createError({ statusCode: 404 })

// 只在打开阅读页时计数，编辑和切换文章信息都不产生阅读记录。
onMounted(() => recordArticleRead(slug))
</script>
