<template>
  <div class="sites-page flex w-full flex-col gap-6 py-1">
    <!-- 顶部控制条：分类 Tab 居中排列 -->
    <div class="sites-toolbar flex flex-wrap items-center justify-center gap-3">
      <div class="sites-tabs inline-flex flex-wrap items-center gap-0.5 rounded-full border border-border/75 p-0.75" role="tablist" aria-label="网站分类筛选">
        <button
          v-for="tab in categoryTabs"
          :key="tab"
          type="button"
          role="tab"
          class="sites-tab inline-flex h-7.5 cursor-pointer items-center justify-center rounded-full border border-transparent px-3.5 text-[12.5px] transition-[background-color,color,box-shadow] duration-150"
          :class="activeCategory === tab ? 'is-active bg-canvas font-semibold text-accent-ink' : 'bg-transparent font-medium text-ink-secondary hover:text-ink'"
          :aria-selected="activeCategory === tab"
          @click="activeCategory = tab"
        >
          {{ tab }}
        </button>
      </div>
    </div>

    <!-- 分组站点卡片列表：仅呈现 Logo + 网站名称 + 描述 -->
    <div v-if="groupedLinks.length" class="sites-groups flex flex-col gap-6">
      <section
        v-for="group in groupedLinks"
        :key="group.category"
        class="sites-group flex flex-col gap-3.5"
        :aria-label="group.category"
      >
        <div class="sites-group-head flex items-center justify-center gap-4">
          <h2 class="sites-group-pill m-0 inline-flex shrink-0 items-center gap-2 px-3.5 py-1 text-[12.5px] font-semibold text-ink-secondary rounded-full">
            <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {{ group.category }}
          </h2>
        </div>

        <div class="sites-grid grid gap-4">
          <a
            v-for="item in group.items"
            :key="item.url"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="site-card relative flex items-center gap-3.5 px-4 py-3.5 no-underline rounded-card border transition-[border-color,box-shadow,transform] duration-200 ease-out bg-canvas"
            @click="recordSiteVisit(item.url)"
            @auxclick="recordSiteVisit(item.url)"
          >
            <!-- 左侧真实品牌 Logo（支持本地 SVG 或在线图标 URL，失败回退首字母） -->
            <span class="site-logo-box inline-grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border transition-[border-color,background-color,transform] duration-200" aria-hidden="true">
              <img
                v-if="item.logo && !failedLogos[item.url]"
                :src="resolveLogo(item.logo)"
                :alt="item.title"
                loading="lazy"
                class="site-logo-img size-6.5 object-contain"
                :class="{ 'is-invert-dark': item.invertDark }"
                @error="handleLogoError(item.url)"
              >
              <span v-else class="site-logo-fallback text-[15px] font-bold tracking-tight text-accent-ink">
                {{ item.title.slice(0, 1).toUpperCase() }}
              </span>
            </span>

            <!-- 右侧：网站名称 + 访问次数 + 描述 -->
            <div class="site-content flex min-w-0 flex-1 flex-col gap-1">
              <div class="site-head-row flex items-center justify-between gap-2">
                <h3 class="site-name m-0 min-w-0 truncate text-sm font-semibold leading-[1.3] tracking-[-0.01em] transition-colors duration-150">{{ item.title }}</h3>
                <span class="site-visits inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-medium tabular-nums transition-[background-color,color] duration-150" :title="`累计访问 ${getSiteVisits(item.url)} 次`">
                  <Eye :size="11" aria-hidden="true" />
                  <span>{{ getSiteVisits(item.url) }}</span>
                </span>
              </div>
              <p class="site-desc m-0 line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.58] text-ink-secondary">{{ item.desc }}</p>
            </div>
          </a>
        </div>
      </section>
    </div>

    <!-- 无数据空状态 -->
    <div v-else class="sites-empty flex flex-col items-center justify-center rounded-card border border-dashed border-border py-14 text-center">
      <p class="m-0 text-sm font-medium text-ink">暂无常用网站</p>
      <p class="mt-1 mb-0 text-xs text-ink-muted">在 app/content/config/sites.md 中添加条目后会自动展示。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Eye } from 'lucide-vue-next'
import { siteConfig, siteLinks, type SiteLinkItem } from '~/utils/content'

useSeoMeta({
  title: `常用网站 · ${siteConfig.name}`,
  description: siteConfig.pageSeoDescriptions?.sites ?? '个人高频使用的 AI、开发与设计资源导航。'
})

const baseURL = useRuntimeConfig().app.baseURL
const { getSiteVisits, recordSiteVisit } = useContentMetrics()
const activeCategory = ref('全部')
const failedLogos = ref<Record<string, boolean>>({})

const categoryTabs = computed(() => {
  const categories = Array.from(new Set(siteLinks.map(item => item.category)))
  return ['全部', ...categories]
})

const filteredLinks = computed(() => {
  return siteLinks.filter(item => activeCategory.value === '全部' || item.category === activeCategory.value)
})

const groupedLinks = computed(() => {
  const map = new Map<string, SiteLinkItem[]>()
  for (const item of filteredLinks.value) {
    const list = map.get(item.category) ?? []
    list.push(item)
    map.set(item.category, list)
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, items }))
})

function resolveLogo(logo: string) {
  if (!logo) return ''
  return /^https?:\/\//.test(logo) ? logo : `${baseURL}${logo.replace(/^\//, '')}`
}

function handleLogoError(url: string) {
  failedLogos.value = { ...failedLogos.value, [url]: true }
}
</script>

<style>
/* 常用网站页专属样式：固定边距无 max-w + 纯净分类筛选（不带统计数字）+ 真实品牌 Logo 卡片 */

/* 顶部控制条：分类 Tab 居中排列 */

.sites-tabs {
  background-color: var(--ui-bar-bg);
}

.sites-tab.is-active {
  box-shadow: var(--ui-shadow-control);
}

/* 分组区块：分组标签居中并配两侧柔和淡出细线 */

.sites-group-head::before,
  .sites-group-head::after {
  content: "";
  height: 1px;
  flex: 1;
}

.sites-group-head::before {
  background: linear-gradient(to left, var(--ui-border) 0%, transparent 100%);
}

.sites-group-head::after {
  background: linear-gradient(to right, var(--ui-border) 0%, transparent 100%);
}

.sites-group-pill {
  background-color: var(--ui-bar-bg);
}

/* 自适应多列网格：固定边距无 max-w，宽屏自动增列、窄屏回落 */

.sites-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 285px), 1fr));
}

/* 极简常用网站卡片：只保留 Logo + 网站名称 + 描述，干净耐看 */

.site-card {
  border-color: var(--ui-border);
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill), 0 0 0 5px var(--ui-hover-ring-edge);
}

.site-card:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 32%, var(--ui-border-strong));
  box-shadow: 0 0 0 4px var(--ui-hover-ring-fill-strong), 0 0 0 5px var(--ui-hover-ring-edge-strong);
  transform: translateY(-2px);
}

/* 左侧真实品牌 Logo 容器（44×44px 柔和圆角方框，完整呈现站点图标） */

.site-logo-box {
  border-color: color-mix(in oklab, var(--ui-border) 80%, transparent);
  background-color: var(--ui-bar-bg);
}

.site-card:hover .site-logo-box {
  border-color: color-mix(in srgb, var(--ui-accent) 28%, var(--ui-border));
  background-color: var(--ui-canvas);
  transform: scale(1.03);
}

:root[data-theme="dark"] .site-logo-img.is-invert-dark {
  filter: invert(1) brightness(1.08);
}

/* 右侧内容：站点名称 + 访问次数 + 两行描述 */

.site-name {
  color: var(--ui-ink);
}

.site-card:hover .site-name {
  color: var(--ui-accent-ink);
}

.site-visits {
  color: var(--ui-ink-muted);
  background-color: var(--ui-bar-bg);
}

.site-card:hover .site-visits {
  background-color: var(--ui-accent-soft);
  color: var(--ui-accent-ink);
}

.sites-empty {
  background-color: var(--ui-bar-bg);
}
</style>
