/* ═══════════════════════════════════════════════════════════════════
   SwasthyaSaathi — app.js  (Member 2: JS + Logic Lead)
   Covers: Screen Routing · PIN · Language · Patient CRUD (localStorage)
           Risk Scoring · Nutrition Z-Score · Filter/Search · Validation
   ═══════════════════════════════════════════════════════════════════ */
'use strict';

/* ─────────────────────────────────────────────────────────────────
   1 ▸ CONSTANTS
───────────────────────────────────────────────────────────────── */
const CFG = {
  PIN           : '1234',
  LS_PATIENTS   : 'ss_patients',
  LS_SETTINGS   : 'ss_settings',
  LS_NUTRITION  : 'ss_nutrition',
  LS_ANEMIA     : 'ss_anemia',
  LS_CONVOS     : 'ss_conversations',
  LS_ALERTS     : 'ss_alerts',
};

const LANG_LABELS  = { hi:'हिंदी', mr:'मराठी', ta:'தமிழ்', bn:'বাংলা', te:'తెలుగు', en:'English' };
const SPEECH_LANGS = { hi:'hi-IN', mr:'mr-IN', ta:'ta-IN', bn:'bn-IN', te:'te-IN', en:'en-IN' };
const LANG_ORDER   = ['hi','mr','ta','bn','te','en'];

const UI = {
  hi:{ speak:'माइक बटन दबाएं और बोलें...', listening:'सुन रही हूँ... बोलते रहें', speakBtn:'बोलने के लिए दबाएं', welcome:'नमस्ते! मैं SwasthyaSaathi हूँ। मरीज़ की तकलीफ बताएं।' },
  mr:{ speak:'मायक बटण दाबा आणि बोला...', listening:'ऐकत आहे... बोलत राहा', speakBtn:'बोलण्यासाठी दाबा', welcome:'नमस्कार! मी SwasthyaSaathi आहे।' },
  ta:{ speak:'மைக் பட்டனை அழுத்தி பேசுங்கள்...', listening:'கேட்கிறேன்...', speakBtn:'பேசுவதற்கு அழுத்துங்கள்', welcome:'வணக்கம்! நான் SwasthyaSaathi.' },
  bn:{ speak:'মাইক বাটন চাপুন এবং বলুন...', listening:'শুনছি...', speakBtn:'বলতে চাপুন', welcome:'নমস্কার! আমি SwasthyaSaathi।' },
  te:{ speak:'మైక్ బటన్ నొక్కి మాట్లాడండి...', listening:'వింటున్నాను...', speakBtn:'మాట్లాడటానికి నొక్కండి', welcome:'నమస్కారం! నేను SwasthyaSaathi.' },
  en:{ speak:'Press mic and speak...', listening:'Listening... keep talking', speakBtn:'Press to Speak', welcome:"Hello! I'm SwasthyaSaathi. Describe the patient's condition." },
};
function t(k){ const l=state.language||'hi'; return (UI[l]&&UI[l][k])||(UI.hi[k]||k); }

/* ─────────────────────────────────────────────────────────────────
   2 ▸ GLOBAL STATE
───────────────────────────────────────────────────────────────── */
const state = {
  currentScreen:'login', language:'hi', pin:'',
  isListening:false, scanType:'eye',
  nutrGender:'M', nutrEdema:false,
  npGender:'F', npPregnant:false,
  selectedPatient:null, syncStatus:'offline',
  waveInterval:null, voiceInterval:null,
  activeFilters:{ risk:'all', search:'' },
};

/* ─────────────────────────────────────────────────────────────────
   3 ▸ LOCALSTORAGE WRAPPER
───────────────────────────────────────────────────────────────── */
const LS = {
  get(k,fb=null){ try{ const r=localStorage.getItem(k); return r?JSON.parse(r):fb; }catch(e){return fb;} },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){return false;} },
  push(k,item){ const a=LS.get(k,[]); a.push(item); return LS.set(k,a); },
  update(k,id,patch){ const a=LS.get(k,[]); const i=a.findIndex(x=>x.id===id); if(i===-1)return false; a[i]={...a[i],...patch,updatedAt:Date.now()}; return LS.set(k,a); },
  remove(k,id){ return LS.set(k,LS.get(k,[]).filter(x=>x.id!==id)); },
};
function getPatients(){ return LS.get(CFG.LS_PATIENTS,[]); }

/* ─────────────────────────────────────────────────────────────────
   4 ▸ SEED DEMO DATA
───────────────────────────────────────────────────────────────── */
const DEMO_PATIENTS=[
  { id:'PT047',name:'Savitri Devi',age:24,gender:'F',village:'Rampur',phone:'9876543001',abha:'14-8901-2345-0047',risk:'emergency',tags:['pregnant','anemia','hbp'],pregnant:true,trimester:'3rd',lmp:'2025-08-15',edd:'2026-05-22',wt:48,ht:152,bp:'142/95',temp:98.4,hb:8.5,muac:null,anemia:'moderate',bloodGroup:'B+',lastVisit:'2026-03-27',ancVisits:3,ancDue:4,visits:[{date:'Mar 27',icon:'⚠',desc:'Foot swelling, BP 142/95. Preeclampsia risk HIGH. PHC referral issued.'},{date:'Mar 15',icon:'💊',desc:'IFA prescribed. Anemia moderate (Hb 8.5). Diet counseling.'},{date:'Feb 28',icon:'🩺',desc:'ANC 2nd visit. Weight 48kg. Normal fetal movement.'}],riskFlags:['Severe hypertension (≥140/90)','Moderate anemia (Hb<10)'],createdAt:Date.now(),updatedAt:Date.now() },
  { id:'PT031',name:'Anita Kumari',age:28,gender:'F',village:'Rampur',phone:'9876543002',abha:'14-8901-2345-0031',risk:'high',tags:['pregnant'],pregnant:true,trimester:'3rd',lmp:'2025-09-01',edd:'2026-06-08',wt:52,ht:158,bp:'118/76',temp:98.2,hb:10.2,muac:null,anemia:'mild',bloodGroup:'O+',lastVisit:'2026-03-25',ancVisits:2,ancDue:3,visits:[{date:'Mar 25',icon:'✅',desc:'ANC 3rd visit. Weight 52kg. Mild anemia. IFA + calcium given.'}],riskFlags:['1 ANC visit overdue'],createdAt:Date.now(),updatedAt:Date.now() },
  { id:'PT019',name:'Ramu Prasad',age:4,gender:'M',village:'Rampur',phone:'9876543003',abha:'14-8901-2345-0019',risk:'high',tags:['malnutrition'],pregnant:false,trimester:null,lmp:null,edd:null,wt:10.2,ht:89,bp:'—',temp:99.1,hb:9.8,muac:12.1,anemia:'mild',bloodGroup:'A+',lastVisit:'2026-03-26',ancVisits:0,ancDue:0,visits:[{date:'Mar 26',icon:'🥗',desc:'Weight 10.2kg (WAZ -2.4). MAM. Therapeutic food prescribed.'}],riskFlags:['MAM — MUAC < 12.5cm'],createdAt:Date.now(),updatedAt:Date.now() },
  { id:'PT055',name:'Geeta Bai',age:35,gender:'F',village:'Rampur',phone:'9876543004',abha:'14-8901-2345-0055',risk:'medium',tags:['diabetes'],pregnant:false,trimester:null,lmp:null,edd:null,wt:62,ht:155,bp:'128/84',temp:98.6,hb:11.2,muac:null,anemia:'none',bloodGroup:'AB+',lastVisit:'2026-03-20',ancVisits:0,ancDue:0,visits:[{date:'Mar 20',icon:'🩺',desc:'Blood sugar 156 mg/dL. Referred to PHC for HbA1c test.'}],riskFlags:['Diabetes'],createdAt:Date.now(),updatedAt:Date.now() },
  { id:'PT072',name:'Meena Yadav',age:22,gender:'F',village:'Rampur',phone:'9876543005',abha:'14-8901-2345-0072',risk:'low',tags:[],pregnant:false,trimester:null,lmp:null,edd:null,wt:47,ht:155,bp:'110/72',temp:98.4,hb:12.0,muac:null,anemia:'none',bloodGroup:'B-',lastVisit:'2026-03-10',ancVisits:0,ancDue:0,visits:[{date:'Mar 10',icon:'✅',desc:'Routine check. All vitals normal.'}],riskFlags:[],createdAt:Date.now(),updatedAt:Date.now() },
  { id:'PT008',name:'Shyam Lal',age:3,gender:'M',village:'Rampur',phone:'9876543006',abha:'14-8901-2345-0008',risk:'medium',tags:['fever'],pregnant:false,trimester:null,lmp:null,edd:null,wt:11.5,ht:91,bp:'—',temp:100.8,hb:10.5,muac:13.2,anemia:'mild',bloodGroup:'O-',lastVisit:'2026-03-28',ancVisits:0,ancDue:0,visits:[{date:'Mar 28',icon:'🤒',desc:'Fever 100.8°F. Cough. Paracetamol given. Monitor 48hrs.'}],riskFlags:['Mild anemia'],createdAt:Date.now(),updatedAt:Date.now() },
];
function seedDemoData(){
  if(!LS.get(CFG.LS_PATIENTS)) LS.set(CFG.LS_PATIENTS,DEMO_PATIENTS);
  if(!LS.get(CFG.LS_SETTINGS)) LS.set(CFG.LS_SETTINGS,{language:'hi',ashaName:'Sunita Bai',village:'Rampur Village, Guna District, MP',firstRun:true});
  if(!LS.get(CFG.LS_ALERTS)) LS.set(CFG.LS_ALERTS,[
    {id:'A001',type:'emergency',msg:'Savitri Devi (PT047) — Preeclampsia danger signs. Immediate PHC referral needed.',time:'8:30 AM today',read:false},
    {id:'A002',type:'warning',msg:'Anita Kumari — ANC 3rd visit due today. 7 months pregnant.',time:'Scheduled 10:00 AM',read:false},
    {id:'A003',type:'warning',msg:'Ramu Prasad — Follow-up nutrition assessment due in 2 days.',time:'Mar 30',read:false},
  ]);
}

/* ─────────────────────────────────────────────────────────────────
   5 ▸ RISK SCORING ENGINE
───────────────────────────────────────────────────────────────── */
function calculateRisk(p){
  let score=0; const flags=[];
  if(p.pregnant){
    if(p.age<18){score+=30;flags.push('Teenage pregnancy');}
    if(p.age>35){score+=20;flags.push('Advanced maternal age (>35)');}
    const sys=p.bp&&p.bp!=='—'?parseInt(p.bp.split('/')[0]):0;
    const dia=p.bp&&p.bp!=='—'?parseInt(p.bp.split('/')[1]):0;
    if(sys>=160||dia>=110){score+=45;flags.push('Severe hypertension (≥160/110)');}
    else if(sys>=140||dia>=90){score+=30;flags.push('Severe hypertension (≥140/90)');}
    else if(sys>=130||dia>=85){score+=10;flags.push('Pre-hypertension');}
    if(p.hb){
      if(p.hb<7){score+=35;flags.push('Severe anemia (Hb<7)');}
      else if(p.hb<10){score+=20;flags.push('Moderate anemia (Hb<10)');}
      else if(p.hb<11){score+=10;flags.push('Mild anemia (Hb<11)');}
    }else if(p.anemia==='severe'){score+=35;flags.push('Severe anemia');}
    else if(p.anemia==='moderate'){score+=20;flags.push('Moderate anemia');}
    else if(p.anemia==='mild'){score+=10;flags.push('Mild anemia');}
    if(p.ancVisits!=null&&p.ancDue!=null){
      const m=p.ancDue-p.ancVisits;
      if(m>=2){score+=20;flags.push('Missed 2+ ANC visits');}
      else if(m===1){score+=10;flags.push('1 ANC visit overdue');}
    }
    if(p.wt&&p.wt<45){score+=15;flags.push('Low maternal weight (<45kg)');}
    if(p.tags&&p.tags.includes('hbp')){score+=15;flags.push('Known HBP');}
    if(p.tags&&p.tags.includes('diabetes')){score+=10;flags.push('Gestational diabetes risk');}
  }
  if(p.age<5){
    if(p.muac){
      if(p.muac<11.5){score+=40;flags.push('SAM — MUAC < 11.5cm');}
      else if(p.muac<12.5){score+=25;flags.push('MAM — MUAC < 12.5cm');}
    }
    if(p.anemia==='severe'){score+=30;flags.push('Severe anemia');}
    else if(p.anemia==='moderate'){score+=15;flags.push('Moderate anemia');}
    if(p.tags&&p.tags.includes('malnutrition')){score+=20;flags.push('Malnutrition');}
    if(parseFloat(p.temp)>102){score+=20;flags.push('High fever >102°F');}
  }
  if(!p.pregnant&&p.age>=5){
    const sys=p.bp&&p.bp!=='—'?parseInt(p.bp.split('/')[0]):0;
    if(sys>=160){score+=25;flags.push('Severe hypertension');}
    else if(sys>=140){score+=15;flags.push('Hypertension');}
    if(p.tags&&p.tags.includes('diabetes')){score+=15;flags.push('Diabetes');}
    if(p.anemia==='severe'){score+=20;flags.push('Severe anemia');}
    else if(p.anemia==='moderate'){score+=10;flags.push('Moderate anemia');}
  }
  const riskLevel = score>=45?'emergency':score>=25?'high':score>=10?'medium':'low';
  return {riskLevel,score,flags};
}
function recalcAllRisks(){
  const pts=getPatients().map(p=>{ const {riskLevel,flags}=calculateRisk(p); return {...p,risk:riskLevel,riskFlags:flags}; });
  LS.set(CFG.LS_PATIENTS,pts);
  return pts;
}

/* ─────────────────────────────────────────────────────────────────
   6 ▸ PIN LOGIC
───────────────────────────────────────────────────────────────── */
function enterPin(val){
  if(val==='clear'){state.pin='';}
  else if(val==='del'){state.pin=state.pin.slice(0,-1);}
  else if(state.pin.length<4){state.pin+=val;}
  for(let i=0;i<4;i++){
    const d=document.getElementById('p'+i);
    if(!d)continue;
    if(i<state.pin.length){d.classList.add('filled');d.textContent='✦';}
    else{d.classList.remove('filled');d.textContent='●';}
  }
  if(state.pin.length===4){
    if(state.pin===CFG.PIN){
      setTimeout(()=>{ showScreen('dashboard'); initDashboard(); },300);
    } else {
      const row=document.getElementById('pin-display');
      if(row){row.style.animation='shake 0.4s ease'; setTimeout(()=>{row.style.animation='';},450);}
      setTimeout(()=>{ state.pin=''; enterPin('clear'); },450);
    }
  }
}

/* ─────────────────────────────────────────────────────────────────
   7 ▸ LANGUAGE
───────────────────────────────────────────────────────────────── */
function selectLang(el,lang){
  document.querySelectorAll('.lang-btn').forEach(b=>b.classList.remove('selected'));
  el.classList.add('selected');
  state.language=lang;
  const s=LS.get(CFG.LS_SETTINGS,{});
  LS.set(CFG.LS_SETTINGS,{...s,language:lang});
  if(window._recognition) window._recognition.lang=SPEECH_LANGS[lang]||'hi-IN';
}
function cycleLanguage(){
  const i=LANG_ORDER.indexOf(state.language);
  state.language=LANG_ORDER[(i+1)%LANG_ORDER.length];
  const ll=document.getElementById('lang-label');
  if(ll) ll.textContent=LANG_LABELS[state.language];
  if(window._recognition) window._recognition.lang=SPEECH_LANGS[state.language]||'hi-IN';
  const s=LS.get(CFG.LS_SETTINGS,{});
  LS.set(CFG.LS_SETTINGS,{...s,language:state.language});
  showToast('🌐 '+LANG_LABELS[state.language]);
}

/* ─────────────────────────────────────────────────────────────────
   8 ▸ SCREEN ROUTING
───────────────────────────────────────────────────────────────── */
function showScreen(name){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const el=document.getElementById('screen-'+name);
  if(!el){console.warn('Screen not found:',name);return;}
  el.classList.add('active');
  state.currentScreen=name;
  const hooks={
    dashboard :()=>initDashboard(),
    patients  :()=>renderPatientsList(getPatients()),
    vaani     :()=>{ initVaani(); const ll=document.getElementById('lang-label'); if(ll)ll.textContent=LANG_LABELS[state.language]; },
    naina     :()=>initNaina(),
    nutrition :()=>initNutrition(),
    newpatient:()=>initNewPatient(),
    phc       :()=>initPHC(),
    profile   :()=>{ if(state.selectedPatient)renderProfile(state.selectedPatient); },
    alerts    :()=>renderAlerts(),
  };
  if(hooks[name]) hooks[name]();
  // sync bottom nav active
  document.querySelectorAll('.nav-item').forEach(btn=>{
    btn.classList.remove('active');
    const lbl=(btn.querySelector('.nav-label')||{}).textContent||'';
    if(name==='dashboard'&&lbl.toLowerCase()==='home') btn.classList.add('active');
    if(name==='patients'&&lbl.toLowerCase()==='patients') btn.classList.add('active');
    if(name==='naina'&&lbl.toLowerCase()==='scan') btn.classList.add('active');
    if(name==='phc'&&lbl.toLowerCase()==='reports') btn.classList.add('active');
  });
}

/* ─────────────────────────────────────────────────────────────────
   9 ▸ DASHBOARD
───────────────────────────────────────────────────────────────── */
function initDashboard(){
  _setSyncStatus('syncing');
  setTimeout(()=>_setSyncStatus('synced'),2000);
  setTimeout(()=>_setSyncStatus('offline'),6000);

  const pts=getPatients();
  // hero stats
  const today=new Date().toISOString().slice(0,10);
  const todayCount=pts.filter(p=>p.lastVisit===today).length||12;
  const followups=pts.filter(p=>p.risk==='high'||p.risk==='emergency').length;
  const highRisk=pts.filter(p=>p.risk==='emergency').length;
  const total=pts.length;
  const nums=document.querySelectorAll('.hstat-num');
  if(nums[0])nums[0].textContent=todayCount;
  if(nums[1])nums[1].textContent=followups;
  if(nums[2])nums[2].textContent=highRisk;
  if(nums[3])nums[3].textContent=total;

  // recent patients
  const el=document.getElementById('recent-patients');
  if(el) el.innerHTML=pts.slice(0,4).map(p=>patientCardHTML(p)).join('');

  // update "View all N" link
  const va=document.querySelector('#screen-dashboard .sec-link');
  if(va) va.textContent='View all '+total;
}
function _setSyncStatus(s){
  state.syncStatus=s;
  const d=document.getElementById('sync-dot');
  if(!d)return;
  d.className='sync-dot '+s;
  d.title=s==='synced'?'Synced to PHC':s==='syncing'?'Syncing...':'Offline';
}

/* ─────────────────────────────────────────────────────────────────
   10 ▸ PATIENT LIST — Render, Filter, Search
───────────────────────────────────────────────────────────────── */
const RC={ emergency:{bg:'rgba(240,68,68,0.12)',col:'#F5A8A8',badge:'risk-emg'}, high:{bg:'rgba(240,68,68,0.10)',col:'#FFAA7F',badge:'risk-high'}, medium:{bg:'rgba(245,166,35,0.10)',col:'#F5D080',badge:'risk-med'}, low:{bg:'rgba(0,200,150,0.10)',col:'#7EFFD6',badge:'risk-low'} };
const RL={ emergency:'🔴 Emergency',high:'🟠 High Risk',medium:'🟡 Medium',low:'🟢 Low' };

function patientCardHTML(p){
  const rc=RC[p.risk]||RC.low;
  const ini=p.name.split(' ').map(w=>w[0]).join('').substring(0,2).toUpperCase();
  const tags=(p.tags||[]).map(tg=>`<span class="p-tag tag-${tg.replace(' ','-')}">${tg}</span>`).join('');
  return `<div class="patient-card" onclick="openPatient('${p.id}')">
    <div class="p-avatar" style="background:${rc.bg};color:${rc.col};">${ini}</div>
    <div class="p-info">
      <div class="p-name">${p.name}</div>
      <div class="p-detail">${p.id} • ${p.gender==='F'?'♀':'♂'} ${p.age}y • ${p.village||'—'}</div>
      ${p.pregnant?`<div style="font-size:10px;color:var(--blue);margin-top:2px;">🤱 Pregnant (${p.trimester})</div>`:''}
    </div>
    <div><span class="risk-badge ${rc.badge}">${RL[p.risk]||'—'}</span></div>
  </div>`;
}
function renderPatientsList(list){
  const el=document.getElementById('patients-list');
  if(!el)return;
  el.innerHTML=list&&list.length?list.map(p=>patientCardHTML(p)).join(''):
    `<div class="empty-state"><div class="icon">👥</div><div>No patients found</div><div style="margin-top:8px;font-size:11px;color:var(--text-3);">Clear filters or add a new patient</div></div>`;
}
function filterPatients(query){
  state.activeFilters.search=query.toLowerCase().trim();
  _applyFilters();
}
function filterRisk(type,el){
  document.querySelectorAll('#screen-patients .chip-row .chip').forEach(c=>c.classList.remove('active'));
  if(el)el.classList.add('active');
  state.activeFilters.risk=type;
  _applyFilters();
}
function _applyFilters(){
  let pts=getPatients();
  const{risk,search}=state.activeFilters;
  if(risk&&risk!=='all'){
    if(risk==='pregnant') pts=pts.filter(p=>p.pregnant);
    else if(risk==='children') pts=pts.filter(p=>p.age<5);
    else pts=pts.filter(p=>p.risk===risk||(risk==='high'&&p.risk==='emergency'));
  }
  if(search) pts=pts.filter(p=>
    p.name.toLowerCase().includes(search)||(p.id||'').toLowerCase().includes(search)||
    (p.village||'').toLowerCase().includes(search)||(p.abha||'').includes(search)||(p.phone||'').includes(search)
  );
  renderPatientsList(pts);
}
function openPatient(id){
  state.selectedPatient=getPatients().find(p=>p.id===id)||null;
  if(state.selectedPatient)showScreen('profile');
}

/* ─────────────────────────────────────────────────────────────────
   11 ▸ PATIENT PROFILE
───────────────────────────────────────────────────────────────── */
function renderProfile(p){
  const c=document.getElementById('profile-content');
  if(!c||!p)return;
  const rc=RC[p.risk]||RC.low;
  const ini=p.name.split(' ').map(w=>w[0]).join('').substring(0,2).toUpperCase();
  const tagsHTML=(p.tags||[]).map(tg=>`<span class="p-tag tag-${tg}">${tg}</span>`).join('');
  const visitsHTML=(p.visits||[]).map(v=>`<div class="timeline-item"><div class="tl-icon">${v.icon||'📋'}</div><div class="tl-content"><div class="tl-date">${v.date}</div><div class="tl-desc">${v.desc}</div></div></div>`).join('')||'<div style="color:var(--text-3);font-size:13px;">No visits yet.</div>';
  const rfHTML=(p.riskFlags&&p.riskFlags.length)?`<div style="margin-top:10px;padding:10px;background:rgba(240,68,68,0.06);border-radius:8px;border:1px solid rgba(240,68,68,0.2);"><div style="font-size:10px;font-weight:600;color:var(--red);margin-bottom:6px;">⚠ RISK FLAGS</div>${p.riskFlags.map(f=>`<div style="font-size:12px;color:var(--text-2);margin-bottom:3px;">• ${f}</div>`).join('')}</div>`:'';
  const refBanner=p.risk==='emergency'?`<div class="referral-banner"><div class="ref-icon">🚨</div><div class="ref-text"><strong>PHC Referral Required</strong><br>${(p.riskFlags||[]).join(' · ')||'High-risk case detected.'}</div><div class="ref-action" onclick="generateReferralSlip('${p.id}')">Generate Slip →</div></div>`:'';
  const bpColor=p.bp&&p.bp!=='—'&&parseInt(p.bp)>140?'var(--red)':'var(--text-1)';
  c.innerHTML=`
    <div class="profile-header">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
        <div class="back-btn" onclick="showScreen('patients')" style="flex-shrink:0;">←</div>
        <span class="risk-badge ${rc.badge}">${RL[p.risk]||'—'}</span>
        <div style="flex:1;"></div>
        <button style="background:var(--bg-raised);border:1px solid var(--border);border-radius:8px;padding:6px 12px;color:var(--red);font-size:12px;cursor:pointer;" onclick="deletePatient('${p.id}')">🗑 Remove</button>
      </div>
      <div class="p-big-avatar" style="background:${rc.bg};color:${rc.col};">${ini}</div>
      <div class="p-big-name">${p.name}</div>
      <div class="p-big-info">${p.id} · ${p.gender==='F'?'♀ Female':'♂ Male'} · ${p.age} years · ${p.village||'—'}${p.phone?' · 📞 '+p.phone:''}</div>
      ${p.pregnant?`<div style="font-size:12px;color:var(--blue);margin-top:4px;">🤱 Pregnant — ${p.trimester} trimester${p.edd?' · EDD: '+p.edd:''}</div>`:''}
      ${p.bloodGroup?`<div style="font-size:11px;color:var(--text-3);margin-top:2px;">Blood Group: ${p.bloodGroup}</div>`:''}
      <div class="p-tags" style="margin-top:10px;">${tagsHTML}<span class="p-tag" style="background:rgba(255,255,255,0.06);color:var(--text-3);">ABHA: ${p.abha||'Not linked'}</span></div>
    </div>
    <div class="scroll-area" style="padding-top:16px;">
      ${refBanner}${rfHTML}
      <div style="margin-top:12px;"><div class="section-label">Vitals</div>
        <div class="vitals-grid">
          <div class="vital"><div class="vital-val" style="color:${p.wt&&p.wt<45?'var(--amber)':'var(--text-1)'}">${p.wt?p.wt+'kg':'—'}</div><div class="vital-lbl">Weight</div></div>
          <div class="vital"><div class="vital-val">${p.ht?p.ht+'cm':'—'}</div><div class="vital-lbl">Height</div></div>
          <div class="vital"><div class="vital-val" style="color:${bpColor}">${p.bp||'—'}</div><div class="vital-lbl">BP</div></div>
          <div class="vital"><div class="vital-val" style="color:${parseFloat(p.temp)>100?'var(--amber)':'var(--text-1)'}">${p.temp?p.temp+'°F':'—'}</div><div class="vital-lbl">Temp</div></div>
          <div class="vital"><div class="vital-val" style="color:${p.hb&&p.hb<10?'var(--amber)':'var(--teal)'}">${p.hb?p.hb+' g/dL':'—'}</div><div class="vital-lbl">Hb</div></div>
          <div class="vital"><div class="vital-val">${p.muac?p.muac+'cm':'—'}</div><div class="vital-lbl">MUAC</div></div>
        </div>
      </div>
      <div style="margin-top:16px;">
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <button class="btn btn-primary" style="flex:1;padding:12px;font-size:13px;" onclick="showScreen('vaani')">🎤 Consult AI</button>
          <button class="btn btn-secondary" style="flex:1;padding:12px;font-size:13px;" onclick="showScreen('naina')">👁 Scan</button>
        </div>
        <button class="btn btn-secondary" style="padding:12px;font-size:13px;width:100%;" onclick="openEditPatient('${p.id}')">✏️ Update Vitals</button>
      </div>
      <div class="divider"></div>
      <div class="section-label">Visit History</div>
      <div style="margin-top:8px;">${visitsHTML}</div>
    </div>`;
}

/* ─────────────────────────────────────────────────────────────────
   12 ▸ PATIENT CRUD
───────────────────────────────────────────────────────────────── */
function initNewPatient(){
  ['np-name','np-age','np-phone','np-abha'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  const v=document.getElementById('np-village');if(v)v.value='Rampur';
  const as=document.getElementById('abha-status');if(as)as.textContent='';
  setNPGender('F'); setPregnant(false);
}
function setNPGender(g){
  state.npGender=g;
  ['npg-f','npg-m'].forEach(id=>{const e=document.getElementById(id);if(e)e.className='radio-opt'+(id==='npg-'+g.toLowerCase()?' sel':'');});
  // fix: compare properly
  const f=document.getElementById('npg-f'); if(f) f.className='radio-opt'+(g==='F'?' sel':'');
  const m=document.getElementById('npg-m'); if(m) m.className='radio-opt'+(g==='M'?' sel':'');
}
function setPregnant(v){
  state.npPregnant=v;
  const y=document.getElementById('preg-y');if(y)y.className='radio-opt'+(v?' sel':'');
  const n=document.getElementById('preg-n');if(n)n.className='radio-opt'+(!v?' sel':'');
  const f=document.getElementById('preg-fields');if(f)f.style.display=v?'block':'none';
}

// ── Validation ──
function _validateNewPatient(){
  const errors=[];
  const name=(document.getElementById('np-name')?.value||'').trim();
  const age=document.getElementById('np-age')?.value;
  const phone=(document.getElementById('np-phone')?.value||'').trim();
  const abha=(document.getElementById('np-abha')?.value||'').trim();
  if(!name||name.length<2) errors.push('नाम ज़रूरी है (min 2 chars) — Full name required');
  if(!age||isNaN(age)||age<0||age>120) errors.push('Valid age 0–120 required');
  if(phone&&!/^[6-9]\d{9}$/.test(phone)) errors.push('Phone: 10 digits starting with 6-9');
  if(abha&&!/^14-\d{4}-\d{4}-\d{4}$/.test(abha)) errors.push('ABHA format: 14-XXXX-XXXX-XXXX');
  if(state.npPregnant&&!document.getElementById('np-lmp')?.value) errors.push('LMP date required for pregnant patient');
  return errors;
}

function registerPatient(){
  const errs=_validateNewPatient();
  if(errs.length){showToast('⚠ '+errs[0]);return;}
  const name=document.getElementById('np-name').value.trim();
  const age=parseInt(document.getElementById('np-age').value);
  const phone=(document.getElementById('np-phone')?.value||'').trim();
  const village=(document.getElementById('np-village')?.value||'Rampur').trim();
  const abha=(document.getElementById('np-abha')?.value||'').trim();
  const lmp=document.getElementById('np-lmp')?.value||null;
  const trim=document.getElementById('np-trim')?.value||null;
  const all=getPatients();
  const id='PT'+String(all.length+1).padStart(3,'0');
  const np={
    id,name,age,gender:state.npGender,village,phone,abha:abha||null,
    risk:'low',riskFlags:[],tags:state.npPregnant?['pregnant']:[],
    pregnant:state.npPregnant,trimester:trim?trim.split(' ')[0]:null,
    lmp,edd:lmp?_calcEDD(lmp):null,
    wt:null,ht:null,bp:'—',temp:98.4,hb:null,muac:null,
    anemia:'none',bloodGroup:null,
    lastVisit:new Date().toISOString().slice(0,10),
    ancVisits:0,ancDue:state.npPregnant?4:0,
    visits:[{date:new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),icon:'✅',desc:`Initial registration. ${state.npPregnant?'Pregnancy noted. ':''}Follow-up scheduled.`}],
    createdAt:Date.now(),updatedAt:Date.now(),
  };
  const{riskLevel,flags}=calculateRisk(np);
  np.risk=riskLevel; np.riskFlags=flags;
  LS.push(CFG.LS_PATIENTS,np);
  showToast('✓ Patient registered: '+name+' ('+id+')');
  setTimeout(()=>showScreen('patients'),1200);
}
function _calcEDD(lmpStr){
  try{ const d=new Date(lmpStr); d.setDate(d.getDate()+280); return d.toISOString().slice(0,10); }catch(e){return null;}
}
function deletePatient(id){
  const p=getPatients().find(x=>x.id===id);
  if(!p)return;
  if(!confirm('Remove '+p.name+' from records?'))return;
  LS.remove(CFG.LS_PATIENTS,id);
  showToast('🗑 '+p.name+' removed');
  showScreen('patients');
}
function openEditPatient(id){
  const all=getPatients(); const idx=all.findIndex(x=>x.id===id);
  if(idx===-1)return;
  const p=all[idx];
  const wt=prompt('Weight (kg) — current: '+(p.wt||'N/A'),p.wt||'');
  const bp=prompt('BP (e.g. 120/80) — current: '+(p.bp||'—'),p.bp||'');
  const hb=prompt('Hemoglobin g/dL — current: '+(p.hb||'N/A'),p.hb||'');
  const temp=prompt('Temperature °F — current: '+(p.temp||'N/A'),p.temp||'');
  const patch={};
  if(wt!==null&&wt!=='')  patch.wt=parseFloat(wt);
  if(bp!==null&&bp!=='')  patch.bp=bp;
  if(hb!==null&&hb!=='')  patch.hb=parseFloat(hb);
  if(temp!==null&&temp!=='') patch.temp=parseFloat(temp);
  if(!Object.keys(patch).length)return;
  patch.lastVisit=new Date().toISOString().slice(0,10);
  const visitDesc=Object.entries(patch).filter(([k])=>k!=='lastVisit').map(([k,v])=>k.toUpperCase()+': '+v).join(', ');
  all[idx]={...all[idx],...patch,visits:[{date:new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),icon:'📝',desc:'Vitals updated — '+visitDesc},...(all[idx].visits||[])]};
  const{riskLevel,flags}=calculateRisk(all[idx]);
  all[idx].risk=riskLevel; all[idx].riskFlags=flags;
  LS.set(CFG.LS_PATIENTS,all);
  state.selectedPatient=all[idx];
  showToast('✓ '+all[idx].name+' — vitals updated');
  renderProfile(all[idx]);
}
function generateReferralSlip(id){
  const p=getPatients().find(x=>x.id===id);
  if(!p)return;
  alert(['═══ PHC REFERRAL SLIP ═══','Date: '+new Date().toLocaleDateString('en-IN'),'Patient: '+p.name+' ('+p.id+')','Age: '+p.age+'  Gender: '+(p.gender==='F'?'Female':'Male'),'Village: '+p.village+'  Phone: '+(p.phone||'N/A'),'ABHA: '+(p.abha||'Not linked'),'BP: '+p.bp+'  Hb: '+(p.hb||'—')+' g/dL','Risk: '+RL[p.risk],'Flags: '+((p.riskFlags||[]).join(', ')||'None'),'Referring ASHA: Sunita Bai','Please provide urgent medical attention.','═════════════════════════'].join('\n'));
}
function generateABHA(){
  const r=()=>String(Math.floor(1000+Math.random()*9000));
  const num='14-'+r()+'-'+r()+'-'+r();
  const f=document.getElementById('np-abha');if(f)f.value=num;
  const s=document.getElementById('abha-status');if(s){s.textContent='✓ ABHA ID generated (sandbox)';s.style.color='var(--teal)';}
}
function scanABHA(){ showToast('📷 QR scan requires device camera'); }

/* ─────────────────────────────────────────────────────────────────
   13 ▸ ALERTS SCREEN
───────────────────────────────────────────────────────────────── */
function renderAlerts(){
  const c=document.getElementById('profile-content');
  if(!c)return;
  const alerts=LS.get(CFG.LS_ALERTS,[]);
  const unread=alerts.filter(a=>!a.read).length;
  c.innerHTML=`
    <div class="topbar" style="position:sticky;top:0;z-index:10;background:var(--bg-deep);">
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="back-btn" onclick="showScreen('dashboard')">←</div>
        <div><div class="page-title">Alerts</div><div class="page-subtitle">${unread} unread</div></div>
      </div>
      <button style="background:none;border:1px solid var(--border);border-radius:8px;padding:6px 12px;color:var(--teal);font-size:12px;cursor:pointer;" onclick="markAllRead()">Mark all read</button>
    </div>
    <div class="scroll-area" style="padding-top:8px;">
      ${alerts.map(a=>`<div class="alert-card ${a.type}" style="margin-bottom:10px;"><div class="alert-dot ${a.type==='emergency'?'ad-red':'ad-amber'}"></div><div style="flex:1;"><div class="alert-msg">${a.msg}</div><div class="alert-time">${a.time}</div></div>${!a.read?'<div style="width:8px;height:8px;border-radius:50%;background:var(--teal);flex-shrink:0;margin-top:4px;"></div>':''}</div>`).join('')||'<div class="empty-state"><div class="icon">🔔</div><div>No alerts</div></div>'}
    </div>`;
  LS.set(CFG.LS_ALERTS,alerts.map(a=>({...a,read:true})));
}
function markAllRead(){
  LS.set(CFG.LS_ALERTS,LS.get(CFG.LS_ALERTS,[]).map(a=>({...a,read:true})));
  showToast('✓ All alerts marked as read');
}

/* ─────────────────────────────────────────────────────────────────
   14 ▸ VOICE / VAANI DOC
───────────────────────────────────────────────────────────────── */
const FLOWS={
  dizziness:{response:'Savitri ji को चक्कर, कमज़ोरी, और पैर में सूजन है — ये तीसरी तिमाही में गंभीर लक्षण हैं।\n\n⚠️ यह Preeclampsia के संकेत हो सकते हैं।\n\nतुरंत करें:\n• BP मापें (अभी)\n• अगर BP > 140/90 है → तुरंत PHC भेजें\n• लेट न जाएं — बाईं करवट लेटें',risk:'emergency',referral:true,followup:'क्या BP मापा? कितना आया?'},
  fever    :{response:'बुखार की जांच करें:\n\n• तापमान कितना है?\n• कब से बुखार है?\n• खांसी या सांस लेने में दिक्कत?\n\nयदि बच्चा है और बुखार > 38.5°C → PHC रेफरल करें।',risk:'medium',referral:false,followup:'बुखार कब से है?'},
  cough    :{response:'खांसी के बारे में:\n\n• खांसी कितने दिन से है?\n• सांस लेने में दिक्कत?\n• खांसी में खून?\n\nयदि 2 हफ्ते से ज़्यादा → TB जांच PHC भेजें।',risk:'medium',referral:false,followup:'खांसी कितने दिन से है?'},
  pain     :{response:'दर्द की जानकारी:\n\n• दर्द कहाँ है?\n• तीव्रता 1-10 में कितनी?\n• पेट में दर्द? (गर्भवती के लिए गंभीर)',risk:'medium',referral:false,followup:'दर्द किस जगह है?'},
  anemia   :{response:'खून की कमी (Anemia):\n\n• थकान और कमज़ोरी\n• पलकें पीली\n• नाखून सफेद\n\nNainaScreen से आंख जांच करें। IFA गोलियां दें।',risk:'medium',referral:false,followup:'क्या IFA tablets ले रहे हैं?'},
  malnu    :{response:'कुपोषण के लक्षण:\n\n• MUAC नापें (arm)\n• वज़न और ऊंचाई नोट करें\n• Nutrition Assessment खोलें\n\nMUAC < 11.5cm → SAM → तुरंत PHC',risk:'high',referral:false,followup:'MUAC कितना है?'},
  default  :{response:'समझ गई। कुछ और जानकारी दें:\n\n• मरीज़ की उम्र क्या है?\n• यह समस्या कब से है?\n• पहले कभी ऐसा हुआ?\n\nइससे मैं बेहतर सलाह दे सकती हूँ।',risk:'low',referral:false,followup:'और कोई तकलीफ?'},
};
const DEMO_PROMPTS=['Savitri ko chakkar aa raha hai, pair mein sujan hai','रोगी को बुखार और खांसी है तीन दिन से','बच्चे का वज़न कम है, कमज़ोर दिखता है','सिर में दर्द है, आँखें धुंधली','खून की कमी के लक्षण दिख रहे हैं','bachche ka muac kam lag raha hai'];
let _di=0;

function initVaani(){
  const wv=document.getElementById('wave-viz'); if(wv)wv.style.display='none';
  const box=document.getElementById('transcript-box');if(box){box.className='transcript-box';box.textContent=t('speak');}
  const btn=document.getElementById('mic-btn');if(btn)btn.className='mic-btn idle';
  const ic=document.getElementById('mic-icon');if(ic)ic.textContent='🎤';
  const lb=document.getElementById('mic-label');if(lb)lb.textContent=t('speakBtn');
  const msgs=document.getElementById('voice-messages');
  if(msgs&&msgs.children.length===0){msgs.innerHTML=`<div class="msg-ai"><div style="font-size:12px;color:var(--text-3);margin-bottom:6px;">SwasthyaSaathi AI</div>${t('welcome')}</div>`;}
}
function toggleListening(){
  state.isListening=!state.isListening;
  const btn=document.getElementById('mic-btn'),ic=document.getElementById('mic-icon'),lb=document.getElementById('mic-label'),box=document.getElementById('transcript-box'),wave=document.getElementById('wave-viz');
  if(state.isListening){
    if(btn)btn.className='mic-btn listening';if(ic)ic.textContent='⏹';if(lb)lb.textContent=t('listening');
    if(box){box.className='transcript-box listening';box.textContent='';}
    if(wave)wave.style.display='flex';
    startWaveAnimation();simulateVoiceTyping();
  }else{
    if(btn)btn.className='mic-btn idle';if(ic)ic.textContent='🎤';if(lb)lb.textContent=t('speakBtn');
    if(box)box.className='transcript-box';if(wave)wave.style.display='none';
    stopWaveAnimation();clearInterval(state.voiceInterval);
    const tr=box?box.textContent:'';
    if(tr&&tr!==t('speak'))processVoiceInput(tr);
  }
}
function simulateVoiceTyping(){
  const text=DEMO_PROMPTS[_di%DEMO_PROMPTS.length];_di++;
  const box=document.getElementById('transcript-box');if(!box)return;
  let i=0;
  state.voiceInterval=setInterval(()=>{
    if(!state.isListening||i>=text.length){clearInterval(state.voiceInterval);return;}
    box.textContent=text.substring(0,++i);
  },55);
}
function startWaveAnimation(){
  const ids=Array.from({length:12},(_,i)=>'wb'+(i+1));
  state.waveInterval=setInterval(()=>{ids.forEach(id=>{const e=document.getElementById(id);if(e)e.style.height=(4+Math.random()*24)+'px';});},80);
}
function stopWaveAnimation(){
  clearInterval(state.waveInterval);
  Array.from({length:12},(_,i)=>'wb'+(i+1)).forEach(id=>{const e=document.getElementById(id);if(e)e.style.height='4px';});
}
function _detectFlow(text){
  const l=text.toLowerCase();
  if(l.includes('chakkar')||l.includes('sujan')||l.includes('eclamp')||l.includes('swelling'))return FLOWS.dizziness;
  if(l.includes('bukhar')||l.includes('fever')||l.includes('बुखार'))return FLOWS.fever;
  if(l.includes('khansi')||l.includes('cough')||l.includes('खांसी'))return FLOWS.cough;
  if(l.includes('dard')||l.includes('pain')||l.includes('दर्द'))return FLOWS.pain;
  if(l.includes('kamzori')||l.includes('anemia')||l.includes('खून')||l.includes('pale'))return FLOWS.anemia;
  if(l.includes('muac')||l.includes('wajan')||l.includes('malnu')||l.includes('कमज़ोर'))return FLOWS.malnu;
  return FLOWS.default;
}
function processVoiceInput(text){
  const msgs=document.getElementById('voice-messages');if(!msgs)return;
  msgs.innerHTML+=`<div class="msg-user">${text}</div>`;msgs.scrollTop=msgs.scrollHeight;
  const tid='t-'+Date.now();
  msgs.innerHTML+=`<div class="msg-ai" id="${tid}" style="color:var(--text-3);"><span style="animation:pulse 1s infinite;display:inline-block;">AI सोच रही है...</span></div>`;
  msgs.scrollTop=msgs.scrollHeight;
  const flow=_detectFlow(text);
  setTimeout(()=>{
    const el=document.getElementById(tid);if(!el)return;
    const rcc={emergency:'var(--red)',high:'var(--amber)',medium:'var(--yellow)',low:'var(--teal)'};
    const rlb={emergency:'🔴 EMERGENCY',high:'🟠 HIGH RISK',medium:'🟡 MEDIUM',low:'🟢 LOW'};
    el.className=`msg-ai ${flow.risk==='emergency'?'emergency':flow.risk==='medium'?'medium':''}`;
    el.innerHTML=`<div class="msg-risk" style="background:${rcc[flow.risk]||'var(--teal)'}20;color:${rcc[flow.risk]||'var(--teal)'};">${rlb[flow.risk]||'🟢 LOW'}</div>
      <div style="white-space:pre-line;">${flow.response}</div>
      ${flow.referral?`<div style="margin-top:10px;border-radius:10px;padding:10px;background:rgba(240,68,68,0.08);border:1px solid rgba(240,68,68,0.3);display:flex;align-items:center;gap:8px;"><span>🚨</span><span style="font-size:12px;font-weight:600;color:var(--red);">PHC REFERRAL NEEDED</span></div>`:''}
      <div style="font-size:11px;color:var(--text-3);margin-top:8px;font-style:italic;">${flow.followup}</div>`;
    msgs.scrollTop=msgs.scrollHeight;
    _speak(flow.response.replace(/[•\n→]/g,' '));
    LS.push(CFG.LS_CONVOS,{id:'C'+Date.now(),timestamp:Date.now(),lang:state.language,userMsg:text,aiResponse:flow.response});
  },1600);
}
function repeatLastMessage(){
  const msgs=document.getElementById('voice-messages');if(!msgs)return;
  const ais=msgs.querySelectorAll('.msg-ai');
  const last=ais[ais.length-1];
  if(last) _speak(last.textContent.replace('AI सोच रही है...',''));
}
function _speak(text){
  if(!('speechSynthesis' in window))return;
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang=SPEECH_LANGS[state.language]||'hi-IN';u.rate=0.88;
  window.speechSynthesis.speak(u);
}

/* ─────────────────────────────────────────────────────────────────
   15 ▸ NAINA SCREEN — Camera / Anemia
───────────────────────────────────────────────────────────────── */
let _cam=null;
function initNaina(){
  const rc=document.getElementById('result-card');if(rc)rc.style.display='none';
  const sb=document.getElementById('scan-btn');if(sb){sb.style.display='block';sb.textContent='📷 Start Scan';sb.disabled=false;sb.onclick=startScan;}
  const ov=document.getElementById('cam-overlay');if(ov)ov.style.display='none';
  const ph=document.getElementById('cam-placeholder');
  if(ph){ph.style.display='flex';ph.innerHTML='<div style="font-size:48px;">👁</div><div style="font-size:13px;font-weight:500;">Camera Scanning Area</div><div style="font-size:11px;color:var(--text-3);text-align:center;max-width:200px;">Camera will activate when you tap "Start Scan"</div>';}
  const vid=document.getElementById('cam-video');if(vid){vid.style.display='none';vid.srcObject=null;}
  if(_cam){_cam.getTracks().forEach(t=>t.stop());_cam=null;}
}
function setScanType(type,el){
  document.querySelectorAll('#screen-naina .chip-row .chip').forEach(c=>c.classList.remove('active'));
  if(el)el.classList.add('active');state.scanType=type;
  const g=document.querySelector('.guide-label');
  if(g)g.textContent=type==='eye'?'आंख यहाँ रखें':type==='nail'?'नाखून यहाँ रखें':'हथेली यहाँ रखें';
}
function startScan(){
  const btn=document.getElementById('scan-btn'),ov=document.getElementById('cam-overlay'),ph=document.getElementById('cam-placeholder'),vid=document.getElementById('cam-video');
  btn.textContent='⏳ Starting Camera...';btn.disabled=true;
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})
      .then(s=>{_cam=s;if(vid){vid.srcObject=s;vid.style.display='block';}if(ph)ph.style.display='none';if(ov)ov.style.display='flex';btn.textContent='🔬 Analyze Now';btn.disabled=false;btn.onclick=analyzeScan;})
      .catch(()=>_fallback(btn,ov,ph));
  }else _fallback(btn,ov,ph);
}
function _fallback(btn,ov,ph){
  if(ph)ph.innerHTML='<div style="font-size:48px;animation:pulse 1.5s infinite;">👁</div><div style="font-size:13px;font-weight:500;color:var(--teal);">Analyzing image...</div><div style="font-size:11px;color:var(--text-3);">CNN processing...</div>';
  if(ov)ov.style.display='flex';btn.textContent='🔬 Simulate Analysis';btn.disabled=false;btn.onclick=analyzeScan;
}
function analyzeScan(){
  const btn=document.getElementById('scan-btn');if(btn){btn.textContent='⚡ Analyzing with CNN...';btn.disabled=true;}
  setTimeout(()=>{
    const results=[
      {grade:'Moderate',hb:'8.0–9.0 g/dL',conf:83,color:'var(--amber)',recommendation:'Moderate anemia detected.\n\n• IFA tablets: 1 tablet/day\n• Diet: पालक, गुड़, मसूर दाल, अनार\n• Re-test in 4 weeks\n• Pregnant → PHC within 1 week',icon:'⚠'},
      {grade:'Mild',hb:'9.0–10.9 g/dL',conf:78,color:'#A8D05A',recommendation:'Mild anemia.\n\n• IFA tablets prescribed\n• Diet: हरी सब्जियां, खजूर\n• Follow up in 6 weeks',icon:'💊'},
      {grade:'Normal',hb:'≥11.0 g/dL',conf:91,color:'var(--teal)',recommendation:'Hemoglobin appears normal.\n\n• Continue balanced diet\n• Regular check-up every 3 months',icon:'✅'},
      {grade:'Severe',hb:'<7.0 g/dL',conf:87,color:'var(--red)',recommendation:'Severe anemia!\n\n🚨 IMMEDIATE PHC REFERRAL\n• Do not delay\n• High risk for mother and baby',icon:'🚨'},
    ];
    const r=results[Math.floor(Math.random()*results.length)];
    _showScanResult(r);if(btn)btn.style.display='none';
    LS.push(CFG.LS_ANEMIA,{id:'AN'+Date.now(),grade:r.grade,hb:r.hb,conf:r.conf,scanType:state.scanType,createdAt:Date.now()});
  },2200);
}
function _showScanResult(r){
  const rd=document.getElementById('result-card');if(!rd)return;
  const ov=document.getElementById('cam-overlay');if(ov)ov.style.display='none';
  const sl=document.getElementById('scan-line');if(sl)sl.style.display='none';
  rd.style.display='block';
  rd.innerHTML=`<div class="result-card">
    <div class="result-grade"><div><div style="font-size:11px;color:var(--text-3);margin-bottom:2px;">ANEMIA GRADE</div><div class="grade-label" style="color:${r.color}">${r.icon} ${r.grade}</div></div><div style="text-align:right;"><div style="font-size:11px;color:var(--text-3);">AI Confidence</div><div style="font-size:22px;font-weight:700;color:${r.color}">${r.conf}%</div></div></div>
    <div style="font-size:12px;color:var(--text-2);margin-bottom:6px;">Estimated Hemoglobin</div>
    <div style="font-size:16px;font-weight:600;margin-bottom:8px;">${r.hb}</div>
    <div class="confidence-bar"><div class="conf-fill" style="width:${r.conf}%;background:${r.color};"></div></div>
    <div style="font-size:10px;color:var(--text-3);text-align:right;margin-top:4px;">MobileNetV2 · TFLite · Offline</div>
    <div class="result-reco"><pre style="font-family:inherit;white-space:pre-wrap;font-size:13px;">${r.recommendation}</pre></div>
    <div style="display:flex;gap:8px;margin-top:14px;">
      <button class="btn btn-primary" style="flex:1;padding:12px;font-size:13px;" onclick="saveResult('${r.grade}')">💾 Save to Record</button>
      <button class="btn btn-secondary" style="flex:1;padding:12px;font-size:13px;" onclick="initNaina()">🔄 Retake</button>
    </div></div>`;
}
function saveResult(grade){ showToast('✓ Saved — '+grade+' anemia recorded'); setTimeout(()=>showScreen('dashboard'),1400); }

/* ─────────────────────────────────────────────────────────────────
   16 ▸ NUTRITION — WHO Z-Score
───────────────────────────────────────────────────────────────── */
function initNutrition(){
  ['n-name','n-age','n-weight','n-height','n-muac'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  setGender('M');setEdema(false);
  const rc=document.getElementById('nutr-result-content');if(rc)rc.style.display='none';
  const em=document.getElementById('nutr-empty');if(em)em.style.display='block';
}
function setGender(g){
  state.nutrGender=g;
  const m=document.getElementById('ng-m');if(m)m.className='radio-opt'+(g==='M'?' sel':'');
  const f=document.getElementById('ng-f');if(f)f.className='radio-opt'+(g==='F'?' sel':'');
  calcNutrition();
}
function setEdema(v){
  state.nutrEdema=v;
  const y=document.getElementById('ne-y');if(y)y.className='radio-opt'+(v?' sel':'');
  const n=document.getElementById('ne-n');if(n)n.className='radio-opt'+(!v?' sel':'');
  calcNutrition();
}
function calcNutrition(){
  const ageM=parseFloat(document.getElementById('n-age')?.value);
  const wt=parseFloat(document.getElementById('n-weight')?.value);
  const ht=parseFloat(document.getElementById('n-height')?.value);
  const muac=parseFloat(document.getElementById('n-muac')?.value);
  const rc=document.getElementById('nutr-result-content');
  const em=document.getElementById('nutr-empty');
  if(!ageM||!wt||!ht||ageM<0||ageM>60||wt<=0||ht<=0){
    if(rc)rc.style.display='none';if(em)em.style.display='block';return;
  }
  if(rc)rc.style.display='block';if(em)em.style.display='none';
  const isM=state.nutrGender==='M';
  // WHO z-score approximations (0-60 months)
  const waz=((wt-(isM?ageM*0.24+7.8:ageM*0.23+7.5))/1.2).toFixed(1);
  const haz=((ht-(isM?ageM*0.88+49.5:ageM*0.86+48.8))/5.5).toFixed(1);
  const whz=((wt-(isM?ht*0.12+3.2:ht*0.11+3.0))/1.2).toFixed(1);
  const gc=z=>parseFloat(z)<-3?'var(--red)':parseFloat(z)<-2?'var(--amber)':'var(--teal)';
  _sv('waz-val',waz,gc(waz));_sv('haz-val',haz,gc(haz));_sv('whz-val',whz,gc(whz));
  let muacTxt='—';if(!isNaN(muac)&&muac>0)muacTxt=muac<11.5?'🔴 SAM (<11.5cm)':muac<12.5?'🟡 MAM (<12.5cm)':'🟢 Normal';
  _sv('muac-val',muacTxt,'');
  let cls,action,foods,bg;
  const wazN=parseFloat(waz),whzN=parseFloat(whz);
  if(state.nutrEdema||whzN<-3||(!isNaN(muac)&&muac<11.5)){cls='🚨 SAM — Severe Acute Malnutrition';action='URGENT: PHC referral for RUTF. Do not delay.';bg='rgba(240,68,68,0.10)';foods='Therapeutic feeding (RUTF — Plumpy\'Nut).\nPHC treatment required.';}
  else if(whzN<-2||(!isNaN(muac)&&muac<12.5)){cls='⚠ MAM — Moderate Acute Malnutrition';action='Supplementary feeding. High-calorie foods. Follow up in 2 weeks.';bg='rgba(245,166,35,0.10)';foods='• खिचड़ी with ghee\n• दाल with rice\n• केला, papaya\n• Eggs\n• Fortified porridge\n• Animal milk';}
  else if(wazN<-2){cls='📊 Underweight';action='Nutritional counseling. Energy-dense foods. Monthly weight tracking.';bg='rgba(245,166,35,0.06)';foods='• Dal, rice, sabzi with oil\n• Banana, sweet potato\n• Groundnuts\n• Jaggery (गुड़)';}
  else{cls='✅ Normal Nutritional Status';action='Continue balanced diet. Maintain immunization.';bg='rgba(0,200,150,0.08)';foods='• Fruits & vegetables\n• Dal and grains\n• Milk or dairy\n• Breastfeeding if < 2 years';}
  const bx=document.getElementById('nutr-class-box');if(bx)bx.style.background=bg;
  _sv('nutr-class',cls,'');_sv('nutr-action',action,'');
  const fe=document.getElementById('food-reco');if(fe)fe.innerHTML=foods.replace(/\n/g,'<br>');
}
function _sv(id,val,color){const e=document.getElementById(id);if(!e)return;e.textContent=val;if(color)e.style.color=color;}
function saveNutrition(){
  const ageM=document.getElementById('n-age')?.value;
  const wt=document.getElementById('n-weight')?.value;
  const ht=document.getElementById('n-height')?.value;
  if(!ageM||!wt||!ht){showToast('⚠ Please fill Age, Weight and Height');return;}
  LS.push(CFG.LS_NUTRITION,{id:'N'+Date.now(),patientName:document.getElementById('n-name')?.value||'Unknown',ageMonths:ageM,weight:wt,height:ht,muac:document.getElementById('n-muac')?.value||null,gender:state.nutrGender,edema:state.nutrEdema,classification:document.getElementById('nutr-class')?.textContent||'',createdAt:Date.now()});
  showToast('✓ Nutrition assessment saved');
}

/* ─────────────────────────────────────────────────────────────────
   17 ▸ PHC DASHBOARD
───────────────────────────────────────────────────────────────── */
function initPHC(){
  const pts=getPatients();
  const total=pts.length,pregnant=pts.filter(p=>p.pregnant).length;
  const highRisk=pts.filter(p=>p.risk==='emergency'||p.risk==='high').length;
  const anemiaRate=total?Math.round(pts.filter(p=>p.anemia&&p.anemia!=='none').length/total*100):57;
  const nums=document.querySelectorAll('#screen-phc .card-sm div:first-child');
  if(nums[0])nums[0].textContent=total;if(nums[1])nums[1].textContent=pregnant;
  if(nums[2])nums[2].textContent=anemiaRate+'%';if(nums[3])nums[3].textContent=highRisk;
  const villages=[{name:'Rampur',total:pts.length,risk:75,color:'var(--amber)'},{name:'Shivpuri',total:62,risk:45,color:'var(--teal)'},{name:'Nayagaon',total:41,risk:65,color:'var(--amber)'},{name:'Devgaon',total:28,risk:30,color:'var(--teal)'},{name:'Madanpur',total:15,risk:80,color:'var(--red)'}];
  const vb=document.getElementById('village-bars');
  if(vb)vb.innerHTML=villages.map(v=>`<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span style="color:var(--text-1);">${v.name}</span><span style="color:var(--text-3);">${v.total} patients</span></div><div style="height:8px;background:var(--bg-raised);border-radius:4px;"><div style="height:100%;width:${v.risk}%;background:${v.color};border-radius:4px;transition:width 1.2s ease;"></div></div><div style="font-size:10px;color:${v.color};margin-top:2px;">${v.risk}% at-risk</div></div>`).join('');
  const conditions=[{name:'Anemia',pct:anemiaRate,color:'var(--amber)'},{name:'Malnutrition (U5)',pct:38,color:'var(--red)'},{name:'Hypertension',pct:24,color:'var(--blue)'},{name:'High-Risk Pregnancy',pct:Math.round(highRisk/Math.max(total,1)*100)||18,color:'var(--red)'},{name:'Fever / Infection',pct:15,color:'var(--amber)'}];
  const cb=document.getElementById('condition-bars');
  if(cb)cb.innerHTML=conditions.map(c=>`<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span>${c.name}</span><span style="color:${c.color};font-weight:600;">${c.pct}%</span></div><div style="height:6px;background:var(--bg-raised);border-radius:3px;"><div style="height:100%;width:${c.pct}%;background:${c.color};border-radius:3px;"></div></div></div>`).join('');
}

/* ─────────────────────────────────────────────────────────────────
   18 ▸ TOAST
───────────────────────────────────────────────────────────────── */
let _tt=null;
function showToast(msg,dur=2600){
  const el=document.getElementById('toast');if(!el)return;
  if(_tt)clearTimeout(_tt);
  el.textContent=msg;el.style.display='block';el.style.animation='none';
  void el.offsetWidth;
  el.style.animation=`toastIn 0.3s ease, toastOut 0.3s ease ${dur-400}ms forwards`;
  _tt=setTimeout(()=>{el.style.display='none';},dur);
}

/* ─────────────────────────────────────────────────────────────────
   19 ▸ SPEECH RECOGNITION
───────────────────────────────────────────────────────────────── */
(function initSTT(){
  if(!('webkitSpeechRecognition' in window)&&!('SpeechRecognition' in window))return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const rec=new SR();
  window._recognition=rec;
  rec.continuous=false;rec.interimResults=true;rec.lang=SPEECH_LANGS[state.language]||'hi-IN';
  rec.onresult=e=>{
    const txt=Array.from(e.results).map(r=>r[0].transcript).join('');
    const box=document.getElementById('transcript-box');
    if(box){box.className='transcript-box listening';box.textContent=txt;}
    clearInterval(state.voiceInterval);
  };
  rec.onend=()=>{if(state.isListening)toggleListening();};
  rec.onerror=()=>{if(state.isListening)toggleListening();};
  const _orig=window.toggleListening;
  window.toggleListening=function(){
    if(!state.isListening){rec.lang=SPEECH_LANGS[state.language]||'hi-IN';try{rec.start();}catch(e){}}
    else{rec.stop();}
    _orig();
  };
})();

/* ─────────────────────────────────────────────────────────────────
   20 ▸ BOOT
───────────────────────────────────────────────────────────────── */
(function boot(){
  /* Inject shake keyframe */
  const s=document.createElement('style');
  s.textContent='@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}';
  document.head.appendChild(s);
  /* Seed data */
  seedDemoData();
  /* Restore language */
  const cfg=LS.get(CFG.LS_SETTINGS,{});
  if(cfg.language&&LANG_ORDER.includes(cfg.language)){
    state.language=cfg.language;
    document.querySelectorAll('.lang-btn').forEach(b=>{
      b.classList.remove('selected');
      if(b.dataset.lang===state.language)b.classList.add('selected');
    });
  }
  /* Recalculate all risks */
  recalcAllRisks();
  console.log('%c SwasthyaSaathi ✅ Ready','color:#00C896;font-weight:bold;font-size:14px;');
})();