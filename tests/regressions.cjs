const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'inline app script');

function setup(hash = '#/') {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/index.html', href: 'file:///C:/site/index.html', replace(v) { this.hash = v; } };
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
const jumpLinks = [...app.document.querySelectorAll('.medv-jump a')].map(a => a.getAttribute('href'));
assert.equal(jumpLinks.length, 7);
assert.ok(jumpLinks.every(href => href.startsWith('#/evidence/systematic-review-forest?sec=')), 'all section links keep article path');

/* Resource filter is a directory filter, not a global search claim. */
go(app, '#/library?q=' + encodeURIComponent('" onfocus="alert(1)'));
const search = app.document.querySelector('#med-library-search input');
assert.ok(search, 'library search input exists');
assert.equal(search.value, '" onfocus="alert(1)');
assert.equal(search.getAttribute('onfocus'), null);
assert.equal(search.getAttribute('aria-label'), '筛选本目录');

/* Home offers three real starting points. */
go(app, '#/');
const actions = [...app.document.querySelectorAll('.home-actions a')];
assert.equal(actions.length, 3);
assert.deepEqual(actions.map(a => a.getAttribute('href')), ['#/clinical', '#/library', '#/toolkit']);

/* Disclosure generator starts blank and does not assert unconfirmed facts. */
go(app, '#/refs');
assert.equal(app.document.querySelector('#icmje-tool').value, '');
assert.equal(app.document.querySelector('#icmje-purpose').value, '');
assert.equal(app.document.querySelector('#icmje-verify').value, '');
const initial = app.document.querySelector('#icmje-preview').textContent;
assert.doesNotMatch(initial, /全体作者已逐项审核|全部统计分析结果均由作者独立运行/);
assert.match(initial, /请填写工具名称/);

/* Recipe titles match what the code actually does. */
const recipes = vm.runInContext('TOOLKIT_RECIPES', app.context);
const byId = Object.fromEntries(recipes.map(r => [r.id, r]));
assert.doesNotMatch(byId.r2.title, /Nested CV/);
assert.match(byId.r2.title, /单层评估/);
assert.match(byId.r2.code, /不能称为 Nested CV/);
assert.doesNotMatch(byId.r5.title, /DICOM 脱敏|脱敏与/);
assert.match(byId.r5.title, /窗宽窗位/);
assert.match(byId.r10.code, /空组/);
assert.match(byId.r10.code, /raise SystemExit/);
assert.match(byId.r13.code, /norm_id\(split\["patient_id"\]\)/);
assert.match(byId.r13.code, /overlap/);

/* Forest plot is present and carries the constructed-data caption. */
go(app, '#/evidence/systematic-review-forest');
assert.ok(app.document.querySelector('figure.forest-figure svg'));
assert.match(app.document.querySelector('figure.forest-figure figcaption').textContent, /构造数据算例/);
assert.match(app.document.querySelector('figure.forest-figure figcaption').textContent, /0\.647/);

console.log('REGRESSIONS OK: TOC, filter escaping, home entry, disclosure defaults, recipes, forest plot');
