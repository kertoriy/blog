<template>
  <button
    type="button" :disabled="disabled" :aria-label="label"
    :aria-description="unsaved ? t('pageSource.unsaved') : undefined"
    :title="unsaved ? label + ' · ' + t('pageSource.unsaved') : label"
    class="pointer-events-auto relative size-9 shrink-0 px-0 disabled:cursor-default disabled:opacity-50 @max-xs/source-editor:size-8"
    :class="editing ? 'ui-btn hover:text-accent-ink' : 'ui-btn-primary'"
  >
    <ArrowLeft v-if="editing" :size="17" aria-hidden="true" />
    <Pencil v-else :size="17" aria-hidden="true" />
    <span v-if="unsaved" class="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { ArrowLeft, Pencil } from 'lucide-vue-next'

const props = defineProps<{ editing: boolean, disabled: boolean, unsaved: boolean }>()
const { t } = useI18n()
const label = computed(() => t(props.editing ? 'pageSource.back' : 'pageSource.edit'))
</script>
