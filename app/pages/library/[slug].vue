<template>
  <ArticleDetail v-if="article" :article="article" />
</template>

<script setup lang="ts">
import { getArticleBySlug } from '~/utils/articles'
import { articleScrollToTop } from '~/utils/sheetScroll'

definePageMeta({ scrollToTop: articleScrollToTop })

const route = useRoute()
const { recordArticleRead } = useContentMetrics()

// 详情页按路径独立缓存，不能因路由切换把当前文章替换成另一篇。
const slug = computed(() => String(route.params.slug ?? ''))
const article = computed(() => getArticleBySlug(slug.value))
if (!article.value) throw createError({ statusCode: 404 })

// 只在打开阅读页或通过上下篇切换文章时计数，编辑和切换文章信息都不产生阅读记录。
onMounted(() => {
  watch(slug, (value) => {
    if (value) void recordArticleRead(value)
  }, { immediate: true })
})
</script>
