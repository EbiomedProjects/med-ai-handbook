// 将 assets/share-*.svg 导出为 1200×630 PNG，供不支持 SVG 的社交平台使用。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = path.join(os.tmpdir(), 'med-share-' + Date.now());
const port = 9272;
const root = path.join(__dirname, '..', 'assets');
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
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    for (const name of ['share-home', 'share-sbar', 'share-forest', 'share-r21']) {
      await send('Page.navigate', { url: 'file:///' + root + '/' + name + '.svg' });
      await sleep(500);
      console.log(name, await evalv(`JSON.stringify({w:document.documentElement.scrollWidth,h:innerHeight})`));
      const png = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
      fs.writeFileSync(path.join(root, name + '.png'), Buffer.from(png.data, 'base64'));
    }
    ws.close();
  } finally { child.kill(); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (_) {} }
})().catch(e => { console.error(e); process.exitCode = 1; });
