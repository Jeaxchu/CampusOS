'use strict';
/* ===== CampusOS views ===== */
const NAV=[['home','Today','home'],['schedule','Class schedule','clock'],['assignments','Assignments','tasks'],['subjects','Subjects','book'],['calendar','Calendar','cal'],['exams','Exams','exam'],['study','Study planner','timer'],['files','Files','folder'],['grades','Grades & GPA','chart'],['semesters','Semesters','layers'],['settings','Settings','gear']];
const TITLES={schedule:'Class schedule',home:'Today',assignments:'Assignments',subjects:'Subjects',subject:'Subject',calendar:'Calendar',exams:'Exams',exam:'Exam',study:'Study planner',files:'Files',grades:'Grades & GPA',semesters:'Semesters',settings:'Settings'};
function safeC(c){return /^#[0-9a-f]{6}$/i.test(c||'')?c:'#8a94a6'}
function emptyBox(icon,title,text,btn){return `<div class="empty">${ic(icon)}<b>${esc(title)}</b>${esc(text)}${btn||''}</div>`}
function initials(n){return (n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'?'}
function avatarHTML(cls){const p=S.profile;return `<button class="avatar ${cls||''}" data-act="go" data-to="settings" aria-label="Profile and settings">${/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.avatarData||'')?`<img src="${p.avatarData}" alt="">`:p.avatar?`<img src="/_blob/${esc(p.avatar)}" alt="">`:esc(initials(p.name))}</button>`}

function render(){
  if(!S.profile||!S.profile.onboarded){if($('form[data-form=onboard]'))return;$('#side').innerHTML='';$('#tabs').innerHTML='';$('#top').innerHTML='';$('#view').innerHTML=vOnboard();return}
  const ae=document.activeElement,aid=ae&&ae.id,sel=ae&&ae.selectionStart;
  renderSide();renderTop();renderTabs();
  const v=$('#view');
  let html;try{html=(VIEWS[S.route]||VIEWS.home)()}catch(e){console.error(e);html=emptyBox('alert','Something went wrong on this page','Try another section, or reload CampusOS. Your data is safe.')}
  v.innerHTML=(S.mode==='local'&&!NATIVE?`<div class="banner warn">${ic('alert')}<span class="grow">Not connected to your Claude account, so everything is saved on this device only. Open CampusOS on claude.ai while signed in to sync across devices.</span></div>`:'')+html;
  if(S.routeChanged){S.routeChanged=false;v.classList.remove('view-in');void v.offsetWidth;v.classList.add('view-in');window.scrollTo(0,0)}
  if(aid){const el=document.getElementById(aid);if(el&&el!==document.activeElement){el.focus();try{if(sel!=null)el.setSelectionRange(sel,sel)}catch(e){}}}
  AFTER.forEach(f=>{try{f()}catch(e){console.error(e)}});
}
const AFTER=[()=>{$$('img[data-lid]').forEach(async im=>{const f=get('files',im.dataset.lid);if(f){const u=await localUrl(f);if(u)im.src=u}})},()=>nativeSchedule()];

function renderSide(){
  const od=buckets(asgs()).overdue.length,sem=curSem();
  $('#side').innerHTML=`<div class="brand"><span class="logo"><i></i></span>CampusOS</div>
  <button class="btn pri" data-act="quickAdd" style="margin-bottom:10px">${ic('plus')} Quick add</button>
  <button class="sem-pick" data-act="go" data-to="semesters" style="margin-bottom:10px">${ic('layers','s')}<span class="grow"><span class="small muted" style="display:block">Semester</span><b style="font-size:14.5px">${esc(sem?sem.name:'None')}</b>${sem&&sem.archived?' <span class="tag">Archived</span>':''}</span>${ic('right','s')}</button>
  ${NAV.map(([r,l,i])=>`<a class="nav-a ${S.route===r||(S.route==='subject'&&r==='subjects')||(S.route==='exam'&&r==='exams')?'on':''}" href="#${r}">${ic(i)}<span>${l}</span>${r==='assignments'&&od?`<span class="cnt">${od}</span>`:''}</a>`).join('')}
  <div class="side-foot"><button class="sem-pick" data-act="search">${ic('search','s')}<span class="grow muted">Search everything</span><span class="kbd">/</span></button></div>`;
}
function renderTop(){
  const t=S.route==='subject'?(subj(S.arg)||{}).name||'Subject':S.route==='exam'?'Exam':TITLES[S.route]||'CampusOS';
  const unread=ls('unread')||0;
  $('#top').innerHTML=`${S.route==='subject'||S.route==='exam'?`<button class="icon-btn" data-act="back" aria-label="Back">${ic('left')}</button>`:''}
  <div class="ttl">${S.route==='home'?'<span class="logo only-m"><i></i></span>':''}${esc(t)}</div>
  <button class="icon-btn" data-act="search" aria-label="Search">${ic('search')}</button>
  <button class="icon-btn" data-act="openBell" aria-label="Reminders and notifications">${ic('bell')}${unread?'<span class="dot"></span>':''}</button>
  ${avatarHTML()}`;
}
function renderTabs(){
  const on=r=>S.route===r||(r==='subjects'&&S.route==='subject');
  const more=!['home','assignments','subjects','subject','schedule'].includes(S.route);
  $('#tabs').innerHTML=`<a href="#home" class="${on('home')?'on':''}">${ic('home')}Today</a>
  <a href="#schedule" class="${on('schedule')?'on':''}">${ic('clock')}Classes</a>
  <div><button class="fab" data-act="quickAdd" aria-label="Quick add">${ic('plus')}</button></div>
  <a href="#assignments" class="${on('assignments')?'on':''}">${ic('tasks')}Tasks</a>
  <a href="#subjects" class="${on('subjects')?'on':''}">${ic('book')}Subjects</a>
  <a href="#more" data-act="moreNav" class="${more?'on':''}">${ic('grid')}More</a>`;
}

/* ---------- onboarding ---------- */
const SUGGEST=['Electrical Technology','Engineering Mathematics','Chemistry','Fluid Mechanics','Thermodynamics','Technical English','Physics','Programming','Statistics'];
function vOnboard(){
  const y=new Date().getFullYear(),st=todayS(),en=ymd(addDays(new Date(),120));
  return `<div class="onb view-in"><div class="brand" style="padding:0 0 18px"><span class="logo"><i></i></span>CampusOS</div>
  <h1>Set up your campus</h1><p class="muted" style="margin:8px 0 24px">A few details so your dashboard knows you. You can change all of this later in Settings.</p>
  <form data-form="onboard" class="card">
   <label class="f"><span>Your name</span><input type="text" name="name" required autocomplete="name" placeholder="e.g. Nish"></label>
   <div class="g2"><label class="f"><span>Institution</span><input type="text" name="institution" placeholder="University or college"></label>
   <label class="f"><span>Course or programme</span><input type="text" name="programme" placeholder="e.g. Diploma in Mechanical Engineering"></label></div>
   <label class="f"><span>Current semester</span><input type="text" name="sem" required value="Semester 1 ${y}"></label>
   <div class="g2"><label class="f"><span>Starts</span><input type="date" name="start" value="${st}"></label><label class="f"><span>Ends</span><input type="date" name="end" value="${en}"></label></div>
   <label class="f"><span>Your subjects this semester (tap to add, or type your own below)</span></label>
   <div class="chips" id="onbChips" style="margin:-6px 0 12px">${SUGGEST.map(s=>`<button type="button" class="chip" data-act="onbChip" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
   <label class="f"><span>Other subjects, one per line</span><textarea name="more" style="min-height:80px" placeholder="e.g. Engineering Drawing"></textarea></label>
   <button class="btn pri" style="width:100%">Open my dashboard ${ic('right')}</button>
  </form>
  <p class="muted small" style="margin-top:14px">Your data is saved privately to your Claude account and syncs across your devices.</p></div>`;
}

/* ---------- home ---------- */
function heroLines(){const cs=subjects().slice(0,3).map(s=>safeC(s.color));while(cs.length<3)cs.push(['#e6261f','#ffb400','#00a05a'][cs.length]);
  return `<svg class="lines" viewBox="0 0 220 220" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="11">
  <path d="M30 230V150q0-34 34-34h170" stroke="${cs[0]}"/><path d="M70 230v-40q0-30 30-30h134" stroke="${cs[1]}"/><path d="M110 -10v60q0 30 30 30h94" stroke="${cs[2]}"/></g>
  <g fill="#fff" stroke="#0e1116" stroke-width="4"><circle cx="64" cy="116" r="8"/><circle cx="150" cy="116" r="8"/><circle cx="100" cy="160" r="8"/><circle cx="140" cy="80" r="8"/></g></svg>`}
function todayLine(){
  const items=occ(todayS()),nowM=new Date().getHours()*60+new Date().getMinutes();
  if(!items.length)return emptyBox('cal','Nothing scheduled today','Add your weekly timetable and it will show up here every day.',`<button class="btn sm" data-act="addClass">${ic('plus','s')} Add a class</button>`);
  let nowSet=false;
  return `<div class="tl">${items.map(o=>{const st=mins(o.start),en=mins(o.end)||st;const past=o.start&&en!=null&&en<nowM&&o.k!=='due';const now=!nowSet&&!past&&o.start&&st<=nowM&&en>=nowM;if(now)nowSet=true;
    return `<div class="st ${past||o.done?'past':''} ${now?'now':''}" style="--lc:${safeC(o.color)}" data-act="openRef" data-t="${o.ref[0]}" data-id="${esc(o.ref[1])}">
    <div class="tm">${o.start?esc(F.t(o.start)):'All day'}${o.end&&o.k!=='due'?`<small>${esc(F.t(o.end))}</small>`:''}</div><div class="rail"><div class="stop"></div></div>
    <div class="bd"><b>${esc(o.title)}</b><span>${{class:'Class',exam:'Exam',due:'Deadline',study:'Study session',event:'Event'}[o.k]}${o.sub?' · '+esc(o.sub):''}${now?' · now':''}</span></div></div>`}).join('')}</div>`;
}
function asgRow(a,opt){
  opt=opt||{};const d=dueOf(a),done=isDone(a);
  return `<div class="li" data-act="openAsg" data-id="${esc(a.id)}">
  <button class="check ${done?'on':''}" data-act="toggleAsg" data-id="${esc(a.id)}" aria-label="${done?'Mark as not done':'Mark as completed'}">${ic('check')}</button>
  <div class="main"><div class="t" style="${done?'text-decoration:line-through;color:var(--muted)':''}">${esc(a.title)}</div>
   <div class="s"><span class="subj-dot" style="background:${sColor(a.subjectId)}"></span>${esc(sName(a.subjectId))}<span class="tag ${esc(a.priority||'Medium')}">${esc(a.priority||'Medium')}</span>${opt.status!==false?`<span>${esc(a.status||'Not Started')}</span>`:''}${d?`<span>${esc(F.dt(d))}</span>`:''}</div>
   ${!done&&(a.progress||0)>0?`<div class="bar" style="margin-top:8px;max-width:240px"><i style="width:${+a.progress||0}%;background:${sColor(a.subjectId)}"></i></div>`:''}</div>
  ${d&&!done?cdHTML(d):''}</div>`;
}
function bars7(){const days=studyByDay(7),mx=Math.max(60,...days.map(x=>x.m));
  return `<div class="cols">${days.map(x=>`<div class="c"><em>${x.m?F.mins(x.m):''}</em><i class="${x.ds===todayS()?'':'dim'}" style="height:${Math.round(x.m/mx*100)}%"></i><span>${esc(F.wd(x.d).slice(0,2))}</span></div>`).join('')}</div>
  <p class="small muted" style="margin-top:8px">${days.reduce((a,x)=>a+x.done,0)} assignments completed and ${F.mins(days.reduce((a,x)=>a+x.m,0))} studied in the last 7 days.</p>`}
function vHome(){
  const p=S.profile,now=new Date(),h=now.getHours(),first=(p.name||'').split(' ')[0];
  const today=occ(todayS()),cls=today.filter(o=>o.k==='class').length;
  const B=buckets(asgs()),wkEnd=addDays(sod(now),8);
  const dueWk=B.upcoming.filter(a=>a.due&&dueOf(a)<wkEnd).length,ex=upcomingExams();
  const parts=[];const nxc=nextClass();parts.push(cls?`${cls} class${cls>1?'es':''} today`+(nxc&&nxc.ds===todayS()?` (${nxc.live?'now':'next'}: ${sName(nxc.e.subjectId)} at ${F.t(nxc.e.start)})`:''):'no classes today');
  if(B.overdue.length)parts.push(`${B.overdue.length} overdue`);
  parts.push(dueWk?`${dueWk} deadline${dueWk>1?'s':''} this week`:'no deadlines this week');
  const sum=parts.join(', ').replace(/^./,c=>c.toUpperCase())+(ex[0]?`. Next exam: ${sName(ex[0].subjectId)} in ${dayDiff(now,parseD(ex[0].date))} day${dayDiff(now,parseD(ex[0].date))===1?'':'s'}.`:'.');
  const pend=B.overdue.sort(byDue).concat(B.upcoming.sort(byDue));
  const todayMin=all('sessions').filter(s=>s.date===todayS()).reduce((a,s)=>a+(+s.minutes||0),0),goal=+p.dailyGoal||120,st=streak();
  const inProg=pend.filter(a=>a.status&&a.status!=='Not Started').length,tot=asgs().length,pct=tot?Math.round(B.completed.length/tot*100):0;
  const att=attention();
  const recent=all('files').filter(f=>f.semesterId===cur()).sort((a,b)=>(b.uploadedAt||0)-(a.uploadedAt||0)).slice(0,4);
  return `<div class="hero">
   <div class="hello">${heroLines()}<div style="position:relative"><div class="date">${esc(F.long(now))}</div><h1>${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}${first?', '+esc(first):''}</h1><p class="sum">${esc(sum)}</p></div>
    <div class="qa"><button data-act="newAsg">${ic('tasks','s')} Assignment</button><button data-act="newNote">${ic('note','s')} Note</button><button data-act="uploadAny">${ic('upload','s')} Material</button><button data-act="newEvent">${ic('cal','s')} Event</button></div></div>
   <div class="card"><div class="card-h"><h2>Today's line</h2><a href="#schedule">Class schedule</a></div>${todayLine()}</div>
  </div>
  <div class="grid">
   <div class="card c7"><div class="card-h"><h2>Upcoming deadlines</h2><a href="#assignments">All assignments</a></div>
    ${pend.length?`<div class="list">${pend.slice(0,6).map(a=>asgRow(a)).join('')}</div>`:emptyBox('tasks','You are all caught up','No pending assignments. Add one when it is set.',`<button class="btn sm" data-act="newAsg">${ic('plus','s')} Add assignment</button>`)}</div>
   <div class="card c5"><div class="card-h"><h2>Upcoming exams</h2><a href="#exams">Exams</a></div>
    ${ex.length?`<div class="list">${ex.slice(0,4).map(e=>{const d=examDate(e);return `<div class="li" data-act="go" data-to="exam-${esc(e.id)}"><span class="subj-dot" style="background:${sColor(e.subjectId)}"></span><div class="main"><div class="t">${esc(e.title||sName(e.subjectId))}</div><div class="s">${esc(F.dt(d))}${e.venue?' · '+esc(e.venue):''}</div><div class="bar" style="margin-top:8px;max-width:200px"><i style="width:${examPrep(e)}%"></i></div></div>${cdHTML(d)}</div>`}).join('')}</div>`:emptyBox('exam','No exams scheduled','Add your exam dates to get countdowns and a revision checklist.',`<button class="btn sm" data-act="newExam">${ic('plus','s')} Add exam</button>`)}</div>
   <div class="card c4"><div class="card-h"><h2>Assignments</h2></div>
    <div class="g3"><div class="stat"><div class="big-n">${pend.length}</div><div class="l">Pending</div></div><div class="stat"><div class="big-n">${inProg}</div><div class="l">In progress</div></div><div class="stat"><div class="big-n">${B.completed.length}</div><div class="l">Completed</div></div></div>
    <div style="margin-top:14px" class="row"><span class="small muted grow">Semester completion</span><b class="small">${pct}%</b></div><div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div>
    ${B.overdue.length?`<p class="small" style="color:var(--bad);margin-top:10px;font-weight:650">${B.overdue.length} overdue. Open Assignments to catch up.</p>`:''}</div>
   <div class="card c4"><div class="card-h"><h2>Study progress</h2><a href="#study">Planner</a></div>
    <div class="row" style="gap:18px;flex-wrap:nowrap"><div class="ring" style="--p:${Math.min(100,Math.round(todayMin/goal*100))}"><div><b>${F.mins(todayMin)}</b><small>of ${F.mins(goal)}</small></div></div>
    <div><div class="row" style="gap:6px">${ic('fire')}<b style="font-size:20px">${st} day${st===1?'':'s'}</b></div><p class="small muted">study streak</p><button class="btn sm pri" style="margin-top:10px" data-act="go" data-to="study">${ic('play','s')} Start focus</button></div></div></div>
   <div class="card c4"><div class="card-h"><h2>This week</h2></div>${bars7()}</div>
   <div class="card c6"><div class="card-h"><h2>Needs attention</h2><a href="#subjects">Subjects</a></div>
    ${att.length?`<div class="list">${att.map(x=>`<div class="li" data-act="go" data-to="subject-${esc(x.s.id)}"><span class="subj-dot" style="background:${safeC(x.s.color)};width:12px;height:12px"></span><div class="main"><div class="t">${esc(x.s.name)}</div><div class="s">${esc(x.why.join(' · '))}</div></div>${ic('right','s')}</div>`).join('')}</div>`:emptyBox('spark','Every subject is on track','Subjects show up here when they have overdue work, an exam you have not prepared for, or low marks.')}</div>
   <div class="card c6"><div class="card-h"><h2>Recent materials</h2><a href="#files">All files</a></div>
    ${recent.length?`<div class="list">${recent.map(f=>`<div class="li" data-act="openFile" data-id="${esc(f.id)}"><span class="tag" style="background:${EXTC[f.ext]||'#3b414d'};color:#fff">${esc((f.ext||'file').toUpperCase())}</span><div class="main"><div class="t">${esc(f.name)}</div><div class="s">${esc(sName(f.subjectId))} · ${F.size(f.size)} · ${esc(F.date(new Date(f.uploadedAt)))}</div></div></div>`).join('')}</div>`:emptyBox('folder','No materials yet','Upload lecture slides and notes into each subject.',`<button class="btn sm" data-act="uploadAny">${ic('upload','s')} Upload</button>`)}</div>
  </div>`;
}

/* ---------- class schedule ---------- */
const DN3=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function classCard(e,ds,isToday){
  const nm=new Date().getHours()*60+new Date().getMinutes(),st=mins(e.start),en=mins(e.end)||st;
  const state=e.cancelled?'cancelled':isToday?(en<nm?'done':st<=nm?'now':''):'';
  const c=sColor(e.subjectId),s=subj(e.subjectId)||{};
  return `<div class="cls ${state}" style="--c:${c}" data-act="classMenu" data-id="${esc(e.id)}" data-ds="${ds}" tabindex="0">
   <div class="ct"><b>${esc(F.t(e.start))}</b><small>${esc(F.t(e.end))}</small></div>
   <div class="cb"><div class="row" style="gap:6px"><span class="tag" style="background:color-mix(in srgb,${c} 16%,transparent);color:var(--ink)">${esc(e.title||'Class')}</span>${state==='now'?'<span class="tag" style="background:var(--ac);color:var(--acInk)">Now</span>':''}${state==='cancelled'?'<span class="tag late">Cancelled</span>':''}</div>
    <h3>${esc(sName(e.subjectId))}</h3>
    <div class="cm">${e.location||s.room?`<span>${ic('map','s')}${esc(e.location||s.room)}</span>`:''}${e.lecturer||s.lecturer?`<span>${ic('user','s')}${esc(e.lecturer||s.lecturer)}</span>`:''}<span>${ic('clock','s')}${F.mins(Math.max(0,en-st))}</span></div></div></div>`;
}
function vSchedule(){
  const u=S.ui,today=todayS();if(!u.schDate)u.schDate=today;
  const all7=inSem('events').filter(e=>e.kind==='class');
  if(!all7.length)return `<div class="page-h"><div><h1>Class schedule</h1><p class="muted">Your weekly timetable, today's classes and what's next.</p></div></div><div class="card">${emptyBox('clock','No classes yet','Add each lecture, tutorial or lab once, pick the days it repeats, and it appears here every week with a reminder before it starts.',`<button class="btn pri sm" data-act="addClass">${ic('plus','s')} Add your first class</button>`)}</div>`;
  const ws=weekStart(parseD(u.schDate)),days=[...Array(7)].map((_,i)=>addDays(ws,i));
  const nx=nextClass();
  const weekMins=all7.reduce((a,e)=>a+(e.days||[]).length*Math.max(0,(mins(e.end)||0)-(mins(e.start)||0)),0);
  let body;
  if(u.schView==='week'){body=vScheduleGrid(days)}
  else{const L=classesOn(u.schDate);body=`<div class="stack">${L.length?L.map(e=>classCard(e,u.schDate,u.schDate===today)).join(''):`<div class="card">${emptyBox('sun','No classes on '+F.long(parseD(u.schDate)),'Enjoy the free day, or plan a study session.',`<button class="btn sm" data-act="newPlan" data-date="${u.schDate}">${ic('plus','s')} Plan study</button>`)}</div>`}</div>`}
  return `<div class="page-h"><div><h1>Class schedule</h1><p class="muted">${all7.length} class${all7.length===1?'':'es'} a week · ${F.mins(weekMins)} of classes · reminders ${notifPrefs().classes?(+notifPrefs().classLead||15)+' min before':'off'}</p></div><div class="row"><button class="btn" data-act="classRemind">${ic('bell','s')} Reminders</button><button class="btn pri" data-act="addClass">${ic('plus','s')} Add class</button></div></div>
  ${nx?`<div class="nextcls" style="--c:${sColor(nx.e.subjectId)}" data-act="classMenu" data-id="${esc(nx.e.id)}" data-ds="${nx.ds}"><div><div class="small" style="font-weight:700;opacity:.8">${nx.live?'Happening now':'Next class'}</div><h2 style="margin:4px 0">${esc(sName(nx.e.subjectId))} · ${esc(nx.e.title||'Class')}</h2><div>${esc(nx.ds===today?'Today':nx.ds===ymd(addDays(new Date(),1))?'Tomorrow':F.long(parseD(nx.ds)))}, ${esc(F.t(nx.e.start))}–${esc(F.t(nx.e.end))}${nx.e.location?' · '+esc(nx.e.location):''}</div></div>
   <div class="big">${(()=>{if(nx.live)return 'Now';const ms=parseD(nx.ds+'T'+nx.e.start)-new Date();const m=Math.round(ms/6e4);return m<60?m+' min':m<1440?Math.round(m/60)+' h':Math.round(m/1440)+' d'})()}</div></div>`:''}
  <div class="row" style="margin:16px 0 12px"><div class="seg"><button class="${u.schView!=='week'?'on':''}" data-act="setUi" data-k="schView" data-v="day">Day</button><button class="${u.schView==='week'?'on':''}" data-act="setUi" data-k="schView" data-v="week">Week</button></div><span class="grow"></span>
   <button class="icon-btn" data-act="schNav" data-n="-7" aria-label="Previous week">${ic('left')}</button><button class="btn sm" data-act="setUi" data-k="schDate" data-v="${today}">This week</button><button class="icon-btn" data-act="schNav" data-n="7" aria-label="Next week">${ic('right')}</button></div>
  ${u.schView!=='week'?`<div class="daypick">${days.map((d,i)=>{const ds=ymd(d),n=classesOn(ds).filter(e=>!e.cancelled).length;return `<button class="${ds===u.schDate?'on':''} ${ds===today?'td':''}" data-act="setUi" data-k="schDate" data-v="${ds}"><span>${DN3[i]}</span><b>${d.getDate()}</b><i>${n?n+' class'+(n>1?'es':''):'free'}</i></button>`}).join('')}</div>`:''}
  ${body}`;
}
function vScheduleGrid(days){
  return timeGrid(days.map(d=>{const ds=ymd(d);return {d,ds,o:classesOn(ds).filter(e=>!e.cancelled).map(e=>({k:'class',start:e.start,end:e.end,title:sName(e.subjectId)+(e.title?' · '+e.title:''),sub:e.location||'',color:sColor(e.subjectId),ref:['events',e.id]}))}}),false);
}

/* ---------- assignments ---------- */
function vAssignments(){
  const u=S.ui,list=asgs().filter(a=>!u.asgSubj||a.subjectId===u.asgSubj),B=buckets(list);
  let rows=B[u.asgTab]||B.all;
  const sorters={due:byDue,priority:(a,b)=>(PW[b.priority]||2)-(PW[a.priority]||2)||byDue(a,b),subject:(a,b)=>sName(a.subjectId).localeCompare(sName(b.subjectId))||byDue(a,b)};
  rows=rows.slice().sort(sorters[u.asgSort]||byDue);if(u.asgTab==='completed')rows.reverse();
  return `<div class="page-h"><div><h1>Assignments</h1><p class="muted">${B.upcoming.length} upcoming, ${B.overdue.length} overdue, ${B.completed.length} completed</p></div><button class="btn pri" data-act="newAsg">${ic('plus')} New assignment</button></div>
  <div class="row" style="margin-bottom:14px"><div class="seg">${[['all','All'],['upcoming','Upcoming'],['overdue','Overdue'],['completed','Completed']].map(([k,l])=>`<button class="${u.asgTab===k?'on':''}" data-act="setUi" data-k="asgTab" data-v="${k}">${l} <span class="muted count">${B[k].length}</span></button>`).join('')}</div>
   <span class="grow"></span><label class="row small muted" style="gap:6px">Sort<select data-ui="asgSort" style="width:auto;min-height:40px">${[['due','Due date'],['priority','Priority'],['subject','Subject']].map(([k,l])=>`<option value="${k}" ${u.asgSort===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
  <div class="chips" style="margin-bottom:14px"><button class="chip ${!u.asgSubj?'on':''}" data-act="setUi" data-k="asgSubj" data-v="">All subjects</button>${subjects().map(s=>`<button class="chip ${u.asgSubj===s.id?'on':''}" data-act="setUi" data-k="asgSubj" data-v="${esc(s.id)}"><span class="sw" style="background:${safeC(s.color)}"></span>${esc(s.name)}</button>`).join('')}</div>
  <div class="card">${rows.length?`<div class="list">${rows.map(a=>asgRow(a)).join('')}</div>`:emptyBox(u.asgTab==='overdue'?'check':'tasks',{all:'No assignments yet',upcoming:'Nothing upcoming',overdue:'Nothing overdue',completed:'Nothing completed yet'}[u.asgTab],u.asgTab==='overdue'?'Nice work, you are on time with everything.':'Add assignments as soon as they are set so reminders can do the remembering.',u.asgTab!=='overdue'?`<button class="btn sm" data-act="newAsg">${ic('plus','s')} New assignment</button>`:'')}</div>`;
}

/* ---------- subjects ---------- */
function vSubjects(){
  const L=subjects();
  return `<div class="page-h"><div><h1>Subjects</h1><p class="muted">Each subject is its own workspace for materials, notes, assignments, exams and grades.</p></div><button class="btn pri" data-act="newSubject">${ic('plus')} New subject</button></div>
  ${L.length?`<div class="subj-grid">${L.map(s=>{const A=asgs().filter(a=>a.subjectId===s.id),pend=A.filter(a=>!isDone(a)).length,f=all('files').filter(x=>x.subjectId===s.id).length,n=all('notes').filter(x=>x.subjectId===s.id).length,g=subjGrade(s);
    return `<div class="subj" style="--sc:${safeC(s.color)}" data-act="go" data-to="subject-${esc(s.id)}" tabindex="0"><div class="code">${esc(s.code||'')}${s.credits?' · '+esc(s.credits)+' credits':''}</div><h3>${esc(s.name)}</h3>
    <div class="meta"><span>${pend} pending</span><span>${f} file${f===1?'':'s'}</span><span>${n} note${n===1?'':'s'}</span>${g?`<span><b style="color:var(--ink)">${esc(g.letter)}</b>${g.pct!=null?' '+Math.round(g.pct)+'%':''}</span>`:''}</div>
    ${A.length?`<div class="bar" style="margin-top:12px"><i style="width:${Math.round(A.filter(isDone).length/A.length*100)}%;background:${safeC(s.color)}"></i></div>`:''}</div>`}).join('')}</div>`
  :`<div class="card">${emptyBox('book','No subjects yet','Create a subject for each module you take this semester.',`<button class="btn pri sm" data-act="newSubject">${ic('plus','s')} New subject</button>`)}</div>`}`;
}
function vSubject(){
  const s=subj(S.arg);if(!s)return `<div class="card">${emptyBox('book','Subject not found','It may have been deleted.',`<a class="btn sm" href="#subjects">Back to subjects</a>`)}</div>`;
  const t=S.ui.subjTab,c=safeC(s.color);
  const tabs=[['overview','Overview'],['materials','Materials'],['notes','Notes'],['assignments','Assignments'],['exams','Exams'],['grades','Grades']];
  let body='';
  if(t==='materials')body=drive(s.id);
  else if(t==='notes')body=notesPane(s.id);
  else if(t==='assignments'){const A=asgs().filter(a=>a.subjectId===s.id),B=buckets(A);body=`<div class="row" style="margin-bottom:12px"><p class="muted grow">${B.upcoming.length} upcoming · ${B.overdue.length} overdue · ${B.completed.length} completed</p><button class="btn pri sm" data-act="newAsg" data-sid="${esc(s.id)}">${ic('plus','s')} Assignment</button></div><div class="card">${A.length?`<div class="list">${B.overdue.sort(byDue).concat(B.upcoming.sort(byDue),B.completed).map(a=>asgRow(a)).join('')}</div>`:emptyBox('tasks','No assignments for this subject','')}</div>`}
  else if(t==='exams'){const E=inSem('exams').filter(e=>e.subjectId===s.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''));body=`<div class="row" style="margin-bottom:12px"><span class="grow"></span><button class="btn pri sm" data-act="newExam" data-sid="${esc(s.id)}">${ic('plus','s')} Exam</button></div>${E.length?`<div class="stack">${E.map(examCard).join('')}</div>`:`<div class="card">${emptyBox('exam','No exams for this subject','')}</div>`}`}
  else if(t==='grades')body=subjGradesPane(s);
  else body=subjOverview(s);
  return `<div class="subj-head" style="--sc:${c};background:${c}"><div class="row" style="align-items:flex-start"><div class="grow"><div style="font-weight:700;opacity:.85">${esc(s.code||'Subject')}${s.credits?' · '+esc(s.credits)+' credits':''}</div><h1 style="margin:4px 0 6px">${esc(s.name)}</h1><p class="muted">${[s.lecturer,s.room].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</p></div>
   <div class="row"><button class="btn sm" data-act="editSubject" data-id="${esc(s.id)}">${ic('edit','s')} Edit</button></div></div></div>
  <div class="tabs2" role="tablist">${tabs.map(([k,l])=>`<button class="${t===k?'on':''}" data-act="setUi" data-k="subjTab" data-v="${k}" role="tab">${l}</button>`).join('')}</div>${body}`;
}
function subjOverview(s){
  const A=asgs().filter(a=>a.subjectId===s.id),pend=A.filter(a=>!isDone(a)).sort(byDue),g=subjGrade(s);
  const cls=all('events').filter(e=>e.kind==='class'&&e.subjectId===s.id);
  const DN=['','Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const pins=all('notes').filter(n=>n.subjectId===s.id&&n.pinned);
  const files=all('files').filter(f=>f.subjectId===s.id);
  const wk=minutesFor(s.id,ymd(addDays(new Date(),-6)));
  return `<div class="g3" style="margin-bottom:16px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">
   <div class="stat"><div class="big-n">${pend.length}</div><div class="l">Pending tasks</div></div>
   <div class="stat"><div class="big-n">${files.length}</div><div class="l">Materials</div></div>
   <div class="stat"><div class="big-n">${g?esc(g.letter):'–'}</div><div class="l">${g&&g.pct!=null?Math.round(g.pct)+'% so far':'Current grade'}</div></div>
   <div class="stat"><div class="big-n">${F.mins(wk)}</div><div class="l">Studied this week</div></div></div>
  <div class="grid">
   <div class="card c7"><div class="card-h"><h2>Next deadlines</h2><button class="lnk" data-act="newAsg" data-sid="${esc(s.id)}">Add</button></div>${pend.length?`<div class="list">${pend.slice(0,5).map(a=>asgRow(a)).join('')}</div>`:emptyBox('check','No pending work','')}</div>
   <div class="card c5"><div class="card-h"><h2>Classes</h2><button class="lnk" data-act="addClass" data-sid="${esc(s.id)}">Add</button></div>${cls.length?`<div class="list">${cls.map(e=>`<div class="li" data-act="editEvent" data-id="${esc(e.id)}"><div class="main"><div class="t">${esc(e.title||'Class')}</div><div class="s">${(e.days||[]).map(d=>DN[d]).join(', ')} · ${esc(F.t(e.start))}–${esc(F.t(e.end))}${e.location?' · '+esc(e.location):''}</div></div></div>`).join('')}</div>`:emptyBox('cal','No classes yet','Add lectures, tutorials and labs to build your timetable.')}</div>
   <div class="card c12"><div class="card-h"><h2>Pinned notes</h2><button class="lnk" data-act="newNote" data-sid="${esc(s.id)}">New note</button></div>${pins.length?`<div class="subj-grid">${pins.map(noteCard).join('')}</div>`:emptyBox('pin','Nothing pinned','Pin key notes, formulas and summaries to keep them here.')}</div>
  </div>`;
}
function noteCard(n){return `<div class="note ${n.pinned?'pin':''} ${n.kind==='formula'?'formula':''}" data-act="openNote" data-id="${esc(n.id)}"><div class="row" style="gap:6px"><span class="tag">${esc({note:'Note',summary:'Revision summary',formula:'Formulas'}[n.kind]||'Note')}</span>${n.chapter?`<span class="tag">${esc(n.chapter)}</span>`:''}<span class="grow"></span>${n.pinned?ic('pin','s'):''}</div><h3 style="margin-top:10px">${esc(n.title||'Untitled')}</h3><div class="ex">${esc((n.body||'').slice(0,240))}</div><div class="small muted" style="margin-top:8px">Edited ${esc(F.date(new Date(n.updatedAt||n.createdAt)))}</div></div>`}
function notesPane(sid){
  const q=(S.ui.noteQ||'').toLowerCase(),k=S.ui.noteKind||'';
  let N=all('notes').filter(n=>n.subjectId===sid&&(!k||n.kind===k)&&(!q||(n.title+' '+n.body+' '+(n.chapter||'')).toLowerCase().includes(q)));
  N.sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(a.chapter||'~').localeCompare(b.chapter||'~')||(b.updatedAt-a.updatedAt));
  const groups={};N.forEach(n=>{const g=n.pinned?'Pinned':(n.chapter||'No chapter');(groups[g]=groups[g]||[]).push(n)});
  return `<div class="row" style="margin-bottom:14px"><div class="srch grow" style="min-width:200px">${ic('search','s')}<input type="search" id="noteQ" data-ui="noteQ" placeholder="Search notes" value="${esc(S.ui.noteQ||'')}"></div>
   <div class="seg">${[['','All'],['note','Notes'],['summary','Summaries'],['formula','Formulas']].map(([v,l])=>`<button class="${k===v?'on':''}" data-act="setUi" data-k="noteKind" data-v="${v}">${l}</button>`).join('')}</div>
   <button class="btn pri" data-act="newNote" data-sid="${esc(sid)}">${ic('plus','s')} New note</button></div>
  ${N.length?Object.entries(groups).map(([g,L])=>`<h3 class="muted" style="margin:18px 0 10px">${esc(g)}</h3><div class="subj-grid">${L.map(noteCard).join('')}</div>`).join(''):`<div class="card">${emptyBox('note',q?'No matching notes':'No notes yet','Create notes by chapter, revision summaries and formula sheets.')}</div>`}`;
}
function subjGradesPane(s){
  const M=marksOf(s.id).concat(all('marks').filter(m=>m.subjectId===s.id&&!(+m.outOf>0))),g=subjGrade(s),W=M.reduce((a,m)=>a+(+m.weight||0),0);
  return `<div class="grid"><div class="card c4"><h2>Current standing</h2><div class="big-n" style="margin:14px 0 4px;font-size:46px">${g?esc(g.letter):'–'}</div><p class="muted">${g&&g.pct!=null?Math.round(g.pct*10)/10+'% weighted average':'No marks yet'}${g?' · '+g.points.toFixed(2)+' grade points':''}</p>
   ${g&&g.final?'<p class="small" style="margin-top:6px">Final grade set manually.</p>':''}<p class="small muted" style="margin-top:10px">${W?'Weights entered: '+W+'%':'Add weights (for example 20% for a test) for a weighted average.'}</p>
   <button class="btn sm" style="margin-top:12px" data-act="editSubject" data-id="${esc(s.id)}">Set credits or final grade</button></div>
  <div class="card c8"><div class="card-h"><h2>Marks</h2><button class="btn pri sm" data-act="newMark" data-sid="${esc(s.id)}">${ic('plus','s')} Add mark</button></div>
   ${M.length?`<table class="gtable"><thead><tr><th>Assessment</th><th class="num">Score</th><th class="num">%</th><th class="num">Weight</th></tr></thead><tbody>${M.map(m=>`<tr data-act="editMark" data-id="${esc(m.id)}" style="cursor:pointer"><td>${esc(m.title)}<div class="small muted">${esc(m.category||'')}</div></td><td class="num">${esc(m.score)}/${esc(m.outOf)}</td><td class="num">${+m.outOf?Math.round(m.score/m.outOf*1000)/10+'%':'–'}</td><td class="num">${m.weight?esc(m.weight)+'%':'–'}</td></tr>`).join('')}</tbody></table>`:emptyBox('chart','No marks yet','Add quiz, assignment and exam results to track your grade.')}</div></div>`;
}

/* ---------- files (drive) ---------- */
function fileTile(f){const ext=f.ext||extOf(f.name);return `<div class="fi" data-act="openFile" data-id="${esc(f.id)}" tabindex="0"><div class="th">${isImg(f)&&ext!=='svg'?(f.local?`<img data-lid="${esc(f.id)}" alt="">`:`<img loading="lazy" src="${blobUrl(f)}" alt="">`):`<span class="ext" style="background:${EXTC[ext]||'#3b414d'}">${esc((ext||'file').toUpperCase())}</span>`}</div><div class="nm">${esc(f.name)}</div><div class="sz">${F.size(f.size)} · ${esc(F.dateY(new Date(f.uploadedAt||f.createdAt)))}</div><button class="icon-btn more" data-act="fileMenu" data-id="${esc(f.id)}" aria-label="File options">${ic('more','s')}</button></div>`}
function drive(sid){
  let fid=S.ui.folder;const cf=get('folders',fid);if(!cf||(cf.subjectId||null)!==(sid||null))fid=null;
  const q=(S.ui.fileQ||'').toLowerCase();
  const folders=q?[]:all('folders').filter(f=>(f.subjectId||null)===(sid||null)&&(f.parentId||null)===fid).sort((a,b)=>a.name.localeCompare(b.name));
  const files=all('files').filter(f=>(f.subjectId||null)===(sid||null)&&(q?f.name.toLowerCase().includes(q):(f.folderId||null)===fid)).sort((a,b)=>(b.uploadedAt||0)-(a.uploadedAt||0));
  const path=fid?folderPath(fid):[];
  return `<div class="row" style="margin-bottom:12px"><div class="srch grow" style="min-width:200px">${ic('search','s')}<input type="search" id="fileQ" data-ui="fileQ" placeholder="Search materials" value="${esc(S.ui.fileQ||'')}"></div>
   <button class="btn" data-act="newFolder" data-sid="${esc(sid||'')}" data-fid="${esc(fid||'')}">${ic('folder','s')} New folder</button>
   ${S.assetsOk?`<label class="btn pri">${ic('upload','s')} Upload<input type="file" multiple hidden data-upload data-sid="${esc(sid||'')}" data-fid="${esc(fid||'')}" accept="${ACCEPT}"></label>`:''}</div>
  ${q?`<p class="muted small" style="margin-bottom:10px">${files.length} result${files.length===1?'':'s'} for "${esc(S.ui.fileQ)}"</p>`:`<div class="crumbs"><button data-act="setFolder" data-v="">${esc(sid?sName(sid):'General')}</button>${path.map(p=>`${ic('right','s')}<button data-act="setFolder" data-v="${esc(p.id)}">${esc(p.name)}</button>`).join('')}${fid?`<span class="grow"></span><button data-act="folderMenu" data-id="${esc(fid)}">${ic('more','s')} Folder</button>`:''}</div>`}
  ${folders.length||files.length?`<div class="fgrid">${folders.map(f=>{const n=all('files').filter(x=>x.folderId===f.id).length+all('folders').filter(x=>x.parentId===f.id).length;return `<div class="fi folder" data-act="setFolder" data-v="${esc(f.id)}" tabindex="0"><div class="th">${ic('folder','l')}</div><div class="nm">${esc(f.name)}</div><div class="sz">${n} item${n===1?'':'s'}</div><button class="icon-btn more" data-act="folderMenu" data-id="${esc(f.id)}" aria-label="Folder options">${ic('more','s')}</button></div>`}).join('')}${files.map(fileTile).join('')}</div>`:''}
  ${S.assetsOk&&!q?`<div class="drop" data-drop data-sid="${esc(sid||'')}" data-fid="${esc(fid||'')}" style="margin-top:14px">${ic('upload')}<div style="margin-top:6px"><b>Drop files here</b> or use Upload. ${S.mode==='local'?'Any file type, saved on this device.':'PDFs, images, videos and text files up to 20 MB.'}</div><div class="small" style="margin-top:4px">Tip: make folders like "Week 1" or "Chapter 3" to organise lecture materials.</div></div>`:''}
  ${!S.assetsOk?`<div class="banner warn" style="margin-top:14px">${ic('alert')}<span>Uploading is available to the owner of this CampusOS app when signed in on claude.ai.</span></div>`:''}`;
}
function vFiles(){
  const sid=S.ui.filesSubj,F2=all('files'),u=S.usage;
  if(sid!==''&&sid!=null)return `<div class="page-h"><div><button class="lnk" data-act="setUi" data-k="filesSubj" data-v="">${ic('left','s')} All folders</button><h1 style="margin-top:6px">${esc(sid==='general'?'General':sName(sid))}</h1></div></div>${drive(sid==='general'?null:sid)}`;
  const q=(S.ui.fileQ||'').toLowerCase(),res=q?F2.filter(f=>f.name.toLowerCase().includes(q)):[];
  const used=u?u.bytes:F2.reduce((a,f)=>a+(+f.size||0),0),max=u&&u.maxBytes;
  const groups=subjects().map(s=>({id:s.id,name:s.name,color:safeC(s.color),files:F2.filter(f=>f.subjectId===s.id)}));
  groups.push({id:'general',name:'General',color:'#8a94a6',files:F2.filter(f=>!f.subjectId)});
  const bySub=groups.filter(g=>g.files.length).map(g=>({...g,b:g.files.reduce((a,f)=>a+(+f.size||0),0)}));const tot=bySub.reduce((a,g)=>a+g.b,0)||1;
  return `<div class="page-h"><div><h1>Files</h1><p class="muted">All your academic files, organised by subject.</p></div>${S.assetsOk?`<label class="btn pri">${ic('upload','s')} Upload<input type="file" multiple hidden data-upload data-sid="" data-fid="" data-pick="1" accept="${ACCEPT}"></label>`:''}</div>
  <div class="card" style="margin-bottom:16px"><div class="row"><h2 class="grow">Storage</h2><b>${F.size(used)}</b>${max?`<span class="muted">of ${F.size(max)}</span>`:''}</div>
   <div class="meter" style="margin:12px 0 10px">${bySub.map(g=>`<i style="width:${(g.b/(max||tot))*100}%;background:${g.color}" title="${esc(g.name)}"></i>`).join('')}</div>
   <div class="chips small">${bySub.map(g=>`<span class="row" style="gap:6px"><span class="sw" style="background:${g.color}"></span>${esc(g.name)} ${F.size(g.b)}</span>`).join('')||'<span class="muted">No files yet</span>'}</div>
   ${u?`<p class="small muted" style="margin-top:10px">${u.files} of ${u.maxFiles} files used. Files are stored privately with your CampusOS app and open on any device where you are signed in.</p>`:''}</div>
  <div class="srch" style="margin-bottom:16px">${ic('search','s')}<input type="search" id="fileQ" data-ui="fileQ" placeholder="Search all files" value="${esc(S.ui.fileQ||'')}"></div>
  ${q?(res.length?`<div class="fgrid">${res.map(fileTile).join('')}</div>`:`<div class="card">${emptyBox('search','No files match','Try a shorter word.')}</div>`):
  `<div class="fgrid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${groups.map(g=>`<div class="fi folder" data-act="setUi" data-k="filesSubj" data-v="${esc(g.id)}" tabindex="0"><div class="th" style="color:${g.color};background:color-mix(in srgb,${g.color} 12%,var(--panel))">${ic('folder','l')}</div><div class="nm">${esc(g.name)}</div><div class="sz">${g.files.length} file${g.files.length===1?'':'s'} · ${F.size(g.files.reduce((a,f)=>a+(+f.size||0),0))}</div></div>`).join('')}</div>
   <div class="card" style="margin-top:16px"><div class="card-h"><h2>Recently uploaded</h2></div>${F2.length?`<div class="list">${F2.slice().sort((a,b)=>(b.uploadedAt||0)-(a.uploadedAt||0)).slice(0,8).map(f=>`<div class="li" data-act="openFile" data-id="${esc(f.id)}"><span class="tag" style="background:${EXTC[f.ext]||'#3b414d'};color:#fff">${esc((f.ext||'file').toUpperCase())}</span><div class="main"><div class="t">${esc(f.name)}</div><div class="s">${esc(sName(f.subjectId))}${f.folderId&&get('folders',f.folderId)?' / '+esc(get('folders',f.folderId).name):''} · ${F.size(f.size)} · ${esc(F.dateY(new Date(f.uploadedAt)))}</div></div><button class="icon-btn" data-act="fileMenu" data-id="${esc(f.id)}" aria-label="File options">${ic('more','s')}</button></div>`).join('')}</div>`:emptyBox('upload','No files yet','Upload lecture slides, PDFs, images and notes.')}</div>`}`;
}

/* ---------- calendar ---------- */
function calItem(o){return `<div class="li" data-act="openRef" data-t="${o.ref[0]}" data-id="${esc(o.ref[1])}"><span class="subj-dot" style="background:${safeC(o.color)};width:12px;height:12px"></span><div class="main"><div class="t" style="${o.done?'text-decoration:line-through;color:var(--muted)':''}">${esc(o.title)}</div><div class="s">${o.start?esc(F.t(o.start))+(o.end&&o.k!=='due'?'–'+esc(F.t(o.end)):''):'All day'}${o.sub?' · '+esc(o.sub):''}</div></div><span class="tag">${{class:'Class',exam:'Exam',due:'Deadline',study:'Study',event:'Event'}[o.k]}</span></div>`}
function vCalendar(){
  const u=S.ui;if(!u.calDate)u.calDate=todayS();const d=parseD(u.calDate),v=u.calView;
  let title=F.month(d),body='';
  if(v==='month'){
    const first=new Date(d.getFullYear(),d.getMonth(),1),start=weekStart(first),cells=[];
    for(let i=0;i<42;i++){const x=addDays(start,i);if(i>=35&&x.getMonth()!==d.getMonth())break;cells.push(x)}
    body=`<div class="month">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(x=>{const ds=ymd(x),o=occ(ds);
      return `<div class="d ${x.getMonth()!==d.getMonth()?'out':''} ${ds===todayS()?'today':''} ${ds===u.calDate?'sel':''}" data-act="setUi" data-k="calDate" data-v="${ds}"><span class="n">${x.getDate()}</span>${o.slice(0,3).map(e=>`<div class="ev" style="--c:${safeC(e.color)}">${e.start&&e.k!=='due'?esc(F.t(e.start))+' ':''}${esc(e.title)}</div>`).join('')}${o.length>3?`<div class="more">+${o.length-3} more</div>`:''}<div class="dots">${o.slice(0,4).map(e=>`<i style="--c:${safeC(e.color)}"></i>`).join('')}</div></div>`}).join('')}</div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h2>${esc(F.long(d))}</h2><button class="lnk" data-act="newEvent" data-date="${u.calDate}">Add event</button></div>${occ(u.calDate).length?`<div class="list">${occ(u.calDate).map(calItem).join('')}</div>`:emptyBox('cal','Nothing on this day','')}</div>`;
  }else if(v==='week'||v==='day'){
    const days=v==='week'?[...Array(7)].map((_,i)=>addDays(weekStart(d),i)):[d];
    if(v==='week'){const a=days[0],b=days[6];title=a.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' – '+b.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}else title=F.long(d);
    body=timeGrid(days.map(x=>({d:x,ds:ymd(x),o:occ(ymd(x))})),v==='day');
    if(v==='day'){const o=occ(u.calDate);body+=`<div class="card" style="margin-top:16px"><div class="card-h"><h2>Agenda</h2></div>${o.length?`<div class="list">${o.map(calItem).join('')}</div>`:emptyBox('cal','Nothing on this day','')}</div>`}
  }else{
    title='Weekly timetable';
    const cls=inSem('events').filter(e=>e.kind==='class');
    const days=[1,2,3,4,5,6,7].map(n=>{const o=[];cls.forEach(e=>{if((e.days||[]).includes(n))o.push({k:'class',start:e.start,end:e.end,title:sName(e.subjectId)+(e.title?' · '+e.title:''),sub:e.location,color:sColor(e.subjectId),ref:['events',e.id]})});return {label:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][n-1],o}});
    const hasWkd=days.slice(5).some(x=>x.o.length);
    body=cls.length?timeGrid(hasWkd?days:days.slice(0,5),false,true):`<div class="card">${emptyBox('cal','No classes yet','Add each lecture, tutorial or lab once and pick the days it repeats.',`<button class="btn pri sm" data-act="addClass">${ic('plus','s')} Add a class</button>`)}</div>`;
  }
  return `<div class="cal-h"><div class="seg">${[['month','Month'],['week','Week'],['day','Day'],['tt','Timetable']].map(([k,l])=>`<button class="${v===k?'on':''}" data-act="setUi" data-k="calView" data-v="${k}">${l}</button>`).join('')}</div>
   ${v!=='tt'?`<button class="icon-btn" data-act="calNav" data-n="-1" aria-label="Previous">${ic('left')}</button><button class="icon-btn" data-act="calNav" data-n="1" aria-label="Next">${ic('right')}</button><button class="btn sm" data-act="setUi" data-k="calDate" data-v="${todayS()}">Today</button>`:''}
   <span class="ttl">${esc(title)}</span><span class="grow"></span>
   <button class="btn sm" data-act="addClass">${ic('plus','s')} Class</button><button class="btn pri sm" data-act="newEvent" data-date="${u.calDate}">${ic('plus','s')} Event</button></div>${body}`;
}
function timeGrid(cols,one,tt){
  let H0=7,H1=22;cols.forEach(c=>c.o.forEach(o=>{if(o.start){H0=Math.min(H0,Math.floor(mins(o.start)/60));if(o.end)H1=Math.max(H1,Math.ceil(mins(o.end)/60))}}));
  const PX=48,hrs=[];for(let h=H0;h<H1;h++)hrs.push(h);const nowD=new Date(),nm=nowD.getHours()*60+nowD.getMinutes();
  const hd=c=>tt?`<div class="wh">${c.label}</div>`:`<div class="wh ${c.ds===todayS()?'today':''}">${esc(F.wd(c.d))}<b>${c.d.getDate()}</b></div>`;
  return `<div class="wscroll"><div class="week ${one?'one':''}" style="${tt?`grid-template-columns:48px repeat(${cols.length},minmax(0,1fr))`:''}"><div class="wh" style="border-left:0"></div>${cols.map(hd).join('')}
   ${tt?'':`<div class="ad" style="border-left:0;font-size:11px;color:var(--muted);padding-top:6px;text-align:right">all day</div>${cols.map(c=>`<div class="ad">${c.o.filter(o=>!o.start||o.k==='due').map(o=>`<div style="--c:${safeC(o.color)}" data-act="openRef" data-t="${o.ref[0]}" data-id="${esc(o.ref[1])}">${esc(o.title)}</div>`).join('')}</div>`).join('')}`}
   <div class="hrs">${hrs.map(h=>{const x=new Date();x.setHours(h,0);return `<div class="hr">${esc(x.toLocaleTimeString(undefined,{hour:'numeric'}))}</div>`}).join('')}</div>
   ${cols.map(c=>`<div class="col" style="height:${hrs.length*PX}px">${c.o.filter(o=>o.start&&o.k!=='due').map(o=>{const s=mins(o.start),e=Math.max(mins(o.end)||s+60,s+30);return `<div class="blk" style="--c:${safeC(o.color)};top:${(s-H0*60)/60*PX}px;height:${(e-s)/60*PX-2}px" data-act="openRef" data-t="${o.ref[0]}" data-id="${esc(o.ref[1])}">${esc(o.title)}<small>${esc(F.t(o.start))}${o.sub?' · '+esc(o.sub):''}</small></div>`}).join('')}${!tt&&c.ds===todayS()&&nm>=H0*60&&nm<=H1*60?`<div class="nowl" style="top:${(nm-H0*60)/60*PX}px"></div>`:''}</div>`).join('')}
  </div></div>`;
}

/* ---------- exams ---------- */
function examCard(e){const d=e.date?examDate(e):null,past=d&&sod(d)<sod(new Date()),dd=d?dayDiff(new Date(),d):null,p=examPrep(e);
  return `<div class="card exam" style="--sc:${sColor(e.subjectId)}" data-act="go" data-to="exam-${esc(e.id)}"><div class="daysbig" style="${past?'background:var(--panel);color:var(--muted)':''}">${d?(past?`<div><b>${ic('check')}</b><small>done</small></div>`:`<div><b>${dd}</b><small>${dd===1?'day':'days'}</small></div>`):'<div><b>?</b><small>date</small></div>'}</div>
  <div><div class="small" style="font-weight:700;color:${sColor(e.subjectId)}">${esc(sName(e.subjectId))}</div><h3 style="font-size:18px;margin:2px 0 4px">${esc(e.title||'Exam')}</h3><p class="small muted">${d?esc(F.long(d))+(e.time?', '+esc(F.t(e.time)):''):'No date set'}${e.venue?' · '+esc(e.venue):''}${e.duration?' · '+F.mins(e.duration):''}</p>
  <p class="small muted" style="margin-top:4px">${(e.topics||[]).filter(t=>t.done).length} of ${(e.topics||[]).length} topics revised${e.score!=null&&e.score!==''?' · scored '+esc(e.score)+'/'+esc(e.outOf||100):''}</p></div>
  <div class="ring sm" style="--p:${p}"><div><b>${p}%</b><small>ready</small></div></div></div>`}
function vExams(){
  const E=inSem('exams'),now=sod(new Date()),up=E.filter(e=>!e.date||parseD(e.date)>=now).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')),past=E.filter(e=>e.date&&parseD(e.date)<now).sort((a,b)=>b.date.localeCompare(a.date));
  const L=S.ui.examTab==='past'?past:up;
  return `<div class="page-h"><div><h1>Exams</h1><p class="muted">Countdowns, revision topics and a preparation checklist for every exam.</p></div><button class="btn pri" data-act="newExam">${ic('plus')} New exam</button></div>
  <div class="seg" style="margin-bottom:16px"><button class="${S.ui.examTab!=='past'?'on':''}" data-act="setUi" data-k="examTab" data-v="upcoming">Upcoming ${up.length}</button><button class="${S.ui.examTab==='past'?'on':''}" data-act="setUi" data-k="examTab" data-v="past">Past ${past.length}</button></div>
  ${L.length?`<div class="stack">${L.map(examCard).join('')}</div>`:`<div class="card">${emptyBox('exam',S.ui.examTab==='past'?'No past exams':'No upcoming exams','Add exams with their date, then list the topics you need to revise.',`<button class="btn pri sm" data-act="newExam">${ic('plus','s')} New exam</button>`)}</div>`}`;
}
function vExam(){
  const e=get('exams',S.arg);if(!e)return `<div class="card">${emptyBox('exam','Exam not found','',`<a class="btn sm" href="#exams">Back to exams</a>`)}</div>`;
  const d=e.date?examDate(e):null,c=sColor(e.subjectId),p=examPrep(e),T=e.topics||[],C=e.checklist||[];
  const plans=all('plans').filter(x=>x.examId===e.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const chk=(list,k)=>list.map(x=>`<div class="li" style="cursor:default"><button class="check ${x.done?'on':''}" data-act="examChk" data-id="${esc(e.id)}" data-k="${k}" data-i="${esc(x.id)}" aria-label="Toggle">${ic('check')}</button><div class="main"><div class="t" style="${x.done?'text-decoration:line-through;color:var(--muted)':''}">${esc(x.text)}</div></div><button class="icon-btn" data-act="examDelItem" data-id="${esc(e.id)}" data-k="${k}" data-i="${esc(x.id)}" aria-label="Remove">${ic('x','s')}</button></div>`).join('');
  return `<div class="subj-head" style="background:${c}"><div class="row" style="align-items:flex-start"><div class="grow"><div style="font-weight:700;opacity:.85">${esc(sName(e.subjectId))}</div><h1 style="margin:4px 0 6px">${esc(e.title||'Exam')}</h1><p class="muted">${d?esc(F.long(d))+(e.time?', '+esc(F.t(e.time)):''):'No date yet'}${e.venue?' · '+esc(e.venue):''}${e.duration?' · '+F.mins(e.duration):''}</p></div>
   <div style="text-align:right">${d?`<div style="font-size:44px;font-weight:800;line-height:1">${Math.max(0,dayDiff(new Date(),d))}</div><div class="muted">days to go</div>`:''}</div></div>
   <div class="row" style="margin-top:14px"><div class="bar grow" style="background:rgba(255,255,255,.25)"><i style="width:${p}%;background:#fff"></i></div><b>${p}% prepared</b><button class="btn sm" data-act="editExam" data-id="${esc(e.id)}">${ic('edit','s')} Edit</button></div></div>
  <div class="grid">
   <div class="card c6"><div class="card-h"><h2>Topics to revise</h2><span class="muted small">${T.filter(x=>x.done).length}/${T.length} revised</span></div>
    <form data-form="examAdd" data-id="${esc(e.id)}" data-k="topics" class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input type="text" name="text" placeholder="Add a topic, e.g. Chapter 4: Bernoulli" required><button class="btn" aria-label="Add topic">${ic('plus','s')}</button></form>
    ${T.length?`<div class="list">${chk(T,'topics')}</div>`:emptyBox('list','No topics yet','List every topic in the syllabus and tick them off as you revise.')}</div>
   <div class="card c6"><div class="card-h"><h2>Preparation checklist</h2><span class="muted small">${C.filter(x=>x.done).length}/${C.length} done</span></div>
    <form data-form="examAdd" data-id="${esc(e.id)}" data-k="checklist" class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input type="text" name="text" placeholder="Add a step" required><button class="btn" aria-label="Add step">${ic('plus','s')}</button></form>
    ${C.length?`<div class="list">${chk(C,'checklist')}</div>`:emptyBox('check','Empty checklist','')}</div>
   <div class="card c12"><div class="card-h"><h2>Revision schedule</h2><div class="row"><button class="btn sm" data-act="autoPlan" data-id="${esc(e.id)}">${ic('spark','s')} Plan my revision</button><button class="btn sm" data-act="newPlan" data-exam="${esc(e.id)}">${ic('plus','s')} Session</button></div></div>
    ${plans.length?`<div class="list">${plans.map(pl=>planRow(pl)).join('')}</div>`:emptyBox('timer','No revision sessions yet','"Plan my revision" spreads your unrevised topics over the days before the exam and adds them to your study planner.')}</div>
   <div class="card c12"><div class="card-h"><h2>Result</h2></div><form data-form="examScore" data-id="${esc(e.id)}" class="row"><label class="f grow" style="margin:0"><span>Score</span><input type="number" step="any" name="score" value="${esc(e.score==null?'':e.score)}"></label><label class="f grow" style="margin:0"><span>Out of</span><input type="number" step="any" name="outOf" value="${esc(e.outOf||100)}"></label><label class="f grow" style="margin:0"><span>Weight in final grade (%)</span><input type="number" step="any" name="weight" value="${esc(e.weight||'')}"></label><button class="btn pri" style="align-self:flex-end">Save result</button></form><p class="small muted" style="margin-top:8px">Saving a result adds it to this subject's marks and your GPA.</p></div>
  </div>`;
}
function planRow(pl){return `<div class="li" data-act="editPlan" data-id="${esc(pl.id)}"><button class="check ${pl.done?'on':''}" data-act="togglePlan" data-id="${esc(pl.id)}" aria-label="Mark done">${ic('check')}</button><span class="subj-dot" style="background:${sColor(pl.subjectId)}"></span><div class="main"><div class="t" style="${pl.done?'text-decoration:line-through;color:var(--muted)':''}">${esc(pl.title||sName(pl.subjectId))}</div><div class="s">${esc(F.date(parseD(pl.date)))}${pl.start?' · '+esc(F.t(pl.start)):''} · ${F.mins(pl.minutes)} · ${esc(sName(pl.subjectId))}</div></div></div>`}

/* ---------- study ---------- */
function vStudy(){
  const p=S.profile,goal=+p.dailyGoal||120,today=todayS(),ses=all('sessions'),tm=ses.filter(s=>s.date===today).reduce((a,s)=>a+(+s.minutes||0),0),st=streak();
  const days=new Set(ses.map(s=>s.date)),last14=[...Array(14)].map((_,i)=>ymd(addDays(new Date(),i-13)));
  const wkStart=ymd(weekStart(new Date())),wk=ses.filter(s=>s.date>=wkStart),wkM=wk.reduce((a,s)=>a+(+s.minutes||0),0);
  const bySub=subjects().map(s=>({s,m:wk.filter(x=>x.subjectId===s.id).reduce((a,x)=>a+(+x.minutes||0),0)})).filter(x=>x.m).sort((a,b)=>b.m-a.m),mx=Math.max(1,...bySub.map(x=>x.m));
  const tmr=timerState(),u=S.ui;if(!u.planDate)u.planDate=today;
  const pd=parseD(u.planDate);let planner;
  if(u.studyView==='week'){const ws=weekStart(pd);planner=`<div class="g3" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${[...Array(7)].map((_,i)=>{const x=addDays(ws,i),ds=ymd(x),L=all('plans').filter(pl=>pl.date===ds).sort((a,b)=>(a.start||'').localeCompare(b.start||''));return `<div class="stat" style="${ds===today?'box-shadow:inset 0 0 0 2px var(--ac)':''}"><div class="row"><b class="grow">${esc(F.date(x))}</b><button class="icon-btn" style="width:32px;height:32px" data-act="newPlan" data-date="${ds}" aria-label="Add session">${ic('plus','s')}</button></div>${L.map(pl=>`<div class="small" style="margin-top:6px;cursor:pointer;${pl.done?'text-decoration:line-through;opacity:.6':''}" data-act="editPlan" data-id="${esc(pl.id)}"><span class="subj-dot" style="background:${sColor(pl.subjectId)};width:8px;height:8px"></span> ${pl.start?esc(F.t(pl.start))+' ':''}${esc(pl.title||sName(pl.subjectId))}</div>`).join('')||'<div class="small muted" style="margin-top:6px">Free</div>'}</div>`}).join('')}</div>`}
  else{const L=all('plans').filter(pl=>pl.date===u.planDate).sort((a,b)=>(a.start||'').localeCompare(b.start||''));planner=L.length?`<div class="list">${L.map(planRow).join('')}</div>`:emptyBox('timer','No study sessions planned','Plan focused blocks for each subject, and tick them off as you go.',`<button class="btn sm" data-act="newPlan" data-date="${u.planDate}">${ic('plus','s')} Plan a session</button>`)}
  return `<div class="page-h"><div><h1>Study planner</h1><p class="muted">Focus timer, study goals and your plan for the week.</p></div><button class="btn" data-act="logStudy">${ic('plus','s')} Log study time</button></div>
  <div class="grid">
   <div class="card c7"><div class="card-h"><h2>Focus timer</h2><div class="seg">${[['25/5','25 · 5'],['50/10','50 · 10'],['custom','Custom']].map(([k,l])=>`<button class="${(tmr.preset||'25/5')===k?'on':''}" data-act="timerPreset" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="timer"><div class="tface" id="tface" style="--tc:${tmr.phase==='break'?'var(--ok)':sColor(tmr.subjectId)==='#8a94a6'?'var(--ac)':sColor(tmr.subjectId)}"><div><div><div class="tt" id="tTime">--:--</div><div class="ph" id="tPhase"></div></div></div></div>
     <label class="row small" style="gap:8px;width:min(320px,100%)">Subject<select id="tSubj" data-act-change="timerSubj" class="grow"><option value="">General study</option>${subjects().map(s=>`<option value="${esc(s.id)}" ${tmr.subjectId===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
     <div class="row" style="justify-content:center"><button class="icon-btn" data-act="timerReset" aria-label="Reset">${ic('reset')}</button><button class="btn pri" id="tGo" data-act="timerGo" style="min-width:150px;min-height:52px;font-size:17px"></button><button class="icon-btn" data-act="timerSkip" aria-label="Skip to next phase">${ic('skip')}</button></div>
     <p class="small muted" id="tInfo"></p></div></div>
   <div class="card c5"><div class="card-h"><h2>Today</h2></div>
    <div class="row" style="gap:18px;flex-wrap:nowrap"><div class="ring" style="--p:${Math.min(100,Math.round(tm/goal*100))}"><div><b>${F.mins(tm)}</b><small>goal ${F.mins(goal)}</small></div></div>
    <div class="stack"><div><b>${ses.filter(s=>s.date===today).length}</b> <span class="muted">sessions today</span></div><div><b>${all('assignments').filter(a=>a.completedAt&&ymd(new Date(a.completedAt))===today).length}</b> <span class="muted">tasks completed</span></div><div><b>${F.mins(wkM)}</b> <span class="muted">this week</span></div></div></div>
    <div class="row" style="margin-top:18px">${ic('fire')}<b>${st}-day streak</b><span class="grow"></span><button class="lnk" data-act="editGoals">Edit goals</button></div>
    <div class="streak" style="margin-top:10px">${last14.map(ds=>`<i class="${days.has(ds)?'on':''}" title="${ds}"></i>`).join('')}</div><p class="small muted" style="margin-top:6px">Last 14 days. Any study session keeps your streak alive.</p></div>
   <div class="card c12"><div class="card-h"><div class="row"><h2>Plan</h2><div class="seg"><button class="${u.studyView!=='week'?'on':''}" data-act="setUi" data-k="studyView" data-v="day">Day</button><button class="${u.studyView==='week'?'on':''}" data-act="setUi" data-k="studyView" data-v="week">Week</button></div></div>
    <div class="row"><button class="icon-btn" data-act="planNav" data-n="-1" aria-label="Previous">${ic('left')}</button><b>${u.studyView==='week'?'Week of '+esc(F.date(weekStart(pd))):esc(F.date(pd))}</b><button class="icon-btn" data-act="planNav" data-n="1" aria-label="Next">${ic('right')}</button><button class="btn pri sm" data-act="newPlan" data-date="${u.planDate}">${ic('plus','s')} Session</button></div></div>${planner}</div>
   <div class="card c6"><div class="card-h"><h2>Last 7 days</h2></div>${bars7()}</div>
   <div class="card c6"><div class="card-h"><h2>This week by subject</h2></div>${bySub.length?bySub.map(x=>`<div style="margin-bottom:12px"><div class="row small"><span class="grow">${esc(x.s.name)}</span><b>${F.mins(x.m)}</b></div><div class="bar" style="margin-top:5px"><i style="width:${x.m/mx*100}%;background:${safeC(x.s.color)}"></i></div></div>`).join(''):emptyBox('chart','No study logged this week','Run the focus timer with a subject selected.')}</div>
   <div class="card c12"><div class="card-h"><h2>Recent sessions</h2></div>${ses.length?`<div class="list">${ses.slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8).map(s=>`<div class="li" style="cursor:default"><span class="subj-dot" style="background:${sColor(s.subjectId)}"></span><div class="main"><div class="t">${esc(sName(s.subjectId))} · ${F.mins(s.minutes)}</div><div class="s">${esc(F.date(parseD(s.date)))}${s.at?' · '+esc(F.time(new Date(s.at))):''} · ${esc(s.kind==='manual'?'Logged':'Focus timer')}</div></div><button class="icon-btn" data-act="delSession" data-id="${esc(s.id)}" aria-label="Delete session">${ic('trash','s')}</button></div>`).join('')}</div>`:emptyBox('timer','No sessions yet','Start the focus timer to log your first session.')}</div>
  </div>`;
}

/* ---------- grades ---------- */
function vGrades(){
  const p=S.profile,sem=curSem(),g=semGPA(cur()),cg=cgpa(),tgt=+p.targetGpa||0,mp=maxPts();
  const L=subjects();
  const sems=semesters().slice().reverse().map(s=>({s,g:semGPA(s.id)})).filter(x=>x.g);
  return `<div class="page-h"><div><h1>Grades & GPA</h1><p class="muted">Marks roll up into subject grades, your semester GPA and your CGPA using your grading scale.</p></div><div class="row"><button class="btn" data-act="go" data-to="settings" data-sec="scale">Grading scale</button><button class="btn pri" data-act="newMark">${ic('plus','s')} Add mark</button></div></div>
  <div class="grid">
   <div class="card c4"><p class="muted small" style="font-weight:650">Semester GPA · ${esc(sem?sem.name:'')}</p><div class="big-n" style="font-size:48px;margin:8px 0">${g?g.gpa.toFixed(2):'–'}</div><p class="small muted">${g?g.cr+' credits counted':'Add credits and marks to your subjects'}</p></div>
   <div class="card c4"><p class="muted small" style="font-weight:650">CGPA · all semesters</p><div class="big-n" style="font-size:48px;margin:8px 0">${cg?cg.gpa.toFixed(2):'–'}</div><p class="small muted">${cg?cg.cr+' credits in total':'Builds up as semesters get grades'}</p></div>
   <div class="card c4"><div class="row"><p class="muted small grow" style="font-weight:650">Target GPA</p><button class="lnk" data-act="editGoals">Change</button></div><div class="big-n" style="font-size:48px;margin:8px 0">${tgt?tgt.toFixed(2):'–'}</div>
    ${cg&&tgt?`<div class="target" style="margin:10px 0 8px"><i style="width:${Math.min(100,cg.gpa/mp*100)}%"></i><b style="left:${Math.min(100,tgt/mp*100)}%"></b></div><p class="small" style="font-weight:650;color:${cg.gpa>=tgt?'var(--ok)':'var(--bad)'}">${cg.gpa>=tgt?'On target, '+(cg.gpa-tgt).toFixed(2)+' above':(tgt-cg.gpa).toFixed(2)+' below target'}</p>`:'<p class="small muted">Set a target to compare against</p>'}</div>
   <div class="card c7"><div class="card-h"><h2>Subjects this semester</h2></div>
    ${L.length?`<table class="gtable"><thead><tr><th>Subject</th><th class="num">Credits</th><th class="num">Score</th><th class="num">Grade</th><th class="num">Points</th></tr></thead><tbody>${L.map(s=>{const x=subjGrade(s);return `<tr data-act="subjGrades" data-id="${esc(s.id)}" style="cursor:pointer"><td><span class="subj-dot" style="background:${safeC(s.color)}"></span> ${esc(s.name)}</td><td class="num">${esc(s.credits||'–')}</td><td class="num">${x&&x.pct!=null?Math.round(x.pct)+'%':'–'}</td><td class="num"><b>${x?esc(x.letter):'–'}</b></td><td class="num">${x?x.points.toFixed(2):'–'}</td></tr>`}).join('')}</tbody></table>
    <p class="small muted" style="margin-top:10px">Subjects without credits are left out of the GPA. Tap a subject to add marks.</p>`:emptyBox('book','No subjects yet','')}</div>
   <div class="card c5"><div class="card-h"><h2>GPA by semester</h2></div>${sems.length?`<div class="cols" style="height:180px">${sems.map(x=>`<div class="c"><em>${x.g.gpa.toFixed(2)}</em><i style="height:${x.g.gpa/mp*100}%;${x.s.id===cur()?'':'opacity:.55'}"></i><span title="${esc(x.s.name)}">${esc(x.s.name.length>10?x.s.name.slice(0,9)+'…':x.s.name)}</span></div>`).join('')}</div>${tgt?`<p class="small muted" style="margin-top:8px">Target ${tgt.toFixed(2)} on a ${mp.toFixed(1)} scale.</p>`:''}`:emptyBox('chart','No semester grades yet','Past semesters can be given a GPA directly under Semesters.')}</div>
   <div class="card c12"><div class="card-h"><h2>Semester progress</h2></div>${semProgress()}</div>
  </div>`;
}
function semProgress(){const s=curSem();if(!s||!s.start||!s.end)return '<p class="muted">Add start and end dates to this semester to see progress.</p>';
  const a=parseD(s.start),b=parseD(s.end),n=new Date(),tot=Math.max(1,dayDiff(a,b)),done=Math.min(tot,Math.max(0,dayDiff(a,n))),pc=Math.round(done/tot*100),wkN=Math.floor(done/7)+1,wkT=Math.ceil(tot/7);
  const A=asgs(),ad=A.filter(isDone).length;
  return `<div class="row"><b class="grow">Week ${Math.min(wkN,wkT)} of ${wkT}</b><span class="muted small">${esc(F.dateY(a))} – ${esc(F.dateY(b))}</span></div><div class="bar" style="margin:8px 0 14px;height:12px"><i style="width:${pc}%"></i></div>
  <div class="g3"><div class="stat"><div class="big-n">${pc}%</div><div class="l">of semester elapsed</div></div><div class="stat"><div class="big-n">${A.length?Math.round(ad/A.length*100):0}%</div><div class="l">assignments done</div></div><div class="stat"><div class="big-n">${Math.max(0,dayDiff(n,b))}</div><div class="l">days remaining</div></div></div>`}

/* ---------- semesters ---------- */
function vSemesters(){
  const L=semesters();
  return `<div class="page-h"><div><h1>Semesters</h1><p class="muted">Each semester keeps its own subjects, timetable, assignments, exams, files and grades. Archive old ones to keep them safe and out of the way.</p></div><button class="btn pri" data-act="newSem">${ic('plus')} New semester</button></div>
  <div class="stack">${L.map(s=>{const g=semGPA(s.id),n=all('subjects').filter(x=>x.semesterId===s.id).length,on=s.id===cur();
   return `<div class="card row" style="${on?'box-shadow:inset 0 0 0 2px var(--ac),var(--shadow)':''}"><div class="grow"><div class="row" style="gap:8px"><h2>${esc(s.name)}</h2>${on?'<span class="tag" style="background:var(--acSoft);color:var(--ac)">Current</span>':''}${s.archived?'<span class="tag">Archived</span>':''}</div>
    <p class="muted small" style="margin-top:4px">${s.start?esc(F.dateY(parseD(s.start)))+' – '+esc(F.dateY(parseD(s.end||s.start))):'No dates'} · ${n} subject${n===1?'':'s'}${g?' · GPA '+g.gpa.toFixed(2)+(g.manual?' (entered)':''):''}</p></div>
    <div class="row">${on?'':`<button class="btn sm" data-act="setSem" data-id="${esc(s.id)}">Open</button>`}<button class="btn sm" data-act="editSem" data-id="${esc(s.id)}">${ic('edit','s')} Edit</button><button class="btn sm" data-act="archiveSem" data-id="${esc(s.id)}">${ic('archive','s')} ${s.archived?'Unarchive':'Archive'}</button></div></div>`}).join('')}</div>`;
}

/* ---------- settings ---------- */
function vSettings(){
  const p=S.profile,n=notifPrefs(),st=notifState(),dk=S.caps.desktop,inst=S.caps.installState;
  const tog=(k,l,s)=>`<div class="set-row"><div class="main"><div class="t">${l}</div>${s?`<div class="s">${s}</div>`:''}</div><label class="toggle"><input type="checkbox" data-notif="${k}" ${n[k]?'checked':''} aria-label="${l}"><span></span></label></div>`;
  const stTxt={granted:'On. CampusOS will alert you while it is open.',denied:'Blocked in this browser view.',default:'Not turned on yet.',prompt:'Not turned on yet.',unsupported:'This view cannot show system notifications.',unavailable:'Not available here.'}[st]||'';
  return `<div class="page-h"><div><h1>Settings</h1><p class="muted">Profile, appearance, reminders, goals and your data.</p></div></div>
  <div class="grid">
  <div class="card c6"><div class="card-h"><h2>Profile</h2></div>
   <div class="row" style="margin-bottom:16px">${avatarHTML('lg').replace('data-act="go" data-to="settings"','data-act="pickAvatar"')}<div><label class="btn sm">${ic('image','s')} Change photo<input type="file" accept=".png,.jpg,.jpeg,.webp,.gif" hidden data-avatar></label>${p.avatar?`<button class="btn sm ghost danger" data-act="rmAvatar">Remove</button>`:''}</div></div>
   <form data-form="profile"><label class="f"><span>Full name</span><input type="text" name="name" value="${esc(p.name)}" required></label>
   <label class="f"><span>Institution</span><input type="text" name="institution" value="${esc(p.institution)}"></label>
   <label class="f"><span>Course or programme</span><input type="text" name="programme" value="${esc(p.programme)}"></label>
   <label class="f"><span>Current semester</span><select name="currentSemesterId">${semesters().map(s=>`<option value="${esc(s.id)}" ${s.id===cur()?'selected':''}>${esc(s.name)}${s.archived?' (archived)':''}</option>`).join('')}</select></label>
   <button class="btn pri">Save profile</button></form></div>
  <div class="card c6"><div class="card-h"><h2>Appearance</h2></div>
   <div class="set-row"><div class="main"><div class="t">Theme</div><div class="s">Auto follows your device.</div></div><div class="seg">${[['auto','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button class="${(p.theme||'auto')===k?'on':''}" data-act="setTheme" data-v="${k}">${l}</button>`).join('')}</div></div>
   <div class="set-row" style="flex-wrap:wrap"><div class="main"><div class="t">Accent colour</div><div class="s">${esc((ACCENTS.find(a=>a[1]===p.accent)||['Custom'])[0])}</div></div><div class="row" style="gap:8px">${ACCENTS.map(([nm,c])=>`<button class="acc ${p.accent===c?'on':''}" style="background:${c}" data-act="setAccent" data-v="${c}" aria-label="${nm}"></button>`).join('')}</div></div>
   <div class="card-h" style="margin-top:18px"><h2>Study goals</h2><button class="lnk" data-act="editGoals">Edit</button></div>
   <p class="muted">Daily goal ${F.mins(p.dailyGoal||120)} · target GPA ${(+p.targetGpa||0).toFixed(2)} · timer ${(p.timer||{}).focus||25} min focus, ${(p.timer||{}).brk||5} min break</p></div>
  <div class="card c12" id="sec-notif"><div class="card-h"><h2>Reminders and notifications</h2><button class="btn sm" data-act="openBell">${ic('bell','s')} See schedule</button></div>
   <div class="banner ${st==='granted'?'':'warn'}">${ic('bell')}<span class="grow"><b>${NATIVE?'Phone notifications':dk&&dk.notification?'Desktop notifications':'Browser notifications'}:</b> ${NATIVE&&st==='granted'?'On. Reminders arrive even when CampusOS is closed.':stTxt}</span>${st!=='granted'&&st!=='unsupported'?`<button class="btn sm pri" data-act="enableNotifs">Turn on</button>`:''}</div>
   <div class="g2" style="gap:0 28px">
    <div>${tog('enabled','Deadline reminders','Automatic reminders for every assignment')}${OFFS.map(o=>tog(o[0],o[2].replace(/^./,c=>c.toUpperCase()))).join('')}</div>
    <div>${tog('exams','Exam reminders','1 week, 1 day and 2 hours before')}${tog('classes','Class reminders',(+n.classLead||15)+' minutes before each class (change in Class schedule)')}${tog('plans','Study plan reminders','10 minutes before a planned session')}${tog('timer','Focus timer alerts','When a focus or break ends')}${tog('sound','Sound','Play a short chime with each alert')}</div></div>
   <h3 style="margin:18px 0 8px">Get reminders when CampusOS is closed</h3>
   <div class="g2">
    ${NATIVE?'':`<div class="stat"><div class="row">${ic('desktop')}<b>Desktop app</b></div><p class="small muted" style="margin:6px 0 10px">Install CampusOS from the Claude desktop app. It gets its own window, real system notifications and a menu bar item showing your next deadline.</p>${dk&&dk.notification?'<span class="tag" style="background:var(--acSoft);color:var(--ac)">You are using the desktop app</span>':inst==='available'?`<button class="btn sm pri" data-act="installApp">Install desktop app</button>`:inst==='installed'?`<button class="btn sm" data-act="openApp">Open desktop app</button>`:'<p class="small">Open CampusOS inside the Claude desktop app to install it.</p>'}</div>`}
    <div class="stat"><div class="row">${ic('cal')}<b>Phone calendar alarms</b></div><p class="small muted" style="margin:6px 0 10px">Download a calendar file with every deadline, exam and class plus your reminder times, then open it on your phone (Apple Calendar keeps the alarms; Google Calendar uses its default alerts). Re-download after big changes.</p><button class="btn sm" data-act="exportIcs">${ic('download','s')} Download calendar file</button></div></div></div>
  <div class="card c6" id="sec-scale"><div class="card-h"><h2>Grading scale</h2></div>
   <label class="f"><span>Start from a preset</span><select data-act-change="scalePreset"><option value="">Choose a preset…</option>${Object.entries(SCALES).map(([k,v])=>`<option value="${k}">${esc(v.name)}</option>`).join('')}</select></label>
   <form data-form="scale"><table class="gtable"><thead><tr><th>Grade</th><th class="num">From %</th><th class="num">Points</th><th></th></tr></thead><tbody id="scaleRows">${scale().map((g,i)=>scaleRow(g,i)).join('')}</tbody></table>
   <div class="row" style="margin-top:12px"><button type="button" class="btn sm" data-act="addScaleRow">${ic('plus','s')} Add grade</button><span class="grow"></span><button class="btn pri sm">Save scale</button></div></form>
   <p class="small muted" style="margin-top:10px">My guess at a common scale is loaded by default. Match it to your institution's handbook.</p></div>
  <div class="card c6"><div class="card-h"><h2>Data, sync and security</h2></div>
   <div class="set-row"><div class="main"><div class="t">Sync</div><div class="s">${S.mode==='cloud'?'Saved live to your Claude account. Open CampusOS on any device where you are signed in.':'Saved on this phone only. Export a backup now and then to keep a copy.'}</div></div>${ic(S.mode==='cloud'?'cloud':'alert')}</div>
   <div class="set-row"><div class="main"><div class="t">Back up</div><div class="s">${S.mode==='local'?'Save everything, including your files, as one backup file.':'Download everything (except file contents) as a backup file.'}</div></div><button class="btn sm" data-act="exportJson">${ic('download','s')} Export</button></div>
   <div class="set-row"><div class="main"><div class="t">Restore</div><div class="s">Bring data back from a CampusOS backup file.</div></div><label class="btn sm">${ic('upload','s')} Import<input type="file" accept=".json,application/json" hidden data-import></label></div>
   <div class="set-row"><div class="main"><div class="t">Account</div><div class="s">${S.mode==='local'?'Your data never leaves this phone unless you export it. Use the app lock below to keep it private.':'You sign in with your Claude account. Your data is stored in your own private space that other people using this app cannot read.'}</div></div>${ic('shield')}</div>
   <div class="set-row"><div class="main"><div class="t">App lock</div><div class="s">${p.pin?'A PIN is required each time CampusOS opens on a device.':'Ask for a 4 to 8 digit PIN when CampusOS opens.'}</div></div>${p.pin?`<button class="btn sm" data-act="lockNow">Lock now</button><button class="btn sm ghost danger" data-act="rmPin">Remove</button>`:`<button class="btn sm" data-act="setPin">${ic('lock','s')} Set PIN</button>`}</div>
   <div class="set-row"><div class="main"><div class="t" style="color:var(--bad)">Delete all data</div><div class="s">Permanently removes every semester, subject, task, note and file.</div></div><button class="btn sm danger" data-act="wipe">Delete…</button></div></div>
  </div>`;
}
function scaleRow(g,i){return `<tr><td><input type="text" name="l${i}" value="${esc(g.letter)}" style="min-height:40px;max-width:90px"></td><td class="num"><input type="number" step="any" name="m${i}" value="${esc(g.min)}" style="min-height:40px;max-width:100px;text-align:right"></td><td class="num"><input type="number" step="any" name="p${i}" value="${esc(g.points)}" style="min-height:40px;max-width:100px;text-align:right"></td><td><button type="button" class="icon-btn" data-act="rmScaleRow" aria-label="Remove grade">${ic('x','s')}</button></td></tr>`}

const VIEWS={schedule:vSchedule,home:vHome,assignments:vAssignments,subjects:vSubjects,subject:vSubject,calendar:vCalendar,exams:vExams,exam:vExam,study:vStudy,files:vFiles,grades:vGrades,semesters:vSemesters,settings:vSettings};
