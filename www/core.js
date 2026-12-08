'use strict';
/* ===== CampusOS core: utilities, data store, derived data, reminders, files ===== */
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const CPC={};const CP=n=>{if(!NATIVE)return null;if(!CPC[n])CPC[n]=Capacitor.registerPlugin?Capacitor.registerPlugin(n):(Capacitor.Plugins||{})[n];return CPC[n]||null};
const ACCEPT=NATIVE?'':'.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg,.mp4,.webm,.txt,.md,.csv,.json';
/* on-device file store (IndexedDB) used by the phone app and offline mode */
const IDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open('campusos-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('blobs',mode),st=t.objectStore('blobs'),q=fn(st);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})},
  put(k,v){return this.tx('readwrite',s=>s.put(v,k))},get(k){return this.tx('readonly',s=>s.get(k))},del(k){return this.tx('readwrite',s=>s.delete(k))}};
const OURL=new Map();
async function localUrl(f){if(OURL.has(f.id))return OURL.get(f.id);const b=await IDB.get(f.id);if(!b)return '';const u=URL.createObjectURL(b);OURL.set(f.id,u);return u}
async function fileBlob(f){if(f.local)return await IDB.get(f.id);return await (await fetch('/_blob/'+f.assetId)).blob()}
const TYPES=['semesters','subjects','assignments','exams','events','notes','files','folders','sessions','plans','marks','reminders'];
const S={mode:null,ready:false,uid:null,profile:null,d:{},route:'home',arg:null,caps:{},assetsOk:false,
  ui:{asgTab:'upcoming',asgSubj:'',asgSort:'due',calView:'month',calDate:null,subjTab:'overview',folder:null,fileQ:'',studyView:'day',noteQ:'',filesSubj:'',examTab:'upcoming'}};
TYPES.forEach(t=>S.d[t]=new Map());

/* ---------- small helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function nid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
const pad=n=>String(n).padStart(2,'0');
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function hm(d){return pad(d.getHours())+':'+pad(d.getMinutes())}
function parseD(s){if(!s)return null;const [a,b]=String(s).split('T');const p=a.split('-').map(Number);if(p.length<3||p.some(isNaN))return null;let h=0,mi=0;if(b){const q=b.split(':').map(Number);h=q[0]||0;mi=q[1]||0}return new Date(p[0],p[1]-1,p[2],h,mi)}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function sod(d){const x=new Date(d);x.setHours(0,0,0,0);return x}
function dayDiff(a,b){return Math.round((sod(b)-sod(a))/864e5)}
function todayS(){return ymd(new Date())}
function mins(t){if(!t)return null;const [h,m]=t.split(':').map(Number);return h*60+(m||0)}
const F={
  date:d=>d.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}),
  dateY:d=>d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}),
  long:d=>d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}),
  month:d=>d.toLocaleDateString(undefined,{month:'long',year:'numeric'}),
  wd:d=>d.toLocaleDateString(undefined,{weekday:'short'}),
  time:d=>d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}),
  t:s=>{if(!s)return '';const [h,m]=s.split(':').map(Number);const d=new Date();d.setHours(h,m||0,0,0);return F.time(d)},
  dt:d=>F.date(d)+', '+F.time(d),
  size:b=>{b=+b||0;if(b<1024)return b+' B';if(b<1048576)return (b/1024).toFixed(0)+' KB';if(b<1073741824)return (b/1048576).toFixed(1)+' MB';return (b/1073741824).toFixed(2)+' GB'},
  mins:m=>{m=Math.round(m||0);if(m<60)return m+'m';const h=Math.floor(m/60),r=m%60;return h+'h'+(r?' '+r+'m':'')}
};
function countdown(due){
  const now=new Date(),ms=due-now,dd=dayDiff(now,due);
  if(ms<0){const h=-ms/36e5;return h<24?{n:Math.max(1,Math.round(h)),u:'h late',cls:'hot',late:true}:{n:Math.round(h/24),u:(Math.round(h/24)===1?'day':'days')+' late',cls:'hot',late:true}}
  if(ms<36e5)return {n:Math.max(1,Math.round(ms/6e4)),u:'min left',cls:'hot'};
  if(dd===0)return {n:Math.round(ms/36e5),u:'hrs left',cls:'hot'};
  return {n:dd,u:dd===1?'day left':'days left',cls:dd<=3?'warm':''};
}
function remainTxt(due){
  let ms=due-Date.now();const late=ms<0;ms=Math.abs(ms);
  const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
  const s=d?d+' day'+(d>1?'s':'')+(h?' '+h+' hour'+(h>1?'s':''):''):h?h+' hour'+(h>1?'s':'')+(m?' '+m+' min':''):Math.max(1,m)+' min';
  return late?'overdue by '+s:s+' left';
}
function cdHTML(due){const c=countdown(due);return `<div class="cd ${c.cls}"><b>${c.n}</b><small>${esc(c.u)}</small></div>`}
function lum(hex){const h=hex.replace('#','');const [r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*r+.7152*g+.0722*b}
function ls(k,v){try{if(v===undefined){const x=localStorage.getItem('campusos:'+k);return x?JSON.parse(x):null}localStorage.setItem('campusos:'+k,JSON.stringify(v))}catch(e){return null}}

const COLORS=['#e6261f','#0a5cff','#ffb400','#00a05a','#9b51e0','#ff6a13','#00a0b0','#e0115f','#6b7a00','#8a5a44','#3d4bd6','#2e8b57'];
const ACCENTS=[['Metro blue','#0a5cff'],['Signal red','#e6261f'],['Line green','#00a05a'],['Teal','#0891b2'],['Violet','#6d4aff'],['Rose','#db2777'],['Amber','#ffb400'],['Graphite','#3b414d']];
const PRIOS=['Low','Medium','High','Urgent'];
const STATUSES=[['Not Started',0],['In Progress',35],['Almost Completed',80],['Submitted',100],['Completed',100]];
const SCALES={
  std:{name:'4.0 scale (common)',rows:[['A+',90,4],['A',80,4],['A-',75,3.7],['B+',70,3.3],['B',65,3],['B-',60,2.7],['C+',55,2.3],['C',50,2],['D',40,1],['F',0,0]]},
  five:{name:'5.0 scale (NUS / NTU style)',rows:[['A+',85,5],['A',80,5],['A-',75,4.5],['B+',70,4],['B',65,3.5],['B-',60,3],['C+',55,2.5],['C',50,2],['D+',45,1.5],['D',40,1],['F',0,0]]},
  pct:{name:'Percentage only (4.0 points)',rows:[['A',70,4],['B',60,3],['C',50,2],['D',40,1],['F',0,0]]}
};
const OFFS=[['d7',10080,'7 days before'],['d3',4320,'3 days before'],['d1',1440,'1 day before'],['h12',720,'12 hours before'],['h1',60,'1 hour before']];
function defaultProfile(){return {name:'',institution:'',programme:'',avatar:null,currentSemesterId:null,theme:'auto',accent:'#0a5cff',
  notif:{enabled:true,d7:true,d3:true,d1:true,h12:true,h1:true,exams:true,plans:true,classes:true,classLead:15,timer:true,sound:true},
  scale:SCALES.std.rows.map(r=>({letter:r[0],min:r[1],points:r[2]})),scaleName:'std',targetGpa:3.5,dailyGoal:120,timer:{focus:25,brk:5,long:15},onboarded:false,pin:null}}

/* ---------- store ---------- */
const store={db:null,root:null,q:{},loaded:new Set(),err:null};
function all(t){return [...S.d[t].values()]}
function get(t,id){return id?S.d[t].get(id):null}
function cur(){return S.profile&&S.profile.currentSemesterId}
function inSem(t,sem){const c=sem||cur();return all(t).filter(x=>x.semesterId===c)}
function clone(o){return JSON.parse(JSON.stringify(o))}

let rq=0;
function queueRender(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;if(S.ready)render()})}
function put(t,obj,quiet){
  obj=Object.assign({},obj);
  if(!obj.id)obj.id=nid();
  if(!obj.createdAt)obj.createdAt=Date.now();
  obj.updatedAt=Date.now();
  S.d[t].set(obj.id,obj);
  if(!quiet)queueRender();
  persist(t,obj);
  return obj;
}
function del(t,id){
  S.d[t].delete(id);queueRender();
  if(S.mode==='local'){saveLocal();return Promise.resolve()}
  const key=t+'/'+id;
  return store.q[key]=(store.q[key]||Promise.resolve()).then(()=>store.root.collection(t).doc(id).delete()).catch(e=>writeErr(e));
}
function persist(t,obj,retry){
  if(S.mode==='local'){saveLocal();return}
  const key=t+'/'+obj.id,body=clone(obj);
  store.q[key]=(store.q[key]||Promise.resolve()).then(()=>store.root.collection(t).doc(obj.id).set(body)).catch(e=>{
    if(e&&e.code==='unavailable'&&!retry)setTimeout(()=>persist(t,obj,1),800+Math.random()*900);else writeErr(e);
  });
}
const later={};
function putLater(t,obj,ms){S.d[t].set(obj.id,Object.assign({},obj,{updatedAt:Date.now()}));clearTimeout(later[t+obj.id]);later[t+obj.id]=setTimeout(()=>put(t,S.d[t].get(obj.id),true),ms||700)}
function saveProfile(patch,quiet){
  S.profile=Object.assign({},S.profile||defaultProfile(),patch);
  if(!quiet)queueRender();
  if(S.mode==='local'){saveLocal();return}
  const body=clone(S.profile);
  store.q.profile=(store.q.profile||Promise.resolve()).then(()=>store.root.set(body)).catch(e=>writeErr(e));
}
function writeErr(e){
  const c=e&&e.code;
  if(c==='quota_exceeded')toast('Storage is full, so this could not be saved. Delete some old items or files and try again.','bad');
  else if(c==='invalid_argument')toast('This change could not be saved. Your account may have view-only access to this app.','bad');
  else if(c==='revoked'||c==='not_granted')toast('Lost the connection to your account. Reload CampusOS to reconnect.','bad');
  else toast('Could not save just now. Check your connection, then try again.','bad');
  console.error(e);
}
let lsT=0;
function saveLocal(){clearTimeout(lsT);lsT=setTimeout(()=>{const o={profile:S.profile,d:{}};TYPES.forEach(t=>o.d[t]=all(t));try{localStorage.setItem('campusos:local',JSON.stringify(o))}catch(e){toast('This device is out of space for CampusOS data.','bad')}},250)}
function loadLocal(){let o=null;try{o=JSON.parse(localStorage.getItem('campusos:local')||'null')}catch(e){}
  S.profile=o&&o.profile||null;TYPES.forEach(t=>{S.d[t]=new Map(((o&&o.d&&o.d[t])||[]).map(x=>[x.id,x]))})}
function connectCloud(db,uid){
  store.db=db;S.uid=uid;store.root=db.doc('data/users/'+uid+'/profile');
  return new Promise(res=>{
    const need=TYPES.length+1;let done=false;
    const check=()=>{if(!done&&store.loaded.size>=need){done=true;res(true)}};
    const fail=e=>{console.error(e);store.err=e;if(!done){done=true;res(false)}else toast('Live sync stopped. Reload CampusOS to reconnect.','bad')};
    store.root.onSnapshot(s=>{S.profile=s.exists?Object.assign(defaultProfile(),s.data()):S.profile;store.loaded.add('profile');if(S.ready){applyTheme();queueRender()}check()},fail);
    TYPES.forEach(t=>store.root.collection(t).onSnapshot(snap=>{
      const m=new Map();snap.docs.forEach(d=>{const v=d.data();if(v)m.set(d.id,Object.assign({},v,{id:d.id}))});
      // keep notes being typed
      for(const k in later){if(k.startsWith(t)){const id=k.slice(t.length);if(S.d[t].has(id))m.set(id,S.d[t].get(id))}}
      S.d[t]=m;store.loaded.add(t);queueRender();check();
    },fail));
  });
}

/* ---------- derived ---------- */
const subj=id=>get('subjects',id);
const sName=id=>{const s=subj(id);return s?s.name:'General'};
const sColor=id=>{const s=subj(id);return s?s.color:'#8a94a6'};
function subjects(sem){return inSem('subjects',sem).sort((a,b)=>a.name.localeCompare(b.name))}
function semesters(){return all('semesters').sort((a,b)=>(b.start||'').localeCompare(a.start||'')||(b.createdAt-a.createdAt))}
function curSem(){return get('semesters',cur())}
const isDone=a=>a.status==='Completed'||a.status==='Submitted';
function asgs(sem){return inSem('assignments',sem)}
function dueOf(a){return parseD(a.due)}
function buckets(list){const now=new Date();const o={all:list,upcoming:[],overdue:[],completed:[]};
  list.forEach(a=>{if(isDone(a))o.completed.push(a);else if(a.due&&dueOf(a)<now)o.overdue.push(a);else o.upcoming.push(a)});return o}
function byDue(a,b){return (a.due||'9999').localeCompare(b.due||'9999')}
const PW={Urgent:4,High:3,Medium:2,Low:1};
function examPrep(e){const t=(e.topics||[]),c=(e.checklist||[]);const n=t.length+c.length;if(!n)return 0;return Math.round((t.filter(x=>x.done).length+c.filter(x=>x.done).length)/n*100)}
function examDate(e){return parseD(e.date+(e.time?'T'+e.time:'T09:00'))}
function upcomingExams(sem){const now=sod(new Date());return inSem('exams',sem).filter(e=>e.date&&parseD(e.date)>=now).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))}
function occ(ds){
  const d=parseD(ds),dow=d.getDay()||7,out=[],c=cur();
  all('events').forEach(e=>{
    if(e.kind==='class'){
      if(e.semesterId!==c)return;
      if(classOn(e,ds,dow))
        out.push({k:'class',start:e.start,end:e.end,title:sName(e.subjectId)+(e.title?' · '+e.title:''),sub:e.location||'',color:sColor(e.subjectId),ref:['events',e.id]});
    }else{
      const ok=e.date===ds||(e.repeat==='weekly'&&e.date&&ds>e.date&&(parseD(e.date).getDay()||7)===dow&&(!e.until||ds<=e.until));
      if(ok)out.push({k:'event',start:e.allDay?null:e.start,end:e.allDay?null:e.end,title:e.title,sub:e.location||'',color:e.color||'#3b414d',ref:['events',e.id]});
    }
  });
  inSem('exams').forEach(e=>{if(e.date===ds){const st=e.time||'09:00';const en=hm(new Date(parseD(ds+'T'+st).getTime()+(+e.duration||120)*6e4));out.push({k:'exam',start:st,end:en,title:'Exam · '+(e.title||sName(e.subjectId)),sub:e.venue||'',color:sColor(e.subjectId),ref:['exams',e.id]})}});
  inSem('assignments').forEach(a=>{if(a.due&&a.due.slice(0,10)===ds)out.push({k:'due',start:a.due.slice(11,16)||null,end:null,title:'Due · '+a.title,sub:sName(a.subjectId),color:sColor(a.subjectId),ref:['assignments',a.id],done:isDone(a)})});
  all('plans').forEach(p=>{if(p.date===ds){const en=p.start?hm(new Date(parseD(ds+'T'+p.start).getTime()+(+p.minutes||60)*6e4)):null;out.push({k:'study',start:p.start||null,end:en,title:'Study · '+(p.title||sName(p.subjectId)),sub:F.mins(p.minutes),color:sColor(p.subjectId),ref:['plans',p.id],done:p.done})}});
  return out.sort((a,b)=>(a.start||'00:00').localeCompare(b.start||'00:00'));
}
function classOn(e,ds,dow){dow=dow||(parseD(ds).getDay()||7);return (e.days||[]).includes(dow)&&(!e.startDate||ds>=e.startDate)&&(!e.endDate||ds<=e.endDate)&&!(e.skip||[]).includes(ds)}
function classesOn(ds){const dow=parseD(ds).getDay()||7;return inSem('events').filter(e=>e.kind==='class'&&(e.days||[]).includes(dow)&&(!e.startDate||ds>=e.startDate)&&(!e.endDate||ds<=e.endDate)).map(e=>Object.assign({},e,{cancelled:(e.skip||[]).includes(ds)})).sort((a,b)=>(a.start||'').localeCompare(b.start||''))}
function nextClass(){const now=new Date(),nm=now.getHours()*60+now.getMinutes();for(let i=0;i<8;i++){const ds=ymd(addDays(now,i));const L=classesOn(ds).filter(e=>!e.cancelled&&(i>0||mins(e.end||e.start)>nm));if(L.length)return {e:L[0],ds,live:i===0&&mins(L[0].start)<=nm}}return null}
function studyByDay(n){const o=[];for(let i=n-1;i>=0;i--){const d=addDays(new Date(),-i),ds=ymd(d);o.push({d,ds,m:all('sessions').filter(s=>s.date===ds).reduce((a,s)=>a+(+s.minutes||0),0),done:all('assignments').filter(a=>a.completedAt&&ymd(new Date(a.completedAt))===ds).length})}return o}
function streak(){const days=new Set(all('sessions').map(s=>s.date));let n=0,d=new Date();if(!days.has(ymd(d)))d=addDays(d,-1);while(days.has(ymd(d))){n++;d=addDays(d,-1)}return n}
function weekStart(d){const x=sod(d);const w=(x.getDay()+6)%7;return addDays(x,-w)}
function minutesFor(sid,fromDs){return all('sessions').filter(s=>s.subjectId===sid&&s.date>=fromDs).reduce((a,s)=>a+(+s.minutes||0),0)}

/* grades */
function scale(){return (S.profile&&S.profile.scale&&S.profile.scale.length?S.profile.scale:defaultProfile().scale).slice().sort((a,b)=>b.min-a.min)}
function maxPts(){return Math.max(...scale().map(g=>+g.points||0),4)}
function gradeFor(p){const sc=scale();return sc.find(g=>p>=g.min)||sc[sc.length-1]}
function marksOf(sid){return all('marks').filter(m=>m.subjectId===sid&&+m.outOf>0)}
function subjPct(sid){const ms=marksOf(sid);if(!ms.length)return null;const W=ms.reduce((s,m)=>s+(+m.weight||0),0);
  if(W>0){let s=0;ms.forEach(m=>{s+=(+m.score/+m.outOf)*(+m.weight||0)});return s/W*100}
  return ms.reduce((s,m)=>s+(+m.score/+m.outOf),0)/ms.length*100}
function subjGrade(s){if(s.finalGrade){const g=scale().find(x=>x.letter===s.finalGrade);if(g)return {letter:g.letter,points:+g.points,pct:subjPct(s.id),final:true}}
  const p=subjPct(s.id);if(p==null)return null;const g=gradeFor(p);return {letter:g.letter,points:+g.points,pct:p}}
function semGPA(semId){let cr=0,pts=0;all('subjects').filter(x=>x.semesterId===semId).forEach(s=>{const g=subjGrade(s),c=+s.credits||0;if(g&&c){cr+=c;pts+=c*g.points}});
  if(cr)return {gpa:pts/cr,cr};const sem=get('semesters',semId);if(sem&&sem.gpa!=null&&sem.gpa!==''&&+sem.credits)return {gpa:+sem.gpa,cr:+sem.credits,manual:true};return null}
function cgpa(){let cr=0,pts=0;all('semesters').forEach(s=>{const g=semGPA(s.id);if(g){cr+=g.cr;pts+=g.gpa*g.cr}});return cr?{gpa:pts/cr,cr}:null}

function attention(){
  const now=new Date(),wk=ymd(addDays(now,-6));
  const totalWk=all('sessions').filter(s=>s.date>=wk).length;
  return subjects().map(s=>{let sc=0;const why=[];
    const A=asgs().filter(a=>a.subjectId===s.id&&!isDone(a));
    const od=A.filter(a=>a.due&&dueOf(a)<now).length;if(od){sc+=3*od;why.push(od+' overdue')}
    const soon=A.filter(a=>a.due&&dueOf(a)>=now&&dayDiff(now,dueOf(a))<=3).length;if(soon){sc+=soon;why.push(soon+' due within 3 days')}
    const ex=upcomingExams().find(e=>e.subjectId===s.id);
    if(ex){const dd=dayDiff(now,parseD(ex.date)),p=examPrep(ex);if(dd<=21&&p<60){sc+=3;why.push('exam in '+dd+' day'+(dd===1?'':'s')+', '+p+'% prepared')}}
    const g=subjGrade(s);if(g&&g.pct!=null&&g.pct<55){sc+=2;why.push('scoring '+Math.round(g.pct)+'%')}
    if(totalWk&&!minutesFor(s.id,wk)&&(A.length||ex)){sc+=1;why.push('no study time this week')}
    return {s,sc,why}}).filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc).slice(0,3);
}

/* ---------- reminders & notifications ---------- */
function notifPrefs(){return Object.assign(defaultProfile().notif,(S.profile&&S.profile.notif)||{})}
function reminderQueue(){
  const p=notifPrefs(),q=[],archived=new Set(all('semesters').filter(s=>s.archived).map(s=>s.id));
  all('assignments').forEach(a=>{if(isDone(a)||!a.due||archived.has(a.semesterId))return;const due=dueOf(a);
    let offs=[];if(p.enabled&&!(a.remind&&a.remind.off))offs=OFFS.filter(o=>p[o[0]]).map(o=>o[1]);
    ((a.remind&&a.remind.custom)||[]).forEach(m=>offs.push(+m));
    [...new Set(offs)].forEach(m=>q.push({key:'a:'+a.id+':'+m+':'+a.due,at:new Date(due-m*6e4),kind:'Deadline',title:a.title,
      body:()=>sName(a.subjectId)+' · due '+F.dt(due)+' · '+(a.priority||'Medium')+' priority · '+remainTxt(due),ref:['assignments',a.id]}))});
  if(p.enabled&&p.exams)all('exams').forEach(e=>{if(!e.date||archived.has(e.semesterId))return;const at=examDate(e);
    [[10080,'1 week'],[1440,'tomorrow'],[120,'in 2 hours']].forEach(([m])=>q.push({key:'e:'+e.id+':'+m+':'+e.date+e.time,at:new Date(at-m*6e4),kind:'Exam',title:(e.title||sName(e.subjectId)+' exam'),
      body:()=>sName(e.subjectId)+' · '+F.dt(at)+(e.venue?' · '+e.venue:'')+' · '+examPrep(e)+'% prepared · '+remainTxt(at),ref:['exams',e.id]}))});
  all('reminders').forEach(r=>{if(r.done||!r.at)return;const at=parseD(r.at);q.push({key:'r:'+r.id+':'+r.at,at,kind:'Reminder',title:r.title,body:()=>(r.note?r.note+' · ':'')+F.dt(at),ref:['reminders',r.id]})});
  if(p.classes){const lead=+p.classLead||15,now=new Date();for(let i=0;i<8;i++){const ds=ymd(addDays(now,i));classesOn(ds).forEach(e=>{if(e.cancelled||!e.start||archived.has(e.semesterId))return;const at=parseD(ds+'T'+e.start);
    q.push({key:'c:'+e.id+':'+ds+e.start+':'+lead,at:new Date(at-lead*6e4),kind:'Class',title:sName(e.subjectId)+(e.title?' '+e.title:''),body:()=>F.t(e.start)+'–'+F.t(e.end)+(e.location?' · '+e.location:'')+(e.lecturer?' · '+e.lecturer:'')+' · starts in '+lead+' min',ref:['events',e.id]})})}}
  if(p.enabled&&p.plans)all('plans').forEach(pl=>{if(pl.done||!pl.start)return;const at=parseD(pl.date+'T'+pl.start);q.push({key:'p:'+pl.id+':'+pl.date+pl.start,at:new Date(at-6e5),kind:'Study plan',title:'Study: '+(pl.title||sName(pl.subjectId)),body:()=>'Starts '+F.time(at)+' · '+F.mins(pl.minutes)+' planned',ref:['plans',pl.id]})});
  return q.sort((a,b)=>a.at-b.at);
}
const fired=new Set(ls('fired')||[]);
function remTick(){
  if(!S.ready||!S.profile||!S.profile.onboarded)return;
  const now=Date.now(),q=reminderQueue();
  if(!ls('firedInit')){q.forEach(r=>{if(r.at<=now)fired.add(r.key)});ls('firedInit',1);ls('fired',[...fired].slice(-800));return}
  let ch=false;
  q.forEach(r=>{if(r.at<=now&&!fired.has(r.key)){fired.add(r.key);ch=true;if(now-r.at<6*36e5)deliver(r.kind+': '+r.title,r.body(),r.ref)}});
  if(ch)ls('fired',[...fired].slice(-800));
  deskStatus();
}
function inbox(){return ls('inbox')||[]}
async function deliver(title,body,ref){
  const ib=inbox();ib.unshift({title,body,at:Date.now(),ref});ls('inbox',ib.slice(0,40));ls('unread',(ls('unread')||0)+1);
  let shown=NATIVE;const dk=S.caps.desktop;
  if(dk&&dk.notification){try{await dk.notification.show({body:(title+' — '+body).slice(0,300)});shown=true}catch(e){}}
  if(!shown&&'Notification' in window&&Notification.permission==='granted'){try{new Notification(title,{body,tag:title});shown=true}catch(e){}}
  if(notifPrefs().sound)chime();
  toast(title+' · '+body,'',ref?['Open',()=>openRef(ref)]:null,9000);
  queueRender();
}
let actx=null;
function chime(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[660,880,990].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,t+i*.16);g.gain.linearRampToValueAtTime(.18,t+i*.16+.02);g.gain.exponentialRampToValueAtTime(.001,t+i*.16+.5);o.connect(g).connect(actx.destination);o.start(t+i*.16);o.stop(t+i*.16+.55)})}catch(e){}}
function notifState(){
  if(NATIVE)return S.caps.lnPerm||'prompt';
  const dk=S.caps.desktop;
  if(dk&&dk.notification)return S.caps.deskPerm||'prompt';
  if(!('Notification' in window))return 'unsupported';
  return Notification.permission;
}
async function enableNotifs(){
  if(NATIVE){const LN=CP('LocalNotifications');try{const r=await LN.requestPermissions();S.caps.lnPerm=r.display;
    try{const ex=await LN.checkExactNotificationSetting();if(ex&&ex.exact_alarm&&ex.exact_alarm!=='granted'){toast('One more step: allow "Alarms and reminders" so reminders arrive on time.');await LN.changeExactNotificationSetting()}}catch(e){}
    toast(r.display==='granted'?'Phone notifications are on. Reminders will arrive even when CampusOS is closed.':'Notifications are off. You can turn them on in your phone settings for CampusOS.',r.display==='granted'?'':'bad');nativeSchedule(true)}catch(e){toast('Could not turn on notifications.','bad')}queueRender();return}
  const dk=S.caps.desktop;
  if(dk&&dk.notification){try{const r=await dk.permissions.request(['notifications','menu-bar']);S.caps.deskPerm=r.notifications;toast(r.notifications==='granted'?'Desktop notifications are on.':'Notifications were not allowed. You can change this in the app permissions.')}catch(e){toast('Could not ask for permission: '+e.message,'bad')}queueRender();return}
  if(!('Notification' in window)){toast('This browser view cannot show system notifications. Install CampusOS as a desktop app or use calendar sync.','bad');return}
  try{const r=await Notification.requestPermission();toast(r==='granted'?'Notifications are on for this browser.':'Your browser blocked notifications here. Install CampusOS as a desktop app or use calendar sync instead.',r==='granted'?'':'bad')}catch(e){toast('Notifications are blocked in this view. Use the desktop app or calendar sync instead.','bad')}
  queueRender();
}
async function deskStatus(){
  const dk=S.caps.desktop;if(!dk||!dk.app)return;
  const od=buckets(asgs()).overdue.length;
  try{dk.app.dock.setBadge(od?String(od):'')}catch(e){}
  if(S.caps.deskPerm==='granted'&&dk.tray){
    const nx=buckets(asgs()).upcoming.sort(byDue)[0];
    const title=nx?(nx.title.slice(0,18)+' · '+countdown(dueOf(nx)).n+countdown(dueOf(nx)).u.split(' ')[0][0]):'CampusOS';
    if(title!==S.caps.trayT){S.caps.trayT=title;try{await dk.tray.set({title,toolTip:nx?'Next: '+nx.title+' — '+remainTxt(dueOf(nx)):'No upcoming deadlines',icon:trayIcon(),click:()=>dk.window.show()})}catch(e){}}
  }
}
function drawIcon(size,tray){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');
  if(tray){x.fillStyle='#000';[[.5,.3],[.5,.5],[.5,.7]].forEach(([cx,cy],i)=>{x.beginPath();x.roundRect(size*.18,size*(cy-.07),size*.64,size*.14,size*.07);x.fill()});return c.toDataURL('image/png')}
  x.fillStyle='#0e1116';x.beginPath();x.roundRect(0,0,size,size,size*.22);x.fill();
  [['#ffb400',.3],[S.profile&&S.profile.accent||'#0a5cff',.5],['#00a05a',.7]].forEach(([col,cy])=>{x.fillStyle=col;x.beginPath();x.roundRect(size*.22,size*(cy-.065),size*.56,size*.13,size*.065);x.fill()});
  return c.toDataURL('image/png')}
function trayIcon(){return drawIcon(36,true)}

/* phone app: hand every upcoming reminder to Android so it fires even when the app is closed */
let nsSig='',nsT=0;
function hash32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>1)||1}
function nativeSchedule(force){if(!NATIVE)return;clearTimeout(nsT);nsT=setTimeout(async()=>{
  const LN=CP('LocalNotifications');if(!LN||S.caps.lnPerm!=='granted')return;
  const now=Date.now(),q=reminderQueue().filter(r=>r.at>now+5000).slice(0,60);
  const list=q.map(r=>({id:hash32(r.key),title:r.kind+': '+r.title,body:r.body().replace(/ · [^·]*left$/,''),schedule:{at:r.at,allowWhileIdle:true}}));
  const sig=JSON.stringify(list.map(n=>[n.id,n.title,+n.schedule.at]));if(sig===nsSig&&!force)return;nsSig=sig;
  try{const p=await LN.getPending();const old=(p.notifications||[]).filter(n=>n.id!==900001);if(old.length)await LN.cancel({notifications:old.map(n=>({id:n.id}))});if(list.length)await LN.schedule({notifications:list})}catch(e){console.error(e)}
},1500)}
async function nativeTimer(st){const LN=CP('LocalNotifications');if(!LN||S.caps.lnPerm!=='granted')return;try{await LN.cancel({notifications:[{id:900001}]})}catch(e){}
  if(st&&st.running&&notifPrefs().timer)try{await LN.schedule({notifications:[{id:900001,title:st.phase==='focus'?'Focus session done':'Break is over',body:st.phase==='focus'?'Nice work. Time for a break.':'Ready for the next round?',schedule:{at:new Date(st.endsAt),allowWhileIdle:true}}]})}catch(e){}}

/* ---------- calendar file (.ics) ---------- */
function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m)}
function icsDT(d){return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00'}
function icsD(d){return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())}
function buildICS(){
  const p=notifPrefs(),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CampusOS//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:CampusOS'];
  const stamp=icsDT(new Date());
  const alarms=offs=>offs.map(m=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Reminder','TRIGGER:-PT'+m+'M','END:VALARM'].join('\r\n'));
  const ev=(uid,st,en,sum,desc,loc,extra,al)=>{L.push('BEGIN:VEVENT','UID:'+uid+'@campusos','DTSTAMP:'+stamp,'DTSTART:'+st,'DTEND:'+en,'SUMMARY:'+icsEsc(sum));if(desc)L.push('DESCRIPTION:'+icsEsc(desc));if(loc)L.push('LOCATION:'+icsEsc(loc));(extra||[]).forEach(x=>L.push(x));(al||[]).forEach(a=>L.push(a));L.push('END:VEVENT')};
  const def=p.enabled?OFFS.filter(o=>p[o[0]]).map(o=>o[1]):[];
  asgs().forEach(a=>{if(isDone(a)||!a.due)return;const d=dueOf(a);const offs=[...new Set(def.concat(((a.remind&&a.remind.custom)||[]).map(Number)))];
    ev('a-'+a.id,icsDT(new Date(d-30*6e4)),icsDT(d),'Due: '+a.title+' ('+sName(a.subjectId)+')',(a.priority||'')+' priority'+(a.description?'\n'+a.description:''),'',[],alarms(offs))});
  inSem('exams').forEach(e=>{if(!e.date)return;const d=examDate(e);ev('e-'+e.id,icsDT(d),icsDT(new Date(d.getTime()+(+e.duration||120)*6e4)),'Exam: '+(e.title||sName(e.subjectId)),sName(e.subjectId),e.venue,[],p.exams?alarms([10080,1440,120]):[])});
  const sem=curSem(),BY=['MO','TU','WE','TH','FR','SA','SU'];
  inSem('events').filter(e=>e.kind==='class').forEach(e=>{if(!(e.days||[]).length||!e.start)return;const first=parseD(e.startDate||(sem&&sem.start)||todayS());
    let d=first;for(let i=0;i<7;i++){if(e.days.includes(d.getDay()||7))break;d=addDays(d,1)}const ds=ymd(d);
    const until=e.endDate||(sem&&sem.end);ev('c-'+e.id,icsDT(parseD(ds+'T'+e.start)),icsDT(parseD(ds+'T'+(e.end||e.start))),sName(e.subjectId)+(e.title?' · '+e.title:''),'',e.location,['RRULE:FREQ=WEEKLY;BYDAY='+e.days.map(x=>BY[x-1]).join(',')+(until?';UNTIL='+icsD(parseD(until))+'T235959':'')],[])});
  all('events').filter(e=>e.kind!=='class'&&e.date).forEach(e=>{const ex=e.repeat==='weekly'?['RRULE:FREQ=WEEKLY'+(e.until?';UNTIL='+icsD(parseD(e.until))+'T235959':'')]:[];
    if(e.allDay||!e.start){L.push('BEGIN:VEVENT','UID:ev-'+e.id+'@campusos','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+icsD(parseD(e.date)),'DTEND;VALUE=DATE:'+icsD(addDays(parseD(e.date),1)),'SUMMARY:'+icsEsc(e.title),...ex,'END:VEVENT')}
    else ev('ev-'+e.id,icsDT(parseD(e.date+'T'+e.start)),icsDT(parseD(e.date+'T'+(e.end||e.start))),e.title,e.note,e.location,ex,[])});
  all('reminders').forEach(r=>{if(r.done||!r.at)return;const d=parseD(r.at);ev('r-'+r.id,icsDT(d),icsDT(new Date(d.getTime()+15*6e4)),'Reminder: '+r.title,r.note,'',[],alarms([0]).map(x=>x.replace('-PT0M','PT0M')))});
  L.push('END:VCALENDAR');return L.join('\r\n');
}
async function blobToB64(b){const buf=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)}
async function saveFile(filename,data){
  if(NATIVE){const FS=CP('Filesystem'),SH=CP('Share');if(!FS){toast('Saving files is not available.','bad');return false}
    try{const safe=filename.replace(/[\\/:*?"<>|]+/g,'_');const opts={path:safe,directory:'CACHE'};
      if(typeof data==='string'){opts.data=data;opts.encoding='utf8'}else opts.data=await blobToB64(data instanceof Blob?data:new Blob([data]));
      const r=await FS.writeFile(opts);if(SH){await SH.share({title:safe,url:r.uri,dialogTitle:'Save or send '+safe})}return true}
    catch(e){if(/cancel/i.test(e&&e.message||''))return false;toast('Could not save the file: '+(e&&e.message||'error'),'bad');return false}}
  if(!window.claude||!claude.use){try{const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=filename;document.body.appendChild(a);a.click();a.remove();return true}catch(e){return false}}
  const dl=await claude.use('downloads').catch(()=>null);
  if(!dl){toast('Saving files is not available in this view. Open CampusOS on claude.ai in a browser.','bad');return false}
  try{await dl.save({filename,data});return true}catch(e){if(e&&e.code==='declined')return false;toast(e&&e.code==='host_unavailable'?'This app cannot save files here. Open CampusOS in a browser or on a computer.':'Could not save the file ('+(e&&e.code||'error')+').','bad');return false}
}

/* ---------- files ---------- */
const OKT={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',mp4:'video/mp4',webm:'video/webm',txt:'text/plain',md:'text/markdown',csv:'text/csv',json:'application/json'};
const EXTC={pdf:'#e6261f',png:'#00a0b0',jpg:'#00a0b0',jpeg:'#00a0b0',gif:'#00a0b0',webp:'#00a0b0',svg:'#00a0b0',mp4:'#9b51e0',webm:'#9b51e0',txt:'#3b414d',md:'#3b414d',csv:'#00a05a',json:'#ff6a13'};
function extOf(n){const m=/\.([a-z0-9]+)$/i.exec(n||'');return m?m[1].toLowerCase():''}
const blobUrl=f=>f.local?(OURL.get(f.id)||''):'/_blob/'+f.assetId;
const isImg=f=>/^image\//.test(f.mime||'');
async function uploadFiles(list,ctx){
  ctx=ctx||{};list=[...list];
  const local=S.mode==='local';
  const assets=local?null:await claude.use('assets').catch(()=>null);
  if(!assets&&!local){toast('Uploads need the CampusOS owner account, signed in on claude.ai.','bad');return []}
  const out=[],skipped=[],big=[];let i=0;
  for(const f of list){
    i++;const ext=extOf(f.name),type=OKT[ext]||(local?(f.type||'application/octet-stream'):null);
    if(!type){skipped.push(f.name);continue}
    if(local){try{const id=nid();await IDB.put(id,f);const s=subj(ctx.subjectId);out.push(put('files',{id,local:true,name:f.name,size:f.size,mime:type,ext,subjectId:ctx.subjectId||null,folderId:ctx.folderId||null,assignmentId:ctx.assignmentId||null,semesterId:s?s.semesterId:cur(),uploadedAt:Date.now()}))}catch(e){toast('Could not save '+f.name+' on this device. The phone may be out of space.','bad')}continue}
    if(f.size>20*1048576||(ext==='svg'&&f.size>2*1048576)){big.push(f.name);continue}
    const tt=toast('Uploading '+(list.length>1?i+' of '+list.length+': ':'')+f.name+'…','',null,60000);
    try{
      let r;try{r=await assets.upload(f,{type})}catch(e){if(e&&e.code==='store_unavailable'){await new Promise(z=>setTimeout(z,1200));r=await assets.upload(f,{type})}else throw e}
      const s=subj(ctx.subjectId);
      out.push(put('files',{name:f.name,size:r.sizeBytes||f.size,mime:r.contentType||type,ext,assetId:r.id,subjectId:ctx.subjectId||null,folderId:ctx.folderId||null,assignmentId:ctx.assignmentId||null,semesterId:s?s.semesterId:cur(),uploadedAt:Date.now()}));
    }catch(e){toast('Could not upload '+f.name+': '+({too_large:'file is too large',quota_or_state:'storage is full',unsupported_type:'file type not accepted',rate_limited:'too many uploads, wait a moment',invalid_request:'the file could not be read'}[e&&e.code]||'please try again'),'bad')}
    finally{tt&&tt.remove()}
  }
  if(out.length)toast(out.length===1?'Uploaded '+out[0].name:'Uploaded '+out.length+' files');
  if(skipped.length||big.length)openSheet(`<div class="sh-h"><h2>Some files were not added</h2><button class="icon-btn" data-act="closeSheet" aria-label="Close">${ic('x')}</button></div>
    ${skipped.length?`<p><b>${skipped.map(esc).join(', ')}</b></p><p class="muted" style="margin:6px 0 14px">CampusOS stores PDFs, images, videos and text files (.md, .txt, .csv). Word, PowerPoint and Excel files can't be stored here yet. Save them as PDF first (in Word or PowerPoint: File, then Save As or Export, then PDF) and upload the PDF; it previews right inside CampusOS.</p>`:''}
    ${big.length?`<p><b>${big.map(esc).join(', ')}</b></p><p class="muted" style="margin:6px 0 14px">Each file can be up to 20 MB. Try compressing the PDF or splitting it into parts.</p>`:''}
    <div class="sh-f"><button class="btn pri" data-act="closeSheet">Got it</button></div>`);
  return out;
}
async function removeFile(f){
  if(f.local){try{await IDB.del(f.id)}catch(e){}if(OURL.has(f.id)){URL.revokeObjectURL(OURL.get(f.id));OURL.delete(f.id)}}
  const assets=f.local?null:await claude.use('assets').catch(()=>null);
  if(assets&&f.assetId){try{await assets.delete(f.assetId)}catch(e){console.error(e)}}
  all('assignments').forEach(a=>{if((a.attachments||[]).includes(f.id))put('assignments',Object.assign({},a,{attachments:a.attachments.filter(x=>x!==f.id)}),true)});
  await del('files',f.id);
}
function folderPath(fid){const p=[];let f=get('folders',fid);while(f){p.unshift(f);f=get('folders',f.parentId)}return p}
function loadScript(src){return new Promise((res,rej)=>{if($$('script').some(s=>s.src===src))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load failed'));document.head.appendChild(s)})}
async function renderPdf(url,box){
  const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  try{
    await loadScript(base+'pdf.min.js');await loadScript(base+'pdf.worker.min.js');
    const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';
    const pdf=await lib.getDocument({url}).promise;box.innerHTML='';
    const w=Math.min(box.clientWidth||700,900);let n=1;
    const more=async(k)=>{const lim=Math.min(pdf.numPages,n+k-1);for(;n<=lim;n++){if(!box.isConnected)return;const pg=await pdf.getPage(n);const vp0=pg.getViewport({scale:1});const sc=(w-8)/vp0.width*(window.devicePixelRatio||1);const vp=pg.getViewport({scale:sc});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;c.style.width=(w-8)+'px';box.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}
      $('.pdfmore',box.parentNode)?.remove();if(n<=pdf.numPages){const b=document.createElement('button');b.className='btn pdfmore';b.style.margin='10px auto';b.style.display='flex';b.textContent='Show more pages ('+(pdf.numPages-n+1)+' left)';b.onclick=()=>more(10);box.after(b)}};
    await more(6);
  }catch(e){console.error(e);box.innerHTML='<div class="empty"><b>Preview unavailable</b>This PDF could not be shown here. Use Download to open it.</div>'}
}
