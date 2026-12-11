<div align="center">

<img src="./public/logo.svg" alt="Kertoriy Logo" width="68" height="68" />

<h1>kertoriy 的研发空间</h1>

<p>个人静态博客源码，基于 Nuxt 4、Vue 3 和 Tailwind CSS v4 编写，使用本地文件维护内容。</p>

<p>博客版本：<code>v0.1.0</code></p>

<p>
  线上地址：<a href="https://kertoriy.cn">https://kertoriy.cn</a>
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
  <source media="(prefers-color-scheme: light)" srcset="./docs/preview/home-light.png" />
  <img src="./docs/preview/home-light.png" alt="首页预览" width="100%" />
</picture>

</div>

---

## 页面预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/home-light.png" alt="首页亮色" />
      <br />
      <sub>首页（亮色）</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/home-dark.png" alt="首页暗色" />
      <br />
      <sub>首页（暗色）</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="./docs/preview/home-stats.png" alt="站点统计" />
      <br />
      <sub>站点统计与 Chart.js 分布图</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/library.png" alt="文库列表" />
      <br />
      <sub>文库列表与检索</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/article-hero.png" alt="文章阅读页" />
      <br />
      <sub>文章正文与目录</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/article-footer.png" alt="文末作者卡片" />
      <br />
      <sub>文末 Markdown 下载、喜欢与上下篇</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/trash.png" alt="赛博情绪垃圾桶" />
      <br />
      <sub>赛博情绪垃圾桶（ASDF / JKL; 键盘互动）</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/about-desk.png" alt="关于页设备展示" />
      <br />
      <sub>关于页 · 开发设备与桌面热区</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/sites.png" alt="常用网站" />
      <br />
      <sub>常用网站与访问计数</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview/friends.png" alt="友链与申请" />
      <br />
      <sub>友链、友链申请与交流群</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview/notes.png" alt="碎碎念" />
      <br />
      <sub>碎碎念</sub>
    </td>
  </tr>
</table>

<details>
<summary>查看更多截图（归档页）</summary>
<br />
<img src="./docs/preview/archive.png" alt="归档页" width="100%" />
</details>

---

## 页面结构

| 路由 | 页面 | 说明 |
| :--- | :--- | :--- |
| `/` | 首页 | 欢迎屏、站点运行时间、统计指标与 Chart.js 图表、技术栈版本 |
| `/library` | 文库 | 文章列表、搜索与标签筛选、阅读计数 |
| `/library/[slug]` | 文章详情 | Markdown 正文渲染、悬浮目录、导出 `.md`、喜欢记录 |
| `/notes` | 碎碎念 | 按时间倒序阅读碎碎念，可按标签筛选；接近列表底部时自动加载更早的正文 |
| `/routine` | 作息打卡 | 顶部展示今天的计划，下滑分批加载到最早一次打卡。中间未打卡的日期显示空卡 |
| `/archive` | 归档 | 按年份整理的文章时间线 |
| `/sites` | 常用网站 | 分组整理的工具链接与点击访问次数 |
| `/friends` | 友链 | 友链展示、信息复制、两步申请弹窗与交流群二维码 |
| `/trash` | 赛博情绪垃圾桶 | Canvas 抛掷动画、对象名挂牌、键盘 `A S D F` / `J K L ;` 触发 |
| `/about` | 关于 | 个人简介、设备桌搭、技术栈、游戏与联系方式 |

---

## 技术栈

不使用第三方 UI 组件库，样式通过 Tailwind CSS v4 与 CSS 变量编写，图标使用 `lucide-vue-next`，图表使用 `chart.js`。

- **Nuxt** `4.4.5` / **Vue** `3.5.34` / **Vue Router** `5.0.6`
- **Tailwind CSS** `4.3.0` / **TypeScript**
- **Chart.js** `4.6.1` / **lucide-vue-next** `1.0.0`

---

## 内容维护

站点不依赖数据库，全部内容保存在 `app/content/` 目录，由 `app/utils/content.ts` 和 `app/utils/articles.ts` 加载：

```txt
app/content/
├── articles/*.md   # 文章正文与 Frontmatter（title / slug / date / category / tags / cover / summary）
├── notes/*.md      # 碎碎念，文件名格式为 YYYY-MM-DD-标签.md（标签：随想 / 折腾 / 灵感 / 日常）
└── config/         # 按页面组织的内容配置
    ├── site.md     # 站点信息、首页介绍与各页面搜索摘要
    ├── sites.md    # 常用网站分组与链接
    ├── friends.md  # 友链数据
    ├── about.md    # 关于页资料、设备、技术栈、游戏与联系方式
    ├── routine.md  # 作息计划及每日打卡记录
    └── trash.md    # 情绪垃圾桶的角色、道具与文案
```

碎碎念每条使用一个 Markdown 文件，无需 Frontmatter；同一天同一标签的多条记录可在文件名末尾添加序号，例如 `2026-11-23-随想-2.md`。正文支持加粗、斜体、链接、行内代码、列表、引用、二三级标题和代码块，并保留普通换行。

站点、友链、网站、关于和作息等结构化信息保存在各 Markdown 文件开头的 YAML 配置区（两行 `---` 之间）。首页介绍、首页和各页面的搜索摘要在 `config/site.md` 中配置；关于页的搜索摘要在 `config/about.md` 中配置。按现有条目的格式修改字段或增删列表项即可；作息计划的 `id` 与每日记录的 `planId` 必须保持一致。配置区下方的正文仅用于说明，不会显示在页面上；配置值按普通文本展示，不解析 Markdown 格式。

根目录的 `studio.manifest.json` 描述供 Kertoriy Blog Studio 连接时校验的内容目录，并记录 `config/` 中各页面配置的预览路由。当前 Studio 的文章编辑画布不加载博客预览；文章路由中的 `{slug}` 表示文章标识。Studio 仍要求 `app/content/articles` 和 `app/content/notes`，更改目录结构需要同时更新 Studio，清单本身不会移动文件或改变博客路由。

---

## 本地开发

需要 Node.js 22+ 和 pnpm 10+：

```bash
cp .env.example .env # 已有 .env 时保留现有文件
pnpm install
pnpm dev
```

访问 `http://localhost:3000`。静态构建与预览：

```bash
pnpm generate
pnpm preview
```

### 环境变量

根目录的 `.env.example` 列出了部署、腾讯云 COS、OpenAI 和其他 OpenAI 兼容模型服务的配置项；本地在 `.env` 中填写，密钥留空时不影响现有页面。COS 需要存储桶、地域和访问凭证；模型服务需要 API Key、基础地址及模型名称。不要把真实密钥写入页面内容配置或提交到 Git。

这些 COS 和模型服务配置只暴露给 Nuxt 服务端，当前项目尚未实现图片上传或模型调用。开发和构建时 Nuxt 会读取 `.env`；若将来使用 Node 服务端部署，需要在运行环境中注入对应的 `NUXT_` 环境变量。下方 Docker 部署目前只提供静态文件，不运行 Nuxt 服务端，也不会启用这些服务。

---

## 部署（Docker Compose + Caddy）

项目包含多阶段 [Dockerfile](./Dockerfile)（构建静态产物并交由 `caddy:2-alpine` 托管）、[Caddyfile](./Caddyfile) 与 [docker-compose.yml](./docker-compose.yml)：

```bash
cp .env.example .env
# 生产环境将 .env 中的 SITE_ADDRESS 设为 kertoriy.cn，HTTP_PORT=80，HTTPS_PORT=443
docker compose up -d --build
```

Caddy 会自动处理 `https://kertoriy.cn` 的 HTTPS 证书签发与续期，证书保存在 `caddy_data` 卷中。

---

## License

[MIT](./LICENSE)
