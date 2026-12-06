/* Build-time validation: fields, cross-references, sample arithmetic, search coverage.
   Run from the repository root: node build/validate.cjs */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { parseHTML } = require('linkedom');

const root = path.join(__dirname, '..');
const entry = process.env.SITE_ENTRY || (fs.existsSync(path.join(root, 'app.html')) ? 'app.html' : 'index.html');
const html = fs.readFileSync(path.join(root, entry), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('inline application script not found');
const { document } = parseHTML(html);
const location = { hash: '#/', search: '', protocol: 'file:', origin: 'null', pathname: '/C:/site/' + entry, href: 'file:///C:/site/' + entry, replace(v) { this.hash = v; } };
const memory = new Map();
const localStorage = { getItem(k) { return memory.get(k) ?? null; }, setItem(k, v) { memory.set(k, String(v)); } };
class IO { observe() {} disconnect() {} }
const window = { scrollTo() {}, addEventListener() {}, matchMedia() { return { matches: true }; }, IntersectionObserver: IO };
const context = vm.createContext({ document, window, location, localStorage, navigator: { clipboard: { async writeText() {} } }, IntersectionObserver: IO, Blob, URL, URLSearchParams, setTimeout, clearTimeout, console });
vm.runInContext(script, context, { timeout: 10000 });
const q = expr => vm.runInContext(expr, context);

const checks = [];
const fail = [];
function check(name, condition, detail) {
  checks.push({ name, ok: Boolean(condition), detail: detail || '' });
  if (!condition) fail.push(name + (detail ? ': ' + detail : ''));
}
const unique = arr => new Set(arr).size === arr.length;

const themes = q('MED_THEMES.map(t => t.id)');
const articles = q('Object.values(MED_ARTICLES).map(a => ({slug:a.slug,theme:a.theme,title:a.title}))');
const topics = q('TOPIC_META.map(m => ({id:m.id,theme:m.theme,article:m.article,template:m.template}))');
const recipes = q('TOOLKIT_RECIPES.map(x => x.id)');
const courses = q('Object.keys(PUBLIC_COURSES)');
const sources = q('MED_SOURCES.map(s => s.n)');
const library = q('MED_LIBRARY.map(x => x.id)');

check('6 themes', themes.length === 6, String(themes.length));
const playbooks = q('Object.entries(THEME_AGENT_PLAYBOOKS).map(([id,p]) => ({id,roles:p.roles.length,steps:p.steps.length,deliverables:p.deliverables.length,lessons:p.lessons.length,zh:p.prompt[0].length,en:p.prompt[1].length}))');
check('6 Agent playbooks', playbooks.length === 6 && playbooks.every(p => p.roles === 3 && p.steps === 4 && p.deliverables >= 5 && p.lessons >= 3 && p.zh > 100 && p.en > 100), JSON.stringify(playbooks));
const scenes = q('Object.entries(THEME_PROJECT_SCENES).map(([id,s]) => ({id,zh:s.title[0].length,en:s.title[1].length,leadZh:s.lead[0].length,leadEn:s.lead[1].length,steps:s.agentSteps.length,apps:s.aiApps.length,appFields:s.aiApps.every(a=>a.length===6&&a.every(v=>String(v).trim())),briefZh:s.brief[0].length,briefEn:s.brief[1].length,artifactZh:s.artifact[0].length,artifactEn:s.artifact[1].length,stopZh:s.stop[0].length,stopEn:s.stop[1].length,source:/^https:\\/\\//.test(s.sourceHref),article:s.article,theme:MED_ARTICLES[s.article]?.theme||""}))');
check('6 theme Agent scenes', scenes.length === 6 && scenes.every(s => themes.includes(s.id) && s.zh > 8 && s.en > 8 && s.leadZh > 40 && s.leadEn > 40 && s.steps === 3 && s.apps === 3 && s.appFields && s.briefZh > 60 && s.briefEn > 80 && s.artifactZh > 20 && s.artifactEn > 20 && s.stopZh > 10 && s.stopEn > 10 && s.source && s.theme === s.id), JSON.stringify(scenes));
check('6 distinct project-scene visuals', new Set(q('MED_THEMES.map(t => themeSceneVisual(t))')).size === 6, 'each theme needs its own visual grammar');
check('31 articles', articles.length === 31, String(articles.length));
check('31 unique article slugs', unique(articles.map(a => a.slug)), 'duplicate slug');
check('3 topics', topics.length === 3, String(topics.length));
check('27 templates', recipes.length === 27, String(recipes.length));
check('9 courses', courses.length === 9, String(courses.length));
check('9 course registry entries', Object.keys(q('COURSE_META')).length === 9);
check('135 source entries', sources.length === 135, String(sources.length));
check('49 resource cards', library.length === 49, String(library.length));
check('topic article refs resolve', topics.every(t => articles.some(a => a.slug === t.article && a.theme === t.theme)), JSON.stringify(topics));
check('topic template refs resolve', topics.every(t => recipes.includes(t.template)), JSON.stringify(topics.map(t => t.template)));
check('article handoff templates resolve', articles.every(a => recipes.includes(q('ARTICLE_TPLS')[a.slug] || 'r26')), 'missing template');

const nhanes = q('(() => { const rows=TOPIC_DATA.nhanes; const examined=rows.filter(r=>r.exam); const valid=examined.filter(r=>r.sbp1!=null&&r.sbp2!=null); return {interviewed:rows.length, examined:examined.length, valid:valid.length}; })()');
check('NHANES flow 12→10→9', nhanes.interviewed === 12 && nhanes.examined === 10 && nhanes.valid === 9, JSON.stringify(nhanes));
const lung = q('(() => { const m=th=>{const tp=TOPIC_DATA.lungPos.filter(x=>x>=th).length,fn=TOPIC_DATA.lungPos.length-tp,fp=TOPIC_DATA.lungNeg.filter(x=>x>=th).length,tn=TOPIC_DATA.lungNeg.length-fp;return {tp,fp,fn,tn};}; return {a:m(.5),b:m(.7)}; })()');
check('lung matrix .5 = 6/4/2/8', lung.a.tp === 6 && lung.a.fp === 4 && lung.a.fn === 2 && lung.a.tn === 8, JSON.stringify(lung.a));
check('lung matrix .7 = 4/1/4/11', lung.b.tp === 4 && lung.b.fp === 1 && lung.b.fn === 4 && lung.b.tn === 11, JSON.stringify(lung.b));
const splitDup = q('(() => { const map={}; TOPIC_DATA.split.forEach(([p,s])=>{ (map[p]=map[p]||[]).push(s); }); return Object.entries(map).filter(([,v])=>v.length>1); })()');
check('duplicate patient split is detected', splitDup.length === 1 && splitDup[0][0] === 'P001', JSON.stringify(splitDup));

const index = q('crossIndex()');
check('cross index has 265 rows', index.length === 265, String(index.length));
const terms = ['SBAR', 'MIMIC-IV', '多重插补', 'NHANES', '森林图', 'Cronbach', '肺结节', 'PRISMA', '数据泄漏', '问卷'];
const termHits = terms.map(term => ({ term, hits: index.filter(x => x.hay.includes(term.toLowerCase())).length, types: [...new Set(index.filter(x => x.hay.includes(term.toLowerCase())).map(x => x.type))] }));
check('ten acceptance terms all hit', termHits.every(x => x.hits > 0), JSON.stringify(termHits));
check('search spans more than one section', termHits.some(x => x.types.length > 1), JSON.stringify(termHits));

const raw = Buffer.byteLength(html);
const gzip = zlib.gzipSync(Buffer.from(html)).length;
const report = {
  generatedAt: new Date().toISOString(),
  entry,
  bytes: { raw, gzip, kbGzip: +(gzip / 1024).toFixed(1) },
  counts: { themes: themes.length, articles: articles.length, topics: topics.length, recipes: recipes.length, courses: courses.length, sources: sources.length, library: library.length, search: index.length, projectScenes: scenes.length },
  termHits,
  checks
};
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('VALIDATE ' + (fail.length ? 'FAIL' : 'OK') + ': ' + checks.length + ' checks, ' + articles.length + ' articles, ' + topics.length + ' topics, ' + index.length + ' search rows, gzip ' + report.bytes.kbGzip + ' KB');
if (fail.length) {
  console.error(fail.join('\n'));
  process.exitCode = 1;
}
