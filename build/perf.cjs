// 轻首页冷缓存首屏测量：无缓存 + Fast 3G 仿真，连续三次。
// 这是本机无头 Chrome 的传输与渲染记录，不等同于真实读者样本的 P75。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = path.join(os.tmpdir(), 'med-perf-' + Date.now());
const port = 9274;
const root = path.join(__dirname, '..');
const child = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitJson(url) { for (let i = 0; i < 60; i++) { try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (_) {} await sleep(200); } throw new Error('devtools'); }
(async () => {
  try {
    const tabs = await waitJson(`http://127.0.0.1:${port}/json/list`);
    const ws = new WebSocket(tabs[0].webSocketDebuggerUrl); let id = 0; const pending = new Map();
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const send = (method, params = {}) => new Promise((res, rej) => { const n = ++id; pending.set(n, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: n, method, params })); });
    const evalv = async exp => (await send('Runtime.evaluate', { expression: exp, returnByValue: true })).result.value;
    await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__lcp=0;window.__cls=0;try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__lcp=e.startTime})}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput)window.__cls+=e.value})}).observe({type:'layout-shift',buffered:true})}catch(e){}` });
    const runs = [];
    for (let i = 0; i < 3; i++) {
      await send('Network.clearBrowserCache');
      await send('Network.setCacheDisabled', { cacheDisabled: true });
      await send('Page.navigate', { url: (process.env.PERF_URL || 'file:///' + path.join(root, 'index.html').replace(/\\/g, '/')) + '?perf=' + Date.now() + '-' + i });
      await sleep(1400);
      runs.push(await evalv(`JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0]||{};const p=performance.getEntriesByType('paint');return {ttfb:n.responseStart,dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd,fcp:(p.find(x=>x.name==='first-contentful-paint')||{}).startTime,lcp:window.__lcp,cls:window.__cls,transfer:n.transferSize,decoded:n.decodedBodySize}})())`));
    }
    const data = { measuredAt: new Date().toISOString(), page: 'index.html', viewport: '390x844', network: 'Fast 3G emulation (150ms RTT, 1.6Mbps down)', runs: runs.map(JSON.parse) };
    fs.writeFileSync(path.join(root, 'build', 'perf.json'), JSON.stringify(data, null, 2));
    console.log(JSON.stringify(data, null, 2));
    ws.close();
  } finally { child.kill(); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (_) {} }
})().catch(e => { console.error(e); process.exitCode = 1; });
