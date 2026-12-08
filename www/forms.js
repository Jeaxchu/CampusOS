'use strict';
/* ===== CampusOS sheets, forms and actions ===== */
function openSheet(html,wide){const w=$('#sheetWrap'),s=$('#sheet');s.className=wide?'wide':'';s.innerHTML=html;w.hidden=false;document.body.style.overflow='hidden';setTimeout(()=>{const f=s.querySelector('[autofocus]')||s.querySelector('input:not([type=hidden]):not([type=checkbox]),textarea,select');if(f&&window.innerWidth>700)f.focus()},60)}
function closeSheet(){$('#sheetWrap').hidden=true;$('#sheet').innerHTML='';document.body.style.overflow=''}
function sheetH(t,sub){return `<div class="sh-h"><div><h2>${esc(t)}</h2>${sub?`<p class="small muted">${sub}</p>`:''}</div><button type="button" class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div>`}
function toast(msg,kind,action,ms){const t=document.createElement('div');t.className='toast '+(kind||'');t.innerHTML=`<span>${esc(msg)}</span>`;if(action){const b=document.createElement('button');b.textContent=action[0];b.onclick=()=>{action[1]();t.remove()};t.appendChild(b)}$('#toasts').appendChild(t);setTimeout(()=>t.remove(),ms||4200);return t}
function confirmSheet(title,text,label,fn,danger){openSheet(sheetH(title)+`<p class="muted">${esc(text)}</p><div class="sh-f"><button class="btn" data-act="closeSheet">Cancel</button><button class="btn ${danger===false?'pri':'pri'}" id="cfmBtn" style="${danger===false?'':'background:var(--bad);border-color:var(--bad)'}">${esc(label)}</button></div>`);$('#cfmBtn').onclick=async()=>{$('#cfmBtn').disabled=true;await fn();closeSheet()}}
const fld=(l,inner,hint)=>`<label class="f"><span>${l}</span>${inner}${hint?`<small class="muted small" style="display:block;margin-top:4px">${hint}</small>`:''}</label>`;
function subjOpts(sel,none){return (none!==false?`<option value="">${none||'General (no subject)'}</option>`:'')+subjects().map(s=>`<option value="${esc(s.id)}" ${s.id===sel?'selected':''}>${esc(s.name)}</option>`).join('')}
function md(src){
  const lines=esc(src||'').split('\n');let out='',list=null,code=false;
  const inl=s=>s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|\s)_([^_]+)_/g,'$1<i>$2</i>');
  const close=()=>{if(list){out+='</'+list+'>';list=null}};
  lines.forEach(l=>{
    if(/^```/.test(l)){close();out+=code?'</pre>':'<pre>';code=!code;return}
    if(code){out+=l+'\n';return}
    let m;
    if(m=/^(#{1,3})\s+(.*)/.exec(l)){close();const n=m[1].length;out+=`<h${n}>${inl(m[2])}</h${n}>`}
    else if(m=/^\s*[-*]\s+(.*)/.exec(l)){if(list!=='ul'){close();out+='<ul>';list='ul'}out+='<li>'+inl(m[1])+'</li>'}
    else if(m=/^\s*\d+[.)]\s+(.*)/.exec(l)){if(list!=='ol'){close();out+='<ol>';list='ol'}out+='<li>'+inl(m[1])+'</li>'}
    else if(m=/^&gt;\s?(.*)/.exec(l)){close();out+='<blockquote>'+inl(m[1])+'</blockquote>'}
    else if(!l.trim()){close()}
    else{close();out+='<p>'+inl(l)+'</p>'}
  });close();if(code)out+='</pre>';return out;
}

/* ---------- navigation ---------- */
function go(to){if(('#'+to)===location.hash)return;location.hash=to}
function parseRoute(){const h=decodeURIComponent(location.hash.slice(1))||'home';let r=h,a=null;const m=/^(subject|exam)-(.+)$/.exec(h);if(m){r=m[1];a=m[2]}
  if(!VIEWS[r]){r='home'}
  if(r!==S.route||a!==S.arg){if(r==='subject'&&a!==S.arg){S.ui.subjTab='overview';S.ui.folder=null;S.ui.fileQ=''}if(r==='files'&&S.route!=='files'){S.ui.folder=null;S.ui.fileQ=''}S.routeChanged=true}
  if(S.pendingTab&&r==='subject'){S.ui.subjTab=S.pendingTab;S.pendingTab=null}
  S.route=r;S.arg=a}
function openRef(ref){const [t,id]=ref;const x=get(t,id);if(!x)return;
  if(t==='assignments')asgView(x);else if(t==='exams')go('exam-'+id);else if(t==='events')x.kind==='class'?classMenu(x,S.route==='calendar'&&S.ui.calDate||todayS()):eventForm(x);else if(t==='plans')planForm(x);else if(t==='reminders')reminderForm(x);else if(t==='files')fileView(x)}

/* ---------- quick add / more ---------- */
function quickAdd(){
  const o=[['newAsg','tasks','Assignment'],['newExam','exam','Exam'],['addClass','cal','Class'],['newEvent','flag','Event'],['newNote','note','Note'],['uploadAny','upload','Material'],['newPlan','timer','Study session'],['newReminder','bell','Reminder'],['newSubject','book','Subject'],['newMark','chart','Mark']];
  openSheet(sheetH('Quick add')+`<div class="g3">${o.map(([a,i,l])=>`<button class="stat" style="border:0;cursor:pointer;text-align:left;display:flex;flex-direction:column;gap:8px;min-height:84px" data-act="${a}">${ic(i,'l')}<b>${l}</b></button>`).join('')}</div>`);
}
function moreNav(){openSheet(sheetH('More')+`<div class="list">${NAV.filter(n=>!['home','assignments','subjects','schedule'].includes(n[0])).map(([r,l,i])=>`<a class="nav-a" href="#${r}" data-act="closeSheet">${ic(i)}<span>${l}</span></a>`).join('')}<button class="nav-a" style="border:0;background:none;text-align:left;cursor:pointer" data-act="search">${ic('search')}<span>Search</span></button></div>`)}

/* ---------- assignments ---------- */
function attList(ids){return ids.map(id=>{const f=get('files',id);return f?`<span class="chip" data-act="openFile" data-id="${esc(f.id)}">${ic('file','s')}${esc(f.name)}<button type="button" class="icon-btn" style="width:26px;height:26px" data-act="rmAtt" data-id="${esc(f.id)}" aria-label="Remove attachment">${ic('x','s')}</button></span>`:''}).join('')||'<span class="small muted">No attachments yet</span>'}
const EXTRA=[[2880,'2 days'],[360,'6 hours'],[180,'3 hours'],[30,'30 min'],[15,'15 min']];
function asgForm(a,preset){
  const n=!a;a=a||Object.assign({id:nid(),priority:'Medium',status:'Not Started',progress:0,attachments:[]},preset||{});
  if(n&&!a.due){const d=addDays(new Date(),7);a.due=ymd(d)+'T23:59'}
  const custom=(a.remind&&a.remind.custom)||[],mk=all('marks').find(m=>m.assignmentId===a.id)||{};
  const sf=all('files').filter(f=>f.subjectId&&f.subjectId===a.subjectId&&!(a.attachments||[]).includes(f.id));
  openSheet(sheetH(n?'New assignment':'Edit assignment')+`<form data-form="asg"><input type="hidden" name="id" value="${esc(a.id)}"><input type="hidden" name="isNew" value="${n?1:''}"><input type="hidden" name="att" id="attV" value="${esc(JSON.stringify(a.attachments||[]))}">
  ${fld('Title','<input type="text" name="title" required autofocus value="'+esc(a.title||'')+'" placeholder="e.g. Lab report 3">')}
  <div class="g2">${fld('Subject',`<select name="subjectId" id="asgSubj">${subjOpts(a.subjectId)}</select>`)}${fld('Deadline',`<input type="datetime-local" name="due" value="${esc(a.due||'')}" required>`)}</div>
  <div class="g2">${fld('Priority',`<select name="priority">${PRIOS.map(p=>`<option ${a.priority===p?'selected':''}>${p}</option>`).join('')}</select>`)}${fld('Status',`<select name="status">${STATUSES.map(([s])=>`<option ${a.status===s?'selected':''}>${s}</option>`).join('')}</select>`)}</div>
  ${fld('Progress <b id="progV">'+(+a.progress||0)+'%</b>',`<input type="range" name="progress" min="0" max="100" step="5" value="${+a.progress||0}" style="width:100%" data-live="progV">`)}
  ${fld('Description',`<textarea name="description" placeholder="What is required, word count, format…">${esc(a.description||'')}</textarea>`)}
  ${fld('Personal notes',`<textarea name="notes" style="min-height:80px" placeholder="Ideas, sources, questions for the lecturer">${esc(a.notes||'')}</textarea>`)}
  <div class="f"><span style="display:block;font-size:13.5px;font-weight:650;color:var(--ink2);margin-bottom:6px">Attachments and reference materials</span><div class="chips" id="attList">${attList(a.attachments||[])}</div>
   <div class="row" style="margin-top:10px">${S.assetsOk?`<label class="btn sm">${ic('upload','s')} Upload file<input type="file" multiple hidden data-upload data-aid="${esc(a.id)}" accept="${ACCEPT}"></label>`:''}
   ${sf.length?`<select data-act-change="pickAtt" style="width:auto;min-height:36px"><option value="">Attach a subject material…</option>${sf.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select>`:''}</div></div>
  <div class="f"><span style="display:block;font-size:13.5px;font-weight:650;color:var(--ink2);margin-bottom:6px">Reminders</span>
   <p class="small muted" style="margin-bottom:8px">Automatic: ${OFFS.filter(o=>notifPrefs()[o[0]]).map(o=>o[2].replace(' before','')).join(', ')||'none'} before (change in Settings). Add extra ones:</p>
   <div class="chips">${EXTRA.map(([m,l])=>`<label class="chip"><input type="checkbox" name="x${m}" ${custom.includes(m)?'checked':''}> ${l}</label>`).join('')}</div>
   <div class="row" style="margin-top:10px"><span class="small">Custom:</span><input type="number" name="cn" min="1" style="width:90px;min-height:40px" value="${(()=>{const c=custom.find(m=>!EXTRA.some(e=>e[0]===m));return c?(c%1440===0?c/1440:c%60===0?c/60:c):''})()}"><select name="cu" style="width:auto;min-height:40px">${(()=>{const c=custom.find(m=>!EXTRA.some(e=>e[0]===m));const u=c?(c%1440===0?'1440':c%60===0?'60':'1'):'60';return [['1','minutes'],['60','hours'],['1440','days']].map(([v,l])=>`<option value="${v}" ${u===v?'selected':''}>${l}</option>`).join('')})()}</select><span class="small">before</span></div>
   <label class="row small" style="margin-top:10px"><input type="checkbox" name="off" ${a.remind&&a.remind.off?'checked':''}> Turn off automatic reminders for this assignment</label></div>
  <details ${mk.id?'open':''}><summary style="cursor:pointer;font-weight:650;margin-bottom:10px">Mark (optional)</summary><div class="g3">${fld('Score',`<input type="number" step="any" name="mScore" value="${esc(mk.score==null?'':mk.score)}">`)}${fld('Out of',`<input type="number" step="any" name="mOut" value="${esc(mk.outOf||'')}" placeholder="100">`)}${fld('Weight %',`<input type="number" step="any" name="mW" value="${esc(mk.weight||'')}">`)}</div></details>
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delAsg" data-id="${esc(a.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Add assignment':'Save'}</button></div></form>`);
}
function asgView(a){
  const d=dueOf(a),done=isDone(a),q=reminderQueue().filter(r=>r.key.startsWith('a:'+a.id+':')&&r.at>new Date()),mk=all('marks').find(m=>m.assignmentId===a.id);
  openSheet(`<div class="sh-h"><div class="row" style="gap:8px"><span class="subj-dot" style="background:${sColor(a.subjectId)}"></span><span class="small" style="font-weight:700">${esc(sName(a.subjectId))}</span><span class="tag ${esc(a.priority||'Medium')}">${esc(a.priority||'Medium')}</span></div><div class="row"><button class="icon-btn" data-act="editAsg" data-id="${esc(a.id)}" aria-label="Edit">${ic('edit')}</button><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div></div>
  <h2 style="font-size:24px">${esc(a.title)}</h2>
  <div class="row" style="margin:12px 0 16px">${d&&!done?cdHTML(d):''}<div><b>${d?esc(F.long(d))+', '+esc(F.time(d)):'No deadline'}</b><div class="small muted">${d?esc(remainTxt(d)):''}</div></div></div>
  <div class="f"><span class="small" style="font-weight:650">Status</span><div class="chips" style="margin-top:6px">${STATUSES.map(([s])=>`<button class="chip ${a.status===s?'on':''}" data-act="asgStatus" data-id="${esc(a.id)}" data-v="${s}">${s}</button>`).join('')}</div></div>
  <div class="f" style="margin-top:14px"><div class="row small"><span class="grow" style="font-weight:650">Progress</span><b id="pv2">${+a.progress||0}%</b></div><input type="range" min="0" max="100" step="5" value="${+a.progress||0}" style="width:100%" data-act-change="asgProg" data-id="${esc(a.id)}" data-live="pv2"></div>
  ${a.description?`<h3 style="margin:16px 0 6px">Description</h3><div class="md">${md(a.description)}</div>`:''}
  ${a.notes?`<h3 style="margin:16px 0 6px">My notes</h3><div class="md">${md(a.notes)}</div>`:''}
  ${(a.attachments||[]).length?`<h3 style="margin:16px 0 8px">Attachments</h3><div class="list">${a.attachments.map(id=>get('files',id)).filter(Boolean).map(f=>`<div class="li" data-act="openFile" data-id="${esc(f.id)}"><span class="tag" style="background:${EXTC[f.ext]||'#3b414d'};color:#fff">${esc((f.ext||'').toUpperCase())}</span><div class="main"><div class="t">${esc(f.name)}</div><div class="s">${F.size(f.size)}</div></div></div>`).join('')}</div>`:''}
  ${mk?`<p style="margin-top:14px"><b>Mark:</b> ${esc(mk.score)}/${esc(mk.outOf)}${mk.weight?' · '+esc(mk.weight)+'% of final':''}</p>`:''}
  <h3 style="margin:16px 0 6px">Scheduled reminders</h3>${q.length?`<div class="chips">${q.map(r=>`<span class="tag">${ic('bell','s')} ${esc(F.dt(r.at))}</span>`).join('')}</div>`:'<p class="small muted">None coming up.</p>'}
  <div class="sh-f"><button class="btn ghost danger left" data-act="delAsg" data-id="${esc(a.id)}">${ic('trash','s')} Delete</button><button class="btn" data-act="editAsg" data-id="${esc(a.id)}">${ic('edit','s')} Edit</button><button class="btn pri" data-act="toggleAsg" data-id="${esc(a.id)}" data-close="1">${done?'Mark as not done':ic('check','s')+' Mark completed'}</button></div>`);
}
function syncMark(link,o){ // link: {assignmentId} or {examId}
  const k=Object.keys(link)[0],ex=all('marks').find(m=>m[k]===link[k]);
  if(o.score===''||o.score==null||isNaN(+o.score)){if(ex)del('marks',ex.id);return}
  put('marks',Object.assign({},ex||{},link,{subjectId:o.subjectId||null,semesterId:o.semesterId,title:o.title,category:o.category,score:+o.score,outOf:+o.outOf||100,weight:o.weight===''?'':+o.weight}));
}

/* ---------- subjects ---------- */
function subjectForm(s){
  const n=!s;s=s||{color:COLORS[subjects().length%COLORS.length]};
  openSheet(sheetH(n?'New subject':'Edit subject')+`<form data-form="subject"><input type="hidden" name="id" value="${esc(s.id||'')}">
  ${fld('Subject name','<input type="text" name="name" required autofocus value="'+esc(s.name||'')+'" placeholder="e.g. Fluid Mechanics">')}
  <div class="g2">${fld('Code','<input type="text" name="code" value="'+esc(s.code||'')+'" placeholder="e.g. ME2135">')}${fld('Credits','<input type="number" step="any" min="0" name="credits" value="'+esc(s.credits||'')+'" placeholder="e.g. 4">')}</div>
  <div class="g2">${fld('Lecturer','<input type="text" name="lecturer" value="'+esc(s.lecturer||'')+'">')}${fld('Room or location','<input type="text" name="room" value="'+esc(s.room||'')+'">')}</div>
  <div class="f"><span style="display:block;font-size:13.5px;font-weight:650;color:var(--ink2);margin-bottom:8px">Colour</span><div class="row" style="gap:8px">${COLORS.map(c=>`<label style="cursor:pointer"><input type="radio" name="color" value="${c}" ${s.color===c?'checked':''} style="position:absolute;opacity:0"><span class="acc ${s.color===c?'on':''}" style="background:${c};display:block"></span></label>`).join('')}</div></div>
  ${fld('Final grade (optional)',`<select name="finalGrade"><option value="">Work it out from my marks</option>${scale().map(g=>`<option ${s.finalGrade===g.letter?'selected':''}>${esc(g.letter)}</option>`).join('')}</select>`,'Set this once results are released.')}
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delSubject" data-id="${esc(s.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Create subject':'Save'}</button></div></form>`);
}

/* ---------- notes ---------- */
function noteForm(n,sid){
  const isNew=!n;n=n||{id:nid(),subjectId:sid||S.arg&&S.route==='subject'&&S.arg||'',kind:'note',title:'',body:'',pinned:false};
  const chapters=[...new Set(all('notes').filter(x=>x.subjectId===n.subjectId&&x.chapter).map(x=>x.chapter))];
  openSheet(sheetH(isNew?'New note':'Note',n.updatedAt?'Last edited '+esc(F.dt(new Date(n.updatedAt))):'')+`<form data-form="note"><input type="hidden" name="id" value="${esc(n.id)}">
  ${fld('Title','<input type="text" name="title" required value="'+esc(n.title)+'" placeholder="e.g. Bernoulli equation">')}
  <div class="g3">${fld('Subject',`<select name="subjectId">${subjOpts(n.subjectId,false)}</select>`)}${fld('Type',`<select name="kind">${[['note','Note'],['summary','Revision summary'],['formula','Formulas']].map(([k,l])=>`<option value="${k}" ${n.kind===k?'selected':''}>${l}</option>`).join('')}</select>`)}${fld('Chapter or topic',`<input type="text" name="chapter" list="chapList" value="${esc(n.chapter||'')}" placeholder="e.g. Week 3"><datalist id="chapList">${chapters.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`)}</div>
  <div class="row" style="margin-bottom:6px"><span class="small muted grow">Formatting: # heading, **bold**, - list, \`formula\`, \`\`\` block</span><button type="button" class="btn sm ghost" data-act="notePrev">${ic('eye','s')} Preview</button></div>
  <textarea name="body" id="noteBody" style="min-height:260px;font-family:${n.kind==='formula'?'ui-monospace,Menlo,monospace':'inherit'}" placeholder="Write your notes…">${esc(n.body)}</textarea><div id="notePv" class="md card" hidden style="margin-top:10px"></div>
  <label class="row" style="margin-top:12px"><input type="checkbox" name="pinned" ${n.pinned?'checked':''}> Pin this note</label>
  <div class="sh-f">${isNew?'':`<button type="button" class="btn ghost danger left" data-act="delNote" data-id="${esc(n.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save note</button></div></form>`,true);
}

/* ---------- files ---------- */
function fileView(f){
  if(f.local&&!OURL.has(f.id)){localUrl(f).then(u=>{if(u)fileView(f);else toast('This file is missing from this device.','bad')});return}
  const ext=f.ext||extOf(f.name),u=blobUrl(f),fold=get('folders',f.folderId);
  openSheet(`<div class="sh-h"><div><h2 style="word-break:break-word">${esc(f.name)}</h2><p class="small muted">${esc(sName(f.subjectId))}${fold?' / '+esc(fold.name):''} · ${F.size(f.size)} · uploaded ${esc(F.dt(new Date(f.uploadedAt||f.createdAt)))}</p></div><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div>
  <div class="row" style="margin-bottom:12px"><button class="btn sm pri" data-act="dlFile" data-id="${esc(f.id)}">${ic('download','s')} ${NATIVE?'Open or share':'Download'}</button>${f.local?'':`<a class="btn sm" href="${u}" target="_blank" rel="noopener">${ic('link','s')} Open in new tab</a>`}<button class="btn sm" data-act="renameFile" data-id="${esc(f.id)}">${ic('edit','s')} Rename</button><button class="btn sm" data-act="moveFile" data-id="${esc(f.id)}">${ic('move','s')} Move</button><button class="btn sm danger" data-act="delFile" data-id="${esc(f.id)}">${ic('trash','s')} Delete</button></div>
  <div class="pv" id="pv">${isImg(f)?`<img src="${u}" alt="${esc(f.name)}">`:/^video\//.test(f.mime)?`<video src="${u}" controls style="width:100%"></video>`:ext==='pdf'?'<div class="empty"><div class="skel" style="height:300px"></div><p style="margin-top:10px">Loading preview…</p></div>':/^text\/|json/.test(f.mime||'')?'<pre>Loading…</pre>':`<div class="empty">${ic('file')}<b>No preview for this file type</b>Use ${NATIVE?'Share or save':'Download'} to open it in another app.</div>`}</div>`,true);
  const pv=$('#pv');
  if(ext==='pdf')renderPdf(u,pv);
  else if(/^text\/|json/.test(f.mime||'')){fetch(u).then(r=>r.text()).then(t=>{const p=pv.querySelector('pre');if(p)p.textContent=t.slice(0,200000)}).catch(()=>{pv.innerHTML='<div class="empty">Preview unavailable</div>'})}
}
function moveSheet(kind,item){
  const opts=[];subjects().concat([{id:'',name:'General'}]).forEach(s=>{opts.push([s.id+'|',s.name]);const walk=(pid,depth)=>all('folders').filter(f=>(f.subjectId||'')===(s.id||'')&&(f.parentId||null)===pid).sort((a,b)=>a.name.localeCompare(b.name)).forEach(f=>{if(kind==='folder'&&f.id===item.id)return;opts.push([s.id+'|'+f.id,'  '.repeat(depth*2)+'› '+f.name]);walk(f.id,depth+1)});walk(null,1)});
  const curv=(item.subjectId||'')+'|'+((kind==='folder'?item.parentId:item.folderId)||'');
  openSheet(sheetH('Move '+(kind==='folder'?'folder':'file'),esc(item.name))+`<form data-form="move" data-kind="${kind}" data-id="${esc(item.id)}">${fld('Move to',`<select name="dest" size="8" style="min-height:220px">${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===curv?'selected':''}>${esc(l)}</option>`).join('')}</select>`)}<div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Move here</button></div></form>`);
}
function nameSheet(title,val,fn){openSheet(sheetH(title)+`<form id="nameF">${fld('Name',`<input type="text" name="n" required value="${esc(val||'')}" autofocus>`)}<div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save</button></div></form>`);
  $('#nameF').onsubmit=e=>{e.preventDefault();const v=new FormData(e.target).get('n').trim();if(v){fn(v);closeSheet()}}}

/* ---------- calendar ---------- */
const DAYN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function classForm(e,sid){
  const n=!e,sem=curSem();e=e||{kind:'class',subjectId:sid||'',title:'Lecture',days:[],start:'09:00',end:'11:00',startDate:sem&&sem.start||todayS(),endDate:sem&&sem.end||''};
  openSheet(sheetH(n?'Add a class':'Edit class','Repeats every week on the days you pick.')+`<form data-form="cls"><input type="hidden" name="id" value="${esc(e.id||'')}">
  <div class="g2">${fld('Subject',`<select name="subjectId" required>${subjects().length?subjOpts(e.subjectId,false):'<option value="">Create a subject first</option>'}</select>`)}${fld('Type',`<input type="text" name="title" list="clsT" value="${esc(e.title||'')}"><datalist id="clsT"><option value="Lecture"><option value="Tutorial"><option value="Lab"><option value="Workshop"><option value="Seminar"></datalist>`)}</div>
  <div class="f"><span style="display:block;font-size:13.5px;font-weight:650;color:var(--ink2);margin-bottom:6px">Days</span><div class="chips">${DAYN.map((d,i)=>`<label class="chip"><input type="checkbox" name="d${i+1}" ${(e.days||[]).includes(i+1)?'checked':''}> ${d}</label>`).join('')}</div></div>
  <div class="g2">${fld('Starts',`<input type="time" name="start" value="${esc(e.start)}" required>`)}${fld('Ends',`<input type="time" name="end" value="${esc(e.end)}" required>`)}</div>
  <div class="g2">${fld('Room or location',`<input type="text" name="location" value="${esc(e.location||'')}" placeholder="e.g. LT 21">`)}${fld('Lecturer or tutor',`<input type="text" name="lecturer" value="${esc(e.lecturer||'')}" placeholder="Optional">`)}</div>
  <div class="g2">${fld('From',`<input type="date" name="startDate" value="${esc(e.startDate||'')}">`)}${fld('Until',`<input type="date" name="endDate" value="${esc(e.endDate||'')}">`)}</div>
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delEvent" data-id="${esc(e.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Add class':'Save'}</button></div></form>`);
}
function classMenu(e,ds){
  const can=(e.skip||[]).includes(ds),d=parseD(ds);
  openSheet(`<div class="sh-h"><div><div class="row" style="gap:8px"><span class="subj-dot" style="background:${sColor(e.subjectId)}"></span><b class="small">${esc(e.title||'Class')}</b></div><h2 style="margin-top:4px">${esc(sName(e.subjectId))}</h2></div><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div>
  <div class="list"><div class="li" style="cursor:default">${ic('clock')}<div class="main"><div class="t">${esc(F.long(d))}, ${esc(F.t(e.start))}–${esc(F.t(e.end))}</div><div class="s">Every ${(e.days||[]).map(x=>DAYN[x-1]).join(', ')}</div></div></div>
  ${e.location?`<div class="li" style="cursor:default">${ic('map')}<div class="main"><div class="t">${esc(e.location)}</div></div></div>`:''}${e.lecturer?`<div class="li" style="cursor:default">${ic('user')}<div class="main"><div class="t">${esc(e.lecturer)}</div></div></div>`:''}</div>
  <div class="sh-f"><button class="btn ${can?'pri':''}" data-act="skipClass" data-id="${esc(e.id)}" data-ds="${ds}">${can?'Restore this class':'Cancel just this class'}</button>${e.subjectId?`<button class="btn" data-act="go" data-to="subject-${esc(e.subjectId)}">${ic('book','s')} Subject</button>`:''}<button class="btn pri" data-act="editEvent" data-id="${esc(e.id)}">${ic('edit','s')} Edit</button></div>`);
}
function classRemindSheet(){const n=notifPrefs();openSheet(sheetH('Class reminders','A notification before each class, so you are never late.')+`<form data-form="classRemind"><label class="row" style="margin-bottom:14px"><input type="checkbox" name="on" ${n.classes?'checked':''}> Remind me before every class</label>${fld('How long before',`<select name="lead">${[5,10,15,20,30,45,60].map(m=>`<option value="${m}" ${(+n.classLead||15)===m?'selected':''}>${m} minutes</option>`).join('')}</select>`)}<div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save</button></div></form>`)}
function eventForm(e,date){
  const n=!e;e=e||{kind:'event',date:date||S.ui.calDate||todayS(),start:'',end:'',color:'#3b414d',repeat:'none'};
  openSheet(sheetH(n?'New event':'Edit event')+`<form data-form="event"><input type="hidden" name="id" value="${esc(e.id||'')}">
  ${fld('Title',`<input type="text" name="title" required autofocus value="${esc(e.title||'')}" placeholder="e.g. Group project meeting">`)}
  <div class="g3">${fld('Date',`<input type="date" name="date" required value="${esc(e.date)}">`)}${fld('Starts',`<input type="time" name="start" value="${esc(e.start||'')}">`)}${fld('Ends',`<input type="time" name="end" value="${esc(e.end||'')}">`)}</div>
  <p class="small muted" style="margin:-6px 0 12px">Leave the times empty for an all-day event.</p>
  <div class="g2">${fld('Repeat',`<select name="repeat"><option value="none">Does not repeat</option><option value="weekly" ${e.repeat==='weekly'?'selected':''}>Every week</option></select>`)}${fld('Repeat until',`<input type="date" name="until" value="${esc(e.until||'')}">`)}</div>
  ${fld('Location',`<input type="text" name="location" value="${esc(e.location||'')}">`)}
  ${fld('Notes',`<textarea name="note" style="min-height:70px">${esc(e.note||'')}</textarea>`)}
  <div class="f"><span style="display:block;font-size:13.5px;font-weight:650;color:var(--ink2);margin-bottom:8px">Colour</span><select name="color">${[['#3b414d','Graphite'],...COLORS.slice(0,8).map((c,i)=>[c,['Red','Blue','Amber','Green','Purple','Orange','Teal','Pink'][i]])].map(([c,l])=>`<option value="${c}" ${e.color===c?'selected':''}>${l}</option>`).join('')}</select></div>
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delEvent" data-id="${esc(e.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Add event':'Save'}</button></div></form>`);
}

/* ---------- exams ---------- */
const DEFCHK=['Collect past papers and the syllabus','Review all lecture slides','Write a formula and key-facts sheet','Do one past paper under timed conditions','Go through tutorial questions again','Check venue, seat number and exam time','Pack calculator, ID card and stationery'];
function examForm(e,sid){
  const n=!e;e=e||{subjectId:sid||'',date:ymd(addDays(new Date(),21)),time:'09:00',duration:120};
  openSheet(sheetH(n?'New exam':'Edit exam')+`<form data-form="exam"><input type="hidden" name="id" value="${esc(e.id||'')}">
  <div class="g2">${fld('Subject',`<select name="subjectId">${subjOpts(e.subjectId)}</select>`)}${fld('Title',`<input type="text" name="title" value="${esc(e.title||'')}" placeholder="e.g. Final exam">`)}</div>
  <div class="g3">${fld('Date',`<input type="date" name="date" required value="${esc(e.date||'')}">`)}${fld('Time',`<input type="time" name="time" value="${esc(e.time||'')}">`)}${fld('Duration (min)',`<input type="number" name="duration" min="0" value="${esc(e.duration||'')}">`)}</div>
  ${fld('Venue',`<input type="text" name="venue" value="${esc(e.venue||'')}" placeholder="e.g. Sports Hall, seat 142">`)}
  ${n?fld('Topics to revise (one per line)','<textarea name="topics" placeholder="Chapter 1: Fluid statics&#10;Chapter 2: Bernoulli"></textarea>')+`<label class="row" style="margin-bottom:14px"><input type="checkbox" name="chk" checked> Add the standard preparation checklist</label>`:''}
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delExam" data-id="${esc(e.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Add exam':'Save'}</button></div></form>`);
}
function autoPlanSheet(e){
  const left=(e.topics||[]).filter(t=>!t.done),d=parseD(e.date),days=Math.max(0,dayDiff(new Date(),d)-1);
  if(!days){toast('The exam is too close to spread sessions out. Add sessions by hand instead.','bad');return}
  openSheet(sheetH('Plan my revision',`${left.length} topic${left.length===1?'':'s'} left · ${days} day${days===1?'':'s'} before the exam`)+`<form data-form="autoPlan" data-id="${esc(e.id)}">
  <div class="g2">${fld('Session start time','<input type="time" name="start" value="19:00">')}${fld('Minutes per session','<input type="number" name="minutes" value="60" min="15" step="5">')}</div>
  ${fld('Rest days',`<select name="gap"><option value="1">Study every day</option><option value="2">Every other day</option></select>`)}
  <p class="small muted">${left.length?'Each unrevised topic gets its own session, ending with a final review the day before.':'No topics listed, so this adds general revision sessions.'} Sessions go into your study planner with reminders.</p>
  <div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Create sessions</button></div></form>`);
}

/* ---------- study ---------- */
function planForm(p,date,examId){
  const n=!p,ex=get('exams',examId);p=p||{date:date||S.ui.planDate||todayS(),start:'19:00',minutes:60,subjectId:ex?ex.subjectId:'',examId:examId||null};
  openSheet(sheetH(n?'Plan a study session':'Study session')+`<form data-form="plan"><input type="hidden" name="id" value="${esc(p.id||'')}"><input type="hidden" name="examId" value="${esc(p.examId||'')}">
  ${fld('What will you work on?',`<input type="text" name="title" value="${esc(p.title||'')}" placeholder="e.g. Tutorial 5 questions">`)}
  <div class="g2">${fld('Subject',`<select name="subjectId">${subjOpts(p.subjectId)}</select>`)}${fld('Minutes',`<input type="number" name="minutes" min="5" step="5" value="${esc(p.minutes)}">`)}</div>
  <div class="g2">${fld('Date',`<input type="date" name="date" required value="${esc(p.date)}">`)}${fld('Start time',`<input type="time" name="start" value="${esc(p.start||'')}">`)}</div>
  ${n?'':`<label class="row" style="margin-bottom:12px"><input type="checkbox" name="done" ${p.done?'checked':''}> Done</label>`}
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delPlan" data-id="${esc(p.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Add to plan':'Save'}</button></div></form>`);
}
function logForm(){openSheet(sheetH('Log study time')+`<form data-form="log"><div class="g2">${fld('Subject',`<select name="subjectId">${subjOpts('')}</select>`)}${fld('Minutes','<input type="number" name="minutes" min="1" value="45" required>')}</div>${fld('Date',`<input type="date" name="date" value="${todayS()}" required>`)}<div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Log time</button></div></form>`)}
function goalsForm(){const p=S.profile,t=p.timer||{};openSheet(sheetH('Goals and timer')+`<form data-form="goals"><div class="g2">${fld('Daily study goal (minutes)',`<input type="number" name="dailyGoal" min="10" step="5" value="${esc(p.dailyGoal||120)}">`)}${fld('Target GPA',`<input type="number" name="targetGpa" step="0.01" min="0" value="${esc(p.targetGpa||'')}">`)}</div>
  <div class="g3">${fld('Focus (min)',`<input type="number" name="focus" min="1" value="${esc(t.focus||25)}">`)}${fld('Break (min)',`<input type="number" name="brk" min="1" value="${esc(t.brk||5)}">`)}${fld('Long break (min)',`<input type="number" name="long" min="1" value="${esc(t.long||15)}">`)}</div>
  <p class="small muted">Every fourth focus session is followed by a long break.</p><div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save</button></div></form>`)}

/* ---------- grades / semesters ---------- */
function markForm(m,sid){
  const n=!m;m=m||{subjectId:sid||(S.route==='subject'?S.arg:'')||'',category:'Quiz',outOf:100};
  openSheet(sheetH(n?'Add a mark':'Edit mark')+`<form data-form="mark"><input type="hidden" name="id" value="${esc(m.id||'')}">
  <div class="g2">${fld('Subject',`<select name="subjectId" required>${subjOpts(m.subjectId,false)}</select>`)}${fld('Type',`<select name="category">${['Assignment','Quiz','Test','Midterm','Exam','Project','Lab','Presentation','Other'].map(c=>`<option ${m.category===c?'selected':''}>${c}</option>`).join('')}</select>`)}</div>
  ${fld('Assessment',`<input type="text" name="title" required value="${esc(m.title||'')}" placeholder="e.g. Quiz 2">`)}
  <div class="g3">${fld('Score',`<input type="number" step="any" name="score" required value="${esc(m.score==null?'':m.score)}">`)}${fld('Out of',`<input type="number" step="any" name="outOf" required value="${esc(m.outOf||100)}">`)}${fld('Weight %',`<input type="number" step="any" name="weight" value="${esc(m.weight||'')}">`)}</div>
  <p class="small muted">Weight is how much this counts toward the final grade, if you know it.</p>
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delMark" data-id="${esc(m.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save mark</button></div></form>`);
}
function semForm(s){
  const n=!s;s=s||{};
  openSheet(sheetH(n?'New semester':'Edit semester')+`<form data-form="sem"><input type="hidden" name="id" value="${esc(s.id||'')}">
  ${fld('Name',`<input type="text" name="name" required value="${esc(s.name||'')}" placeholder="e.g. Year 2 Semester 1">`)}
  <div class="g2">${fld('Starts',`<input type="date" name="start" value="${esc(s.start||'')}">`)}${fld('Ends',`<input type="date" name="end" value="${esc(s.end||'')}">`)}</div>
  <details ${s.gpa!=null&&s.gpa!==''?'open':''}><summary style="cursor:pointer;font-weight:650;margin-bottom:10px">Results from before CampusOS</summary><p class="small muted" style="margin-bottom:10px">For a past semester without subjects here, enter its GPA and credits so your CGPA is right.</p><div class="g2">${fld('GPA',`<input type="number" step="0.01" name="gpa" value="${esc(s.gpa==null?'':s.gpa)}">`)}${fld('Credits',`<input type="number" step="any" name="credits" value="${esc(s.credits||'')}">`)}</div></details>
  ${n?`<label class="row" style="margin:12px 0"><input type="checkbox" name="makeCur" checked> Make this the current semester</label>`:''}
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delSem" data-id="${esc(s.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">${n?'Create semester':'Save'}</button></div></form>`);
}

/* ---------- reminders ---------- */
function reminderForm(r){const n=!r;r=r||{at:ymd(addDays(new Date(),1))+'T09:00'};
  openSheet(sheetH(n?'New reminder':'Reminder')+`<form data-form="reminder"><input type="hidden" name="id" value="${esc(r.id||'')}">${fld('Remind me to',`<input type="text" name="title" required autofocus value="${esc(r.title||'')}" placeholder="e.g. Pay exam fees">`)}${fld('When',`<input type="datetime-local" name="at" required value="${esc(r.at)}">`)}${fld('Note',`<input type="text" name="note" value="${esc(r.note||'')}">`)}
  <div class="sh-f">${n?'':`<button type="button" class="btn ghost danger left" data-act="delReminder" data-id="${esc(r.id)}">${ic('trash','s')} Delete</button>`}<button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Save reminder</button></div></form>`)}
function bellSheet(){
  ls('unread',0);renderTop();
  const now=new Date(),q=reminderQueue().filter(r=>r.at>now).slice(0,12),ib=inbox().slice(0,12),st=notifState(),cr=all('reminders').filter(r=>!r.done).sort((a,b)=>a.at.localeCompare(b.at));
  openSheet(sheetH('Reminders')+`${st!=='granted'?`<div class="banner warn">${ic('bell')}<span class="grow">System notifications are off, so alerts only show while CampusOS is open.</span>${st!=='unsupported'?`<button class="btn sm pri" data-act="enableNotifs">Turn on</button>`:''}<button class="btn sm" data-act="go" data-to="settings">Options</button></div>`:''}
  <div class="row"><h3 class="grow">Coming up</h3><button class="btn sm" data-act="newReminder">${ic('plus','s')} Custom reminder</button></div>
  ${q.length?`<div class="list">${q.map(r=>`<div class="li" data-act="openRef" data-t="${r.ref[0]}" data-id="${esc(r.ref[1])}"><div class="cd" style="min-width:74px"><b style="font-size:14px">${esc(F.date(r.at))}</b><small>${esc(F.time(r.at))}</small></div><div class="main"><div class="t">${esc(r.title)}</div><div class="s">${esc(r.kind)}</div></div></div>`).join('')}</div>`:'<p class="muted" style="margin:10px 0">Nothing scheduled. Reminders appear here when you add assignments, exams or study plans.</p>'}
  ${cr.length?`<h3 style="margin:18px 0 6px">Your custom reminders</h3><div class="list">${cr.map(r=>`<div class="li" data-act="openRef" data-t="reminders" data-id="${esc(r.id)}"><div class="main"><div class="t">${esc(r.title)}</div><div class="s">${esc(F.dt(parseD(r.at)))}</div></div></div>`).join('')}</div>`:''}
  <h3 style="margin:18px 0 6px">Recent alerts on this device</h3>${ib.length?`<div class="list">${ib.map(x=>`<div class="li" ${x.ref?`data-act="openRef" data-t="${esc(x.ref[0])}" data-id="${esc(x.ref[1])}"`:''}><div class="main"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.body)} · ${esc(F.dt(new Date(x.at)))}</div></div></div>`).join('')}</div>`:'<p class="muted">No alerts yet.</p>'}`);
}

/* ---------- search ---------- */
function searchSheet(){openSheet(`<div class="sh-h"><div class="srch grow">${ic('search','s')}<input type="search" id="gq" data-gsearch placeholder="Search assignments, subjects, files, notes, exams, events" autofocus></div><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div><div id="gres"><p class="muted small">Type to search everything in CampusOS.</p></div>`,true);setTimeout(()=>$('#gq')&&$('#gq').focus(),80)}
function doSearch(q){
  q=q.trim().toLowerCase();const box=$('#gres');if(!box)return;if(!q){box.innerHTML='<p class="muted small">Type to search everything in CampusOS.</p>';return}
  const m=(...s)=>s.join(' ').toLowerCase().includes(q),row=(act,attrs,t,s,tag)=>`<div class="li" data-act="${act}" ${attrs}><div class="main"><div class="t">${esc(t)}</div><div class="s">${esc(s)}</div></div>${tag?`<span class="tag">${esc(tag)}</span>`:''}</div>`;
  const G=[
    ['Assignments',all('assignments').filter(a=>m(a.title,a.description||'',a.notes||'')).map(a=>row('srOpen',`data-t="assignments" data-id="${esc(a.id)}"`,a.title,sName(a.subjectId)+(a.due?' · due '+F.dt(dueOf(a)):''),a.status))],
    ['Subjects',all('subjects').filter(s=>m(s.name,s.code||'',s.lecturer||'')).map(s=>row('srGo',`data-to="subject-${esc(s.id)}"`,s.name,[s.code,s.lecturer].filter(Boolean).join(' · ')))],
    ['Lecture slides, PDFs and files',all('files').filter(f=>m(f.name)).map(f=>row('srOpen',`data-t="files" data-id="${esc(f.id)}"`,f.name,sName(f.subjectId)+' · '+F.size(f.size),(f.ext||'').toUpperCase()))],
    ['Notes',all('notes').filter(n=>m(n.title,n.body||'',n.chapter||'')).map(n=>row('srNote',`data-id="${esc(n.id)}"`,n.title||'Untitled',sName(n.subjectId)+(n.chapter?' · '+n.chapter:'')))],
    ['Exams',all('exams').filter(e=>m(e.title||'',sName(e.subjectId),e.venue||'')).map(e=>row('srGo',`data-to="exam-${esc(e.id)}"`,e.title||sName(e.subjectId)+' exam',sName(e.subjectId)+(e.date?' · '+F.date(parseD(e.date)):'')))],
    ['Calendar events and classes',all('events').filter(e=>m(e.title||'',e.location||'',e.kind==='class'?sName(e.subjectId):'')).map(e=>row('srOpen',`data-t="events" data-id="${esc(e.id)}"`,e.kind==='class'?sName(e.subjectId)+' · '+(e.title||'Class'):e.title,e.kind==='class'?(e.days||[]).map(d=>DAYN[d-1]).join(', ')+' '+F.t(e.start):(e.date?F.date(parseD(e.date)):'')))],
    ['Reminders',all('reminders').filter(r=>m(r.title,r.note||'')).map(r=>row('srOpen',`data-t="reminders" data-id="${esc(r.id)}"`,r.title,F.dt(parseD(r.at))))]
  ].filter(g=>g[1].length);
  box.innerHTML=G.length?G.map(([h,L])=>`<div class="res-g">${h}</div><div class="list">${L.slice(0,8).join('')}</div>`).join(''):`<div class="empty">${ic('search')}<b>No results</b>Try a different word.</div>`;
}

/* ---------- timer ---------- */
function timerState(){const t=(S.profile&&S.profile.timer)||{};const st=Object.assign({preset:'25/5',focus:t.focus||25,brk:t.brk||5,long:t.long||15,phase:'focus',running:false,endsAt:0,remain:(t.focus||25)*60,subjectId:'',round:1},ls('timer')||{});return st}
function setTimer(st){ls('timer',st);timerUI();if(NATIVE)nativeTimer(st)}
function timerUI(){const st=timerState(),el=$('#tTime');if(!el)return;
  const rem=st.running?Math.max(0,Math.round((st.endsAt-Date.now())/1000)):st.remain,tot=(st.phase==='focus'?st.focus:st.phase==='long'?st.long:st.brk)*60;
  el.textContent=pad(Math.floor(rem/60))+':'+pad(rem%60);$('#tPhase').textContent=st.phase==='focus'?'Focus · round '+st.round:st.phase==='long'?'Long break':'Break';
  $('#tface').style.setProperty('--p',Math.round((1-rem/tot)*100));$('#tface').style.setProperty('--tc',st.phase==='focus'?(sColor(st.subjectId)==='#8a94a6'?'var(--ac)':sColor(st.subjectId)):'var(--ok)');
  $('#tGo').innerHTML=st.running?ic('pause')+' Pause':ic('play')+' '+(rem<tot?'Resume':'Start '+(st.phase==='focus'?'focus':'break'));
  $('#tInfo').textContent=st.focus+' min focus, '+st.brk+' min break. '+(st.running?'Ends at '+F.time(new Date(st.endsAt))+'.':'');
  if(st.running)document.title=pad(Math.floor(rem/60))+':'+pad(rem%60)+' · CampusOS';else document.title='CampusOS';
}
function timerTick(){const st=timerState();if(st.running&&Date.now()>=st.endsAt)phaseDone(st);timerUI()}
function phaseDone(st,skipped){
  const nt=notifPrefs().timer;
  if(st.phase==='focus'){
    const m=skipped?Math.floor((st.focus*60-(st.running?Math.max(0,(st.endsAt-Date.now())/1000):st.remain))/60):st.focus;
    if(m>=1&&st.logged!==st.endsAt){put('sessions',{subjectId:st.subjectId||null,minutes:m,date:todayS(),at:Date.now(),kind:'pomodoro'});st.logged=st.endsAt}
    const lg=st.round%4===0;st.phase=lg?'long':'break';const b=lg?st.long:st.brk;st.remain=b*60;st.running=!skipped;st.endsAt=Date.now()+b*6e4;
    if(nt&&!skipped)deliver('Focus session done','Nice work'+(st.subjectId?' on '+sName(st.subjectId):'')+'. Take a '+b+' minute break.');
  }else{st.phase='focus';st.round=(st.round||1)+1;st.remain=st.focus*60;st.running=false;if(nt&&!skipped)deliver('Break is over','Ready for round '+st.round+'? Press start when you are.')}
  setTimer(st);
}

/* ---------- PIN lock ---------- */
async function hashPin(p){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('campusos:'+(S.uid||'local')+':'+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let unlocked=false;try{unlocked=sessionStorage.getItem('campusos:unlocked')==='1'}catch(e){}
function showLock(){const L=$('#lock');L.hidden=false;L.innerHTML=`<form id="lockF" class="card" style="width:min(360px,100%);text-align:center"><div class="brand" style="justify-content:center">${'<span class="logo"><i></i></span>'}CampusOS</div><p class="muted" style="margin-bottom:16px">Enter your PIN to open your campus.</p><input type="password" inputmode="numeric" name="pin" autocomplete="off" style="text-align:center;font-size:24px;letter-spacing:.4em" autofocus><p id="lockErr" class="small" style="color:var(--bad);min-height:20px;margin-top:8px"></p><button class="btn pri" style="width:100%">Unlock</button></form>`;
  setTimeout(()=>$('#lockF input').focus(),50);
  $('#lockF').onsubmit=async e=>{e.preventDefault();const v=new FormData(e.target).get('pin');if(await hashPin(v)===S.profile.pin){unlocked=true;try{sessionStorage.setItem('campusos:unlocked','1')}catch(x){}L.hidden=true;L.innerHTML=''}else{$('#lockErr').textContent='That PIN is not right.';e.target.pin.value=''}}}
function pinForm(){openSheet(sheetH('Set an app PIN')+`<form data-form="pin">${fld('PIN (4 to 8 digits)','<input type="password" inputmode="numeric" pattern="[0-9]{4,8}" name="p1" required autocomplete="new-password">')}${fld('Repeat PIN','<input type="password" inputmode="numeric" pattern="[0-9]{4,8}" name="p2" required autocomplete="new-password">')}<p class="small muted">If you forget it, reset it from Settings on a device that is already unlocked.</p><div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri">Set PIN</button></div></form>`)}

/* ---------- backup ---------- */
async function exportJson(){const o={app:'CampusOS',version:1,exportedAt:new Date().toISOString(),profile:Object.assign({},S.profile,{pin:null}),data:{}};TYPES.forEach(t=>o.data[t]=all(t));
  if(S.mode==='local'){const tt=toast('Packing your files…','',null,60000);o.blobs={};for(const f of all('files').filter(x=>x.local)){try{const b=await IDB.get(f.id);if(b)o.blobs[f.id]=await blobToB64(b)}catch(e){}}tt.remove()}
  if(await saveFile('campusos-backup-'+todayS()+'.json',JSON.stringify(o,null,1)))toast('Backup saved')}
async function importJson(file){
  let o;try{o=JSON.parse(await file.text())}catch(e){toast('That file is not a CampusOS backup.','bad');return}
  if(!o||o.app!=='CampusOS'||!o.data){toast('That file is not a CampusOS backup.','bad');return}
  const n=TYPES.reduce((a,t)=>a+((o.data[t]||[]).length),0);
  confirmSheet('Restore this backup?',`It has ${n} items from ${o.exportedAt?F.dt(new Date(o.exportedAt)):'an earlier date'}. Items with the same id are replaced; everything else stays. Uploaded file contents are not part of backups, but file entries still point to your stored files.`,'Restore',async()=>{
    const tt=toast('Restoring…','',null,120000);let i=0;
    if(o.blobs&&S.mode==='local'){for(const [id,b64] of Object.entries(o.blobs)){try{const f=(o.data.files||[]).find(x=>x.id===id);const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);await IDB.put(id,new Blob([u],{type:f&&f.mime||''}))}catch(e){}}}
    for(const t of TYPES){for(const x of (o.data[t]||[])){if(!x||!x.id)continue;put(t,x,true);if(S.mode==='cloud'){await store.q[t+'/'+x.id];}if(++i%25===0)tt.querySelector('span').textContent='Restoring… '+i+' of '+n}}
    if(o.profile)saveProfile(Object.assign({},o.profile,{pin:S.profile.pin,onboarded:true}));
    tt.remove();toast('Restored '+i+' items');queueRender()},false);
}
async function wipeAll(){
  const tt=toast('Deleting everything…','',null,120000);
  const assets=await claude.use('assets').catch(()=>null);
  for(const f of all('files')){if(f.local){try{await IDB.del(f.id)}catch(e){}}else if(assets&&f.assetId){try{await assets.delete(f.assetId)}catch(e){}}}
  if(assets&&S.profile.avatar){try{await assets.delete(S.profile.avatar)}catch(e){}}
  for(const t of TYPES){for(const x of all(t)){await del(t,x.id)}}
  ['timer','inbox','unread','fired','firedInit'].forEach(k=>{try{localStorage.removeItem('campusos:'+k)}catch(e){}});
  saveProfile(defaultProfile());tt.remove();location.hash='home';toast('All CampusOS data was deleted.');
}
