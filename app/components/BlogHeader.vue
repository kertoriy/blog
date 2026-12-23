<template>
  <header class="blog-panel blog-topbar flex h-11 min-w-0 items-center justify-between gap-3">
    <div class="blog-topbar-left flex min-w-0 items-center gap-2">
      <button
        ref="menuTrigger"
        type="button"
        class="blog-icon-btn blog-mobile-trigger inline-grid place-items-center"
        :aria-label="t('shell.open')"
        aria-controls="blog-drawer"
        :aria-expanded="menuOpen"
        @click="emit('openMenu')"
      >
        <PanelLeftOpen :size="17" :stroke-width="1.75" aria-hidden="true" />
      </button>

      <nav
        class="blog-breadcrumb flex min-w-0 items-center gap-1.75 overflow-hidden whitespace-nowrap"
        :aria-label="t('shell.breadcrumb')"
      >
        <NuxtLinkLocale
          to="/"
          class="blog-breadcrumb-root"
          :class="{ 'max-sm:hidden': hideSiteRootOnMobile }"
        >
          {{ siteConfig.name }}
        </NuxtLinkLocale>
        <span
          class="blog-breadcrumb-sep"
          :class="{ 'max-sm:hidden': hideSiteRootOnMobile }"
          aria-hidden="true"
        >/</span>
        <template v-if="breadcrumb.parent">
          <NuxtLinkLocale :to="breadcrumb.parent.to" class="blog-breadcrumb-root">
            {{ breadcrumb.parent.label }}
          </NuxtLinkLocale>
          <span class="blog-breadcrumb-sep" aria-hidden="true">/</span>
        </template>
        <span class="blog-breadcrumb-current overflow-hidden">{{ breadcrumb.current }}</span>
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
        class="blog-telemetry-pill blog-telemetry-fps inline-flex h-7.5 items-center gap-1.25 whitespace-nowrap"
        :title="telemetry.fps.detail"
        :aria-label="t('shell.fps')"
      >
        <Gauge
          :size="13"
          :stroke-width="1.8"
          class="blog-fps-icon"
          :class="fpsStatus"
          aria-hidden="true"
        />
        <strong class="blog-fps-num">{{ fpsValue }}</strong>
        <span class="blog-fps-unit">FPS</span>
      </div>

      <div
        v-if="showMemory"
        class="blog-telemetry-pill blog-telemetry-mem inline-flex h-7.5 items-center gap-1.25 whitespace-nowrap"
        :title="telemetry.memory.detail"
        :aria-label="t('shell.memory')"
      >
        <MemoryStick :size="12.5" :stroke-width="1.75" aria-hidden="true" />
        <span>{{ telemetry.memory.label }}</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { Gauge, Languages, MemoryStick, PanelLeftOpen } from 'lucide-vue-next'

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
  'library-new': 'library.newArticle'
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
  if (articleRouteNames.has(routeName.value)) {
    const article = getArticleBySlug(routeSlug.value)
    return {
      parent: { label: t('nav.library'), to: '/library' },
      current: article?.title ?? routeSlug.value
    }
  }

  return {
    parent: null,
    current: t(pageTitleKeys[routeName.value] ?? 'nav.page')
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
@reference "../assets/css/main.css";

.blog-topbar {
  grid-column: 1;
  grid-row: 1;
  padding: 0 7px 0 18px;
}

.blog-breadcrumb {
  @apply text-ink-muted;
  font-size: 13px;
  text-overflow: ellipsis;
}

.blog-breadcrumb-root {
  @apply text-ink-muted;
  transition: color 130ms ease;
}

.blog-breadcrumb-root:hover {
  @apply text-ink;
}

.blog-breadcrumb-sep {
  color: var(--ui-border-strong);
  user-select: none;
}

.blog-breadcrumb-current {
  @apply text-ink;
  font-weight: 550;
  text-overflow: ellipsis;
}

.blog-telemetry-pill {
  @apply rounded-full text-ink-secondary;
  padding: 0 11px;
  border: 1px solid transparent;
  background: var(--ui-surface-subtle);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  cursor: default;
}

.blog-telemetry-pill svg {
  @apply shrink-0 text-ink-muted;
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
  @apply text-ink;
  font-weight: 650;
}

.blog-fps-unit {
  @apply text-ink-muted font-medium;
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
    padding: 0 7px 0 10px;
  }
}

@media (width < 44rem) {
  .blog-telemetry-pill {
    display: none;
  }
}
</style>
