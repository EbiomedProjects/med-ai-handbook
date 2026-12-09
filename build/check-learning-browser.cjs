/* Browser acceptance for the unified learning system.
   Requires Chrome with --remote-debugging-port=9223 and a local HTTP server. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const base = process.env.MED_BASE || 'http://127.0.0.1:8766/app.html?v=documentation-v4-20261209';
const out = path.join(__dirname, '..', '.workbuddy', 'checks');
fs.mkdirSync(out, { recursive: true });

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.ws.addEventListener('message', event => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const item = this.pending.get(msg.id);
        if (!item) return;
        this.pending.delete(msg.id);
        if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
        else item.resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || 'runtime exception');
      }
    });
  }
  ready() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  close() { this.ws.close(); }
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json/list')).json();
  const page = targets.find(t => t.type === 'page');
  assert.ok(page, 'Chrome page target exists');
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Page.navigate', { url: base + '#/' });
  await wait(800);

  async function viewport(width, height, mobile, theme = 'light', english = false, reduced = true) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
    await cdp.eval(`localStorage.setItem('medai.theme', ${JSON.stringify(theme)});localStorage.setItem('medai.lang', ${JSON.stringify(english ? 'en' : 'zh')});`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await wait(500);
  }
  async function go(route) {
    cdp.errors.length = 0;
    await cdp.send('Page.navigate', { url: base + route });
    await wait(1000);
    const state = await cdp.eval(`({title:document.title,h1:document.querySelector('#main h1')?.textContent||'',w:innerWidth,cw:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,body:document.body.className})`);
    if (state.sw > state.cw) {
      const offenders = await cdp.eval(`[...document.querySelectorAll('#main *')].map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,cls:el.className?.toString().slice(0,80),left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width)}}).filter(x=>x.right>document.documentElement.clientWidth+1||x.left < -1).slice(0,12)`);
      console.error('OVERFLOW', route, offenders, await cdp.eval(`(() => {const el=document.querySelector('.lh-demo-card');const p=el.parentElement;return {card:getComputedStyle(el).minWidth,grid:getComputedStyle(p).gridTemplateColumns,width:getComputedStyle(p).width,overflow:getComputedStyle(p).overflow,rule:[...document.styleSheets].flatMap(s=>[...s.cssRules]).filter(r=>r.selectorText==='.lh-demo-card').map(r=>({css:r.cssText,parent:r.parentRule?.conditionText||null})),rules:[...document.styleSheets].map(s=>s.cssRules.length)}})()`));
    }
    assert.ok(state.sw <= state.cw, route + ' has no horizontal overflow at ' + state.w + 'px: ' + JSON.stringify(state));
    assert.deepEqual(cdp.errors, [], route + ' has no runtime errors');
    return state;
  }
  async function click(selector) {
    const ok = await cdp.eval(`(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)return false;el.click();return true})()`);
    assert.ok(ok, 'click target exists: ' + selector);
    await wait(120);
  }
  async function closeMenu() {
    await cdp.eval(`if (document.body.classList.contains('nav') && typeof setMenu === 'function') setMenu(false, false);`);
    await wait(80);
  }
  async function shot(name) {
    await closeMenu();
    const result = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(result.data, 'base64'));
  }
  async function shotFull(name) {
    await closeMenu();
    const metrics = await cdp.send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize;
    const result = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 } });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(result.data, 'base64'));
  }

  const checks = [];
  for (const [width, height, mobile] of [[1440, 1000, false], [390, 844, true], [320, 760, true]]) {
    for (const theme of ['light', 'dark']) {
      await viewport(width, height, mobile, theme, false);
      for (const route of ['#/', '#/clinical/nhanes-bmi-sbp', '#/roadmap', '#/roadmap?tab=demo', '#/topics/nhanes-description', '#/topics/sbar', '#/topics/lung-nodule-check', '#/clinical', '#/omics', '#/imaging', '#/evidence', '#/communication', '#/distill', '#/clinical/agent', '#/omics/agent', '#/imaging/agent', '#/evidence/agent', '#/communication/agent', '#/distill/agent', '#/library', '#/toolkit?r=r1']) {
        const state = await go(route);
        assert.ok(state.h1, route + ' has a heading');
        if (route === '#/') {
          assert.equal(await cdp.eval(`document.querySelectorAll('.theme-directory-row').length`), 6, route + ' keeps six themes as a documentation directory');
          assert.ok(await cdp.eval(`!document.querySelector('.atlas-map, .theme-node')`), route + ' no longer uses the decorative radial atlas');
          assert.ok(await cdp.eval(`document.body.classList.contains('home-page')`), route + ' marks the documentation landing page');
          assert.equal(await cdp.eval(`getComputedStyle(document.querySelector('.workflow')).backgroundColor`), 'rgba(0, 0, 0, 0)', route + ' workflow is not a dark dashboard band');
          if (width > 900) assert.equal(await cdp.eval(`getComputedStyle(document.querySelector('.sidebar')).display`), 'none', route + ' desktop landing page hides the global sidebar');
        }
        if (route === '#/clinical/nhanes-bmi-sbp') {
          assert.equal(await cdp.eval(`document.querySelectorAll('.reader-proof-row').length`), 3, route + ' keeps one three-field evidence contract');
          assert.ok(await cdp.eval(`!document.querySelector('.article-preview, .medv-brief, .medv-nature')`), route + ' does not repeat the contract in the body');
          const reading = await cdp.eval(`(() => {const p=document.querySelector('.reader-flow .blk > p');const flow=document.querySelector('.reader-flow');const block=document.querySelector('.reader-flow > .blk');const number=block.querySelector('h2 i');return {font:parseFloat(getComputedStyle(p).fontSize),width:flow.getBoundingClientRect().width,bg:getComputedStyle(block).backgroundColor,radius:getComputedStyle(block).borderRadius,jump:getComputedStyle(document.querySelector('.reader-jump')).display,side:getComputedStyle(document.querySelector('.sb-page')).display,numberBg:getComputedStyle(number).backgroundColor,copy:document.querySelectorAll('.reader-flow .doc-copy-button').length,tableLabel:document.querySelector('.reader-flow table')?.getAttribute('aria-label')||''}})()`);
          assert.ok(reading.font >= 16.5, route + ' body text stays at least 16.5px');
          assert.ok(reading.width <= 761, route + ' body column stays within the readable measure');
          assert.equal(reading.bg, 'rgba(0, 0, 0, 0)', route + ' body sections are not cards');
          assert.equal(reading.radius, '0px', route + ' body sections use editorial rules');
          assert.equal(reading.numberBg, 'rgba(0, 0, 0, 0)', route + ' section numbers are labels, not filled badges');
          assert.ok(reading.copy >= 1, route + ' exposes a copy action for code');
          assert.ok(reading.tableLabel, route + ' tables expose a descriptive accessible label');
          if (width > 900) {
            assert.equal(reading.jump, 'none', route + ' desktop hides the duplicate jump bar');
            assert.equal(reading.side, 'none', route + ' desktop sidebar hides the duplicate page outline');
          } else {
            assert.notEqual(reading.jump, 'none', route + ' mobile keeps the compact jump bar');
          }
        }
        if (/^#\/(clinical|omics|imaging|evidence|communication|distill)$/.test(route)) {
          assert.equal(await cdp.eval(`document.querySelectorAll('.theme-section').length`), 4, route + ' keeps four editorial sections');
          assert.ok(await cdp.eval(`Boolean(document.querySelector('.theme-agent-scene-section'))`), route + ' makes Agent collaboration a primary scene');
          assert.equal(await cdp.eval(`document.querySelectorAll('.scene-ai-apps li').length`), 3, route + ' names three AI applications');
          assert.equal(await cdp.eval(`document.querySelectorAll('.scene-role').length`), 3, route + ' shows three collaboration roles');
          assert.equal(await cdp.eval(`document.querySelectorAll('[data-scene-gate]').length`), 4, route + ' shows four Agent run gates');
          assert.equal(await cdp.eval(`document.querySelectorAll('.scene-run-panel:not([hidden])').length`), 1, route + ' keeps one run-trace panel open');
          assert.ok(await cdp.eval(`Boolean(document.querySelector('.scene-artifact pre') && document.querySelector('.scene-stop'))`), route + ' includes a checkable artifact and stop condition');
          assert.ok(await cdp.eval(`Boolean(document.querySelector('.theme-project-teaser'))`), route + ' links to the standalone Agent class');
        }
        if (/^#\/(clinical|omics|imaging|evidence|communication|distill)\/agent$/.test(route)) {
          assert.equal(await cdp.eval(`document.querySelectorAll('.theme-agent-role').length`), 3, route + ' shows three roles');
          assert.equal(await cdp.eval(`document.querySelectorAll('[data-theme-agent-step]').length`), 4, route + ' shows four gates');
        }
        checks.push(`${width} ${theme} ${route}`);
      }
    }
  }

  await viewport(1440, 1000, false, 'light', false);
  await go('#/roadmap?tab=demo');
  assert.equal(await cdp.eval(`document.querySelectorAll('.lh-demo-card').length`), 3, 'demo gallery has three topics');
  await click('[data-topic-demo="nhanes"] [data-nhanes-stage="0"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="nhanes"] [data-nhanes-count]').textContent`), '12', 'NHANES all-record step');
  await click('[data-topic-demo="nhanes"] [data-nhanes-stage="1"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="nhanes"] [data-nhanes-count]').textContent`), '10', 'NHANES examined step');
  await click('[data-topic-demo="nhanes"] [data-nhanes-stage="2"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="nhanes"] [data-nhanes-count]').textContent`), '9', 'NHANES valid-BP step');
  assert.ok(await cdp.eval(`document.querySelectorAll('[data-topic-demo="nhanes"] [data-row-stage].is-muted').length`) > 0, 'NHANES excluded rows are visibly muted');
  await click('[data-topic-demo="sbar"] [data-sbar-index="1"]');
  assert.match(await cdp.eval(`document.querySelector('[data-topic-demo="sbar"] [data-sbar-action]').textContent`), /待核实/, 'SBAR unknown sentence handling');
  await click('[data-topic-demo="lung"] [data-lung-threshold="0.9"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="lung"] [data-lung-cell="tp"] b').textContent`), '1', 'lung threshold TP');
  await click('[data-topic-demo="lung"] [data-lung-split="good"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="lung"] [data-lung-stop] b').textContent`), 'PASS', 'corrected split passes');
  await click('[data-topic-demo="lung"] [data-lung-split="bad"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-topic-demo="lung"] [data-lung-stop] b').textContent`), 'STOP', 'duplicate split stops');

  await go('#/clinical');
  assert.ok(await cdp.eval(`Boolean(document.querySelector('.theme-agent-scene-section'))`), 'theme overview opens with the Agent collaboration scene');
  await click('[data-scene-gate="1"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-scene-gate="1"]').getAttribute('aria-selected')`), 'true', 'Agent run gate switches on click');
  assert.equal(await cdp.eval(`document.querySelectorAll('.scene-run-panel:not([hidden])').length`), 1, 'Agent run trace shows one panel after clicking');
  await cdp.eval(`document.querySelector('[data-scene-gate="1"]').dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))`);
  assert.equal(await cdp.eval(`document.querySelector('[data-scene-gate="3"]').getAttribute('aria-selected')`), 'true', 'Agent run gates support keyboard navigation');
  await cdp.eval(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}})`);
  await click('[data-scene-copy-brief]');
  assert.match(await cdp.eval(`document.querySelector('[data-scene-copy-status]').textContent`), /已复制/, 'Agent scene brief copy reports success');
  await click('[data-theme-section-jump="theme-articles"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-theme-section-jump="theme-articles"]').classList.contains('is-active')`), true, 'theme section navigation activates the article directory');
  await click('.theme-subnav-cta');
  await wait(250);
  assert.equal(await cdp.eval(`location.hash`), '#/clinical/agent', 'theme overview opens the standalone Agent project class');
  await click('[data-theme-agent-step="1"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-theme-agent-step="1"]').getAttribute('aria-selected')`), 'true', 'theme playbook step switches');
  assert.equal(await cdp.eval(`document.querySelectorAll('.theme-agent-panel:not([hidden])').length`), 1, 'theme playbook shows one panel');
  await cdp.eval(`document.querySelector('[data-theme-agent-step="1"]').dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))`);
  assert.equal(await cdp.eval(`document.querySelector('[data-theme-agent-step="3"]').getAttribute('aria-selected')`), 'true', 'theme playbook supports keyboard tabs');
  await cdp.eval(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}})`);
  await click('[data-theme-agent-copy]');
  assert.match(await cdp.eval(`document.querySelector('[data-theme-agent-copy-status]').textContent`), /已复制/, 'theme brief copy reports success');
  await cdp.eval(`document.querySelector('[data-theme-agent="clinical"]').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('agent-playbook-desktop');
  await shotFull('agent-clinical-full-desktop');
  await go('#/clinical');
  await cdp.eval(`document.querySelector('.theme-agent-scene-section').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('theme-agent-scene-desktop');
  await shotFull('theme-clinical-full-desktop');
  await shot('learning-demo-desktop');

  await go('#/roadmap');
  await shot('learning-map-desktop');
  await go('#/topics/nhanes-description');
  await cdp.eval(`document.querySelector('[data-topic-demo="nhanes"]').scrollIntoView({block:'center'})`);
  await wait(200);
  await shot('learning-nhanes-desktop');
  await go('#/clinical/nhanes-bmi-sbp');
  await cdp.eval(`document.querySelector('.reader-flow').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('article-reader-desktop');
  await cdp.eval(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}})`);
  await click('.reader-flow .doc-copy-button');
  assert.match(await cdp.eval(`document.querySelector('.reader-flow .doc-copy-button').textContent`), /已复制/, 'article code copy reports success');
  await go('#/library');
  await shot('library-desktop');
  await go('#/toolkit?r=r1');
  await shot('toolkit-desktop');

  await viewport(390, 844, true, 'light', false);
  await go('#/roadmap?tab=demo');
  await shot('learning-demo-mobile');
  await go('#/topics/lung-nodule-check');
  await cdp.eval(`document.querySelector('[data-topic-demo="lung"]').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('learning-lung-mobile');
  await go('#/clinical/nhanes-bmi-sbp');
  await cdp.eval(`document.querySelector('.reader-flow').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('article-reader-mobile');
  await go('#/omics/agent');
  await cdp.eval(`document.querySelector('[data-theme-agent="omics"]').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('agent-playbook-mobile');
  await go('#/communication');
  await cdp.eval(`document.querySelector('.theme-agent-scene-section').scrollIntoView({block:'start'})`);
  await wait(200);
  await shot('theme-agent-scene-mobile');
  await shotFull('theme-communication-full-mobile');

  await viewport(1440, 1000, false, 'dark', true);
  for (const route of ['#/', '#/clinical/nhanes-bmi-sbp', '#/roadmap', '#/roadmap?tab=demo', '#/topics/nhanes-description', '#/topics/sbar', '#/topics/lung-nodule-check', '#/clinical', '#/omics', '#/imaging', '#/evidence', '#/communication', '#/distill', '#/clinical/agent', '#/omics/agent', '#/imaging/agent', '#/evidence/agent', '#/communication/agent', '#/distill/agent', '#/library', '#/toolkit?r=r1']) {
    const state = await go(route);
    assert.doesNotMatch(await cdp.eval(`document.querySelector('#main').innerText`), /[\u4e00-\u9fff]/, route + ' English main content');
  }
  await shot('learning-demo-english-dark');

  const origin = new URL(base).origin;
  for (const [width, height, mobile] of [[1440, 1000, false], [390, 844, true]]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    cdp.errors.length = 0;
    await cdp.eval(`localStorage.setItem('medai.theme','light');localStorage.setItem('medai.lang','zh')`);
    await cdp.send('Page.navigate', { url: origin + '/index.html?v=documentation-v4-20261209' });
    await wait(900);
    const lite = await cdp.eval(`({h1:document.querySelector('#main h1')?.textContent||'',rows:document.querySelectorAll('.theme-directory-row').length,atlas:Boolean(document.querySelector('.atlas-map')),cw:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,search:getComputedStyle(document.querySelector('.command-trigger'),'::before').content})`);
    assert.match(lite.h1, /医学 AI 文档/, 'lite homepage states the documentation purpose');
    assert.equal(lite.rows, 6, 'lite homepage keeps six themes as a directory');
    assert.equal(lite.atlas, false, 'lite homepage removes the decorative atlas');
    assert.ok(lite.sw <= lite.cw, 'lite homepage has no horizontal overflow at ' + width + 'px');
    if (mobile) assert.match(lite.search, /⌕/, 'lite mobile search trigger keeps a visible glyph');
    assert.deepEqual(cdp.errors, [], 'lite homepage has no runtime errors');
    await shot(width > 900 ? 'lite-home-desktop' : 'lite-home-mobile');
  }

  console.log(`BROWSER OK: ${checks.length} viewport/theme/route checks, documentation landing, readability tokens, code copy, Agent scene tabs/keyboard/copy and learning interactions, 18 screenshots in ${out}`);
  cdp.close();
}
main().catch(error => { console.error(error); process.exit(1); });
