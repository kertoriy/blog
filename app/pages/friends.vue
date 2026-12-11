<template>
  <div class="friends-page flex w-full flex-col gap-7 pt-1 pb-4">
    <!-- 友链分组卡片网格 -->
    <div class="friends-groups flex flex-col gap-6">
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
            class="friend-card relative flex items-center gap-3.5 px-4 py-3.5 no-underline rounded-card border transition-[border-color,box-shadow,transform] duration-200 ease-out bg-canvas"
          >
            <!-- 左侧虚线双环圆形头像 -->
            <span class="friend-avatar-ring inline-grid size-13 shrink-0 place-items-center p-0.75 rounded-full border border-dashed transition-[border-color,transform] duration-300 ease-out" aria-hidden="true">
              <span class="friend-avatar-inner inline-grid size-full place-items-center overflow-hidden rounded-full">
                <img
                  v-if="friend.avatar && !failedAvatars[friend.name]"
                  :src="resolveAvatar(friend.avatar)"
                  :alt="friend.name"
                  loading="lazy"
                  class="friend-avatar-img size-full object-cover"
                  @error="handleAvatarError(friend.name)"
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

    <!-- 底部独立区块一：友链申请（居中极简：头像 → 站点名 → 申请/复制 JSON → 4 字段卡片） -->
    <section class="friends-group friend-apply-section flex flex-col gap-4" aria-label="友链申请">
      <div class="friends-group-head flex items-center justify-center gap-4">
        <h2 class="friends-group-pill m-0 inline-flex shrink-0 items-center gap-2 px-3.5 py-1 text-[12.5px] font-semibold text-ink-secondary rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          友链申请
        </h2>
      </div>

      <div class="friend-apply-body flex flex-col gap-5 pt-2">
        <div class="friend-apply-center flex flex-col items-center gap-3 text-center">
          <span class="friend-avatar-ring friend-self-avatar inline-grid size-15 shrink-0 place-items-center p-0.75 rounded-full border border-dashed transition-[border-color,transform] duration-300 ease-out" aria-hidden="true">
            <span class="friend-avatar-inner inline-grid size-full place-items-center overflow-hidden rounded-full">
              <img :src="selfAvatarSrc" :alt="siteConfig.brand" class="friend-avatar-img size-full object-cover" loading="lazy">
            </span>
          </span>

          <h3 class="friend-self-name m-0 text-[17px] font-semibold leading-tight tracking-[-0.015em] text-ink">{{ siteConfig.brand }}</h3>

          <div class="friend-apply-actions flex shrink-0 flex-wrap items-center justify-center gap-2.5 pt-0.5 @max-[520px]/blog-content:w-full">
            <button
              type="button"
              class="friend-action-btn-primary @max-[520px]/blog-content:flex-1 inline-flex h-8.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-transparent bg-accent px-4.5 text-[12.5px] font-semibold text-white transition-[opacity,transform] duration-150 hover:opacity-92"
              @click="openApplyModal"
            >
              <Plus :size="14" :stroke-width="2.2" aria-hidden="true" />
              <span>申请友链</span>
            </button>
            <button
              type="button"
              class="friend-action-btn-secondary @max-[520px]/blog-content:flex-1 inline-flex h-8.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-4.5 text-[12.5px] rounded-full border font-medium transition-[border-color,background-color,color,transform] duration-150"
              :class="{ 'is-copied': copiedKey === 'self-json' }"
              @click="copySelfJson"
            >
              <Check v-if="copiedKey === 'self-json'" :size="13" aria-hidden="true" />
              <Copy v-else :size="13" aria-hidden="true" />
              <span>{{ copiedKey === 'self-json' ? '已复制 JSON' : '一键复制 JSON' }}</span>
            </button>
          </div>
        </div>

        <!-- 4 列自适应点击复制卡片 -->
        <div class="friend-meta-grid grid grid-cols-4 gap-2.5 @max-[880px]/blog-content:grid-cols-2 @max-[520px]/blog-content:grid-cols-1">
          <button
            v-for="field in selfFields"
            :key="field.key"
            type="button"
            class="friend-meta-item flex min-w-0 cursor-pointer flex-col justify-between gap-1 px-3.5 py-2.5 text-left rounded-xl border transition-[border-color,background-color] duration-150"
            :class="{ 'is-copied': copiedKey === field.key }"
            :title="`点击复制${field.label}`"
            @click="copyText(field.key, field.value)"
          >
            <span class="friend-meta-top flex items-center justify-between gap-2 text-[11px] font-medium text-ink-muted">
              <span>{{ field.label }}</span>
              <span class="friend-meta-state inline-flex items-center gap-1 text-[10.5px] transition-colors duration-150">
                <Check v-if="copiedKey === field.key" :size="11.5" aria-hidden="true" />
                <Copy v-else :size="11.5" aria-hidden="true" />
                <span>{{ copiedKey === field.key ? '已复制' : '复制' }}</span>
              </span>
            </span>
            <span class="friend-meta-val truncate font-mono text-[11.5px] text-ink">{{ field.value }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 底部独立区块二：研发空间交流群（仅展示居中二维码，零冗余描述） -->
    <section class="friends-group friend-community-section flex flex-col gap-4" aria-label="研发空间交流群">
      <div class="friends-group-head flex items-center justify-center gap-4">
        <h2 class="friends-group-pill m-0 inline-flex shrink-0 items-center gap-2 px-3.5 py-1 text-[12.5px] font-semibold text-ink-secondary rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          研发空间交流群
        </h2>
      </div>

      <div class="friend-community-qr-only flex items-center justify-center py-2">
        <div class="friend-qr-frame inline-grid size-34 shrink-0 place-items-center rounded-2xl p-2 transition-transform duration-200">
          <img
            :src="fanGroupQrSrc"
            alt="研发空间交流群二维码"
            loading="lazy"
            class="friend-qr-img size-full rounded-[10px] bg-white object-contain p-1"
          >
        </div>
      </div>
    </section>

    <!-- 申请友链弹窗（两步式：第一步填表，下一步查看卡片预览并复制 JSON） -->
    <Teleport to="body">
      <Transition name="friend-modal-fade">
        <div
          v-if="applyOpen"
          class="friend-modal-backdrop fixed inset-0 z-50 grid place-items-center bg-black/35 p-4 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="friend-apply-title"
          @click.self="closeApplyModal"
        >
          <div class="friend-modal relative flex max-h-[calc(100dvh-2rem)] w-full max-w-135 flex-col gap-4 overflow-y-auto rounded-[20px] border border-border bg-canvas p-5 shadow-2xl">
            <div class="friend-modal-head flex items-start justify-between gap-3">
              <div>
                <h3 id="friend-apply-title" class="friend-modal-title m-0 text-[16px] font-semibold text-ink">
                  {{ applyStep === 'form' ? '申请交换友链' : '预览友链效果' }}
                </h3>
                <p class="friend-modal-sub m-0 mt-1 text-xs leading-relaxed text-ink-muted">
                  {{ applyStep === 'form' ? '填写你的站点信息，点击下一步即可预览卡片效果并生成 JSON 配置。' : '确认展示效果无误后，将下方 JSON 发到研发空间交流群即可。' }}
                </p>
              </div>
              <button
                type="button"
                class="friend-modal-close inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-transparent text-ink-muted transition-[background-color,color] duration-150 hover:text-ink"
                aria-label="关闭申请弹窗"
                @click="closeApplyModal"
              >
                <X :size="15" aria-hidden="true" />
              </button>
            </div>

            <!-- 第一步：纯表单填写（不展示预览） -->
            <form v-if="applyStep === 'form'" class="friend-modal-form grid gap-3" @submit.prevent="goToPreviewStep">
              <div class="friend-form-row grid grid-cols-2 gap-3 @max-[520px]/blog-content:grid-cols-1">
                <label class="friend-field flex flex-col gap-1.5">
                  <span class="friend-field-label text-xs font-medium text-ink-secondary">站点名称<span class="friend-field-req ml-0.5 text-accent">*</span></span>
                  <input
                    v-model="applyForm.name"
                    type="text"
                    class="friend-input h-9 w-full rounded-[10px] border border-border px-3 text-[13px] text-ink outline-none transition-[border-color,background-color] duration-150 placeholder:text-ink-muted/75 focus:border-accent/60 focus:bg-canvas"
                    placeholder="例如：风物笔记"
                    maxlength="28"
                  >
                </label>

                <label class="friend-field flex flex-col gap-1.5">
                  <span class="friend-field-label text-xs font-medium text-ink-secondary">站点地址<span class="friend-field-req ml-0.5 text-accent">*</span></span>
                  <input
                    v-model="applyForm.url"
                    type="url"
                    class="friend-input h-9 w-full rounded-[10px] border border-border px-3 text-[13px] text-ink outline-none transition-[border-color,background-color] duration-150 placeholder:text-ink-muted/75 focus:border-accent/60 focus:bg-canvas"
                    placeholder="https://example.com"
                  >
                </label>
              </div>

              <div class="friend-form-row grid grid-cols-2 gap-3 @max-[520px]/blog-content:grid-cols-1">
                <label class="friend-field flex flex-col gap-1.5">
                  <span class="friend-field-label text-xs font-medium text-ink-secondary">站点头像链接</span>
                  <input
                    v-model="applyForm.avatar"
                    type="url"
                    class="friend-input h-9 w-full rounded-[10px] border border-border px-3 text-[13px] text-ink outline-none transition-[border-color,background-color] duration-150 placeholder:text-ink-muted/75 focus:border-accent/60 focus:bg-canvas"
                    placeholder="https://example.com/avatar.png"
                  >
                </label>

                <label class="friend-field flex flex-col gap-1.5">
                  <span class="friend-field-label text-xs font-medium text-ink-secondary">定位标签</span>
                  <input
                    v-model="applyForm.tag"
                    type="text"
                    class="friend-input h-9 w-full rounded-[10px] border border-border px-3 text-[13px] text-ink outline-none transition-[border-color,background-color] duration-150 placeholder:text-ink-muted/75 focus:border-accent/60 focus:bg-canvas"
                    placeholder="例如：前端工程 / 生活志"
                    maxlength="12"
                  >
                </label>
              </div>

              <label class="friend-field flex flex-col gap-1.5">
                <span class="friend-field-label text-xs font-medium text-ink-secondary">站点简介<span class="friend-field-req ml-0.5 text-accent">*</span></span>
                <textarea
                  v-model="applyForm.desc"
                  class="friend-textarea min-h-18 w-full resize-none rounded-[10px] border border-border px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition-[border-color,background-color] duration-150 placeholder:text-ink-muted/75 focus:border-accent/60 focus:bg-canvas"
                  placeholder="简单介绍一下你的博客内容方向（建议 35 字以内）"
                  maxlength="80"
                />
              </label>

              <p v-if="applyError" class="friend-form-error m-0 text-xs text-red-500">{{ applyError }}</p>

              <div class="friend-modal-actions flex items-center justify-end gap-2 pt-1">
                <button type="button" class="friend-modal-cancel inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border px-4 text-xs font-medium text-ink-secondary transition-[border-color,color] duration-150 hover:border-border-strong hover:text-ink" @click="closeApplyModal">
                  取消
                </button>
                <button type="submit" class="friend-modal-submit inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-transparent bg-accent px-4.5 text-xs font-semibold text-white transition-[opacity,transform] duration-150 hover:opacity-92">
                  <span>下一步：预览效果</span>
                  <ArrowRight :size="13.5" aria-hidden="true" />
                </button>
              </div>
            </form>

            <!-- 第二步：点击下一步后的卡片效果预览 + JSON 配置 -->
            <div v-else class="friend-result-box flex flex-col gap-3 rounded-[14px] border border-border p-4">
              <div class="friend-modal-preview rounded-[14px] border border-dashed border-border-strong/75 p-3">
                <span class="friend-modal-preview-label mb-2 block text-[11px] font-medium text-ink-muted">友链卡片效果预览</span>
                <div class="friend-card relative flex items-center gap-3.5 px-4 py-3.5 no-underline rounded-card border transition-[border-color,box-shadow,transform] duration-200 ease-out bg-canvas">
                  <span class="friend-avatar-ring inline-grid size-13 shrink-0 place-items-center p-0.75 rounded-full border border-dashed transition-[border-color,transform] duration-300 ease-out" aria-hidden="true">
                    <span class="friend-avatar-inner inline-grid size-full place-items-center overflow-hidden rounded-full">
                      <img
                        v-if="applyForm.avatar.trim() && !previewAvatarBroken"
                        :src="applyForm.avatar.trim()"
                        :alt="applyForm.name || '预览头像'"
                        class="friend-avatar-img size-full object-cover"
                        @error="previewAvatarBroken = true"
                      >
                      <span v-else class="friend-avatar-fallback text-sm font-semibold text-accent-ink">
                        {{ (applyForm.name.trim() || '友').slice(0, 1) }}
                      </span>
                    </span>
                  </span>
                  <div class="friend-info flex min-w-0 flex-1 flex-col gap-1">
                    <div class="friend-head-row flex items-center justify-between gap-2">
                      <span class="friend-name m-0 min-w-0 truncate text-[14.5px] font-semibold leading-[1.3] tracking-[-0.01em] transition-colors duration-150">{{ applyForm.name.trim() || '你的站点名称' }}</span>
                      <span class="friend-tag shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-[background-color,color] duration-150">{{ applyForm.tag.trim() || '个人博客' }}</span>
                    </div>
                    <p class="friend-desc m-0 line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.58] text-ink-secondary">
                      {{ applyForm.desc.trim() || '一句话介绍你的博客、记录主题或数字花园风格。' }}
                    </p>
                  </div>
                </div>
              </div>

              <div class="friend-result-head flex items-center gap-2 text-sm font-semibold text-ink">
                <Check :size="15" aria-hidden="true" />
                <span>JSON 配置已生成{{ copiedKey === 'apply-payload' ? '并复制到剪贴板' : '' }}</span>
              </div>
              <pre class="friend-result-pre m-0 overflow-x-auto rounded-[10px] border border-border bg-canvas p-3 font-mono text-[11.5px] leading-[1.6] text-ink-secondary">{{ formattedApplication }}</pre>

              <div class="friend-modal-actions flex items-center justify-end gap-2 pt-1">
                <button type="button" class="friend-modal-cancel inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border px-4 text-xs font-medium text-ink-secondary transition-[border-color,color] duration-150 hover:border-border-strong hover:text-ink" @click="backToFormStep">
                  <ArrowLeft :size="13" aria-hidden="true" />
                  <span>返回修改</span>
                </button>
                <button
                  type="button"
                  class="friend-modal-cancel inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border px-4 text-xs font-medium text-ink-secondary transition-[border-color,color] duration-150 hover:border-border-strong hover:text-ink"
                  @click="copyText('apply-payload', formattedApplication)"
                >
                  <Check v-if="copiedKey === 'apply-payload'" :size="13" aria-hidden="true" />
                  <Copy v-else :size="13" aria-hidden="true" />
                  <span>{{ copiedKey === 'apply-payload' ? '已复制 JSON' : '复制 JSON' }}</span>
                </button>
                <button type="button" class="friend-modal-submit inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-transparent bg-accent px-4.5 text-xs font-semibold text-white transition-[opacity,transform] duration-150 hover:opacity-92" @click="closeApplyModal">
                  完成
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, ArrowRight, Check, Copy, Plus, X } from 'lucide-vue-next'
import { friends, siteConfig, type FriendItem } from '~/utils/content'

useSeoMeta({
  title: `友链 · ${siteConfig.name}`,
  description: siteConfig.pageSeoDescriptions?.friends ?? '朋友、独立开发者与长期维护的个人博客站点。'
})

const baseURL = useRuntimeConfig().app.baseURL
const failedAvatars = ref<Record<string, boolean>>({})
const copiedKey = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined

// 申请友链两步式弹窗状态：form -> preview
const applyOpen = ref(false)
const applyStep = ref<'form' | 'preview'>('form')
const applyError = ref('')
const previewAvatarBroken = ref(false)

const applyForm = reactive({
  name: '',
  url: '',
  avatar: '',
  tag: '个人博客',
  group: '技术与折腾',
  desc: ''
})

const groupOptions = computed(() => Array.from(new Set(friends.map(item => item.group))))

const groupedFriends = computed(() => {
  const map = new Map<string, FriendItem[]>()
  for (const item of friends) {
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

const selfAvatarSrc = computed(() => `${baseURL}${siteConfig.avatar.replace(/^\//, '')}`)
const fanGroupQrSrc = computed(() =>
  /^https?:\/\//.test(siteConfig.fanGroupQr)
    ? siteConfig.fanGroupQr
    : `${baseURL}${siteConfig.fanGroupQr.replace(/^\//, '')}`
)

const selfFields = computed(() => [
  { key: 'name', label: '站点名称', value: siteConfig.brand },
  { key: 'desc', label: '站点简介', value: siteConfig.subtitle },
  { key: 'url', label: '站点地址', value: siteConfig.siteUrl },
  { key: 'avatar', label: '站点头像', value: `${siteConfig.siteUrl}/${siteConfig.avatar}` }
])

const selfJsonPayload = computed(() => {
  return JSON.stringify(
    {
      name: siteConfig.brand,
      desc: siteConfig.subtitle,
      url: siteConfig.siteUrl,
      avatar: `${siteConfig.siteUrl}/${siteConfig.avatar}`
    },
    null,
    2
  )
})

const formattedApplication = computed(() => {
  return JSON.stringify(
    {
      name: applyForm.name.trim(),
      url: applyForm.url.trim(),
      avatar: applyForm.avatar.trim() || '(待补充)',
      group: applyForm.group,
      tag: applyForm.tag.trim() || '个人博客',
      desc: applyForm.desc.trim()
    },
    null,
    2
  )
})

watch(() => applyForm.avatar, () => {
  previewAvatarBroken.value = false
})

function resolveAvatar(avatar: string) {
  if (!avatar) return ''
  return /^https?:\/\//.test(avatar) ? avatar : `${baseURL}${avatar.replace(/^\//, '')}`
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
  await copyText('self-json', selfJsonPayload.value)
}

function openApplyModal() {
  applyError.value = ''
  applyStep.value = 'form'
  applyOpen.value = true
}

function closeApplyModal() {
  applyOpen.value = false
}

function backToFormStep() {
  applyError.value = ''
  applyStep.value = 'form'
}

async function goToPreviewStep() {
  const name = applyForm.name.trim()
  const url = applyForm.url.trim()
  const desc = applyForm.desc.trim()

  if (!name || !url || !desc) {
    applyError.value = '请完整填写站点名称、站点地址与站点简介。'
    return
  }

  if (!/^https?:\/\/.+/.test(url)) {
    applyError.value = '站点地址请以 http:// 或 https:// 开头。'
    return
  }

  applyError.value = ''
  applyStep.value = 'preview'
  await copyText('apply-payload', formattedApplication.value)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && applyOpen.value) {
    closeApplyModal()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  window.removeEventListener('keydown', onKeydown)
})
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
  transform: translateY(-2px);
}

/* 左侧虚线双环圆形头像 */

.friend-avatar-ring {
  border-color: color-mix(in oklab, var(--ui-border-strong) 80%, transparent);
  background-color: var(--ui-canvas);
}

.friend-card:hover .friend-avatar-ring {
  border-color: color-mix(in srgb, var(--ui-accent) 62%, transparent);
  transform: scale(1.04);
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

/* 底部独立区块：友链申请（居中极简）与研发空间交流群（纯二维码） */

/* 4 列自适应点击即复制字段卡片 */

.friend-meta-item {
  border-color: transparent;
  background-color: var(--ui-bar-bg);
}

.friend-meta-item:hover,
  .friend-meta-item.is-copied {
  border-color: color-mix(in srgb, var(--ui-accent) 34%, var(--ui-border-strong));
  background-color: var(--ui-canvas);
}

.friend-meta-state {
  color: color-mix(in oklab, var(--ui-ink-muted) 75%, transparent);
}

.friend-meta-item:hover .friend-meta-state,
  .friend-meta-item.is-copied .friend-meta-state {
  color: var(--ui-accent-ink);
}

/* 申请友链与一键复制 JSON 操作按钮 */

.friend-action-btn-primary:hover {
  transform: translateY(-1px);
}

.friend-action-btn-secondary {
  border-color: var(--ui-border);
  color: var(--ui-ink-secondary);
  background-color: var(--ui-bar-bg);
}

@media (hover: hover) {
  .friend-action-btn-secondary:hover {
    border-color: var(--ui-border-strong);
  }
}

@media (hover: hover) {
  .friend-action-btn-secondary:hover {
    color: var(--ui-ink);
  }
}

.friend-action-btn-secondary:hover {
  transform: translateY(-1px);
}

.friend-action-btn-secondary.is-copied {
  border-color: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-border));
  background-color: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

/* 研发空间交流群：居中纯二维码 */

.friend-qr-frame {
  background-color: var(--ui-bar-bg);
}

.friend-qr-frame:hover {
  transform: scale(1.02);
}

.friend-qr-img {
  box-shadow: var(--ui-shadow-control);
}

/* 申请友链弹窗 */

.friend-modal-close {
  background-color: var(--ui-bar-bg);
}

.friend-modal-preview {
  background-color: var(--ui-bar-bg);
}

.friend-input {
  background-color: var(--ui-bar-bg);
}

.friend-textarea {
  background-color: var(--ui-bar-bg);
}

.friend-modal-cancel {
  background-color: var(--ui-bar-bg);
}

.friend-result-box {
  background-color: var(--ui-bar-bg);
}

.friend-result-head svg {
  color: var(--ui-accent);
}

.friend-modal-fade-enter-active,
  .friend-modal-fade-leave-active {
  transition: opacity 180ms ease;
}

.friend-modal-fade-enter-from,
  .friend-modal-fade-leave-to {
  opacity: 0;
}
</style>
