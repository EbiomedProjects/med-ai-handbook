# 医学 AI 分享站 · Med AI Hub

面向医学生、医学教师与医学研究者的静态站：六个医学主题、31 篇完整正文、三篇可验收专题、26 篇进阶文章、11 节站内课程、49 张资源卡、135 条资料入口、109 个数据库与接口条目、27 套科研模板。中文为原文，可切到英文；无后端、无第三方脚本，英文词典按需加载。

**线上**：https://ebiomedprojects.github.io/med-ai-handbook/
首页正文由 `app.html` 中的 `journalHome` 统一维护。更新后运行 `npm run offline`，同步轻首页、静态页和离线包。封面及交班插画由 AI 生成，仅用于专题配图。评分图使用专题原有的 20 条模拟记录。

**本地**：打开 `index.html`（轻首页）；完整应用在 `app.html`，所有旧 `#/...` 深链接会自动转到 `app.html#/...`。

## 使用真实工具完成科研任务

从首页进入项目课，或直接打开 `app.html#/ai/review`（文献核对）、`#/ai/proposal`（课题设计）、`#/ai/nhanes`（公开数据复算）、`#/ai/talk`（组会汇报）。先解压对应资料包，按 START.txt 准备文件。网页提供官方工具入口、界面指引、提问和本地表格检查。读者自行决定是否使用校方允许的外部账号。站内的示例对话仅供对照。

- `content/operations.json` 维护各步的中英文菜单路径、操作、产物和排错提示。`content/workbench.js` 维护工具地址、官方截图链接、检查规则和通过后的追问。检查只针对课内规定的样表，不能证明来源和结论正确。
- `content/kits.json` 是资料包文本与空表源文件。`build/kits.ps1` 按清单生成四套 ZIP。调整表头、数据或顺序时同步修改课程、核对规则和 `tests/v2.cjs`。
- `toolkit/nhanes-reference/` 仅保留来源校验记录、未加权样本汇总和参考图。更换周期或脚本时用 CDC 的公开文件在本地重新运行，再核对人数、缺失与均值。不要把原始 XPT、账号或个人资料打进压缩包。
- 发布前执行 `npm run offline` 和 `npm test`，一并更新在线文件和离线包。

## 任务课与正文案例

首页与学习中心共用任务目录。`#/roadmap?tab=tasks` 汇总任务，`#/field/table` 等页面包含材料、提示词、纠错、核对题、参考稿与下载。数据均为虚构示例，浏览器本地处理。

- `content/tasks.js` 维护任务课数据。每个任务用固定 ID，`next` 指向已存在的课程或文章。
- `content/article-notes.json` 按正文 slug 保存任务名、材料、提问、复核稿。中英文用 `~` 分隔。
- `content/teaching.js` 维护共用页面和交互，`assets/field.css` 维护版式。
- `content/explore.js` 根据任务原表绘制交互图，`content/worksheet.json` 保存每篇的两条复核问题。练习文本只保留在当前页面。
- 运行 `npm run offline` 把上述内容文件合并到 `app.html` 的 teaching 标记内，并同步轻首页、独立页、搜索和离线包。直接改标记内的内容会被下次构建覆盖。运行 `npm test` 检查入口、案例顺序、反馈、语言与检索。

## 正文与资料库排版

正文图解在 `app.html` 的 `READING_PLATES` 和 `ARTICLE_COUNTS` 中按文章标识维护。修改算例时请同步核对正文表格、图注与两种语言的导读。页面和静态阅读版共用 `assets/reading.css`。

资料库插图使用 Henry Gray 的 *Anatomy of the Human Body*（1918）图 490。Wikimedia Commons 将原图列为公有领域并署名 Henry Vandyke Carter。[原图与来源说明](https://commons.wikimedia.org/wiki/File:Gray490.png) · [本地副本](assets/Gray490.png)。

## 2026-12-15 首轮更新

- 两个首页的主搜索和快速搜索都可提交到跨栏目检索。类型计数随关键词变化，公开课结果定位到具体课程，资源筛选链接保留分组和访问条件。
- 首页三篇示范前移。主题先列目录，手机模板入口默认显示当前模板，可展开选择其他模板。
- 示例脚本和构造 CSV 随构建输出到 `toolkit/`。R19 读取 `cohort.csv`，以唯一 id 和共同有效记录核对配对分析。R21 读取 `questionnaire.csv`，示例题目列为 q1 到 q5。
- 独立正文使用章节锚点。R21 静态页支持无脚本下载代码与 CSV。建议在独立目录中运行教学示例。

## 站点构成

| 模块 | 内容 | 入口 |
|---|---|---|
| 轻首页 | 封面专题、延伸阅读、六个医学主题、资料核对示例和站内索引。HTML 压缩后约 11 KB，图片和字体另计 | `/` |
| 完整应用 | 六个主题、31 篇文章、课程、资源、模板与检索 | `app.html#/...` |
| 医学主题 | 临床与人群、基础实验与组学、影像与预测模型、循证与论文写作、教学与健康沟通、科研协作复盘；每页按“文章目录 → 概览 → Agent 协作现场 → 资源与边界”组织，Agent 项目课独立成页 | `#/clinical` 等；项目课为 `#/clinical/agent` 等 |
| 入门 | 图注核对、19 节手册、四个浏览器内模拟任务 | `#/agent-guide` · `#/agent-lab` |
| 完整项目 | 4 个项目、29 步、中英文工作手册、证据表、研究设计、组会演示稿与公开数据分析 | `#/ai/review` · `#/ai/proposal` · `#/ai/talk` · `#/ai/nhanes` |
| AI 实操 | 5 个入门示例，3 个专题练习，31 个正文练习，均含模拟材料、反例、核对与追问。本站无模型接口 | `#/ai` |
| 三篇专题 | NHANES 分母与权重、SBAR 逐句核验、肺结节阈值与分组 | `#/topics` |
| 跨栏目检索 | 555 个条目：任务课、进阶文章、主题项目课、数据库、Agent 教程资料、完整项目、AI 实操、文章、专题、资源说明、资料入口、模板、公开课、站内课；十个验收词 | `#/search` |
| 统一学习中心 | 3 步入门路线、6 门任务课、3 组动态示范、11 节站内课程、9 门公开课；不区分师生，不布置练习；专题含验收卡、官方印证资料与可选教学应用包 | `#/roadmap`（`#/agents` 是同一页） |
| 认识 Agent | 19 节科普正文，按形态、机制、派活、验收、路线五段推进 | `#/agent-guide` |
| Agent 教程资料库 | 95 条去重入口：公开课 20、官方文档 27、框架与 SDK 23、产品与平台 14、设计与评估 8、先修 3 | `#/agent-guide/sources` |
| 进阶文章 | 26 篇，按 Agent 配置与科研任务两个模块页分组，读完第 0–3 章再来 | `#/adv` |
| 数据库、接口与科研工具 | 同一页三个工具箱：109 个医学数据库与 API、27 套 Python / R 模板（稳定 ID `r1…r27`，带输入、产物、失败样例与验收卡）、6 类报告规范速配；可同页全部展开 | `#/toolkit`，模板为 `#/toolkit?r=r21` |
| 资源与接口 | 49 张资源卡、135 条资料入口；有版本/语言/访问/许可/核查字段 | `#/library`、`#/library/sources` |
| 预生成正文 | SBAR、森林图、模板 21 的独立静态页，禁用 JavaScript 也能读 | `cases/sbar.html` 等 |
| 官方参考 | ICMJE / CONSORT-AI / CLAIM / TRIPOD+AI 等 36 条，附 AI 披露声明生成器 | `#/refs` |
| 全部推文 | 按发布时间放新写的文章，位置已留好 | `#/latest` |
| 开源与许可 | 许可、怎么用、怎么贡献、仓库结构 | `#/open` |
| 全部入口 | 92 条站内直连路径总表 | `#/map` |

## 文件结构

```text
assets/journal.css  首页及阅读页共用样式
index.html          轻首页（首屏预算；不含完整应用与词典）
app.html            完整应用（HTML + CSS + JS；英文词典外置）
404.html            找不到页面时的兜底页：站内配色、五个栏目入口、noindex
cases/              预生成静态正文：sbar.html、forest.html
toolkit/r21.html    预生成模板 21
brand/              标志板与标志总览（logo-board*.html、*.png）
assets/share-*.png  分享图 1200×630（og:image 引用这一份）
assets/share-*.svg  分享图源文件，由 npm run share 导出 PNG
assets/en-dict.js   英文词典（英文模式按需加载）
assets/en-dict.json 英文词典 JSON，只给测试与校验用，不进断网包
assets/fonts/       站内字体子集与字符集清单
search-index.json   555 条跨栏目索引
sitemap.xml         5 条规范链接：首页、完整应用、三篇预生成页
robots.txt          抓取说明
offline/            断网包（ZIP + manifest + 说明）
build/
  build.cjs         生成静态页、sitemap、检索索引
  validate.cjs      字段、引用、样本流转与检索覆盖校验
  check-learning-browser.cjs  学习中心、文章、专题、六主题 Agent 协作现场、资料库与工具页的浏览器矩阵、可读性与交互验收
  offline.ps1       生成断网 ZIP
  share-png.cjs     把 assets/share-*.svg 导出为 1200×630 PNG
  perf.cjs          本机 Fast 3G 仿真三次冷缓存，写入 build/perf.json
tests/
  smoke.cjs         结构、路由、旧链接、课程与资源
  scan.cjs          52 条主路由与站内锚点
  i18n.cjs          104 条路由的英文覆盖与侧栏一致性
  regressions.cjs   搜索转义、稳定模板链接、未知路由、森林图等
  v2.cjs            专题、跨栏目检索、证据契约、登记字段、静态页与预算
REVIEW.md           五项试读任务与记录表
修改说明.md          改动记录与口径说明
```

## 本地检查与构建

```bash
npm ci
npm test                 # 结构、路由、英文、回归、第二三版验收、构建校验
npm run build            # 重建 cases/、toolkit/r21.html、sitemap、search-index
npm run offline          # 构建后生成 offline/med-ai-handbook.zip
npm run share            # 把 assets/share-*.svg 导出为 1200×630 PNG
npm run perf             # 本机 Fast 3G 仿真三次冷缓存，写入 build/perf.json
npm run test:browser     # 需先启动本地 HTTP 服务与带 9223 调试端口的 Chrome
```

`npm test` 覆盖 DOM、路由、英文替换、关键交互与静态产物；不替代真实浏览器、键盘、窄屏与真实读者测试。`scan` 或 `validate` 发现问题时返回非零退出码。

## 内容口径

- 患者数据、病例与队列一律为合成或虚构；页内标注“构造数据”“虚构情境”。
- 六个医学主题首页采用编辑式信息架构：核心问题与学习路径、以 Agent 协作为主线的主题现场、紧凑文章目录、轻量资源与边界；不再把长手册、文章和资源表纵向堆成一页。
- 每个主题的 Agent 现场都包含 `PROJECT BRIEF`、三类主题专属 `AI APPLICATIONS`、项目负责人/执行 Agent/独立复核 Agent 三角色、四步 `AGENT RUN TRACE`、可核验产物片段与停止条件；任务书可复制，运行关卡支持点击和键盘切换。
- 六个主题都有独立 Agent 项目协作课（`#/{theme}/agent`）：项目负责人、执行 Agent、独立复核 Agent 三角色，任务书、证据盘点、可复核产物、独立验收四步关卡，以及可复制双语任务书、项目交付物、停止条件和相关课程。
- 统一学习中心不按学生/教师拆分，也不布置练习、作业或打卡；原本需要操作理解的内容改为动态或完整静态示范。
- 正文采用 Readability OS v3：16.5px / 1.85 行高、约 820px 阅读列、紧凑证据 Hero 与开放编辑式分节；桌面端只保留一条文内目录，手机端保留紧凑章节跳转，不在正文前重复展示首屏信息。
- 2026-12-09 起采用 Documentation System v4：首页改为无侧栏的文档入口，六个主题使用可扫描目录替代放射图，四步流程改为静态文档式步骤；正文标题使用技术文档层级，表格改为安静表头，代码块提供复制按钮，Agent 现场按“任务书 → 三角色 → 运行记录 → 产物 → 停止条件”的运行手册组织。
- NHANES 专题的 12→10→9 与权重是演示值；肺结节评分与分组是合成数据，不构成模型性能或临床结论。
- 三篇专题的官方资料只支持方法要点，不为站内合成数字、虚构患者或示例分组背书。
- 可复制模板只演示方法，不承诺直接用于真实未脱敏数据；影像模板区分“窗宽窗位演示”和“去标识化流程”。
- 外部资料标注访问条件；转载前回原站核对许可、版本与适用范围。资源卡与资料总表新增“登记字段”，但“入口级”不等于逐页审过全文。
- AI 披露生成器不预填任何事实性声明。
- 模板分享链接使用稳定 ID（`#/toolkit?r=r21`），筛选、分类和视图状态写进同一地址。
- 资料入口总表支持按名称或用途检索（`#/library/sources?q=...`），分区跳转保留资料页地址。

## 工程口径

- 分享卡片统一引用 `assets/share-*.png`（1200×630）；SVG 只作源文件，改完图跑 `npm run share`。
- `sitemap.xml` 只列 5 个真实页面地址，lastmod 取文件修改时间，不把 `#/...` 哈希路由写进去。
- 英文词典 JSON（`assets/en-dict.json`）只给测试与校验用，断网包只带 `en-dict.js`。
- 找不到的地址走 `404.html`，页面标 `noindex`。
- 页面生成日期写进页脚；内容核查日期单独标，不跟生成日期混用。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。最有用的三类贡献：

1. 带页面地址的纠错：说明哪一句、哪个数字、哪条来源不对，并给出可核查依据。
2. 一篇新的主题文章或进阶文章：按现有七段结构写，标明构造数据与适用范围。
3. 一条资源或一套模板：写清版本、访问条件、最后核查日期、最小输入与预期输出。

不接受把真实患者数据、密钥、未授权全文或本机私人路径提交到仓库。

## 自部署

```bash
git clone https://github.com/EbiomedProjects/med-ai-handbook.git
npm ci
npm test
npm run build
git add -A && git commit -m "update" && git push
```

仓库 Settings → Pages → Source 选 `main` / 根目录。轻首页、完整应用、预生成页与断网包都是纯静态文件。

## 许可

- 内容：[CC BY-SA 4.0](LICENSE)
- 代码片段：CC0 1.0

第三方资料继续遵守各自许可；仓库不保存密钥、令牌或患者信息。

## 项目课维护

在 `app.html` 的 `PROJECTS` 中编辑课程，每步包括中英两版的标题、操作、提问、示范、核对和纠错。进度只按项目与步号存入浏览器。若重排步骤，请更新存储版本。下载的 R 脚本由 `PROJECT_R` 提供，需与 `toolkit/nhanes-bmi.R` 一致。按课程入口下载 CDC 的 DEMO_J 与 BMX_J 到同一工作目录，运行 `Rscript --vanilla nhanes-bmi.R`。脚本的模拟开关为 `practice`，两套输出分别保存。仓库不附个体数据。

## 教学图版与模拟

首页与第一课使用 Wikimedia Commons 标注为公有领域的原图，分别为 [Gray 728](https://commons.wikimedia.org/wiki/File:Gray728.png)、[Gray 726](https://commons.wikimedia.org/wiki/File:Gray726.png) 和 [Cajal 1899](https://commons.wikimedia.org/wiki/File:PurkinjeCell.jpg)。两张大脑图是不同图版。模拟室使用固定分支和本地数据，不读取本机文件，不调用模型。组会示例引用 Gilson 等论文，其余三个场景使用站内模拟材料。
