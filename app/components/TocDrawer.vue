<template>
  <dialog ref="dialog" class="toc-drawer" :aria-label="label" autofocus @click.self="close" @close="onDialogClose">
    <div class="flex h-13 shrink-0 items-center justify-between gap-2 px-3">
      <div class="flex min-w-0 items-center gap-2.5">
        <span class="grid size-7.5 shrink-0 place-items-center rounded-[9px] border border-border bg-surface text-accent-ink" aria-hidden="true">
          <ListTree :size="15" :stroke-width="1.75" />
        </span>
        <span class="truncate text-sm font-semibold text-ink">{{ label }}</span>
      </div>
      <button type="button" class="blog-icon-btn place-items-center rounded-[9px] cursor-pointer" :aria-label="t('common.close')" @click="close">
        <X :size="17" :stroke-width="1.75" aria-hidden="true" />
      </button>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4">
      <slot />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ListTree, X } from 'lucide-vue-next'

const props = defineProps<{ modelValue: boolean, label: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const { t } = useI18n()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

// 原生模态层提供焦点约束、Esc 和遮罩；收起时同步关闭，保证章节链接能正常跳转。
function syncDialog(open: boolean) {
  const element = dialog.value
  if (!element) return
  if (open && !element.open) {
    // 打开后取消滚动条预留，但用等宽内边距保持正文宽度，避免关闭时文字重新换行。
    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth
    document.documentElement.style.setProperty('--toc-scrollbar-gap', `${scrollbarGap}px`)
    element.showModal()
  }
  else if (!open && element.open) element.close()
}
function close() {
  syncDialog(false)
  emit('update:modelValue', false)
}
function releaseScrollGap() {
  // 页面切换时旧抽屉的关闭事件可能晚到，不能清除新抽屉仍在使用的补偿值。
  if (!document.querySelector('.toc-drawer[open]')) {
    document.documentElement.style.removeProperty('--toc-scrollbar-gap')
  }
}
function onDialogClose() {
  if (dialog.value?.open) return
  releaseScrollGap()
  emit('update:modelValue', false)
}
watch(() => props.modelValue, syncDialog, { flush: 'sync' })
onMounted(() => syncDialog(props.modelValue))
onBeforeUnmount(() => {
  if (dialog.value?.open) dialog.value.close()
  releaseScrollGap()
})
</script>

<style>
.toc-drawer[open] {
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  position: fixed;
  inset: 4px 4px 4px auto;
  width: min(268px, 84vw);
  height: calc(100dvh - 8px);
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-panel);
  color: var(--ui-ink);
  background: var(--ui-canvas);
  box-shadow: 0 14px 36px rgb(15 23 42 / 0.14);
}
.toc-drawer::backdrop {
  background: rgb(15 23 42 / 0.25);
  backdrop-filter: blur(2px);
}
body:has(.toc-drawer[open]) { overflow: hidden; }

/* 取消浏览器的滚动条预留以遮住白边，同时保留正文原有的可用宽度。 */
@media (width < 52rem) {
  html:has(.toc-drawer[open]) {
    overflow: hidden;
    scrollbar-gutter: auto;
    padding-right: var(--toc-scrollbar-gap, 0px);
  }
}
</style>
