<template>
  <div ref="aboutPageRef" class="about-page relative flex w-full flex-col">
    <!-- 零占位吸顶章节目录胶囊（随时查看当前章节并一键直达任意一屏） -->
    <div class="about-sticky-toc pointer-events-none sticky top-0 max-[52rem]:top-13 z-30 h-0 w-full overflow-visible" aria-label="关于页面目录">
      <div ref="tocWrapRef" class="about-toc-inner relative flex w-full justify-end px-5 pt-4">
        <button
          type="button"
          class="about-toc-trigger pointer-events-auto inline-flex h-8 cursor-pointer items-center gap-2 px-3.5 text-xs rounded-full border font-medium backdrop-blur-md transition-[border-color,background-color,color] duration-150"
          :class="tocOpen ? 'is-open' : 'border-border/85 text-ink-secondary hover:border-border-strong hover:text-ink'"
          :aria-expanded="tocOpen"
          aria-controls="about-toc-menu"
          @click="tocOpen = !tocOpen"
        >
          <i class="about-toc-dot size-1.5 rounded-full bg-accent" aria-hidden="true" />
          <span class="about-toc-current font-semibold text-ink">{{ activeChapter.label }}</span>
          <span class="about-toc-sep h-3 w-px bg-border-strong/75" aria-hidden="true" />
          <List :size="13.5" :stroke-width="1.9" aria-hidden="true" />
          <span>目录</span>
        </button>

        <Transition name="about-toc-fade">
          <nav
            v-if="tocOpen"
            id="about-toc-menu"
            class="about-toc-popover pointer-events-auto absolute top-13.5 right-5 z-40 flex w-53 flex-col gap-0.5 rounded-2xl border border-border bg-canvas/95 p-2 shadow-lg backdrop-blur-md"
            aria-label="章节跳转"
          >
            <button
              v-for="chapter in aboutChapters"
              :key="chapter.id"
              type="button"
              class="about-toc-item flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 px-2.5 py-1.5 text-left text-[12.5px] transition-colors duration-150"
              :class="activeChapterId === chapter.id ? 'bg-accent-soft font-semibold text-accent-ink' : 'bg-transparent font-medium text-ink-secondary hover:bg-surface hover:text-ink'"
              @click="jumpToChapter(chapter.id)"
            >
              <span class="about-toc-index font-mono text-[11px] tabular-nums opacity-65">{{ chapter.index }}</span>
              <span class="about-toc-label truncate">{{ chapter.label }}</span>
            </button>
          </nav>
        </Transition>
      </div>
    </div>

    <!-- Scene 0：关于页沉浸开场（去背景图，自上而下居中对称排布） -->
    <section id="about-intro" class="about-scene about-scene-intro relative flex w-full flex-col justify-center overflow-x-clip max-[52rem]:gap-6 px-7 py-7 sm:px-10 sm:py-8 max-[52rem]:px-4 max-[52rem]:py-9" aria-label="关于博主">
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
          ABOUT ME · 个人档案
        </span>

        <h1 class="about-hero-heading m-0 text-[clamp(34px,4.4cqi,52px)] font-bold leading-[1.15] tracking-[-0.035em] text-ink">{{ aboutProfile.greeting }}</h1>

        <p class="about-hero-lead m-0 max-w-[46ch] text-[15px] leading-[1.82] text-ink-secondary">{{ aboutProfile.tagline }}</p>

        <div class="about-hero-metrics flex flex-wrap items-center justify-center gap-6 py-1.5" aria-label="个人信息">
          <div class="about-hero-metric flex items-baseline gap-2">
            <strong class="font-mono text-2xl font-bold leading-none tabular-nums text-ink">{{ aboutProfile.birthTag }}</strong>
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
          <h2 id="about-devices-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.devices.title }}</h2>
          <p v-if="aboutSectionCopy.devices.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ aboutSectionCopy.devices.description }}
          </p>
        </div>

        <div class="about-desk-stage grid w-full items-center gap-6">
          <!-- 左侧：可交互研发桌面图 + 设备坐标热点 -->
          <div class="about-desk-canvas relative w-full overflow-hidden rounded-[18px] border border-border/80">
            <img
              :src="resolveAsset(aboutDeskImage)"
              :alt="`${siteConfig.brand} 研发桌面全览`"
              class="about-desk-photo block size-full object-cover select-none"
              loading="lazy"
            >

            <button
              v-for="item in aboutDevices"
              :key="item.id"
              type="button"
              class="about-desk-pin absolute flex cursor-pointer items-center justify-center border-0 bg-transparent p-1 outline-none -translate-x-1/2 -translate-y-1/2"
              :class="[
                { 'is-active': activeDeviceId === item.id },
                getPinAlignClass(item.deskPos.x)
              ]"
              :style="{ left: `${item.deskPos.x}%`, top: `${item.deskPos.y}%` }"
              :aria-label="`查看 ${item.name}`"
              :aria-pressed="activeDeviceId === item.id"
              @click="selectDevice(item.id)"
            >
              <span class="about-desk-pin-dot relative inline-grid place-items-center rounded-full border-2 border-white/95 text-white backdrop-blur-sm transition-[transform,background-color,box-shadow] duration-200 ease-out size-7 @max-[560px]/blog-content:size-6">
                <component :is="deviceIconMap[item.icon]" :size="13" :stroke-width="2" aria-hidden="true" />
              </span>
              <span class="about-desk-pin-label pointer-events-none absolute bg-neutral-950/84 px-2.5 py-0.5 text-[11px] whitespace-nowrap text-white rounded-full border-white/15">{{ item.shortName }}</span>
            </button>
          </div>

          <!-- 右侧：当前选中设备的棚拍图与纯文字描述 -->
          <div class="about-desk-inspector flex min-w-0 w-full flex-col" aria-live="polite">
            <Transition name="about-device-swap" mode="out-in">
              <article v-if="activeDevice" :key="activeDevice.id" class="about-device-spotlight w-full flex-col flex gap-3 @max-[840px]/blog-content:items-center @max-[840px]/blog-content:grid @max-[840px]/blog-content:gap-4">
                <div class="about-device-media relative aspect-[16/9] overflow-hidden rounded-[14px] w-full">
                  <img :src="resolveAsset(activeDevice.image)" :alt="activeDevice.name" class="size-full object-contain" loading="lazy">
                </div>

                <div class="about-device-body flex flex-col px-0.5">
                  <div class="about-device-title-row flex items-center justify-between gap-2">
                    <h3 class="about-device-name m-0 text-ink">{{ activeDevice.name }}</h3>
                    <span class="about-device-role inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-ink-muted">
                      <component :is="deviceIconMap[activeDevice.icon]" :size="12" :stroke-width="1.8" aria-hidden="true" />
                      {{ activeDevice.role }}
                    </span>
                  </div>

                  <p class="about-device-desc m-0 text-ink-secondary">{{ activeDevice.desc }}</p>
                </div>
              </article>
            </Transition>
          </div>
        </div>

        <!-- 底部：极简圆点轮播指示器 + 左右切换箭头 -->
        <div class="about-desk-carousel flex items-center justify-center gap-4 pt-1" role="region" aria-label="切换桌面设备">
          <button
            type="button"
            class="about-carousel-nav inline-grid size-7.5 shrink-0 cursor-pointer place-items-center rounded-full border border-border/80 text-ink-secondary transition-[border-color,background-color,color] duration-150 hover:border-border-strong hover:text-ink"
            aria-label="上一个设备"
            @click="stepDevice(-1)"
          >
            <ChevronLeft :size="15" :stroke-width="2" aria-hidden="true" />
          </button>

          <div class="about-carousel-dots inline-flex items-center gap-1" role="tablist" aria-label="设备切换指示点">
            <button
              v-for="item in aboutDevices"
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
            aria-label="下一个设备"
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
          <h2 id="about-tech-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.techs.title }}</h2>
          <p v-if="aboutSectionCopy.techs.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ aboutSectionCopy.techs.description }}
          </p>
        </div>

        <div class="about-tech-grid flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="tech in aboutTechs" :key="tech.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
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
          <h2 id="about-tools-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.tools.title }}</h2>
          <p v-if="aboutSectionCopy.tools.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ aboutSectionCopy.tools.description }}
          </p>
        </div>

        <div class="about-tech-grid is-tools flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="tool in aboutTools" :key="tool.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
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
          <h2 id="about-models-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.models.title }}</h2>
          <p v-if="aboutSectionCopy.models.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ aboutSectionCopy.models.description }}
          </p>
        </div>

        <div class="about-tech-grid is-models flex flex-wrap items-start justify-center gap-x-6 gap-y-6 w-full">
          <article v-for="model in aboutModels" :key="model.name" class="about-tech-item flex flex-col items-center gap-2 px-2 py-1 text-center">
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
          <h2 id="about-games-title" class="about-editorial-title m-0 text-[clamp(26px,3.2cqi,38px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.games.title }}</h2>
          <p v-if="aboutSectionCopy.games.description" class="about-devices-sub m-0 max-w-[56ch] text-[13.5px] leading-[1.7] text-ink-secondary">
            {{ aboutSectionCopy.games.description }}
          </p>
        </div>

        <div class="about-games-grid w-full grid gap-7">
          <article v-for="game in aboutGames" :key="game.name" class="about-game-item h-full flex-col">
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
        <span class="about-scene-watermark absolute right-6 bottom-2 select-none font-sans text-[clamp(86px,13cqi,172px)] font-extrabold leading-none tracking-[0.06em] whitespace-nowrap">{{ aboutPersonality.mbti }}</span>
      </div>

      <div class="about-intp-stage relative z-20 my-auto grid w-full items-center gap-10">
        <div class="about-intp-mascot-wrap relative flex items-center justify-center">
          <img
            :src="resolveAsset(aboutPersonality.mascot)"
            :alt="`${aboutPersonality.mbti} 角色插图`"
            loading="lazy"
            class="about-intp-mascot w-auto select-none object-contain h-[clamp(290px,42dvh,370px)] @max-[760px]/blog-content:h-60"
          >
        </div>

        <div class="about-intp-content flex min-w-0 flex-col gap-4">
          <div class="about-intp-title-row flex flex-wrap items-center gap-3">
            <h2 id="about-personality-title" class="about-mbti-big m-0 font-mono text-[clamp(48px,5.6cqi,72px)] font-extrabold leading-[0.95] tracking-[-0.04em]">{{ aboutPersonality.mbti }}</h2>
            <span class="about-mbti-archetype inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold text-accent-ink">{{ aboutPersonality.archetype }}</span>
          </div>

          <p class="about-intp-summary m-0 text-[13.5px] leading-[1.72] text-ink-secondary">{{ aboutPersonality.summary }}</p>

          <ul class="about-intp-list m-0 mt-1 flex list-none flex-col p-0">
            <li v-for="dim in aboutPersonality.dimensions" :key="dim.letter" class="about-intp-row flex items-center gap-3.5 border-t border-dashed border-border py-3.5 last:border-b @max-[560px]/blog-content:flex-wrap">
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
          {{ aboutFutureStatus.badge }}
        </span>
        <h2 id="about-future-title" class="about-chill-title m-0 text-[clamp(44px,5.8cqi,72px)] font-bold leading-[1.12] tracking-[0.04em] text-ink">{{ aboutFutureStatus.title }}</h2>
        <p class="about-chill-sub m-0 max-w-[44ch] text-[14.5px] leading-[1.8] text-ink-secondary">{{ aboutFutureStatus.subtitle }}</p>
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
          <h2 id="about-social-title" class="about-finale-heading m-0 text-[clamp(28px,3.6cqi,42px)] font-bold leading-[1.2] tracking-[-0.03em] text-ink">{{ aboutSectionCopy.socials.title }}</h2>
          <p v-if="aboutSectionCopy.socials.description" class="about-finale-desc m-0 max-w-[48ch] text-sm leading-[1.78] text-ink-secondary">
            {{ aboutSectionCopy.socials.description }}
          </p>
        </div>

        <div class="about-contact-row flex w-full flex-wrap items-start justify-center gap-x-6 gap-y-6 border-y border-dashed border-border-strong/65 py-7">
          <button
            v-for="item in aboutSocials"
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
              <span>{{ copiedSocial === item.key ? '已复制' : '点击复制' }}</span>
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
              <span>打开 GitHub</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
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
  List,
  Mail,
  MessageCircle,
  Mic,
  Monitor,
  Mouse,
  Server,
  Smartphone,
  Tv
} from 'lucide-vue-next'
import {
  aboutDeskImage,
  aboutDevices,
  aboutFutureStatus,
  aboutGames,
  aboutModels,
  aboutPersonality,
  aboutProfile,
  aboutSectionCopy,
  aboutSocials,
  aboutTechs,
  aboutTools,
  resolveSiteHeroImage,
  siteConfig,
  siteGitHubLink
} from '~/utils/content'

useSeoMeta({
  title: `关于 · ${siteConfig.name}`,
  description: aboutProfile.seoDescription?.trim() || aboutProfile.tagline
})

const baseURL = useRuntimeConfig().app.baseURL

const aboutPageRef = ref<HTMLElement | null>(null)
const tocWrapRef = ref<HTMLElement | null>(null)
const tocOpen = ref(false)
const activeChapterId = ref('about-intro')

const aboutChapters = [
  { id: 'about-intro', index: '01', label: '个人档案' },
  { id: 'about-devices', index: '02', label: aboutSectionCopy.devices.title },
  { id: 'about-tech', index: '03', label: aboutSectionCopy.techs.title },
  { id: 'about-tools', index: '04', label: aboutSectionCopy.tools.title },
  { id: 'about-models', index: '05', label: aboutSectionCopy.models.title },
  { id: 'about-games', index: '06', label: aboutSectionCopy.games.title },
  { id: 'about-personality', index: '07', label: `性格 · ${aboutPersonality.mbti}` },
  { id: 'about-future', index: '08', label: aboutFutureStatus.badge || '成就 & 未来' },
  { id: 'about-social', index: '09', label: aboutSectionCopy.socials.title }
] as const

const activeChapter = computed(() =>
  aboutChapters.find(item => item.id === activeChapterId.value) ?? aboutChapters[0]
)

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

const activeDeviceId = ref(aboutDevices[0]?.id ?? '')

const activeDevice = computed(() =>
  aboutDevices.find(item => item.id === activeDeviceId.value) ?? aboutDevices[0]
)

function selectDevice(id: string) {
  activeDeviceId.value = id
}

function stepDevice(delta: number) {
  const total = aboutDevices.length
  if (!total) return
  const currentIndex = aboutDevices.findIndex(item => item.id === activeDeviceId.value)
  const nextIndex = ((currentIndex >= 0 ? currentIndex : 0) + delta + total) % total
  const target = aboutDevices[nextIndex]
  if (target) selectDevice(target.id)
}

function getPinAlignClass(x: number) {
  if (x < 20) return 'is-left'
  if (x > 82) return 'is-right'
  return ''
}

const socialIconMap: Record<string, Component> = {
  mail: Mail,
  message: MessageCircle,
  tv: Tv,
  globe: Globe2
}

const portraitSrc = aboutProfile.portrait?.trim() ? resolveAsset(aboutProfile.portrait.trim()) : resolveSiteHeroImage(baseURL)
const logoSrc = computed(() => `${baseURL}logo.svg`)

function resolveAsset(path: string) {
  return /^https?:\/\//.test(path) ? path : `${baseURL}${path.replace(/^\//, '')}`
}

function jumpToChapter(id: string) {
  tocOpen.value = false
  if (!import.meta.client) return
  activeChapterId.value = id
  const target = document.getElementById(id)
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
    const scrollRoot = pageEl.closest('.blog-sheet') as HTMLElement | null
    sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            activeChapterId.value = entry.target.id
          }
        }
      },
      { root: scrollRoot, threshold: 0.55 }
    )
    pageEl.querySelectorAll<HTMLElement>('section[id]').forEach(sec => sectionObserver?.observe(sec))
  }
})

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  sectionObserver?.disconnect()
  document.removeEventListener('click', handleDocumentClick)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style>
/* 「关于我」沉浸式全屏章节样式：每部分独占一屏 + 巨幅背景水印 + 氛围光晕 + 差异化杂志级构图 */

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

/* 零占位吸顶章节目录胶囊（右上角常驻当前章节，点击展开 9 章快捷跳转） */

.about-toc-trigger {
  background-color: color-mix(in srgb, var(--ui-canvas) 84%, transparent);
  box-shadow: var(--ui-shadow-control);
}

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
  transform: scale(1.1);
  background-color: var(--ui-accent);
}

.about-desk-pin.is-active .about-desk-pin-dot {
  background-color: var(--ui-accent);
  transform: scale(1.1);
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.24);
}

/* 热点悬浮/选中名称标签 */

.about-desk-pin-label {
  bottom: calc(100% + 5px);
  left: 50%;
  translate: -50% 0;
  border-style: solid;
  border-width: 1px;
  font-weight: 500;
  opacity: 0%;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  transition-property: opacity,transform;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
  transform: translate(-50%, 3px);
}

.about-desk-pin.is-left .about-desk-pin-label {
  left: -2px;
  transform: translate(0, 3px);
}

.about-desk-pin.is-right .about-desk-pin-label {
  right: -2px;
  left: auto;
  transform: translate(0, 3px);
}

.about-desk-pin:hover .about-desk-pin-label,
  .about-desk-pin:focus-visible .about-desk-pin-label,
  .about-desk-pin.is-active .about-desk-pin-label {
  opacity: 1;
  transform: translate(-50%, 0);
}

.about-desk-pin.is-left:hover .about-desk-pin-label,
  .about-desk-pin.is-left:focus-visible .about-desk-pin-label,
  .about-desk-pin.is-left.is-active .about-desk-pin-label,
  .about-desk-pin.is-right:hover .about-desk-pin-label,
  .about-desk-pin.is-right:focus-visible .about-desk-pin-label,
  .about-desk-pin.is-right.is-active .about-desk-pin-label {
  transform: translate(0, 0);
}

/* 右侧开放式设备聚焦详览（无外边框，轻盈聚焦当前选中设备） */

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

/* 切换设备过渡 */

.about-device-swap-enter-active,
  .about-device-swap-leave-active {
  transition: opacity 150ms ease, transform 150ms ease;
}

.about-device-swap-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.about-device-swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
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
