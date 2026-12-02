/* Non-visual checks for the result pages and their live calculations. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const html = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script);
assert.doesNotMatch(html, /\u5b66\u4e60|\u8bfe\u7a0b|\u7ec3\u4e60|\u6559\u7a0b|\u7ae0\u8282|\u6253\u5361/);
assert.doesNotMatch(html, /https?:\/\/[^"'\s<>]*(claude|anthropic)/i);

function setup(blockedStorage = false) {
  const { document, window: domWindow } = parseHTML(html);
  domWindow.HTMLElement.prototype.scrollIntoView = () => {};
  domWindow.HTMLElement.prototype.focus = () => {};
  const location = { hash:'#/' };
  const memory = new Map();
  const localStorage = {
    getItem(key) { if (blockedStorage) throw Error('storage denied'); return memory.get(key); },
    setItem(key,value) { if (blockedStorage) throw Error('storage denied'); memory.set(key,value); }
  };
  const window = {scrollTo() {},addEventListener() {}};
  let blob;
  const URL = {createObjectURL(value) { blob=value; return 'blob:sample'; },revokeObjectURL() {}};
  const context = vm.createContext({ document,window,location,localStorage,Blob,URL,setTimeout,clearTimeout });
  vm.runInContext(script,context,{timeout:10000});
  return { document,location,memory,context,download:() => blob };
}
function go(app, route) {
  app.location.hash=route;
  vm.runInContext('render()',app.context,{timeout:10000});
}
const read = (app, source) => vm.runInContext(source,app.context);
async function main() {
  const app=setup();
  const doc=app.document;
  const $=selector => doc.querySelector(selector);
  assert.match($('.signal').textContent, /30[\s\S]*0[\s\S]*1,033/);
  assert.equal(doc.querySelectorAll('.story-card').length,3);
  const initialAssets=[...doc.querySelectorAll('script[src], link[href], img[src], iframe[src]')];
  assert.equal(initialAssets.length,0);

  go(app,'#/cases');
  assert.equal(doc.querySelectorAll('.story-card').length,16);
  $('[data-case-filter="clinical"]').click();
  assert.equal($('#case-count').textContent,'3 个结果');
  assert.ok([...doc.querySelectorAll('.story-card:not([hidden])')].every(el => el.dataset.group==='clinical'));

  go(app,'#/practice/thresholds');
  assert.match($('#threshold-status').textContent,/13 条判为阳性，误报 5 条，漏报 4 条/);
  $('[data-value="0.7"]').click();
  assert.match($('#threshold-status').textContent,/5 条判为阳性，误报 1 条，漏报 8 条/);
  assert.match($('#threshold-body tr:last-child').textContent,/4\/12（33%）4\/5（80%）/);
  assert.equal($('[data-nav="cases"]').getAttribute('aria-current'),'page');

  go(app,'#/lab');
  assert.match($('#main').textContent,/30 人 → 0 人/);
  assert.match($('#main').textContent,/179 人[\s\S]*169 人[\s\S]*35 人/);
  assert.match($('#patient-output').textContent,/按记录划分：训练 [1-9] 条，内部验证 [1-9] 条/);
  $('#patient').value='pt_0019';
  $('#patient-form').onsubmit({preventDefault() {}});
  assert.match($('#patient-output').textContent,/随访时间无效/);
  $('#patient').value='missing';
  $('#patient-form').onsubmit({preventDefault() {}});
  assert.match($('#patient-output').textContent,/没有匹配记录/);
  const [raw, audited]=read(app,'getAudits()');
  assert.equal(raw.detail.filter(r => r.train && r.validation).length,30);
  assert.ok(audited.detail.every(r => !(r.train && r.validation)));
  assert.ok(audited.detail.every(r => r.center === 'Center_GZ' ? !r.train && !r.validation : !r.external));
  $('[data-download="audit"]').click();
  const audit = await app.download().text();
  assert.match(audit,/^patient_id,center,matched,known_24m,train,validation,external,audit_status/);
  assert.equal(audit.trim().split('\r\n').length,361);
  $('[data-download="py"]').click();
  assert.match(await app.download().text(),/from collections import Counter/);

  go(app,'#/toolkit');
  assert.equal($('#db-count').textContent,'35 个入口');
  $('#db-query').value='pubmed';
  $('#db-query').oninput();
  assert.equal($('#db-count').textContent,'1 个入口');
  assert.match(doc.querySelector('.catalog li:not([hidden]) a').href,/ncbi\.nlm\.nih\.gov/);

  $('#search').click();
  $('#query').value='PubMed';
  $('#query').oninput();
  assert.ok($('#search-results a[href="#/case/pubmed-query"]'));
  assert.ok($('#search-results a[href="#/toolkit"]'));
  $('#close-search').click();
  assert.equal($('#finder').hasAttribute('open'),false);

  $('#theme').click();
  assert.equal(doc.documentElement.dataset.theme,'dark');
  assert.equal(app.memory.get('medai.theme'),'dark');
  assert.match(setup(true).document.querySelector('h1').textContent,/结果对不对/);

  assert.ok(read(app,'STORIES.every(item => item.refs.every(id => Object.hasOwn(SOURCES,id)))'));
  const routes = read(app,`[
    '#/', '#/cases', '#/lab', '#/toolkit', '#/refs', '#/open',
    ...STORIES.map(row => caseUrl(row.slug)), ...Object.keys(SOURCES).map(id => '#/refs/'+id),
    '#/roadmap', '#/practice', '#/practice/resources', '#/agents', '#/agents/coding',
    '#/t1', '#/op/20', '#/lab/case/3', '#/distill', '#/adv/a4', '#/malformed/%'
  ]`);
  for (const route of routes) {
    go(app,route);
    assert.equal(doc.querySelectorAll('#main h1').length,1,route);
    assert.doesNotMatch($('#main').textContent,/\u5b66\u4e60|\u8bfe\u7a0b|\u7ec3\u4e60|\u6559\u7a0b|\u7ae0\u8282|\u6253\u5361/,route);
  }
  console.log(`PASS: ${routes.length} route checks; comparisons, cohort, download, search, and theme.`);
}
main().catch(error => { console.error(error); process.exitCode=1; });
