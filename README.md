# 医学开放资源库

[在线网站](https://ebiomedprojects.github.io/med-ai-handbook/)按用途汇集医学教材与图谱、临床指南与沟通、文献与循证、科研统计、公卫数据、数字医学工具。打开[资源目录](https://ebiomedprojects.github.io/med-ai-handbook/#/library)可按领域、关键词和访问条件筛选 32 项资源。每项标注来源、主要用途、语言以及可读、许可或申请条件。外部资料的许可与使用条件以原站为准。

[数据库与接口](https://ebiomedprojects.github.io/med-ai-handbook/#/toolkit)提供 35 个入口的分类、用途、访问说明、接口地址和科研工具。原有 AI 课程、案例和详细操作保留在数字医学专题及完整目录中。

## 目录

| 章 | 内容 | 操作 |
|---|---|---|
| 第 0 章 | 先懂三件事：三种手、路径、没验过等于没有 | 0.1–0.3 |
| 第 1 章 | 最小的十个操作（一分钟级） | 1–10 |
| 第 2 章 | 文件与格式：批量改名、Word/PDF、三线表 | 11–20 |
| 第 3 章 | 装软件与配环境：三个 Python、乱码、留日志 | 21–27 |
| 第 4 章 | Skill：一个文件夹就是一套规矩 | 28–33 |
| 第 5 章 | MCP：给它接上外部工具 | 34–40 |
| 第 6 章 | 让它干一件完整的活 | 41–46 |
| 第 7 章 | 让它自己检查 | 47–51 |
| 第 8 章 | 多 agent：什么时候值得 | 52–55 |
| 任务篇 | 基线表 / 证据表 / 系统评价筛选 / 虚构病例 OCR / 稿件骨架 / 组会汇报 | T1–T6 |
| 附录 | 20 句可复制的话 / 报错速查 / 一周计划 / 术语表 / 事故复盘 | A–D |

“医学生 AI 实战”（`#/practice`）包含 14 个有材料、步骤、指令和参考答案的场景，覆盖课堂、循证、临床教学模拟、科研与使用披露。“公开 AI 课程”（`#/practice/resources`）导读 9 项公开资源，标明来源并直接链接原站，供读者自主选读。示例为原创教学场景，外部教材通过原文链接引用。

“AI Agent 实战教程”（`#/agents`）把 Hugging Face、Microsoft、Google ADK、LangGraph、OpenAI、VS Code、MCP 与 Agent Skills 的公开资料归纳为 11 节动手课程。每课带有场景、练习指令、验收和原文链接。

“案例实验室”（`#/lab`）提供 360 位虚构患者的三中心三表练习。可以按患者、中心和异常过滤，运行规则对照，看真实计算的交集、跨集重叠和 24 月分类 AUC，并下载原始数据、患者级审计表和只需 Python 标准库的计数复核脚本。

“科研协作复盘”汇总通用经验，以虚构数字和案例展示常见错误，“医学数据库与接口”和“参考标准”提供数据库导航、代码配方和研究报告指南。

本版保留全部详细页面，首页按用途分流。外部教程采用中文归纳及原文链接，许可说明见 [LICENSE](LICENSE)。

## 本地运行

整本手册是一个自包含的 `index.html`（内联 CSS/JS，无后端、无统计脚本）。双击即可打开。浏览器对本地文件的剪贴板权限可能有限；若复制按钮不可用，可手动选择文本复制。

## 非视觉功能检查

需要 Node.js 和 npm。首次在本目录运行 `npm ci`，之后运行 `npm test`。测试覆盖路由初始化、任务演示、案例与课程入口、数据筛选与审计、搜索、存储不可用时的降级；测试不会渲染视觉布局，也不能代替真实浏览器与辅助技术检查。`npm ci` 仅用于开发测试，读者打开静态页面不需要安装依赖。

## 自部署（GitHub Pages）

```bash
git init
git add index.html README.md LICENSE CONTRIBUTING.md package.json package-lock.json tests
git commit -m "publish"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

然后仓库 Settings → Pages → Source 选 `main` / 根目录，几分钟后可访问 `https://<你的用户名>.github.io/<仓库名>/`。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。三类贡献：纠错、补一个操作、补一个任务。格式固定，不接受没有"你怎么验"的内容。

## 许可

- 内容：[CC BY-SA 4.0](LICENSE)（署名—相同方式共享）
- 代码片段：CC0 1.0

会话中出现过的密钥、令牌、账号一律只记"存在性"，仓库内不复现任何凭据。
