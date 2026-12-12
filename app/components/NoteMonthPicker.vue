<template>
  <button
    type="button" :popovertarget="panelId" aria-haspopup="dialog" :disabled="disabled"
    class="month-trigger flex h-9.5 w-full cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-xs text-ink-secondary transition-colors hover:border-border-strong focus-visible:outline-accent disabled:cursor-default"
  >
    <CalendarDays :size="15" class="text-accent-ink" aria-hidden="true" />
    {{ t('pageSource.month') }}
    <span class="font-semibold text-ink" :class="{ 'font-mono text-sm': selected }">{{ selected || t('notes.allMonths') }}</span>
    <span v-if="drafts?.includes(selected)" class="flex items-center gap-1.5 text-xs" :title="t('pageSource.unsaved')">
      <i class="size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      <span class="@max-xs/source-editor:sr-only">{{ t('pageSource.unsaved') }}</span>
    </span>
    <ChevronDown :size="15" class="month-chevron ml-auto transition-transform" aria-hidden="true" />
  </button>

  <div
    :id="panelId" ref="panel" popover="auto" role="dialog" :aria-label="t('pageSource.month')"
    class="month-picker pointer-events-auto m-auto w-80 max-w-[calc(100vw-2.5rem)] overflow-y-auto overscroll-contain rounded-card border border-border bg-canvas p-3 text-ink"
    @beforetoggle="beforeToggle" @toggle="$event.newState === 'open' && focusMonth()"
  >
    <div class="flex items-center justify-between">
      <button type="button" class="ui-btn size-8 px-0 disabled:opacity-40"
        :aria-label="t('pageSource.previousYear')" :disabled="!previousYear" @click="changeYear(previousYear)">
        <ChevronLeft :size="16" aria-hidden="true" />
      </button>
      <span aria-live="polite" class="text-sm font-semibold tabular-nums">{{ t('pageSource.year', { year }) }}</span>
      <button type="button" class="ui-btn size-8 px-0 disabled:opacity-40"
        :aria-label="t('pageSource.nextYear')" :disabled="!nextYear" @click="changeYear(nextYear)">
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>

    <div class="mt-3 grid grid-cols-4 gap-1.5">
      <button
        v-for="(item, index) in choices" :key="item.id" type="button" :data-month="item.id"
        :aria-label="item.id" :aria-pressed="item.id === selected" :aria-current="item.id === current ? 'date' : undefined"
        :aria-description="allowCreate ? (item.draft ? t('pageSource.unsaved') : item.exists ? t('pageSource.savedMonth') : t('pageSource.createMonth')) : undefined"
        :tabindex="index === cursor ? 0 : -1" :disabled="disabled || !item.available"
        class="relative h-10 cursor-pointer rounded-inner text-xs font-medium text-ink-secondary enabled:hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-white disabled:cursor-default disabled:opacity-40"
        :class="{ 'bg-surface text-ink': item.exists || item.draft }"
        @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)"
        @keydown.up.prevent="move(-4)" @keydown.down.prevent="move(4)"
        @click="select(item.id)"
      >
        {{ item.label }}
        <i v-if="item.draft || item.exists" class="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full"
          :class="item.draft ? 'bg-amber-500' : item.id === selected ? 'bg-white' : 'bg-accent'" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{ selected: string, months: string[], drafts?: string[], disabled?: boolean, allowCreate?: boolean }>()
const emit = defineEmits<{ select: [month: string], 'update:opened': [opened: boolean] }>()
const { locale, t } = useI18n()
const panelId = useId()
const panel = useTemplateRef<HTMLDivElement>('panel')
// 阅读模式只浏览有正文的年份，源码模式可逐年翻到尚未建档的月份。
const years = computed(() => [...new Set(props.months.map(id => Number(id.slice(0, 4))))].sort((a, b) => b - a))
const year = ref(Number(props.selected.slice(0, 4)) || years.value[0] || 1)
const yearIndex = computed(() => years.value.indexOf(year.value))
const previousYear = computed(() => props.allowCreate ? year.value - 1 : years.value[yearIndex.value + 1])
const nextYear = computed(() => {
  if (!props.allowCreate) return years.value[yearIndex.value - 1]
  return year.value < 9999 ? year.value + 1 : undefined
})
const cursor = ref(0)
const current = ref('')

const choices = computed(() => {
  const format = new Intl.DateTimeFormat(locale.value, { month: 'short' })
  return Array.from({ length: 12 }, (_, index) => {
    const id = String(year.value).padStart(4, '0') + '-' + String(index + 1).padStart(2, '0')
    const exists = props.months.includes(id)
    return {
      id, label: format.format(new Date(2000, index, 1)),
      exists, available: props.allowCreate || exists, draft: props.drafts?.includes(id)
    }
  })
})

// 全部月份或新建空月份在阅读索引中没有对应项，打开时从最近有内容的月份开始。
function beforeToggle(event: ToggleEvent) {
  emit('update:opened', event.newState === 'open')
  if (event.newState !== 'open') return
  const now = new Date()
  current.value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
  const id = props.allowCreate || props.months.includes(props.selected) ? props.selected : props.months[0]
  if (!id) return
  year.value = Number(id.slice(0, 4))
  cursor.value = Number(id.slice(5)) - 1
}

function changeYear(target?: number) {
  if (!target) return
  year.value = target
  if (!choices.value[cursor.value]?.available) cursor.value = choices.value.findIndex(item => item.available)
}

function focusMonth() {
  nextTick(() => panel.value?.querySelector<HTMLButtonElement>('[data-month][tabindex="0"]')?.focus())
}

// 方向键只在四列网格里移动焦点。点击或按回车、空格才真正打开月份，避免浏览时误建文件。
function move(offset: number) {
  // 跳过阅读模式下的空月份。同一列没有其他可选项时回到原位置。
  let index = cursor.value
  do {
    index = (index + offset + 12) % 12
  } while (index !== cursor.value && !choices.value[index]?.available)
  cursor.value = index
  focusMonth()
}

function select(id: string) {
  if (props.disabled || (!props.allowCreate && !props.months.includes(id))) return
  panel.value?.hidePopover()
  emit('select', id)
}
</script>

<style scoped>
/* 跨断点移动阅读栏时浏览器会自动收起弹层。箭头与无障碍展开状态都跟随原生 popover。 */
.month-trigger:has(+ .month-picker:popover-open) {
  border-color: color-mix(in srgb, var(--ui-accent) 40%, transparent);
}
.month-trigger:has(+ .month-picker:popover-open) .month-chevron {
  rotate: 180deg;
}

.month-picker {
  box-shadow: var(--ui-shadow-float);
  max-height: calc(100dvh - 2rem);
}

/* 下拉层跟随选择框，空间不足时向上展开。旧浏览器沿用原生弹出层居中定位。 */
@supports (position-area: bottom) {
  .month-picker {
    inset: auto;
    position-area: bottom;
    width: min(anchor-size(width), 26rem);
    margin: 0.5rem auto;
    max-height: calc(100% - 1rem);
    position-try-fallbacks: flip-block;
  }
}
</style>
