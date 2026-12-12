<template>
  <LocalArticleEditor :slug="slug" />
</template>

<script setup lang="ts">
import { articleScrollToTop } from '~/utils/sheetScroll'

defineOptions({ name: 'EditArticlePage' })
definePageMeta({ scrollToTop: articleScrollToTop })

if (!useLocalArticleAccess()) throw createError({ statusCode: 404 })
const slug = String(useRoute().params.slug)
</script>
