<template>
  <!-- 原生弹出层不受卡片裁切和页面滚动容器限制，点击外部或按 Esc 自动关闭。 -->
  <div
    ref="popup" popover="auto" role="menu" :aria-label="t('library.actions', { title: article?.title })"
    class="fixed inset-auto m-0 w-48 rounded-2xl border border-border bg-canvas p-1.5 text-[13px] text-ink shadow-lg"
    @keydown.up.prevent="switchItem" @keydown.down.prevent="switchItem" @keydown.tab="closeMenu"
    @beforetoggle="onToggle"
  >
    <template v-if="article">
      <div class="mx-1 mb-1 truncate border-b border-border px-2 py-2 text-xs text-ink-muted">{{ article.title }}</div>
      <NuxtLinkLocale
        role="menuitem" :to="{ name: 'library-edit-slug', params: { slug: article.slug } }"
        class="flex h-9 items-center gap-2.5 rounded-xl px-3 hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
        @click="closeMenu"
      >
        <Pencil :size="15" aria-hidden="true" />{{ t('editor.editArticle') }}
      </NuxtLinkLocale>
      <button
        type="button" role="menuitem"
        class="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-rose-500 hover:bg-rose-500/10 focus-visible:bg-rose-500/10 focus-visible:outline-none"
        @click="askToDelete"
      >
        <Trash2 :size="15" aria-hidden="true" />{{ t('library.deleteArticle') }}
      </button>
    </template>
  </div>

  <dialog
    ref="dialog" aria-labelledby="delete-title" aria-describedby="delete-help"
    class="m-auto w-11/12 max-w-md rounded-3xl border border-border bg-canvas p-5 text-ink shadow-xl backdrop:bg-black/35 backdrop:backdrop-blur-sm"
    @cancel="cancelDelete"
  >
    <h2 id="delete-title" class="flex items-center gap-2 text-base font-semibold">
      <Trash2 :size="17" class="shrink-0 text-rose-500" aria-hidden="true" />
      {{ t('library.deleteArticle') }}
    </h2>
    <p id="delete-help" class="mt-3 text-sm leading-relaxed wrap-anywhere text-ink-secondary">
      {{ t('library.deleteHelp', { title: article?.title }) }}
    </p>
    <p v-if="error" role="alert" class="mt-3 rounded-xl bg-surface p-3 text-sm text-ink">{{ error }}</p>
    <div class="mt-5 flex justify-end gap-2">
      <button type="button" class="ui-btn" autofocus :disabled="deleting" @click="dialog?.close()">{{ t('common.cancel') }}</button>
      <button type="button" class="ui-btn-primary bg-rose-600 hover:bg-rose-700 disabled:opacity-50" :disabled="!revision || deleting" @click="confirmDelete">
        {{ t(deleting ? 'library.deleting' : 'library.confirmDelete') }}
      </button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { Pencil, Trash2 } from 'lucide-vue-next'
import type { BlogArticle } from '~/utils/articles'

const { t } = useI18n()
const endpoint = useRuntimeConfig().app.baseURL + 'api/local/articles'
const popup = useTemplateRef<HTMLDivElement>('popup')
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const article = shallowRef<Pick<BlogArticle, 'slug' | 'title'>>()
const revision = ref('')
const deleting = ref(false)
const error = ref('')

async function open(event: MouseEvent, target: Pick<BlogArticle, 'slug' | 'title'>) {
  const menu = popup.value
  if (!menu || !event.currentTarget || dialog.value?.open) return
  event.preventDefault()
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const pointer = event.type === 'contextmenu' && (event.clientX || event.clientY)
  article.value = { slug: target.slug, title: target.title }
  await nextTick()
  if (!menu.isConnected) return
  menu.showPopover()
  // 右键跟随指针，键盘和更多按钮跟随触发元素。按实际菜单尺寸限制在视口内。
  const x = pointer ? event.clientX : rect.right - menu.offsetWidth
  const y = pointer ? event.clientY : rect.bottom + 5
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px'
  menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px'
  menu.querySelector('a')?.focus({ preventScroll: true })
}

function switchItem() {
  const menu = popup.value
  if (!menu) return
  const next = document.activeElement === menu.querySelector('a') ? 'button' : 'a'
  menu.querySelector(next)?.focus({ preventScroll: true })
}

function closeMenu() {
  popup.value?.hidePopover()
}

function onToggle(event: ToggleEvent) {
  if (event.newState === 'open') {
    window.addEventListener('scroll', closeMenu, true)
    window.addEventListener('resize', closeMenu)
  } else detachMenu()
}

function detachMenu() {
  window.removeEventListener('scroll', closeMenu, true)
  window.removeEventListener('resize', closeMenu)
}

function cancelDelete(event: Event) {
  if (deleting.value) event.preventDefault()
}

function deleteError(cause: unknown) {
  const status = (cause as { status?: number }).status
  return t(status === 404 || status === 409 ? 'library.deleteChanged' : 'library.deleteFailed')
}

async function askToDelete() {
  const target = article.value
  if (!target || !dialog.value) return
  closeMenu()
  revision.value = ''
  error.value = ''
  dialog.value.showModal()
  // 确认框打开时锁定版本，关闭后返回的旧请求不能解锁另一篇文章的删除按钮。
  try {
    const data = await $fetch<{ revision: string, meta: { title: string } }>(endpoint + '/read', {
      method: 'POST', body: { slug: target.slug }, retry: 0
    })
    if (!dialog.value?.open || article.value !== target) return
    if (data.meta.title !== target.title) error.value = t('library.deleteChanged')
    else revision.value = data.revision
  } catch (cause) {
    if (dialog.value?.open && article.value === target) error.value = deleteError(cause)
  }
}

async function confirmDelete() {
  if (!article.value || !revision.value || deleting.value) return
  deleting.value = true
  try {
    await $fetch(endpoint, {
      method: 'DELETE', body: { slug: article.value.slug, revision: revision.value }, retry: 0
    })
    // 文库、归档和侧栏共用构建时快照。仅在服务端成功移走文件后刷新，不清理会话草稿。
    window.location.reload()
  } catch (cause) {
    deleting.value = false
    revision.value = ''
    error.value = deleteError(cause)
  }
}

onDeactivated(() => {
  closeMenu()
  dialog.value?.close()
})
onBeforeUnmount(detachMenu)
defineExpose({ open })
</script>
