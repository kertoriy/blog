<template>
  <div class="article-read-actions col-span-full flex shrink-0 items-center gap-2 border-t border-border pt-3">
    <slot>
      <NuxtLink :to="backPath" :title="t('article.back')">
        <ArrowLeft :size="15" aria-hidden="true" />
        <span>{{ t('article.back') }}</span>
      </NuxtLink>
      <NuxtLinkLocale
        v-if="localEditor" :to="{ name: 'library-edit-slug', params: { slug } }"
        :title="t('editor.editArticle')"
      >
        <Pencil :size="14" aria-hidden="true" />
        <span>{{ t('editor.editArticle') }}</span>
      </NuxtLinkLocale>
    </slot>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, Pencil } from 'lucide-vue-next'

const props = defineProps<{ slug: string }>()
const { t } = useI18n()
const localEditor = useLocalArticleAccess()
const localePath = useLocalePath()
const backPath = ref(localePath('/library'))

function syncBackPath() {
  // 进入或重新激活文章时保留列表筛选条件；分栏和章节锚点的变化不改写返回目标。
  const previous = window.history.state?.back
  const path = typeof previous === 'string' ? previous.split(/[?#]/, 1)[0] : undefined
  if (props.slug && path === localePath({ name: 'library-edit-slug', params: { slug: props.slug } })) return
  backPath.value = path === localePath('/library') || path === localePath('/archive') ? previous : localePath('/library')
}

onMounted(syncBackPath)
onActivated(syncBackPath)
</script>

<style scoped>
/* 编辑态在同一行插入返回链接和信息按钮，共用阅读态的尺寸、间距与交互样式。 */
.article-read-actions > :deep(:is(a, button)) {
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

.article-read-actions > :deep(:is(a, button):is(:hover, :focus-visible)) {
  color: var(--ui-accent-ink);
  border-color: var(--ui-accent);
}
</style>
