<template>
  <div class="friends-page flex w-full flex-col pt-1 pb-4">
    <h1 class="sr-only">{{ t('nav.friends') }}</h1>
    <ReadingRail :label="t('nav.friends')">
      <PageToolbar source-page="friends">
        <div class="ml-auto flex h-9.5 items-center">
          <button
            type="button"
            class="ui-floating-btn text-accent-ink hover:border-accent hover:text-accent-ink"
            aria-haspopup="dialog"
            aria-controls="friend-exchange"
            @click="groupDialog?.showModal()"
          >
            <Plus :size="15" aria-hidden="true" />
            {{ t('friends.apply') }}
          </button>
        </div>
        <template #reading>
          <ReadingStats
            :title="t('readingStats.friends')" :label="t('readingStats.blogs')"
            :distribution="t('readingStats.byGroup')" :groups="groupCounts"
          />
        </template>
      </PageToolbar>
    </ReadingRail>
    <!-- 友链分组卡片网格 -->
    <div v-if="groupedFriends.length" class="friends-groups flex flex-col gap-6">
      <section
        v-for="section in groupedFriends"
        :key="section.group"
        class="friends-group flex flex-col gap-3.5"
        :aria-label="section.group"
      >
        <div class="friends-group-head flex items-center justify-center gap-4">
          <h2 class="friends-group-pill m-0 inline-flex shrink-0 items-center gap-2 px-3.5 py-1 text-[12.5px] font-semibold text-ink-secondary rounded-full">
            <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {{ section.group }}
          </h2>
        </div>

        <div class="friends-grid grid gap-4">
          <a
            v-for="friend in section.items"
            :key="friend.name"
            :href="friend.url"
            target="_blank"
            rel="noopener noreferrer"
            class="friend-card relative flex items-center gap-3.5 px-4 py-3.5 no-underline rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas"
          >
            <!-- 左侧虚线双环圆形头像 -->
            <span class="friend-avatar-ring inline-grid size-13 shrink-0 place-items-center p-0.75 rounded-full border border-dashed transition-colors duration-300 ease-out" aria-hidden="true">
              <span class="friend-avatar-inner inline-grid size-full place-items-center overflow-hidden rounded-full">
                <img
                  v-if="friend.avatar && !failedAvatars[friend.avatar]"
                  :src="resolveImage(friend.avatar)"
                  :alt="friend.name"
                  loading="lazy"
                  class="friend-avatar-img size-full object-cover"
                  @error="handleAvatarError(friend.avatar)"
                >
                <span v-else class="friend-avatar-fallback text-sm font-semibold text-accent-ink">
                  {{ friend.name.slice(0, 1) }}
                </span>
              </span>
            </span>

            <!-- 右侧：昵称 + 轻标签 + 简介 -->
            <div class="friend-info flex min-w-0 flex-1 flex-col gap-1">
              <div class="friend-head-row flex items-center justify-between gap-2">
                <h3 class="friend-name m-0 min-w-0 truncate text-[14.5px] font-semibold leading-[1.3] tracking-[-0.01em] transition-colors duration-150">{{ friend.name }}</h3>
                <span class="friend-tag shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-[background-color,color] duration-150">{{ friend.tag }}</span>
              </div>
              <p class="friend-desc m-0 line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.58] text-ink-secondary">{{ friend.desc }}</p>
            </div>
          </a>
        </div>
      </section>
    </div>
    <p v-else class="m-0 rounded-card border border-dashed border-border py-14 text-center text-sm text-ink-muted">
      {{ t('friends.empty') }}
    </p>

    <!-- 原生对话框负责焦点管理和 Esc 关闭，内层容器覆盖面板，只有点击遮罩才触发 self。 -->
    <dialog
      id="friend-exchange"
      ref="groupDialog"
      aria-labelledby="friend-group-title"
      aria-describedby="friend-group-info"
      class="friend-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-11/12 max-w-96 overflow-y-auto overscroll-contain rounded-card border border-border bg-canvas p-0 text-ink"
      @click.self="groupDialog?.close()"
      @close="resetExchange"
    >
      <!-- 矮屏需要滚动到资料末尾，关闭按钮始终可用，透明区域不阻挡扫码或复制。 -->
      <div class="pointer-events-none sticky top-0 z-10 h-0">
        <button
          type="button"
          class="pointer-events-auto absolute top-1 right-1 grid size-9 cursor-pointer place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-accent"
          :aria-label="t('common.close')"
          @click="groupDialog?.close()"
        >
          <X :size="17" aria-hidden="true" />
        </button>
      </div>
      <header class="friend-invitation relative flex min-h-28 items-center overflow-hidden border-b border-border px-6 py-5 max-[23rem]:px-4">
        <div class="pr-9" :class="{ 'friend-invitation-copy': mascotSrc }">
          <h2 id="friend-group-title" class="text-xl font-semibold">{{ t('friends.exchange') }}</h2>
          <p id="friend-group-info" class="mt-2 text-[13px] leading-relaxed text-balance text-ink-secondary">
            {{ t('friends.contactMe') }}
          </p>
        </div>
        <img v-if="mascotSrc" :src="mascotSrc" alt="" loading="lazy" class="friend-mascot pointer-events-none absolute bottom-0 object-cover object-top select-none">
      </header>
      <div class="flex flex-col items-center gap-2 px-5 pt-5 pb-4" :class="{ 'friend-contact-compact': showSiteInfo }">
        <!-- 保留二维码四周的白边，暗色主题下也能完整识别。长按可保存原始群卡。 -->
        <div v-if="groupQrSrc" class="friend-qr-frame aspect-square w-46 max-w-full overflow-hidden rounded-xl bg-white">
          <img
            :src="groupQrSrc"
            :alt="t('friends.qr')"
            loading="lazy"
            class="friend-group-qr block size-full object-contain"
            @error="failedGroupQr = groupQrSrc"
          >
        </div>
        <!-- 群号本身就是复制入口。图片加载失败时，仍可按群号或群名搜索。 -->
        <button
          type="button"
          class="group inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-md px-2 text-sm transition-colors hover:bg-surface focus-visible:outline-accent"
          :aria-label="`${groupCopyLabel} ${groupNumber || siteConfig.fanGroupName}`"
          :title="groupCopyLabel"
          @click="copyText('group', groupNumber || siteConfig.fanGroupName)"
        >
          <span class="shrink-0 text-ink-secondary">{{ groupNumber ? t('friends.groupNumber') : t('friends.groupName') }}</span>
          <span class="min-w-0 font-medium tracking-wide tabular-nums wrap-anywhere select-all">{{ groupNumber || siteConfig.fanGroupName }}</span>
          <Check v-if="copiedKey === 'group'" :size="15" class="shrink-0 text-accent-ink" aria-hidden="true" />
          <Copy v-else :size="15" class="shrink-0 text-ink-muted group-hover:text-accent-ink" aria-hidden="true" />
        </button>
      </div>
      <!-- 展开只影响逐项查看和复制，整份 JSON 始终可直接复制。 -->
      <div class="px-6 pb-2 max-[23rem]:px-4">
        <div class="flex items-center justify-between gap-2 border-t border-border pt-2 text-[13px]">
          <button
            type="button"
            class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-sm font-medium hover:text-accent-ink focus-visible:outline-accent"
            :aria-expanded="showSiteInfo"
            aria-controls="friend-site-info"
            @click="toggleSiteInfo"
          >
            {{ t('friends.siteInfo') }}
            <ChevronDown :size="14" aria-hidden="true" class="text-ink-muted motion-safe:transition-transform" :class="{ 'rotate-180': showSiteInfo }" />
          </button>
          <button
            type="button"
            class="min-h-10 cursor-pointer rounded-sm text-accent-ink underline-offset-4 hover:underline focus-visible:outline-accent"
            @click="copySelfJson"
          >
            {{ copiedKey === 'self-json' ? t('friends.copiedJson') : t('friends.quickCopy') }}
          </button>
        </div>
        <div v-show="showSiteInfo" id="friend-site-info" ref="siteInfo" class="-mx-2 flex flex-col pb-2">
          <button
            v-for="field in selfFields"
            :key="field.key"
            type="button"
            class="group flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-surface focus-visible:outline-accent"
            :class="{ 'text-accent-ink': copiedKey === field.key }"
            :title="t('friends.copyField', { field: field.label })"
            @click="copyText(field.key, field.value)"
          >
            <span class="w-12 shrink-0 text-xs text-ink-muted max-[23rem]:w-10">{{ field.label }}</span>
            <span class="min-w-0 flex-1 text-[13px] leading-relaxed wrap-anywhere max-[23rem]:text-xs">{{ field.value }}</span>
            <Check v-if="copiedKey === field.key" :size="14" class="shrink-0 text-accent-ink" aria-hidden="true" />
            <Copy v-else :size="14" class="shrink-0 text-ink-muted transition-opacity group-hover:text-accent-ink group-focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100" aria-hidden="true" />
          </button>
        </div>
      </div>
      <span role="status" class="sr-only">{{ copiedKey ? t('common.copied') : '' }}</span>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { Check, ChevronDown, Copy, Plus, X } from 'lucide-vue-next'
import type { FriendItem } from '~/utils/content'

const { t } = useI18n()
// 友链分组、统计和申请弹窗都使用当前阅读语言的已保存内容，编辑草稿不影响展示。
const { siteConfig, friends, about } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL
const failedAvatars = ref<Record<string, boolean>>({})
const copiedKey = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const groupDialog = useTemplateRef<HTMLDialogElement>('groupDialog')
const siteInfo = useTemplateRef<HTMLDivElement>('siteInfo')
const failedGroupQr = ref('')
const showSiteInfo = ref(false)
const mascotSrc = computed(() => resolveImage(about.value.personality.mascot))

const groupedFriends = computed(() => {
  const map = new Map<string, FriendItem[]>()
  for (const item of friends.value) {
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

const groupCounts = computed(() => groupedFriends.value.map(({ group, items }) => ({
  name: group, count: items.length
})))

// YAML 中未加引号的群号会被解析成数字，展示和复制统一使用同一份文本。
const groupNumber = computed(() => String(siteConfig.value.fanGroupNumber ?? '').trim())
const groupCopyLabel = computed(() => groupNumber.value ? t('friends.copyGroupNumber') : t('friends.copyGroupName'))

// 二维码是可选入口，加载失败只隐藏图片，不影响按群号加群。
const groupQrSrc = computed(() => {
  const src = resolveImage(siteConfig.value.fanGroupQr?.trim())
  return src === failedGroupQr.value ? '' : src
})

const selfFields = computed(() => [
  { key: 'name', label: t('friends.name'), value: siteConfig.value.brand },
  { key: 'desc', label: t('friends.desc'), value: siteConfig.value.subtitle },
  { key: 'url', label: t('friends.url'), value: siteConfig.value.siteUrl },
  { key: 'avatar', label: t('friends.avatar'), value: `${siteConfig.value.siteUrl}/${siteConfig.value.avatar}` }
])

function resolveImage(path?: string) {
  if (!path) return ''
  return /^https?:\/\//i.test(path) ? path : `${baseURL}${path.replace(/^\//, '')}`
}

function handleAvatarError(key: string) {
  failedAvatars.value = { ...failedAvatars.value, [key]: true }
}

async function toggleSiteInfo() {
  showSiteInfo.value = !showSiteInfo.value
  if (!showSiteInfo.value) return
  // 等弹窗按新高度居中后，仅在矮屏上滚动被裁掉的资料，避免展开后看不到最后几项。
  await nextTick()
  siteInfo.value?.scrollIntoView({ block: 'nearest' })
}

// 重新打开时先显示加群方式，避免沿用上次展开资料后的滚动位置和复制提示。
function resetExchange() {
  showSiteInfo.value = false
  copiedKey.value = null
  clearTimeout(copyTimer)
  groupDialog.value?.scrollTo(0, 0)
}

async function copyText(key: string, text: string) {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  }
  catch {
    // 静默忽略非安全上下文剪贴板权限拒绝
  }
}

async function copySelfJson() {
  // 逐项复制与整份 JSON 共用同一组值，键名不随页面语言改变。
  const payload = Object.fromEntries(selfFields.value.map(field => [field.key, field.value]))
  await copyText('self-json', JSON.stringify(payload, null, 2))
}

// Nuxt 缓存页面时不会立即卸载，返回友链页时应保持弹窗关闭。
onDeactivated(() => groupDialog.value?.close())
onBeforeUnmount(() => clearTimeout(copyTimer))
</script>

<style>
/* 友链页专属样式：固定边距无 max-w + 居中对称分组线 + 虚线双环头像卡片 + 本站友链一键复制名片 */

/* 分组区块 */

.friends-group-head::before,
  .friends-group-head::after {
  content: "";
  height: 1px;
  flex: 1;
}

.friends-group-head::before {
  background: linear-gradient(to left, var(--ui-border) 0%, transparent 100%);
}

.friends-group-head::after {
  background: linear-gradient(to right, var(--ui-border) 0%, transparent 100%);
}

.friends-group-pill {
  background-color: var(--ui-bar-bg);
}

.friends-group-pill {
  max-width: 100%;
  overflow-wrap: anywhere;
}

/* 自适应多列网格：固定边距无 max-w，宽屏自动增列、窄屏回落 */

.friends-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 285px), 1fr));
}

/* 友链卡片：柔和双层外框 + 左侧虚线圆形头像环 + 右侧名称/标签/简介 */

.friend-card {
  border-color: var(--ui-border);
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill), 0 0 0 5px var(--ui-hover-ring-edge);
}

.friend-card:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 32%, var(--ui-border-strong));
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill-strong), 0 0 0 5px var(--ui-hover-ring-edge-strong);
}

/* 左侧虚线双环圆形头像 */

.friend-avatar-ring {
  border-color: color-mix(in oklab, var(--ui-border-strong) 80%, transparent);
  background-color: var(--ui-canvas);
}

.friend-card:hover .friend-avatar-ring {
  border-color: color-mix(in srgb, var(--ui-accent) 62%, transparent);
}

.friend-avatar-inner {
  background-color: var(--ui-bar-bg);
}

/* 右侧信息 */

.friend-name {
  color: var(--ui-ink);
}

.friend-card:hover .friend-name {
  color: var(--ui-accent-ink);
}

.friend-tag {
  color: var(--ui-ink-muted);
  background-color: var(--ui-bar-bg);
}

.friend-card:hover .friend-tag {
  background-color: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

.friend-dialog {
  box-shadow: 0 12px 44px rgb(21 14 40 / 12%), var(--ui-shadow-float);
}

.friend-dialog::backdrop {
  background: rgb(24 18 42 / 24%);
  backdrop-filter: blur(3px);
}

.friend-invitation {
  background: color-mix(in srgb, var(--ui-accent) 5%, var(--ui-canvas));
}

/* 和「关于」页共用人物插画，只露出上半身，窄屏给邀请语留出换行空间。 */
.friend-invitation-copy {
  padding-right: clamp(5rem, 29vw, 7rem);
}

.friend-mascot {
  right: 2.375rem;
  width: min(23vw, 6rem);
  aspect-ratio: 1 / 1.04;
  transform: scaleX(-1);
}

/* 矮屏展开资料时优先压缩留白和二维码，给标题、群号及四行资料预留空间。 */
@media (height < 40rem) {
  .friend-contact-compact {
    padding-block: 0.5rem;
    gap: 0.25rem;
  }

  .friend-contact-compact .friend-qr-frame {
    width: clamp(8rem, 100dvh - 27rem, 11.5rem);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .friend-dialog[open] {
    animation: friend-dialog-in 200ms cubic-bezier(.2, .8, .2, 1);
  }

  .friend-dialog[open]::backdrop {
    animation: friend-backdrop-in 160ms ease-out;
  }
}

@keyframes friend-dialog-in {
  from { opacity: 0; transform: translateY(6px) scale(.98); }
}

@keyframes friend-backdrop-in {
  from { opacity: 0; }
}

/* 只裁这张 1156 × 2055 的 QQ 群卡，取以 (578, 1071) 为中心的 850 像素方形。
   更换为普通二维码时，其他文件仍按原比例完整显示。 */
.friend-group-qr[src$="/qq-group-1078754877.jpg"] {
  object-fit: cover;
  object-position: 50% 54.8%;
  scale: 1.36;
}
</style>
