<template>
  <button type="button" :popovertarget="modeId" aria-haspopup="dialog" :disabled="disabled"
    :aria-label="t('assistant.mode') + ' · ' + t('assistant.' + mode)"
    class="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-accent-ink hover:bg-accent/15 disabled:cursor-default disabled:opacity-60 @max-3xs/controls:gap-1 @max-3xs/controls:px-2">
    <component :is="modes[mode]" :size="15" aria-hidden="true" />
    {{ t('assistant.' + mode) }}
    <ChevronDown :size="13" aria-hidden="true" />
  </button>
  <div :id="modeId" ref="modeMenu" popover="auto" role="dialog" :aria-label="t('assistant.mode')"
    class="assistant-menu m-auto w-40 rounded-card border border-border bg-canvas p-1.5 text-ink">
    <button v-for="(icon, key) in modes" :key="key" type="button" class="assistant-option"
      :aria-pressed="mode === key" :disabled="disabled" @click="mode = key; modeMenu?.hidePopover()">
      <component :is="icon" :size="16" aria-hidden="true" />{{ t('assistant.' + key) }}
      <Check v-if="mode === key" :size="15" class="ml-auto" aria-hidden="true" />
    </button>
  </div>
  <button type="button" :popovertarget="modelId" aria-haspopup="dialog" :disabled="disabled"
    :aria-label="modelName ? t('assistant.model') + ' · ' + modelName : t('assistant.model')" :title="modelName || t('assistant.model')"
    class="flex h-8 min-w-0 cursor-pointer items-center gap-1 rounded-full px-2 text-xs font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink disabled:cursor-default disabled:opacity-60 @max-3xs/controls:px-1">
    <span class="truncate">{{ modelName || t('assistant.model') }}</span><ChevronDown :size="13" class="shrink-0" aria-hidden="true" />
  </button>
  <div :id="modelId" ref="modelMenu" popover="auto" role="dialog" :aria-label="t('assistant.model')"
    class="assistant-menu model-menu m-auto w-68 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-canvas p-1.5 text-ink"
    @beforetoggle="openModels">
    <div class="m-1 flex items-center gap-2 rounded-xl bg-surface px-2.5 text-ink-muted focus-within:ring-2 focus-within:ring-accent/40">
      <LoaderCircle v-if="catalog.loading" :size="15" class="shrink-0 motion-safe:animate-spin" aria-hidden="true" />
      <Search v-else :size="15" class="shrink-0" aria-hidden="true" />
      <input v-model.trim="query" type="text" maxlength="128" :aria-label="t('assistant.findModel')" :placeholder="t('assistant.findModel')"
        spellcheck="false" autocomplete="off" class="h-9 min-w-0 flex-1 rounded-lg bg-transparent text-sm text-ink placeholder:text-ink-muted"
        @keydown.enter.prevent="!$event.isComposing && chooseModel(query)">
      <button v-if="query" type="button" class="cursor-pointer rounded-full p-1 text-accent-ink" :disabled="!validQuery || disabled"
        :aria-label="t('common.confirm')" @click="chooseModel(query)"><CornerDownLeft :size="15" /></button>
    </div>
    <p v-if="query && !validQuery" role="alert" class="m-2 text-xs text-ink-secondary">{{ t('cover.modelError') }}</p>
    <div class="max-h-52 overflow-y-auto overscroll-contain">
      <button v-for="name in options" :key="name" type="button" class="assistant-option" :title="name"
        :aria-pressed="name === modelName" :disabled="disabled" @click="chooseModel(name)">
        <span class="text-left wrap-anywhere">{{ name }}</span>
        <span v-if="name === catalog.default" class="shrink-0 text-xs text-ink-muted">{{ t('assistant.default') }}</span>
        <Check v-if="name === modelName" :size="15" class="ml-auto shrink-0" aria-hidden="true" />
      </button>
    </div>
    <p v-if="!catalog.loading && !options.length && !query" class="m-2 text-xs text-ink-secondary">{{ t('editor.noModel') }}</p>
  </div>
</template>

<script setup lang="ts">
import { Check, ChevronDown, CornerDownLeft, Feather, ImagePlus, LoaderCircle, MessageCircle, Search } from 'lucide-vue-next'
import { assistantService, modelIdPattern, type AssistantMode } from '#shared/articleAssistant'

const props = defineProps<{ disabled: boolean }>()
const modes = { chat: MessageCircle, rewrite: Feather, image: ImagePlus }
const mode = defineModel<AssistantMode>('mode', { required: true })
const model = defineModel<string>('model', { required: true })
const { t } = useI18n()
const modeId = useId()
const modelId = useId()
const modeMenu = useTemplateRef<HTMLElement>('modeMenu')
const modelMenu = useTemplateRef<HTMLElement>('modelMenu')
const api = useRuntimeConfig().app.baseURL + 'api/local/'
const service = computed(() => assistantService(mode.value))
const catalogs = reactive({
  writing: { default: '', loading: false, names: [] as string[], recent: [] as string[] },
  cover: { default: '', loading: false, names: [] as string[], recent: [] as string[] }
})
const catalog = computed(() => catalogs[service.value])
const modelName = computed(() => model.value || catalog.value.default)
const query = ref('')
const validQuery = computed(() => !!query.value && modelIdPattern.test(query.value))
const options = computed(() => {
  const { default: preset, names, recent } = catalog.value
  const search = query.value.toLowerCase()
  return [...new Set([preset, ...recent, ...names])].filter(name => name && name.toLowerCase().includes(search))
})

// 状态只读本地配置。服务端可用的模型列表等作者首次打开菜单再获取，不在编辑页加载时访问外部服务。
watch(service, async key => {
  const target = catalogs[key]
  if (target.default) return
  try {
    const status = await $fetch<{ model: string }>(api + key, { method: 'POST', body: { action: 'status' }, retry: 0 })
    target.default = status.model
  } catch { /* 状态不可用时仍可输入，提交时由相应服务报告配置错误。 */ }
}, { immediate: true })

async function openModels(event: ToggleEvent) {
  if (event.newState !== 'open') return
  query.value = ''
  // 锁定本次打开的服务。切到配图后，较晚返回的文字模型不能混进图片候选。
  const target = catalog.value
  if (target.loading || target.names.length) return
  target.loading = true
  try {
    const result = await $fetch<{ models: string[] }>(api + service.value, { method: 'POST', body: { action: 'models' }, retry: 0 })
    target.names = result.models
  } catch { /* 兼容未提供列表的服务，保留默认模型和手动输入。 */ }
  finally { target.loading = false }
}

function chooseModel(name: string) {
  if (props.disabled || !name) return
  const target = catalog.value
  if (name !== target.default && !modelIdPattern.test(name)) return
  model.value = name === target.default ? '' : name
  if (name !== target.default) target.recent = [name, ...target.recent.filter(item => item !== name)].slice(0, 5)
  modelMenu.value?.hidePopover()
}
</script>

<style scoped>
.assistant-menu {
  box-shadow: var(--ui-shadow-float);
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
}
.model-menu input:focus-visible { outline: none; }
.assistant-option {
  display: flex;
  align-items: center;
  gap: .5rem;
  width: 100%;
  padding: .55rem .7rem;
  border-radius: .75rem;
  font-size: .875rem;
  cursor: pointer;
}
.assistant-option:hover { background: var(--ui-surface-hover); }
.assistant-option[aria-pressed="true"] { background: var(--ui-accent-soft); color: var(--ui-accent-ink); }

/* 菜单向输入框上方展开，浏览器负责外部点击和 Esc。旧浏览器沿用居中弹层。 */
@supports (position-area: top span-right) {
  .assistant-menu {
    inset: auto;
    position-area: top span-right;
    justify-self: start;
    margin: .5rem 0;
    position-try-fallbacks: flip-inline, flip-block;
  }
  /* 按工具行居中，避免窄屏短模型名把较宽的菜单拉出屏幕。 */
  .model-menu {
    position-anchor: --article-assistant-controls;
    position-area: top;
    justify-self: anchor-center;
    width: min(18rem, calc(anchor-size(width) + 1.25rem));
  }
}
</style>
