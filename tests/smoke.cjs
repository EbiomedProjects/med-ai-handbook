/* Non-visual DOM checks for the five medical-theme sections.
   These do not replace browser or accessibility testing. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'Expected the inline application script');

function setup({ hash = '#/', blockedStorage = false, reducedMotion = true } = {}) {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/index.html', href: 'file:///C:/site/index.html', replace(value) { this.hash = value; } };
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
  const articles = vm.runInContext('Object.values(MED_ARTICLES).map(a => ({slug:a.slug, theme:a.theme, title:a.title}))', ctx);

  /* ---------- 首页与导航 ---------- */
  assert.equal(app.document.querySelectorAll('.cat-list li').length, 13, '首页目录：5 个主题 + 8 个保留栏目');
  assert.match(app.document.querySelector('#main h1').textContent, /医学 AI 分享站/);
  for (const th of themes) {
    assert.equal(app.document.querySelectorAll('.cat-list a[href="#/' + th.id + '"]').length, 1, th.name + ' 出现在首页目录');
    assert.equal(app.document.querySelectorAll('.cat-list a[href="#/' + th.id + '"]')[0].querySelector('.cat-no').textContent, th.no);
    assert.ok(app.document.querySelector('.top-nav a[data-topnav="' + th.id + '"]'), '顶部导航有 ' + th.name);
    assert.ok(app.document.querySelector('.sb-top a[href="#/' + th.id + '"]'), '侧栏有 ' + th.name);
  }
  assert.equal([...app.document.querySelectorAll('.top-nav a')].filter(a => /七个环节|操作手册|成品样本|完整任务|数据审计/.test(a.textContent)).length, 0, '顶部导航不再出现旧栏目名');
  assert.equal([...app.document.querySelectorAll('.sb-top a, .sb-top .sb-group-lbl')].filter(a => /七个环节|操作手册|成品样本|完整任务|合成数据审计|样本与审计|手册与实操/.test(a.textContent)).length, 0, '侧栏不再出现旧栏目名');
  assert.equal(app.document.querySelectorAll('#tree .tree-ch').length, 5, '侧栏树在首页显示五个主题');
  assert.equal(app.document.querySelectorAll('#tree .tree-ch.open').length, 0, '首页树保持折叠');
  assert.equal(app.document.querySelectorAll('.sb-badge').length, 0, '侧栏无计数徽标');

  /* ---------- 主题页 ---------- */
  for (const th of themes) {
    go(app, '#/' + th.id);
    const main = app.document.querySelector('#main');
    assert.equal(main.querySelectorAll('h1').length, 1);
    assert.match(main.querySelector('h1').textContent, new RegExp(th.name));
    assert.ok(app.document.body.classList.contains('med-page'), th.name + ' 使用主题页版式');
    assert.equal(app.document.querySelectorAll('.medv-item').length, th.slugs.length, th.name + ' 列出全部文章');
    assert.equal(app.document.querySelectorAll('.medv-jump a').length, th.slugs.length, th.name + ' 文内跳转覆盖全部文章');
    assert.ok([...app.document.querySelectorAll('.top-nav a.on')].some(a => a.dataset.topnav === th.id), '顶部导航高亮 ' + th.name);
    assert.ok([...app.document.querySelectorAll('.sb-top a.on')].some(a => a.getAttribute('href') === '#/' + th.id), '侧栏高亮 ' + th.name);
    assert.equal(app.document.querySelectorAll('#tree .tree-ch.open').length, 1, th.name + ' 侧栏树展开本主题');
    assert.equal(app.document.querySelectorAll('#tree .tree-item').length, th.slugs.length);
    assert.ok(main.querySelector('.res-table table'), th.name + ' 资源表使用统一表格结构');
    assert.match(main.querySelector('.res-table thead').textContent, /能解决什么问题/);
    assert.doesNotMatch(main.textContent, /完成练习|提交作业|提交答案|请读者完成/);
  }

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
    assert.ok(main.querySelector('.medv-nature'), art.slug + ' 标明场景性质');
    assert.ok(main.querySelector('.medv-brief'), art.slug + ' 有首屏三联');
    assert.ok(main.querySelectorAll('.medv-jump a').length === 7, art.slug + ' 文内跳转 7 个');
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

  /* ---------- 搜索 ---------- */
  assert.ok(vm.runInContext('hits("NHANES").some(r => r.h === "#/clinical/nhanes-bmi-sbp")', ctx), '搜索命中临床文章');
  assert.ok(vm.runInContext('hits("SBAR").some(r => r.h === "#/communication/sbar-handover")', ctx), '搜索命中沟通文章');
  assert.ok(vm.runInContext('hits("ΔCq").some(r => r.h === "#/omics/microscopy-qpcr")', ctx), '搜索命中 qPCR 文章');
  assert.ok(vm.runInContext('hits("混淆矩阵").some(r => r.h === "#/imaging/lung-nodule-validation")', ctx), '搜索命中影像文章');
  assert.ok(vm.runInContext('hits("PRISMA").some(r => r.h === "#/evidence/systematic-review-forest")', ctx), '搜索命中系统评价文章');
  assert.ok(!vm.runInContext('hits("去标识化").some(r => r.h.startsWith("#/v2"))', ctx), '搜索不再返回已下线的手册路由');

  /* ---------- 保留栏目 ---------- */
  go(app, '#/agents');
  assert.ok(app.document.querySelector('#ag-pat-body'), 'Agent 课程保留');
  assert.ok(app.document.querySelector('.top-nav a[data-topnav="clinical"]').classList.contains('on') === false);
  go(app, '#/toolkit');
  assert.equal(app.document.querySelectorAll('[data-tk-view]').length, 4);
  assert.equal(app.document.querySelectorAll('.tk-card').length, 109);
  go(app, '#/refs/7');
  assert.match(app.document.querySelector('#ref-7').textContent, /STROBE/);
  go(app, '#/library');
  assert.equal(app.document.querySelector('#med-count').textContent, '50 项资源');
  go(app, '#/cases');
  assert.ok(app.document.querySelector('.start-grid'));
  go(app, '#/distill');
  assert.ok(app.document.querySelector('#ds-cindex-detail'));
  go(app, '#/adv');
  assert.ok(app.document.querySelector('#main h1'));
  go(app, '#/roadmap');
  assert.ok(app.document.querySelector('.path-step'));
  go(app, '#/practice/resources');
  assert.equal(app.document.querySelectorAll('.public-course-grid article').length, 9, '公开课程页仍可打开');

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
  assert.ok(vm.runInContext('hits("pubmed user guide").map(x => x.h)', ctx).includes('#/library/sources?item=001'), '搜索能命中入口总表');
  assert.match(html, /\.medv-art \.blk p a\[href\][^{]*\{[^}]*text-decoration:underline/, '正文链接以下划线区分');
  assert.match(html, /\.src-table a\[href\][^{]*\{[^}]*text-decoration:underline/, '入口表链接以下划线区分');

  /* ---------- 搜索落到具体内容 ---------- */
  go(app, '#/');
  const homeForm = app.document.getElementById('med-home-search');
  homeForm.querySelector('input').value = 'NHANES';
  homeForm.onsubmit({ preventDefault() {} });
  assert.equal(app.location.hash, '#/search?q=NHANES', '首页搜索进入结果页而不是资源总库');
  go(app, '#/search?q=NHANES');
  assert.match(app.document.querySelector('#main h1').textContent, /NHANES/);
  const srLinks = [...app.document.querySelectorAll('.sr-list a')].map(a => a.getAttribute('href'));
  assert.ok(srLinks.includes('#/clinical/nhanes-bmi-sbp'), '搜索结果直达具体文章');
  assert.ok(srLinks.some(h => /^#\/library\/sources\?item=/.test(h)), '搜索结果直达具体资料条目');
  assert.ok(srLinks.every(h => h !== '#/library' && h !== '#/library/sources'), '结果不统一指向资源总库');
  go(app, '#/toolkit?d=5');
  assert.equal(app.document.querySelectorAll('.tk-hit').length, 1, '接口命中定位到具体卡片');
  go(app, '#/agent-guide/sources?item=A012');
  assert.equal(app.document.querySelectorAll('.agent-src-hit').length, 1, '教程命中定位到具体条目');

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
  assert.match(html, /@media\s*\(max-width:\s*900px\)[^}]*\.medv-brief/s, '窄屏下三联降为单栏');
  assert.ok(html.includes('grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))') || html.includes('.medv-brief{'), '新组件使用现有栅格写法');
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
  console.log(`PASS: 5 themes, ${articles.length} articles, ${hashes.length} internal anchors, legacy redirects, search and kept sections.`);
  console.log('Non-visual checks only: inspect layouts and assistive technology in a real browser.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
