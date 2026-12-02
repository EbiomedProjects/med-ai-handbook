/* Non-visual DOM checks. These do not replace browser or accessibility testing. */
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
  const location = { hash, search: '', href: 'https://example.test/', replace(value) { this.hash = value; } };
  const memory = new Map();
  const localStorage = {
    getItem(key) { if (blockedStorage) throw Error('storage denied'); return memory.get(key) ?? null; },
    setItem(key, value) { if (blockedStorage) throw Error('storage denied'); memory.set(key, String(value)); }
  };
  class IntersectionObserver { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: reducedMotion }; }, IntersectionObserver };
  let copied = '';
  const navigator = { clipboard: { async writeText(value) { copied = value; } } };
  let downloadedBlob = null;
  const URL = { createObjectURL(blob) { downloadedBlob = blob; return 'blob:sample'; }, revokeObjectURL() {} };
  const context = vm.createContext({ document, window, location, localStorage, navigator, IntersectionObserver, Blob, URL, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, location, memory, context, getDownloadedBlob: () => downloadedBlob, getCopied: () => copied };
}
function go(app, hash) {
  app.location.hash = hash;
  vm.runInContext('render()', app.context, { timeout: 10000 });
}

async function main() {
  const app = setup();
  assert.ok(app.document.querySelector('.start-card'), 'Home entry cards');
  assert.ok(app.document.querySelector('.hero-console'), 'Home interactive workflow console');
  app.document.querySelector('[data-hc-tab="1"]').click();
  assert.match(app.document.querySelector('#hc-body').textContent, /80 份样本/);
  assert.equal(app.document.querySelectorAll('.entry-card').length, 6);
  assert.match(app.document.querySelector('#main h1').textContent, /先看结果/);
  app.document.querySelector('[data-hc-tab="1"]').click();
  assert.match(app.document.querySelector('#hc-body').textContent, /80 份样本/);
  assert.ok(app.document.querySelector('.resource-list a[href="#/practice/resources"]'));
  assert.equal(app.document.body.classList.contains('front-page'), true);
  assert.equal(vm.runInContext('new Set(REFS.map(r => r.url)).size', app.context), 36, 'Distinct reference URLs');
  assert.ok(vm.runInContext('REFS.every(r => /^https:\\/\\//.test(r.url))', app.context), 'Reference URLs use HTTPS');
  assert.ok(!/https?:\/\/[^"'\s<>]*(claude|anthropic)/i.test(html), 'Zero Claude/Anthropic external URLs');
  const remoteAssets = [...app.document.querySelectorAll('script[src], link[rel="stylesheet"][href], img[src], iframe[src]')]
    .filter(el => /^https?:/i.test(el.getAttribute('src') || el.getAttribute('href') || ''));
  assert.equal(remoteAssets.length, 0, 'The initial page has no remote runtime assets');
  const theme = app.document.querySelector('#themeBtn');
  theme.click();
  assert.equal(app.document.documentElement.dataset.theme, 'dark');
  assert.equal(theme.getAttribute('aria-pressed'), 'true');
  assert.equal(theme.getAttribute('aria-label'), '切换到浅色模式');
  assert.equal(app.memory.get('medai.theme'), 'dark');
  theme.click();
  assert.equal(app.document.documentElement.dataset.theme, 'light');
  go(app, '#/t1');
  const demo = app.document.querySelector('#demo-t1');
  assert.ok(demo, 'Task demonstration exists');
  assert.equal(demo.querySelector('.dm-count').textContent, '0 / 5');
  assert.ok(await demo._next(), 'Task demonstration advances');
  assert.equal(demo._i, 1);
  demo._reset();
  assert.equal(demo._i, 0, 'Task demonstration resets');
  assert.ok(demo.querySelector('.dm-term').textContent.length > 0, 'Task output survives reset');

  go(app, '#/t5');
  assert.match(app.document.querySelector('#main').textContent, /未实施|尚未核实/);
  go(app, '#/t6');
  assert.match(app.document.querySelector('#main').textContent, /不虚构/);
  assert.ok(!html.includes('\\u0003'), 'Source must not contain an accidental control character');

  go(app, '#/practice');
  assert.equal(app.document.querySelectorAll('.practice-list .course-index a').length, 14);
  app.document.querySelector('[data-use-group="simulation"]').click();
  assert.equal(app.document.querySelectorAll('[data-scenario-group]:not([hidden])').length, 1);
  assert.equal(app.document.querySelector('#practice-count').textContent, '2 个场景');
  assert.ok(vm.runInContext('hits("Journal Club").some(x => x.h === "#/practice/journal-club")', app.context));
  go(app, '#/practice/resources');
  assert.equal(app.document.querySelectorAll('.public-course-grid article').length, 9);
  assert.equal(app.document.querySelectorAll('.public-course-grid a[target="_blank"]').length, 9);
  assert.equal(app.document.querySelectorAll('.public-course-grid a[href^="#/"]').length, 0);
  go(app, '#/case/extract-tables');
  assert.match(app.document.querySelector('.result-comparison').textContent, /120 元.+200 元/);
  assert.ok(app.document.querySelector('#main a[href="#/op/15"]'));
  go(app, '#/cases/office');
  assert.equal(app.document.querySelectorAll('.start-grid .start-card').length, 4);
  assert.ok(vm.runInContext('hits("两张 Excel").some(x => x.h === "#/case/extract-tables")', app.context));
  assert.ok(vm.runInContext('Object.values(PUBLIC_COURSES).every(c => MED_SCENARIOS.some(s => s.slug === c[5]))', app.context));
  assert.ok(vm.runInContext('MED_SCENARIOS.every(s => s.refs.every(r => scenarioSource(r)?.[1].startsWith("https:")))', app.context));
  go(app, '#/practice/journal-club');
  assert.match(app.document.querySelector('.scenario-answer').textContent, /绝对差 -4 个百分点/);
  app.document.querySelector('#scenario-copy').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(app.getCopied(), /非随机比较/);
  assert.match(app.getCopied(), /证据表/);
  go(app, '#/practice/thresholds');
  assert.match(app.document.querySelector('#threshold-status').textContent, /13 条被判为阳性/);
  app.document.querySelector('[data-threshold="0.7"]').click();
  assert.match(app.document.querySelector('#threshold-status').textContent, /5 条被判为阳性/);
  assert.match(app.document.querySelector('#threshold-body tr:last-child').textContent, /4 \/ 12（33%）/);
  assert.match(app.document.querySelector('#threshold-body tr:last-child').textContent, /4 \/ 5（80%）/);

  go(app, '#/agents');
  assert.match(app.document.querySelector('#ag-pat-body').textContent, /ReAct/);
  app.document.querySelector('[data-ag-pat="1"]').click();
  assert.match(app.document.querySelector('#ag-pat-body').textContent, /CodeAgent/);
  app.document.querySelector('[data-ag-sc="5"]').click();
  assert.match(app.document.querySelector('#ag-sc-body').textContent, /OWASP/);
  app.document.querySelector('[data-ag-rule="omics"]').click();
  assert.match(app.document.querySelector('#ag-rule-pre').textContent, /-11A/);
  assert.ok(vm.runInContext('hits("ReAct").some(x => x.h === "#/agents")', app.context));
  assert.equal(vm.runInContext('REFS.length', app.context), 36);

  go(app, '#/agents/evals');
  assert.match(app.document.querySelector('h1').textContent, /回归评估/);
  assert.equal(app.document.querySelectorAll('.agent-lesson a[target="_blank"]').length, 2);
  assert.ok(vm.runInContext('hits("回归评估").some(x => x.h === "#/agents/evals")', app.context));
  go(app, '#/lab');
  assert.equal(app.document.querySelectorAll('.lab-case').length, 40);
  assert.ok(vm.runInContext('hits("离线运行前").some(x => x.h === "#/lab/case/28")', app.context));
  assert.match(app.document.querySelector('#build-preview').textContent, /只读取/);
  assert.equal(vm.runInContext('SYNTH_COHORT.clinical.length', app.context), 364);
  assert.ok(vm.runInContext('SYNTH_COHORT.radiomics.length > 350', app.context));
  assert.ok(vm.runInContext('SYNTH_COHORT.rnaseq.length > 250', app.context));
  app.document.querySelector('[data-cohort-tab="rnaseq"]').click();
  const dirtyChk = app.document.querySelector('#cohort-dirty-only');
  dirtyChk.checked = true;
  dirtyChk.dispatchEvent(new app.document.defaultView.Event('change'));
  assert.ok(app.document.querySelector('#sample-rows').textContent.includes('-11A'));
  app.document.querySelector('[data-sample-group="Center_GZ"]').click();
  assert.match(vm.runInContext('sampleCsv()', app.context), /PT-0001/);
  app.document.querySelector('#sample-download').click();
  assert.match(await app.getDownloadedBlob().text(), /PT-0001/);
  assert.match(app.document.querySelector('#sample-status').textContent, /合成教学数据集/);
  assert.ok(app.document.querySelector('a[href="#/t1"]'), 'Sample links to the descriptive-table task');
  assert.match(app.document.querySelector('#pipe-verdict').textContent, /共享.+基线后/);
  app.document.querySelector('#pipe-strict').click();
  assert.match(app.document.querySelector('#pipe-verdict').textContent, /没有患者重叠/);
  const strict = vm.runInContext('runCohort({idnorm:true, normal:true, clin:true, groupcv:true, extval:true, baseline:true})', app.context);
  assert.equal(strict.detail.length, 360);
  const patient = app.document.querySelector('#pipe-patient');
  patient.value = 'pt_0019';
  patient.dispatchEvent(new app.document.defaultView.Event('input'));
  assert.match(app.document.querySelector('#pipe-patient-status').textContent, /随访时间无效/);
  assert.ok(strict.detail.every(r => !(r.train && r.validation)));
  assert.ok(strict.detail.every(r => r.center === 'Center_GZ' ? !r.train && !r.validation : !r.external));
  assert.ok(strict.detail.filter(r => r.external).length > 25);
  assert.ok(strict.internalAuc >= 0 && strict.internalAuc <= 1);
  assert.ok(strict.externalAuc >= 0 && strict.externalAuc <= 1);
  assert.equal(vm.runInContext('scoreCohort([{x:[0],y:0},{x:[1],y:1}],[{id:"a",x:[0],y:0},{id:"b",x:[1],y:1}])', app.context), .5);
  app.document.querySelector('#pipe-download').click();
  const audit = await app.getDownloadedBlob().text();
  assert.match(audit, /^patient_id,center,matched,known_24m,train,validation,external/);
  assert.equal(audit.trim().split('\r\n').length, 361);
  app.document.querySelector('#pipe-reset').click();
  assert.match(app.document.querySelector('#pipe-verdict').textContent, /共享.+基线后/);
  app.document.querySelector('[data-cohort-tab="clinical"]').click();
  app.document.querySelector('[data-sample-group="all"]').click();
  dirtyChk.checked = false;
  dirtyChk.dispatchEvent(new app.document.defaultView.Event('change'));
  app.document.querySelector('#cohort-next').click();
  assert.match(app.document.querySelector('#cohort-page').textContent, /^2 \/ /);
  const query = app.document.querySelector('#cohort-query');
  query.value = 'pt_0008';
  query.dispatchEvent(new app.document.defaultView.Event('input'));
  assert.equal(app.document.querySelectorAll('#sample-rows tr').length, 2);
  assert.match(app.document.querySelector('#cohort-page').textContent, /^1 \/ 1/);
  app.document.querySelector('[data-choice="1"]').click();
  assert.match(app.document.querySelector('#decision-feedback').textContent, /训练折/);
  for (const choice of [1, 1, 0, 2, 0]) {
    app.document.querySelector('#decision-next').click();
    app.document.querySelector(`[data-choice="${choice}"]`).click();
    assert.match(app.document.querySelector('#decision-feedback').textContent, /对。/);
  }
  assert.match(app.document.querySelector('#decision-count').textContent, /6 \/ 6/);
  app.document.querySelector('#decision-next').click();
  assert.match(app.document.querySelector('#decision-count').textContent, /1 \/ 6/);
  assert.equal(app.document.querySelector('#decision-next').disabled, true);
  app.document.querySelector('[data-filter="文献"]').click();
  const visible = [...app.document.querySelectorAll('.lab-case')].filter(card => !card.hidden);
  assert.ok(visible.length > 0 && visible.every(card => card.dataset.tag === '文献'));

  go(app, '#/lab/case/24');
  assert.ok(app.document.querySelector('#lab-case-24 details').open, 'Search case deep link expands');
  go(app, '#/open');
  assert.match(app.document.querySelector('#main').textContent, /请填写实际公开地址/);
  assert.doesNotMatch(app.document.querySelector('#main').textContent, /undefinedundefined|约 约 130 KB/);
  go(app, '#/map');
  assert.ok(app.document.querySelector('#main a[href="#/case/extract-tables"]'));
  assert.ok(app.document.querySelector('#main a[href="#/practice/resources"]'));
  assert.ok([...app.document.querySelectorAll('#main a')].some(link => link.getAttribute('href') === '#/lab'));
  Object.assign(app.location, { protocol: 'file:', origin: 'null', pathname: '/C:/private/guide.html' });
  go(app, '#/map');
  assert.match(app.document.querySelector('#main').textContent, /本地站内路径/);
  assert.doesNotMatch(vm.runInContext('COPYTXT.all', app.context), /private|^null/m);
  assert.ok(vm.runInContext('COPYTXT.all.split("\\n").every(x => x.startsWith("#/"))', app.context));
  go(app, '#/op/1');
  app.document.querySelector('[data-lnk]').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.getCopied(), '#/op/1', 'Local copy excludes the private file path');
  Object.assign(app.location, { protocol: 'https:', origin: 'https://example.test', pathname: '/docs/index.html', href: 'https://example.test/docs/index.html#/op/1' });
  go(app, '#/map');
  assert.match(vm.runInContext('COPYTXT.all', app.context), /^https:\/\/example\.test\/docs\/index\.html#\//);
  go(app, '#/op/1');
  app.document.querySelector('[data-lnk]').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.getCopied(), 'https://example.test/docs/index.html#/op/1', 'Deployed copy includes the public URL');
  delete app.location.protocol;
  go(app, '#/');
  assert.equal(app.document.querySelector('a[href="#/log"]'), null, 'Sidebar changelog link removed');
  assert.equal(app.document.querySelector('#p5'), null, 'Homepage changelog section removed');
  assert.equal(app.document.querySelector('.ringwrap'), null, 'Topbar progress ring removed for free exploration');
  assert.equal(app.document.querySelectorAll('#tree .tree-ch.open').length, 0, 'Sidebar chapters stay collapsed on home page');
  assert.equal(app.document.querySelectorAll('.sb-badge').length, 0, 'Sidebar count badges removed');
  go(app, '#/toolkit');
  assert.ok([...app.document.querySelectorAll('.tk-card')].every(el => el.querySelector('.tk-sub').textContent.trim() && el.querySelector('.tk-gate').textContent.trim() && el.querySelector('.tk-pitfall').textContent.trim()));
  assert.ok(app.document.querySelector('[data-jump="tk-datasets"]'));
  assert.equal(app.document.querySelectorAll('.tk-card').length, 35);
  app.document.querySelector('[data-tk-cat="文献与预印本"]').click();
  const visibleDs = [...app.document.querySelectorAll('.tk-card')].filter(c => !c.hidden);
  assert.equal(visibleDs.length, 7);
  app.document.querySelector('[data-tk-cat="遗传变异与靶点"]').click();
  assert.equal([...app.document.querySelectorAll('.tk-card')].filter(c => !c.hidden).length, 5);
  app.document.querySelector('[data-tk-cat="全部"]').click();
  const tkSearch = app.document.querySelector('#tk-search');
  tkSearch.value = 'europe pmc';
  tkSearch.dispatchEvent(new app.document.defaultView.Event('input'));
  assert.equal([...app.document.querySelectorAll('.tk-card')].filter(c => !c.hidden).length, 1);
  assert.ok(vm.runInContext('hits("cBioPortal").some(x => x.h === "#/toolkit")', app.context));
  assert.ok(vm.runInContext('hits("opentargets").some(x => x.h === "#/toolkit")', app.context));
  app.document.querySelector('[data-tk-recipe="3"]').click();
  assert.match(app.document.querySelector('#tk-cook-view').textContent, /pmsampsize/);
  app.document.querySelector('[data-tk-design="1"]').click();
  assert.match(app.document.querySelector('#tk-match-body').textContent, /CLAIM/);
  go(app, '#/distill');
  assert.match(app.document.querySelector('#ds-cindex-detail').textContent, /0\.81/);
  app.document.querySelector('[data-ds-bar="2"]').click();
  assert.match(app.document.querySelector('#ds-cindex-detail').textContent, /按患者划分/);
  assert.match(app.document.querySelector('#sim-out').textContent, /30 人/);
  app.document.querySelector('[data-ds-key="seed"]').click();
  assert.match(app.document.querySelector('#ds-cindex-detail').textContent, /0\.86/);
  app.document.querySelector('[data-mod-key="ablation"]').click();
  assert.match(app.document.querySelector('#ds-mod-body').textContent, /0\.670/);
  app.document.querySelector('[data-err-cat="编码与字体"]').click();
  const visibleErrs = [...app.document.querySelectorAll('.err-card')].filter(c => !c.hidden);
  assert.ok(visibleErrs.length > 0 && visibleErrs.every(c => c.dataset.errCat === '编码与字体'));
  go(app, '#/refs/7');
  assert.match(app.document.querySelector('#ref-7').textContent, /STROBE/);
  assert.match(app.document.querySelector('#icmje-preview').textContent, /During the preparation of this work/);
  assert.ok(vm.runInContext('hits("STROBE").some(x => x.h === "#/refs/7")', app.context));
  go(app, '#/op/16');
  assert.match(app.document.querySelector('#main').textContent, /真实病历必须在处理前确认/);
  go(app, '#/op/13');
  assert.match(app.document.querySelector('#main').textContent, /字符数只能作为线索/);
  assert.equal(vm.runInContext('new Set(Object.values(LMAP)).size', app.context), 30,
    'Each legacy lesson maps to a distinct intended operation');
  assert.deepEqual(Array.from(vm.runInContext('[LMAP.l01, LMAP.l02, LMAP.l03, LMAP.l11, LMAP.l1a]', app.context)),
    [0.1, 0.2, 0.3, 1, 47]);
  go(app, '#/op/1');
  assert.match(app.document.querySelector('#main').textContent, /说明读取方式和是否读取完整内容/);
  go(app, '#/op/47');
  assert.match(app.document.querySelector('#main').textContent, /动手之前先复述/);
  go(app, '#/op/43');
  assert.match(app.document.querySelector('#main').textContent, /不能单凭一次正态性检验/);
  go(app, '#/op/44');
  assert.match(app.document.querySelector('#main').textContent, /汇总指标不一定足以重建曲线/);
  assert.doesNotMatch(vm.runInContext('EX.l19.good', app.context), /测试集 C-index ≥/);
  assert.match(vm.runInContext('EX.l12.good', app.context), /保留原有事实、数字和不确定性/);
  assert.doesNotMatch(vm.runInContext('ADV.find(x => x.k === "a24").preview', app.context), /0\.759/);
  go(app, '#/op/53');
  assert.doesNotMatch(app.document.querySelector('#main').textContent, /测试集 C-index ≥0.70/);
  go(app, '#/op/1');
  assert.equal(app.document.querySelector('#markBtn'), null, 'Completion button removed for free exploration');
  assert.doesNotMatch(app.document.querySelector('.meta').textContent, /分钟/);
  go(app, '#/roadmap');
  assert.ok(app.document.querySelector('.path-step'));
  assert.equal(app.document.querySelector('.path-progress'), null, 'Roadmap progress counter removed');

  const count = vm.runInContext(`(() => {
    const routes = ['#/', '#/cases', ...RESULT_GROUPS.map(([id]) => '#/cases/' + id), ...RESULT_STORIES.map(item => '#/case/' + item.slug), '#/practice', '#/practice/resources', '#/agents', '#/roadmap', '#/distill', '#/toolkit', '#/lab', '#/tasks', '#/map', '#/open', '#/refs', '#/adv',
      ...MED_SCENARIOS.map(s => '#/practice/' + s.slug), ...AGENT_LESSONS.map(l => '#/agents/' + l.slug), ...LAB_CASES.map((_, i) => '#/lab/case/' + i), ...REFS.map((_, i) => '#/refs/' + i),
      ...OPS.map(o => '#/op/' + o.n), ...CHS.map(c => '#/ch/' + c.n), ...TASKS.map(t => '#/' + t.id),
      ...MODS.map(m => '#/' + m.id), ...ADV.map(a => '#/adv/' + a.k), ...HB.apx.map(a => '#/apx/' + encodeURIComponent(a.k))];
    for (const route of routes) { location.hash = route; try { render(); if (!document.querySelector('#main').children.length) throw Error('empty page'); const caseIndex = route.startsWith('#/lab/case/') ? route.slice(11) : null, refIndex = route.startsWith('#/refs/') ? route.slice(7) : null; if (caseIndex !== null && !document.querySelector('#lab-case-' + caseIndex + ' details')?.open) throw Error('case not expanded'); if (refIndex !== null && !document.querySelector('#ref-' + refIndex)) throw Error('reference not found'); } catch (err) { throw Error(route + ': ' + err.message); } }
    return routes.length;
  })()`, app.context, { timeout: 30000 });
  assert.equal(count, 254);
  const animated = setup({ hash: '#/t1', reducedMotion: false });
  const animatedDemo = animated.document.querySelector('#demo-t1');
  const playButton = animatedDemo.querySelector('[data-dm="play"]');
  const run = animatedDemo._play();
  assert.equal(playButton.getAttribute('aria-pressed'), 'true');
  assert.equal(animatedDemo._inflight.length, 2, 'One step is in progress');
  animatedDemo._pause();
  await run;
  assert.equal(animatedDemo._i, 0, 'Paused partial step does not advance');
  assert.equal(animatedDemo._pending.size, 0, 'Pause clears pending timers');
  assert.equal(animatedDemo._inflight, null, 'Pause removes the partial step');
  assert.equal(playButton.getAttribute('aria-pressed'), 'false');
  assert.match(playButton.textContent, /自动播放/);
  const restarted = animatedDemo._play();
  animatedDemo._reset();
  await restarted;
  assert.equal(animatedDemo._i, 0, 'Reset cancels an active playback');
  assert.equal(animatedDemo._pending.size, 0);

  const fast = setup({ hash: '#/t1', reducedMotion: true });
  const fastDemo = fast.document.querySelector('#demo-t1');
  const fastRun = fastDemo._play();
  assert.equal(fastDemo._i, 1, 'Reduced-motion playback completes its first step');
  fastDemo._pause();
  await fastRun;
  assert.equal(fastDemo._pending.size, 0, 'Pause does not leave a stale inter-step timer');
  assert.match(fastDemo.querySelector('[data-dm="play"]').textContent, /继续播放/);

  const clicked = setup({ hash: '#/t1', reducedMotion: false });
  const clickedDemo = clicked.document.querySelector('#demo-t1');
  const clickedPlay = clickedDemo.querySelector('[data-dm="play"]');
  clickedPlay.click();
  assert.equal(clickedPlay.getAttribute('aria-pressed'), 'true', 'Play button starts playback');
  clickedPlay.click();
  assert.equal(clickedPlay.getAttribute('aria-pressed'), 'false', 'Play button pauses playback');
  assert.equal(clickedDemo._pending.size, 0);

  const blocked = setup({ blockedStorage: true });
  assert.ok(blocked.document.querySelector('.start-card'), 'Home works when storage is denied');
  go(blocked, '#/op/1');
  assert.match(blocked.document.querySelector('#main').textContent, /说明读取方式和是否读取完整内容/);
  console.log(`PASS: ${count} routes; minimal sidebar, free exploration, 35 APIs, demonstrations, cases, search and denied storage.`);
  console.log('Non-visual checks only: inspect layouts and assistive technology in a real browser.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
