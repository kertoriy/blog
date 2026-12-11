<template>
  <NuxtRouteAnnouncer />

  <!-- 全屏初始化/整页加载转圈圈遮罩 -->
  <Transition name="loader-fade">
    <div
      v-if="fullScreenLoading"
      class="app-fullscreen-loader fixed inset-0 z-120 grid place-items-center"
      role="status"
      aria-label="页面加载中"
    >
      <span class="app-loader-ring is-lg rounded-full" aria-hidden="true" />
    </div>
  </Transition>

  <NuxtLayout>
    <NuxtPage
      :keepalive="{ max: 10 }"
      :page-key="r => r.path"
      :transition="{ name: 'page-content', mode: 'out-in' }"
    />
  </NuxtLayout>
</template>

<script setup lang="ts">
const { fullScreenLoading } = useAppLoading()

useHead({
  htmlAttrs: { lang: 'zh-CN' },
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
