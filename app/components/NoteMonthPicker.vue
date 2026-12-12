<template>
  <button
    type="button" :popovertarget="panelId" aria-haspopup="dialog" :disabled="disabled"
    :title="t('pageSource.newMonth')" :aria-label="t('pageSource.newMonth')"
    class="ui-btn size-8 shrink-0 px-0"
    :class="{ 'border-accent/40 bg-accent-soft text-accent-ink': opened }"
  >
    <Plus :size="16" aria-hidden="true" />
  </button>

  <div
    :id="panelId" ref="panel" popover="auto" role="dialog" :aria-label="t('pageSource.month')"
    class="month-picker m-auto w-72 max-w-[calc(100vw-2.5rem)] overflow-y-auto overscroll-contain rounded-card border border-border bg-canvas p-3 text-ink"
    @beforetoggle="beforeToggle" @toggle="opened && focusMonth()"
  >
    <div class="flex items-center justify-between">
      <button
        type="button" class="ui-btn size-8 px-0 disabled:opacity-40"
        :aria-label="t('pageSource.previousYear')" :disabled="year <= 1" @click="year--"
      >
        <ChevronLeft :size="16" aria-hidden="true" />
      </button>
      <span aria-live="polite" class="text-sm font-semibold tabular-nums">{{ t('pageSource.year', { year }) }}</span>
      <button
        type="button" class="ui-btn size-8 px-0 disabled:opacity-40"
        :aria-label="t('pageSource.nextYear')" :disabled="year >= 9999" @click="year++"
      >
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>

    <div class="my-3 grid grid-cols-4 gap-1" role="radiogroup" :aria-label="t('pageSource.month')">
      <label v-for="item in months" :key="item.value" class="relative cursor-pointer">
        <input
          v-model="month" type="radio" :name="panelId" :value="item.value" class="peer sr-only"
          :aria-current="item.current ? 'date' : undefined"
          @keydown.up.prevent="moveRow(-4)" @keydown.down.prevent="moveRow(4)"
          @keydown.enter.prevent="confirm"
        >
        <span
          class="flex h-9 items-center justify-center rounded-full text-xs transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-accent"
          :class="item.value === month
            ? 'bg-accent font-semibold text-white'
            : item.current ? 'bg-accent-soft font-medium text-accent-ink' : 'font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink'"
        >
          {{ item.label }}
        </span>
      </label>
    </div>

    <div class="flex items-center gap-1.5 border-t border-border pt-3">
      <button
        type="button" class="mr-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2 text-xs font-medium text-accent-ink hover:bg-accent-soft"
        @click="selectToday"
      >
        <CalendarDays :size="14" aria-hidden="true" />{{ t('pageSource.thisMonth') }}
      </button>
      <button type="button" class="ui-btn h-8 px-3 text-xs" @click="panel?.hidePopover()">{{ t('common.cancel') }}</button>
      <button type="button" class="ui-btn-primary h-8 px-4 text-xs" :disabled="disabled" @click="confirm">{{ t('pageSource.openMonth') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-vue-next'

const props = defineProps<{ disabled: boolean }>()
const opened = defineModel<boolean>('opened', { required: true })
const emit = defineEmits<{ select: [month: string] }>()
const { locale, t } = useI18n()
const panelId = useId()
const panel = useTemplateRef<HTMLDivElement>('panel')
const today = ref(new Date())
const year = ref(today.value.getFullYear())
const month = ref(today.value.getMonth() + 1)
const months = computed(() => {
  const format = new Intl.DateTimeFormat(locale.value, { month: 'short' })
  return Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: format.format(new Date(2000, index, 1)),
    current: year.value === today.value.getFullYear() && index === today.value.getMonth()
  }))
})

function selectToday() {
  today.value = new Date()
  year.value = today.value.getFullYear()
  month.value = today.value.getMonth() + 1
}

// 选择期间只改浮层里的年月。取消、点击外部和 Esc 都由原生弹出层收起，并同步解除编辑锁。
function beforeToggle(event: ToggleEvent) {
  opened.value = event.newState === 'open'
  if (opened.value) selectToday()
}

// 等原生浮层可见且 Vue 已更新单选状态后再聚焦，避免键盘事件仍落在工具栏上。
function focusMonth() {
  nextTick(() => panel.value?.querySelector<HTMLInputElement>('input:checked')?.focus())
}

// 左右键沿用单选组的原生行为，上下键按四列布局移动，并在同一年内循环。
function moveRow(offset: number) {
  month.value = (month.value - 1 + offset + 12) % 12 + 1
  focusMonth()
}

function confirm() {
  if (props.disabled) return
  // 文件名按本地年月生成，避免转为 UTC 后在月初切到上个月。
  const key = String(year.value).padStart(4, '0') + '-' + String(month.value).padStart(2, '0')
  panel.value?.hidePopover()
  emit('select', key)
}
</script>

<style scoped>
.month-picker {
  box-shadow: var(--ui-shadow-float);
  max-height: calc(100dvh - 2rem);
}

/* 弹层跟随加号，不占用工具栏高度。旧浏览器沿用原生弹出层居中定位。 */
@supports (position-area: bottom span-left) {
  .month-picker {
    inset: auto;
    position-area: bottom span-left;
    justify-self: end;
    margin: 0.5rem 0;
    max-height: calc(100% - 1rem);
    position-try-fallbacks: flip-block;
  }
}
</style>
