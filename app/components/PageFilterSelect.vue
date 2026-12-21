<template>
  <div class="@container/filter pointer-events-auto relative flex min-w-0 flex-1">
    <button
      ref="trigger" type="button" role="combobox" aria-haspopup="listbox" :aria-label="label"
      :aria-controls="menuId" :aria-expanded="opened" :aria-activedescendant="opened ? menuId + '-' + cursor : undefined"
      :popovertarget="menuId" :title="current?.name" :disabled="disabled" @keydown="onKey"
      class="filter-trigger flex h-9.5 w-full min-w-0 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-border-strong focus-visible:outline-accent @max-[8rem]/filter:gap-0.5 @max-[8rem]/filter:pr-1 @max-[8rem]/filter:pl-2 @max-[4.5rem]/filter:pl-1.5"
    >
      <span class="truncate" :class="{ '@max-[8rem]/filter:hidden': current?.shortName }">{{ current?.name }}</span>
      <span v-if="current?.shortName" class="hidden truncate @max-[8rem]/filter:block">{{ current.shortName }}</span>
      <ChevronDown :size="15" class="ml-auto shrink-0 text-ink-secondary motion-safe:transition-transform @max-[4.5rem]/filter:size-3" :class="{ 'rotate-180': opened }" aria-hidden="true" />
    </button>

    <!-- 用原生顶层弹出层避开卡片的滚动裁切，点击外部和 Escape 由浏览器统一收起。 -->
    <div
      :id="menuId" ref="menu" popover="auto" role="listbox" :aria-label="label"
      class="filter-menu pointer-events-auto m-auto w-max space-y-0.5 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-canvas p-1 text-[13px] text-ink"
      @beforetoggle="onToggle" @toggle="opened && revealCursor('center')" @mousedown.prevent
    >
      <div
        v-for="(option, index) in options" :id="menuId + '-' + index" :key="option.value"
        role="option" :aria-selected="modelValue === option.value" :aria-description="option.description"
        class="flex min-h-9 cursor-pointer items-center rounded-xl px-2 py-1.5 font-medium wrap-anywhere text-ink-secondary transition-colors aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-ink"
        :class="{ 'bg-surface-hover text-ink': cursor === index }"
        @pointermove="activeValue = option.value" @click="choose(index)"
      >
        {{ option.name }}
        <span v-if="option.description" class="ml-auto pl-2 text-amber-600" :title="option.description" aria-hidden="true">*</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import { ChevronDown } from 'lucide-vue-next'

const props = defineProps<{
  label: string
  modelValue: T
  disabled?: boolean
  options: readonly { value: T, name: string, shortName?: string, description?: string }[]
}>()
const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()
const menuId = useId()
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const menu = useTemplateRef<HTMLDivElement>('menu')
const opened = ref(false)
// 按值跟踪光标，避免选项列表变化后按回车选中错误的项。
const activeValue = shallowRef<T>()
const cursor = computed(() => Math.max(0, props.options.findIndex(option => option.value === activeValue.value)))
const current = computed(() => props.options.find(option => option.value === props.modelValue))

// 焦点留在组合框上。浏览候选项时只移动光标，确认后才通知页面筛选或切换文件。
function onToggle(event: ToggleEvent) {
  opened.value = event.newState === 'open'
  if (opened.value) activeValue.value = props.modelValue
}

function revealCursor(block: ScrollLogicalPosition = 'nearest') {
  document.getElementById(menuId + '-' + cursor.value)?.scrollIntoView({ block })
}

function choose(index: number) {
  const option = props.options[index]
  if (!option || props.disabled) return
  menu.value?.hidePopover()
  trigger.value?.focus({ preventScroll: true })
  emit('update:modelValue', option.value)
}

function onKey(event: KeyboardEvent) {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  const { key } = event
  if (key === 'Tab' && opened.value) return menu.value?.hidePopover()
  if (key === 'Enter' || key === ' ') {
    if (opened.value) {
      event.preventDefault()
      choose(cursor.value)
    }
    return
  }
  if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(key) && key.length !== 1) return
  event.preventDefault()
  if (!opened.value) trigger.value?.click()
  const last = props.options.length - 1
  let next = cursor.value
  if (key === 'Home') next = 0
  else if (key === 'End') next = last
  else if (key === 'ArrowDown' || key === 'PageDown') next = Math.min(last, next + (key === 'PageDown' ? 5 : 1))
  else if (key === 'ArrowUp' || key === 'PageUp') next = Math.max(0, next - (key === 'PageUp' ? 5 : 1))
  else {
    const match = props.options.findIndex(option => option.name.toLowerCase().startsWith(key.toLowerCase()))
    if (match >= 0) next = match
  }
  activeValue.value = props.options[next]?.value
  revealCursor()
}
</script>

<style scoped>
.filter-trigger[aria-expanded="true"] {
  background-color: var(--ui-canvas);
  border-color: color-mix(in srgb, var(--ui-accent) 48%, transparent);
  color: var(--ui-accent-ink);
}

.filter-menu {
  min-width: min(7rem, 100vw - 1.5rem);
  max-width: min(19rem, 100vw - 1.5rem);
  max-height: min(12.5rem, 100dvh - 2rem);
  box-shadow: var(--ui-shadow-float);
  scrollbar-width: thin;
}

/* 宽屏贴齐按钮左边缘。窄屏允许菜单比按钮更宽，并在窗口边缘自行避让。 */
@supports (position-area: bottom) {
  .filter-menu {
    inset: auto;
    position-area: bottom;
    min-width: min(max(5rem, anchor-size(width)), 100vw - 1.5rem);
    justify-self: anchor-center;
    margin: .5rem .75rem;
    max-height: min(12.5rem, 100% - 1rem);
    position-try-fallbacks: flip-block;
    position-try-order: most-height;
  }
  @media (width >= 36rem) {
    .filter-menu {
      position-area: bottom span-right;
      justify-self: start;
      margin-inline: 0;
    }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .filter-menu:popover-open {
    animation: filter-enter 140ms ease-out;
  }
  @keyframes filter-enter {
    from { opacity: 0; transform: translateY(-3px); }
  }
}
</style>
