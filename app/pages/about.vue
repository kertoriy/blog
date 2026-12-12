<template>
  <div ref="aboutPageRef" class="about-page relative isolate flex w-full flex-col">
    <!-- 目录随工作区宽度切换形态，编辑器只挂载一次，缩放窗口时保留草稿与光标。 -->
    <ReadingRail v-slot="{ wide }" :label="t('about.toc')" overlay>
      <div :class="wide ? 'flex h-full min-h-0 flex-col gap-4' : 'page-filter-toolbar relative flex items-center justify-between gap-2 px-5 pt-5.5 max-[52rem]:px-3 max-[52rem]:pt-3.5'">
        <div v-if="!wide" ref="tocWrapRef" class="flex min-w-0">
          <button
            type="button"
            class="about-toc-trigger ui-floating-btn min-w-0 shrink gap-2 px-3.5"
            :class="{ 'is-open': tocOpen }"
            :aria-expanded="tocOpen"
            aria-controls="about-toc-menu"
            @click="tocOpen = !tocOpen"
          >
            <ListTree :size="15" class="shrink-0 text-accent-ink" aria-hidden="true" />
            <span>{{ t('common.toc') }}</span>
            <span class="h-3 w-px shrink-0 bg-border-strong/75" aria-hidden="true" />
            <span class="truncate font-semibold text-ink">{{ activeChapter.text }}</span>
          </button>
          <Transition name="about-toc-fade">
            <nav
              v-if="tocOpen"
              id="about-toc-menu"
              class="pointer-events-auto absolute top-full left-5 z-40 mt-2 w-60 max-w-[calc(100%_-_2.5rem)] max-h-[min(30rem,calc(100dvh_-_8rem))] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-canvas/95 p-2 shadow-lg backdrop-blur-md max-[52rem]:left-3"
              :aria-label="t('about.jump')"
            >
              <TocList :items="aboutChapters" :active-id="activeChapterId" :expanded-id="activeChapterId" @select="jumpToChapter" />
            </nav>
          </Transition>
        </div>
        <DevOnly>
          <LocalSourceEditor v-if="canEditSource" page="about" />
        </DevOnly>
        <nav v-if="wide" class="flex min-h-0 flex-col rounded-2xl border border-border bg-(--ui-bar-bg) px-2 py-4" :aria-label="t('about.jump')">
          <div class="mb-3 flex shrink-0 items-center gap-2 px-2 text-sm font-semibold text-ink">
            <ListTree :size="16" class="text-accent-ink" aria-hidden="true" />
            {{ t('about.toc') }}
          </div>
          <div ref="chapterList" class="min-h-0 overflow-y-auto overscroll-contain">
            <TocList :items="aboutChapters" :active-id="activeChapterId" :expanded-id="activeChapterId" highlight="text" @select="jumpToChapter" />
          </div>
        </nav>
      </div>
    </ReadingRail>

    <!-- Scene 0：关于页沉浸开场（去背景图，自上而下居中对称排布） -->
    <section id="about-intro" class="about-scene about-scene-intro relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" :aria-label="t('about.author')">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-dots absolute inset-0 opacity-65" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">{{ siteConfig.brand.toUpperCase() }}</span>
      </div>

      <div class="about-hero-body relative z-20 mx-auto my-auto flex w-full flex-col items-center gap-4.5 text-center">
        <div class="about-hero-avatar relative mb-1 shrink-0 items-center justify-center p-1 border border-dashed inline-flex size-22 rounded-full">
          <img :src="portraitSrc" :alt="siteConfig.brand" class="block aspect-square size-full rounded-full object-cover object-top" loading="lazy">
          <span class="about-hero-seal absolute -right-0.5 -bottom-0.5 inline-grid place-items-center overflow-hidden rounded-full border-2 border-canvas size-6" aria-hidden="true">
            <img :src="logoSrc" alt="" class="size-full object-cover">
          </span>
        </div>

        <span class="about-hero-eyebrow inline-flex items-center gap-2 px-3.5 py-1 text-xs text-ink-secondary border border-border/75 font-medium backdrop-blur-md rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {{ t('about.intro') }}
        </span>

        <h1 class="about-hero-heading m-0 text-[clamp(34px,4.4cqi,52px)] font-bold leading-[1.15] tracking-[-0.035em] text-ink">{{ about.profile.greeting }}</h1>

        <p class="about-hero-lead m-0 max-w-[46ch] text-[15px] leading-[1.82] text-ink-secondary">{{ about.profile.tagline }}</p>

        <div class="about-hero-metrics flex flex-wrap items-center justify-center gap-6 py-1.5" :aria-label="t('about.info')">
          <div class="about-hero-metric flex items-baseline gap-2">
            <strong class="font-mono text-2xl font-bold leading-none tabular-nums text-ink">{{ about.profile.birthTag }}</strong>
          </div>
        </div>
      </div>
    </section>

    <!-- Scene 1：开发 の 设备（交互式桌面全览 + 实时设备详情 + 8 设备快捷切换） -->
    <section id="about-devices" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-devices-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-dots absolute inset-0 opacity-65" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">DEVICES</span>
      </div>

      <div class="about-devices-stage relative my-auto flex w-full flex-col items-center gap-5">
        <div class="about-devices-header flex flex-col items-center gap-2 text-center">
          <h2 id="about-devices-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.devices.title }}</h2>
          <p v-if="about.sections.devices.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ about.sections.devices.description }}
          </p>
        </div>

        <div class="about-desk-stage grid w-full items-center gap-6">
          <!-- 左侧：可交互研发桌面图 + 设备坐标热点 -->
          <div class="about-desk-canvas relative w-full overflow-hidden rounded-[18px] border border-border/80">
            <img
              :src="resolveAsset(about.deskImage)"
              :alt="t('about.desk', { brand: siteConfig.brand })"
              class="about-desk-photo block size-full object-cover select-none"
              loading="lazy"
            >

            <button
              v-for="item in about.devices"
              :key="item.id"
              type="button"
              class="about-desk-pin absolute flex cursor-pointer items-center justify-center border-0 bg-transparent p-1 outline-none -translate-x-1/2 -translate-y-1/2"
              :class="{ 'is-active': activeDeviceId === item.id }"
              :style="{ left: `${item.deskPos.x}%`, top: `${item.deskPos.y}%` }"
              :aria-label="t('about.view', { name: item.name })"
              :aria-pressed="activeDeviceId === item.id"
              @click="selectDevice(item.id)"
            >
              <span class="about-desk-pin-dot relative inline-grid place-items-center rounded-full border-2 border-white/95 text-white backdrop-blur-sm transition-[background-color,box-shadow] duration-200 ease-out size-7 @max-[560px]/blog-content:size-6">
                <component :is="deviceIconMap[item.icon]" :size="13" :stroke-width="2" aria-hidden="true" />
              </span>
            </button>
          </div>

          <!-- 右侧：当前选中设备的图片与详情卡片 -->
          <div class="about-desk-inspector grid min-w-0 w-full self-stretch rounded-[18px] border border-border/80 bg-canvas p-4 sm:p-5" aria-live="polite">
            <article v-for="item in about.devices" :id="`about-device-${item.id}`" :key="item.id" :data-device-id="item.id" class="about-device-spotlight flex w-full flex-col justify-center gap-3 @max-[840px]/blog-content:items-center @max-[840px]/blog-content:grid @max-[840px]/blog-content:gap-4" :class="{ 'is-active': activeDeviceId === item.id }" :aria-hidden="activeDeviceId !== item.id">
              <div class="about-device-media relative aspect-[16/9] overflow-hidden rounded-[14px] w-full">
                <img :src="resolveAsset(item.image)" :alt="item.name" class="size-full object-contain" loading="lazy">
              </div>

              <div class="about-device-body flex flex-col px-0.5">
                <div class="about-device-title-row flex items-center justify-between gap-2">
                  <h3 class="about-device-name m-0 text-ink">{{ item.name }}</h3>
                  <span class="about-device-role inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-ink-muted">
                    <component :is="deviceIconMap[item.icon]" :size="12" :stroke-width="1.8" aria-hidden="true" />
                    {{ item.role }}
                  </span>
                </div>

                <p class="about-device-desc m-0 text-ink-secondary">{{ item.desc }}</p>
              </div>
            </article>
          </div>
        </div>

        <!-- 底部：极简圆点轮播指示器 + 左右切换箭头 -->
        <div class="about-desk-carousel flex items-center justify-center gap-4 pt-1" role="region" :aria-label="t('about.deviceSwitch')">
          <button
            type="button"
            class="about-carousel-nav inline-grid size-7.5 shrink-0 cursor-pointer place-items-center rounded-full border border-border/80 text-ink-secondary transition-[border-color,background-color,color] duration-150 hover:border-border-strong hover:text-ink"
            :aria-label="t('about.prevDevice')"
            @click="stepDevice(-1)"
          >
            <ChevronLeft :size="15" :stroke-width="2" aria-hidden="true" />
          </button>

          <div class="about-carousel-dots inline-flex items-center gap-1" role="tablist" :aria-label="t('about.dots')">
            <button
              v-for="item in about.devices"
              :key="item.id"
              type="button"
              role="tab"
              class="about-carousel-dot relative inline-flex h-6 cursor-pointer items-center justify-center border-0 bg-transparent px-1 outline-none"
              :class="{ 'is-active': activeDeviceId === item.id }"
              :aria-label="item.name"
              :aria-selected="activeDeviceId === item.id"
              @click="selectDevice(item.id)"
            >
              <span class="about-carousel-dot-pill block h-1.75 rounded-full transition-[width,background-color] duration-200 ease-out" :class="activeDeviceId === item.id ? 'w-5.5' : 'w-1.75'" aria-hidden="true" />
              <span class="about-carousel-dot-tip pointer-events-none absolute bottom-[calc(100%+4px)] left-1/2 bg-canvas px-2 py-0.5 text-[11px] whitespace-nowrap text-ink rounded-full border-border/85" aria-hidden="true">{{ item.shortName }}</span>
            </button>
          </div>

          <button
            type="button"
            class="about-carousel-nav inline-grid size-7.5 shrink-0 cursor-pointer place-items-center rounded-full border border-border/80 text-ink-secondary transition-[border-color,background-color,color] duration-150 hover:border-border-strong hover:text-ink"
            :aria-label="t('about.nextDevice')"
            @click="stepDevice(1)"
          >
            <ChevronRight :size="15" :stroke-width="2" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>

    <!-- Scene 2：喜欢 の 技术（自上而下居中 + 11 项 4+4+3 对称矩阵，数据库拆分独立展示） -->
    <section id="about-tech" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-tech-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">STACK</span>
      </div>

      <div class="about-tech-stage relative z-20 my-auto flex w-full flex-col items-center gap-7">
        <div class="about-devices-header flex flex-col items-center gap-2 text-center">
          <h2 id="about-tech-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.techs.title }}</h2>
          <p v-if="about.sections.techs.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ about.sections.techs.description }}
          </p>
        </div>

        <div class="about-tech-grid flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="(tech, index) in about.techs" :id="`about-tech-${index + 1}`" :key="tech.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
            <span class="about-tech-logo inline-grid shrink-0 place-items-center rounded-[14px] border border-border/80 size-13" aria-hidden="true">
              <img
                :src="resolveAsset(tech.logo)"
                :alt="tech.name"
                loading="lazy"
                class="size-7 object-contain"
                :class="{ 'is-invert-dark': tech.invertDark }"
              >
            </span>
            <div class="about-tech-info flex min-w-0 flex-col items-center gap-0.5">
              <h3 class="about-tech-name m-0 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">{{ tech.name }}</h3>
              <p class="about-tech-note m-0 max-w-[20ch] text-xs leading-[1.55] text-ink-secondary">{{ tech.note }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Scene 3：喜欢 の 工具（Codex / ClaudeCode / Cursor / Antigravity / VsCode） -->
    <section id="about-tools" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-tools-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-dots absolute inset-0 opacity-65" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">TOOLS</span>
      </div>

      <div class="about-tech-stage relative z-20 my-auto flex w-full flex-col items-center gap-7">
        <div class="about-devices-header flex flex-col items-center gap-2 text-center">
          <h2 id="about-tools-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.tools.title }}</h2>
          <p v-if="about.sections.tools.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ about.sections.tools.description }}
          </p>
        </div>

        <div class="about-tech-grid is-tools flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="(tool, index) in about.tools" :id="`about-tool-${index + 1}`" :key="tool.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
            <span class="about-tech-logo inline-grid shrink-0 place-items-center rounded-[14px] border border-border/80 size-13" aria-hidden="true">
              <img
                :src="resolveAsset(tool.logo)"
                :alt="tool.name"
                loading="lazy"
                class="size-7 object-contain"
                :class="{ 'is-invert-dark': tool.invertDark }"
              >
            </span>
            <div class="about-tech-info flex min-w-0 flex-col items-center gap-0.5">
              <h3 class="about-tech-name m-0 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">{{ tool.name }}</h3>
              <p class="about-tech-note m-0 max-w-[20ch] text-xs leading-[1.55] text-ink-secondary">{{ tool.note }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Scene 4：钟爱 の 模型（Claude / Gemini / ChatGPT / DeepSeek） -->
    <section id="about-models" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-models-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">MODELS</span>
      </div>

      <div class="about-tech-stage relative z-20 my-auto flex w-full flex-col items-center gap-7">
        <div class="about-devices-header flex flex-col items-center gap-2 text-center">
          <h2 id="about-models-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.models.title }}</h2>
          <p v-if="about.sections.models.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ about.sections.models.description }}
          </p>
        </div>

        <div class="about-tech-grid is-models flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="(model, index) in about.models" :id="`about-model-${index + 1}`" :key="model.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
            <span class="about-tech-logo inline-grid shrink-0 place-items-center rounded-[14px] border border-border/80 size-13" aria-hidden="true">
              <img
                :src="resolveAsset(model.logo)"
                :alt="model.name"
                loading="lazy"
                class="size-7 object-contain"
                :class="{ 'is-invert-dark': model.invertDark }"
              >
            </span>
            <div class="about-tech-info flex min-w-0 flex-col items-center gap-0.5">
              <h3 class="about-tech-name m-0 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">{{ model.name }}</h3>
              <p class="about-tech-note m-0 max-w-[20ch] text-xs leading-[1.55] text-ink-secondary">{{ model.note }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Scene 5：喜欢 の 游戏（自上而下居中 + 无框场景展陈） -->
    <section id="about-games" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-games-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-dots absolute inset-0 opacity-65" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">GAMES</span>
      </div>

      <div class="about-devices-stage relative my-auto flex w-full flex-col items-center gap-5">
        <div class="about-devices-header flex flex-col items-center gap-2 text-center">
          <h2 id="about-games-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.games.title }}</h2>
          <p v-if="about.sections.games.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ about.sections.games.description }}
          </p>
        </div>

        <div class="about-games-grid w-full grid gap-7">
          <article v-for="(game, index) in about.games" :id="`about-game-${index + 1}`" :key="game.name" class="about-game-item h-full flex-col">
            <div class="about-game-media relative aspect-[16/9] overflow-hidden rounded-[18px] bg-surface w-full">
              <img :src="resolveAsset(game.image)" :alt="game.name" class="size-full object-cover" loading="lazy">
            </div>

            <div class="about-device-body flex flex-col px-0.5">
              <div class="about-device-title-row flex items-center justify-between gap-2">
                <h3 class="about-device-name m-0 text-ink">{{ game.name }}</h3>
                <span class="about-device-role inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-ink-muted">
                  <Gamepad2 :size="12" :stroke-width="1.8" aria-hidden="true" />
                  {{ game.genre }}
                </span>
              </div>
              <p class="about-device-desc m-0 text-ink-secondary">{{ game.desc }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Scene 6：性格 · INTP（左 INTP 逻辑学家小人 + 右极简四行拆解） -->
    <section id="about-personality" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-personality-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-left absolute -top-24 -left-24 size-130 rounded-full" />
        <span class="about-scene-dots absolute inset-0 opacity-65" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">{{ about.personality.mbti }}</span>
      </div>

      <div class="about-intp-stage relative z-20 my-auto grid w-full items-center gap-10">
        <div class="about-intp-mascot-wrap relative flex items-center justify-center">
          <img
            :src="resolveAsset(about.personality.mascot)"
            :alt="t('about.mascot', { type: about.personality.mbti })"
            loading="lazy"
            class="about-intp-mascot w-auto select-none object-contain h-[clamp(290px,42dvh,370px)] @max-[760px]/blog-content:h-60"
          >
        </div>

        <div class="about-intp-content flex min-w-0 flex-col gap-4">
          <div class="about-intp-title-row flex flex-wrap items-center gap-3">
            <h2 id="about-personality-title" class="about-mbti-big m-0 font-mono text-[clamp(48px,5.6cqi,72px)] font-extrabold leading-[0.95] tracking-[-0.04em]">{{ about.personality.mbti }}</h2>
            <span class="about-mbti-archetype inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold text-accent-ink">{{ about.personality.archetype }}</span>
          </div>

          <p class="about-intp-summary m-0 text-[13.5px] leading-[1.72] text-ink-secondary">{{ about.personality.summary }}</p>

          <ul class="about-intp-list m-0 mt-1 flex list-none flex-col p-0">
            <li v-for="dim in about.personality.dimensions" :key="dim.letter" class="about-intp-row flex items-center gap-3.5 border-t border-dashed border-border py-3.5 last:border-b @max-[560px]/blog-content:flex-wrap">
              <span class="about-intp-letter inline-grid size-7 shrink-0 place-items-center font-mono text-[13px] text-accent-ink rounded-lg border border-dashed font-bold">{{ dim.letter }}</span>
              <span class="about-intp-title shrink-0 text-[13.5px] font-semibold text-ink">{{ dim.title }}</span>
              <span class="about-intp-desc min-w-0 flex-1 text-[12.5px] leading-[1.6] text-ink-secondary">{{ dim.desc }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Scene 7：成就 & 未来（极简居中「咸鱼中」留白状态） -->
    <section id="about-future" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-future-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">CHILLING</span>
      </div>

      <div class="about-chill-stage relative z-20 my-auto flex w-full flex-col items-center gap-4 text-center">
        <span class="about-hero-eyebrow inline-flex items-center gap-2 px-3.5 py-1 text-xs text-ink-secondary border border-border/75 font-medium backdrop-blur-md rounded-full">
          <i class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {{ about.futureStatus.badge }}
        </span>
        <h2 id="about-future-title" class="about-chill-title m-0 text-[clamp(44px,5.8cqi,72px)] font-bold leading-[1.12] tracking-[0.04em] text-ink">{{ about.futureStatus.title }}</h2>
        <p class="about-chill-sub m-0 max-w-[44ch] text-[14.5px] leading-[1.8] text-ink-secondary">{{ about.futureStatus.subtitle }}</p>
      </div>
    </section>

    <!-- Scene 8：联系方式（无卡片纯开放排布，点击任意项直接复制） -->
    <section id="about-social" class="about-scene relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-labelledby="about-social-title">
      <div class="about-scene-bg pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <span class="about-scene-aura is-center absolute top-1/2 left-1/2 h-[min(86dvh,640px)] w-[min(86vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">CONTACT</span>
      </div>

      <div class="about-finale-stage relative z-20 my-auto flex w-full flex-col items-center gap-8 text-center">
        <div class="flex flex-col items-center gap-2.5">
          <h2 id="about-social-title" class="about-finale-heading m-0 text-[clamp(28px,3.6cqi,42px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ about.sections.socials.title }}</h2>
          <p v-if="about.sections.socials.description" class="about-finale-desc m-0 max-w-[48ch] text-sm leading-[1.78] text-ink-secondary">
            {{ about.sections.socials.description }}
          </p>
        </div>

        <div class="about-contact-row flex w-full flex-wrap items-start justify-center gap-x-6 gap-y-6 border-y border-dashed border-border-strong/65 py-7">
          <button
            v-for="item in about.socials"
            :key="item.key"
            type="button"
            class="about-contact-item flex min-w-38.75 flex-1 cursor-pointer flex-col items-center gap-1.5 border-0 bg-transparent px-2 py-1 text-center outline-none"
            :class="{ 'is-copied': copiedSocial === item.key }"
            @click="copySocialValue(item.key, item.handle)"
          >
            <span class="about-contact-icon mb-1 inline-grid place-items-center text-ink-secondary rounded-[14px] border transition-[border-color,background-color] duration-150 size-13" aria-hidden="true">
              <img
                v-if="item.logo"
                :src="resolveAsset(item.logo)"
                :alt="item.name"
                loading="lazy"
                class="size-6.5 object-contain"
                :class="{ 'is-invert-dark': item.invertDark }"
              >
              <component
                :is="socialIconMap[item.icon || 'mail']"
                v-else
                :size="22"
                :stroke-width="1.8"
              />
            </span>

            <span class="about-contact-name text-[14px] font-semibold text-ink">{{ item.name }}</span>
            <span class="about-contact-handle font-mono text-[12.5px] text-ink-secondary break-all">{{ item.handle }}</span>
            <span class="about-contact-state mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium transition-colors duration-150">
              <Check v-if="copiedSocial === item.key" :size="11.5" aria-hidden="true" />
              <Copy v-else :size="11.5" aria-hidden="true" />
              <span>{{ copiedSocial === item.key ? t('common.copied') : t('common.clickCopy') }}</span>
            </span>
          </button>
          <a
            v-if="siteGitHubLink"
            :href="siteGitHubLink.href"
            class="about-contact-item border-0 bg-transparent outline-none no-underline focus-visible:outline-2 focus-visible:outline-offset-2 flex min-w-38.75 flex-1 cursor-pointer flex-col items-center gap-1.5 px-2 py-1 text-center"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="about-contact-icon mb-1 inline-grid place-items-center text-ink-secondary rounded-[14px] border transition-[border-color,background-color] duration-150 size-13" aria-hidden="true">
              <img :src="resolveAsset('sites/github.svg')" class="is-invert-dark size-6.5 object-contain" alt="" loading="lazy">
            </span>
            <span class="about-contact-name text-[14px] font-semibold text-ink">GitHub</span>
            <span class="about-contact-handle font-mono text-[12.5px] text-ink-secondary break-all">{{ siteGitHubLink.label }}</span>
            <span class="about-contact-state mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium transition-colors duration-150">
              <ArrowUpRight :size="11.5" aria-hidden="true" />
              <span>{{ t('about.github') }}</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { TocEntry } from '~/utils/toc'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gamepad2,
  Globe2,
  Headphones,
  Keyboard,
  Laptop,
  ListTree,
  Mail,
  MessageCircle,
  Mic,
  Monitor,
  Mouse,
  Server,
  Smartphone,
  Tv
} from 'lucide-vue-next'
import { resolveSiteHeroImage } from '~/utils/content'

const { t } = useI18n()
const canEditSource = useLocalArticleAccess()
// 正文和目录始终读取当前站点语言的已保存配置，切换源码文件仅影响编辑器。
const { siteConfig, siteGitHubLink, about } = useBlogContent()

const baseURL = useRuntimeConfig().app.baseURL

const aboutPageRef = ref<HTMLElement | null>(null)
const tocWrapRef = ref<HTMLElement | null>(null)
const chapterList = useTemplateRef<HTMLElement>('chapterList')
const tocOpen = ref(false)
const activeChapterId = ref('about-intro')

// 子目录引用页面已有的卡片。目录与卡片使用当前语言的配置和排列顺序。
function cardEntries(prefix: string, items: readonly { name: string }[]): TocEntry[] {
  return items.map((item, index) => ({ id: `about-${prefix}-${index + 1}`, text: item.name }))
}

const aboutChapters = computed(() => [
  { id: 'about-intro', text: t('about.profile') },
  {
    id: 'about-devices', text: about.value.sections.devices.title,
    children: about.value.devices.map(item => ({ id: `about-device-${item.id}`, text: item.shortName || item.name }))
  },
  { id: 'about-tech', text: about.value.sections.techs.title, children: cardEntries('tech', about.value.techs) },
  { id: 'about-tools', text: about.value.sections.tools.title, children: cardEntries('tool', about.value.tools) },
  { id: 'about-models', text: about.value.sections.models.title, children: cardEntries('model', about.value.models) },
  { id: 'about-games', text: about.value.sections.games.title, children: cardEntries('game', about.value.games) },
  { id: 'about-personality', text: t('about.personality', { type: about.value.personality.mbti }) },
  { id: 'about-future', text: about.value.futureStatus.badge || t('about.future') },
  { id: 'about-social', text: about.value.sections.socials.title }
])

const activeChapter = computed(() =>
  aboutChapters.value.find(item => item.id === activeChapterId.value) ?? aboutChapters.value[0]!
)

// 等子目录展开后再校正右栏滚动位置。只移动目录，避免打断正文正在进行的平滑跳转。
watch([chapterList, activeChapterId], ([list]) => {
  if (!list) return
  tocOpen.value = false
  const row = list.querySelector('[aria-current="location"]')?.getBoundingClientRect()
  if (!row) return
  const bounds = list.getBoundingClientRect()
  if (row.top < bounds.top) list.scrollTop += row.top - bounds.top
  else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom
}, { flush: 'post' })

const copiedSocial = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let sectionObserver: IntersectionObserver | undefined

const deviceIconMap: Record<string, Component> = {
  laptop: Laptop,
  server: Server,
  monitor: Monitor,
  keyboard: Keyboard,
  mouse: Mouse,
  gamepad: Gamepad2,
  mic: Mic,
  headphones: Headphones,
  smartphone: Smartphone
}

const activeDeviceId = ref(about.value.devices[0]?.id ?? '')

// 切换站点语言后，原来的设备热点失效时切到新列表的第一项。
watch(() => about.value.devices, devices => {
  if (!devices.some(item => item.id === activeDeviceId.value)) activeDeviceId.value = devices[0]?.id ?? ''
})

function selectDevice(id: string) {
  activeDeviceId.value = id
}

function stepDevice(delta: number) {
  const total = about.value.devices.length
  if (!total) return
  const currentIndex = about.value.devices.findIndex(item => item.id === activeDeviceId.value)
  const nextIndex = ((currentIndex >= 0 ? currentIndex : 0) + delta + total) % total
  const target = about.value.devices[nextIndex]
  if (target) selectDevice(target.id)
}

const socialIconMap: Record<string, Component> = {
  mail: Mail,
  message: MessageCircle,
  tv: Tv,
  globe: Globe2
}

const portraitSrc = computed(() => {
  const portrait = about.value.profile.portrait?.trim()
  return portrait ? resolveAsset(portrait) : resolveSiteHeroImage(baseURL, siteConfig.value)
})
const logoSrc = computed(() => `${baseURL}logo.svg`)

function resolveAsset(path: string) {
  return /^https?:\/\//.test(path) ? path : `${baseURL}${path.replace(/^\//, '')}`
}

async function jumpToChapter(id: string) {
  tocOpen.value = false
  const target = document.getElementById(id)
  const chapter = target?.closest<HTMLElement>('.about-scene')
  if (!target || !chapter) return
  activeChapterId.value = chapter.id
  // 设备卡片共用一个展示区域，须先切换轮播，再定位到可见的卡片。
  if (target.dataset.deviceId) {
    selectDevice(target.dataset.deviceId)
    await nextTick()
  }
  target.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: target === chapter ? 'start' : 'center'
  })
}

function handleDocumentClick(event: MouseEvent) {
  if (!tocOpen.value) return
  const target = event.target as Node | null
  if (target && tocWrapRef.value && !tocWrapRef.value.contains(target)) {
    tocOpen.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && tocOpen.value) {
    tocOpen.value = false
  }
}

async function copySocialValue(key: string, value: string) {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(value)
    copiedSocial.value = key
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      if (copiedSocial.value === key) copiedSocial.value = null
    }, 1800)
  }
  catch {
    // 忽略剪贴板权限拒绝
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  window.addEventListener('keydown', handleKeydown)

  const pageEl = aboutPageRef.value
  if (pageEl && 'IntersectionObserver' in window) {
    // 观察视口中部的阅读位置，移动端的长章节也能成为当前章节。
    sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            activeChapterId.value = entry.target.id
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px' }
    )
    pageEl.querySelectorAll<HTMLElement>('.about-scene[id]').forEach(sec => sectionObserver?.observe(sec))
  }
})

onDeactivated(() => { tocOpen.value = false })

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  sectionObserver?.disconnect()
  document.removeEventListener('click', handleDocumentClick)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style>
/* 「关于我」沉浸式全屏章节样式：每部分独占一屏 + 巨幅背景水印 + 氛围光晕 + 差异化杂志级构图 */

/* 目录沿用文章页的比例，给源码操作留出最小宽度。切换模式时正文宽度保持不变。 */
.blog-workspace:has(.about-page) {
  --source-width: clamp(22rem, 30%, 28rem);
}

.blog-sheet:has(.about-page) {
  scroll-behavior: smooth;
  scroll-snap-type: y proximity;
}

.blog-content:has(.about-page) {
  padding: 0;
}

.about-page {
  --about-screen-h: calc(100dvh - 58px);
}

/* 每一章节至少占满一个完整视口，不硬锁 height 避免窄屏内容裁切与跳动 */

.about-scene {
  min-height: var(--about-screen-h);
  scroll-snap-align: start;
}

/* 窄屏目录悬浮在封面上方，不改变章节高度和吸附位置。 */

.about-toc-trigger.is-open {
  border-color: color-mix(in srgb, var(--ui-accent) 42%, var(--ui-border-strong));
  color: var(--ui-ink);
}

.about-toc-fade-enter-active,
  .about-toc-fade-leave-active {
  transition: opacity 150ms ease, transform 150ms ease;
}

.about-toc-fade-enter-from,
  .about-toc-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.about-scene + .about-scene {
  border-top: 1px dashed color-mix(in srgb, var(--ui-border) 75%, transparent);
}

/* 全幅氛围背景层：柔光 + 巨幅低透明排版水印 */

.about-scene-watermark {
  color: color-mix(in srgb, var(--ui-ink) 3.4%, transparent);
}

.about-scene-aura.is-hero {
  top: 50%;
  right: -4rem;
  height: min(92dvh, 720px);
  width: min(70vw, 720px);
  translate: 0 -50%;
  background: radial-gradient(
      circle at 52% 48%,
      color-mix(in srgb, var(--ui-accent) 20%, transparent) 0%,
      color-mix(in srgb, var(--ui-accent) 7%, transparent) 45%,
      transparent 72%
    );
}

.about-scene-aura.is-left {
  background: radial-gradient(circle, color-mix(in srgb, var(--ui-accent) 13%, transparent) 0%, transparent 68%);
}

.about-scene-aura.is-right {
  right: -6rem;
  bottom: -6rem;
  height: 35rem;
  width: 35rem;
  background: radial-gradient(circle, color-mix(in srgb, var(--ui-accent) 14%, transparent) 0%, transparent 68%);
}

.about-scene-aura.is-center {
  background: radial-gradient(circle, color-mix(in srgb, var(--ui-accent) 13%, transparent) 0%, transparent 66%);
}

/* 设备屏淡雅蓝图点阵肌理 */

.about-scene-dots {
  background-image: radial-gradient(color-mix(in srgb, var(--ui-ink) 9%, transparent) 1px, transparent 1px);
  background-size: 24px 24px;
  -webkit-mask-image: radial-gradient(ellipse 75% 75% at 62% 50%, #000 35%, transparent 100%);
  mask-image: radial-gradient(ellipse 75% 75% at 62% 50%, #000 35%, transparent 100%);
}

/* =========================================================
Scene 0：关于页沉浸开场（去背景图，自上而下居中对称排布）
========================================================= */

.about-hero-avatar {
  border-color: color-mix(in srgb, var(--ui-accent) 48%, var(--ui-border-strong));
  background-color: var(--ui-canvas);
  box-shadow: 0 0 0 5px var(--ui-hover-ring-fill);
}

.about-hero-eyebrow {
  background-color: color-mix(in srgb, var(--ui-bar-bg) 86%, transparent);
}

/* 居中开放式数字统计行（无厚重卡片，纯细线分割） */

.about-hero-metric + .about-hero-metric {
  border-left-style: solid;
  border-left-width: 1px;
  border-style: dashed;
  border-color: color-mix(in oklab, var(--ui-border-strong) 75%, transparent);
  padding-left: 1.5rem;
}

.about-hero-metric span {
  font-size: 0.75rem;
  line-height: 1rem;
  color: var(--ui-ink-muted);
}

/* =========================================================
Scene 1：01 开发 の 设备（交互式研发桌面图 + 选中设备棚拍详览 + 快捷切换栏）
========================================================= */

/* 桌面主舞台：左交互桌面全览 + 右开放式设备焦点详情 */

.about-desk-stage {
  grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
}

.about-desk-canvas {
  aspect-ratio: 1376 / 768;
  box-shadow: var(--ui-shadow-sheet);
}

.about-desk-photo {
  transition: filter 220ms ease;
}

:root[data-theme="dark"] .about-desk-photo {
  filter: brightness(0.9) contrast(1.03);
}

/* 桌面设备交互热点标记 */

.about-desk-pin {
  z-index: 10;
}

.about-desk-pin:hover {
  z-index: 25;
}

.about-desk-pin.is-active {
  z-index: 30;
}

.about-desk-pin-dot {
  background-color: color-mix(in oklab, var(--color-neutral-900, oklch(20.5% 0 none)) 78%, transparent);
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.28);
}

.about-desk-pin:hover .about-desk-pin-dot {
  background-color: var(--ui-accent);
}

.about-desk-pin.is-active .about-desk-pin-dot {
  background-color: var(--ui-accent);
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.24);
}

/* 设备详情卡片与桌面图片使用一致的柔和阴影。 */

.about-desk-inspector {
  box-shadow: var(--ui-shadow-sheet);
}

.about-device-media {
  background-color: #fff;
}

:root:not([data-theme="dark"]) .about-device-media {
  background-color: transparent;
}

:root:not([data-theme="dark"]) .about-device-media img {
  mix-blend-mode: multiply;
}

:root[data-theme="dark"] .about-device-media {
  background-color: #ffffff;
  padding: 0.375rem;
}

:root[data-theme="dark"] .about-device-media img {
  filter: brightness(0.96) contrast(1.02);
}

.about-device-body {
  gap: 0.625rem;
}

.about-device-name {
  font-size: 16.5px;
  line-height: var(--leading-snug, 1.375);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.about-device-desc {
  font-size: 13px;
  line-height: 1.78;
}

/* 所有设备叠放在同一网格中，按最长内容预留高度，切换时卡片不会跳动。 */
.about-device-spotlight {
  grid-area: 1 / 1;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms ease, visibility 150ms ease;
}

.about-device-spotlight.is-active {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
}

/* 底部：极简圆点轮播指示器 + 左右切换箭头 */

.about-carousel-nav {
  background-color: var(--ui-bar-bg);
}

.about-carousel-dot-pill {
  background-color: color-mix(in srgb, var(--ui-ink-muted) 38%, transparent);
}

.about-carousel-dot:hover .about-carousel-dot-pill {
  background-color: color-mix(in srgb, var(--ui-accent) 62%, var(--ui-ink-muted));
}

.about-carousel-dot.is-active .about-carousel-dot-pill {
  background-color: var(--ui-accent);
}

.about-carousel-dot-tip {
  translate: -50% 0;
  border-style: solid;
  border-width: 1px;
  font-weight: 500;
  opacity: 0%;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  transition-property: opacity,transform;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
  transform: translate(-50%, 3px);
}

.about-carousel-dot:hover .about-carousel-dot-tip,
  .about-carousel-dot:focus-visible .about-carousel-dot-tip {
  opacity: 1;
  transform: translate(-50%, 0);
}

/* =========================================================
Scene 2/3/4：喜欢 の 技术 / 喜欢 の 工具 / 钟爱 の 模型（上下居中对称矩阵）
========================================================= */

/* 居中弹性排布：11 项自动 4+4+3 居中，5 项自动 3+2 居中，4 项单行 4 列居中 */

.about-tech-item {
  width: calc((100% - 72px) / 4);
  min-width: 11.25rem;
}

.about-tech-grid.is-tools .about-tech-item {
  width: calc((100% - 48px) / 3);
  min-width: 12.5rem;
}

.about-tech-grid.is-models .about-tech-item {
  width: calc((100% - 72px) / 4);
  min-width: 11.875rem;
}

.about-tech-logo {
  background-color: var(--ui-bar-bg);
}

:root[data-theme="dark"] .about-tech-logo img.is-invert-dark {
  filter: invert(1) brightness(1.08);
}

/* =========================================================
Scene 5：喜欢 の 游戏（单游戏横向大屏展陈，多游戏自动双列）
========================================================= */

.about-games-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.about-games-grid:has(> :only-child) {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}

.about-game-item {
  display: flex;
  gap: 0.875rem;
}

.about-games-grid:has(> :only-child) .about-game-item {
  display: grid;
  align-items: center;
  gap: 2rem;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
}

.about-game-media {
  box-shadow: var(--ui-shadow-sheet);
}

.about-games-grid:has(> :only-child) .about-device-body {
  gap: 0.75rem;
}

.about-games-grid:has(> :only-child) .about-device-name {
  font-size: 22px;
  font-weight: 700;
}

.about-games-grid:has(> :only-child) .about-device-desc {
  font-size: 13.5px;
  line-height: 1.82;
}

/* =========================================================
Scene 6：性格 · INTP（左透明抠图 INTP 逻辑学家小人 + 右极简四行虚线拆解）
========================================================= */

.about-intp-stage {
  grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
}

.about-intp-mascot {
  filter: drop-shadow(0 18px 28px color-mix(in srgb, var(--ui-accent) 16%, transparent));
}

.about-mbti-big {
  background: linear-gradient(135deg, var(--ui-ink) 18%, var(--ui-accent) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.about-mbti-archetype {
  background-color: var(--ui-accent-soft);
}

.about-intp-letter {
  border-color: color-mix(in srgb, var(--ui-accent) 42%, transparent);
  background-color: var(--ui-accent-soft);
}

/* =========================================================
Scene 7：成就 & 未来（极简居中「咸鱼中」）
========================================================= */

/* =========================================================
Scene 8：联系方式（无卡片纯开放 5 项居中横排，点击即复制）
========================================================= */

.about-contact-icon {
  border-color: color-mix(in oklab, var(--ui-border) 80%, transparent);
  background-color: var(--ui-bar-bg);
}

.about-contact-item:hover .about-contact-icon,
  .about-contact-item.is-copied .about-contact-icon {
  border-color: color-mix(in srgb, var(--ui-accent) 40%, var(--ui-border-strong));
  background-color: var(--ui-canvas);
}

:root[data-theme="dark"] .about-contact-icon img.is-invert-dark {
  filter: invert(1) brightness(1.08);
}

.about-contact-state {
  color: var(--ui-ink-muted);
}

.about-contact-item:hover .about-contact-state,
  .about-contact-item.is-copied .about-contact-state {
  color: var(--ui-accent-ink);
}

/* 响应式适配：桌面端收起/展开侧栏不触发列数突变，仅真正窄屏时平滑回落 */

@media (width < 52rem) {
  .blog-sheet:has(.about-page) {
    scroll-snap-type: none;
  }
  .about-scene {
    min-height: auto;
    /* 手机端跳转章节时为全站顶栏和悬浮目录分别留位，避免挡住标题或头像。 */
    scroll-margin-top: 52px;
    padding-top: 4rem;
  }
}

@container blog-content (width < 840px) {
  .about-desk-stage {
    grid-template-columns: 1fr;
  }
  .about-device-spotlight {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  }
}

@container blog-content (width < 760px) {
  .about-intp-stage,
    .about-games-grid:has(> :only-child) .about-game-item {
    grid-template-columns: 1fr;
  }
  .about-tech-item,
    .about-tech-grid.is-tools .about-tech-item,
    .about-tech-grid.is-models .about-tech-item {
    width: calc((100% - 24px) / 2);
  }
}

@container blog-content (width < 560px) {
  .about-device-spotlight {
    grid-template-columns: 1fr;
  }
  .about-games-grid {
    grid-template-columns: repeat(1, minmax(0, 1fr));
  }
  .about-tech-item,
    .about-tech-grid.is-tools .about-tech-item,
    .about-tech-grid.is-models .about-tech-item {
    width: 100%;
  }
}
</style>
