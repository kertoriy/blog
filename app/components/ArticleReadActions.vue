<template>
  <div class="article-read-actions flex shrink-0 items-center gap-1 border-r border-border pr-2 max-sm:gap-0 max-sm:pr-1">
    <NuxtLink :to="backPath" :title="t('article.back')">
      <ArrowLeft :size="15" aria-hidden="true" />
      <span class="max-sm:sr-only">{{ t('article.back') }}</span>
    </NuxtLink>
    <NuxtLinkLocale
      v-if="localEditor" :to="{ name: 'library-edit-slug', params: { slug } }"
      :title="t('editor.editArticle')"
    >
      <Pencil :size="14" aria-hidden="true" />
      <span class="max-sm:sr-only">{{ t('editor.editArticle') }}</span>
    </NuxtLinkLocale>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, Pencil } from 'lucide-vue-next'

defineProps<{ slug: string }>()
const { t } = useI18n()
const localEditor = useLocalArticleAccess()
const localePath = useLocalePath()
const backPath = ref(localePath('/library'))

onMounted(() => {
  // 每次进入文章时只读取一次来源，保留文库或归档的筛选条件；直达文章沿用当前语言的文库。
  const previous = window.history.state?.back
  if (typeof previous !== 'string') return
  const path = previous.split(/[?#]/, 1)[0]
  if (path === localePath('/library') || path === localePath('/archive')) backPath.value = previous
})
</script>

<style scoped>
.article-read-actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-width: 2rem;
  min-height: 2rem;
  padding-inline: 0.375rem;
  border-radius: 0.5rem;
  color: var(--ui-ink-secondary);
  font-size: 0.8125rem;
  white-space: nowrap;
}

.article-read-actions a:is(:hover, :focus-visible) {
  color: var(--ui-accent-ink);
  background-color: var(--ui-surface-subtle);
}
</style>
