<template>
  <div class="notes-page flex w-full flex-col py-1">
    <h1 class="sr-only">{{ t('nav.notes') }}</h1>
    <ReadingRail :label="t('notes.filters')">
      <template #actions="{ wide }">
        <PageToolbar source-page="notes" :wide="wide" :filter-key="activeTag">
          <PageFilterSelect v-model="activeTag" :label="t('notes.filter')" :options="tagOptions" />
        </PageToolbar>
      </template>
      <ReadingStats
        compact :title="t('readingStats.notes')" :label="t('readingStats.entries')"
        :summary="t('count.notes', notes.length)" :total="activeTag !== '全部' ? notes.length : undefined"
        :metrics="[
          { label: t('readingStats.characters'), value: stats.words },
          { label: t('readingStats.days'), value: stats.days }
        ]"
        :distribution="t('readingStats.byTag')" :groups="stats.groups"
      />
    </ReadingRail>

    <NotesFeed v-if="displayNotes.length" :key="activeTag" :items="displayNotes" :filter="activeTag" @select-tag="toggleTag" />

    <div v-else class="notes-empty flex w-full min-w-0 flex-col items-center justify-center rounded-card border border-dashed border-border py-14 text-center">
      <p class="m-0 text-sm font-medium text-ink">{{ t('notes.empty') }}</p>
      <button v-if="activeTag !== '全部'" type="button" class="ui-btn mt-4" @click="activeTag = '全部'">
        {{ t('notes.viewAll') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { noteTags, notes, type NoteItem, type NoteTag } from '~/utils/content'

const { t } = useI18n()

const activeTag = ref<'全部' | NoteTag>('全部')

function toggleTag(tag: NoteTag) {
  activeTag.value = activeTag.value === tag ? '全部' : tag
}

const tagOptions = computed(() => [
  { value: '全部' as const, name: t('common.all') },
  ...noteTags.map(tag => ({ value: tag, name: t('notes.tags.' + tag) }))
])

const displayNotes = computed<NoteItem[]>(() => notes.filter(note => activeTag.value === '全部' || note.tag === activeTag.value))

// 记录天数按作者填写的日期去重，同一天内不同分钟的多条记录只计一天。
const stats = computed(() => {
  const items = displayNotes.value
  const groups = noteTags.map(tag => ({
    name: t('notes.tags.' + tag),
    color: noteTagColors[tag],
    count: items.filter(note => note.tag === tag).length
  })).filter(group => group.count > 0)
  return {
    groups,
    words: items.reduce((sum, note) => sum + note.wordCount, 0),
    days: new Set(items.map(note => note.date.slice(0, 10))).size
  }
})
</script>

<style scoped>
.notes-empty {
  background-color: var(--ui-bar-bg);
}
</style>
