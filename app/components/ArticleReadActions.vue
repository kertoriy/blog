<template>
  <!-- 宽屏预留与编辑面板切换器相同的上下间距，切换模式时返回按钮保持原位。 -->
  <div class="flex shrink-0 items-center gap-2" :class="compact ? 'w-full justify-between py-0.75' : 'article-read-actions col-span-full border-t border-border pt-3'">
    <NuxtLink :to="backPath" :title="t('article.back')" :aria-label="t('article.back')"
      :class="{ 'ui-btn size-8 px-0 @xs/edit-card:size-9': compact }">
      <ArrowLeft :size="compact ? 17 : 15" aria-hidden="true" />
      <span v-if="!compact">{{ t('article.back') }}</span>
    </NuxtLink>
    <!-- 宽屏进入编辑时保留目录，单栏仍从文末进入正文。 -->
    <NuxtLinkLocale
      v-if="showEdit" :to="{ name: 'library-edit-slug', params: { slug }, query: compact ? { panel: 'toc' } : {} }"
      :title="t('editor.editArticle')" :aria-label="t('editor.editArticle')"
      :class="{ 'ui-btn-primary size-8 px-0 @xs/edit-card:size-9': compact }"
    >
      <Pencil :size="compact ? 16 : 14" aria-hidden="true" />
      <span v-if="!compact">{{ t('editor.editArticle') }}</span>
    </NuxtLinkLocale>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, Pencil } from 'lucide-vue-next'

defineProps<{ slug: string, backPath: string, showEdit: boolean, compact?: boolean }>()
const { t } = useI18n()
</script>

<style scoped>
.article-read-actions > a {
  display: inline-flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-width: 2rem;
  min-height: 2rem;
  padding-inline: 0.375rem;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-control);
  background: var(--ui-canvas);
  color: var(--ui-ink-secondary);
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
}

.article-read-actions > a:only-child {
  flex: none;
}

.article-read-actions > a:is(:hover, :focus-visible) {
  color: var(--ui-accent-ink);
  border-color: var(--ui-accent);
}
</style>
