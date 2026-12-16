const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'inline app script');

function setup(hash = '#/') {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/app.html', href: 'file:///C:/site/app.html', replace(v) { this.hash = v; } };
  const memory = new Map([['medai.lang', 'zh']]);
  const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver, setTimeout, clearTimeout };
  const navigator = { clipboard: { async writeText() {} } };
  const URL = { createObjectURL() { return 'blob:sample'; }, revokeObjectURL() {} };
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, location, context };
}
function go(app, hash) {
  app.location.hash = hash;
  vm.runInContext('render()', app.context, { timeout: 10000 });
}

const app = setup();

/* Article TOC keeps the article route instead of replacing it with #sec-... */
go(app, '#/evidence/systematic-review-forest?sec=results');
assert.match(app.document.querySelector('#main h1').textContent, /从文献检索到一张森林图/);
assert.match(app.document.title, /从文献检索到一张森林图/);
assert.ok(app.document.getElementById('sec-results'), 'section anchor survives query route');
const jumpButtons = [...app.document.querySelectorAll('.reader-jump button[data-reader-target]')];
assert.ok(jumpButtons.length >= 7, 'reader jump covers all seven body sections');
assert.ok(jumpButtons.every(button => app.document.getElementById(button.dataset.readerTarget)), 'reader jump targets stay inside the current article');
assert.equal(app.document.querySelectorAll('.medv-jump a').length, 0, 'reader jump no longer replaces the article route with hash anchors');

/* Resource filter is a directory filter, not a global search claim. */
go(app, '#/library?q=' + encodeURIComponent('" onfocus="alert(1)'));
const search = app.document.querySelector('#med-library-search input');
assert.ok(search, 'library search input exists');
assert.equal(search.value, '" onfocus="alert(1)');
assert.equal(search.getAttribute('onfocus'), null);
assert.equal(search.getAttribute('aria-label'), '按名称或用途检索');

/* Home offers six tasks, three reading shortcuts and three interactive topics. */
go(app, '#/');
const actions = [...app.document.querySelectorAll('.task-row a')];
assert.equal(actions.length, 3);
assert.deepEqual(actions.map(a => a.getAttribute('href')), ['#/map', '#/ai/abstract', '#/adv']);
assert.equal(app.document.querySelectorAll('.field-list a').length, 6);
for (const href of ['#/clinical', '#/library', '#/toolkit?r=r1']) {
  assert.ok(app.document.querySelector('.journal a[href="'+href+'"], .top-nav a[href="'+href+'"]'), 'Retain access to '+href);
}
const topics = [...app.document.querySelectorAll('.topic-card')];
assert.equal(topics.length, 3);
assert.deepEqual(topics.map(a => a.getAttribute('href')), ['#/topics/lung-nodule-check', '#/topics/nhanes-description', '#/topics/sbar']);
assert.equal(app.document.querySelectorAll('[data-console-tab]').length, 3);
assert.ok(app.document.getElementById('commandDialog'));

/* Disclosure generator starts blank and does not assert unconfirmed facts. */
go(app, '#/refs');
assert.equal(app.document.querySelector('#icmje-tool').value, '');
assert.equal(app.document.querySelector('#icmje-purpose').value, '');
assert.equal(app.document.querySelector('#icmje-verify').value, '');
const initial = app.document.querySelector('#icmje-preview').textContent;
assert.doesNotMatch(initial, /全体作者已逐项审核|全部统计分析结果均由作者独立运行/);
assert.match(initial, /请填写工具名称/);

/* Toolkit offers task categories and practical metadata, not only a long code list. */
go(app, '#/toolkit?r=0');
assert.equal(app.document.querySelectorAll('[data-tk-recipe]').length, 27);
assert.equal(app.document.querySelectorAll('[data-tk-rcat]').length, 7, 'All + six task groups');
assert.equal(app.document.querySelectorAll('#tk-cook-view .tk-cook-meta>div').length, 3);
assert.match(app.document.querySelector('#tk-cook-view').textContent, /需要什么/);
assert.match(app.document.querySelector('#tk-cook-view').textContent, /会得到什么/);
assert.ok(app.document.querySelector('#tk-download-btn'), 'single recipe can be downloaded');

/* Recipe titles match what the code actually does. */
const recipes = vm.runInContext('TOOLKIT_RECIPES', app.context);
const byId = Object.fromEntries(recipes.map(r => [r.id, r]));
assert.equal(recipes.length, 27, '27 practical recipes');
assert.equal(new Set(recipes.map(r => r.id)).size, 27, 'recipe IDs are unique');
const recipeCats = ['数据清洗', '统计建模', '图表与报告', '文献与投稿', '影像与组学', '协作与复现'];
const enDict = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'en-dict.json'), 'utf8'));
const enExtra = JSON.parse(html.match(/<script id="en-dict-extra"[^>]*>([\s\S]*?)<\/script>/)[1]);
Object.assign(enDict, enExtra);
const enKey = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
for (const r of recipes) {
  assert.ok(recipeCats.includes(r.cat), r.id + ' has a category');
  assert.ok(r.needs && r.output && r.pitfall && r.code, r.id + ' has practical metadata');
  for (const field of ['title', 'desc', 'needs', 'output', 'pitfall']) {
    assert.ok(enDict[enKey(r[field])], r.id + ' has English for ' + field);
  }
}
for (const c of recipeCats) assert.ok(enDict[c], 'category has English: ' + c);
assert.match(byId.r15.title, /Excel 多表合并/);
assert.match(byId.r15.code, /read_excel/);
assert.match(byId.r15.code, /data_dictionary/);
assert.match(byId.r21.code, /alpha/);
assert.match(byId.r21.code, /6 - dat\[\[v\]\]/);
assert.match(byId.r23.code, /Document/);
assert.match(byId.r24.code, /dup_title/);
assert.doesNotMatch(byId.r2.title, /Nested CV/);
assert.match(byId.r2.title, /单层评估/);
assert.match(byId.r2.code, /不能称为 Nested CV/);
assert.doesNotMatch(byId.r5.title, /DICOM 脱敏|脱敏与/);
assert.match(byId.r5.title, /窗宽窗位/);
assert.match(byId.r10.code, /空组/);
assert.match(byId.r10.code, /raise SystemExit/);
assert.match(byId.r13.code, /norm_id\(split\["patient_id"\]\)/);
assert.match(byId.r13.code, /overlap/);
assert.match(byId.r13.code, /ALLOWED/);
assert.match(byId.r13.code, /validation/);
assert.match(byId.r13.code, /空组/);
assert.match(byId.r13.code, /unassigned/);
assert.match(byId.r16.code, /bad_outcome/);
assert.match(byId.r16.code, /实际插补字段/);
assert.match(byId.r16.code, /meth\[setdiff/);
assert.match(byId.r16.code, /完整病例/);
assert.match(byId.r21.code, /min_answered/);
assert.match(byId.r21.code, /complete\.cases/);
assert.match(byId.r21.code, /dat\[dat\$eligible/);
assert.match(byId.r26.code, /write_new/);
assert.match(byId.r26.code, /skipped/);
assert.doesNotMatch(byId.r26.code, /\.write_text\(readme\)/);
assert.match(byId.r3.code, /model_cols/);
assert.match(byId.r3.code, /model_df/);
assert.match(byId.r3.code, /k_fold_cross_validation\(\s*cph, model_df/);
assert.match(byId.r9.code, /query_failed/);
assert.match(byId.r9.code, /ok_no_pdf/);
assert.match(byId.r9.code, /status_code/);

/* Library category links keep the current route and point at a real section. */
go(app, '#/library/sources');
const srcJumps = [...app.document.querySelectorAll('.src-jump a')];
assert.equal(srcJumps.length, 10, 'ten source-category jumps');
assert.ok(srcJumps.every(a => /^#\/library\/sources\?sec=s\d+$/.test(a.getAttribute('href'))), 'category links stay on the source page');
assert.ok(!app.document.querySelector('.src-jump a[href^="#src-"]'), 'no bare hash jumps');

/* Source directory search filters rows and reports the visible count. */
go(app, '#/library/sources?q=SBAR');
const sourceRows = [...app.document.querySelectorAll('[data-src-row]')];
assert.ok(sourceRows.some(row => !row.hidden), 'source search leaves at least one visible row');
assert.ok(sourceRows.some(row => row.hidden), 'source search hides non-matching rows');
assert.match(app.document.querySelector('#src-status').textContent, /显示 \d+ \/ 135 条/);
assert.ok(app.document.querySelector('#src-empty').hidden, 'source search has no empty-state false alarm');

/* Stable recipe ID opens the same template, while the legacy numeric deep link stays valid. */
go(app, '#/toolkit?r=r21');
assert.match(app.document.querySelector('#tk-cook-view h3').textContent, /问卷/);
assert.ok(app.document.querySelector('#tk-link-btn'), 'template exposes a copy-link button');
assert.ok(app.document.querySelector('.tk-guide'), 'template shows minimum-input acceptance card');
assert.match(app.document.querySelector('.tk-guide').textContent, /α=1/);
go(app, '#/toolkit?r=0');
assert.equal(app.document.querySelectorAll('#tk-cook-view .tk-cook-meta>div').length, 3, 'legacy numeric recipe deep link still renders');

/* Unknown fragment gets a recoverable not-found page, not the homepage. */
go(app, '#/this-page-does-not-exist');
assert.match(app.document.querySelector('#main').textContent, /页面未找到/);
assert.ok(app.document.querySelector('#main a[href="#/map"]'), 'not-found page links back to themes');

/* Forest plot is present and carries the constructed-data caption. */
go(app, '#/evidence/systematic-review-forest');
assert.ok(app.document.querySelector('figure.forest-figure svg'));
assert.match(app.document.querySelector('figure.forest-figure figcaption').textContent, /构造数据算例/);
assert.match(app.document.querySelector('figure.forest-figure figcaption').textContent, /0\.647/);
const forestRows = [...app.document.querySelectorAll('.forest-values tbody tr')];
assert.equal(forestRows.length, 5, 'four studies plus pooled row');
assert.match(forestRows[1].textContent, /0\.60 \(0\.35–1\.02\)/);
assert.match(forestRows[0].textContent, /27\.6%/);
assert.match(app.document.querySelector('figure.forest-figure svg').textContent, /0\.60 \(0\.35–1\.02\)/);
const squares = [...app.document.querySelectorAll('figure.forest-figure svg rect')].map(r => r.getAttribute('width'));
assert.ok(new Set(squares).size > 1, 'square areas encode different weights');

/* The route scanner must fail CI, not just print problems. */
assert.match(fs.readFileSync(path.join(__dirname, 'scan.cjs'), 'utf8'), /process\.exitCode = 1/);

console.log('REGRESSIONS OK: TOC, filter escaping, home entry, disclosure defaults, 27 recipes + six categories, forest plot');
