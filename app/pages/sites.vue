<template>
  <div class="sites-page flex w-full flex-col py-1">
    <h1 class="sr-only">{{ t('nav.sites') }}</h1>
    <ReadingRail :label="t('nav.sites')">
      <template #actions="{ wide }">
        <PageToolbar source-page="sites" :wide="wide" :filter-key="activeCategory">
          <PageFilterSelect v-model="activeCategory" :label="t('sites.filter')" :options="categoryOptions" />
        </PageToolbar>
      </template>
      <ReadingStats
        :title="t('readingStats.sites')" :label="t('readingStats.bookmarks')"
        :summary="t('count.sites', siteLinks.length)" :total="activeCategory !== '全部' ? siteLinks.length : undefined"
        :distribution="t('readingStats.byCategory')" :groups="categoryCounts"
      />
    </ReadingRail>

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
            class="site-card relative flex items-center gap-3.5 px-4 py-3.5 no-underline rounded-card border transition-[border-color,box-shadow] duration-200 ease-out bg-canvas"
          >
            <!-- 左侧真实品牌 Logo（支持本地 SVG 或在线图标 URL，失败回退首字母） -->
            <span class="site-logo-box inline-grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border transition-[border-color,background-color,transform] duration-200" aria-hidden="true">
              <img
                v-if="item.logo && !failedLogos[item.logo]"
                :src="resolveLogo(item.logo)"
                :alt="item.title"
                loading="lazy"
                class="site-logo-img size-6.5 object-contain"
                :class="{ 'is-invert-dark': item.invertDark }"
                @error="handleLogoError(item.logo)"
              >
              <span v-else class="site-logo-fallback text-[15px] font-bold tracking-tight text-accent-ink">
                {{ item.title.slice(0, 1).toUpperCase() }}
              </span>
            </span>

            <div class="site-content flex min-w-0 flex-1 flex-col gap-1">
              <h3 class="site-name m-0 min-w-0 truncate text-sm font-semibold leading-[1.3] tracking-[-0.01em] transition-colors duration-150">{{ item.title }}</h3>
              <p v-if="item.desc" class="site-desc m-0 line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.58] text-ink-secondary">{{ item.desc }}</p>
            </div>
          </a>
        </div>
      </section>
    </div>

    <!-- 无数据空状态 -->
    <div v-else class="sites-empty flex flex-col items-center justify-center rounded-card border border-dashed border-border py-14 text-center">
      <p class="m-0 text-sm font-medium text-ink">{{ t('sites.empty') }}</p>
      <p class="mt-1 mb-0 text-xs text-ink-muted">{{ t('sites.emptyHint') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SiteLinkItem } from '~/utils/content'

const { t } = useI18n()
// 列表、分类与统计都使用当前阅读语言的已保存配置，切换源码文件只改变编辑目标。
const { siteLinks } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL
const activeCategory = ref('全部')
const failedLogos = ref<Record<string, boolean>>({})

// 先按配置顺序分组，菜单展示全部分类，卡片和图表只展示筛选命中的组。
const categories = computed(() => {
  const map = new Map<string, SiteLinkItem[]>()
  for (const item of siteLinks.value) {
    const category = item.category || t('sites.uncategorized')
    const list = map.get(category) ?? []
    list.push(item)
    map.set(category, list)
  }
  return Array.from(map, ([category, items], index) => ({ category, items, color: readingGroupColor(index) }))
})

const categoryOptions = computed(() => [
  { value: '全部', name: t('common.all') },
  ...categories.value.map(({ category }) => ({ value: category, name: category }))
])

// 站点切换语言或配置更新后，原分类可能已不存在，回到全部网站。
watch(categoryOptions, options => {
  if (!options.some(option => option.value === activeCategory.value)) activeCategory.value = '全部'
})

const groupedLinks = computed(() => categories.value.filter(group =>
  activeCategory.value === '全部' || group.category === activeCategory.value))
const categoryCounts = computed(() => groupedLinks.value.map(({ category, items, color }) => ({
  name: category, count: items.length, color
})))

function resolveLogo(logo: string) {
  if (!logo) return ''
  return /^https?:\/\//.test(logo) ? logo : `${baseURL}${logo.replace(/^\//, '')}`
}

function handleLogoError(url: string) {
  failedLogos.value = { ...failedLogos.value, [url]: true }
}
</script>

<style>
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

.site-name {
  color: var(--ui-ink);
}

.site-card:hover .site-name {
  color: var(--ui-accent-ink);
}

.sites-empty {
  background-color: var(--ui-bar-bg);
}
</style>
