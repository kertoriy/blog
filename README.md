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
- **媒体与生图**：`sharp`（本地封面 WebP 裁剪优化）· `LangGraph TypeScript` + `Zod`（本地服务端生图与参数校验）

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
- **可选图床与生图**：如果希望在编辑器里直接上传封面图到腾讯云 COS 或生成配图，按 `.env.example` 中的注释补全 `NUXT_COS_*` 和 OpenAI 兼容生图服务配置后重启 `pnpm dev` 即可，真实密钥只保留在本地 `.env` 中，不要提交进仓库。

### 3. 静态构建与部署

本地写完文章或改好配置后，可以直接生成纯静态产物并在本地检查：

```bash
pnpm generate
pnpm check:seo
pnpm preview
```

仓库自带多阶段 [Dockerfile](./Dockerfile)、[Caddyfile](./Caddyfile) 与 [docker-compose.yml](./docker-compose.yml)。如果要部署到自己的服务器，在 `.env` 里把 `SITE_ADDRESS` 改成已解析的域名（同时配置 `HTTP_PORT=80`、`HTTPS_PORT=443`），执行一条命令即可完成静态构建，并由 Caddy 自动签发和续期 HTTPS 证书：

```bash
docker compose up -d --build
```

---

## 开源协议

本项目基于 [MIT](./LICENSE) 协议开源。如果你也想折腾一个无数据库、前后台一体的个人博客，欢迎直接拿去改成自己的站点，也欢迎提 Issue、PR 一起交流。
