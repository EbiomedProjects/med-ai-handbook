// Each link opens the provider. No text, credentials or files are sent by this site.
const DESK_TOOLS = {
  chat:["ChatGPT","https://chatgpt.com/","https://help.openai.com/en/articles/8437071-data-analysis-with-chatgpt"],
  file:["ChatGPT","https://chatgpt.com/","https://help.openai.com/en/articles/8555545"],
  project:["ChatGPT Projects","https://chatgpt.com/","https://help.openai.com/en/articles/10169521-projects-in-chatgpt"],
  web:["ChatGPT Search","https://chatgpt.com/","https://help.openai.com/en/articles/9237897-chatgpt-search"],
  pub:["PubMed","https://pubmed.ncbi.nlm.nih.gov/","https://pubmed.ncbi.nlm.nih.gov/help/"],
  note:["Google · NotebookLM / Gemini Notebook","https://notebooklm.google.com/","https://support.google.com/gemininotebook/answer/16179559?hl=en"],
  cdc:["CDC · NHANES",PROJECT_CDC+"DEMO_J.htm",PROJECT_CDC+"BMX_J.htm"],
  r:["RStudio Desktop","https://posit.co/download/rstudio-desktop/","https://docs.posit.co/ide/user/ide/guide/code/execution.html"]
};
const DESK_IMAGES={
  project:"https://images.ctfassets.net/j22is2dtoxu1/lbas_img_o4yfprShPOxQ5OASkgtw-DsVMiQVR4K6Md3ya-AkLqI/6b12333ebd7d00da31486ca227f66c8f/lbas_img_o4yfprShPOxQ5OASkgtw-DsVMiQVR4K6Md3ya-AkLqI.png?fm=webp&q=80&w=384",
  file:"https://images.ctfassets.net/j22is2dtoxu1/lbas_img_NpgVRc9D22ix1s7NyAHOoe27HU066XZ1bgR9StdsGYQ/d796c72ecfca354e2dae9163e59ce65a/lbas_img_NpgVRc9D22ix1s7NyAHOoe27HU066XZ1bgR9StdsGYQ.png?fm=webp&q=80&w=1344",
  web:"https://images.ctfassets.net/j22is2dtoxu1/lbas_img_Bb9tW_J1S1GzBuMydWjrZpfs7h4vX9lOZbxl9lbMuAQ/46427c9656dbbc325c5618dabf24df9d/lbas_img_Bb9tW_J1S1GzBuMydWjrZpfs7h4vX9lOZbxl9lbMuAQ.png?fm=webp&q=80&w=1344",
  sources:"https://images.ctfassets.net/j22is2dtoxu1/lbas_img_dQgVXIxpT9R9LX-owPtzDWC2p_c550Dx2kfErfFa0a8/3cbee40fc53c62ac36379ec2c958a09a/lbas_img_dQgVXIxpT9R9LX-owPtzDWC2p_c550Dx2kfErfFa0a8.png?fm=webp&q=80&w=1344",
  r:"https://docs.posit.co/ide/user/ide/guide/code/images/re-run-source.png",
  panes:"https://docs.posit.co/ide/user/ide/guide/ui/images/rstudio-panes-labeled.png"
};
function deskLink(url,label){
  return `<a href="${escAttr(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
}
function deskStep(c,i) {
  const [tool,action,keep,out,custom]=OPERATIONS[c.id][i];
  return {tool,action:sceneText(action),keep:sceneText(keep),out,prompt:custom?sceneText(custom):c.steps[i][2]};
}
function deskLaunch(c){
  const lead={
    review:t("从 PubMed 导出题录，在笔记中核对两篇研究，再写有出处的比较段。","Export PubMed citations, check two studies against source notes and draft a comparison."),
    proposal:t("把研究想法写成可讨论的一页方案，并找出虚构数据里的计分错误。","Draft a one-page protocol and find a scoring error in fictional rows."),
    talk:t("从论文的四行分数出发，复算、画图，再排练一场五分钟汇报。","Recalculate four fractions, check your chart and rehearse a five-minute talk."),
    nhanes:t("用 R 跑本地脚本，再请 AI 复核两张汇总表。不要上传 XPT。","Run R locally. Ask AI to review only two aggregate tables. Never upload XPT files.")
  };
  return `<div class="desk-launch"><p>${lead[c.id]}</p>
    <a class="desk-kit" download href="toolkit/${c.id}-kit.zip">${t("下载起步资料包","Download starter files")}　.zip ↓</a>
    <span>${t("先解压，再从 START.txt 开始","Extract first and open START.txt")}</span></div>`;
}
function deskStart(c){
  const isR=c.id==="nhanes";
  return `<section class="pr-start desk-start" id="pr-start" tabindex="-1">
    <h2>${t("第一次使用这些工具","Set up your first session")}</h2>
    <ol><li>${t("电脑上把教程放在左边，右边打开","Keep this guide beside ")}${deskLink(DESK_TOOLS.chat[1],"ChatGPT")}${t("。按页面提示登录自己的获准账号，点“新聊天 / New chat”。本站没有接入你的账号或模型。",". Sign in with an approved account if prompted. Start a new chat. This site has no account connection.")}</li>
    <li>${t("点下面的“复制提问”，在消息框粘贴，核对内容后按发送箭头。等回复结束，先和原件比对，再把采纳的部分写入资料包里的文件。","Copy a prompt below, paste it in the composer, review and send. Check the reply against the source before transferring accepted text to your files.")}</li>
    <li>${t("在 ai-log.csv 记录日期、界面显示的工具或模型、采用和舍弃的内容。仅使用本课公开笔记、虚构案例或汇总值，不提交病历、同学信息、未公开稿件或密钥。","Log the date, displayed tool or model, accepted edits and rejected claims in ai-log.csv. Use public notes, fictional examples or aggregates only. Never submit private records, unpublished manuscripts or keys.")}</li></ol>
    <div class="desk-shots">${deskLink(DESK_IMAGES.file,t("查看 ChatGPT 上传界面原图","ChatGPT upload screenshot"))}　${deskLink(isR?DESK_IMAGES.panes:DESK_IMAGES.sources,isR?t("RStudio 窗格原图","RStudio panes"):t("引用菜单原图","Sources menu"))}</div>
    <details class="desk-map"><summary>${t("找不到按钮？对照官方界面和替代操作","Find controls and alternatives")}</summary>
      <p>${t("下列链接在新标签页打开厂商发布的原图。菜单因账号、语言和版本而异。","Links open official screenshots in new tabs. Controls vary by account, language and version.")}</p>
      <div class="desk-gallery">${[["file","加号与上传文件","Attach files"],["project","侧栏新建项目","Create a project"],["web","开启网页搜索","Web search"],["sources","展开引用来源","View sources"],...(isR?[["panes","RStudio 窗格","RStudio panes"],["r","运行整份脚本","Run the whole script"]]:[])].map(([k,z,e])=>deskLink(DESK_IMAGES[k],t(z,e))).join("")}</div>
      <p>${t("无法上传就用记事本打开课堂文本或 CSV，把表头和必要行粘贴到输入框。仅做文字任务时，也可在学校允许使用的 ","For text or CSV, paste the header and required lines if uploads are unavailable. For text tasks you can also use an approved ")}${deskLink("https://chat.deepseek.com/","DeepSeek")}${t(" 新对话中分段粘贴。搜索、图片识别和代码执行不能假定可用，分别改用 PubMed、人工对图和本地 R。"," chat. If search, vision or code execution is unavailable, use PubMed, manual comparison and local R.")}</p>
      <p>${t("笔记工具未开放时，把 A、B 分开贴到新聊天，要求按编号引用，再逐条回原文核对。所有外部操作由你在对应网站完成。","If notebooks are unavailable, paste the labelled notes separately in a new chat and verify citations against the original papers. All external actions remain with you.")}</p>
    </details>
    <details><summary>${t("原始资料与课前准备","Original sources and preparation")}</summary>
      ${researchFigure(c.id)}
      <div class="pr-links">${c.links.map(([label,url])=>deskLink(url,label)).join("")}</div>
      <small>${isR?t("htm 是字典，XPT 是公开文件。","htm is the codebook, XPT the public file."):t("A 用更正后的论文，B 仅核到摘要，C 是 A 的更正通知。","A is the corrected paper, B is abstract only. C corrects A.")}</small>
      <a class="case-sim" href="${studioHref(isR?"sample":"papers")}">${t("选做 · 先在模拟室熟悉核对方法","Optional simulator practice")} →</a>
    </details>
  </section>`;
}
function deskTools(c,i,step){
  const {tool,action,out,keep}=step;
  const [name,url,guide]=DESK_TOOLS[tool];
  const first=OPERATIONS[c.id].findIndex(s=>s[0]===tool)===i;
  const actions=[deskLink(url,tool==="r"?t("安装 RStudio","Install RStudio"):name)];
  if(!["chat","web","file","project"].includes(tool))actions.push(deskLink(DESK_TOOLS.chat[1],"ChatGPT"));
  if(tool==="pub") actions.push(deskLink(url+"?term="+encodeURIComponent(PROJECT_QUERY),t("试跑课程检索式","Run lesson query")));
  if(tool==="web"||tool==="note") {
    actions.push(deskLink(PROJECT_PAPERS[0][1],"A · JMIR"));
    if(c.id!=="talk")actions.push(deskLink(PROJECT_PAPERS[1][1],"B · PubMed"));
    actions.push(deskLink(PROJECT_PAPERS[2][1],t("更正 C","Correction C")));
  }
  if(tool==="note")actions.push(deskLink("https://support.google.com/gemininotebook/answer/16215270?hl=en",t("添加来源","Add sources")));
  if(tool==="cdc") actions.push(...PROJECT_DATA_LINKS.slice(2,6).map(([label,path])=>deskLink(path,label)));
  if(tool==="r"&&i===0)actions.unshift(deskLink(PROJECT_DATA_LINKS[0][1],t("安装 R","Install R")));
  if(tool!=="cdc")actions.push(deskLink(guide,t("官方说明","Official guide")));
  if(DESK_IMAGES[tool])actions.push(deskLink(DESK_IMAGES[tool],t("查看官方界面图","Official screenshot")));
  const route={
    chat:["New chat",t("消息框","Composer"),t("发送 ↑","Send ↑")],
    project:["Projects ＋","New project","Create project"],
    file:["＋","Add photos & files",t("核对文件名","Check filenames")],
    web:["＋","Web search","⋯  View sources"],
    note:["Sources","Add sources","Copied text","Chat"],
    pub:["Search","Save","CSV","Create file"],
    r:["File","Open File","Source","Console"],
    cdc:["DEMO_J / BMX_J",t("核对字段","Fields"),"XPT"]
  }[tool];
  return `<div class="desk-op"><div class="desk-links">${actions.join("")}</div>
    ${first?`<div class="desk-route">${route.map(x=>`<span>${esc(x)}</span>`).join("<i>→</i>")}</div>`:""}
    <p>${esc(action)}</p></div>`;
}
const DESK_CHECK={review:[4,"evidence.csv"],proposal:[4,"demo-fixed.csv"],talk:[1,"scores.csv"],nhanes:[5,"bmi.csv"]};
function deskCheck(c,i){
  const [at,file]=DESK_CHECK[c.id];
  if(at!==i)return "";
  return `<div class="desk-check"><label><b>${t("核对我的文件","Check my file")} · ${file}</b>
    <small>${t("只粘贴本课指定表格的表头和数据，支持逗号或制表符分隔。检查在浏览器内运行，不保存输入。","Paste the lesson header and rows only, separated by tabs or commas. Checked locally without saving.")}</small>
    <textarea rows="4" spellcheck="false" autocomplete="off" maxlength="4000" data-desk-text></textarea></label>
    <button type="button" data-desk-run>${t("逐行检查","Check rows")}</button>
    <button type="button" data-desk-clear>${t("清空","Clear")}</button>
    <p role="status"></p><div class="desk-ready" hidden>
      <b>${t("下一轮提问 · 已带入核对过的表格","Follow-up with your checked rows")}</b>
      <pre></pre><button type="button" data-copy-checked>${t("复制提问和表格","Copy prompt and table")}</button>
      ${deskLink(DESK_TOOLS.chat[1],"ChatGPT")} <span role="status"></span></div></div>`;
}
function deskValidate(id,raw,success){
  const header={review:"id,bank,step,correct,included",talk:"set,correct,included",proposal:"sid,arm,baseline,attend7,score7,deviation",nhanes:"age_group,total,observed,missing,mean_bmi,median_bmi"}[id];
  const [head,...rows]=raw.trim().split(/\r?\n/).map(line=>line.split(/[,\t]/).map(v=>v.trim().replace(/^"|"$/g,"")));
  if(head.join(",")!==header)return t("检查表头，按起步文件的列顺序粘贴。应为 ","Use the starter header and column order. Expected ")+header;
  const expected={review:7,talk:4,proposal:2,nhanes:3}[id];
  if(rows.length!==expected)return t("数据行数应为 ","Expected rows: ")+expected+t("，实际为 ",", received ")+rows.length;
  const errors=[];
  rows.forEach((row,i)=>{
    const err=message=>errors.push(t("第 ","Line ")+(i+2)+t(" 行 · "," · ")+message);
    if(row.length!==head.length)return err(t("列数不对，请勿包含额外列或单元格内的逗号。","Check columns and remove commas inside cells."));
    if(id==="proposal"){
      const [sid,arm,baseline,attend,score,reason]=row;
      if(!/^DEMO0[12]$/.test(sid)||rows.some((r,j)=>i!==j&&r[0]===sid))err(t("只核对两个不同的 DEMO 编号。","Use the two distinct DEMO IDs."));
      if(!/^[AB]$/.test(arm)||!/^(10|[0-9])$/.test(baseline)||!/^[01]$/.test(attend))err(t("检查组别、基线得分和出勤编码。","Check arm, baseline and attendance."));
      if(attend==="0"&&score!=="NA")err(t("缺席行的 score7 应为 NA，不能记零分。","Absent rows require NA for score7, not zero."));
      if(attend==="1"&&!/^(10|[0-9])$/.test(score))err(t("到场者得分应为 0 至 10 的整数。","Attendees need an integer 0–10."));
      const info=sid==="DEMO01"?["A","6","1","8","none"]:["B","7","0","NA","absent"];
      if([arm,baseline,attend,score,reason].some((x,j)=>x!==info[j]&&j!==3))err(t("回看原文件，不要修改分组或出勤来消除错误。","Recheck the starter file. Do not change attendance or arm to silence errors."));
      if(attend==="1"&&score!==info[3])err(t("复核原始得分。","Verify original score."));
    }else{
      const [s,bank,stage,x,n]=PROJECT_SCORES[i];
      const values=id==="review"?[s,bank,stage,x,n]:id==="talk"?[bank+" "+stage,x,n]:
        [["20-39",1687,1574,113,29.38,28],["40-59",1732,1638,94,30.63,29.1],["60+",2150,1963,187,29.58,28.5]][i];
      values.forEach((v,j)=>{
        if(typeof v==="number"?(!/^\d+(\.\d+)?$/.test(row[j])||Number(row[j])!==v):row[j]!==v)err(head[j]+t(" 与本课原始顺序或参考数值不符。"," differs from the expected order or reference value."));
      });
    }
  });
  if(!errors.length&&success)success();
  return errors.length?errors.join("\n"):t("逐行核对通过。仅检查本课指定字段和数值，请另外核对来源和结论。","Rows match this lesson. Check sources and interpretations separately.");
}
function initDesk(root,c){
  const text=root.querySelector("[data-desk-text]"),box=text.closest(".desk-check");
  const status=box.querySelector("[role=status]");
  const ready=box.querySelector(".desk-ready"),out=ready.querySelector("pre"),copied=ready.querySelector("[role=status]");
  const reset=()=>{status.textContent="";out.textContent="";copied.textContent="";ready.hidden=true};
  box.querySelector("[data-desk-run]").onclick=()=>{
    reset();
    status.textContent=deskValidate(c.id,text.value,()=>{out.textContent=checkedPrompt(c.id,text.value);ready.hidden=false});
  };
  ready.querySelector("button").onclick=async()=>{
    if(!ready.hidden)copied.textContent=await copyText(out.textContent)?t("已复制","Copied"):t("请手动复制","Copy manually");
  };
  text.oninput=reset;
  box.querySelector("[data-desk-clear]").onclick=()=>{text.value="";reset();text.focus()};
}
function useRealChat(){
  return `<div class="desk-real">${t("用自己的账号练习","Try in your own account")}　${deskLink(DESK_TOOLS.chat[1],"ChatGPT")}　${deskLink("https://chat.deepseek.com/","DeepSeek")}
  <details><summary>${t("第一次发送提问","Send your first prompt")}</summary>
    <ol><li>${t("只复制本课可公开的示例。打开学校允许的工具，登录后点“新聊天”或“开启新对话”。","Copy only this public exercise. Open an approved tool and start a new conversation.")}</li>
    <li>${t("点页面底部的消息框，粘贴整段，核对材料和任务都在，再按发送箭头。不要添加病历、稿件或密钥。","Paste into the message box. Confirm the source and task are present before sending. Keep records, manuscripts and keys private.")}</li>
    <li>${t("逐句与原文对照。把实际答错的句子粘到同一对话，要求标明出处、保留未知项，再核对。","Compare with the source. In the same chat quote the incorrect sentence, request evidence and preserve unknowns.")}</li></ol>
    ${deskLink(DESK_IMAGES.file,t("看 ChatGPT 附件菜单原图","See the ChatGPT attachment menu"))}
  </details></div>`;
}
function checkedPrompt(id,text) {
  const ask={
    review:t("按 PMID 36753318（A）和 37839017（B）分开，逐行复算正确率，保留一位小数。比较 A 的两个 Step 1 题集，不把 B 与 A 直接排名。","Recalculate accuracy per row to one decimal for PMID 36753318 (A) and 37839017 (B). Compare the two Step 1 sets in A without ranking A against B."),
    talk:t("按照表中顺序复算四个百分比，用一句便于口头讲解的话比较两组 Step 1。列出横向条形图要标的分子分母。","Recompute four percentages in order. Compare the Step 1 sets in one spoken sentence and give raw fractions for the chart."),
    proposal:t("仅用下面的两行虚构资料展示缺席与零分的区别，写出三条数据检查规则。禁止推算组别差异。","Use these two fictional rows to explain absence versus zero and propose three validation rules. Do not infer group differences."),
    nhanes:t("这是 NHANES 2017–2018 未加权汇总。检查分组总人数等于有效加缺失，逐组写出均值与有效人数，标注 BMI 单位 kg/m²。不从汇总表猜测具体缺失原因。","Check total = observed + missing. Report mean BMI in kg/m² and observed counts for this unweighted NHANES 2017–2018 sample. Do not speculate about missingness.")
  };
  return ask[id]+"\n\n"+text.trim();
}
