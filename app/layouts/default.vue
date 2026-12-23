<template>
  <div class="blog-shell" :class="{ 'is-collapsed': sidebarCollapsed }">
    <a href="#blog-main" class="blog-skip fixed z-50">{{ t("shell.skip") }}</a>

    <aside class="blog-panel blog-rail">
      <BlogSidebar
        :theme="theme"
        :collapsed="sidebarCollapsed"
        @set-theme="setTheme"
        @collapse="sidebarCollapsed = true"
        @expand="sidebarCollapsed = false"
      />
    </aside>

    <div class="blog-workspace" :style="workspaceStyle">
      <BlogHeader ref="header" :menu-open="menuOpen" @open-menu="openMenu" />

      <BlogScrollRail />

      <!-- 常驻宿主先于正文挂载，阅读筛选可在宽窄屏间移动，并保留同一个页面实例。 -->
      <div id="blog-reading-rail" class="contents" />

      <div
        ref="sheet"
        class="blog-panel blog-sheet min-w-0 min-h-0"
        :class="{ 'is-dragging': isDragging }"
        @scroll.passive="syncScrollbar"
      >
        <div
          class="blog-sheet-spinner-anchor sticky z-40 overflow-visible pointer-events-none"
        >
          <Transition name="loader-fade">
            <div
              v-if="contentLoading"
              class="blog-sheet-spinner-overlay grid w-full place-items-center"
              role="status"
              :aria-label="t('shell.loadingContent')"
            >
              <span class="app-loader-ring rounded-full" aria-hidden="true" />
            </div>
          </Transition>
        </div>

        <main
          id="blog-main"
          ref="contentEl"
          tabindex="-1"
          class="blog-content w-full"
        >
          <slot />
        </main>
      </div>

      <!-- 编辑工具条挂在内容卡片的独立浮层中，正文滚动时保持可用。 -->
      <div
        id="blog-sheet-overlay"
        class="blog-sheet-overlay-host min-w-0 min-h-0 overflow-hidden pointer-events-none"
      />
    </div>

    <dialog
      id="blog-drawer"
      ref="drawer"
      class="blog-drawer"
      :aria-label="t('shell.sidebar')"
      @click.self="closeMenu"
      @close="menuOpen = false"
    >
      <BlogSidebar
        :theme="theme"
        mobile
        @set-theme="setTheme"
        @navigate="closeMenu"
        @close="closeMenu"
      />
    </dialog>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { useBlogScroll } from "../composables/useBlogScroll";
import { useContentLoading } from "../composables/useContentLoading";
import { useLayoutI18n } from "../composables/useLayoutI18n";
import { useLayoutRoute } from "../composables/useLayoutRoute";
import { usePageRailWidth } from "../composables/usePageRailWidth";
import { useTheme } from "../composables/useTheme";
import { sheetPagePath } from "../utils/sheetScroll";

const { t } = useLayoutI18n();
const { width: pageRailWidth } = usePageRailWidth();
const route = useLayoutRoute();
const { theme, setTheme } = useTheme();
const { contentLoading } = useContentLoading();

const sheet = useTemplateRef<HTMLDivElement>("sheet");
const contentEl = useTemplateRef<HTMLElement>("contentEl");
const { isDragging, syncScrollbar } = useBlogScroll(sheet, contentEl);

const workspaceStyle = computed(() => ({
  "--source-width": pageRailWidth.value,
}));

// ==================== 侧边栏 ====================

const sidebarCollapsed = ref(false);

// ==================== 移动端菜单 ====================

const drawer = useTemplateRef<HTMLDialogElement>("drawer");
const header = useTemplateRef<{ focusMenuTrigger: () => void }>("header");
const menuOpen = ref(false);
let mobileScreen: MediaQueryList | undefined;

function openMenu() {
  if (!drawer.value || drawer.value.open) return;
  header.value?.focusMenuTrigger();
  drawer.value.showModal();
  menuOpen.value = true;
}

function closeMenu() {
  drawer.value?.close();
  menuOpen.value = false;
}

function handleResize(event: MediaQueryListEvent) {
  if (!event.matches) closeMenu();
}

watch([() => sheetPagePath(route), () => route.params.slug], () => {
  closeMenu();
});

onMounted(() => {
  mobileScreen = window.matchMedia("(width < 52rem)");
  mobileScreen.addEventListener("change", handleResize);
});

onBeforeUnmount(() => {
  mobileScreen?.removeEventListener("change", handleResize);
});
</script>

<style scoped>
@reference "../assets/css/main.css";

.blog-skip {
  inset: 10px auto auto 10px;
  padding: 7px 12px;
  border: 1px solid var(--ui-border);
  border-radius: 10px;
  color: var(--ui-ink);
  background: var(--ui-canvas);
  box-shadow: var(--ui-shadow-float);
  transform: translateY(calc(-100% - 16px));
}

.blog-skip:focus {
  transform: none;
}

.blog-sheet {
  grid-column: 1;
  grid-row: 2;
  overflow-y: auto;
  scrollbar-width: none;
}

.blog-sheet-overlay-host {
  grid-column: 1;
  grid-row: 2;
  position: relative;
  z-index: 30;
  border-radius: var(--ui-radius-panel);
}

.blog-sheet::-webkit-scrollbar {
  display: none;
}

.blog-sheet.is-dragging {
  scroll-behavior: auto !important;
  user-select: none;
}

.blog-sheet-spinner-anchor {
  top: 0;
  left: 0;
  right: 0;
  height: 0;
}

.blog-sheet-spinner-overlay {
  height: calc(100dvh - 58px);
  background: color-mix(in srgb, var(--ui-canvas) 74%, transparent);
  backdrop-filter: blur(2px);
}

.blog-content {
  min-height: 100%;
  padding: 18px 20px 28px;
  container: blog-content / inline-size;
}

.blog-drawer {
  display: none;
}

@media (width < 52rem) {
  .blog-sheet {
    overflow: visible;
    scrollbar-width: auto;
  }

  .blog-sheet-overlay-host {
    position: fixed;
    inset: 52px 4px 4px 4px;
    z-index: 35;
  }

  .blog-content {
    padding: 14px 12px 24px;
  }

  .blog-drawer[open] {
    display: block;
    position: fixed;
    inset: 4px auto 4px 4px;
    width: min(268px, 84vw);
    height: calc(100dvh - 8px);
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius-panel);
    color: var(--ui-ink);
    background: var(--ui-canvas);
    box-shadow: 0 14px 36px rgb(15 23 42 / 0.14);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .blog-drawer::backdrop {
    background: rgb(15 23 42 / 0.25);
    backdrop-filter: blur(2px);
  }
}
</style>

<style>
/* 抽屉打开时锁住页面滚动，选择器需要作用到 body。 */
@media (width < 52rem) {
  body:has(.blog-drawer[open]) {
    overflow: hidden;
  }
}
</style>
