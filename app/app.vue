<template>
  <NuxtRouteAnnouncer />

  <!-- 全屏初始化/整页加载转圈圈遮罩 -->
  <Transition name="loader-fade">
    <div
      v-if="fullScreenLoading"
      class="app-fullscreen-loader fixed inset-0 z-120 grid place-items-center"
      role="status"
      :aria-label="t('shell.loadingPage')"
    >
      <span class="app-loader-ring is-lg rounded-full" aria-hidden="true" />
    </div>
  </Transition>

  <NuxtLayout>
    <NuxtPage
      :keepalive="{ max: 10, exclude: ['EditArticlePage', 'NewArticlePage'] }"
      :page-key="pageKey"
      :transition="{ name: 'page-content', mode: 'out-in' }"
    />
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { sheetPagePath } from '~/utils/sheetScroll'

const { t, localeCodes } = useI18n()
const routeBaseName = useRouteBaseName()
const { fullScreenLoading } = useAppLoading()
usePageTracking()

function pageKey(route: RouteLocationNormalizedLoaded) {
  // 只在同一次编辑中跨语言保留输入。离开后释放原文和撤销历史，再进入时重新读取文件。
  const name = routeBaseName(route)
  if (name === 'library-edit-slug') return 'edit:' + route.params.slug
  if (name === 'library-new') return 'library-new'
  return sheetPagePath(route)
}

const localeHead = useLocaleHead()
// 结构化数据与 i18n 共用规范网址，避免将筛选参数、章节锚点和本地开发地址当成新页面。
useBlogSeo(() => localeHead.value.link.find(link => link.rel === 'canonical')?.href)
useHead(() => {
  const head = localeHead.value
  // Nuxt 会为地区语言额外生成短代码。页面只声明已注册的完整语言和默认入口，保留规范链接。
  return {
    ...head,
    link: head.link.filter(link => link.rel !== 'alternate' || link.hreflang === 'x-default'
      || localeCodes.value.some(code => code === link.hreflang))
  }
})
useHead({
  script: [
    {
      innerHTML: `(() => {
        try {
          const saved = localStorage.getItem('ker-edit-theme');
          const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
          const root = document.documentElement;
          root.setAttribute('data-theme', theme);
          root.classList.toggle('dark', theme === 'dark');
          root.style.colorScheme = theme;
        } catch {}
      })();`
    }
  ]
})
</script>

<style>
/* 全屏初始化 / 整页加载居中转圈圈 */

.app-fullscreen-loader {
  background: var(--ui-chrome);
}

/* 统一极简圆环转圈动画 */

.app-loader-ring {
  width: 30px;
  height: 30px;
  border: 2.5px solid var(--ui-border-strong);
  border-top-color: var(--ui-accent);
  border-right-color: color-mix(in srgb, var(--ui-accent) 32%, transparent);
  animation: blog-spin 680ms cubic-bezier(0.42, 0.14, 0.58, 0.86) infinite;
}

.app-loader-ring.is-lg {
  width: 38px;
  height: 38px;
  border-width: 3px;
}

@keyframes blog-spin {
  to {
    transform: rotate(360deg);
  }
}

.loader-fade-enter-active,
.loader-fade-leave-active {
  transition: opacity 200ms ease;
}

.loader-fade-enter-from,
.loader-fade-leave-to {
  opacity: 0;
}
</style>
