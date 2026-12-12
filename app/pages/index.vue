<template>
  <div class="blog-home flex w-full flex-col">
    <!-- 首页首屏 -->
    <section class="blog-welcome relative isolate grid w-full snap-start items-center overflow-hidden rounded-t-panel bg-canvas" aria-labelledby="blog-welcome-title">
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
            <strong v-if="ready" class="font-semibold text-ink">
              {{ t('count.days', uptime.days) }} {{ pad2(uptime.hours) }}:{{ pad2(uptime.minutes) }}:{{ pad2(uptime.seconds) }}
            </strong>
            <strong v-else class="font-semibold text-ink">{{ t('home.calculating') }}</strong>
          </div>
        </div>
      </div>
    </section>

    <div class="flex min-h-(--home-screen-h) flex-col justify-between">
      <!-- 站点统计看板 -->
      <section id="site-stats" class="blog-stats-section flex w-full snap-start flex-col gap-5 px-5 py-4 pb-8 max-[52rem]:scroll-mt-13" aria-labelledby="blog-stats-title">
        <header class="blog-section-bar sticky top-0 max-[52rem]:top-13 z-20 -mx-2 flex justify-center bg-canvas/90 px-2 py-2.5 backdrop-blur-md">
          <h2 id="blog-stats-title" class="blog-pill-label m-0 inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary rounded-full">
            <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {{ t('home.stats') }}
          </h2>
        </header>

        <div class="blog-stats-grid grid grid-cols-3 gap-4 @max-[920px]/blog-content:grid-cols-2 @max-[560px]/blog-content:grid-cols-1">
          <div class="blog-stat-card flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.visits') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><Eye :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ n(views) }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.views') }}</span>
            </p>
            <p class="blog-stat-sub m-0 text-xs tabular-nums text-ink-muted">{{ t('home.visitors', { count: n(visitors) }) }}</p>
          </div>

          <div class="blog-stat-card flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.words') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><Type :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ n(siteTotalWords) }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.characters') }}</span>
            </p>
            <p class="blog-stat-sub m-0 text-xs tabular-nums text-ink-muted">{{ t('home.wordBreakdown', { average: n(siteArticleStats.avgWords), notes: n(noteTotalWords) }) }}</p>
          </div>

          <div class="blog-stat-card flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.uptime') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><Activity :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ ready ? uptime.days : '—' }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.days', uptime.days) }}</span>
            </p>
            <p class="blog-stat-sub m-0 text-xs tabular-nums text-ink-muted">
              {{ ready ? t('home.clock', { h: pad2(uptime.hours), m: pad2(uptime.minutes), s: pad2(uptime.seconds) }) : t('home.launched', { date: launchDateText }) }}
            </p>
          </div>

          <NuxtLinkLocale to="/library" class="blog-stat-card is-link flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.libraryStats') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><FileText :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ siteArticleStats.totalArticles }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.articles', siteArticleStats.totalArticles) }}</span>
            </p>
            <p class="blog-stat-sub blog-stat-sub-link m-0 text-xs tabular-nums text-ink-muted flex items-center justify-between gap-2">
              <span>{{ t('home.taxonomy', { categories: siteArticleStats.totalCategories, tags: siteArticleStats.totalTags }) }}</span>
              <ArrowUpRight :size="13" class="blog-stat-arrow shrink-0 transition-[opacity,color] duration-150" aria-hidden="true" />
            </p>
          </NuxtLinkLocale>

          <NuxtLinkLocale to="/notes" class="blog-stat-card is-link flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.noteStats') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><Feather :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ noteTotalCount }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.notes', noteTotalCount) }}</span>
            </p>
            <p class="blog-stat-sub blog-stat-sub-link m-0 text-xs tabular-nums text-ink-muted flex items-center justify-between gap-2">
              <span>{{ t('home.activity', { tags: noteActiveTagCount, date: latestNoteDate }) }}</span>
              <ArrowUpRight :size="13" class="blog-stat-arrow shrink-0 transition-[opacity,color] duration-150" aria-hidden="true" />
            </p>
          </NuxtLinkLocale>

          <NuxtLinkLocale to="/friends" class="blog-stat-card is-link flex flex-col justify-between gap-2.5 p-4 rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas">
            <div class="blog-stat-top flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
              <span>{{ t('home.friendStats') }}</span>
              <span class="blog-stat-icon inline-grid size-7 place-items-center rounded-full transition-colors duration-150"><Users :size="14" aria-hidden="true" /></span>
            </div>
            <p class="blog-stat-value m-0 text-2xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {{ friendTotalCount }}<span class="blog-stat-unit ml-1 text-xs font-normal text-ink-muted">{{ t('unit.friends', friendTotalCount) }}</span>
            </p>
            <p class="blog-stat-sub blog-stat-sub-link m-0 text-xs tabular-nums text-ink-muted flex items-center justify-between gap-2">
              <span>{{ t('home.groups', { count: friendGroupCount }) }}</span>
              <ArrowUpRight :size="13" class="blog-stat-arrow shrink-0 transition-[opacity,color] duration-150" aria-hidden="true" />
            </p>
          </NuxtLinkLocale>
        </div>

        <HomeStatsCharts :note-total-words="noteTotalWords" />
      </section>

      <!-- 本站技术栈 -->
      <section id="site-stack" class="blog-stack-section flex w-full flex-col gap-5 px-5 pt-2 pb-10" aria-labelledby="blog-stack-title">
        <header class="blog-section-bar sticky top-0 max-[52rem]:top-13 z-20 -mx-2 flex justify-center bg-canvas/90 px-2 py-2.5 backdrop-blur-md">
          <h2 id="blog-stack-title" class="blog-pill-label m-0 inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-ink-secondary rounded-full">
            <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {{ t('home.stack') }}
          </h2>
        </header>

        <ul class="blog-stack-grid m-0 grid list-none grid-cols-4 gap-3 p-0 @max-[920px]/blog-content:grid-cols-2 @max-[560px]/blog-content:grid-cols-1">
          <li v-for="item in siteStackItems" :key="item.name" class="blog-stack-item flex min-w-0 items-center gap-3 rounded-[14px] border border-transparent px-3.5 py-3">
            <span class="blog-stack-icon inline-grid shrink-0 place-items-center rounded-[10px] border border-border/75 bg-canvas size-9" aria-hidden="true">
              <img v-if="item.logo" :src="resolveAsset(item.logo)" :alt="item.name" class="size-5 object-contain" loading="lazy">
              <component :is="item.icon" v-else :size="18" :stroke-width="1.8" class="text-accent-ink" />
            </span>
            <div class="blog-stack-info flex min-w-0 flex-1 flex-col gap-0.5">
              <div class="blog-stack-head flex items-center justify-between gap-1.5">
                <span class="blog-stack-name truncate text-[13px] font-semibold leading-tight text-ink">{{ item.name }}</span>
                <span class="blog-stack-version shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-medium leading-none text-accent-ink">{{ item.version }}</span>
              </div>
              <span class="blog-stack-role truncate text-[11.5px] leading-snug text-ink-muted">{{ t(item.roleKey) }}</span>
            </div>
          </li>
        </ul>
      </section>

      <section v-if="siteGitHubLink" class="blog-open-source mx-5 mb-8 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border px-5 py-4" aria-labelledby="blog-open-source-title">
        <div class="blog-open-source-copy flex min-w-0 items-center gap-3">
          <span class="blog-open-source-icon inline-grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-canvas text-accent-ink" aria-hidden="true"><Code2 :size="20" /></span>
          <div>
            <h2 class="m-0 text-sm font-semibold text-ink" id="blog-open-source-title">{{ siteGitHubLink.isRepository ? t('home.openSource') : 'GitHub' }}</h2>
            <p class="mt-1 mb-0 text-xs leading-relaxed text-ink-muted">{{ siteGitHubLink.isRepository ? t('home.repoIntro') : t('home.githubIntro') }}</p>
          </div>
        </div>
        <a
          :href="siteGitHubLink.href"
          target="_blank"
          rel="noopener noreferrer"
          class="blog-open-source-link inline-flex items-center gap-2 rounded-full border border-border bg-canvas px-4 py-2 text-xs font-medium text-ink-secondary transition-colors duration-200 hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span>GitHub · {{ siteGitHubLink.label }}</span>
          <ArrowUpRight :size="15" aria-hidden="true" />
        </a>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Code2,
  Eye,
  Feather,
  FileText,
  Type,
  Users,
  Zap
} from 'lucide-vue-next'
import pkg from '../../package.json'
import { defaultSiteHeroImage, notes, resolveSiteHeroImage } from '~/utils/content'
import { siteArticleStats } from '~/utils/articles'

const { t, n } = useI18n()
const { siteConfig, siteGitHubLink, friends } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL
const { uptime, views, visitors, ready } = useSiteMetrics()
const defaultHeroImage = resolveAsset(defaultSiteHeroImage)
const heroPortrait = ref(resolveSiteHeroImage(baseURL, siteConfig.value))
watch(siteConfig, config => { heroPortrait.value = resolveSiteHeroImage(baseURL, config) })
const heroImage = useTemplateRef<HTMLImageElement>('heroImage')
const launchDateText = computed(() => siteConfig.value.launchedAt.slice(0, 10))

onMounted(() => {
  // 预渲染的图片可能在 Vue 绑定错误事件之前已经加载失败。
  if (heroImage.value?.complete && !heroImage.value.naturalWidth) restoreHeroImage()
})

// 碎碎念与友链实时统计
const noteTotalCount = notes.length
const noteActiveTagCount = new Set(notes.map(item => item.tag)).size
const noteTotalWords = notes.reduce((sum, item) => sum + item.wordCount, 0)
const latestNoteDate = notes[0]?.date ?? '—'

const friendTotalCount = computed(() => friends.value.length)
const friendGroupCount = computed(() => new Set(friends.value.map(item => item.group)).size)

const siteTotalWords = computed(() => siteArticleStats.totalWords + noteTotalWords)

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

function pad2(n: number) {
  return String(n).padStart(2, '0')
}
</script>

<style>
/* 首页首屏与站点统计。 */

/* 首屏与统计区靠近视口顶部时吸附，其他内容保持自由滚动。 */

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
  --home-screen-h: calc(100dvh - 58px);
}

/* =========================================================
Section 1：首屏背景与内容
========================================================= */

.blog-welcome {
  --home-hero-gutter: clamp(1.5rem, 4.6cqi, 3.75rem);
  min-height: var(--home-screen-h);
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

.blog-pill-label {
  background-color: var(--ui-bar-bg);
}

.blog-stat-card {
  border-color: var(--ui-border);
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill), 0 0 0 5px var(--ui-hover-ring-edge);
}

.blog-stat-card:hover {
  border-color: var(--ui-border-strong);
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill-strong), 0 0 0 5px var(--ui-hover-ring-edge-strong);
}

.blog-stat-card.is-link:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 32%, var(--ui-border-strong));
}

.blog-stat-icon {
  color: var(--ui-ink-secondary);
  background-color: var(--ui-bar-bg);
}

.blog-stat-card.is-link:hover .blog-stat-icon {
  background-color: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

.blog-stat-arrow {
  opacity: 50%;
}

.blog-stat-card.is-link:hover .blog-stat-arrow {
  color: var(--ui-accent-ink);
  opacity: 1;
}

/* =========================================================
Section 3：本站技术栈
========================================================= */

.blog-stack-item {
  background-color: var(--ui-bar-bg);
}

.blog-stack-version {
  background-color: var(--ui-accent-soft);
}

.blog-open-source {
  background-color: var(--ui-bar-bg);
}

.blog-open-source-link {
  outline-color: var(--ui-accent);
}

@media (width < 52rem) {
  html:has(.blog-home) {
    scroll-behavior: smooth;
    scroll-snap-type: y proximity;
  }
  .blog-sheet:has(.blog-home) {
    scroll-snap-type: none;
  }
  .blog-welcome {
    min-height: calc(100dvh - 64px);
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
