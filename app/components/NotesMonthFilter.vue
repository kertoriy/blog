<template>
  <div v-if="months.length || selected" class="notes-month-filter pointer-events-auto flex w-full items-center gap-2">
    <NoteMonthPicker :selected="selected" :months="months" :disabled="!months.length" @select="selected = $event" />
    <button v-if="selected" type="button" class="ui-btn size-9.5 shrink-0 px-0"
      :title="t('notes.allMonths')" :aria-label="t('notes.allMonths')" @click="selected = ''">
      <X :size="15" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next'

// 只接收阅读索引和筛选值，清空选择即可回到全部月份，不触发本地文件操作。
defineProps<{ months: string[] }>()
const selected = defineModel<string>({ required: true })
const { t } = useI18n()
</script>

<style>
/* 窄屏时月份筛选跟在标签之后，移到桌面右栏时使用工具栏原有的排列顺序。 */
.notes-page .notes-month-filter {
  order: 3;
}
</style>
