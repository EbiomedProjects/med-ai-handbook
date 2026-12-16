// Exercise headlines and leads are independent of the text sent to a model.
function exerciseLead(id) {
  const [,,lead]=CASE_LEADS[id];
  return lang==="en"?AI_LESSONS[id][1][2]:lead;
}
function paperProof(){
  const ring=`<svg viewBox="0 0 90 46" aria-hidden="true"><path d="M69 6C46 -1 6 6 4 23S36 45 60 40S92 17 76 9Q64 2 42 6"/></svg>`;
  const cell=()=>`<td><span class="proof-no"><span>60</span>${ring}</span><ins hidden>${t("未报告","Unknown")}</ins></td>`;
  return `<figure class="proof-desk">
    <div class="proof-slip">
    <div class="proof-line"><span>${t("表 1　运动频率与睡眠评分","Table 1. Exercise & sleep scores")}</span><i>n = 120</i></div>
    <table><thead><tr><th scope="col">${t("每周运动","Per week")}</th><th scope="col">${t("人数","Students")}</th><th scope="col">${t("平均分","Mean")}</th></tr></thead>
    <tbody><tr><th scope="row">${t("≥ 3 次","≥ 3 times")}</th>${cell()}<td>78</td></tr>
    <tr><th scope="row">${t("＜ 3 次","< 3 times")}</th>${cell()}<td>72</td></tr></tbody></table>
    <figcaption><span aria-live="polite">${t("这两个数从哪儿来？","Where did these numbers come from?")}</span>
    <button type="button" data-proof aria-pressed="false">${t("看改稿","See edit")}</button></figcaption>
    </div></figure>`;
}
function caseDirectory(groups,hub) {
  const total=groups.reduce((n,[,keys])=>n+keys.length,0);
  const list=groups.map(([heading,keys],n)=>`<section class="ai-group" data-shelf="${n}"><h2>${esc(heading)}</h2>
      <div>${keys.map(key=>`<a href="#/ai/${key}" data-exercise="${key}"><span>${esc(aiText(key)[0])}</span>${lang==="en"?"":`<small>${esc(CASE_LEADS[key][0])}</small>`}</a>`).join("")}</div></section>`).join("");
  return `<article class="ai-study folio">
    ${learnCrumb(hub)}
    <section class="folio-lead">
    <div><small>${t("读摘要　/　课堂虚构案例","Reading an abstract　/　Fictional case")}</small>
    <h1>${esc(aiText("abstract")[0])}</h1>
    <p>${t("一项调查纳入了 120 名学生。每周运动至少三次的那组，睡眠评分平均为 78 分，另一组为 72 分。请 AI 整理成表，草稿里却多了两个原文没有的数字。","A survey of 120 students reports mean sleep scores of 78 and 72 for two groups. The AI draft adds two numbers that never appeared in the abstract.")}</p>
    <a href="#/ai/abstract">${t("读原文，试着改一次提问","Read the abstract and revise the prompt")} <span aria-hidden="true">↗</span></a></div>
    ${paperProof()}
    </section>
    <div class="folio-band"><h2>${t("案例目录","Case index")}</h2>
      <label><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input type="search" aria-label="${t("查找练习","Search exercises")}" placeholder="${t("搜案例，如交班、均值、Python","Search cases, e.g. Python")}" autocomplete="off"></label>
      <span role="status">${t("共 "+total+" 篇",total+" cases")}</span></div>
    <div class="folio-list">
      <nav aria-label="${t("按主题筛选","Filter by topic")}">
      ${[t("全部案例","All cases"),...groups.map(g=>g[0])].map((name,i)=>`<button type="button" data-filter-shelf="${i-1}" aria-pressed="${i===0}">${esc(name)}</button>`).join("")}
      </nav>
      <div class="folio-pages">${list}<p hidden class="folio-empty">${t("没有匹配的案例。","No matching cases.")} <button type="button">${t("显示全部","Show all")}</button></p></div>
    </div>
    <p class="ai-note">${aiSafety()}</p>
  </article>`;
}
function initFolio(){
  const folio=document.querySelector(".ai-study.folio");
  if(!folio)return;
  const figure=folio.querySelector(".proof-slip"),proof=figure.querySelector("[data-proof]");
  proof.onclick=()=>{
    const edited=proof.getAttribute("aria-pressed")!=="true";
    proof.setAttribute("aria-pressed",String(edited));
    proof.textContent=edited?t("看原稿","Undo edit"):t("看改稿","See edit");
    figure.querySelectorAll(".proof-no").forEach(el=>el.hidden=edited);
    figure.querySelectorAll("ins").forEach(el=>el.hidden=!edited);
    figure.querySelector("figcaption span").textContent=edited?t("只给了总人数，分组人数未知。","The source gives only the total."):t("这两个数从哪儿来？","Where did these numbers come from?");
  };
  const search=folio.querySelector("input"),groups=[...folio.querySelectorAll("[data-shelf]")];
  const filters=folio.querySelectorAll("[data-filter-shelf]"),status=folio.querySelector('[role="status"]');
  const empty=folio.querySelector(".folio-empty");
  let shelf=-1;
  const index=groups.map(group=>[group,[...group.querySelectorAll("a")].map(el=>{
    const id=el.dataset.exercise;
    return [el,[group.querySelector("h2").textContent,id,...CASE_LEADS[id].slice(0,3),...AI_LESSONS[id].flatMap(row=>row.slice(0,4))].join(" ").toLowerCase()];
  })]);
  function update(){
    const words=(search.value||"").trim().toLowerCase().split(/\s+/);
    let n=0;
    for(const [group,links] of index){
      let shown=0;
      for(const [el,text] of links){
        el.hidden=!(shelf===-1||shelf===+group.dataset.shelf)||!words.every(s=>text.includes(s));
        if(!el.hidden)shown++;
      }
      group.hidden=!shown;
      n+=shown;
    }
    empty.hidden=!!n;
    status.textContent=t("共 "+n+" 篇",n+(n===1?" case":" cases"));
    filters.forEach(el=>el.setAttribute("aria-pressed",String(shelf===+el.dataset.filterShelf)));
  }
  filters.forEach(el=>el.onclick=()=>{
    shelf=+el.dataset.filterShelf;
    update();
    const band=folio.querySelector(".folio-band");
    if(band.getBoundingClientRect?.().top<64)band.scrollIntoView({block:"start"});
  });
  search.oninput=update;
  empty.querySelector("button").onclick=()=>{shelf=-1;search.value="";update();search.focus()};
}

function markedDraft(id,bad,check){
  const [,,,phrase,note]=CASE_LEADS[id];
  const start=lang==="en"?-1:bad.indexOf(phrase);
  const line=start<0?esc(bad):esc(bad.slice(0,start))+"<mark>"+esc(phrase)+"</mark>"+esc(bad.slice(start+phrase.length));
  return `<div class="folio-draft">
    <span>${t("待核对的草稿","Draft to check")}</span><blockquote>${line}</blockquote>
    <details><summary>${t("看批注","Read note")}</summary><p>${esc(t(note,check))}</p></details>
  </div>`;
}
