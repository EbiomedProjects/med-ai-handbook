function taskShelf(path, tr, compact=false) {
  return `<section class="field-shelf">
    <div class="field-heading"><h2>${tr("今天要完成什么？","What do you need to finish?")}</h2>
    ${compact?"":`<a href="${path}#/roadmap?tab=tasks">${tr("任务课目录","Task guide")} →</a>`}</div>
    <div class="field-list">${FIELD_TASKS.map((item,i)=>`<a href="${path}#/field/${item.id}">
      <small>0${i+1}</small><div><strong>${tr(...item.title.split("~"))}</strong>
      <span>${tr(...item.product.split("~"))}</span>${compact?`<p>${sceneText(item.lead)}</p>`:""}</div><b aria-hidden="true">↗</b></a>`).join("")}</div>
  </section>`;
}
function fieldPrompt(text){
  return `<div class="field-prompt"><p>${esc(text)}</p><button type="button" data-field-copy>${t("复制到剪贴板","Copy prompt")}</button><span role="status"></span></div>`;
}
function fieldStarter(item) {
  const source=[item.head,...item.rows,item.note].map(sceneText).join("\n");
  return [t("以下是课堂模拟材料。只根据所给内容回答，找不到依据请标明未知。","These are fictional materials. Use only this source and flag unknowns."),source,sceneText(item.ask)].join("\n\n");
}
function fieldExport(item) {
  return [sceneText(item.product),t("教学示例 · 虚构材料","Fictional classroom example"),fieldStarter(item),t("复核思路","How to check"),sceneText(item.why),sceneText(item.retry),t("参考成品","Worked example"),sceneText(item.result)].join("\n\n");
}
function taskOverview() {
  return `<div class="field-overview">
    <p>${t("手头没有文件也能开始。每课给出一份模拟材料和一份有错的初稿。你可以在站内核对，也可以把示例复制到学校允许使用的 AI 助手，比较它的回答。","No files required. Check a flawed draft here or try the example in an approved assistant and compare its output.")}</p>
    ${taskShelf("",t,true)}
    <h2>${t("做完一页，再做完整项目","From one page to a full project")}</h2>
    <p>${t("写综述先试筛文献，开题先定义变量，做分析先清点记录，做组会先讲清一个结果。完整项目会带你逐步整理文档、表格与讲稿。","Start with screening, variable definitions, data checks or a single slide. Then build the full document, dataset or talk.")}</p>
    <nav class="field-links">${["review","proposal","nhanes","talk"].map(id=>`<a href="#/ai/${id}">${projectContent(id).title} →</a>`).join("")}</nav>
  </div>`;
}
function renderField(item) {
  const tx=sceneText, cells=(s,tag)=>tx(s).split("|").map(c=>`<${tag}${tag==="th"?' scope="col"':""}>${esc(c)}</${tag}>`).join("");
  return `<article class="field-work" data-task="${item.id}">
    ${learnCrumb(t("任务课","Task guide"),"#/roadmap?tab=tasks")}
    <h1>${tx(item.title)}</h1><p class="field-lead">${tx(item.lead)}</p>
    <div class="field-paper">
      <aside class="field-record">
        <table><caption>${t("课堂模拟材料","Fictional source")}</caption>
        <thead><tr>${cells(item.head,"th")}</tr></thead>
        <tbody>${item.rows.map(s=>`<tr>${cells(s,"td")}</tr>`).join("")}</tbody></table>
        <p>${tx(item.note)}</p>
        <small>${t("本次交付","Output")}　${tx(item.product)}</small>
      </aside>
      <div class="field-steps">
        <section><h2><i>01</i>${t("新建对话，发送材料","Start a chat")}</h2>
        <p>${t("在学校允许的助手中新建对话，把下面整段粘到输入框，检查表头和每一行再发送。只练习本站模拟材料。没有账号也可以直接读下一步的预写示例。","Paste this block into a new chat in an approved assistant. Verify each row before sending. Use only fictional material. Without an account, use the prepared draft below.")}</p>
        ${fieldPrompt(fieldStarter(item))}${useRealChat()}</section>
        <section><h2><i>02</i>${t("回到原表查错","Check against the source")}</h2>
        <blockquote><small>${t("待纠正的示例草稿","Flawed sample draft")}</small>${tx(item.draft)}</blockquote>
        ${explorePanel(item)}
        ${item.checks.map(([q,opts],k)=>`<fieldset data-check="${k}"><legend>${tx(q)}</legend>
          ${opts.map((opt,j)=>`<button type="button" aria-pressed="false" data-pick="${j}">${tx(opt)}</button>`).join("")}
          <p role="status"></p></fieldset>`).join("")}
        <details><summary>${t("展开查错思路","How to spot the error")}</summary><p>${tx(item.why)}</p></details>
        </section>
        <section><h2><i>03</i>${t("在同一对话里追问","Follow up in the same chat")}</h2>
        <p>${t("对比你收到的回复。如果也出现了类似问题，发送这句追问。若回答已经正确，用它检查有没有漏掉限制条件。","Compare your reply. Send this follow-up for a similar error, or use it to check for omitted limits.")}</p>
        ${fieldPrompt(tx(item.retry))}</section>
        <section><h2><i>04</i>${t("对照成品，保存笔记","Compare and save")}</h2>
        <p class="field-result">${tx(item.result)}</p>
        <button type="button" data-field-save>${t("下载本课笔记","Download notes")} ↓</button><span role="status"></span>
        </section>
        <nav class="field-links">${item.next.map(([href,label])=>`<a href="#/${href}">${tx(label)} →</a>`).join("")}</nav>
      </div>
    </div></article>`;
}
function initFields(){
  bindWorksheet();
  document.querySelectorAll("[data-field-copy]").forEach(btn=>btn.onclick=async()=>{
    const ok=await copyText(btn.previousElementSibling.textContent);
    btn.nextElementSibling.textContent=ok?t("已复制","Copied"):t("请选中文字复制","Select the text to copy");
  });
  const page=document.querySelector(".field-work");
  if(!page)return;
  const item=FIELD_TASKS.find(x=>x.id===page.dataset.task);
  initExploration(page,item);
  page.querySelectorAll("[data-check]").forEach(box=>{
    const [,options,key,reason]=item.checks[+box.dataset.check];
    const buttons=box.querySelectorAll("[data-pick]");
    buttons.forEach(btn=>btn.onclick=()=>{
      buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
      const ok=+btn.dataset.pick===key;
      box.dataset.correct=String(ok);
      box.querySelector("[role=status]").textContent=(ok?t("正确。","Correct. ")+sceneText(options[key])+" · ":t("再对照原表。","Check the source again. "))+sceneText(reason);
    });
  });
  const save=page.querySelector("[data-field-save]");
  save.onclick=()=>{
    const status=save.nextElementSibling;
    downloadLabFile("med-ai-"+item.id+".txt",fieldExport(item),status,"text/plain;charset=utf-8");
    status.textContent=status.textContent.includes("med-ai-")?t("已生成示例笔记","Notes generated"):t("请选中正文复制","Select the text to copy");
  };
}
function returnToCase(a){
  const [name,source,ask,result]=FIELD_NOTES[a.slug].map(sceneText);
  const prompt=[t("仅依据以下教学材料回答，缺少证据的地方留空。","Use only this teaching material. Leave unsupported fields blank."),source,ask].join("\n\n");
  return `<section id="sec-output" class="blk field-return" data-slug="${a.slug}">
    <h2><i>↳</i>${name}</h2>
    <p>${t("把下面这段发到新对话里，避免混入前面短练习的条件。先独立写一版，再和参考稿逐项比较。","Use a fresh chat to avoid mixing in the earlier exercise. Draft your answer before comparing.")}</p>
    ${fieldPrompt(prompt)}
    ${caseWorksheet(a)}
    <details><summary>${t("看参考稿和核对方法","Compare with a worked answer")}</summary><p>${esc(result)}</p></details>
  </section>`;
}
