'use strict';
/* ===== CampusOS wiring and start-up ===== */
function applyTheme(){
  const p=S.profile||{},t=p.theme||'auto',r=document.documentElement,vt=r.getAttribute('data-theme');
  const dark=t==='dark'||(t==='auto'&&(vt==='dark'||(!vt&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)));
  r.classList.toggle('dark',dark);
  const ac=safeC(p.accent||'#0a5cff');r.style.setProperty('--ac',ac);r.style.setProperty('--acInk',lum(ac)>.45?'#0e1116':'#ffffff');
}
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}

const val=(fd,k)=>(fd.get(k)||'').toString().trim();
const ACT={
  closeSheet:()=>closeSheet(),
  go:el=>{closeSheet();if(el.dataset.sec)S.scrollTo='sec-'+el.dataset.sec;go(el.dataset.to)},
  back:()=>{if(history.length>1)history.back();else go(S.route==='exam'?'exams':'subjects')},
  quickAdd:()=>quickAdd(),moreNav:(el,ev)=>{ev.preventDefault();moreNav()},
  search:()=>searchSheet(),openBell:()=>bellSheet(),
  setUi:el=>{S.ui[el.dataset.k]=el.dataset.v;if(el.dataset.k==='filesSubj'){S.ui.folder=null;S.ui.fileQ=''}if(el.dataset.k==='calDate'&&S.ui.calView==='tt')S.ui.calView='month';render()},
  setFolder:el=>{S.ui.folder=el.dataset.v||null;S.ui.fileQ='';render()},
  calNav:el=>{const n=+el.dataset.n,d=parseD(S.ui.calDate||todayS()),v=S.ui.calView;S.ui.calDate=ymd(v==='month'?new Date(d.getFullYear(),d.getMonth()+n,1):addDays(d,v==='week'?7*n:n));render()},
  planNav:el=>{const n=+el.dataset.n;S.ui.planDate=ymd(addDays(parseD(S.ui.planDate||todayS()),S.ui.studyView==='week'?7*n:n));render()},
  openRef:el=>openRef([el.dataset.t,el.dataset.id]),
  classMenu:el=>{const e=get('events',el.dataset.id);e&&classMenu(e,el.dataset.ds)},
  skipClass:el=>{const e=get('events',el.dataset.id),ds=el.dataset.ds,sk=e.skip||[],off=sk.includes(ds);put('events',Object.assign({},e,{skip:off?sk.filter(x=>x!==ds):sk.concat(ds)}));closeSheet();toast(off?'Class restored':'Class cancelled for '+F.date(parseD(ds))+'. No reminder will be sent.')},
  classRemind:()=>classRemindSheet(),
  schNav:el=>{S.ui.schDate=ymd(addDays(parseD(S.ui.schDate||todayS()),+el.dataset.n));render()},
  srOpen:el=>{closeSheet();openRef([el.dataset.t,el.dataset.id])},srGo:el=>{closeSheet();go(el.dataset.to)},srNote:el=>{closeSheet();noteForm(get('notes',el.dataset.id))},
  onbChip:el=>el.classList.toggle('on'),
  /* assignments */
  newAsg:el=>{if(!subjects().length&&!all('subjects').length){}asgForm(null,{subjectId:el.dataset.sid||(S.route==='subject'?S.arg:'')||''})},
  openAsg:el=>{const a=get('assignments',el.dataset.id);a&&asgView(a)},
  editAsg:el=>asgForm(get('assignments',el.dataset.id)),
  toggleAsg:el=>{const a=get('assignments',el.dataset.id);if(!a)return;const d=isDone(a);
    put('assignments',Object.assign({},a,d?{status:'In Progress',progress:Math.min(+a.progress||0,80),completedAt:null}:{status:'Completed',progress:100,completedAt:Date.now()}));
    if(!d)toast('Completed: '+a.title,'',['Undo',()=>put('assignments',a)]);if(el.dataset.close)closeSheet();else if(!$('#sheetWrap').hidden)asgView(get('assignments',a.id))},
  asgStatus:el=>{const a=get('assignments',el.dataset.id),s=el.dataset.v,pv=(STATUSES.find(x=>x[0]===s)||[])[1];const done=s==='Completed'||s==='Submitted';
    const n=put('assignments',Object.assign({},a,{status:s,progress:done?100:Math.max(+a.progress||0,pv||0),completedAt:done?(a.completedAt||Date.now()):null}));asgView(n)},
  delAsg:el=>{const a=get('assignments',el.dataset.id);confirmSheet('Delete this assignment?','"'+a.title+'" and its reminders will be removed. Attached files stay in your materials.','Delete',()=>{del('assignments',a.id);const mk=all('marks').find(m=>m.assignmentId===a.id);if(mk)del('marks',mk.id);toast('Assignment deleted')})},
  rmAtt:(el,ev)=>{ev.stopPropagation();const h=$('#attV');const L=JSON.parse(h.value).filter(x=>x!==el.dataset.id);h.value=JSON.stringify(L);$('#attList').innerHTML=attList(L)},
  /* subjects */
  newSubject:()=>subjectForm(),editSubject:el=>subjectForm(get('subjects',el.dataset.id)),
  delSubject:el=>{const s=get('subjects',el.dataset.id);confirmSheet('Delete '+s.name+'?','The subject, its classes, notes, folders and marks are deleted. Its assignments, exams and files move to General so nothing important is lost.','Delete subject',async()=>{
    all('events').filter(e=>e.subjectId===s.id&&e.kind==='class').forEach(e=>del('events',e.id));all('notes').filter(n=>n.subjectId===s.id).forEach(n=>del('notes',n.id));all('folders').filter(f=>f.subjectId===s.id).forEach(f=>del('folders',f.id));all('marks').filter(m=>m.subjectId===s.id).forEach(m=>del('marks',m.id));
    ['assignments','exams','files','plans','sessions'].forEach(t=>all(t).filter(x=>x.subjectId===s.id).forEach(x=>put(t,Object.assign({},x,{subjectId:null,folderId:null}),true)));
    del('subjects',s.id);go('subjects');toast('Subject deleted')})},
  subjGrades:el=>{S.pendingTab='grades';go('subject-'+el.dataset.id)},
  /* notes */
  newNote:el=>noteForm(null,el.dataset.sid),openNote:el=>noteForm(get('notes',el.dataset.id)),
  notePrev:()=>{const pv=$('#notePv'),b=$('#noteBody');pv.hidden=!pv.hidden;if(!pv.hidden)pv.innerHTML=md(b.value)||'<p class="muted">Nothing to preview</p>'},
  delNote:el=>confirmSheet('Delete this note?','This cannot be undone.','Delete',()=>{del('notes',el.dataset.id);toast('Note deleted')}),
  /* files */
  uploadAny:()=>{const sid=S.route==='subject'?S.arg:'';openSheet(sheetH('Upload material')+`<form id="upF">${fld('Subject',`<select name="sid">${subjOpts(sid)}</select>`)}<label class="drop" style="display:block;cursor:pointer" data-drop data-sid="" data-fid="">${ic('upload','l')}<div style="margin-top:8px"><b>Choose files</b> or drop them here</div><div class="small">PDF, images, video, .txt, .md, .csv up to 20 MB each</div><input type="file" multiple hidden data-upload data-from-form="1" accept="${ACCEPT}"></label></form>`)},
  openFile:el=>{const f=get('files',el.dataset.id);f&&fileView(f)},
  fileMenu:(el,ev)=>{ev.stopPropagation();const f=get('files',el.dataset.id);f&&fileView(f)},
  dlFile:async el=>{const f=get('files',el.dataset.id);const tt=toast('Preparing file…');try{const b=await fileBlob(f);tt.remove();if(await saveFile(f.name,b))toast('Saved '+f.name)}catch(e){tt.remove();toast('Could not download this file. Try "Open in new tab".','bad')}},
  renameFile:el=>{const f=get('files',el.dataset.id);nameSheet('Rename file',f.name,v=>{const ext=f.ext||extOf(f.name);if(ext&&!v.toLowerCase().endsWith('.'+ext))v+='.'+ext;put('files',Object.assign({},f,{name:v}));toast('Renamed')})},
  moveFile:el=>moveSheet('file',get('files',el.dataset.id)),
  delFile:el=>{const f=get('files',el.dataset.id);confirmSheet('Delete '+f.name+'?','The file is permanently removed from your storage.','Delete file',async()=>{await removeFile(f);toast('File deleted')})},
  newFolder:el=>nameSheet('New folder','',v=>{const s=subj(el.dataset.sid);put('folders',{name:v,subjectId:el.dataset.sid||null,parentId:el.dataset.fid||null,semesterId:s?s.semesterId:cur()});toast('Folder created')}),
  folderMenu:(el,ev)=>{ev.stopPropagation();const f=get('folders',el.dataset.id);openSheet(sheetH(f.name)+`<div class="list"><button class="nav-a" style="border:0;background:none;cursor:pointer" data-act="renameFolder" data-id="${esc(f.id)}">${ic('edit')}Rename</button><button class="nav-a" style="border:0;background:none;cursor:pointer" data-act="moveFolder" data-id="${esc(f.id)}">${ic('move')}Move</button><button class="nav-a" style="border:0;background:none;cursor:pointer;color:var(--bad)" data-act="delFolder" data-id="${esc(f.id)}">${ic('trash')}Delete folder</button></div>`)},
  renameFolder:el=>{const f=get('folders',el.dataset.id);nameSheet('Rename folder',f.name,v=>put('folders',Object.assign({},f,{name:v})))},
  moveFolder:el=>moveSheet('folder',get('folders',el.dataset.id)),
  delFolder:el=>{const f=get('folders',el.dataset.id);confirmSheet('Delete folder "'+f.name+'"?','Files and folders inside move up one level, so nothing is lost.','Delete folder',()=>{
    all('files').filter(x=>x.folderId===f.id).forEach(x=>put('files',Object.assign({},x,{folderId:f.parentId||null}),true));all('folders').filter(x=>x.parentId===f.id).forEach(x=>put('folders',Object.assign({},x,{parentId:f.parentId||null}),true));
    del('folders',f.id);if(S.ui.folder===f.id)S.ui.folder=f.parentId||null;toast('Folder deleted')})},
  /* calendar */
  newEvent:el=>eventForm(null,el.dataset.date),editEvent:el=>{const e=get('events',el.dataset.id);e.kind==='class'?classForm(e):eventForm(e)},
  addClass:el=>{if(!subjects().length){toast('Create a subject first, then add its classes.');subjectForm();return}classForm(null,el.dataset.sid)},
  delEvent:el=>confirmSheet('Delete this '+(get('events',el.dataset.id).kind==='class'?'class':'event')+'?','All repeats are removed from your calendar.','Delete',()=>{del('events',el.dataset.id);toast('Deleted')}),
  /* exams */
  newExam:el=>examForm(null,el.dataset.sid||(S.route==='subject'?S.arg:'')),editExam:el=>examForm(get('exams',el.dataset.id)),
  delExam:el=>confirmSheet('Delete this exam?','Its topics, checklist and planned revision sessions are removed.','Delete',()=>{const id=el.dataset.id;all('plans').filter(p=>p.examId===id).forEach(p=>del('plans',p.id));const mk=all('marks').find(m=>m.examId===id);if(mk)del('marks',mk.id);del('exams',id);go('exams');toast('Exam deleted')}),
  examChk:el=>{const e=get('exams',el.dataset.id),k=el.dataset.k;put('exams',Object.assign({},e,{[k]:(e[k]||[]).map(x=>x.id===el.dataset.i?Object.assign({},x,{done:!x.done}):x)}))},
  examDelItem:el=>{const e=get('exams',el.dataset.id),k=el.dataset.k;put('exams',Object.assign({},e,{[k]:(e[k]||[]).filter(x=>x.id!==el.dataset.i)}))},
  autoPlan:el=>autoPlanSheet(get('exams',el.dataset.id)),
  /* study */
  newPlan:el=>planForm(null,el.dataset.date,el.dataset.exam),editPlan:el=>planForm(get('plans',el.dataset.id)),
  togglePlan:el=>{const p=get('plans',el.dataset.id),done=!p.done;put('plans',Object.assign({},p,{done}));
    if(done&&p.topicId&&p.examId){const e=get('exams',p.examId);if(e)put('exams',Object.assign({},e,{topics:(e.topics||[]).map(t=>t.id===p.topicId?Object.assign({},t,{done:true}):t)}),true)}
    if(done){put('sessions',{subjectId:p.subjectId||null,minutes:+p.minutes||0,date:p.date<=todayS()?p.date:todayS(),at:Date.now(),kind:'manual',planId:p.id},true);toast('Session done and logged')}
    else{const s=all('sessions').find(x=>x.planId===p.id);if(s)del('sessions',s.id)}},
  delPlan:el=>{del('plans',el.dataset.id);closeSheet();toast('Session removed')},
  logStudy:()=>logForm(),delSession:el=>{const s=get('sessions',el.dataset.id);del('sessions',s.id);toast('Session deleted','',['Undo',()=>put('sessions',s)])},
  editGoals:()=>goalsForm(),
  timerGo:()=>{const st=timerState();if(st.running){st.remain=Math.max(0,Math.round((st.endsAt-Date.now())/1000));st.running=false}else{st.endsAt=Date.now()+st.remain*1000;st.running=true;chime.warm=1}setTimer(st)},
  timerReset:()=>{const st=timerState();st.running=false;st.phase='focus';st.round=1;st.remain=st.focus*60;setTimer(st)},
  timerSkip:()=>phaseDone(timerState(),true),
  timerPreset:el=>{const v=el.dataset.v;if(v==='custom'){goalsForm();const st=timerState();st.preset='custom';ls('timer',st);return}const [f,b]=v.split('/').map(Number),st=timerState();Object.assign(st,{preset:v,focus:f,brk:b,running:false,phase:'focus',remain:f*60});setTimer(st);render()},
  /* grades & semesters */
  newMark:el=>markForm(null,el.dataset.sid),editMark:el=>markForm(get('marks',el.dataset.id)),
  delMark:el=>{del('marks',el.dataset.id);closeSheet();toast('Mark deleted')},
  newSem:()=>semForm(),editSem:el=>semForm(get('semesters',el.dataset.id)),
  setSem:el=>{saveProfile({currentSemesterId:el.dataset.id});toast('Switched to '+get('semesters',el.dataset.id).name)},
  archiveSem:el=>{const s=get('semesters',el.dataset.id);put('semesters',Object.assign({},s,{archived:!s.archived}));toast(s.archived?'Semester restored':'Semester archived. Everything in it is kept.')},
  delSem:el=>{const s=get('semesters',el.dataset.id);if(all('semesters').length<2){toast('You need at least one semester.','bad');return}
    confirmSheet('Delete '+s.name+' and everything in it?','All subjects, assignments, exams, classes, notes, files and marks in this semester are permanently deleted. Archive it instead to keep the records.','Delete semester',async()=>{
      for(const t of ['subjects','assignments','exams','events','notes','folders','marks']){for(const x of all(t).filter(x=>x.semesterId===s.id||(t!=='subjects'&&x.subjectId&&get('subjects',x.subjectId)&&get('subjects',x.subjectId).semesterId===s.id)))del(t,x.id)}
      for(const f of all('files').filter(f=>f.semesterId===s.id))await removeFile(f);
      del('semesters',s.id);if(cur()===s.id)saveProfile({currentSemesterId:semesters().find(x=>x.id!==s.id).id});toast('Semester deleted')})},
  /* settings */
  setTheme:el=>{saveProfile({theme:el.dataset.v});applyTheme()},
  setAccent:el=>{saveProfile({accent:el.dataset.v});applyTheme()},
  enableNotifs:()=>enableNotifs(),
  installApp:async()=>{const d=S.caps.desktop;try{const r=await d.install.request();if(r==='installed')toast('CampusOS is installing as a desktop app.')}catch(e){toast('Could not install: '+e.message,'bad')}},
  openApp:async()=>{try{await S.caps.desktop.install.open()}catch(e){}},
  exportIcs:async()=>{if(await saveFile('campusos.ics',buildICS()))toast('Calendar file saved. Open it on your phone to add the events.')},
  exportJson:()=>exportJson(),
  setPin:()=>pinForm(),rmPin:()=>{saveProfile({pin:null});toast('PIN removed')},lockNow:()=>{unlocked=false;try{sessionStorage.removeItem('campusos:unlocked')}catch(e){}showLock()},
  wipe:()=>openSheet(sheetH('Delete all CampusOS data?')+`<p class="muted">This permanently deletes every semester, subject, assignment, exam, note, plan, mark and uploaded file. Export a backup first if you might want it later.</p><form id="wipeF" style="margin-top:14px">${fld('Type DELETE to confirm','<input type="text" name="c" autocomplete="off">')}<div class="sh-f"><button type="button" class="btn" data-act="closeSheet">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad)">Delete everything</button></div></form>`)||($('#wipeF').onsubmit=e=>{e.preventDefault();if(new FormData(e.target).get('c')!=='DELETE'){toast('Type DELETE in capitals to confirm.','bad');return}closeSheet();wipeAll()}),
  rmAvatar:async()=>{if(S.profile.avatarData){saveProfile({avatarData:null});return}const a=await claude.use('assets').catch(()=>null);if(a&&S.profile.avatar){try{await a.delete(S.profile.avatar)}catch(e){}}saveProfile({avatar:null})},
  pickAvatar:()=>{const i=$('input[data-avatar]');i&&i.click()},
  addScaleRow:()=>{const tb=$('#scaleRows');tb.insertAdjacentHTML('beforeend',scaleRow({letter:'',min:'',points:''},tb.rows.length+Date.now()%1000))},
  rmScaleRow:el=>el.closest('tr').remove(),
  newReminder:()=>reminderForm(),
  delReminder:el=>{del('reminders',el.dataset.id);closeSheet();toast('Reminder deleted')}
};

const FORMS={
  onboard:(fd,f)=>{
    const sem=put('semesters',{name:val(fd,'sem')||'Semester 1',start:val(fd,'start'),end:val(fd,'end')});
    const names=[...$$('#onbChips .chip.on').map(c=>c.dataset.v),...val(fd,'more').split('\n').map(x=>x.trim()).filter(Boolean)];
    [...new Set(names)].forEach((n,i)=>put('subjects',{name:n,color:COLORS[i%COLORS.length],semesterId:sem.id},true));
    saveProfile(Object.assign(defaultProfile(),S.profile&&S.profile.pin?{pin:S.profile.pin}:{},{name:val(fd,'name'),institution:val(fd,'institution'),programme:val(fd,'programme'),currentSemesterId:sem.id,onboarded:true}));
    ls('firedInit',1);if(NATIVE)setTimeout(enableNotifs,800);location.hash='home';S.routeChanged=true;applyTheme();toast('Welcome to CampusOS'+(val(fd,'name')?', '+val(fd,'name').split(' ')[0]:'')+'!');
  },
  asg:fd=>{
    const id=val(fd,'id'),old=get('assignments',id)||{},status=val(fd,'status'),done=status==='Completed'||status==='Submitted';
    const custom=EXTRA.filter(([m])=>fd.get('x'+m)).map(([m])=>m);const cn=+val(fd,'cn');if(cn>0)custom.push(cn*(+val(fd,'cu')||60));
    const s=subj(val(fd,'subjectId'));
    const a=put('assignments',Object.assign({},old,{id,title:val(fd,'title'),subjectId:val(fd,'subjectId')||null,semesterId:s?s.semesterId:(old.semesterId||cur()),due:val(fd,'due'),priority:val(fd,'priority'),status,progress:done?100:+fd.get('progress')||0,
      description:val(fd,'description'),notes:val(fd,'notes'),attachments:JSON.parse(fd.get('att')||'[]'),remind:{custom:[...new Set(custom)],off:!!fd.get('off')},completedAt:done?(old.completedAt||Date.now()):null}));
    syncMark({assignmentId:a.id},{subjectId:a.subjectId,semesterId:a.semesterId,title:a.title,category:'Assignment',score:val(fd,'mScore'),outOf:val(fd,'mOut'),weight:val(fd,'mW')});
    toast(val(fd,'isNew')?'Assignment added. Reminders are set.':'Saved');
  },
  subject:fd=>{const id=val(fd,'id'),old=get('subjects',id)||{semesterId:cur()};
    const s=put('subjects',Object.assign({},old,{name:val(fd,'name'),code:val(fd,'code'),credits:val(fd,'credits'),lecturer:val(fd,'lecturer'),room:val(fd,'room'),color:val(fd,'color')||old.color||COLORS[0],finalGrade:val(fd,'finalGrade')}));
    if(!id){go('subject-'+s.id);toast('Subject created')}else toast('Saved')},
  note:fd=>{const id=val(fd,'id'),old=get('notes',id)||{},s=subj(val(fd,'subjectId'));
    put('notes',Object.assign({},old,{id,title:val(fd,'title'),subjectId:val(fd,'subjectId')||null,semesterId:s?s.semesterId:cur(),kind:val(fd,'kind'),chapter:val(fd,'chapter'),body:fd.get('body')||'',pinned:!!fd.get('pinned')}));toast('Note saved')},
  cls:fd=>{const days=[1,2,3,4,5,6,7].filter(d=>fd.get('d'+d));if(!days.length){toast('Pick at least one day.','bad');return false}
    if(val(fd,'end')<=val(fd,'start')){toast('The class must end after it starts.','bad');return false}
    const id=val(fd,'id'),old=get('events',id)||{},s=subj(val(fd,'subjectId'));
    put('events',Object.assign({},old,{kind:'class',subjectId:val(fd,'subjectId'),semesterId:s?s.semesterId:cur(),title:val(fd,'title'),days,start:val(fd,'start'),end:val(fd,'end'),location:val(fd,'location'),lecturer:val(fd,'lecturer'),startDate:val(fd,'startDate'),endDate:val(fd,'endDate')}));toast(id?'Saved':'Class added to your timetable')},
  event:fd=>{const id=val(fd,'id'),old=get('events',id)||{};const st=val(fd,'start'),en=val(fd,'end');
    put('events',Object.assign({},old,{kind:'event',title:val(fd,'title'),date:val(fd,'date'),start:st,end:en||(st?hm(new Date(parseD(val(fd,'date')+'T'+st).getTime()+36e5)):''),allDay:!st,repeat:val(fd,'repeat'),until:val(fd,'until'),location:val(fd,'location'),note:val(fd,'note'),color:val(fd,'color'),semesterId:old.semesterId||cur()}));toast(id?'Saved':'Event added')},
  exam:fd=>{const id=val(fd,'id'),old=get('exams',id),s=subj(val(fd,'subjectId'));
    const o=Object.assign({},old||{topics:val(fd,'topics').split('\n').map(x=>x.trim()).filter(Boolean).map(t=>({id:nid(),text:t,done:false})),checklist:fd.get('chk')?DEFCHK.map(t=>({id:nid(),text:t,done:false})):[]},
      {subjectId:val(fd,'subjectId')||null,semesterId:s?s.semesterId:((old&&old.semesterId)||cur()),title:val(fd,'title'),date:val(fd,'date'),time:val(fd,'time'),duration:val(fd,'duration'),venue:val(fd,'venue')});
    const e=put('exams',o);if(!id)go('exam-'+e.id);toast(id?'Saved':'Exam added')},
  examAdd:(fd,f)=>{const e=get('exams',f.dataset.id),k=f.dataset.k,t=val(fd,'text');if(!t)return false;put('exams',Object.assign({},e,{[k]:(e[k]||[]).concat({id:nid(),text:t,done:false})}));setTimeout(()=>{const i=$(`form[data-k="${k}"] input`);i&&i.focus()},30);return false},
  examScore:(fd,f)=>{const e=get('exams',f.dataset.id);put('exams',Object.assign({},e,{score:val(fd,'score'),outOf:val(fd,'outOf'),weight:val(fd,'weight')}));
    syncMark({examId:e.id},{subjectId:e.subjectId,semesterId:e.semesterId,title:e.title||'Exam',category:'Exam',score:val(fd,'score'),outOf:val(fd,'outOf'),weight:val(fd,'weight')});toast('Result saved');return false},
  autoPlan:(fd,f)=>{const e=get('exams',f.dataset.id),gap=+val(fd,'gap')||1,mins0=+val(fd,'minutes')||60,st=val(fd,'start')||'19:00';
    const last=addDays(parseD(e.date),-1),days=[];for(let d=addDays(sod(new Date()),1);d<=last;d=addDays(d,gap))days.push(ymd(d));
    let left=(e.topics||[]).filter(t=>!t.done);const items=left.length?left.map(t=>({title:'Revise: '+t.text,topicId:t.id})):days.slice(0,-1).map((_,i)=>({title:'Revision block '+(i+1)}));
    items.push({title:'Final review: '+(e.title||sName(e.subjectId)),topicId:null});
    const slots=Math.max(1,days.length);let n=0;
    items.forEach((it,i)=>{const di=Math.min(days.length-1,Math.floor(i*slots/items.length));put('plans',{date:days[di]||ymd(last),start:st,minutes:mins0,subjectId:e.subjectId,examId:e.id,topicId:it.topicId||null,title:it.title},true);n++});
    queueRender();toast(n+' revision sessions added to your planner')},
  plan:fd=>{const id=val(fd,'id'),old=get('plans',id)||{};put('plans',Object.assign({},old,{title:val(fd,'title'),subjectId:val(fd,'subjectId')||null,minutes:+val(fd,'minutes')||60,date:val(fd,'date'),start:val(fd,'start'),examId:val(fd,'examId')||old.examId||null,done:id?!!fd.get('done'):false}));toast(id?'Saved':'Session planned')},
  log:fd=>{put('sessions',{subjectId:val(fd,'subjectId')||null,minutes:+val(fd,'minutes'),date:val(fd,'date'),at:Date.now(),kind:'manual'});toast('Study time logged')},
  classRemind:fd=>{saveProfile({notif:Object.assign({},notifPrefs(),{classes:!!fd.get('on'),classLead:+val(fd,'lead')||15})});toast(fd.get('on')?'Class reminders set':'Class reminders off')},
  goals:fd=>{const t={focus:+val(fd,'focus')||25,brk:+val(fd,'brk')||5,long:+val(fd,'long')||15};saveProfile({dailyGoal:+val(fd,'dailyGoal')||120,targetGpa:+val(fd,'targetGpa')||0,timer:t});
    const st=timerState();if(!st.running){Object.assign(st,{focus:t.focus,brk:t.brk,long:t.long,remain:(st.phase==='focus'?t.focus:st.phase==='long'?t.long:t.brk)*60,preset:t.focus===25&&t.brk===5?'25/5':t.focus===50&&t.brk===10?'50/10':'custom'});ls('timer',st)}toast('Saved')},
  mark:fd=>{const id=val(fd,'id'),old=get('marks',id)||{},s=subj(val(fd,'subjectId'));put('marks',Object.assign({},old,{subjectId:val(fd,'subjectId'),semesterId:s?s.semesterId:cur(),title:val(fd,'title'),category:val(fd,'category'),score:+val(fd,'score'),outOf:+val(fd,'outOf')||100,weight:val(fd,'weight')===''?'':+val(fd,'weight')}));toast('Mark saved')},
  sem:fd=>{const id=val(fd,'id'),old=get('semesters',id)||{};const s=put('semesters',Object.assign({},old,{name:val(fd,'name'),start:val(fd,'start'),end:val(fd,'end'),gpa:val(fd,'gpa')===''?null:+val(fd,'gpa'),credits:val(fd,'credits')}));if(!id&&fd.get('makeCur'))saveProfile({currentSemesterId:s.id});toast(id?'Saved':'Semester created')},
  reminder:fd=>{const id=val(fd,'id'),old=get('reminders',id)||{};put('reminders',Object.assign({},old,{title:val(fd,'title'),at:val(fd,'at'),note:val(fd,'note'),done:false}));toast('Reminder set for '+F.dt(parseD(val(fd,'at'))))},
  profile:fd=>{saveProfile({name:val(fd,'name'),institution:val(fd,'institution'),programme:val(fd,'programme'),currentSemesterId:val(fd,'currentSemesterId')||cur()});toast('Profile saved');return false},
  scale:(fd,f)=>{const rows=[];$$('#scaleRows tr').forEach(tr=>{const [l,m,p]=$$('input',tr).map(i=>i.value.trim());if(l!==''&&m!==''&&p!=='')rows.push({letter:l,min:+m,points:+p})});
    if(!rows.length){toast('Add at least one grade.','bad');return false}saveProfile({scale:rows.sort((a,b)=>b.min-a.min),scaleName:'custom'});toast('Grading scale saved');return false},
  move:(fd,f)=>{const [sid,fid]=(fd.get('dest')||'|').split('|'),kind=f.dataset.kind,item=get(kind==='folder'?'folders':'files',f.dataset.id);
    if(kind==='folder'){let p=get('folders',fid);while(p){if(p.id===item.id){toast('A folder cannot go inside itself.','bad');return false}p=get('folders',p.parentId)}
      const mv=(fo,s)=>{put('folders',Object.assign({},fo,{subjectId:s||null}),true);all('files').filter(x=>x.folderId===fo.id).forEach(x=>put('files',Object.assign({},x,{subjectId:s||null}),true));all('folders').filter(x=>x.parentId===fo.id).forEach(x=>mv(x,s))};
      mv(item,sid);put('folders',Object.assign({},get('folders',item.id),{parentId:fid||null}))}
    else put('files',Object.assign({},item,{subjectId:sid||null,folderId:fid||null,semesterId:subj(sid)?subj(sid).semesterId:item.semesterId}));
    toast('Moved')},
  pin:async fd=>{const a=val(fd,'p1'),b=val(fd,'p2');if(a!==b){toast('The PINs do not match.','bad');return false}saveProfile({pin:await hashPin(a)});unlocked=true;try{sessionStorage.setItem('campusos:unlocked','1')}catch(e){}closeSheet();toast('PIN set');return false}
};

/* ---------- global events ---------- */
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]');if(!el)return;
  const fn=ACT[el.dataset.act];if(!fn)return;
  if(el.tagName==='A'&&el.dataset.act!=='closeSheet')ev.preventDefault();
  if(el.tagName==='BUTTON'||el.classList.contains('li')||el.classList.contains('fi')||el.dataset.act==='setUi')ev.preventDefault();
  ev.stopPropagation();
  try{fn(el,ev)}catch(e){console.error(e);toast('Something went wrong. Please try again.','bad')}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&!$('#sheetWrap').hidden){closeSheet();return}
  const tg=ev.target,typing=/INPUT|TEXTAREA|SELECT/.test(tg.tagName);
  if(!typing&&(ev.key==='/'||((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'))&&S.ready&&S.profile&&S.profile.onboarded){ev.preventDefault();searchSheet();return}
  if((ev.key==='Enter'||ev.key===' ')&&tg.matches('[tabindex="0"][data-act]')){ev.preventDefault();tg.click()}
});
document.addEventListener('submit',async ev=>{
  const f=ev.target,name=f.dataset.form;if(!name||!FORMS[name])return;ev.preventDefault();
  try{const r=await FORMS[name](new FormData(f),f);if(r!==false&&f.closest('#sheet'))closeSheet()}catch(e){console.error(e);toast('Could not save. Please check the form and try again.','bad')}
});
let srchT=0;
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.dataset.live){const o=document.getElementById(t.dataset.live);if(o)o.textContent=t.value+'%'}
  if(t.matches('input[type=radio][name=color]')){$$('.acc',t.closest('.row')).forEach(x=>x.classList.toggle('on',false));t.nextElementSibling.classList.add('on')}
  if(t.matches('[data-gsearch]')){clearTimeout(srchT);srchT=setTimeout(()=>doSearch(t.value),120);return}
  if(t.matches('[data-ui]')){S.ui[t.dataset.ui]=t.value;clearTimeout(srchT);srchT=setTimeout(render,180)}
});
document.addEventListener('change',async ev=>{
  const t=ev.target;
  if(t.matches('select[data-ui]')){S.ui[t.dataset.ui]=t.value;render();return}
  if(t.matches('[data-notif]')){const n=Object.assign({},notifPrefs(),{[t.dataset.notif]:t.checked});saveProfile({notif:n});return}
  if(t.dataset.actChange==='timerSubj'){const st=timerState();st.subjectId=t.value;setTimer(st);return}
  if(t.dataset.actChange==='asgProg'){const a=get('assignments',t.dataset.id);const p=+t.value;put('assignments',Object.assign({},a,{progress:p,status:p>=100?'Almost Completed':p>=70?'Almost Completed':p>0?'In Progress':'Not Started'}),true);queueRender();return}
  if(t.dataset.actChange==='pickAtt'){if(!t.value)return;const h=$('#attV'),L=JSON.parse(h.value);if(!L.includes(t.value))L.push(t.value);h.value=JSON.stringify(L);$('#attList').innerHTML=attList(L);t.querySelector(`option[value="${t.value}"]`).remove();t.value='';return}
  if(t.dataset.actChange==='scalePreset'){const sc=SCALES[t.value];if(!sc)return;$('#scaleRows').innerHTML=sc.rows.map((r,i)=>scaleRow({letter:r[0],min:r[1],points:r[2]},i)).join('');toast('Preset loaded. Press Save scale to keep it.');return}
  if(t.matches('input[data-upload]')&&t.files.length){
    let sid=t.dataset.sid||null,fid=t.dataset.fid||null,aid=t.dataset.aid||null;
    if(t.dataset.fromForm){sid=$('#upF select').value||null;closeSheet()}
    if(aid){sid=($('#asgSubj')&&$('#asgSubj').value)||null}
    const files=[...t.files];t.value='';
    const out=await uploadFiles(files,{subjectId:sid,folderId:fid,assignmentId:aid});
    if(aid&&$('#attV')){const L=JSON.parse($('#attV').value).concat(out.map(f=>f.id));$('#attV').value=JSON.stringify(L);$('#attList').innerHTML=attList(L)}
    return}
  if(t.matches('input[data-avatar]')&&t.files[0]){const f=t.files[0];t.value='';const r=await uploadAvatar(f);return}
  if(t.matches('input[data-import]')&&t.files[0]){const f=t.files[0];t.value='';importJson(f)}
});
async function uploadAvatar(f){const ext=extOf(f.name),type=OKT[ext];if(!type||!/^image\//.test(type)){toast('Choose a PNG, JPG or WebP image.','bad');return}
  if(S.mode==='local'){try{const bm=await createImageBitmap(f);const c=document.createElement('canvas'),z=256,sc=Math.max(z/bm.width,z/bm.height);c.width=c.height=z;c.getContext('2d').drawImage(bm,(z-bm.width*sc)/2,(z-bm.height*sc)/2,bm.width*sc,bm.height*sc);saveProfile({avatarData:c.toDataURL('image/jpeg',.85)});toast('Photo updated')}catch(e){toast('Could not read that image.','bad')}return}
  const a=await claude.use('assets').catch(()=>null);if(!a){toast('Photo upload is not available here.','bad');return}
  try{const old=S.profile.avatar;const r=await a.upload(f,{type});saveProfile({avatar:r.id});if(old){try{await a.delete(old)}catch(e){}}toast('Photo updated')}catch(e){toast('Could not upload the photo.','bad')}}
['dragover','dragleave','drop'].forEach(n=>document.addEventListener(n,ev=>{
  const z=ev.target.closest&&ev.target.closest('[data-drop]');if(!z)return;ev.preventDefault();
  if(n==='dragover')z.classList.add('over');else z.classList.remove('over');
  if(n==='drop'&&ev.dataTransfer.files.length){let sid=z.dataset.sid||null;if($('#upF')){sid=$('#upF select').value||null;closeSheet()}uploadFiles(ev.dataTransfer.files,{subjectId:sid,folderId:z.dataset.fid||null})}
}));
window.addEventListener('hashchange',()=>{parseRoute();closeSheet();render();if(S.scrollTo){const el=document.getElementById(S.scrollTo);S.scrollTo=null;el&&el.scrollIntoView({behavior:'smooth'})}});
window.addEventListener('scroll',()=>{const t=$('#top');t&&t.classList.toggle('scrolled',window.scrollY>4)},{passive:true});
AFTER.push(timerUI);

/* ---------- start ---------- */
async function boot(){
  applyTheme();parseRoute();
  const msg=t=>{const m=$('#bootMsg');if(m)m.textContent=t};
  let db=null,user=null,uid=null,localBtn=false;
  const slow=setTimeout(()=>{msg('Still connecting to your account…');const v=$('#view .boot');if(v&&!localBtn){localBtn=true;v.insertAdjacentHTML('beforeend','<button class="btn" id="goLocal" style="margin-top:12px">Use on this device only</button>');$('#goLocal').onclick=()=>startLocal()}},10000);
  let started=false;
  const startLocal=()=>{if(started)return;started=true;clearTimeout(slow);S.mode='local';loadLocal();finish()};
  if(NATIVE||!window.claude||!window.claude.use){startLocal();return}
  try{[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(user)uid=await user.id()}catch(e){console.error(e)}
  if(started)return;
  if(!db||!uid){startLocal();return}
  msg('Loading your data…');
  const ok=await connectCloud(db,uid);
  if(started)return;started=true;clearTimeout(slow);
  if(!ok){S.mode='local';loadLocal();toast('Could not reach your saved data, so CampusOS is running on this device only for now.','bad',null,8000)}else S.mode='cloud';
  finish();
}
async function finish(){
  if(!S.profile)S.profile=null;else S.profile=Object.assign(defaultProfile(),S.profile);
  S.ready=true;applyTheme();
  if(S.profile&&S.profile.onboarded&&!cur()&&semesters()[0])S.profile.currentSemesterId=semesters()[0].id;
  if(S.profile&&S.profile.onboarded&&!semesters().length){const s=put('semesters',{name:'Semester 1',start:todayS(),end:ymd(addDays(new Date(),120))},true);saveProfile({currentSemesterId:s.id},true)}
  if(S.mode==='local')S.assetsOk=true;
  if(NATIVE){document.documentElement.classList.add('native');const LN=CP('LocalNotifications');if(LN){LN.checkPermissions().then(r=>{S.caps.lnPerm=r.display;if(r.display==='prompt'&&S.profile&&S.profile.onboarded)enableNotifs();else nativeSchedule(true);queueRender()}).catch(()=>{})}
    const App=CP('App');if(App)App.addListener('backButton',()=>{if(!$('#sheetWrap').hidden)closeSheet();else if(S.route!=='home')history.back();else App.minimizeApp()})}
  render();
  if(S.profile&&S.profile.pin&&!unlocked)showLock();
  setInterval(timerTick,1000);setInterval(remTick,20000);setTimeout(remTick,2500);
  setInterval(()=>{if(S.profile&&S.profile.onboarded&&$('#sheetWrap').hidden&&(S.route==='home'||S.route==='calendar'))queueRender()},60000);
  // optional capabilities
  if(!NATIVE&&window.claude&&claude.use){
    claude.use('assets').then(a=>{S.assetsOk=!!a||S.mode==='local';if(a&&S.mode!=='local')a.list().then(r=>{S.usage=r.usage;queueRender()}).catch(()=>{});queueRender()}).catch(()=>{});
    claude.use('desktop').then(async d=>{S.caps.desktop=d||null;if(!d)return;
      try{S.caps.installState=await d.install.state()}catch(e){}
      if(d.notification){try{d.app.dock.setIcon(drawIcon(256)).catch(()=>{});d.window.setOptions({width:1200,height:820,minWidth:380,minHeight:560}).catch(()=>{});S.caps.deskPerm=await d.permissions.state('notifications')}catch(e){}deskStatus()}
      queueRender()}).catch(()=>{});
  }
}
boot();
