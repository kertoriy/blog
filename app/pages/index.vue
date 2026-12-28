<template>
  <div class="blog-home flex w-full flex-col">
    <!-- 首页首屏 -->
    <section class="blog-welcome relative isolate grid min-h-(--home-screen-h) w-full snap-start items-center overflow-hidden rounded-t-panel bg-canvas" aria-labelledby="blog-welcome-title">
      <div class="blog-welcome-backdrop pointer-events-none absolute inset-0 z-0 overflow-hidden @max-[680px]/blog-content:bottom-auto" aria-hidden="true">
        <span class="blog-welcome-aura absolute -right-12 top-1/2 h-[min(88dvh,680px)] w-[min(68vw,680px)] -translate-y-1/2 rounded-full" />
        <img
          v-if="heroPortrait"
          ref="heroImage"
          :src="heroPortrait"
          alt=""
          class="blog-welcome-character absolute top-0 right-0 h-full select-none object-cover w-[min(62%,920px)] object-[46%_14%] @max-[680px]/blog-content:w-full @max-[680px]/blog-content:object-[47%_16%]"
          fetchpriority="high"
          @error="restoreHeroImage"
        >
      </div>

      <div class="blog-welcome-inner relative z-10 grid min-w-0 self-stretch @max-[680px]/blog-content:row-start-2">
        <div class="blog-welcome-copy min-w-0">
          <h1 class="mt-0 mb-3 text-[clamp(30px,4.5cqi,52px)] font-semibold leading-[1.16] tracking-[-0.035em] text-ink" id="blog-welcome-title">{{ siteConfig.name }}</h1>
          <p class="blog-welcome-description m-0 text-[15px] leading-relaxed text-ink-secondary">
            {{ siteConfig.homeDescription ?? '记录前端开发、界面设计与日常折腾。' }}
          </p>
        </div>

        <div class="blog-welcome-dock mt-6 flex flex-col items-start gap-3">
          <div class="blog-welcome-actions flex flex-wrap items-center gap-2.5">
            <a href="#site-stats" class="ui-btn-primary">
              <Activity :size="14.5" aria-hidden="true" />
              {{ t('home.stats') }}
              <ArrowDown :size="13" aria-hidden="true" />
            </a>
            <NuxtLinkLocale to="/library" class="ui-btn">
              <BookOpen :size="14" aria-hidden="true" />
              {{ t('home.browse') }}
            </NuxtLinkLocale>
          </div>

          <div class="blog-live-badge inline-flex min-h-9 flex-wrap items-center gap-2 px-3.5 py-1.5 text-xs rounded-full border-border/75 border tabular-nums text-ink-secondary backdrop-blur-md" :aria-label="t('home.status')">
            <span class="blog-live-pulse size-2 rounded-full bg-accent" aria-hidden="true" />
            <span>{{ t('home.running') }}</span>
            <strong v-if="uptime" class="font-semibold text-ink">
              {{ t('count.days', uptime.days) }} {{ uptime.clock }}
            </strong>
            <strong v-else class="font-semibold text-ink">{{ t('home.calculating') }}</strong>
          </div>
        </div>
      </div>
    </section>

    <!-- 宽屏上，图表区与两排技术栈按 2:1 分配余高。窄屏改为四排，按内容自然展开。 -->
    <section id="site-stats" class="blog-stats-section flex min-h-(--home-screen-h) w-full snap-start flex-col gap-4 px-5 py-4 @max-[864px]/blog-content:px-4" aria-labelledby="blog-stats-title">
      <h2 id="blog-stats-title" class="ui-tag">
        <ChartColumn :size="15" aria-hidden="true" />{{ t('home.stats') }}
      </h2>

      <HomeStatsCharts :daily="daily" :hourly="hourly" :loading="loading">
        <div
          v-for="item in trafficCards"
          :key="item.key"
          class="blog-stat-card flex min-w-0 flex-col justify-center gap-2 px-5 py-2.5 @max-[864px]/blog-content:px-4 @max-sm/blog-content:px-3"
        >
          <div class="blog-stat-top flex items-center justify-between gap-1">
            <span>{{ item.label }}</span>
            <span class="blog-stat-icon inline-grid size-8 shrink-0 place-items-center @max-sm/blog-content:size-7"><component :is="item.icon" :size="18" aria-hidden="true" /></span>
          </div>
          <p class="blog-stat-value m-0">
            {{ item.value }}<span v-if="item.unit" class="blog-stat-unit ml-1.5">{{ item.unit }}</span>
          </p>
        </div>

        <div class="blog-stat-card flex min-w-0 flex-col justify-center gap-2 px-5 py-2.5 @max-[864px]/blog-content:px-4 @max-sm/blog-content:px-3 @max-[680px]/blog-content:col-span-full @max-[680px]/blog-content:flex-row @max-[680px]/blog-content:items-center @max-[680px]/blog-content:justify-between">
          <div class="blog-stat-top flex items-center justify-between gap-1 @max-[680px]/blog-content:flex-row-reverse @max-[680px]/blog-content:gap-2">
            <span>{{ t('home.uptime') }}</span>
            <span class="blog-stat-icon inline-grid size-8 shrink-0 place-items-center @max-sm/blog-content:size-7"><Timer :size="18" aria-hidden="true" /></span>
          </div>
          <p class="blog-stat-value m-0 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <template v-if="uptime">
              <span>{{ uptime.days }}<span class="blog-stat-unit ml-1.5">{{ t('unit.days', uptime.days) }}</span></span>
              <span class="text-[0.7em]">{{ uptime.clock }}</span>
            </template>
            <template v-else>—</template>
          </p>
        </div>
      </HomeStatsCharts>

      <!-- 窄卡将用途说明保留给读屏器。用卡片作为定位容器，避免隐藏文本撑高整个窗口。 -->
      <ul id="site-stack" class="blog-stack-grid m-0 grid auto-rows-fr grid-cols-4 gap-3 p-0 @min-[760px]/blog-content:flex-[1_1_0px] @max-[760px]/blog-content:grid-cols-2 @max-[480px]/blog-content:gap-2" :aria-label="t('home.stack')">
        <li
          v-for="item in siteStackItems" :key="item.name"
          class="blog-stack-item @container/tech relative flex min-w-0 items-center gap-3 px-4 py-3 @max-[760px]/blog-content:py-[clamp(1rem,2.25dvh,1.5rem)] @max-[1000px]/blog-content:gap-2 @max-[1000px]/blog-content:px-3 @max-[480px]/blog-content:px-2.5 @max-[480px]/blog-content:py-3.5"
        >
          <span class="blog-stack-icon grid size-8 shrink-0 place-items-center @max-[220px]/tech:size-6" aria-hidden="true">
            <img v-if="item.logo" :src="resolveAsset(item.logo)" alt="" class="size-full object-contain" loading="lazy">
            <component :is="item.icon" v-else class="size-full" :stroke-width="1.75" />
          </span>
          <div class="blog-stack-info flex min-w-0 flex-1 flex-col gap-1">
            <div class="blog-stack-head flex items-center justify-between gap-1.5 @max-[192px]/tech:flex-col @max-[192px]/tech:items-start @max-[192px]/tech:gap-1">
              <span class="blog-stack-name">{{ item.name }}</span>
              <span class="blog-stack-version shrink-0 px-2 py-0.5">{{ item.version }}</span>
            </div>
            <span class="blog-stack-role @max-[192px]/tech:sr-only">{{ t(item.roleKey) }}</span>
          </div>
        </li>
      </ul>

      <section
        v-if="siteGitHubLink"
        class="blog-open-source flex min-h-[clamp(4.5rem,11dvh,7.5rem)] w-full flex-wrap items-center justify-between gap-4 px-5 py-3 @max-[680px]/blog-content:p-4"
        aria-labelledby="blog-open-source-title"
      >
        <div class="blog-open-source-copy flex min-w-0 items-center gap-3">
          <span class="blog-open-source-icon inline-grid size-12 shrink-0 place-items-center @max-[480px]/blog-content:size-10" aria-hidden="true">
            <Code2 :size="22" />
          </span>
          <div>
            <h3 id="blog-open-source-title" class="m-0">{{ siteGitHubLink.isRepository ? t('home.openSource') : 'GitHub' }}</h3>
            <p class="mt-1 mb-0">{{ siteGitHubLink.isRepository ? t('home.repoIntro') : t('home.githubIntro') }}</p>
          </div>
        </div>
        <a
          :href="siteGitHubLink.href"
          target="_blank"
          rel="noopener noreferrer"
          class="blog-open-source-link inline-flex min-h-10 max-w-full items-center justify-center gap-2 px-5 py-2 @max-[600px]/blog-content:min-h-11 @max-[600px]/blog-content:w-full"
        >
          <span class="truncate">GitHub · {{ siteGitHubLink.label }}</span>
          <ArrowUpRight :size="15" aria-hidden="true" />
        </a>
      </section>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  ChartColumn,
  Code2,
  Eye,
  Timer,
  UsersRound,
  Zap
} from 'lucide-vue-next'
import pkg from '../../package.json'
import { defaultSiteHeroImage, resolveSiteHeroImage } from '~/utils/content'

const { t, n } = useI18n()
const { siteConfig, siteGitHubLink } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL
const { counts, uptime, daily, hourly, loading } = useSiteMetrics()

const trafficCards = computed(() => (['views', 'visitors'] as const).map(key => {
  const total = counts.value[key]
  return {
    key,
    icon: key === 'views' ? Eye : UsersRound,
    label: key === 'views' ? t('home.totalViews') : t('home.totalVisitors'),
    value: total === null ? '—' : n(total),
    unit: total === null ? '' : t('unit.' + key, total)
  }
}))

const defaultHeroImage = resolveAsset(defaultSiteHeroImage)
const heroPortrait = ref(resolveSiteHeroImage(baseURL, siteConfig.value))
watch(siteConfig, config => { heroPortrait.value = resolveSiteHeroImage(baseURL, config) })
const heroImage = useTemplateRef<HTMLImageElement>('heroImage')

onMounted(() => {
  // 预渲染的图片可能在 Vue 绑定错误事件之前已经加载失败。
  if (heroImage.value?.complete && !heroImage.value.naturalWidth) restoreHeroImage()
})

function formatPkgVersion(raw?: string) {
  if (!raw) return 'latest'
  const cleaned = raw.replace(/^[\^~>=<]+/, '').trim()
  return cleaned ? `v${cleaned}` : 'latest'
}

interface SiteStackItem {
  name: string
  version: string
  roleKey: string
  logo?: string
  icon?: Component
}

const siteStackItems: SiteStackItem[] = [
  { name: 'Nuxt', version: formatPkgVersion(pkg.dependencies?.nuxt), roleKey: 'home.nuxt', logo: 'sites/nuxt.svg' },
  { name: 'Vue', version: formatPkgVersion(pkg.dependencies?.vue), roleKey: 'home.vue', logo: 'sites/vue.svg' },
  { name: 'TypeScript', version: 'Strict', roleKey: 'home.typescript', logo: 'sites/typescript.svg' },
  { name: 'Tailwind CSS', version: formatPkgVersion(pkg.devDependencies?.tailwindcss), roleKey: 'home.tailwind', logo: 'sites/tailwind.svg' },
  { name: 'Vite', version: 'v7.3.3', roleKey: 'home.vite', logo: 'sites/vite.svg' },
  { name: 'Nitro', version: 'v2.13.4', roleKey: 'home.nitro', icon: Zap },
  { name: 'Chart.js', version: formatPkgVersion(pkg.dependencies?.['chart.js']), roleKey: 'home.chartjs', logo: 'sites/chartjs.svg' },
  { name: 'Lucide Vue', version: formatPkgVersion(pkg.dependencies?.['lucide-vue-next']), roleKey: 'home.lucide', logo: 'sites/lucide.svg' }
]

function resolveAsset(path: string) {
  return /^https?:\/\//.test(path) ? path : `${baseURL}${path.replace(/^\//, '')}`
}

function restoreHeroImage() {
  // 配置的插画加载失败时回退到内置图；内置图也不可用时保留渐变，避免重复请求。
  heroPortrait.value = heroPortrait.value === defaultHeroImage ? '' : defaultHeroImage
}
</script>

<style>
@reference "../assets/css/main.css";

/* 各屏靠近内容区顶部时才吸附，保留手动滚动和拖动滚动条的自由。 */

.blog-sheet:has(.blog-home) {
  scroll-behavior: smooth;
  scroll-snap-type: y proximity;
}

.blog-sheet.is-dragging:has(.blog-home) {
  scroll-snap-type: none;
}

.blog-content:has(.blog-home) {
  padding: 0;
}

.blog-home {
  /* 外壳留白、顶栏、间距和内容面板边框合计 58px。 */
  --home-screen-h: calc(100dvh - 58px);
}

/* =========================================================
Section 1：首屏背景与内容
========================================================= */

.blog-welcome {
  --home-hero-gutter: clamp(1.5rem, 4.6cqi, 3.75rem);
}

.blog-welcome-aura {
  background: radial-gradient(
      circle at 52% 48%,
      color-mix(in srgb, var(--ui-accent) 22%, transparent) 0%,
      color-mix(in srgb, var(--ui-accent) 8%, transparent) 44%,
      transparent 72%
    );
}

/* 插画向文字区域渐隐，保留左侧阅读空间。 */

.blog-welcome-character {
  mask-image: linear-gradient(to right, transparent, rgb(0 0 0 / 0.48) 22%, #000 50%);
}

:root[data-theme="dark"] .blog-welcome-character {
  filter: brightness(0.86) contrast(1.04);
}

.blog-welcome-inner {
  grid-template-rows: 1fr auto 1fr;
  padding: clamp(1.5rem, 4dvh, 2.5rem) var(--home-hero-gutter);
}

.blog-welcome-copy {
  grid-row: 2;
  width: min(55%, 34rem);
  overflow-wrap: anywhere;
}

.blog-welcome-dock {
  grid-row: 3;
  align-self: end;
}

.blog-live-badge {
  background-color: color-mix(in srgb, var(--ui-canvas) 84%, transparent);
}

.blog-live-pulse {
  box-shadow: 0 0 0 3px var(--ui-accent-soft);
}

/* =========================================================
Section 2：站点统计
========================================================= */

.blog-stat-card {
  @apply rounded-card border border-border bg-canvas transition-[border-color,box-shadow] duration-200 ease-out;
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill), 0 0 0 5px var(--ui-hover-ring-edge);
}

.blog-stat-card:hover {
  border-color: var(--ui-border-strong);
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill-strong), 0 0 0 5px var(--ui-hover-ring-edge-strong);
}

.blog-stat-top {
  @apply font-medium text-ink-muted;
}

.blog-stat-icon {
  @apply rounded-full text-ink-secondary;
  background-color: var(--ui-bar-bg);
}

.blog-stat-value {
  @apply font-semibold leading-none tabular-nums tracking-tight text-ink;
  font-size: clamp(1.75rem, 3cqi, 2.25rem);
  overflow-wrap: anywhere;
}

.blog-stat-unit {
  @apply text-sm font-normal text-ink-muted;
}

/* 技术栈与源码入口紧接趋势图，卡片高度随内容变化。 */
.blog-stack-item, .blog-open-source {
  @apply rounded-2xl border border-border;
  background-color: var(--ui-bar-bg);
}

.blog-stack-icon {
  @apply text-accent-ink;
}

.blog-stack-name {
  @apply text-sm font-semibold leading-tight text-ink;
}

.blog-stack-role {
  @apply text-xs leading-snug text-ink-muted;
}

.blog-stack-version {
  @apply rounded-full bg-accent-soft font-mono text-[0.6875rem] font-medium leading-tight text-accent-ink;
}

.blog-open-source-icon {
  @apply rounded-xl border border-border bg-canvas text-accent-ink;
}

.blog-open-source-copy h3 {
  @apply text-base font-semibold leading-tight text-ink;
}

.blog-open-source-copy p {
  @apply text-[13px] leading-relaxed text-ink-muted;
}

.blog-open-source-link {
  @apply rounded-full border border-border bg-canvas text-[13px] font-medium text-ink-secondary transition-colors duration-200 hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent;
}

@media (width < 52rem) {
  html:has(.blog-home) {
    scroll-behavior: smooth;
    scroll-snap-type: y proximity;
  }
  .blog-sheet:has(.blog-home) {
    scroll-snap-type: none;
  }
  /* 移动端由整个窗口滚动，遮住吸附后可能透过顶栏上沿和圆角的上一屏文字。 */
  .blog-shell:has(.blog-home)::before {
    content: '';
    position: fixed;
    inset: 0 0 auto;
    height: 52px;
    z-index: 19;
    pointer-events: none;
    background: var(--ui-chrome);
  }
  .blog-home > section, .blog-stack-grid {
    scroll-margin-top: 53px;
  }
}

@container blog-content (width < 864px) {
  .blog-stat-value {
    font-size: clamp(1.375rem, 5.8cqi, 1.875rem);
  }
  .blog-stat-unit {
    @apply text-xs;
  }
}

@media (prefers-reduced-motion: reduce) {
  html:has(.blog-home),
  .blog-sheet:has(.blog-home) {
    scroll-behavior: auto;
  }
}

@container blog-content (width < 680px) {
  .blog-welcome {
    --home-hero-gutter: 1.25rem;
    --home-art-height: clamp(12rem, 52dvh, 26rem);
    grid-template-rows: calc(var(--home-art-height) - 1rem) 1fr;
  }
  .blog-welcome-backdrop {
    height: var(--home-art-height);
  }
  .blog-welcome-inner {
    grid-template-rows: auto 1fr;
    padding-top: 0.25rem;
    padding-bottom: 1.5rem;
  }
  .blog-welcome-copy {
    grid-row: 1;
    width: 100%;
  }
  .blog-welcome-dock {
    grid-row: 2;
  }
  .blog-welcome-character {
    mask-image: linear-gradient(to bottom, #000 54%, transparent 100%);
  }
}
</style>
