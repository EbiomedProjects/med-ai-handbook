/* Non-visual DOM checks for the six medical-theme sections.
   These do not replace browser or accessibility testing. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'Expected the inline application script');

function setup({ hash = '#/', blockedStorage = false, reducedMotion = true } = {}) {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/app.html', href: 'file:///C:/site/app.html', replace(value) { this.hash = value; } };
  const memory = new Map();
  const localStorage = {
    getItem(key) { if (blockedStorage) throw Error('storage denied'); return memory.get(key) ?? null; },
    setItem(key, value) { if (blockedStorage) throw Error('storage denied'); memory.set(key, String(value)); }
  };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: reducedMotion }; }, IntersectionObserver };
  let copied = '';
  const navigator = { clipboard: { async writeText(value) { copied = value; } } };
  const URL = { createObjectURL() { return 'blob:sample'; }, revokeObjectURL() {} };
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, location, memory, context, getCopied: () => copied };
}
function go(app, hash) {
  app.location.hash = hash;
  vm.runInContext('render()', app.context, { timeout: 10000 });
}
const text = app => app.document.querySelector('#main').textContent;

async function main() {
  const app = setup();
  const ctx = app.context;
  const themes = vm.runInContext('MED_THEMES.map(t => ({id:t.id, name:t.name, no:t.no, slugs:medThemeArticles(t).map(a=>a.slug)}))', ctx);
  const playbooks = vm.runInContext('Object.entries(THEME_AGENT_PLAYBOOKS).map(([id,p]) => ({id,roles:p.roles.length,steps:p.steps.length,deliverables:p.deliverables.length,lessons:p.lessons.length,promptZh:!!p.prompt[0],promptEn:!!p.prompt[1]}))', ctx);
  assert.deepEqual(playbooks.map(p => p.id).sort(), themes.map(t => t.id).sort(), '六个主题都有专属 Agent 协作手册');
  assert.ok(playbooks.every(p => p.roles === 3 && p.steps === 4 && p.deliverables >= 5 && p.lessons >= 3 && p.promptZh && p.promptEn), '每本手册都有三角色、四步骤、交付物、停止条件与双语任务书');
  const articles = vm.runInContext('Object.values(MED_ARTICLES).map(a => ({slug:a.slug, theme:a.theme, title:a.title}))', ctx);

  /* ---------- 首页与导航 ---------- */
  assert.equal(app.document.querySelectorAll('.theme-directory-row').length, 6, '首页目录列出六个医学主题');
  assert.equal(app.document.querySelectorAll('.task-row a').length, 3, '首页列出三个任务入口');
  assert.equal(app.document.querySelectorAll('.topic-card').length, 3, '首页列出三篇可验收专题');
  assert.equal(app.document.querySelectorAll('.theme-directory-row, .task-row a, .topic-card').length, 12, '首页保留六主题、三任务、三专题的真实信息架构');
  assert.equal(app.document.querySelector('.latest-home'), null, '首页不再渲染空的“最新推送”占位');
  assert.equal(app.document.querySelectorAll('[data-console-tab]').length, 3, '证据工作台有来源、抽取、验收三个步骤');
  assert.equal(app.document.querySelectorAll('[data-ledger-group]').length, 6, '资源台账覆盖六类真实内容');
  assert.ok(app.document.getElementById('commandDialog'), '首页有快速搜索命令面板');
  assert.equal(app.document.querySelectorAll('.top-nav a[data-topnav]').length, 6, '六个栏目，课程归入学习中心');
  assert.ok(app.document.querySelector('.brand .med-brandmark svg'), '完整应用顶栏使用枢轴 M 原创 Logo');
  assert.match(html, /M15 47V18L32 35L49 18V47/, '完整应用内联枢轴 M 图形');
  assert.match(html, /rel="icon"[^>]+M15 47V18L32 35L49 18V47/, '完整应用 favicon 使用枢轴 M');
  const lightHome = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(lightHome, /class="brand-mark"[\s\S]{0,320}?<svg/, '轻首页顶栏使用枢轴 M 原创 Logo');
  assert.match(lightHome, /rel="icon"[^>]+M15 47V18L32 35L49 18V47/, '轻首页 favicon 使用枢轴 M');
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="themes"]'), '顶部导航有医学主题');
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="learn"]'), '顶部导航有学习路线');
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="resources"]'), '顶部导航有资料与工具');
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="about"]'), '顶部导航有站点说明');
  assert.equal(app.document.querySelector('.top-nav a[data-topnav="latest"]'), null, '顶部导航不再放空推文');
  assert.ok(app.document.querySelector('.sb-top a[data-nav="latest"]'), '侧栏保留全部推文入口');
  assert.ok(app.document.querySelector('.sb-top a[data-nav="latest"]').hidden, '无推文时侧栏入口隐藏');
  assert.equal(app.document.querySelectorAll('a[href^="#/cases"], a[href^="#/case/"]').length, 0, '页面不再有实例对照入口');
  assert.match(app.document.querySelector('#main h1').textContent, /医学生的 AI 实操手册/);
  assert.equal(app.document.querySelector(".ai-start a").getAttribute("href"), "#/roadmap");
  assert.ok(lightHome.includes('href="app.html#/ai/abstract"'));
  assert.equal(app.document.querySelector('.j-story img').getAttribute('src'), 'assets/cover-lung.webp');
  assert.ok(lightHome.includes('肺结节预测模型') && lightHome.includes('href="app.html#/topics/lung-nodule-check"'));
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="themes"]').getAttribute('href') === '#/map', '四组导航的医学主题落到主题索引');
  for (const th of themes) {
    assert.ok(app.document.querySelector('.sb-top a[href="#/' + th.id + '"]'), '侧栏有 ' + th.name);
  }
  assert.equal([...app.document.querySelectorAll('.top-nav a')].filter(a => /七个环节|操作手册|成品样本|完整任务|数据审计/.test(a.textContent)).length, 0, '顶部导航不再出现旧栏目名');
  assert.equal([...app.document.querySelectorAll('.sb-top a, .sb-top .sb-group-lbl')].filter(a => /七个环节|操作手册|成品样本|完整任务|合成数据审计|样本与审计|手册与实操/.test(a.textContent)).length, 0, '侧栏不再出现旧栏目名');
  assert.equal(app.document.querySelectorAll('#tree').length, 0, '侧栏不再重复挂一份主题文章目录');
  assert.ok(app.document.getElementById('pageNav'), '侧栏有本页导航');
  assert.ok(app.document.getElementById('sbBar'), '侧栏有阅读进度条');
  assert.equal(app.document.querySelectorAll('.toc').length, 0, '右侧重复目录已移除');
  assert.equal(app.document.querySelectorAll('.sb-badge').length, 0, '侧栏无计数徽标');
  const learnLink = app.document.querySelector('.sb-top a[href="#/roadmap"]');
  assert.ok(learnLink && /^学习中心$/.test(learnLink.textContent), '侧栏把统一学习中心合成一个入口');
  assert.equal(app.document.querySelectorAll('.sb-top a[href="#/agents"], .sb-top a[href="#/practice/resources"]').length, 0, '侧栏不再单列课程与公开课');
  assert.ok(app.document.querySelector('.sb-top a[href="#/library/sources"]'), '侧栏直达 135 条资料入口');
  go(app, '#/roadmap');
  assert.equal(app.document.querySelectorAll('.lh-path').length, 3, '学习中心列出三步入门路线');
  assert.equal(app.document.querySelectorAll('.lh-tab').length, 5, '学习中心有入门、任务、示范、课程、公开课五个分组');
  assert.ok(app.document.querySelector('.lh-tab[href="#/roadmap?tab=demo"]'), '合并页有动态示范入口');
  assert.doesNotMatch(app.document.querySelector('#main').textContent, /完成练习|布置练习|提交作业|打卡任务/, '统一学习页不布置练习');
  go(app, '#/roadmap?tab=course');
  assert.equal(app.document.querySelectorAll('.lh-course').length, vm.runInContext('AGENT_LESSONS.length', ctx), '站内课程全部列出');
  assert.ok(app.document.querySelector('.lh-course[href="#/agents/first-run"]'), '课程条目直达单节页');
  assert.ok(vm.runInContext('AGENT_LESSONS.every(l => !("steps" in l) && !("prompt" in l) && !("check" in l))', ctx), '站内课程不再要求读者动手');
  const lessons = vm.runInContext('AGENT_LESSONS.map(l => ({slug:l.slug, rows:l.trace.length}))', ctx);
  for (const lesson of lessons) {
    go(app, '#/agents/' + lesson.slug);
    const lmain = app.document.querySelector('#main');
    assert.deepEqual([...lmain.querySelectorAll('h2')].map(h => h.textContent.trim()), ['场景', '它是怎么被交代的', '过程', '产物', '看懂这几点', '再往里看一层', '边界', '出处'], lesson.slug + ' 按演示结构展开');
    assert.equal(lmain.querySelectorAll('.demo-trace tbody tr').length, lesson.rows, lesson.slug + ' 过程表行数与数据一致');
    assert.ok(lmain.querySelector('.demo-out'), lesson.slug + ' 有产物片段');
    assert.ok(lmain.querySelectorAll('.demo-points li').length >= 2, lesson.slug + ' 列出该看懂的要点');
    assert.equal(lmain.querySelector('#copy-lesson-prompt'), null, lesson.slug + ' 不再有复制按钮');
    assert.doesNotMatch(lmain.textContent, /练习|下载|跟着做|自己试|请读者/, lesson.slug + ' 不要求读者自己试');
  }
  go(app, '#/roadmap?tab=open');
  assert.equal(app.document.querySelectorAll('.lh-card').length, vm.runInContext('Object.keys(PUBLIC_COURSES).length', ctx), '公开课程全部列出');
  go(app, '#/agents');
  assert.ok(app.document.querySelector('.lh-course'), '旧课程入口落到合并页');
  go(app, '#/practice/resources');
  assert.ok(app.document.querySelector('.lh-card'), '旧公开课入口落到合并页');

  /* ---------- 主题页 ---------- */
  for (const th of themes) {
    go(app, '#/' + th.id);
    const main = app.document.querySelector('#main');
    assert.equal(main.querySelectorAll('h1').length, 1);
    assert.match(main.querySelector('h1').textContent, new RegExp(th.name));
    assert.ok(app.document.body.classList.contains('med-page'), th.name + ' 使用主题页版式');
    assert.ok(main.querySelector('.theme-index[data-theme-overview="' + th.id + '"]'), th.name + ' 使用新的主题概览结构');
    assert.ok(main.querySelector('.theme-hero-question'), th.name + ' 首屏保留一个核心问题');
    assert.equal(main.querySelectorAll('.theme-rail a').length, 6, th.name + ' 可以在六个主题间切换');
    assert.equal(main.querySelectorAll('.theme-subnav button').length, 4, th.name + ' 主题章节导航固定为四段');
    assert.equal(main.querySelectorAll('.theme-section').length, 4, th.name + ' 首页按概览、Agent 现场、文章目录、资源与边界组织');
    assert.ok(main.querySelector('.theme-scene-grid'), th.name + ' 有主题专属 Agent 协作现场');
    assert.ok(main.querySelector('.theme-agent-scene-section'), th.name + ' Agent 协作是主题首页独立主场景');
    assert.ok(main.querySelector('.scene-brief-card [data-scene-copy-brief]'), th.name + ' Agent 现场提供可复制任务书');
    assert.match(main.querySelector('.scene-brief-card').textContent, /PROJECT\.md/, th.name + ' 现场任务书要求建立项目状态文件');
    assert.equal(main.querySelectorAll('.scene-ai-apps li').length, 3, th.name + ' 现场列出三类具体 AI 应用');
    assert.equal(main.querySelectorAll('.scene-role').length, 3, th.name + ' 现场展示负责人、执行 Agent、独立复核 Agent');
    assert.equal(main.querySelectorAll('[data-scene-gate]').length, 4, th.name + ' 现场展示四步 Agent 运行关卡');
    assert.equal(main.querySelectorAll('.scene-run-panel').length, 4, th.name + ' 四步运行关卡都有详情面板');
    assert.equal(main.querySelectorAll('.scene-run-panel:not([hidden])').length, 1, th.name + ' 默认只展示一个运行关卡');
    assert.ok(main.querySelector('.scene-artifact pre'), th.name + ' 现场给出可核验产物片段');
    assert.ok(main.querySelector('.scene-stop'), th.name + ' 现场写明停止条件');
    const sceneSecond = main.querySelector('[data-scene-gate="1"]');
    sceneSecond.click();
    assert.equal(sceneSecond.getAttribute('aria-selected'), 'true', th.name + ' Agent 运行关卡可点击切换');
    assert.equal(main.querySelectorAll('.scene-run-panel:not([hidden])').length, 1, th.name + ' 切换后仍只展示一个运行关卡');
    main.querySelector('[data-scene-copy-brief]').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.match(main.querySelector('[data-scene-copy-status]').textContent, /已复制/, th.name + ' 现场任务书复制有成功反馈');
    assert.equal(main.querySelectorAll('.theme-article-row').length, th.slugs.length, th.name + ' 文章目录列出全部文章');
    assert.equal(main.querySelectorAll('.theme-resource-item').length, vm.runInContext('MED_THEMES.find(t => t.id === "' + th.id + '").resources.length', ctx), th.name + ' 常用资源保持轻量列表');
    assert.ok(main.querySelector('.theme-project-teaser a[href="#/' + th.id + '/agent"]'), th.name + ' 首页提供独立 Agent 项目课入口');
    assert.equal(main.querySelector('[data-theme-agent]'), null, th.name + ' Agent 长手册不再堆在主题首页');
    assert.ok([...app.document.querySelectorAll('.top-nav a.on')].some(a => a.dataset.topnav === 'themes'), '顶部导航高亮医学主题 ' + th.name);
    assert.ok([...app.document.querySelectorAll('.sb-top a.on')].some(a => a.getAttribute('href') === '#/' + th.id), '侧栏高亮 ' + th.name);
    assert.ok(app.document.querySelectorAll('#pageNav button').length > 0, th.name + ' 侧栏列出本页段落');
    assert.doesNotMatch(main.textContent, /完成练习|提交作业|提交答案|请读者完成/);

    go(app, '#/' + th.id + '/agent');
    const agentMain = app.document.querySelector('#main');
    assert.ok(agentMain.querySelector('.theme-agent-page'), th.name + ' Agent 项目课使用独立页面');
    assert.match(agentMain.querySelector('h1').textContent, /Agent|角色|项目|协作|循证|沟通|影像|组学|队列|复盘/);
    assert.ok(agentMain.querySelector('[data-theme-agent="' + th.id + '"]'), th.name + ' 独立页保留完整协作手册');
    assert.equal(agentMain.querySelectorAll('.theme-agent-role').length, 3, th.name + ' 列出负责人、执行与独立复核三个角色');
    assert.equal(agentMain.querySelectorAll('[data-theme-agent-step]').length, 4, th.name + ' 协作流程固定为四步');
    assert.equal(agentMain.querySelectorAll('.theme-agent-panel').length, 4, th.name + ' 四个步骤都有可切换面板');
    assert.equal(agentMain.querySelectorAll('.theme-agent-panel:not([hidden])').length, 1, th.name + ' 默认只展示一个步骤');
    assert.match(agentMain.querySelector('[data-theme-agent-prompt]').textContent, /PROJECT\.md/, th.name + ' 任务书要求建立项目状态文件');
    assert.ok(agentMain.querySelectorAll('.theme-agent-output code').length >= 5, th.name + ' 至少列出五份项目交付物');
    assert.ok(agentMain.querySelector('.theme-agent-stop'), th.name + ' 写明停止条件');
    assert.ok(agentMain.querySelectorAll('.theme-agent-links a[href^="#/agents/"]').length >= 3, th.name + ' 连接至少三节 Agent 课程');
    assert.ok(agentMain.querySelector('.theme-agent-page-foot a[href="#/' + th.id + '"]'), th.name + ' 可以返回主题概览');
    assert.ok([...app.document.querySelectorAll('.top-nav a.on')].some(a => a.dataset.topnav === 'themes'), 'Agent 项目页仍高亮医学主题 ' + th.name);
    assert.ok([...app.document.querySelectorAll('.sb-top a.on')].some(a => a.getAttribute('href') === '#/' + th.id), 'Agent 项目页侧栏高亮 ' + th.name);
    const secondStep = agentMain.querySelector('[data-theme-agent-step="1"]');
    secondStep.click();
    assert.equal(secondStep.getAttribute('aria-selected'), 'true', th.name + ' 步骤按钮可切换');
    assert.equal(agentMain.querySelectorAll('.theme-agent-panel:not([hidden])').length, 1, th.name + ' 切换后仍只展示一个步骤');
    assert.doesNotMatch(agentMain.textContent, /完成练习|提交作业|提交答案|请读者完成/);
  }
  go(app, '#/clinical?section=theme-articles');
  assert.ok(app.document.querySelector('.theme-index[data-theme-overview="clinical"]'), '主题章节深链仍渲染主题概览');

  /* ---------- 文章页 ---------- */
  const sectionIds = ['sec-problem', 'sec-materials', 'sec-workflow', 'sec-method', 'sec-results', 'sec-quality', 'sec-sources'];
  const sectionNames = ['问题', '材料来源', '完整流程', '方法解释', '成果与图表', '质量说明', '来源'];
  const minChars = { 'sec-problem': 60, 'sec-materials': 90, 'sec-workflow': 90, 'sec-method': 70, 'sec-results': 60, 'sec-quality': 60, 'sec-sources': 40 };
  for (const art of articles) {
    go(app, '#/' + art.theme + '/' + art.slug);
    const main = app.document.querySelector('#main');
    const h1 = main.querySelector('h1');
    assert.ok(h1, art.slug + ' 有标题');
    assert.equal(h1.textContent, art.title);
    const blocks = [...main.querySelectorAll('section.blk')];
    const ids = blocks.map(b => b.id).filter(Boolean);
    for (const id of sectionIds) assert.ok(ids.includes(id), art.slug + ' 缺少 ' + id);
    const ordered = ids.filter(id => sectionIds.includes(id));
    assert.deepEqual(ordered, sectionIds, art.slug + ' 七个部分顺序固定');
    sectionIds.forEach((id, i) => {
      const blk = main.querySelector('#' + id);
      const len = blk.textContent.replace(/^\s*\d+\s*/, '').trim().length;
      assert.ok(len >= minChars[id], art.slug + ' · ' + sectionNames[i] + ' 正文过短：' + len);
    });
    assert.ok(main.querySelector('.reader-proof'), art.slug + ' 首屏保留证据契约');
    assert.equal(main.querySelectorAll('.reader-proof-row').length, 3, art.slug + ' 证据契约包含数据、过程与产物');
    assert.ok(!main.querySelector('.medv-brief, .medv-nature'), art.slug + ' 不在正文前重复首屏信息');
    assert.ok(main.querySelectorAll('.reader-jump button').length >= 7, art.slug + ' 文内跳转覆盖七个正文部分');
    const rel = main.querySelectorAll('.medv-rel a').length;
    assert.ok(rel >= 1, art.slug + ' 至少一条相关阅读');
    assert.ok(main.querySelector('.page-foot .pf-links a'), art.slug + ' 有上下篇导航');
    assert.doesNotMatch(main.textContent, /完成练习|提交作业|提交答案|请读者完成/);
    // 表格结构：凡是有表，必须有 thead 与 th
    main.querySelectorAll('table').forEach(tb => {
      assert.ok(tb.querySelector('thead th'), art.slug + ' 的表格缺少表头');
      const rows = tb.querySelectorAll('tbody tr').length;
      assert.ok(rows > 0, art.slug + ' 的表格缺少数据行');
    });
    // 不允许出现没有主体的图表占位被写成结果
    main.querySelectorAll('.medv-fig').forEach(fig => {
      assert.match(fig.textContent, /方案|图注|未生成|不提供/, art.slug + ' 的图表框必须说明只是编排方案');
    });
    assert.ok(!/<img/i.test(main.innerHTML), art.slug + ' 不嵌入伪造图像');
    const prevHash = app.location.hash;
    assert.equal(prevHash, '#/' + art.theme + '/' + art.slug);
  }
  assert.equal(articles.length, vm.runInContext('Object.keys(MED_ARTICLES).length', ctx), '文章数与数据表一致');
  const caseCounts = vm.runInContext('RESULT_STORIES.reduce((m, x) => (m[x.target] = (m[x.target] || 0) + 1, m), {})', ctx);
  assert.equal(Object.values(caseCounts).reduce((a, b) => a + b, 0), 24, '24 条实例已分配到文章');
  for (const [slug, count] of Object.entries(caseCounts)) {
    const art = articles.find(a => a.slug === slug);
    assert.ok(art, '实例目标文章存在：' + slug);
    go(app, '#/' + art.theme + '/' + slug);
    assert.equal(app.document.querySelectorAll('#main .inline-case').length, count, slug + ' 嵌入对应实例');
    assert.ok(app.document.querySelector('#main .inline-case .ic-take'), slug + ' 实例有可迁移结论');
  }

  /* ---------- 旧栏目路径重定向 ---------- */
  const redirects = { '#/work': '#/clinical', '#/work/read': '#/clinical', '#/v2': '#/evidence', '#/v2/10.3': '#/evidence', '#/tasks': '#/clinical', '#/t1': '#/clinical', '#/results': '#/clinical', '#/lab': '#/imaging', '#/lab/case/3': '#/imaging' };
  for (const [from, to] of Object.entries(redirects)) {
    const fresh = setup({ hash: from });
    assert.equal(fresh.location.hash, to, from + ' 重定向到 ' + to);
    go(fresh, fresh.location.hash);
    assert.ok(fresh.document.querySelector('#main h1'), from + ' 重定向后仍有页面');
  }
  const deep = setup({ hash: '#/results/sbar-demo' });
  assert.equal(deep.location.hash, '#/communication/sbar-handover', '旧成品条目落到对应新文章');

  /* ---------- 搜索已移除 ---------- */
  assert.ok(!app.document.getElementById('searchBtn'), '顶栏不再有搜索按钮');
  assert.ok(!app.document.getElementById('sbox'), '搜索弹层已删除');
  assert.ok(!vm.runInContext('typeof hits', ctx).match(/function/), '搜索命中函数已删除');

  /* ---------- 保留栏目 ---------- */
  go(app, '#/agents');
  assert.ok(app.document.querySelector('.lh-course'), 'Agent 课程已并入学习页');
  assert.equal(app.document.querySelector('.top-nav a[data-topnav="themes"]').classList.contains('on'), false, '课程页不误亮医学主题');
  go(app, '#/toolkit');
  assert.equal(app.document.querySelectorAll('[data-tk-view]').length, 4);
  assert.equal(app.document.querySelectorAll('.tk-card').length, 109);
  go(app, '#/refs/7');
  assert.match(app.document.querySelector('#ref-7').textContent, /STROBE/);
  go(app, '#/library');
  assert.equal(app.document.querySelector('#med-count').textContent, '49 项资源');
  go(app, '#/latest');
  assert.match(app.document.querySelector('#main h1').textContent, /全部推文/);
  assert.match(app.document.querySelector('#main').textContent, /敬请期待/);
  go(app, '#/cases');
  assert.equal(app.location.hash, '#/latest', '旧实例目录回落到全部推文');
  const oldCase = setup({ hash: '#/case/cohort' });
  vm.runInContext('render()', oldCase.context, { timeout: 10000 });
  assert.equal(oldCase.location.hash, '#/imaging/prediction-target-and-timing', '旧实例条目落到对应文章');
  go(app, '#/distill');
  assert.equal(app.document.querySelectorAll('.theme-article-row').length, 6, '科研协作复盘成为第六个主题');
  assert.match(app.document.querySelector('#main h1').textContent, /科研协作复盘/);
  go(app, '#/adv');
  assert.ok(app.document.querySelector('#main h1'));
  go(app, '#/roadmap');
  assert.ok(app.document.querySelector('.lh-path'));
  go(app, '#/practice/resources');
  assert.equal(app.document.querySelectorAll('.lh-card').length, 9, '公开课程页仍可打开');

  /* ---------- 资料入口总表（135 条） ---------- */
  const srcs = vm.runInContext('MED_SOURCES.map(s => ({n:s.n, name:s.name, url:s.url, zh:s.zh||"", level:s.level, use:s.use, sec:s.sec}))', ctx);
  assert.equal(srcs.length, 135, '资料入口总表 135 条');
  assert.equal(new Set(srcs.map(s => s.n)).size, 135, '入口编号唯一');
  assert.ok(srcs.every(s => /^https:\/\//.test(s.url)), '入口均为 https 官方地址');
  assert.ok(srcs.every(s => s.level && s.use), '每条都有来源层次与用途说明');
  go(app, '#/library/sources');
  assert.equal(app.document.querySelectorAll('.srcsec').length, 10, '入口按用途分 10 组');
  assert.equal(app.document.querySelectorAll('.src-table tbody tr').length, 135, '页面列出全部 135 条');
  assert.equal(app.document.querySelectorAll('.src-table a[href^="https://"]').length, 135, '每条都能点开官方入口');
  assert.ok(app.document.querySelectorAll('.srczh').length >= 50, '英文原名后配中文译名');
  assert.equal(app.document.querySelectorAll('.src-api-list a').length, srcs.filter(s => /API/.test(s.name)).length, '接口速查覆盖全部 API 条目');
  assert.match(app.document.querySelector('#main h1').textContent, /135/);
  go(app, '#/library/sources?item=042');
  assert.equal(app.document.querySelectorAll('.src-hit').length, 1, '可按编号定位单条入口');
  go(app, '#/toolkit');
  assert.ok(app.document.querySelector('.tk-src-link'), '接口页可跳到资料入口总表');
  assert.match(html, /\.medv-art \.blk p a\[href\][^{]*\{[^}]*text-decoration:underline/, '正文链接以下划线区分');
  assert.match(html, /\.src-table a\[href\][^{]*\{[^}]*text-decoration:underline/, '入口表链接以下划线区分');

  /* ---------- 深链定位到具体内容 ---------- */
  go(app, '#/');
  assert.ok(app.document.getElementById('med-home-search'), '首页保留资源搜索入口');
  go(app, '#/toolkit?d=5');
  assert.equal(app.document.querySelectorAll('.tk-hit').length, 1, '接口命中定位到具体卡片');
  assert.equal(app.document.querySelector('.tk-hit').getAttribute('tabindex'), '-1', '数据库命中项可接收焦点');
  go(app, '#/agent-guide/sources?item=A012');
  assert.equal(app.document.querySelectorAll('.agent-src-hit').length, 1, '教程命中定位到具体条目');
  go(app, '#/agent-guide/sources');
  assert.equal(vm.runInContext('AGENT_SOURCES.length', ctx), 95, '教程资料库 95 条');
  assert.equal(vm.runInContext('AGENT_SOURCES.filter(s => agentSourceKind(s.n) === "公开课").length', ctx), 20, '公开课补到 20 条');
  assert.equal(app.document.querySelectorAll('[data-srcgroup="A"] tbody tr').length, 20, 'A 组列出全部课程');
  assert.match(app.document.querySelector('#main').textContent, /「先修」是什么/, '先修有就地解释');

  /* ---------- 地图页与复制 ---------- */
  go(app, '#/map');
  for (const th of themes) {
    assert.ok(app.document.querySelector('#main a[href="#/' + th.id + '"]'), '地图页含 ' + th.name);
  }
  assert.equal(app.document.querySelectorAll('#main a[href="#/v2"], #main a[href="#/tasks"], #main a[href="#/lab"], #main a[href="#/work"]').length, 0, '地图页不再列旧栏目入口');
  assert.ok(vm.runInContext('COPYTXT.all.split("\\n").every(x => x.startsWith("#/"))', ctx));
  assert.doesNotMatch(vm.runInContext('COPYTXT.all', ctx), /private|^null/m);

  /* ---------- 样式与结构约束 ---------- */
  assert.equal([...app.document.querySelectorAll('script[src], link[rel="stylesheet"][href], img[src], iframe[src]')]
    .filter(el => /^https?:/i.test(el.getAttribute('src') || el.getAttribute('href') || '')).length, 0, '无远程运行时资源');
  assert.ok(vm.runInContext('AGENT_SOURCES.filter(s => s.u).length', ctx) >= 11, '教程资料库保留官方外链条目');
  assert.match(html, /--doc-size:\s*17px/, '正文使用统一阅读字号');
  assert.match(html, /body\.reader-page \.reader-jump\{display:none\}/, '桌面端只保留一个文内导航');
  assert.match(html, /body\.reader-page \.sb-page\{display:none\}/, '桌面端侧栏不再重复本文目录');
  assert.ok(!/<div class="medv-fig">[^<]*<img/.test(html), '图表框内不含图片');

  /* ---------- 链接完整性：站内 hash 都必须能渲染 ---------- */
  const hashes = [...new Set([...html.matchAll(/href="#\/([a-z0-9\-/.?=&%]*)/gi)].map(m => '#/' + m[1]).filter(h => h.length > 2 && !h.endsWith('/')))];
  const known = new Set(['#/', ...themes.map(t => '#/' + t.id), ...articles.map(a => '#/' + a.theme + '/' + a.slug)]);
  const unresolved = [];
  for (const h of hashes) {
    if (known.has(h)) continue;
    const probe = setup({ hash: h });
    if (probe.location.hash !== h) go(probe, probe.location.hash);
    if (!probe.document.querySelector('#main').children.length) unresolved.push(h);
  }
  assert.equal(unresolved.length, 0, '存在无法渲染的站内链接：' + unresolved.join(', '));

  const blocked = setup({ blockedStorage: true });
  go(blocked, '#/clinical/nhanes-bmi-sbp');
  assert.match(blocked.document.querySelector('#main h1').textContent, /NHANES/);
  console.log(`PASS: 6 themes, ${articles.length} articles, ${hashes.length} internal anchors, legacy redirects, 12 homepage entries, evidence console, homepage search, kept sections.`);
  console.log('Non-visual checks only: inspect layouts and assistive technology in a real browser.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
