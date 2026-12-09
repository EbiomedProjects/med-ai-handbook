/* Generate canonical sample pages, sitemap, search index and offline manifest.
   Run from the repository root: node build/build.cjs */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { parseHTML } = require('linkedom');

const root = path.join(__dirname, '..');
const buildDate = new Date().toISOString().slice(0, 10);
const lastmod = file => { try { return fs.statSync(path.join(root, file)).mtime.toISOString().slice(0, 10); } catch (e) { return buildDate; } };
const entry = fs.existsSync(path.join(root, 'app.html')) ? 'app.html' : 'index.html';
const html = fs.readFileSync(path.join(root, entry), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
if (!script || !css) throw new Error('inline app or CSS not found');

function setup(hash = '#/') {
  const { document } = parseHTML(html);
  document.defaultView.HTMLElement.prototype.scrollIntoView = function () {};
  document.defaultView.HTMLElement.prototype.focus = function () {};
  const location = { hash, search: '', protocol: 'https:', origin: 'https://ebiomedprojects.github.io', pathname: '/med-ai-handbook/' + entry, href: 'https://ebiomedprojects.github.io/med-ai-handbook/' + entry, replace(v) { this.hash = v; } };
  const memory = new Map();
  const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
  class IO { observe() {} disconnect() {} }
  const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver: IO };
  const context = vm.createContext({ document, window, location, localStorage, navigator: { clipboard: { async writeText() {} } }, IntersectionObserver: IO, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
  vm.runInContext(script, context, { timeout: 10000 });
  return { document, location, context };
}
function render(hash) {
  const app = setup(hash);
  vm.runInContext('render()', app.context, { timeout: 10000 });
  return app;
}
const textOf = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripHash = s => s.replace(/^#\//, '');

const app = setup('#/');
const q = expr => vm.runInContext(expr, app.context);
const articles = q('Object.values(MED_ARTICLES).map(a => ({slug:a.slug,theme:a.theme,title:a.title,question:a.question,outcome:a.outcome}))');
const themes = q('MED_THEMES.map(t => ({id:t.id,name:t.name,no:t.no,lead:t.lead}))');
const topics = q('TOPIC_META.map(m => ({id:m.id,title:m.title[0],theme:m.theme}))');

const pages = [
  {route: '#/communication/sbar-handover', file: 'cases/sbar.html', title: '从交班记录到 SBAR：原句、成稿与逐句核验', kicker: '教学与沟通 · SBAR', desc: '一句口语交班如何拆成 S/B/A/R 四段，否定句和缺失信息分别怎么处理。', image: 'share-sbar.svg', imagePng: 'share-sbar.png'},
  {route: '#/evidence/systematic-review-forest', file: 'cases/forest.html', title: '从森林图到复算：合并值、权重与手机读数', kicker: '循证与论文写作 · 森林图', desc: '同一组研究输入如何生成图、表、数字，并在手机上读取完整数值表。', image: 'share-forest.svg', imagePng: 'share-forest.png'},
  {route: '#/toolkit?r=r21', file: 'toolkit/r21.html', title: '模板 21 · 问卷反向计分、维度得分与 Cronbach α', kicker: '数据库、接口与科研工具 · 模板', desc: '问卷反向计分、维度得分与 Cronbach α 的可复制代码、运行输入和验收卡。', image: 'share-r21.svg', imagePng: 'share-r21.png'}
];

const generated = [];
for (const page of pages) {
  const r = render(page.route);
  let main = r.document.querySelector('#main').innerHTML;
  main = main.replace(/href="#\//g, 'href="../app.html#/').replace(/href="#(?=[^/])/g, 'href="#').replace(/src="assets\//g, 'src="../assets/').replace(/href="assets\//g, 'href="../assets/');
  // Remove app-only controls that have no handler without the full application.
  main = main.replace(/<button[^>]*data-copy[^>]*>[\s\S]*?<\/button>/g, '');
  if (page.file.indexOf('toolkit/') === 0) main = main.replace(/<h1[^>]*>[\s\S]*?<\/h1>/, '<h1>' + esc(page.title) + '</h1>');
  const title = page.title;
  const canonical = 'https://ebiomedprojects.github.io/med-ai-handbook/' + page.file;
  const shell = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · 医学 AI 分享站</title>
<meta name="description" content="${esc(page.desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(page.desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://ebiomedprojects.github.io/med-ai-handbook/assets/${page.imagePng || page.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://ebiomedprojects.github.io/med-ai-handbook/assets/${page.imagePng || page.image}">
<style>${css}
.static-bar{display:flex;align-items:center;gap:14px;padding:12px 24px;border-bottom:1px solid #d9d3c6;background:#faf8f5;font:13px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans SC',sans-serif;flex-wrap:wrap}.static-bar a{color:#141413;text-decoration:none;border-bottom:1px solid #b8b2a6}.static-bar span{color:#6f6a5e}.static-bar a:last-child{margin-left:auto;color:#8a241b}.static-brand{display:inline-flex;align-items:center;gap:8px}.static-brand span{color:#141413;border:0}.static-brand svg{width:26px;height:26px;flex:none}.static-foot{max-width:1120px;margin:0 auto;padding:22px 24px 34px;border-top:1px solid #d9d3c6;color:#6f6a5e;font:12px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans SC',sans-serif}.static-foot a{color:#8a241b}@media(max-width:640px){.static-bar{padding:10px 14px;gap:8px;font-size:11.5px}.static-bar a:last-child{margin-left:0}.static-foot{padding:16px 14px 28px}}</style>
</head>
<body class="med-page static-page">
<header class="static-bar"><a class="static-brand" href="../index.html"><svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#12211c"/><path d="M15 47V18L32 35L49 18V47" fill="none" stroke="#f1eee5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="35" r="4.6" fill="#d6f85a"/><path d="M24 49H40" stroke="#d6f85a" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></svg><span>← ${esc('医学 AI 分享站')}</span></a><span>${esc(page.kicker)}</span><a href="../app.html#/search?q=${encodeURIComponent(page.kicker.split('·').pop().trim())}">检索相关材料</a></header>
<main id="main">${main}</main>
<footer class="static-foot"><p>这是发布前预生成的静态正文，禁用 JavaScript 也能阅读。完整筛选、模板复制与跨栏目检索在<a href="../app.html#${page.route.replace(/^#/, '')}">主站</a>。</p><p><a href="${canonical.replace('https://ebiomedprojects.github.io', '')}">规范链接</a> · 页面生成 ${buildDate} · 内容核查 2026-12-04 · 模板与来源以原站为准</p></footer>
</body>
</html>`;
  const out = path.join(root, page.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, shell);
  generated.push({ ...page, canonical, bytes: Buffer.byteLength(shell), gzip: zlib.gzipSync(Buffer.from(shell)).length });
}

/* Share images: simple SVG cards; replace with PNG later if a social platform rejects SVG. */
function shareSvg(title, sub) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#f1eee5"/><rect x="0" y="0" width="18" height="630" fill="#12211c"/><g transform="translate(80 34)"><rect width="56" height="56" rx="14" fill="#12211c"/><path d="M15 47V18L32 35L49 18V47" fill="none" stroke="#f1eee5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="35" r="4.6" fill="#d6f85a"/><path d="M24 49H40" stroke="#d6f85a" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></g><text x="152" y="72" font-family="Georgia,'Noto Serif SC',serif" font-size="26" fill="#59645d">MED AI HUB · 医学 AI 分享站</text><foreignObject x="78" y="150" width="1040" height="330"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Georgia,'Noto Serif SC',serif;font-size:54px;line-height:1.35;color:#12211c">${esc(title)}</div></foreignObject><text x="80" y="560" font-family="sans-serif" font-size="24" fill="#59645d">${esc(sub)}</text></svg>`;
}
const shares = [...pages.map(p => [p.image, p.title, p.desc]), ['share-home.svg', '医学 AI 分享站 · Med AI Hub', '医学 AI 文档与项目协作手册。']];
for (const [image, title, desc] of shares) {
  const file = path.join(root, 'assets', image);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, shareSvg(title, desc));
}

/* Search index: same fields the browser uses, no raw patient text. */
const index = q('crossIndex().map(x => ({type:x.type,title:x.title,href:x.href,summary:x.summary,meta:x.meta}))');
fs.writeFileSync(path.join(root, 'search-index.json'), JSON.stringify({ generatedAt: buildDate, count: index.length, items: index }, null, 1) + '\n');

/* Sitemap: only real, crawlable URLs. Hash routes are ignored by search engines, so they stay out. */
const base = 'https://ebiomedprojects.github.io/med-ai-handbook/';
const urls = ['', entry, ...pages.map(p => p.file)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(urls)].map(u => `  <url><loc>${base + u}</loc><lastmod>${u ? lastmod(u) : lastmod('index.html')}</lastmod></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + base + 'sitemap.xml\n');

/* Offline manifest; the ZIP itself is produced by build/offline.ps1. */
const offlineFiles = ['index.html', entry, 'search-index.json', 'sitemap.xml', 'assets/en-dict.js', ...pages.map(p => p.file), ...fs.readdirSync(path.join(root, 'assets', 'fonts')).map(f => 'assets/fonts/' + f)];
fs.mkdirSync(path.join(root, 'offline'), { recursive: true });
fs.writeFileSync(path.join(root, 'offline', 'manifest.json'), JSON.stringify({ generatedAt: buildDate, files: offlineFiles }, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'offline', 'README.txt'), '断网阅读包：解压后打开 index.html。若浏览器限制本地脚本，请用本地静态服务器打开；完整交互见 app.html。\n');

fs.writeFileSync(path.join(root, 'build', 'pages.json'), JSON.stringify(generated, null, 2) + '\n');
console.log('BUILD OK: ' + generated.map(p => p.file + ' ' + (p.gzip / 1024).toFixed(1) + 'KB gzip').join(', ') + '; search-index ' + index.length + ' rows');
