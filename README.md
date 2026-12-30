<div align="center">

<img src="./public/logo.svg" alt="Kertoriy Logo" width="68" height="68" />

<h1>kertoriy 的研发空间</h1>

<p>无数据库、纯本地文件驱动、前后台一体的个人静态博客，基于 Nuxt 4、Vue 3 与 Tailwind CSS v4 构建。</p>

<p>
  线上站点：<a href="https://kertoriy.cn">https://kertoriy.cn</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Nuxt-4.4.5-00DC82?style=flat-square&logo=nuxt&logoColor=white" alt="Nuxt 4.4.5" />
  <img src="https://img.shields.io/badge/Vue-3.5.34-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3.5.34" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.0-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-8238F5?style=flat-square" alt="MIT License" />
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview/home-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./public/articles/blog-build/home-light.webp" />
  <img src="./public/articles/blog-build/home-light.webp" alt="首页预览" width="100%" />
</picture>

</div>

---

## 这是什么

一直想做一个属于自己的个人博客：界面清爽不压抑，平时打开看着顺心；内容不绑数据库，用本地 Markdown 和 YAML 配合 Git 就能轻松备份和迁移；写作的时候也不必切进冷冰冰的传统后台，在本地开发模式下点一下铅笔，就能直接在熟悉的阅读界面里所见即所得地改文章、维护站点配置，最后再打包成纯静态站点部署上线。

这个仓库就是不断打磨出来的成果，没有引入任何第三方 UI 组件库，整体结构尽量保持扁平轻量，方便自己长期维护，也方便有同样想法的朋友直接拉下来改成自己的小站。

---

## 页面预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/articles/blog-build/home-light.webp" alt="首页工作台" />
      <br />
      <sub>首页 · 圆角工作台与运行概览</sub>
    </td>
    <td width="50%" align="center">
      <img src="./public/articles/blog-build/library-82.webp" alt="文库卡片视图" />
      <br />
      <sub>文库 · 8:2 卡片视图与统计面板</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/articles/blog-build/article-reading.webp" alt="文章阅读页" />
      <br />
      <sub>阅读页 · 正文排版与 macOS 风格终端代码窗</sub>
    </td>
    <td width="50%" align="center">
      <img src="./public/articles/blog-build/article-editor.webp" alt="前后台一体编辑模式" />
      <br />
      <sub>编辑态 · 所见即所得写作与悬浮工具栏</sub>
    </td>
  </tr>
</table>

<details>
<summary>查看更多页面截图（暗色主题 / 碎碎念 / 常用网站 / 友链 / 关于 / 归档）</summary>
<br />
<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/home-dark.png" alt="首页暗色主题" />
      <br />
      <sub>首页（暗色）</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/notes.png" alt="碎碎念" />
      <br />
      <sub>碎碎念</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/sites.png" alt="常用网站" />
      <br />
      <sub>常用网站</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/friends.png" alt="友链与申请" />
      <br />
      <sub>友链与交流群</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/about-desk.png" alt="关于页设备桌搭" />
      <br />
      <sub>关于页 · 设备与桌面热区</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/archive.png" alt="时间归档" />
      <br />
      <sub>文库 · 按年时间归档</sub>
    </td>
  </tr>
</table>
</details>

---

## 设计与特点

- **前后台一体，所见即所得**：本地开发环境下，文章页基于 Tiptap 直接就地写作，支持 `:::` 提示块、苹果风格终端代码块、停笔自动保存和撤销恢复；碎碎念、常用网站、友链与关于页则内置 CodeMirror 6 就地编辑 YAML，自带语法提示与 Prettier 格式化。静态打包后所有编辑入口自动隐藏，不向公网暴露写入能力。
- **纯本地文件驱动**：没有后端数据库负担，文章正文和 Frontmatter 放在 `app/content/articles/*.md`，碎碎念统一维护在 `app/content/notes/notes.yaml`，各页面多语言配置按模块存放在 `app/content/config/`，直接用 Git 管理版本与迁移。
- **把阅读体验磨舒服**：工作台圆角卡片搭配虚线蓝图语言，提供亮暗双色主题、桌面端可拖拽分栏、右侧 1:1 外置进度滚动条、紫调渐淡阴影 `H1`–`H6` 标题徽章、按字数实时估算阅读时长、Vercount 阅读量统计，以及克制轻盈的文末参考资料列表。
- **克制聚焦的模块划分**：只保留日常真正会打开的核心页面，同时内置简体中文 / 英文（`/en-US`）双语路由、静态构建期 SEO / JSON-LD 生成，并可选接入腾讯云 COS 图床和 OpenAI 兼容生图服务。

| 路由 | 页面 | 说明 |
| :--- | :--- | :--- |
| `/` | 首页 | 站点欢迎信息、运行时间、统计图表与技术栈版本 |
| `/library` | 文库 · 卡片 | 图文卡片、全文搜索、标签分布统计与文章新建 |
| `/archive` | 文库 · 归档 | 按年份排列的时间线、发文节奏与四季分布 |
| `/library/[slug]` | 文章详情 | Markdown 阅读、目录联动、导出 `.md` 与就地编辑 |
| `/notes` | 碎碎念 | 按时间倒序记录日常想法与吐槽，支持标签筛选 |
| `/sites` | 常用网站 | 个人高频工具与好用站点收藏，支持分类筛选 |
| `/friends` | 友链 | 展示友链伙伴、一键复制本站信息与入群申请入口 |
| `/about` | 关于 | 个人简介、设备桌搭热区、技术栈与联系方式 |

---

## 技术栈与目录结构

项目基于 **Nuxt 4**、**Vue 3** 和 **TypeScript**，样式使用 **Tailwind CSS v4** 与原生 CSS 变量，图标统一采用 **Lucide Icon**（`lucide-vue-next`），不引入第三方 UI 组件库：

- **框架与样式**：`Nuxt 4.4.5` · `Vue 3.5.34` · `Vue Router 5.0.6` · `Tailwind CSS 4.3.0` · `@nuxtjs/i18n`
- **编辑与可视化**：`Tiptap 3`（文章所见即所得）· `CodeMirror 6`（YAML 源码编辑）· `Chart.js`（统计图表）· `Vue Flow`
- **媒体与生图**：`sharp`（本地图片压缩与封面预览）· `LangGraph TypeScript` + `Zod`（本地服务端生图与参数校验）

整体工程沿用 Nuxt 4 轻量目录约定，没有额外堆叠复杂分层：

```txt
├── app/
│   ├── assets/           # 全局主题变量与正文排版样式
│   ├── components/       # 页面与编辑器组件
│   ├── composables/      # 组合式状态与统计逻辑
│   ├── content/
│   │   ├── articles/     # Markdown 文章正文与 Frontmatter
│   │   ├── notes/        # notes.yaml 碎碎念列表
│   │   └── config/       # site / sites / friends / about 双语 YAML 配置
│   ├── layouts/          # 公共工作台布局与顶栏面包屑
│   ├── pages/            # 文件路由页面
│   ├── types/            # 前端类型定义
│   └── utils/            # Markdown 渲染、提示块解析、阅读时长等纯工具
├── server/               # 本地文件读写、COS 上传与生图服务端接口
├── shared/               # 前后端共用的类型与校验规则
├── dev/                  # 仅在本地开发环境挂载的编辑写入能力
├── i18n/locales/         # zh-CN.json / en-US.json 界面多语言词条
└── public/               # 封面图、文章配图与静态资源
```

---

## 使用方式

本地运行需要 **Node.js 22+** 和 **pnpm 10+**。

### 1. 下载并启动

```bash
git clone https://github.com/kertoriy/blog.git
cd blog
cp .env.example .env
pnpm install
pnpm dev
```

启动后访问 `http://localhost:3000` 即可浏览站点。`.env` 中的腾讯云 COS 和生图接口配置都可以先留空，不影响本地预览、写作和构建。

### 2. 本地写作与配置维护

- **写文章**：在文库点「+」新建文章，或在已有文章页点击右侧铅笔进入编辑态，停笔片刻会自动保存回 `app/content/articles/*.md`（也可按 `Ctrl+S` / `⌘+S` 立即保存）。正文支持标准 Markdown 以及 `::: tip / info / warning / danger / details` 提示块语法；文章开头的 Frontmatter 支持 `title`、`slug`、`date`、`tags`、`cover`、`summary`、`lang`、`seo` 和 `sources`（填写后会渲染文末参考资料列表）。
- **改页面配置**：打开碎碎念、常用网站、友链或关于页，点击右侧铅笔即可直接编辑对应的 YAML 文件，支持中英文文件切换、语法检查和 `Shift+Alt+F` 一键格式化。
- **压缩图片**：在文章编辑器的「正文配图」里选「本地图片」，点「压缩下载」即可保存副本，无需配置图床。选择「插入正文」或上传封面时，开发服务会先压缩再上传。支持 20 MB、4800 万像素以内的 PNG、JPEG、WebP、GIF 和 AVIF。静态图片按原比例缩小，封面限制在 1920 × 1920 以内，正文为长截图保留最多 2560 × 8192。仅当 WebP 更小时采用压缩结果，动图保留原文件。
- **图床与签名预览**　按 `.env.example` 填写 `NUXT_COS_*` 并重启 `pnpm dev`。本地服务对桶内 `covers/` 下的图片签名读取，需要 `GetObject` 和上传用的 `PutObject` 权限。若公开域名附带目录，该目录也会作为桶内前缀。文章和导出文件保留永久地址。发布时，文章中的 COS 配图和封面使用站内副本，抓取图片无需携带来源页或临时签名。
- **可选生图**：如需生成图片，再按 `.env.example` 配置 OpenAI 兼容生图服务。所有密钥只保留在本地 `.env` 中，不要提交进仓库。

### 3. 静态构建与部署

本地写完文章或改好配置后，可以直接生成纯静态产物并在本地检查：

```bash
pnpm generate
pnpm preview
```

#### 直接运行已发布的镜像

默认的 [Dockerfile](./Dockerfile) 构建目标把静态站点、Caddy、[生产配置](./deploy/single-container/Caddyfile) 和健康检查打进同一个镜像。服务器无需下载源码、Caddyfile 或 `.env`。有私有仓库拉取权限的用户首次使用时先执行 `docker login ccr.ccs.tencentyun.com`。

```bash
docker run -d --name kertoriy-blog --pull=always --restart unless-stopped \
  -p 80:80 -p 443:443 -p 443:443/udp \
  -v kertoriy-caddy_caddy_data:/data -v kertoriy-caddy_caddy_config:/config \
  ccr.ccs.tencentyun.com/kertoriy/blog:latest
```

Docker 自动创建命名卷以保存证书和运行状态。默认域名为 `kertoriy.cn`，解析到服务器并开放 80、443 端口后由 Caddy 管理 HTTPS。内网可通过服务器 IP 访问 HTTP。部署自己的站点时，请先构建自己的镜像，并通过 `docker run -e BLOG_DOMAIN=blog.example.com` 指定域名。

也可以单独下载 [caddy.yaml](./deploy/single-container/caddy.yaml)，在其所在目录执行 `docker compose -f caddy.yaml up -d`。每次执行都会拉取 `latest`，镜像变更时会重建容器。两种启动方式任选其一，以免占用相同端口。

#### 搜索收录和图片发布

`pnpm generate` 会同步文章图片、预渲染页面、生成 `sitemap.xml` 与 `robots.txt`，最后执行 `pnpm check:seo`。检查覆盖规范网址、结构化数据、分享卡片、图片文件和从首页经文库、归档到文章的普通链接。构建和启动容器都不会向搜索引擎推送网址。

- **中文优先**　站点地图和搜索推送推荐中文栏目及每篇文章的原文。独立翻译的英文栏目仍有自己的规范网址，可通过语言切换和 `hreflang` 被发现。双语界面共用的碎碎念以 `/notes` 为规范网址。切换推荐范围时，推送脚本会通过 `alternateUrls` 识别仍然在线的语言版本，避免误报删除。
- **文章信息**　可以在 Markdown 的 Frontmatter 中填写 `seo.title`、`seo.description` 和 `updated`（实际修改日期，格式为 `YYYY-MM-DD`）。`seo.noindex: true` 可将文章排除在站点地图和推送清单之外。文库、归档、上下篇链接和规范地址均以原文 `lang` 为准，默认使用中文地址。
- **图片缓存**　添加 COS 正文图后，先在有读取权限的机器上运行 `pnpm images:sync` 或 `pnpm generate`。将 `app/content/article-images/` 和上传封面时生成的 `app/content/cover-previews/` 随文章保留。Docker 构建复用这些文件，禁止传入 COS 凭据。
- **可选推送**　在发布机的 `.env` 中设置独立的 `INDEXNOW_KEY`，例如用 `openssl rand -hex 16` 生成一次并保留。此值将作为公开验证文件随站点发布。按 [caddy.yaml](./deploy/single-container/caddy.yaml) 的注释通过 `INDEXNOW_VERIFICATION` 构建参数传入镜像。百度的 `BAIDU_PUSH_TOKEN` 属于私密令牌，只放在发布机。

在发布机运行 `pnpm seo:submit` 可离线预览变动。服务器拉取新镜像后，再在同一工作区运行 `pnpm seo:submit --submit`。脚本会比对线上和本地的发布清单，核对页面状态和规范网址，然后按已配置的平台增量提交。请保留 `.data/search-submissions/` 中的提交记录。也可以直接在搜索引擎的站长平台提交站点根目录下的 `sitemap.xml`。

#### 运行时间和访问统计

- 首页按 `.env` 中的 `NUXT_PUBLIC_SITE_LAUNCHED_AT` 计算运行时长，默认从北京时间 2026 年 12 月 28 日 12 点开始。自定义时间请带时区。直接构建镜像时通过 `--build-arg NUXT_PUBLIC_SITE_LAUNCHED_AT=2026-12-28T12:00:00+08:00` 传入，修改后重新构建即可。重新启动容器不会重置计时。
- 公开页面使用 [Vercount](https://www.vercount.one/) 统计访问次数和访客，按第一方 Cookie 区分浏览器。文章和站点共用一次请求，同一标签页会话内重复阅读同一篇文章只计一次。切换语言、跳转锚点和调整筛选不重复计数。开发和内网预览只查询全站累计值。
- 生产容器每个整点只读查询一次累计值，在 `/data/metrics/visits.json` 中保留最近 32 天的汇总快照。首页按北京时间计算近 24 小时和近 30 日增量。首次部署从第一份快照开始，缺测时段留空。升级时保留 `/data` 卷。自建站点请将两份站点配置中的 `siteUrl` 与 `BLOG_DOMAIN` 的域名保持一致。

#### 从源码构建和预览

根目录的 [docker-compose.yml](./docker-compose.yml) 使用 `preview` 构建目标，将[预览配置](./Caddyfile) 打入镜像。默认通过 HTTP 访问，也可用 `SITE_ADDRESS`、`HTTP_PORT` 和 `HTTPS_PORT` 自定义监听地址及端口。

```bash
docker compose up -d --build
```

---

## 开源协议

本项目基于 [MIT](./LICENSE) 协议开源。如果你也想折腾一个无数据库、前后台一体的个人博客，欢迎直接拿去改成自己的站点，也欢迎提 Issue、PR 一起交流。
