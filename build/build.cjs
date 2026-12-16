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
// Inline the teaching modules so the application also works directly from disk.
const source = name => fs.readFileSync(path.join(root, 'content', name), 'utf8').trim();
const notes = JSON.parse(source('article-notes.json'));
const teaching = [source('tasks.js'), 'const FIELD_NOTES = ' + JSON.stringify(notes, null, 2) + ';', source('teaching.js'),
  'const CASE_CHECKS = ' + JSON.stringify(JSON.parse(source('worksheet.json')), null, 2) + ';',
  source('explore.js'), 'const OPERATIONS = '+JSON.stringify(JSON.parse(source('operations.json')),null,2)+';', source('workbench.js'),
  'const CASE_LEADS = '+JSON.stringify(JSON.parse(source('case-leads.json')),null,2)+';', source('folio.js')].join('\n\n');
const region = /\/\* teaching:start \*\/[\s\S]*?\/\* teaching:end \*\//;
const original = fs.readFileSync(path.join(root, entry), 'utf8');
if (!region.test(original) || /<\/script/i.test(teaching)) throw Error('Invalid teaching module');
const html = original.replace(region, () => '/* teaching:start */\n' + teaching + '\n/* teaching:end */');
if (html !== original) fs.writeFileSync(path.join(root, entry), html);
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
const css = [...html.split("</head>")[0].matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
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
// Keep the lightweight and full landing pages in sync.
const litePath = path.join(root, 'index.html');
const liteSource = fs.readFileSync(litePath, 'utf8');
const journalRegion = /<!-- journal:start -->[\s\S]*?<!-- journal:end -->/;
if (!journalRegion.test(liteSource)) throw new Error('Missing homepage markers');
const landing = q('journalHome(true)');
fs.writeFileSync(litePath, liteSource.replace(journalRegion, () =>
  '<!-- journal:start -->\n' + landing + '\n<!-- journal:end -->'));
const articles = q('Object.values(MED_ARTICLES).map(a => ({slug:a.slug,theme:a.theme,title:a.title,question:a.question,outcome:a.outcome}))');
const themes = q('MED_THEMES.map(t => ({id:t.id,name:t.name,no:t.no,lead:t.lead}))');
const topics = q('TOPIC_META.map(m => ({id:m.id,title:m.title[0],theme:m.theme}))');

const pages = [
  {route: '#/communication/sbar-handover', file: 'cases/sbar.html', title: '从交班记录到 SBAR：原句、成稿与逐句核验', kicker: '教学与沟通 · SBAR', desc: '一句口语交班如何拆成 S/B/A/R 四段，否定句和缺失信息分别怎么处理。', image: 'share-sbar.svg', imagePng: 'share-sbar.png'},
  {route: '#/evidence/systematic-review-forest', file: 'cases/forest.html', title: '从森林图到复算：合并值、权重与手机读数', kicker: '循证与论文写作 · 森林图', desc: '同一组研究输入如何生成图、表、数字，并在手机上读取完整数值表。', image: 'share-forest.svg', imagePng: 'share-forest.png'},
  {route: '#/toolkit?r=r21', file: 'toolkit/r21.html', title: '模板 21 · 问卷反向计分、维度得分与 Cronbach α', kicker: '数据库、接口与科研工具 · 模板', desc: '问卷反向计分、维度得分与 Cronbach α 的可复制代码、运行输入和验收卡。', image: 'share-r21.svg', imagePng: 'share-r21.png'}
];

// The offline files come from the same template data as the live downloads.
const samples = q("RECIPE_SAMPLES");
const sampleFiles = [];
fs.mkdirSync(path.join(root, "toolkit"), {recursive:true});
for (const [id, sample] of Object.entries(samples)) {
  const recipe = q("TOOLKIT_RECIPES").find(r => r.id === id);
  for (const [name, data] of [[sample.file, sample.rows], [id + ".R", recipe.code]]) {
    const file = "toolkit/" + name;
    fs.writeFileSync(path.join(root,file), data);
    sampleFiles.push(file);
  }
}

function readingContent(page) {
  const {document} = render(page.route);
  const main = document.querySelector("#main");
  if (page.file === "toolkit/r21.html") {
    const view = main.querySelector("#tk-cook-view");
    view.querySelector(".tk-cook-head h3").remove();
    view.querySelector(".codebar").remove();
    view.querySelector(".sample-file a").setAttribute("href", samples.r21.file);
    // file:// browsers may navigate to a local .R file instead of downloading it.
    const script64 = Buffer.from(q('TOOLKIT_RECIPES.find(r => r.id === "r21").code')).toString('base64');
    main.innerHTML = `<article class="script-page"><h1>${esc(page.title)}</h1>
      <a class="script-download" download="r21.R" href="data:text/plain;charset=utf-8;base64,${script64}">下载 R 脚本 ↓</a>
      ${view.innerHTML}</article>`;
  } else {
    // Anchors remain operable with scripting disabled. Drop live progress indicators.
    main.querySelectorAll("[data-reader-target]").forEach(button => {
      const id = button.getAttribute("data-reader-target");
      if (!document.getElementById(id)) throw new Error("Missing reader section " + id);
      const link = document.createElement("a");
      link.href = "#" + id;
      link.textContent = button.textContent.replace(/^(\d{2})\s*/, "$1 · ");
      button.replaceWith(link);
    });
    main.querySelectorAll(".reader-rail-label, .reader-rail-inner>p, .reader-rail-progress, .reader-progress").forEach(el=>el.remove());
  }
  // No script in the standalone edition. Print every step, including the answer.
  main.querySelectorAll(".walk-frame").forEach(el=>el.removeAttribute("hidden"));
  main.querySelectorAll(".walk-index,.walk-foot,.walk-bottom,.ai-modes,.walk-copy,.ai-actions").forEach(el=>el.remove());
  main.querySelectorAll(".review-sheet textarea").forEach(el=>el.remove());
  main.querySelectorAll(".review-sheet>label").forEach(el=>el.remove());
  main.querySelectorAll(".xp-jump").forEach(el=>el.setAttribute("href","#sec-output"));
  main.querySelectorAll("button").forEach(button => button.remove());
  main.querySelectorAll("a").forEach(link => {
    const href = link.getAttribute("href") || "";
    if (href.startsWith("#/")) link.setAttribute("href", "../app.html" + href);
  });
  return main.innerHTML.replace(/^[ \t]+$/gm, '').replace(/src="assets\//g, 'src="../assets/').replace(/href="assets\//g, 'href="../assets/');
}

const generated = [];
for (const page of pages) {
  const main = readingContent(page);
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
.static-bar{display:flex;align-items:center;gap:14px;padding:12px 24px;border-bottom:1px solid #d9d3c6;background:#faf8f5;font:13px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans SC',sans-serif;flex-wrap:wrap}.static-bar a{color:#141413;text-decoration:none;border-bottom:1px solid #b8b2a6}.static-bar span{color:#6f6a5e}.static-bar a:last-child{margin-left:auto;color:#8a241b}.static-brand{display:inline-flex;align-items:center;gap:8px}.static-brand span{color:#141413;border:0}.static-brand svg{width:26px;height:26px;flex:none}.static-foot{max-width:1120px;margin:0 auto;padding:22px 24px 34px;border-top:1px solid #d9d3c6;color:#6f6a5e;font:12px/1.7 -apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans SC',sans-serif}.static-foot a{color:#8a241b}@media(max-width:640px){.static-bar{padding:10px 14px;gap:8px;font-size:11.5px}.static-bar a:last-child{margin-left:0}.static-foot{padding:16px 14px 28px}}.static-page .reader-rail-nav a,.static-page .reader-jump a{display:block;padding:8px 10px;font-size:14px;line-height:1.55;color:#185244;text-underline-offset:3px}
.static-page .reader-jump a{white-space:nowrap}
.static-page .reader-jump>div{overflow:auto;display:flex;flex-wrap:wrap}
.static-page .reader-flow section:target{border-left:3px solid #397661;padding-left:14px}
.static-page .static-foot a,.static-page .script-page a{text-decoration:underline;text-underline-offset:3px}
.static-page .script-page{max-width:860px;margin:auto;padding:26px 18px}
.static-page .script-page h1{font:700 clamp(23px,4vw,34px)/1.35 var(--serif);margin:0 0 12px}
.static-page .script-page .codewrap{overflow:auto}
.static-page .script-download{display:inline-block;margin:10px 0;padding:12px 18px;color:white;background:#164b40;border-radius:6px}
.static-page .script-page .tk-cook-meta{overflow-wrap:anywhere}
@media(max-width:760px){.static-page .script-page .tk-cook-meta{display:block}}
</style>
<link rel="stylesheet" href="../assets/journal.css">
<link rel="stylesheet" href="../assets/reading.css">
<link rel="stylesheet" href="../assets/ai.css">
<link rel="stylesheet" href="../assets/lessons.css">
<link rel="stylesheet" href="../assets/field.css">
</head>
<body class="med-page static-page">
<header class="static-bar"><a class="static-brand" href="../index.html"><svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#12211c"/><path d="M15 47V18L32 35L49 18V47" fill="none" stroke="#f1eee5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="35" r="4.6" fill="#d6f85a"/><path d="M24 49H40" stroke="#d6f85a" stroke-width="2.6" stroke-linecap="round" opacity=".7"/></svg><span>← ${esc('医学 AI 分享站')}</span></a><span>${esc(page.kicker)}</span><a href="../app.html#/search?q=${encodeURIComponent(page.kicker.split('·').pop().trim())}">检索相关材料</a></header>
<main id="main">${main}</main>
<footer class="static-foot"><p>本页支持无脚本阅读。需要筛选、复制或检索时，请打开<a href="../app.html#${page.route.replace(/^#/, '')}">主站</a>。</p><p><a href="${canonical}">规范链接</a> · 页面生成 ${buildDate} · 内容核查 ${page.file === "toolkit/r21.html" ? "2026-12-15" : "2026-12-04"} · 模板与来源以原站为准</p></footer>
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
const index = q('crossIndex().map(x => ({type:x.type,title:x.title,href:x.href,summary:x.summary,meta:x.meta,alias:x.alias,extra:x.extra}))');
fs.writeFileSync(path.join(root, 'search-index.json'), JSON.stringify({ generatedAt: buildDate, count: index.length, items: index }, null, 1) + '\n');

/* Sitemap: only real, crawlable URLs. Hash routes are ignored by search engines, so they stay out. */
const base = 'https://ebiomedprojects.github.io/med-ai-handbook/';
const urls = ['', entry, ...pages.map(p => p.file)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(urls)].map(u => `  <url><loc>${base + u}</loc><lastmod>${u ? lastmod(u) : lastmod('index.html')}</lastmod></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + base + 'sitemap.xml\n');

/* Offline manifest; the ZIP itself is produced by build/offline.ps1. */
const offlineFiles = ['index.html', entry, 'search-index.json', 'sitemap.xml', 'assets/en-dict.js', 'assets/journal.css', 'assets/reading.css', 'assets/ai.css', 'assets/projects.css', 'assets/studio.css', 'assets/edition.css', 'assets/lessons.css', 'assets/field.css', 'assets/Gray726.png', 'assets/Gray728.png', 'assets/PurkinjeCell.jpg', 'toolkit/nhanes-bmi.R', 'toolkit/nhanes-reference/means.png', ...['review','talk','proposal','nhanes'].map(id=>'toolkit/'+id+'-kit.zip'), 'assets/Gray490.png', 'assets/cover-lung.webp', 'assets/handover.webp', 'assets/sample.svg', ...pages.map(p => p.file), ...sampleFiles, ...fs.readdirSync(path.join(root, 'assets', 'fonts')).map(f => 'assets/fonts/' + f)];
fs.mkdirSync(path.join(root, 'offline'), { recursive: true });
fs.writeFileSync(path.join(root, 'offline', 'manifest.json'), JSON.stringify({ generatedAt: buildDate, files: offlineFiles }, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'offline', 'README.txt'), '断网阅读包：解压后打开 index.html。若浏览器限制本地脚本，请用本地静态服务器打开；完整交互见 app.html。\n');

fs.writeFileSync(path.join(root, 'build', 'pages.json'), JSON.stringify(generated, null, 2) + '\n');
console.log('BUILD OK: ' + generated.map(p => p.file + ' ' + (p.gzip / 1024).toFixed(1) + 'KB gzip').join(', ') + '; search-index ' + index.length + ' rows');
