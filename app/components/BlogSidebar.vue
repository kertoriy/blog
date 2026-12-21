<template>
  <div class="blog-sidebar min-w-0" :class="{ 'is-collapsed': isCollapsed }">
    <!-- 精致单行侧栏品牌头 -->
    <div class="blog-rail-header flex items-center">
      <NuxtLinkLocale
        to="/"
        class="blog-brand inline-flex items-center min-w-0"
        :title="isCollapsed ? t('shell.home', { brand: siteConfig.brand }) : undefined"
        :aria-label="t('shell.home', { brand: siteConfig.brand })"
        @click="$emit('navigate')"
      >
        <img :src="logoSrc" :alt="`${siteConfig.brand} Logo`" class="blog-brand-logo block w-7.5 h-7.5 rounded-[9px]" width="30" height="30">
        <span class="blog-brand-name text-[14.5px] whitespace-nowrap overflow-hidden">{{ siteConfig.brand }}</span>
      </NuxtLinkLocale>

      <button
        v-if="!mobile"
        type="button"
        class="blog-icon-btn blog-collapse-btn place-items-center rounded-[9px] cursor-pointer"
        :title="isCollapsed ? t('shell.expand') : t('shell.collapse')"
        :aria-label="isCollapsed ? t('shell.expand') : t('shell.collapse')"
        @click="isCollapsed ? $emit('expand') : $emit('collapse')"
      >
        <PanelLeftOpen v-if="isCollapsed" :size="15" :stroke-width="1.75" aria-hidden="true" />
        <PanelLeftClose v-else :size="15" :stroke-width="1.75" aria-hidden="true" />
      </button>
      <button
        v-else
        type="button"
        class="blog-icon-btn place-items-center rounded-[9px] cursor-pointer"
        :aria-label="t('shell.close')"
        autofocus
        @click="$emit('close')"
      >
        <X :size="17" :stroke-width="1.75" aria-hidden="true" />
      </button>
    </div>

    <nav class="blog-nav-group grid" :aria-label="t('shell.navigation')">
      <NuxtLinkLocale
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="blog-nav-item flex items-center gap-0 overflow-hidden"
        :class="{ 'is-active': isActive(item.to) }"
        :title="isCollapsed ? `${item.label} · ${item.meta}` : undefined"
        :aria-label="item.label"
        @click="$emit('navigate')"
      >
        <span class="blog-nav-icon inline-grid place-items-center w-7.5 h-7.5 rounded-[9px]" aria-hidden="true">
          <span class="blog-nav-icon-core inline-grid place-items-center w-5.5 h-5.5 rounded-full">
            <component :is="item.icon" :size="13.5" :stroke-width="1.85" />
          </span>
        </span>
        <span class="blog-nav-copy flex flex-col justify-center min-w-0 overflow-hidden">
          <span class="blog-nav-label text-[12.5px] whitespace-nowrap overflow-hidden">{{ item.label }}</span>
          <span class="blog-nav-divider block w-full" aria-hidden="true" />
          <span class="blog-nav-sub inline-flex items-center gap-1.25 text-[10px] whitespace-nowrap overflow-hidden tabular-nums">
            <template v-if="locale !== 'en-US'">
              <span lang="en-US">{{ item.sub }}</span>
              <span class="blog-nav-sub-sep w-px h-2" aria-hidden="true" />
            </template>
            <span>{{ item.meta }}</span>
          </span>
        </span>
      </NuxtLinkLocale>
    </nav>

    <div class="blog-sidebar-footer grid">
      <!-- 收起时保留精简圆形主题切换按钮 -->
      <button
        v-if="isCollapsed"
        type="button"
        class="blog-theme-compact inline-grid place-items-center w-7.5 h-7.5 rounded-full cursor-pointer"
        :title="props.theme === 'dark' ? t('shell.switchLight') : t('shell.switchDark')"
        :aria-label="props.theme === 'dark' ? t('shell.switchLight') : t('shell.switchDark')"
        @click="toggleThemeQuick"
      >
        <Sun v-if="props.theme === 'light'" :size="13.5" :stroke-width="1.85" aria-hidden="true" />
        <Moon v-else :size="13.5" :stroke-width="1.85" aria-hidden="true" />
      </button>

      <!-- 展开时展示紧凑双段式亮/暗色开关 -->
      <div v-else class="blog-theme-segmented relative grid h-7.5 rounded-full" role="group" :aria-label="t('shell.theme')">
        <span
          class="blog-theme-thumb absolute rounded-full pointer-events-none"
          :class="{ 'is-dark': props.theme === 'dark' }"
          aria-hidden="true"
        />
        <button
          type="button"
          class="blog-theme-option relative inline-flex items-center justify-center gap-1.25 rounded-full text-[11.5px]"
          :class="{ 'is-active': props.theme === 'light' }"
          :aria-pressed="props.theme === 'light'"
          @click="$emit('set-theme', 'light')"
        >
          <Sun :size="12" :stroke-width="1.85" aria-hidden="true" />
          <span>{{ t('shell.light') }}</span>
        </button>
        <button
          type="button"
          class="blog-theme-option relative inline-flex items-center justify-center gap-1.25 rounded-full text-[11.5px]"
          :class="{ 'is-active': props.theme === 'dark' }"
          :aria-pressed="props.theme === 'dark'"
          @click="$emit('set-theme', 'dark')"
        >
          <Moon :size="12" :stroke-width="1.85" aria-hidden="true" />
          <span>{{ t('shell.dark') }}</span>
        </button>
      </div>

      <!-- 展开时展示版权与备案等次要信息，收起时平滑隐藏 -->
      <div class="blog-sidebar-meta grid gap-px overflow-hidden" :aria-hidden="isCollapsed">
        <p class="blog-sidebar-sign m-0 text-[10px]">{{ siteConfig.copyright }}</p>
        <a
          :href="siteConfig.icpUrl"
          target="_blank"
          rel="noreferrer"
          class="blog-sidebar-icp text-[10px]"
          :tabindex="isCollapsed ? -1 : 0"
        >
          {{ siteConfig.icp }}
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  BookOpen,
  Compass,
  Feather,
  HeartHandshake,
  House,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X
} from 'lucide-vue-next'
import type { BlogTheme } from '~/composables/useTheme'
import { notes } from '~/utils/content'
import { articles } from '~/utils/articles'

const { t, locale } = useI18n()
const { siteConfig, siteLinks, friends } = useBlogContent()

const props = defineProps<{ theme: BlogTheme, mobile?: boolean, collapsed?: boolean }>()
const emit = defineEmits<{ navigate: [], close: [], collapse: [], expand: [], 'set-theme': [theme: BlogTheme] }>()

const localePath = useLocalePath()
const routeBaseName = useRouteBaseName()
const route = useRoute()
const baseURL = useRuntimeConfig().app.baseURL
const logoSrc = `${baseURL}logo.svg`

const isCollapsed = computed(() => Boolean(props.collapsed && !props.mobile))

function toggleThemeQuick() {
  emit('set-theme', props.theme === 'dark' ? 'light' : 'dark')
}

const navItems = computed(() => [
  { label: t('nav.home'), sub: 'Home', meta: t('nav.overview'), to: '/', icon: House },
  { label: t('nav.library'), sub: 'Library', meta: t('count.articles', articles.length), to: '/library', icon: BookOpen },
  { label: t('nav.notes'), sub: 'Moments', meta: t('count.notes', notes.length), to: '/notes', icon: NotebookPen },
  { label: t('nav.sites'), sub: 'Sites', meta: t('count.sites', siteLinks.value.length), to: '/sites', icon: Compass },
  { label: t('nav.friends'), sub: 'Friends', meta: t('count.friends', friends.value.length), to: '/friends', icon: HeartHandshake },
  { label: t('nav.about'), sub: 'About', meta: t('nav.profile'), to: '/about', icon: Feather }
])

function isActive(path: string) {
  // 归档是文库的时间线视图，旧网址和英文路由也只高亮文库。
  if (path === '/library' && routeBaseName(route) === 'archive') return true
  const localized = localePath(path)
  return route.path.replace(/\/+$/, '') === localized.replace(/\/+$/, '') || (path !== '/' && route.path.startsWith(`${localized}/`))
}
</script>

<style>
.blog-sidebar {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 8px 9px 12px;
  gap: 10px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  transition: padding 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.blog-sidebar::-webkit-scrollbar {
  display: none;
}

.blog-sidebar.is-collapsed {
  padding: 8px 5px 10px;
}

.blog-rail-header {
  justify-content: space-between;
  gap: 6px;
  height: 34px;
  padding: 0 2px;
  transition: padding 240ms cubic-bezier(0.22, 1, 0.36, 1), gap 240ms ease;
}

.blog-sidebar.is-collapsed .blog-rail-header {
  flex-direction: column;
  justify-content: center;
  height: auto;
  gap: 8px;
  padding: 2px 0 4px;
}

.blog-brand {
  gap: 9px;
  transition: gap 220ms ease;
}

.blog-sidebar.is-collapsed .blog-brand {
  gap: 0;
}

.blog-brand-logo {
  flex: none;
  border: 1px solid var(--ui-border);
  object-fit: cover;
  transition: transform 180ms ease, border-color 200ms ease;
}

.blog-brand:hover .blog-brand-logo {
  transform: scale(1.03);
  border-color: var(--ui-border-strong);
}

.blog-brand-name {
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: -0.02em;
  color: var(--ui-ink);
  max-width: 130px;
  padding-block: 1px;
  transition: max-width 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
}

.blog-collapse-btn {
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.blog-sidebar.is-collapsed .blog-brand-name {
  max-width: 0;
  opacity: 0;
}

.blog-sidebar.is-collapsed .blog-collapse-btn {
  width: 30px;
  height: 30px;
}

.blog-nav-group {
  gap: 11px;
  margin-top: auto;
  padding-bottom: 8px;
}

.blog-nav-item {
  width: 100%;
  padding: 2px 2px;
  border: 0;
  background: transparent;
  color: var(--ui-ink-secondary);
  text-align: start;
  cursor: pointer;
  transition: color 140ms ease;
}

.blog-nav-icon {
  flex: none;
  border: 1px dashed var(--ui-border-strong);
  background: var(--ui-surface-subtle);
  transition: background-color 180ms ease, border-color 180ms ease;
}

.blog-nav-icon-core {
  background: var(--ui-canvas);
  color: var(--ui-ink-muted);
  transition: background-color 180ms ease, color 180ms ease;
}

.blog-nav-copy {
  flex: 1 1 auto;
  max-width: 150px;
  opacity: 1;
  transition: flex-basis 240ms cubic-bezier(0.22, 1, 0.36, 1),
    max-width 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 160ms ease;
}

.blog-nav-label {
  padding: 0 4px 2px 9px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--ui-ink);
  text-overflow: ellipsis;
  transition: color 140ms ease;
}

.blog-nav-divider {
  height: 0;
  border-top: 1px dashed color-mix(in srgb, var(--ui-border-strong) 82%, transparent);
  transition: border-color 180ms ease;
}

.blog-nav-sub {
  padding: 2.5px 4px 0 9px;
  font-weight: 450;
  line-height: 1.2;
  color: var(--ui-ink-muted);
  text-overflow: ellipsis;
}

.blog-nav-sub-sep {
  background: var(--ui-border-strong);
  flex: none;
}

.blog-nav-item.is-active .blog-nav-icon {
  border-color: var(--ui-accent);
  background: color-mix(in srgb, var(--ui-accent) 16%, var(--ui-canvas));
}

.blog-nav-item.is-active .blog-nav-icon-core {
  background: var(--ui-accent);
  color: #ffffff;
}

.blog-nav-item.is-active .blog-nav-divider {
  border-top-color: color-mix(in srgb, var(--ui-accent) 60%, transparent);
}

.blog-nav-item.is-active .blog-nav-label {
  font-weight: 650;
  color: var(--ui-ink);
}

.blog-nav-item.is-active .blog-nav-sub {
  color: var(--ui-accent-ink);
}

.blog-sidebar.is-collapsed .blog-nav-group {
  gap: 9px;
}

.blog-sidebar.is-collapsed .blog-nav-item {
  width: 34px;
  height: 32px;
  padding: 0;
  justify-content: center;
}

.blog-sidebar.is-collapsed .blog-nav-copy {
  flex: 0 0 0px;
  max-width: 0;
  opacity: 0;
  pointer-events: none;
}

.blog-sidebar-footer {
  gap: 6px;
  margin-top: 0;
  padding-top: 4px;
}

.blog-sidebar.is-collapsed .blog-sidebar-footer {
  justify-items: center;
  gap: 0;
}

.blog-theme-compact {
  border: 1px solid var(--ui-border);
  background: var(--ui-surface-subtle);
  color: var(--ui-accent-ink);
  transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease, transform 180ms ease;
}

.blog-theme-compact:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 38%, var(--ui-border));
  background: var(--ui-accent-soft);
  transform: scale(1.03);
}

.blog-theme-segmented {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 2px;
  border: 1px solid var(--ui-border);
  background: var(--ui-surface-subtle);
}

.blog-theme-thumb {
  top: 2px;
  bottom: 2px;
  left: 2px;
  width: calc(50% - 2px);
  background: var(--ui-canvas);
  border: 1px solid var(--ui-border);
  box-shadow: var(--ui-shadow-control);
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.blog-theme-thumb.is-dark {
  transform: translateX(100%);
  background: var(--ui-surface-hover);
  border-color: var(--ui-border-strong);
}

.blog-theme-option {
  z-index: 1;
  border: 0;
  background: transparent;
  color: var(--ui-ink-muted);
  font-weight: 500;
  cursor: pointer;
  transition: color 160ms ease;
}

.blog-theme-option:hover {
  color: var(--ui-ink-secondary);
}

.blog-theme-option.is-active {
  color: var(--ui-ink);
  font-weight: 550;
}

.blog-theme-option.is-active svg {
  color: var(--ui-accent-ink);
}

.blog-sidebar-meta {
  justify-items: center;
  padding: 1px 4px 0;
  max-height: 40px;
  opacity: 1;
  transition: max-height 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease, padding 220ms ease;
}

.blog-sidebar.is-collapsed .blog-sidebar-meta {
  max-height: 0;
  padding: 0;
  opacity: 0;
  pointer-events: none;
}

.blog-sidebar-sign {
  line-height: 1.35;
  color: var(--ui-ink-muted);
}

.blog-sidebar-icp {
  line-height: 1.35;
  color: var(--ui-ink-muted);
  transition: color 140ms ease;
}

.blog-sidebar-icp:hover {
  color: var(--ui-accent-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (width < 52rem) {
  .blog-drawer .blog-sidebar {
    width: 100%;
  }
}
</style>
