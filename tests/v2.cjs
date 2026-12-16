/* Second/third-version checks: topics, cross search, preview fields, registry, build artifacts. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { parseHTML } = require('linkedom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'inline app script');

function setup(hash = '#/') {
  const { document } = parseHTML(html);
  document.defaultView.HTMLElement.prototype.scrollIntoView = function () {};
  document.defaultView.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/app.html', href: 'file:///C:/site/app.html', replace(v) { this.hash = v; } };
  const memory = new Map();
  const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver };
  const navigator = { clipboard: { async writeText() {} } };
  const URL = { createObjectURL() { return 'blob:sample'; }, revokeObjectURL() {} };
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, context };
}
function render(hash) {
  const app = setup(hash);
  vm.runInContext('render()', app.context, { timeout: 10000 });
  return app;
}
const text = app => app.document.querySelector('#main').textContent.replace(/\s+/g, ' ');
const gz = buf => zlib.gzipSync(buf).length;

/* 1. First-screen budget: the entry document is deliberately small; the application is a second document. */
const index = fs.readFileSync(path.join(root, 'index.html'));
assert.ok(gz(index) / 1024 < 350, 'lite entry exceeds 350 KB gzip');
assert.ok(fs.existsSync(path.join(root, 'app.html')), 'full application document exists');
assert.ok(fs.existsSync(path.join(root, 'cases/sbar.html')), 'SBAR static page exists');
assert.ok(fs.existsSync(path.join(root, 'cases/forest.html')), 'forest static page exists');
assert.ok(fs.existsSync(path.join(root, 'toolkit/r21.html')), 'template 21 static page exists');
for (const f of ['cases/sbar.html', 'cases/forest.html', 'toolkit/r21.html']) {
  const b = fs.readFileSync(path.join(root, f));
  assert.ok(gz(b) / 1024 < 350, f + ' exceeds 350 KB gzip');
  assert.match(b.toString('utf8'), /rel="canonical"/, f + ' has canonical');
  assert.match(b.toString('utf8'), /id="main"/, f + ' has static main content');
}

/* 2. Topics and theme first screens. */
let app = render('#/topics');
assert.equal(app.document.querySelectorAll('.topic-card').length, 3, 'three topic cards');
for (const id of ['nhanes-description', 'sbar', 'lung-nodule-check']) {
  const page = render('#/topics/' + id);
  assert.ok(page.document.querySelector('.reader-proof'), id + ' has audience/nature/output in the evidence contract');
  assert.ok(!page.document.querySelector('.article-preview'), id + ' does not repeat the contract in the body');
  assert.ok(page.document.querySelectorAll('.blk').length >= 4, id + ' has sections');
}
let nhanes = render('#/topics/nhanes-description');
assert.match(text(nhanes), /12/);
assert.match(text(nhanes), /10/);
assert.match(text(nhanes), /9/);
assert.ok(nhanes.document.querySelectorAll('.topic-demo-table tbody tr').length === 12, 'NHANES demo has all twelve source rows');
assert.equal(nhanes.document.querySelectorAll('[data-nhanes-stage]').length, 4, 'NHANES demo has four watchable steps');
for (const id of ['nhanes-description', 'sbar', 'lung-nodule-check']) {
  const page = render('#/topics/' + id);
  assert.ok(page.document.querySelector('[data-topic-demo]'), id + ' has a live demonstration');
  assert.ok(page.document.querySelector('#sec-acceptance'), id + ' has an acceptance card');
  assert.ok(page.document.querySelector('#sec-evidence'), id + ' has supporting evidence');
  assert.ok(page.document.querySelectorAll('#sec-evidence a[href^="https://"]').length >= 3, id + ' links at least three official sources');
  assert.ok(page.document.querySelector('.lh-pack'), id + ' has an optional teaching pack');
  assert.doesNotMatch(text(page), /完成练习|提交作业|提交答案|请读者完成/, id + ' does not assign exercises');
}
app = render('#/roadmap?tab=demo');
assert.equal(app.document.querySelectorAll('.lh-demo-card').length, 3, 'demo gallery contains three topics');
assert.equal(app.document.querySelectorAll('[data-topic-demo]').length, 3, 'demo gallery contains three interactive demonstrations');
let lung = render('#/topics/lung-nodule-check');
assert.equal(lung.document.querySelectorAll('[data-score]').length, 20);
for (const [threshold, fp, fn] of [['0.5',4,2],['0.7',1,4],['0.9',0,7]]) {
  lung.document.querySelector(`[data-lung-threshold="${threshold}"]`).onclick();
  assert.equal(lung.document.querySelectorAll('.misclassified[data-actual="false"]').length,fp);
  assert.equal(lung.document.querySelectorAll('.misclassified[data-actual="true"]').length,fn);
}
assert.match(text(lung), /TP/);
assert.match(text(lung), /PPV/);
assert.ok(/P001/.test(text(lung)), 'duplicate patient visible');
for (const theme of ['clinical', 'omics', 'imaging', 'evidence', 'communication', 'distill']) {
  const page = render('#/' + theme);
  assert.ok(page.document.querySelector('.theme-index'), theme + ' has the new overview structure');
  assert.ok(page.document.querySelector('.theme-hero-question'), theme + ' keeps one first-screen question');
  assert.equal(page.document.querySelectorAll('.theme-section').length, 4, theme + ' has four editorial sections');
  assert.ok(page.document.querySelector('.theme-scene-grid'), theme + ' has its own Agent collaboration scene');
  assert.ok(page.document.querySelector('.theme-agent-scene-section'), theme + ' makes Agent collaboration a primary section');
  assert.equal(page.document.querySelectorAll('.scene-ai-apps li').length, 3, theme + ' names three concrete AI applications');
  assert.equal(page.document.querySelectorAll('.scene-role').length, 3, theme + ' shows the three collaboration roles in the scene');
  assert.equal(page.document.querySelectorAll('[data-scene-gate]').length, 4, theme + ' shows the four-step Agent run trace');
  assert.equal(page.document.querySelectorAll('.scene-run-panel:not([hidden])').length, 1, theme + ' keeps one run-trace panel open');
  assert.ok(page.document.querySelector('.scene-artifact pre'), theme + ' shows a checkable artifact');
  assert.ok(page.document.querySelector('.scene-stop'), theme + ' states a stop condition in the scene');
  assert.ok(page.document.querySelectorAll('.theme-article-row').length >= 2, theme + ' has a compact article directory');
  assert.ok(page.document.querySelectorAll('.theme-resource-item').length >= 3, theme + ' keeps common resources lightweight');
  assert.ok(page.document.querySelector('.theme-project-teaser a[href="#/' + theme + '/agent"]'), theme + ' links to a separate Agent project class');
  assert.equal(page.document.querySelector('[data-theme-agent]'), null, theme + ' keeps the long playbook off the overview page');
  assert.doesNotMatch(text(page), /完成练习|提交作业|提交答案|请读者完成/, theme + ' does not assign exercises');

  const agent = render('#/' + theme + '/agent');
  assert.ok(agent.document.querySelector('.theme-agent-page'), theme + ' has a standalone Agent project route');
  assert.ok(agent.document.querySelector('[data-theme-agent="' + theme + '"]'), theme + ' has an Agent project playbook');
  assert.equal(agent.document.querySelectorAll('.theme-agent-role').length, 3, theme + ' has three collaboration roles');
  assert.equal(agent.document.querySelectorAll('[data-theme-agent-step]').length, 4, theme + ' has four collaboration stages');
  assert.match(agent.document.querySelector('[data-theme-agent-prompt]').textContent, /PROJECT\.md/, theme + ' has a copyable project brief');
  assert.ok(agent.document.querySelector('.theme-agent-stop'), theme + ' states stop conditions');
  assert.doesNotMatch(text(agent), /完成练习|提交作业|提交答案|请读者完成/, theme + ' project class does not assign exercises');
}

/* 3. Cross-section search and ten acceptance terms. */
const hub=render('#/roadmap').document;
assert.deepEqual([...hub.querySelectorAll('.top-nav a')].map(a=>a.getAttribute('href')),['#/roadmap','#/map','#/topics','#/library','#/toolkit','#/open']);
assert.deepEqual([...hub.querySelectorAll('.ed-steps a')].map(a=>a.getAttribute('href')),['#/agent-guide','#/agent-lab','#/ai']);
assert.equal(hub.querySelectorAll('a[href="#/agent-guide"]').length,1);
for(const route of ['#/','#/ai','#/topics','#/roadmap?tab=course']) {
  const doc=render(route).document;
  assert.equal(doc.querySelectorAll('a[href="#/agent-guide"],.starter,.pr-menu').length,0,route+' does not duplicate the introductory course or projects');
}
for(const route of ['#/agent-guide','#/ai','#/agent-lab','#/agents/first-run','#/ai/talk']) {
  const doc=render(route).document;
  assert.equal(doc.querySelector('.top-nav .on').dataset.topnav,'learn',route);
  assert.ok(doc.querySelector('.ed-crumb a[href="#/roadmap"]'));
}
assert.equal(render('#/map').document.querySelectorAll('.ed-shelves a svg').length,6);
assert.equal(render('#/agent-guide').document.querySelectorAll('.agent-reference .blk').length>=19,true);
assert.equal(render('#/search?type=studio').document.querySelectorAll('.search-result').length,5);
for(const key of ['papers','sample','score','notes']){
  const page=render('#/agent-lab/'+key);
  const panel=page.document.querySelector('.sim-panel');
  const click=k=>{const btn=panel.querySelector('[data-sim="'+k+'"]');assert.ok(btn,key+' '+k);btn.click()};
  if(key==='score'){
    page.document.querySelector('[data-cut="0.9"]').click();
    assert.match(panel.textContent,/0\.90/);
    assert.match(vm.runInContext("studioCase('score',.9).result",page.context),/FP 0   FN 7/);
  }
  const correct=vm.runInContext('studioCase("'+key+'").right',page.context);
  click('vague');assert.ok(panel.querySelector('.sim-alert'));click('send');
  click('scope');assert.ok(panel.querySelector('.sim-alert'));click('allow');
  click('choose'+(1-correct));assert.ok(panel.querySelector('.sim-alert'));
  click('choose'+correct);assert.ok(panel.querySelector('.sim-finish'));
  click('back');click('reset');assert.ok(panel.querySelector('.sim-compose'));
}
for(const slug of ['nhanes-description','sbar','lung-nodule-check']){
  const doc=render('#/topics/'+slug).document;
  assert.ok(doc.querySelector('.case-scene') && doc.querySelector('.case-sim') && doc.querySelector('.case-check'));
  assert.ok(doc.querySelector('.reader-flow .blk').querySelector('[data-topic-demo]'));
}

const courses = ['review','proposal','talk','nhanes'];
assert.equal(render('#/search?type=project').document.querySelectorAll('.search-result').length,4);
assert.equal(hub.querySelectorAll('.pr-menu a').length,4);
for(const id of courses){
  const {document,context}=render('#/ai/'+id);
  const expected=id==='nhanes'?8:7;
  assert.equal(document.querySelectorAll('.pr-step').length,expected);
  assert.equal(document.querySelectorAll('#pr-draft [data-pr-copy]').length,2);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'cases/sbar.html'),'utf8'),/scroll-snap-type:y mandatory/);
  const book=vm.runInContext("projectBook(projectContent('"+id+"'))",context);
  assert.doesNotMatch(book,/@[A-Z]+@|undefined|\$\{/);
  for(const step of document.querySelectorAll('.pr-step')){
    const prompt=step.querySelector('.pr-prompt').textContent;
    assert.ok(prompt.length>45 && book.includes(prompt),id);
    assert.ok(step.querySelector('details p') && step.querySelector('[data-pr-copy]'));
  }
  const first=document.querySelector('[data-pr-check]');
  first.checked=true;first.onchange();
  assert.equal(document.querySelector('[data-pr-count]').textContent,'1 / '+expected);
  assert.ok(vm.runInContext("projectCSV(projectContent('"+id+"'))",context).split('\n').length>=4);
  if(id==='talk') assert.equal(vm.runInContext('projectDeck()',context).split('<section>').length,6);
  if(id==='nhanes') assert.equal(vm.runInContext('PROJECT_R',context),fs.readFileSync(path.join(root,'toolkit/nhanes-bmi.R'),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'));
}

const aiLinks = [...render('#/ai').document.querySelectorAll('.ai-group a')].map(a => a.getAttribute('href'));
assert.equal(new Set(aiLinks).size, 39);
assert.equal(render('#/search?type=ai').document.querySelectorAll('.search-result').length, 39);
{
  const folioPage=render('#/ai').document;
  const btn=folioPage.querySelector('[data-proof]');
  btn.click();
  assert.equal(folioPage.querySelectorAll('.proof-no[hidden]').length,2);
  assert.equal(folioPage.querySelectorAll('.proof-slip ins[hidden]').length,0);
  btn.click();
  assert.equal(folioPage.querySelectorAll('.proof-slip ins[hidden]').length,2);
  const search=folioPage.querySelector('.folio-band input');
  search.value='45 个视野';
  search.oninput();
  assert.equal(folioPage.querySelectorAll('.ai-group a:not([hidden])').length,1);
  folioPage.querySelector('[data-filter-shelf="0"]').click();
  assert.ok(!folioPage.querySelector('.folio-empty').hidden);
  folioPage.querySelector('.folio-empty button').click();
  assert.equal(folioPage.querySelectorAll('.ai-group a:not([hidden])').length,39);
}
const caseNotes=new Set();
for (const href of aiLinks) {
  const lesson = render(href);
  assert.ok(lesson.document.querySelector('.ed-open figure'), href + ' has an illustrated opening');
  const root = lesson.document.querySelector('.ai-class');
  assert.equal(root.dataset.aiId, href.split('/').pop());
  for (const target of ['.ai-prompt','.ai-error','.ai-check','.ai-example','.ai-follow']) assert.ok(root.querySelector(target).textContent.trim(), href + target);
  assert.ok(root.querySelector('.folio-draft mark')?.textContent,href+' has a phrase to inspect');
  const note=root.querySelector('.folio-draft details p').textContent;
  assert.ok(note.length>25&&!caseNotes.has(note),href+' has an individual note');
  caseNotes.add(note);
  const full = root.querySelector('.ai-prompt').textContent;
  root.querySelector('[data-ai-mode="short"]').click();
  assert.ok(root.querySelector('.ai-prompt').textContent.length < full.length);
  root.querySelector('[data-ai-mode="template"]').click();
  assert.match(root.querySelector('.ai-prompt').textContent,/自拟练习材料/);
  root.querySelector('[data-ai-mode="full"]').click();
  assert.equal(root.querySelector('.ai-prompt').textContent, full);
}
for (const id of ['nhanes-description','sbar','lung-nodule-check']) assert.equal(render('#/topics/'+id).document.querySelector('#sec-ai').dataset.aiId, id);
app = render('#/search');
assert.match(text(app), /555/);
assert.equal(app.document.querySelectorAll('.search-seed a').length, 10, 'ten seed terms');
const terms = ['SBAR', 'MIMIC-IV', '多重插补', 'NHANES', '森林图', 'Cronbach', '肺结节', 'PRISMA', '数据泄漏', '问卷'];
for (const term of terms) {
  const r = render('#/search?q=' + encodeURIComponent(term));
  assert.ok(r.document.querySelectorAll('.search-result').length > 0, 'search term has result: ' + term);
}
const sbar = render('#/search?q=SBAR');
const types = [...sbar.document.querySelectorAll('.search-result')].map(x => x.dataset.resultType);
assert.ok(types.includes('article') && types.includes('topic') && types.includes('source'), 'SBAR spans article/topic/source');
assert.equal(render('#/search?q=SBAR&type=topic').document.querySelectorAll('.search-result').length, 1, 'type filter works');

/* Release gates for search fidelity, link targets and script-free reading. */
for (const [term, href] of [
  ['问卷', '#/toolkit?r=r21'], ['Questionnaire', '#/toolkit?r=r21'],
  ['Multiple imputation', '#/toolkit?r=r16'], ['Forest plot', '#/evidence/systematic-review-forest'],
  ['Data leakage', '#/distill/prediction-project-postmortem'],
  ['肺结节', '#/topics/lung-nodule-check'], ['Lung nodule', '#/topics/lung-nodule-check']
]) {
  const r = render('#/search?q=' + encodeURIComponent(term));
  assert.equal(r.document.querySelector('.search-result').getAttribute('href'), href, term);
}
const literal = 'A < B & "quoted" > C';
const summary = render('#/search?q=' + encodeURIComponent(literal)).document.querySelector('#search-count');
assert.ok(summary.textContent.includes(literal));
assert.equal(summary.children.length, 0);
assert.equal(sbar.document.querySelector('.search-type.on span').textContent, '5');
assert.equal(render('#/search?q=SBAR&type=ai').document.querySelectorAll('.search-result').length, 2);
const courseLinks = [...render('#/search?type=course').document.querySelectorAll('.search-result')].map(a => a.getAttribute('href'));
assert.equal(new Set(courseLinks).size, 9);
for (const link of courseLinks) {
  assert.ok(render(link).document.getElementById('course-' + link.split('course=')[1]));
}
for (const f of ['cases/sbar.html','cases/forest.html','toolkit/r21.html']) {
  const page = parseHTML(fs.readFileSync(path.join(root,f),'utf8')).document;
  assert.equal(page.querySelectorAll('script,button').length, 0, f);
  if (f.startsWith('cases/')) {
    const links = page.querySelectorAll('[data-reader-nav] a');
    assert.ok(links.length >= 7);
    for (const link of links) assert.ok(page.getElementById(link.getAttribute('href').slice(1)), f);
  } else {
    const download = page.querySelector('a[download="r21.R"]');
    assert.equal(Buffer.from(download.getAttribute('href').split(',')[1], 'base64').toString(), fs.readFileSync(path.join(root,'toolkit/r21.R'),'utf8').replace(/\r\n/g,'\n'));
  }
}
for (const id of ['r19','r21']) {
  const ctx = setup().context;
  const sample = vm.runInContext('RECIPE_SAMPLES.' + id, ctx);
  const code = vm.runInContext('TOOLKIT_RECIPES.find(r=>r.id==="' + id + '").code',ctx);
  assert.equal(fs.readFileSync(path.join(root,'toolkit',sample.file),'utf8').replace(/\r\n/g,'\n'),sample.rows);
  assert.equal(fs.readFileSync(path.join(root,'toolkit',id+'.R'),'utf8').replace(/\r\n/g,'\n'),code);
  assert.ok(code.includes(sample.file));
  if (id==='r19') assert.match(code,/complete\.cases[\s\S]*paired = TRUE/);
  if (id==='r21') assert.match(sample.rows,/^q1,q2,q3,q4,q5/);
}

/* 4. Article preview and handoff. */
const articles = vm.runInContext('Object.values(MED_ARTICLES).map(a => ({theme:a.theme,slug:a.slug}))', setup().context);
for (const a of articles) {
  const r = render('#/' + a.theme + '/' + a.slug);
  assert.equal(r.document.querySelector('#sec-ai').dataset.aiId, a.slug);
  assert.ok(r.document.querySelector('.edition-plate figcaption'), a.slug + ' contextual figure includes a caption');
  assert.ok(r.document.querySelector('#sec-problem h2').textContent.length > 5, a.slug + ' descriptive opening heading');
  assert.ok(r.document.querySelector('.reader-proof'), a.slug + ' evidence contract');
  assert.equal(r.document.querySelectorAll('.reader-proof-row').length, 3, a.slug + ' three contract fields');
  assert.ok(!r.document.querySelector('.article-preview, .medv-brief, .medv-nature'), a.slug + ' body starts without duplicated preview cards');
  assert.ok(r.document.querySelector('.article-handoff'), a.slug + ' handoff');
}

const story = slug => {
  const art = articles.find(a => a.slug === slug);
  return render('#/' + art.theme + '/' + slug).document;
};
const sb = story('sbar-handover').querySelector('.sbar-draft').textContent;
assert.match(sb, /夜间给药情况待核实/);
assert.doesNotMatch(sb, /夜间未再给药/);
assert.doesNotMatch(story('patient-education-rewrite').querySelector('#sec-workflow').textContent, /8 点到 11 点|一楼大厅/);
assert.equal(story('systematic-review-forest').querySelectorAll('.forest-compact rect').length,4);
assert.equal(story('nhanes-bmi-sbp').querySelector('.count-strip div:last-of-type em').textContent,'700');
assert.equal(nhanes.document.querySelectorAll('.nhanes-sample span:not(.excluded)').length,9);

/* 5. Course and resource registry fields. */
app = render('#/roadmap?tab=open');
assert.equal(app.document.querySelectorAll('.course-meta').length, 9, 'nine course registries');
assert.ok(app.document.querySelectorAll('.course-meta dt').length >= 36, 'four course fields each');
app = render('#/library');
assert.equal(app.document.querySelectorAll('.resource-registry').length, 49, '49 resource registries');
assert.ok(app.document.querySelectorAll('.resource-registry dt').length >= 49 * 6, 'six resource fields each');
app = render('#/library/sources');
assert.equal(app.document.querySelectorAll('.src-reg').length, 135, '135 source registry lines');

/* 6. Generated artifacts. */
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const f of ['cases/sbar.html', 'cases/forest.html', 'toolkit/r21.html']) assert.ok(sitemap.includes(f), 'sitemap includes ' + f);
const searchIndex = JSON.parse(fs.readFileSync(path.join(root, 'search-index.json'), 'utf8'));
assert.equal(searchIndex.count, 555);
assert.equal(searchIndex.items.length, 555);
assert.ok(fs.existsSync(path.join(root, 'offline/manifest.json')), 'offline manifest');
assert.ok(!/\$\{/.test(text(render('#/search?q=SBAR'))), 'no template placeholders leak');

console.log('V2 OK: topics 3, search 555, articles 31, courses 9, resources 49/135, static pages 3, lite ' + (gz(index) / 1024).toFixed(1) + ' KB gzip');

/* 7. All teaching routes must work independently, including linked practice pages. */
{
  const routes = vm.runInContext(`[
    ...Object.values(MED_ARTICLES).map(a => a.theme + '/' + a.slug),
    ...TOPIC_META.map(m => 'topics/' + m.id),
    ...Object.keys(AI_LESSONS).map(k => 'ai/' + k),
    ...Object.keys(PROJECTS).map(k => 'ai/' + k),
    ...AGENT_LESSONS.map(a => 'agents/' + a.slug),
    ...MED_THEMES.map(th => th.id + '/agent'),
    ...ADV.map(a => 'adv/' + a.k), 'agent-guide'
  ]`, setup().context);
  const drawings = new Map();
  let count = 0, steps = 0;
  for (const route of routes) {
    const main = render('#/' + route).document.querySelector('#main');
    const walks = [...main.querySelectorAll('.walk')];
    assert.ok(walks.length, route + ' needs a walkthrough');
    for (const plate of main.querySelectorAll('.lesson-plate')) {
      const drawing = plate.querySelector('svg').innerHTML;
      assert.ok(!drawings.has(drawing), route + ' repeats the illustration from ' + drawings.get(drawing));
      drawings.set(drawing, route);
      assert.ok(plate.querySelector('figcaption').textContent.trim(), route + ' lacks a caption');
    }
    for (const note of main.querySelectorAll('.source-note')) {
      assert.ok(note.querySelector('mark')?.textContent.trim(), route + ' needs a highlighted source excerpt');
    }
    for (const walk of walks) {
      const frames = [...walk.querySelectorAll('.walk-frame')];
      const tabs = [...walk.querySelectorAll('.walk-index button')];
      const visible = () => frames.filter(f => !f.hidden);
      assert.ok(frames.length >= 3, route);
      assert.equal(tabs.length, frames.length, route);
      assert.equal(visible().length, 1, route);
      assert.equal(visible()[0], frames[0], route);
      for (const [i, tab] of tabs.entries()) {
        tab.click();
        assert.equal(visible().length, 1, route);
        assert.equal(visible()[0], frames[i], route + ' step ' + i);
        assert.equal(tab.getAttribute('aria-pressed'), 'true', route);
      }
      walk.querySelector('[data-unfold]').click();
      assert.equal(visible().length, frames.length, route + ' expand');
      walk.querySelector('[data-unfold]').click();
      assert.equal(visible().length, 1, route + ' collapse');
      count++;
      steps += frames.length;
    }
  }
  for (const file of ['cases/sbar.html', 'cases/forest.html']) {
    const page = parseHTML(fs.readFileSync(path.join(root, file), 'utf8')).document;
    assert.equal(page.querySelectorAll('.walk-frame').length, 5, file);
    assert.equal(page.querySelectorAll('.walk-frame[hidden], .walk button').length, 0, file + ' must work without scripts');
  }
  console.log('Walkthroughs OK:', routes.length, 'pages,', drawings.size, 'figures,', count, 'walkthroughs,', steps, 'steps');
}

/* Teaching modules are editable separately but also shipped inline for offline use. */
{
  const ctx = setup().context;
  const source = name => fs.readFileSync(path.join(root,'content',name),'utf8').trim();
  for (const file of ['tasks.js','teaching.js','explore.js']) assert.ok(html.includes(source(file)), file + ' needs a rebuild');
  assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(FIELD_NOTES)',ctx)), JSON.parse(source('article-notes.json')));
  const checks = JSON.parse(source('worksheet.json'));
  assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(CASE_CHECKS)',ctx)),checks);
  assert.deepEqual(Object.keys(checks).sort(),Array.from(articles,a=>a.slug).sort());
  const quiz = render('#/roadmap').document;
  const ready = quiz.querySelector('.xp-ready');
  assert.ok(ready.hidden);
  for(const box of quiz.querySelectorAll('[data-entry]')){
    box.querySelectorAll('button')[+box.dataset.entry].click();
    assert.ok(box.querySelector('p').textContent.length > 8);
  }
  assert.ok(!ready.hidden);
  quiz.querySelector('[data-entry] button').click();
  assert.ok(ready.hidden);
  const tasks = vm.runInContext('FIELD_TASKS', ctx);
  const routes = Array.from(tasks, task=>'#/field/'+task.id);
  assert.equal(new Set(routes).size,6);
  for (const doc of [render('#/').document,render('#/roadmap?tab=tasks').document,parseHTML(index.toString()).document]) {
    const urls = [...doc.querySelectorAll('.field-list a')].map(a=>a.getAttribute('href').replace(/^app\.html/,''));
    assert.deepEqual(urls,routes);
  }
  for (const task of tasks) {
    const doc=render('#/field/'+task.id).document;
    assert.equal(doc.querySelector('.top-nav .on').dataset.topnav,'learn');
    assert.equal(doc.querySelectorAll('.field-record tbody tr').length,task.rows.length);
    assert.equal(doc.querySelectorAll('[data-field-copy]').length,2);
    const switches = [...doc.querySelectorAll('[data-xp]')];
    const outputs = new Set();
    assert.ok(switches.length>=2,task.id);
    for(const [i,btn] of switches.entries()){
      btn.click();
      assert.equal(doc.querySelectorAll('[data-xp][aria-pressed="true"]').length,1);
      outputs.add(doc.querySelector('.xp-frame').textContent);
      if(task.id==='table'){
        assert.ok(doc.querySelector('.xp-number').textContent.endsWith(['3.50','3.00','4.00'][i]));
        assert.equal(doc.querySelectorAll('.xp-active').length,[4,4,3][i]);
      }
    }
    assert.equal(outputs.size,switches.length);
    for(const [i,check] of task.checks.entries()){
      const box=doc.querySelector('[data-check="'+i+'"]');
      assert.equal(box.querySelectorAll('button').length,check[1].length);
      for(const [j,button] of [...box.querySelectorAll('button')].entries()){
        button.click();
        assert.equal(box.dataset.correct,String(j===check[2]));
        assert.ok(box.querySelector('[role=status]').textContent.trim());
        assert.equal(box.querySelectorAll('[aria-pressed=true]').length,1);
      }
    }
    const report=vm.runInContext("fieldExport(FIELD_TASKS.find(t=>t.id==='"+task.id+"'))",ctx);
    assert.ok(report.includes(doc.querySelector('.field-result').textContent));
    for(const [href] of task.next) assert.ok(searchIndex.items.some(x=>x.href==='#/'+href),'Next route: '+href);
  }
  for(const [type,count] of Object.entries({field:6,advanced:26,playbook:6,database:109,agentSource:95})){
    const links=searchIndex.items.filter(x=>x.type===type).map(x=>x.href);
    assert.equal(new Set(links).size,count,type);
    assert.equal(render('#/search?type='+type).document.querySelectorAll('.search-result').length,count);
  }
  const prompts=new Set();
  for(const a of articles){
    const page=render('#/'+a.theme+'/'+a.slug).document;
    const ids=[...page.querySelectorAll('.reader-flow>.blk')].map(el=>el.id);
    const sequence=ids.filter(id=>['sec-materials','sec-ai','sec-quality','sec-output','sec-sources'].includes(id));
    assert.deepEqual(sequence,['sec-materials','sec-ai','sec-quality','sec-output','sec-sources'],a.slug);
    assert.equal(page.querySelectorAll('.review-sheet input').length,2);
    assert.ok(page.querySelector('.review-sheet textarea'));
    assert.equal(page.querySelector('.xp-jump').getAttribute('href'),'#/'+a.theme+'/'+a.slug+'?sec=output');
    prompts.add(page.querySelector('#sec-output .field-prompt p').textContent);
    assert.ok(page.querySelector('#sec-output details p').textContent.length>12);
  }
  assert.equal(prompts.size,articles.length);
  console.log('Task guide OK: 6 tasks, 31 article follow-ups, expanded search and lesson links');
}

// Project kits, handoff to the reader's own AI account, and local checks.
{
  const kit=JSON.parse(fs.readFileSync(path.join(root,'content/kits.json'),'utf8'));
  const fill=s=>s.trim().split('\n').map((r,i)=>i?r.slice(0,-1)+['44,100','42,100','56,87','59,102','82,93','91,106','108,120'][i-1]:r).join('\n');
  const tasks={
    review:fill(kit.review['evidence.csv']),
    talk:fill(kit.talk['scores.csv']),
    proposal:kit.proposal['demo.csv'].replace('0,0,absent','0,NA,absent'),
    nhanes:fs.readFileSync(path.join(root,'toolkit/nhanes-reference/bmi.csv'),'utf8')
  };
  for(const [id,rows] of Object.entries(tasks)){
    const d=render('#/ai/'+id).document;
    assert.equal(d.querySelectorAll('.desk-op').length,id==='nhanes'?8:7,id);
    const href=d.querySelector('a.desk-kit').getAttribute('href');
    assert.equal(href,'toolkit/'+id+'-kit.zip');
    assert.equal(fs.readFileSync(path.join(root,href)).readUInt16LE(),0x4b50);
    const input=d.querySelector('[data-desk-text]'), run=d.querySelector('[data-desk-run]'), ready=d.querySelector('.desk-ready');
    input.value=rows.replace(/\d+$/, '9999').replace('NA,absent','0,absent');
    if(id==='nhanes') input.value=rows.replace('1687','1688');
    run.click();
    assert.ok(ready.hidden,id);
    input.value=rows;
    run.click();
    assert.ok(!ready.hidden,id);
    assert.ok(ready.querySelector('pre').textContent.includes(rows.trim()),id);
    input.value='changed';
    input.oninput();
    assert.ok(ready.hidden);
    assert.equal(ready.querySelector('pre').textContent,'');
    d.querySelector('[data-desk-clear]').click();
    assert.equal(input.value,'');
  }
  console.log('Project kits OK: 29 steps, 4 downloads, check/revise/clear and prompt assembly');
}
