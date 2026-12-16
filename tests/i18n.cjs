/* English coverage audit: render routes with the EN engine and list remaining Han text. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
const appScript = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
const enScript = html.match(/<script id="en-engine">([\s\S]*?)<\/script>/)?.[1];
const enDict = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'en-dict.json'), 'utf8'));
if (!appScript || !enScript) throw new Error('inline scripts not found');

function setup(hash = '#/') {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = function () {};
  domWindow.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/app.html', href: 'file:///C:/site/app.html', replace(v) { this.hash = v; } };
  const memory = new Map([['medai.lang', 'en']]);
  const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver, setTimeout, clearTimeout };
  const navigator = { clipboard: { async writeText() {} } };
  const URL = { createObjectURL() { return 'blob:sample'; }, revokeObjectURL() {} };
  window.__EN_DICT__ = enDict;
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(appScript, context, { timeout: 10000 });
  vm.runInContext('render()', context, { timeout: 10000 });
  vm.runInContext(enScript, context, { timeout: 10000 });
  return { document, location, context };
}

const CJK = /[\u4e00-\u9fff]/;
const base = setup();
const routes = vm.runInContext(`(() => {
  const r = ['#/roadmap?tab=tasks',...FIELD_TASKS.map(x=>'#/field/'+x.id),'#/', '#/agent-lab', '#/agent-lab/sample', '#/agent-lab/score', '#/agent-lab/notes', '#/ai', '#/ai/review', '#/ai/talk', '#/ai/proposal', '#/ai/nhanes', '#/ai/abstract', '#/ai/code', '#/ai/sbar', '#/topics', '#/topics/nhanes-description', '#/topics/sbar', '#/topics/lung-nodule-check', '#/search', '#/search?q=SBAR', '#/agent-guide', '#/agent-guide/sources', '#/agents', '#/adv', '#/library', '#/toolkit', '#/refs', '#/roadmap', '#/map', '#/open', '#/latest', '#/practice/resources', '#/library/sources', '#/library/sources?q=SBAR', '#/toolkit?r=r21', '#/toolkit?view=cookbook&r=r3', '#/not-a-real-page'];
  MED_THEMES.forEach(th => {
    r.push('#/' + th.id);
    r.push('#/' + th.id + '/agent');
    medThemeArticles(th).forEach(a => r.push('#/' + th.id + '/' + a.slug));
  });

  Object.keys(AI_LESSONS).forEach(id=>r.push('#/ai/'+id));
  r.push('#/agents/patterns','#/roadmap?tab=demo','#/roadmap?tab=course','#/roadmap?tab=open');
  AGENT_LESSONS.forEach(l => r.push('#/agents/' + l.slug));
  return [...new Set(r)];
})()`, base.context);

function collect(document) {
  const out = new Map();
  const walk = (node, skip) => {
    if (node.nodeType === 3) {
      if (skip) return;
      const t = String(node.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (t && CJK.test(t)) out.set(t, (out.get(t) || 0) + 1);
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(tag)) return;
    const code = skip || /^(PRE|CODE|KBD|SAMP)$/.test(tag);
    for (const a of ['placeholder', 'title', 'aria-label', 'alt']) {
      const v = node.getAttribute?.(a);
      if (v && CJK.test(v)) { const t = v.replace(/\s+/g, ' ').trim(); out.set(t, (out.get(t) || 0) + 1); }
    }
    for (const c of node.childNodes || []) walk(c, code);
  };
  walk(document.body, false);
  return [...out.entries()].sort((a, b) => b[1] - a[1]);
}

// The original advanced collection has untranslated passages. Check its
// real URLs and translated reading prompts separately from fully translated routes.
const advanced = vm.runInContext("ADV.map(a=>'#/adv/'+a.k)",base.context);
for (const route of advanced) {
  const doc = setup(route).document;
  if (!doc.querySelector('.ed-language') || !doc.querySelector('.hb') ||
      !doc.querySelector('.ed-open svg') || !doc.querySelector('.ed-open p')?.textContent ||
      CJK.test(doc.querySelector('.ed-open p').textContent)) throw Error('Advanced opening: '+route);
}
console.log('Advanced collection: '+advanced.length+' English prompts, partial body translations');
let bad = 0;
for (const route of routes) {
  let app;
  try { app = setup(route); } catch (e) { console.log('ERR', route, e.message); bad++; continue; }
  const items = collect(app.document);
  if (items.length) {
    bad++;
    console.log(route, items.length, '|', items.slice(0, 8).map(([s]) => s.slice(0, 50)).join(' / '));
  }
}
console.log(bad ? `I18N INCOMPLETE: ${bad}/${routes.length} routes still contain Chinese outside code` : `I18N OK: ${routes.length} routes`);

// Sidebar labels are painted outside the article render path; re-apply chrome
// once more so a stale Chinese cache cannot hide behind the text-node pass.
const side = setup('#/adv');
vm.runInContext('applyLangChrome()', side.context);
const sideText = [...side.document.querySelectorAll('.sb-top a, .sb-group-lbl')].map(el => el.textContent).join(' ');
if (CJK.test(sideText)) {
  console.log('I18N SIDEBAR INCOMPLETE:', sideText.slice(0, 180));
  process.exitCode = 1;
} else {
  console.log('I18N SIDEBAR OK: navigation labels follow the language switch');
}
if (bad) process.exitCode = 1;
