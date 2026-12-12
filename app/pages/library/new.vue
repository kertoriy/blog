<template>
  <LocalArticleEditor />
</template>

<script setup lang="ts">
defineOptions({ name: 'NewArticlePage' })
if (!useLocalArticleAccess()) throw createError({ statusCode: 404 })
</script>
