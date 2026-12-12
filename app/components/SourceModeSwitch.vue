<template>
  <div role="group" :aria-label="t('pageSource.mode')" class="source-modes pointer-events-auto inline-flex shrink-0 items-center rounded-full border border-border bg-surface p-0.5">
    <button type="button" :aria-pressed="!editing" :disabled="disabled" :title="t('pageSource.read')" @click="emit('read')">
      <BookOpen :size="15" aria-hidden="true" /><span>{{ t('pageSource.read') }}</span>
    </button>
    <button type="button" :aria-pressed="editing" :disabled="disabled" :title="sourceTitle" @click="emit('source')">
      <CodeXml :size="15" aria-hidden="true" /><span>{{ t('pageSource.open') }}</span>
      <i v-if="unsaved" class="size-1.5 rounded-full bg-amber-500" :aria-label="t('pageSource.unsaved')" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { BookOpen, CodeXml } from 'lucide-vue-next'
defineProps<{ editing: boolean, disabled: boolean, unsaved: boolean, sourceTitle: string }>()
const emit = defineEmits<{ read: [], source: [] }>()
const { t } = useI18n()
</script>

<style>
.source-modes button {
  display: inline-flex;
  height: 1.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  border-radius: 999px;
  padding-inline: 0.55rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--ui-ink-secondary);
  cursor: pointer;
}
.source-modes button[aria-pressed="true"] {
  background: var(--ui-canvas);
  color: var(--ui-accent-ink);
  box-shadow: var(--ui-shadow-control);
}
@container blog-content (width < 32rem) {
  .page-filter-toolbar .source-modes button span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>
