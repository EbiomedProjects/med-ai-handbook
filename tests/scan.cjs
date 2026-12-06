/* One-off scan: render every public route and report old-section wording or broken internal anchors. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

function setup(hash = '#/') {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/app.html', href: 'file:///C:/site/app.html', replace(v) { this.hash = v; } };
  const memory = new Map();
  const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver };
  const navigator = { clipboard: { async writeText() {} } };
  const URL = { createObjectURL() { return 'blob:sample'; }, revokeObjectURL() {} };
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, location, context };
}
function render(hash) {
  let app = setup(hash);
  vm.runInContext('render()', app.context, { timeout: 10000 });
  if (app.location.hash !== hash) { app = setup(app.location.hash); vm.runInContext('render()', app.context, { timeout: 10000 }); }
  return app;
}

const ROUTES = [
  '#/', '#/clinical', '#/omics', '#/imaging', '#/evidence', '#/communication', '#/topics', '#/topics/nhanes-description', '#/topics/sbar', '#/topics/lung-nodule-check', '#/search', '#/search?q=SBAR', '#/search?q=MIMIC-IV',
  '#/clinical/agent', '#/omics/agent', '#/imaging/agent', '#/evidence/agent', '#/communication/agent', '#/distill/agent', '#/clinical?section=theme-articles',
  '#/agent-guide', '#/agent-guide/sources', '#/agents', '#/adv', '#/cases', '#/library',
  '#/toolkit', '#/refs', '#/roadmap', '#/map', '#/open', '#/distill', '#/latest', '#/practice/resources', '#/library/sources', '#/library/sources?sec=s1', '#/library/sources?q=SBAR', '#/toolkit?d=5', '#/toolkit?r=0', '#/toolkit?r=r21', '#/toolkit?view=cookbook&r=r3', '#/not-a-real-page',
  '#/adv/a1', '#/adv/a26', '#/agents/first-run', '#/agents/patterns',
  '#/distill/prediction-project-postmortem', '#/distill/audit-into-checklist', '#/distill/environment-and-path',
  '#/distill/long-task-recovery', '#/distill/figure-version-lock', '#/distill/project-handover-memory'
];
const LEGACY_WORDS = /七个环节|操作手册|成品样本|完整任务|数据审计|合成数据审计/;

const problems = [];
const seen = new Set();
for (const route of ROUTES) {
  let app;
  try { app = render(route); } catch (err) { problems.push(route + ' render error: ' + err.message); continue; }
  const main = app.document.querySelector('#main');
  if (!main || !main.textContent.trim()) { problems.push(route + ' empty main'); continue; }
  const body = main.textContent;
  const hit = body.match(LEGACY_WORDS);
  if (hit) {
    const idx = body.indexOf(hit[0]);
    problems.push(route + ' 出现旧栏目名「' + hit[0] + '」：…' + body.slice(Math.max(0, idx - 40), idx + 40).replace(/\s+/g, ' ') + '…');
  }
  for (const a of app.document.querySelectorAll('a[href^="#/"]')) {
    seen.add(a.getAttribute('href'));
  }
  if (route === '#/agent-guide/sources') {
    const rows = main.querySelectorAll('[data-source], .src-row, tbody tr').length;
    console.log('agent-guide/sources 渲染长度', body.length, '行数', rows);
  }
}
for (const href of seen) {
  if (href === '#/practice/resources') continue; // 保留栏目：公开 AI 课程
  if (/^#\/(practice|results|tasks|work|v2|lab|op|ch|apx)\b/.test(href)) problems.push('仍存在旧栏目直链 ' + href);
}
if (problems.length) {
  console.error('PROBLEMS\n' + problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('SCAN OK: ' + ROUTES.length + ' routes, ' + seen.size + ' distinct internal anchors');
}
