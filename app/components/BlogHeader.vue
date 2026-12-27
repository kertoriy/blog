<template>
  <header class="blog-panel blog-topbar flex h-11 min-w-0 items-center justify-between gap-3">
    <div class="blog-topbar-left flex min-w-0 items-center gap-1.5">
      <button
        ref="menuTrigger"
        type="button"
        class="blog-icon-btn blog-mobile-trigger inline-grid min-h-8 min-w-8 place-items-center rounded-full"
        :aria-label="t('shell.open')"
        aria-controls="blog-drawer"
        :aria-expanded="menuOpen"
        @click="emit('openMenu')"
      >
        <PanelLeftOpen :size="16" :stroke-width="1.75" aria-hidden="true" />
      </button>

      <nav class="blog-breadcrumb min-w-0" :aria-label="t('shell.breadcrumb')">
        <ol class="blog-breadcrumb-track m-0 inline-flex h-8 max-w-full min-w-0 list-none items-center rounded-full p-0.5 text-[12.5px] whitespace-nowrap">
          <li class="inline-flex shrink-0 items-center" :class="{ 'max-sm:hidden': hideSiteRootOnMobile }">
            <NuxtLinkLocale
              to="/"
              class="blog-breadcrumb-link inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-ink-muted"
              :title="siteConfig.name"
            >
              <House :size="13" :stroke-width="1.85" class="blog-breadcrumb-home-icon shrink-0" aria-hidden="true" />
              <span class="max-md:hidden">{{ siteConfig.name }}</span>
            </NuxtLinkLocale>
          </li>
          <li class="inline-flex shrink-0 items-center" :class="{ 'max-sm:hidden': hideSiteRootOnMobile }" aria-hidden="true">
            <ChevronRight :size="12" :stroke-width="1.85" class="blog-breadcrumb-sep mx-0.5" />
          </li>
          <template v-if="breadcrumb.parent">
            <li class="inline-flex shrink-0 items-center">
              <NuxtLinkLocale
                :to="breadcrumb.parent.to"
                class="blog-breadcrumb-link inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-ink-secondary"
              >
                <span>{{ breadcrumb.parent.label }}</span>
              </NuxtLinkLocale>
            </li>
            <li class="inline-flex shrink-0 items-center" aria-hidden="true">
              <ChevronRight :size="12" :stroke-width="1.85" class="blog-breadcrumb-sep mx-0.5" />
            </li>
          </template>
          <li class="inline-flex min-w-0 items-center">
            <span aria-current="page" class="blog-breadcrumb-current inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full px-2.5">
              <component :is="breadcrumb.icon" v-if="breadcrumb.icon" :size="13" :stroke-width="1.85" class="blog-breadcrumb-current-icon shrink-0" aria-hidden="true" />
              <span v-else class="blog-breadcrumb-dot size-1.5 shrink-0 rounded-full" aria-hidden="true" />
              <span class="truncate">{{ breadcrumb.current }}</span>
            </span>
          </li>
        </ol>
      </nav>
    </div>

    <div class="blog-topbar-right flex shrink-0 items-center gap-1.5">
      <SwitchLocalePathLink
        v-if="nextLocale"
        :locale="nextLocale.code"
        :hreflang="nextLocale.language"
        :aria-label="localeSwitchLabel"
        :title="localeSwitchLabel"
        class="blog-icon-btn blog-locale-btn inline-grid place-items-center"
      >
        <Languages :size="16" :stroke-width="1.75" aria-hidden="true" />
      </SwitchLocalePathLink>

      <div
        v-if="showFps"
        class="blog-telemetry-pill blog-telemetry-fps inline-flex h-7.5 items-center gap-1.25 rounded-full text-ink-secondary whitespace-nowrap"
        :title="telemetry.fps.detail"
        :aria-label="t('shell.fps')"
      >
        <Gauge
          :size="13"
          :stroke-width="1.8"
          class="blog-fps-icon shrink-0"
          :class="fpsStatus"
          aria-hidden="true"
        />
        <strong class="blog-fps-num text-ink">{{ fpsValue }}</strong>
        <span class="blog-fps-unit font-medium text-ink-muted">FPS</span>
      </div>

      <div
        v-if="showMemory"
        class="blog-telemetry-pill blog-telemetry-mem inline-flex h-7.5 items-center gap-1.25 rounded-full text-ink-secondary whitespace-nowrap"
        :title="telemetry.memory.detail"
        :aria-label="t('shell.memory')"
      >
        <MemoryStick :size="12.5" :stroke-width="1.75" class="shrink-0 text-ink-muted" aria-hidden="true" />
        <span>{{ telemetry.memory.label }}</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  BookOpen,
  ChevronRight,
  Compass,
  Feather,
  FilePenLine,
  FileText,
  Gauge,
  HeartHandshake,
  House,
  Languages,
  MemoryStick,
  NotebookPen,
  PanelLeftOpen
} from 'lucide-vue-next'
import { articles } from '~/utils/articles'

defineProps<{ menuOpen: boolean }>()
const emit = defineEmits<{ openMenu: [] }>()

const FPS_FALLBACK = 60
const FPS_WARN = 50
const FPS_LOW = 30

// 归档是文库内的展示方式，切换时面包屑不增加层级。
const pageTitleKeys: Record<string, string> = {
  index: 'nav.home',
  library: 'nav.library',
  archive: 'nav.library',
  notes: 'nav.notes',
  sites: 'nav.sites',
  friends: 'nav.friends',
  about: 'nav.about',
  'library-new': 'library.newArticle',
  'library-edit-slug': 'editor.editArticle'
}

const pageIcons: Record<string, Component> = {
  library: BookOpen,
  archive: BookOpen,
  notes: NotebookPen,
  sites: Compass,
  friends: HeartHandshake,
  about: Feather,
  'library-slug': FileText,
  'library-new': FilePenLine,
  'library-edit-slug': FilePenLine
}

const articleRouteNames = new Set(['library-slug', 'library-edit-slug'])

const { t, locales, locale } = useI18n()
const { siteConfig } = useBlogContent()
const { telemetry, hasTelemetry } = useBrowserMemory()
const route = useRoute()
const routeBaseName = useRouteBaseName()
const menuTrigger = useTemplateRef<HTMLButtonElement>('menuTrigger')

// 使用不含语言后缀的路由名，避免语言前缀被误当成栏目或文章名。
const routeName = computed(() => String(routeBaseName(route) ?? ''))
const routeSlug = computed(() => String(route.params.slug ?? ''))

// ==================== 语言切换 ====================

// 单个入口按配置顺序切换语言，只有一种语言时隐藏。
const nextLocale = computed(() => {
  const available = locales.value
  if (available.length < 2) return
  const current = available.findIndex(language => language.code === locale.value)
  return available[(current + 1) % available.length]
})

const localeSwitchLabel = computed(() => {
  if (!nextLocale.value) return ''
  return t('shell.switchLanguage', { language: nextLocale.value.name })
})

// ==================== 面包屑 ====================

// 手机阅读时缩短面包屑，为文章标题留出空间。
const hideSiteRootOnMobile = computed(() => routeName.value === 'library-slug')

const breadcrumb = computed(() => {
  const icon = pageIcons[routeName.value] ?? null
  if (articleRouteNames.has(routeName.value)) {
    const article = articles.find(item => item.slug === routeSlug.value)
    return {
      parent: { label: t('nav.library'), to: '/library' },
      current: article?.title ?? routeSlug.value,
      icon
    }
  }

  return {
    parent: null,
    current: t(pageTitleKeys[routeName.value] ?? 'nav.page'),
    icon
  }
})

// ==================== 性能监控 ====================

const showFps = computed(() => hasTelemetry.value && telemetry.value.fps.supported)
const showMemory = computed(() => hasTelemetry.value && telemetry.value.memory.supported)
const fpsValue = computed(() => telemetry.value.fps.value ?? FPS_FALLBACK)
const fpsStatus = computed(() => {
  if (fpsValue.value < FPS_LOW) return 'is-low'
  if (fpsValue.value < FPS_WARN) return 'is-warn'
  return ''
})

function focusMenuTrigger() {
  menuTrigger.value?.focus({ preventScroll: true })
}

defineExpose({ focusMenuTrigger })
</script>

<style scoped>
.blog-topbar {
  grid-column: 1;
  grid-row: 1;
  padding: 0 6px;
}

.blog-breadcrumb-track {
  border: 1px solid color-mix(in srgb, var(--ui-border) 85%, transparent);
  background-color: var(--ui-surface-subtle);
  transition: background-color 200ms ease, border-color 200ms ease;
}

.blog-breadcrumb-link {
  transition: background-color 150ms ease, color 150ms ease;
}

.blog-breadcrumb-link:hover {
  background-color: color-mix(in srgb, var(--ui-canvas) 75%, transparent);
  color: var(--ui-ink);
}

.blog-breadcrumb-home-icon {
  color: var(--ui-ink-muted);
  transition: color 150ms ease;
}

.blog-breadcrumb-link:hover .blog-breadcrumb-home-icon {
  color: var(--ui-accent-ink);
}

.blog-breadcrumb-sep {
  color: color-mix(in srgb, var(--ui-ink-muted) 52%, transparent);
}

.blog-breadcrumb-current {
  border: 1px solid color-mix(in srgb, var(--ui-accent) 18%, var(--ui-border));
  background-color: var(--ui-canvas);
  color: var(--ui-ink);
  font-weight: 550;
  box-shadow: var(--ui-shadow-control);
  transition: background-color 200ms ease, border-color 200ms ease, color 200ms ease;
}

.blog-breadcrumb-current-icon {
  color: var(--ui-accent-ink);
}

.blog-breadcrumb-dot {
  background-color: var(--ui-accent);
}

.blog-telemetry-pill {
  padding: 0 11px;
  border: 1px solid transparent;
  background: var(--ui-surface-subtle);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  cursor: default;
}

.blog-telemetry-fps .blog-fps-icon {
  color: #16a34a;
}

.blog-telemetry-fps .blog-fps-icon.is-warn {
  color: #d97706;
}

.blog-telemetry-fps .blog-fps-icon.is-low {
  color: #dc2626;
}

.blog-fps-num {
  font-weight: 650;
}

.blog-fps-unit {
  margin-left: -1px;
  font-size: 10.5px;
}

/* 全局 .blog-icon-btn 已指定 display，菜单按钮的显隐放在这里才能盖过它。 */
.blog-mobile-trigger {
  display: none;
}

@media (width < 58rem) {
  .blog-telemetry-mem {
    display: none;
  }
}

@media (width < 52rem) {
  .blog-mobile-trigger {
    display: inline-grid;
  }

  .blog-topbar {
    position: sticky;
    top: 4px;
    z-index: 20;
    padding: 0 6px;
  }
}

@media (width < 44rem) {
  .blog-telemetry-pill {
    display: none;
  }
}
</style>
