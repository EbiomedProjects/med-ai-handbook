// Interactive figures use the very same rows the student copies to the assistant.
const EXPLORE = {
  abstract:["同一段摘要，换一个比较单位~Change the unit of comparison",["比较分数~Points","比较人数~Students"]],
  screen:["逐条检查入选条件~Check the criteria for each record",["A","B","C","D"]],
  plan:["把表格停在某一周~Freeze the export at a given week",["第 2 周~Week 2","第 4 周~Week 4","第 8 周~Week 8"]],
  table:["换一个算法，看看分母~Change the counting rule",["所有非空行~All scores","去重后补零~Fill zero","按原规则~As specified"]],
  handover:["一句话能证实什么？~What does each statement support?",["08:00","08:10","09:00"]],
  slides:["换一个问题，标题就要变~A different question changes the title",["比后测~Final scores","比变化~Changes"]]
};
function exploreState(item,k){
  const tr=sceneText, rows=item.rows.map(x=>tr(x).split("|"));
  const teal="var(--series0)",rust="var(--rust)", ink="var(--ink)",muted="var(--faint)",rule="var(--rule)";
  const txt=(x,y,s,c=ink,size=14,align="middle")=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" fill="${c}">${esc(String(s))}</text>`;
  const line=(x,y,u,v,color,w=1)=>`<path d="M${x} ${y} L${u} ${v}" stroke="${color}" stroke-width="${w}"/>`;
  const dot=(x,y,color,w=5)=>`<circle cx="${x}" cy="${y}" r="${w}" fill="${color}"/>`;
  const chart=(draw,label)=>`<svg viewBox="0 0 340 145" role="img" aria-label="${escAttr(label)}">${draw}</svg>`;
  const output=(visual,calc,explain,active)=>({html:`${visual}<strong class="xp-number">${calc}</strong><p>${explain}</p>`,active});
  switch(item.id){
    case "abstract":{
      const values=rows.map(r=>+r[k?1:2]), [a,b]=values, unit=k?t("人","students"):t("分","points");
      const result=k?`${a} + ${b} = ${a+b} ${unit}`:`${a} − ${b} = ${a-b} ${unit}`;
      const draw=[0,25,50,75,100].map(n=>line(88+2*n,12,88+2*n,115,rule)+txt(88+2*n,136,n,muted,12)).join("")+
        rows.map(([name],i)=>txt(4,45+50*i,name,ink,14,"start")+line(88,40+i*50,88+values[i]*2,40+i*50,i?rust:teal,13)+txt(98+values[i]*2,45+i*50,values[i],ink,15,"start")).join("");
      return output(chart(draw,rows.map((r,i)=>r[0]+" "+values[i]+" "+unit).join(", ")),result,k?t("两个组共 80 人。人数列回答谁参加了调查，不能当成测验分数。","The count column tells us who took part. These values are not scores."):t("同一张百分制试卷上比较两组均分。没有同一个人的前后成绩，不能说每人都进步了。","Compare the two group means on the same 100-point scale. There is no before-and-after score for each person."),[0,1]);
    }
    case "screen":{
      const [,group,end]=rows[k], flags=[[1,1],[0,1],[1,0],[2,1]][k];
      const cells=[group,end].map((v,i)=>`<div><small>${i?t("结局","Outcome"):t("人群","Population")}</small>${esc(v)}<b>${[t("× 不符","× Exclude"),t("✓ 符合","✓ Matches"),t("? 待核","? Unclear")][flags[i]]}</b></div>`).join("");
      return output(`<div class="xp-pair">${cells}</div>`,[t("调取全文","Get full text"),t("排除 · 人群","Exclude · group"),t("排除 · 结局","Exclude · outcome"),t("待查全文","Unclear · retrieve")][k],
        tr(["摘要两项都符合。读完全文并按标准复核后才能决定最终纳入。~Both criteria match. Read the full text before a final decision.","即便有考官评分，住院医师仍与预先约定的人群不同。~The examiner score matches, but residents are outside this study population.","只问了满意度，没报告考官对交班表现的评分。~Satisfaction alone does not measure observed performance.","在方法部分找招募院系和学生专业，再决定是否排除。~Look for programme and recruitment details in Methods before excluding."][k]),[k]);
    }
    case "plan":{
      const time=[2,4,8], ids=[0,2,1], visible=ids.slice(0,k+1);
      const names=[t("A 出勤","A Attendance"),t("C 提交","C Submission"),t("B 期末","B Grade")];
      const draw=line(53,69,287,69,rule,3)+line(53,69,53+117*k,69,teal,3)+time.map((w,i)=>{
        const x=53+117*i,c=i<=k?teal:muted;
        return txt(x,37,t("第 "+w+" 周","Week "+w),c)+dot(x,69,c,k===i?9:5)+txt(x,104,names[i],c,13)+txt(x,130,i<=k?t("可见","Recorded"):t("未产生","Future"),c,12)
      }).join("");
      const label=visible.map(i=>rows[i][0]).join(" · ");
      return output(chart(draw,label),label,tr(["在这里锁定输入。此刻只能看到 A。~Freeze predictors here. Only A is available.","现在可以核实第 4 周的标签 C，不能把它送回第 2 周做预测。~C can now label outcomes. It cannot be used back at week two.","期末导出表看似完整。回到第 2 周，B 和 C 都消失了，这就是需要排除的未来信息。~The final export contains everything. Return to week two to see which fields came from the future."][k]),visible);
    }
    case "table":{
      const values=rows.map(([id,time,v],i)=>{
        if(k&&rows.some(([key,at])=>id===key&&at>time))return null;
        return v==="—"?(k===1?0:null):Number(v);
      });
      const active=values.flatMap((v,i)=>v===null?[]:[i]),scores=active.map(i=>values[i]);
      const calc=`(${scores.join(" + ")}) ÷ ${scores.length} = ${(scores.reduce((x,y)=>x+y,0)/scores.length).toFixed(2)}`;
      const cards=rows.map(([id,at,v],i)=>`<div class="${values[i]===null?"xp-drop":""}"><span>${id}</span><small>${at}</small><b>${values[i]===null?"×":values[i]}</b></div>`).join("");
      return output(`<div class="xp-strip">${cards}</div>`,calc,tr(["S02 被算了两次。× 表示该行不进均值。试试只保留最后一次。~S02 contributes twice. × marks excluded rows. Keep the last entry instead.","S02 去重了，但 S03 被当成零分。这会把均值压低。~S02 counts once, but an invented zero for S03 lowers the mean.","S02 取 09:08。S03 计入参与人数，因评分缺失不进均值。4 人参加，3 份可用。~Use S02 at 09:08. Count S03 as participating but missing a score. Four people, three scores."][k]),active);
    }
    case "handover":{
      const [at,who,quote]=rows[k];
      return output(`<div class="xp-quote"><small>${at}　${who}</small>${esc(quote)}</div>`,[t("本人自述","Self-report"),t("计划中的事","Planned"),t("尚待核实","Unconfirmed")][k],
        tr(["保留“没睡好”，原话没有给出诊断。~Preserve the report of poor sleep. No diagnosis is given.","“计划”只说明有这个打算。找不到拨出时间时，完成时间留空。~A plan records intent. Leave completion time blank.","“好像”不能证明拨通过电话。把有没有拨打和有没有接通分成两个问题。~May have does not confirm a call. Separate attempts from connections."][k]),[k]);
    }
    case "slides":{
      const scores=rows.map(r=>r[2].split("→").map(Number)),[[a,b],[c,d]]=scores;
      const calc=k?`(${b} − ${a}) − (${d} − ${c}) = ${b-a-d+c}`:`${b} − ${d} = ${b-d}`;
      const y=v=>113-(v-60)*4.6;
      const draw=txt(85,17,t("前测","Pre"),muted,13)+txt(247,17,t("后测","Post"),muted,13)+
        scores.map(([p,q],i)=>{
          const color=i?rust:teal;
          return line(85,y(p),247,y(q),k?color:rule,2)+dot(85,y(p),k?color:rule)+dot(247,y(q),color)+
            txt(72,y(p)+(i?-3:13),p,k?color:muted,14,"end")+txt(260,y(q)+(i?13:0),q,color,15,"start")+
            (k?txt(163,i?107:51,"+"+(q-p),color,17):"");
        }).join("")+txt(97,140,t("新增课程班","New course"),teal,13)+txt(239,140,t("常规班","Usual"),rust,13);
      return output(chart(draw,calc),calc+t(" 分"," points"),k?t("各班先减去自己的前测，再比较两班的平均变化。","Subtract each class baseline, then compare changes."):t("只看右端两个点。标题写“后测均分差”时，4 分才是对应的数。","Read only the right-hand dots. Four points describes the final score gap."),[0,1]);
    }
  }
}
function explorePanel(item) {
  const [label,options]=EXPLORE[item.id];
  return `<figure class="xp-demo">
    <figcaption>${sceneText(label)}</figcaption>
    <div class="xp-controls" role="group" aria-label="${escAttr(sceneText(label))}">
      ${options.map((v,i)=>`<button type="button" data-xp="${i}" aria-pressed="${i===0}">${sceneText(v)}</button>`).join("")}
    </div>
    <div class="xp-frame" aria-live="polite" aria-atomic="true">${exploreState(item,0).html}</div>
  </figure>`;
}
function initExploration(page,item) {
  const picks=page.querySelectorAll("[data-xp]"),original=page.querySelectorAll(".field-record tbody tr");
  function show(k){
    const state=exploreState(item,k);
    picks.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===k)));
    original.forEach((row,i)=>row.classList.toggle("xp-active",state.active.includes(i)));
    page.querySelector(".xp-frame").innerHTML=state.html;
  }
  picks.forEach((btn,i)=>btn.onclick=()=>show(i));
  show(0);
}

function caseWorksheet(a){
  return `<div class="review-sheet">
    <label><span>${t("先写下你的判断","Your first reading")}</span>
      <small>${t("只用文中的模拟材料。文字不上传，离开本页会清空。","Use the fictional example only. Text stays on this page and clears on navigation.")}</small>
      <textarea rows="3" maxlength="2500" autocomplete="off" spellcheck="false" data-review-note></textarea>
    </label>
    <fieldset><legend>${t("对照原文逐项核对","Check against the source")}</legend>
    ${CASE_CHECKS[a.slug].map(s=>`<label><input type="checkbox"><span>${esc(sceneText(s))}</span></label>`).join("")}
    </fieldset>
    <button type="button" data-review-save>${t("下载我的核对表","Save my worksheet")} ↓</button><span role="status"></span>
  </div>`;
}
function bindWorksheet(){
  const save=document.querySelector("[data-review-save]");
  if(!save)return;
  const root=save.closest(".field-return");
  const jump=document.querySelector(".xp-jump");
  if(jump) jump.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    root.setAttribute("tabindex","-1");
    root.focus({preventScroll:true});
    root.scrollIntoView({block:"start",behavior:"instant"});
  };
  save.onclick=()=>{
    const lines=[document.querySelector("#main h1").textContent,root.querySelector(".field-prompt p").textContent,
      t("我的判断","My reading"),root.querySelector("textarea").value.trim()||t("待填写","Not filled in"),
      ...[...root.querySelectorAll("input")].map(input=>(input.checked?"[x] ":"[ ] ")+input.parentElement.textContent.trim()),
      t("参考稿","Worked example"),root.querySelector("details p").textContent];
    const status=save.nextElementSibling;
    downloadLabFile("review-"+root.dataset.slug+".txt",lines.join("\n\n"),status,"text/plain;charset=utf-8");
    status.textContent=status.textContent.includes(".txt")?t("已生成核对表","Worksheet ready"):t("请手动复制","Copy manually");
  };
}
function homeExample(tr){
  return `<figure class="xp-atlas">
    <div class="xp-kicker"><b>${tr("读图练习","Figure check")}</b><span>Gray’s Anatomy　/　<a href="https://commons.wikimedia.org/wiki/File:Gray728.png" target="_blank" rel="noopener">Fig. 728 ↗</a></span></div>
    <div class="xp-plate"><img width="500" height="348" src="assets/Gray728.png" alt="Gray’s Anatomy, Fig. 728"><span class="xp-ring"></span></div>
    <figcaption>
      <p>${tr("假如 AI 把蓝色区域标成 PARIETAL LOBE，你能从图里找出错误吗？","Suppose AI labels the blue area PARIETAL LOBE. Can you spot the error?")}</p>
      <details><summary>${tr("对照原图查错","Check the label")}</summary>
        <p>${tr("看左上方的蓝色区域，原字是 FRONTAL LOBE。PARIETAL LOBE 印在黄色区域。请 AI 同时给出位置和原文，再逐字核对。","The blue area at upper left reads FRONTAL LOBE. PARIETAL LOBE is in yellow. Ask for both location and wording, then check them against the drawing.")}</p>
        <details class="xp-second"><summary>${tr("再看图 726 的黑白线稿","Compare the line drawing in Fig. 726")}</summary>
          <img src="assets/Gray726.png" width="700" height="405" alt="Gray’s Anatomy, Fig. 726" loading="lazy">
          <p>${tr("这张图沿用了相同的配色吗？请 AI 逐图抄录标签，保留各自的图号，避免混用两幅图的描述。","Do the colours still apply? Ask for separate transcriptions with plate numbers so the descriptions stay distinct.")}</p>
          <a href="https://commons.wikimedia.org/wiki/File:Gray726.png" target="_blank" rel="noopener">Gray’s Anatomy · Fig. 726 ↗</a>
        </details>
      </details>
    </figcaption>
  </figure>`;
}
function entryCheck(){
  const label=t("开始项目前，先核对三件事","Three checks before your project");
  const checks=[
    ["你要 Agent 核对一行表格。先开放什么？~What should an agent read to check one row?",["整个项目目录~Entire project","必要的模拟表，只读~Required mock table, read-only"],1,"先界定材料和权限。用完一份表就能回答的问题，无需读取其他文件。~Limit access to the material needed for the question."],
    ["Agent 说“核对通过”，你还缺什么？~An agent says verified. What else is needed?",["输入行、计算式和实际输出~Inputs, calculation and output","更完整的总结~A longer summary"],0,"让别人能够从同一行数据复算。遇到缺列，要求它停下来报告。~Make the check reproducible. Stop on missing columns."],
    ["原文没写样本量，怎样追问？~A source omits the sample size. What next?",["按经验估一个数~Estimate a likely value","标为未知，列出要查的表~Mark unknown and name the table to check"],1,"指明缺口和下一步查证位置。保留未知值比填一个合理数字更方便复核。~Name the gap and where to verify it. Keep the value unknown."]
  ];
  return `<section class="xp-entry"><h2>${label}</h2><p>${t("试答三题。遇到拿不准的地方，回看对应的入门步骤。","Try three questions. Revisit the corresponding step if needed.")}</p>
    <div>${checks.map(([question,answers,key,reason],i)=>`<fieldset data-entry="${key}">
      <legend><i>0${i+1}</i>${sceneText(question)}</legend>
      ${answers.map((v,j)=>`<button type="button" data-choice="${j}" aria-pressed="false">${sceneText(v)}</button>`).join("")}
      <p role="status"></p><span hidden>${sceneText(reason)}</span>
    </fieldset>`).join("")}</div>
    <div class="xp-ready" role="status" hidden>${t("三项都核对过了。下面选一个项目，先准备第一步需要的材料。","All three checked. Choose a project below and gather the first input.")}</div>
  </section>`;
}
function bindEntryCheck(){
  const root=document.querySelector(".xp-entry");
  if(!root)return;
  const boxes=root.querySelectorAll("fieldset"),picksTotal=boxes.length;
  boxes.forEach(box=>{
    const picks=box.querySelectorAll("button");
    picks.forEach(btn=>btn.onclick=()=>{
      const pass=btn.dataset.choice===box.dataset.entry;
      picks.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
      box.dataset.ok=String(pass);
      box.querySelector("p").textContent=(pass?t("正确。","Correct. "):t("再想一想。","Try again. "))+box.querySelector("span[hidden]").textContent;
      root.querySelector(".xp-ready").hidden=root.querySelectorAll('[data-ok="true"]').length!==picksTotal;
    });
  });
}
