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
    <td colspan="2" align="center">
      <img src="./docs/preview/article-footer.png" alt="文末作者卡片" />
      <br />
      <sub>文末 Markdown 下载、喜欢与上下篇</sub>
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
      <sub>常用网站与分类筛选</sub>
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
| `/library` | 文库 | 文章列表、全文搜索、阅读计数 |
| `/library/[slug]` | 文章详情 | Markdown 正文渲染、悬浮目录、导出 `.md`、喜欢记录 |
| `/notes` | 碎碎念 | 按时间倒序阅读，可组合标签与月份筛选，接近列表底部时自动加载更早的正文 |
| `/archive` | 归档 | 按年份整理的文章时间线、月均发文量、平均发文间隔和四季分布 |
| `/sites` | 常用网站 | 按分类浏览和筛选工具链接 |
| `/friends` | 友链 | 展示友链、复制本站资料，点击「申请友链」查看 QQ 群并联系博主 |
| `/about` | 关于 | 个人简介、设备桌搭、技术栈、游戏与联系方式 |

阅读模式下，文库、碎碎念、常用网站和友链在右栏显示内容数量和分类、标签或分组分布。窄屏可在列表上方展开统计。搜索或筛选后，统计会覆盖所有匹配内容，包括还没滚动加载的条目。进入源码模式后，右栏留给编辑器。

归档右栏根据文章的有效发布日期统计创作节奏。月均发文量按首篇到末篇覆盖的自然月计算，包含中间未发文的月份。平均发文间隔取相邻文章相隔天数的平均值，不足两篇时显示「—」。环图按春（3–5 月）、夏（6–8 月）、秋（9–11 月）、冬（12 月至次年 2 月）汇总篇数和占比。

---

## 技术栈

不使用第三方 UI 组件库，样式通过 Tailwind CSS v4 与 CSS 变量编写，图标使用 `lucide-vue-next`，图表使用 `chart.js`。

- **Nuxt** `4.4.5` / **Vue** `3.5.34` / **Vue Router** `5.0.6`
- **Tailwind CSS** `4.3.0` / **TypeScript**
- **Chart.js** `4.6.1` / **lucide-vue-next** `1.0.0`
- **LangGraph TypeScript** 和 **Zod** 用于在本地服务端编排写作工作流、校验输入和生成结果。

---

## 内容维护

站点不依赖数据库，全部内容保存在 `app/content/` 目录，由 `app/utils/content.ts` 和 `app/utils/articles.ts` 加载：

```txt
app/content/
├── articles/*.md   # 文章正文与 Frontmatter（title / slug / date / category / tags / cover / summary）
├── cover-previews/ # 本地生成的文库缩略图和文章头图
├── notes/YYYY-MM.yaml  # 碎碎念，每月一个列表
└── config/         # 按页面组织的内容配置
    ├── site/       # 站点信息、首页介绍与各页面搜索摘要
    │   ├── zh-CN.yaml
    │   └── en-US.yaml
    ├── sites/      # 常用网站分组与链接
    │   ├── zh-CN.yaml
    │   └── en-US.yaml
    ├── friends/    # 友链数据
    │   ├── zh-CN.yaml
    │   └── en-US.yaml
    └── about/      # 关于页资料、设备、技术栈、游戏与联系方式
        ├── zh-CN.yaml
        └── en-US.yaml
```

新增碎碎念时，在对应月份的文件中加一条记录。例如，2026 年 11 月的记录都写进 `app/content/notes/2026-11.yaml`。本地源代码模式下选中新月份会自动创建文件。页面按日期倒序展示，同一天可以写多条，展示顺序与文件内一致。`tag` 可选「随想」「折腾」「灵感」「日常」。单段正文直接写在 `body` 后面，多段正文写成列表，每项一段。正文支持链接、加粗等行文格式。

```yaml
- date: 2026-11-23
  tag: 灵感
  body:
    - 刚想到一个小点子，先记下来。
    - 明天试试。
- date: 2026-11-22
  tag: 日常
  body: 整理好了书桌。
```

每个配置目录都有两份完整文件。中文页面使用 `zh-CN.yaml`，英文页面使用 `en-US.yaml`。常用网站和友链分别维护在 `config/sites/` 和 `config/friends/` 下的 `items` 列表中。两种语言的列表可以独立增删和排序，清空列表时写作 `items: []`。

友链页不收集申请资料。访客点击「申请友链」后可扫码或复制 QQ 群号，入群后联系博主添加友链。在 `config/site/` 的两份语言配置里，用 `fanGroupNumber` 维护同一个群号。未填写群号时，弹窗显示 `fanGroupName` 中的群名。`fanGroupQr` 支持 `public/` 下的相对路径或图片网址。页面只对原始群卡 `qq-group-1078754877.jpg` 裁剪显示区域。更换二维码时请使用新文件名，图片会完整显示。

关于页在 `config/about/` 中维护。个人介绍和搜索摘要位于 `profile`，章节标题与说明位于 `sections`，桌面设备和热点坐标位于 `devices`，联系方式位于 `socials`。

宽屏阅读关于页时，右侧目录跟随正文高亮当前章节。点击目录项可跳到对应章节或卡片。窄屏时，点击左上角的「目录」展开导航。本机开发环境下，可在右侧切换「阅读」和「源代码」。

首页介绍和其他页面的搜索摘要在 `config/site/` 中维护。部署域名由 `config/site/zh-CN.yaml` 的 `siteUrl` 提供，两种语言的站点地址应保持一致。

根目录的 `studio.manifest.json` 描述供 Kertoriy Blog Studio 连接时校验的内容目录，并记录 `config/` 中各页面配置的预览路由。当前 Studio 的文章编辑画布不加载博客预览；文章路由中的 `{slug}` 表示文章标识。Studio 仍要求 `app/content/articles` 和 `app/content/notes`，更改目录结构需要同时更新 Studio，清单本身不会移动文件或改变博客路由。

内容通过本地文件维护，当前线上部署使用构建时生成的静态内容；修改文件后需要重新构建和部署，线上页面才会更新。现有访问量、阅读量等数字结合预设基数与浏览器本地记录，不是跨访客汇总的全站统计。

首页「总访问次数」沿用站点预设基数与本浏览器累计访问增量。近 30 日访问趋势按浏览器本地日期统计今天和前 29 天，缺少记录的日期计为 0，日均访问次数为这 30 天的访问总和除以 30。每次加载站点后首次进入首页记一次，站内切换语言或返回首页不会重复计数。

本地运行 `pnpm dev --host 127.0.0.1` 后，访问 `http://127.0.0.1:3000/library`。在文库点击「新建文章」，或打开已有文章并点击「编辑文章」。

在本机开发环境中，右键点击文库卡片或归档中的文章即可编辑或删除。触屏设备可点文库卡片右上角的「…」。确认删除后，原文件会移入 `app/content/articles/.trash/` 下的独立目录。恢复时将对应的 Markdown 文件移回 `app/content/articles/`，注意避免覆盖同名文件。静态站点和局域网预览不会显示这些操作。

新建和编辑文章都直接进入写作页。宽屏左侧编辑正文，右侧默认打开「文章信息」，可随时填写标题、描述、文章标识、日期、分类、标签和封面。修改会同步显示在左侧预览。「文章信息」底部显示自动保存状态，有改动时可点击「取消更改」。右栏还可切换到「AI 对话」和「目录与工具」。窄屏点击正文悬浮栏中的「文章信息」打开表单，关闭后继续写作。

遇到富文本编辑器无法无损转换的 Markdown，页面会先展示文章预览。点击「Markdown 原文」修改源文本，点击「预览」查看效果。

停笔约 0.8 秒后，正文和文章信息会自动写入 `app/content/articles/`。新文章在标题、日期、文章标识和正文齐全后创建文件，创建后标识固定。站内离开前会等最后的改动写入，内容没有变化时不重复保存。未填完必填项或保存失败时会留在编辑页，请修正、重试或取消更改。关闭标签页前请留意保存状态。

点击「取消更改」并确认，可以撤销本次进入编辑页以来的全部修改，包括已经自动保存的内容。已有文章会恢复为进入时的原文，新文章若已创建文件则移入 `app/content/articles/.trash/`。离开编辑页后不再保留用于撤销的原文。

已有文章沿用原文件名和网址，保留额外的 Frontmatter 字段。若文件已被其他编辑器修改，请先复制需要保留的内容，再点击「重新读取文件」核对修改。线上更新仍需重新构建、部署。

### 页面源代码模式

在本机开发服务打开碎碎念、常用网站、友链或关于页，点击「源代码」编辑 YAML。宽屏时左侧显示页面内容，右栏提供编辑工具，两栏可以独立滚动。窄屏时可通过「阅读」和「源代码」切换模式。

常用网站、友链和关于页默认打开当前页面语言的配置。切换 `zh-CN.yaml` 或 `en-US.yaml` 标签只切换编辑的文件，阅读区始终显示当前站点语言下已保存的内容。保存并刷新后，正文、目录和统计才会更新。「申请友链」仍在友链页工具栏中。

碎碎念的「阅读」与「源代码」共用月份下拉框，切换模式时保留选中的月份。阅读时可选择有内容的月份，点击旁边的「×」回到全部月份。源码中切换文件后，左侧列表跟随月份筛选，只显示已保存的内容。碎碎念没有草稿预览，保存刷新后仍停留在刚编辑的月份。

只有在碎碎念源码中选到尚无文件的月份时，系统才会自动创建内容为 `[]` 的文件，并在编辑器中填好日期和标签，光标停在 `body` 后面。仅翻年或关闭下拉框不会创建文件。空月份不计入阅读统计。

编辑器使用 CodeMirror 6，跟随站点亮暗主题高亮 YAML。回车自动缩进，`Tab` 和 `Shift+Tab` 可调整缩进，每级两个空格。输入时会标出 YAML 语法问题，点击底部提示可跳转到对应位置。点击「格式化」或按 `Shift+Alt+F`，Prettier 会整理当前草稿，可用 `Ctrl+Z` / `⌘+Z` 撤销。格式化不会自动保存。

点击编辑器右上角「保存」或在编辑器内按 `Ctrl+S` / `⌘+S`，通过校验后只写入选中的文件并刷新页面。月份或语言标签上的橙色圆点表示该文件有未保存的修改，切换文件会分别保留草稿。点击模式栏的「阅读」继续浏览，在同一浏览器标签页中重新打开「源代码」可继续编辑。关闭浏览器标签页后未保存的草稿会丢失。文件发生冲突时，先复制需要保留的修改，再点击「重新读取文件」。静态站点和局域网预览不提供编辑入口。

---

## 搜索与引用（SEO / GEO）

构建时根据页面配置和文章原文生成标题、摘要、规范网址、多语言链接、分享卡片及 JSON-LD。文章使用原题和摘要，未填摘要时从正文提取。发布日期取自 `date`，作者使用站点的 `brand`，点击文末署名可打开关于页。正文的 `#` 在阅读页显示为 H2，目录链接可以直接定位到对应章节。

以下字段可按需加入文章开头的 YAML Frontmatter。原有文章无需修改，本地编辑器保存时会保留这些字段。

```yaml
lang: zh-CN
seo:
  title: Nuxt 静态博客如何处理失效文章链接
  description: 记录 Caddy 路由调整前后的 HTTP 状态码和复现方法。
  noindex: false
sources:
  - title: Caddy 静态文件服务文档
    url: https://caddyserver.com/docs/caddyfile/directives/file_server
```

- `lang` 表示正文语言，默认 `zh-CN`。切换界面语言时保持不变。
- `seo.title` 和 `seo.description` 仅覆盖搜索与分享信息。设为 `noindex: true` 会请求搜索引擎不收录两个语言入口，页面仍可公开访问。
- `sources` 只填实际引用的资料。有效的 HTTP 或 HTTPS 链接会同时出现在正文下方、下载的 Markdown 和结构化数据里。未填写时不显示参考资料区。

写技术文章时，建议在小节开头交代结论与适用条件，随后给出可复现的操作、实测结果和原始出处。结构化数据方便识别作者和内容，无法保证收录或被 AI 引用。

## 多语言配置

默认语言为简体中文，地址不加语言前缀。英文首页为 `/en-US`，例如 `/library` 对应 `/en-US/library`。读者可在页头切换当前页面的语言，分享或刷新链接时沿用地址中的语言。

| 文件 | 用途 |
| --- | --- |
| `shared/contentLocale.ts` | 注册完整语言代码和切换入口名称。本地编辑接口按同一列表校验语言。 |
| `nuxt.config.ts` | 用注册的语言代码生成路由、语言标签和语言包文件名。构建时按语言生成公开页面与文章详情页。 |
| `i18n/locales/zh-CN.json`、`i18n/locales/en-US.json` | 维护导航、按钮、提示和无障碍标签。对应翻译使用相同的键，带参数的消息保留 `{count}` 等占位符。 |
| `app/content/config/<页面>/<语言>.yaml` | 按语言直接维护各页面内容。修改一个语言的文件不会自动更新其他语言。 |

新增语言时，在 `shared/contentLocale.ts` 注册语言并添加同名的 JSON 语言包，同步更新 `app/utils/content.ts` 的配置加载和 Studio 预览清单，并在四个配置目录中补齐对应的 YAML 文件。文章正文、标题、文章标签和碎碎念正文按作者发布的内容展示。碎碎念标签的显示名称由语言包中的 `notes.tags` 维护。更新后运行 `pnpm generate` 重新生成静态站点。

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
pnpm check:seo
pnpm preview
```

### 环境变量

根目录的 `.env.example` 列出了部署、腾讯云 COS、OpenAI 和其他 OpenAI 兼容模型服务的配置项；本地在 `.env` 中填写，密钥留空时不影响现有页面。COS 需要存储桶、地域和访问凭证；模型服务需要 API Key、基础地址及模型名称。不要把真实密钥写入页面内容配置或提交到 Git。

### 文章封面

在「文章信息 → 文章封面」选择图片、拖放到预览区，或聚焦预览区后粘贴图片。支持 PNG、JPG、WebP、GIF、AVIF，最大 20 MB。选择文件后会立即上传到腾讯云 COS，成功后更新封面地址。点「…」可打开「图片链接」「封面设置」或「恢复默认」。替换封面不会删除原图。

本地编辑器上传封面成功后，使用 `sharp` 在 `app/content/cover-previews/` 生成两份 WebP，文库卡片最宽 640px，文章头图最宽 1920px。小图不会放大，动图保留原格式。请将预览文件与文章一起提交。构建只打包已被文章引用的预览，文件名带内容哈希，浏览器可长期缓存。文库第一张封面优先加载，其余卡片按需加载。

Markdown 的 `cover` 保留原图地址。没有预览、预览加载失败或直接粘贴外部链接时，页面使用原图。原图也无法加载时显示站点默认封面。`app/content/config/site/` 下的 `coverDomains` 用于将 `custom` 下的公开地址对应到同一 COS 桶的 `bucket` 地址。两种语言应指向同一个桶。带查询参数的地址和其他域名保持原样。

「AI 生成」会根据标题和描述预填画面描述。可修改描述和尺寸，点「生成图片」时只发送描述和生图参数。请求可能产生费用，取消后服务商仍可能计费。预览满意后点「用作封面」才上传到 COS。上传失败时可用同一张图重试。保存文章时只把最终地址写入 `cover`。

「封面设置」可以调整 `covers/` 下的子目录、新上传图片的访问域名和生图模型。这些偏好保存在当前浏览器。「已配置」表示本地配置齐全，实际权限以服务返回为准。以下服务配置在项目根目录的 `.env` 中修改，修改后重启开发服务。

- **上传**　填写 `NUXT_COS_BUCKET`、`NUXT_COS_REGION`、`NUXT_COS_SECRET_ID` 和 `NUXT_COS_SECRET_KEY`。凭据需有目标目录的 `PutObject` 权限。可用 `NUXT_COS_PUBLIC_BASE_URL` 指定 HTTPS 域名和目录前缀，留空使用存储桶域名。请确保图片可公开读取。自定义域名加载失败时，编辑器会尝试用存储桶地址预览同一张图，点击「改用存储桶地址」才会替换文章中的封面链接。
- **生图**　默认复用 `NUXT_OPENAI_BASE_URL` 和 `NUXT_OPENAI_API_KEY`，图片模型由 `NUXT_IMAGE_SERVICE_MODEL` 指定，默认值见 [环境变量示例](./.env.example)。使用独立服务时同时填写 `NUXT_IMAGE_SERVICE_BASE_URL` 和 `NUXT_IMAGE_SERVICE_API_KEY`，地址需包含 API 前缀。服务需支持 [Images API](https://developers.openai.com/api/docs/guides/image-generation/) 的 `/images/generations` 接口并返回 `data[0].b64_json`。

### 本地 AI 写作

使用 OpenAI 时，在 `.env` 填写 `NUXT_OPENAI_API_KEY` 和 `NUXT_OPENAI_MODEL`。使用兼容 Chat Completions 的服务时，填写 `NUXT_MODEL_SERVICE_BASE_URL`（含提供商要求的 API 前缀，如 `/v1`）和 `NUXT_MODEL_SERVICE_MODEL`，按服务要求填写 `NUXT_MODEL_SERVICE_API_KEY`。配置了兼容服务的地址或模型时，优先使用这一组配置。修改后重启开发服务。

本地文章编辑页的右栏提供「AI 对话」和「目录与工具」，窄屏通过「AI 对话」按钮打开。选择「对话」可就文章连续提问，选择「改写」可先预览建议，再替换选段或全文。发送时优先使用编辑器里的选区，无选区时使用当前正文，每轮最多 32,000 个字符。Markdown 原文模式可直接在文本框中选段。正文发生变化后需重新生成改写建议。

输入框左下角可切换模式，点击旁边的模型名可选择模型。打开模型菜单时，编辑器会通过本地服务读取当前提供商的 `/models` 列表。若服务不提供列表，可输入模型 ID 后按回车确认。请选用支持当前任务的模型。「对话」和「改写」共用文字模型，「配图」单独选择。选择只在本次正文编辑中生效，不修改 `.env` 或封面设置。

选择「配图」并描述画面即可生成预览，点击「插入正文」才上传到 COS。富文本插入到当前段落之后，Markdown 原文插入到选区末端，原文预览态追加到文末。插入后沿用文章的自动保存。文字和图片复用上方的本地服务配置，对话只保存在当前正文编辑界面，公开部署继续使用静态文件。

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
