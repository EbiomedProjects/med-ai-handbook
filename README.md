# 医学 AI 分享站 · Med AI Hub

面向医学生、医学教师与医学研究者的静态站：六个医学主题、31 篇完整正文、三篇可验收专题、26 篇进阶文章、11 节站内课程、49 张资源卡、135 条资料入口、109 个数据库与接口条目、27 套科研模板。中文为原文，可切到英文；无后端、无第三方脚本，英文词典按需加载。

**线上**：https://ebiomedprojects.github.io/med-ai-handbook/
**本地**：打开 `index.html`（轻首页）；完整应用在 `app.html`，所有旧 `#/...` 深链接会自动转到 `app.html#/...`。

## 站点构成

| 模块 | 内容 | 入口 |
|---|---|---|
| 轻首页 | 首屏只含用途、三个任务入口、SBAR 精选与两条延伸；gzip 约 5.5 KB | `/` |
| 完整应用 | 六个主题、31 篇文章、课程、资源、模板与检索 | `app.html#/...` |
| 医学主题 | 临床与人群、基础实验与组学、影像与预测模型、循证与论文写作、教学与健康沟通、科研协作复盘；每页按“概览 → Agent 协作现场 → 文章目录 → 资源与边界”组织，Agent 项目课独立成页 | `#/clinical` 等；项目课为 `#/clinical/agent` 等 |
| 三篇专题 | NHANES 分母与权重、SBAR 逐句核验、肺结节阈值与分组 | `#/topics` |
| 跨栏目检索 | 265 个条目：文章、专题、资源说明、资料入口、模板、课程、Agent 课；十个验收词 | `#/search` |
| 统一学习中心 | 3 条任务路线、3 组动态示范、11 节站内演示、9 门公开课；不区分师生，不布置练习；专题含验收卡、官方印证资料与可选教学应用包 | `#/roadmap` |
| 科研模板 | 27 套 Python / R 模板，稳定 ID `r1…r27`；带输入、产物、失败样例与验收卡 | `#/toolkit` |
| 资源与接口 | 49 张资源卡、135 条资料入口、109 个数据库与接口；有版本/语言/访问/许可/核查字段 | `#/library`、`#/library/sources` |
| 预生成正文 | SBAR、森林图、模板 21 的独立静态页，禁用 JavaScript 也能读 | `cases/sbar.html` 等 |
| 参考标准 | ICMJE / CONSORT-AI / CLAIM / TRIPOD+AI 等 36 条 | `#/refs` |
| 全部入口 | 站内地址总表 | `#/map` |

## 文件结构

```text
index.html          轻首页（首屏预算；不含完整应用与词典）
app.html            完整应用（HTML + CSS + JS；英文词典外置）
cases/              预生成静态正文：sbar.html、forest.html
toolkit/r21.html    预生成模板 21
assets/share-*.svg  分享图（1200×630）
assets/share-*.png  分享图 PNG 导出
assets/en-dict.js   英文词典（英文模式按需加载）
search-index.json   265 条跨栏目索引
sitemap.xml         规范链接与入口清单
offline/            断网包（ZIP + manifest）
build/
  build.cjs         生成静态页、sitemap、检索索引
  validate.cjs      字段、引用、样本流转与检索覆盖校验
  check-learning-browser.cjs  学习中心、文章、专题、六主题 Agent 协作现场、资料库与工具页的浏览器矩阵、可读性与交互验收
  offline.ps1       生成断网 ZIP
tests/
  smoke.cjs         结构、路由、旧链接、课程与资源
  scan.cjs          52 条主路由与站内锚点
  i18n.cjs          104 条路由的英文覆盖与侧栏一致性
  regressions.cjs   搜索转义、稳定模板链接、未知路由、森林图等
  v2.cjs            专题、跨栏目检索、证据契约、登记字段、静态页与预算
REVIEW.md           五项试读任务与记录表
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
- 正文采用 Readability OS v3：17px / 1.85 行高、约 760px 阅读列、紧凑证据 Hero 与开放编辑式分节；桌面端只保留一条文内目录，手机端保留紧凑章节跳转，不在正文前重复展示首屏信息。
- 2026-12-09 起采用 Documentation System v4：首页改为无侧栏的文档入口，六个主题使用可扫描目录替代放射图，四步流程改为静态文档式步骤；正文标题使用技术文档层级，表格改为安静表头，代码块提供复制按钮，Agent 现场按“任务书 → 三角色 → 运行记录 → 产物 → 停止条件”的运行手册组织。
- NHANES 专题的 12→10→9 与权重是演示值；肺结节评分与分组是合成数据，不构成模型性能或临床结论。
- 三篇专题的官方资料只支持方法要点，不为站内合成数字、虚构患者或示例分组背书。
- 可复制模板只演示方法，不承诺直接用于真实未脱敏数据；影像模板区分“窗宽窗位演示”和“去标识化流程”。
- 外部资料标注访问条件；转载前回原站核对许可、版本与适用范围。资源卡与资料总表新增“登记字段”，但“入口级”不等于逐页审过全文。
- AI 披露生成器不预填任何事实性声明。
- 模板分享链接使用稳定 ID（`#/toolkit?r=r21`），筛选、分类和视图状态写进同一地址。
- 资料入口总表支持按名称或用途检索（`#/library/sources?q=...`），分区跳转保留资料页地址。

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
