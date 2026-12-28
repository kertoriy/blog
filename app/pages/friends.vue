<template>
  <div class="friends-page flex w-full flex-col pt-1 pb-4">
    <h1 class="sr-only">{{ t('nav.friends') }}</h1>
    <ReadingRail :label="t('nav.friends')">
      <!-- 发布后没有编辑操作，连同工具栏一起省略，不占据统计区上方的空间。 -->
      <template v-if="canEditSource" #actions="{ wide }">
        <PageToolbar source-page="friends" :wide="wide" />
      </template>
      <!-- 空列表也显示收录数量，分组和占比由统计组件在有数据时展示。 -->
      <ReadingStats
        class="friend-stats shrink-0"
        :title="t('readingStats.friends')" :label="t('readingStats.blogs')" :summary="t('count.friends', friends.length)"
        :distribution="t('readingStats.byGroup')" :groups="groupCounts"
      />

      <!-- 标题独立于内容框，标题与内容之间沿用文章字段的间距。 -->
      <section id="friend-exchange" aria-labelledby="friend-group-title"
        class="@container/exchange mt-3.5 flex shrink-0 flex-col gap-1.5 text-ink">
        <h2 id="friend-group-title" class="ui-tag">
          <Link2 :size="15" aria-hidden="true" />{{ t('friends.apply') }}
        </h2>
        <div
          class="friend-contact relative flex items-center gap-3.5 rounded-card border border-border bg-surface p-2.5"
          :class="groupQrSrc ? 'has-qr' : 'flex-col text-center'"
        >
          <div v-if="groupQrSrc" class="friend-qr-frame aspect-square shrink-0 overflow-hidden rounded-2xl border border-border bg-white">
            <img ref="groupQrImage" :src="groupQrSrc" :alt="t('friends.qr')" class="friend-group-qr block size-full object-contain"
              @error="failedGroupQr = groupQrSrc">
          </div>

          <div class="friend-group-meta flex min-w-0 flex-1 flex-col gap-2" :class="{ 'items-center': !groupQrSrc }">
            <!-- 区域 1：群号（点击一键复制） -->
            <button
              type="button"
              class="friend-group-copy inline-flex min-h-8 w-fit max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-border bg-canvas px-2.5 text-[12.5px] transition-colors hover:border-accent/40 hover:text-accent-ink focus-visible:outline-accent"
              :aria-label="`${groupCopyLabel} ${groupContact}`" :title="groupCopyLabel"
              @click="copyText('group', groupContact)"
            >
              <span class="shrink-0 text-[11.5px] font-medium text-ink-muted">{{ groupFieldLabel }}</span>
              <span class="h-3 w-px shrink-0 bg-border-strong/75" aria-hidden="true" />
              <span class="min-w-0 font-mono font-medium tracking-wide tabular-nums wrap-anywhere select-all">{{ groupContact }}</span>
              <component :is="copiedKey === 'group' ? Check : Copy" :size="13.5" class="shrink-0 text-accent-ink" aria-hidden="true" />
            </button>

            <!-- 区域 2：交流群描述（单段卡片容器） -->
            <div class="friend-group-desc w-full rounded-2xl border border-border bg-canvas px-3 py-2">
              <p class="m-0 text-[12.5px] leading-[1.6] text-ink-secondary">
                {{ groupDescription }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 本站资料独立展示，窄屏布局按资料卡自身的宽度调整。 -->
      <section id="friend-site-info" aria-labelledby="friend-site-title"
        class="@container/site-info mt-3.5 flex shrink-0 flex-col gap-1.5 text-ink">
        <header class="flex items-center justify-between gap-2">
          <h2 id="friend-site-title" class="ui-tag">
            <IdCard :size="15" aria-hidden="true" />{{ t('friends.siteInfo') }}
          </h2>
          <button
            type="button"
            class="inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-surface px-2.5 text-xs text-ink-secondary transition-colors hover:border-accent/40 hover:text-accent-ink focus-visible:outline-accent"
            @click="copySelfJson"
          >
            <Check v-if="copiedKey === 'self-json'" :size="14" class="text-accent-ink" aria-hidden="true" />
            <Copy v-else :size="14" aria-hidden="true" />
            {{ copiedKey === 'self-json' ? t('friends.copiedJson') : t('friends.quickCopy') }}
          </button>
        </header>
        <div class="flex flex-col rounded-card border border-border bg-surface p-2">
          <button
            v-for="field in selfFields"
            :key="field.key"
            type="button"
            class="group flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:text-accent-ink focus-visible:text-accent-ink focus-visible:outline-accent"
            :class="{ 'text-accent-ink': copiedKey === field.key }"
            :title="t('friends.copyField', { field: field.label })"
            @click="copyText(field.key, field.value)"
          >
            <span class="w-12 shrink-0 text-xs text-ink-muted @max-xs/site-info:w-10">{{ field.label }}</span>
            <span class="min-w-0 flex-1 text-[13px] leading-relaxed wrap-anywhere @max-xs/site-info:text-xs">{{ field.value }}</span>
            <Check v-if="copiedKey === field.key" :size="14" class="shrink-0 text-accent-ink" aria-hidden="true" />
            <Copy v-else :size="14" class="shrink-0 text-ink-muted transition-opacity group-hover:text-accent-ink group-focus-visible:text-accent-ink pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-visible:opacity-100" aria-hidden="true" />
          </button>
        </div>
      </section>
      <span role="status" class="sr-only">{{ copiedKey ? t('common.copied') : '' }}</span>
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
            <div class="friend-info flex min-w-0 flex-1 flex-col justify-center gap-1">
              <div class="friend-head-row flex items-center justify-between gap-2">
                <h3 class="friend-name m-0 min-w-0 truncate text-[14.5px] font-semibold leading-[1.3] tracking-[-0.01em] transition-colors duration-150">{{ friend.name }}</h3>
                <div v-if="friend.tags.length" class="friend-tags flex max-w-[55%] shrink-0 flex-wrap items-center justify-end gap-1">
                  <span
                    v-for="tag in friend.tags"
                    :key="tag"
                    class="friend-tag max-w-full truncate rounded-full px-2 py-0.5 text-[10.5px] leading-[1.35] font-medium transition-[background-color,color] duration-150"
                  >{{ tag }}</span>
                </div>
              </div>
              <p v-if="friend.desc" class="friend-desc m-0 line-clamp-2 text-[12.5px] leading-[1.58] text-ink-secondary">{{ friend.desc }}</p>
            </div>
          </a>
        </div>
      </section>
    </div>
    <p v-else class="m-0 rounded-card border border-dashed border-border py-14 text-center text-sm text-ink-muted">
      {{ t('friends.empty') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { Check, Copy, IdCard, Link2 } from 'lucide-vue-next'
import type { FriendItem } from '~/utils/content'

const { t } = useI18n()
const canEditSource = useLocalArticleAccess()
// 友链分组、统计和申请说明使用当前阅读语言的已保存内容，编辑草稿不影响展示。
const { siteConfig, friends } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL
const failedAvatars = ref<Record<string, boolean>>({})
const copiedKey = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const groupQrImage = useTemplateRef<HTMLImageElement>('groupQrImage')
const failedGroupQr = ref('')

const groupedFriends = computed(() => {
  const map = new Map<string, FriendItem[]>()
  for (const item of friends.value) {
    const group = item.group || t('friends.ungrouped')
    const list = map.get(group) ?? []
    list.push(item)
    map.set(group, list)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

const groupCounts = computed(() => groupedFriends.value.map(({ group, items }) => ({
  name: group, count: items.length
})))

// YAML 中未加引号的群号会被解析成数字，展示和复制统一使用同一份文本。
const groupNumber = computed(() => String(siteConfig.value.fanGroupNumber ?? '').trim())
const groupContact = computed(() => groupNumber.value || siteConfig.value.fanGroupName)
const groupFieldLabel = computed(() => groupNumber.value ? t('friends.groupNumber') : t('friends.groupName'))
const groupCopyLabel = computed(() => groupNumber.value ? t('friends.copyGroupNumber') : t('friends.copyGroupName'))
const groupDescription = computed(() => siteConfig.value.fanGroupDesc?.trim() || t('friends.searchGroup'))

// 二维码是可选入口，加载失败只隐藏图片，不影响按群号加群。
const groupQrSrc = computed(() => {
  const src = resolveImage(siteConfig.value.fanGroupQr?.trim())
  return src === failedGroupQr.value ? '' : src
})

// 静态首屏可能在 Vue 接管前就已加载失败，此时不会再收到图片的 error 事件。
onMounted(() => {
  const image = groupQrImage.value
  if (image?.complete && !image.naturalWidth) failedGroupQr.value = groupQrSrc.value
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

// 离开缓存页时清除复制提示，避免返回时仍显示上次的成功状态。
onDeactivated(() => {
  clearTimeout(copyTimer)
  copiedKey.value = null
})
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

/* 左侧固定紧凑方形二维码，右侧纵向展示群号与群描述，虚线自然隔开两栏。 */
.friend-contact.has-qr .friend-qr-frame {
  width: clamp(6.75rem, 30cqi, 8rem);
}

.friend-contact.has-qr .friend-group-meta {
  border-left: 1px dashed var(--ui-border-strong);
  padding-left: 0.875rem;
}

/* 侧栏被拖得很窄时改为上下堆叠，保持二维码居中、群号与说明完整可读。 */
@container exchange (width < 17.5rem) {
  .friend-contact.has-qr {
    flex-direction: column;
    text-align: center;
  }

  .friend-contact.has-qr .friend-group-meta {
    width: 100%;
    align-items: center;
    border-left: 0;
    border-top: 1px dashed var(--ui-border-strong);
    padding-left: 0;
    padding-top: 0.75rem;
  }
}

/* 只裁这张 1156 × 2055 的 QQ 群卡，取以 (578, 1071) 为中心的 850 像素方形。
   更换为普通二维码时，其他文件仍按原比例完整显示。 */
.friend-group-qr[src$="/qq-group-1078754877.jpg"] {
  object-fit: cover;
  object-position: 50% 54.8%;
  scale: 1.36;
}
</style>
