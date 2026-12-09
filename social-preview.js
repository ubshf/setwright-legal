(() => {
  const STATE_KEY = 'setwright-social-preview-v1';
  const SAMPLE_PEOPLE = [
    { id:'mara', name:'Mara', handle:'mara_moves', focus:'Krafttraining', bio:'Konstanz schlägt Motivation.', status:'Heute: Oberkörper', banner:'fjord' },
    { id:'jonas', name:'Jonas', handle:'jonas_lifts', focus:'Powerlifting', bio:'Stark werden, Schritt für Schritt.', status:'Auf dem Weg zum nächsten PR', banner:'amber' },
    { id:'lena', name:'Lena', handle:'lena_strong', focus:'3× pro Woche', bio:'Training und Alltag in Balance.', status:'Beine erledigt ✓', banner:'violet' },
    { id:'kim', name:'Kim', handle:'kimtraining', focus:'Fitness & Mobility', bio:'Bewegen, lernen, wiederholen.', status:'Mobility am Abend', banner:'forest' },
    { id:'sam', name:'Sam', handle:'sam_sets', focus:'Krafttraining', bio:'Ein Satz nach dem anderen.', status:'Ready for the next set', banner:'amber' },
  ];
  const DEFAULTS = { friends:['mara'], incoming:['lena'], outgoing:[], shareWorkouts:false, detailLevel:'basic', shareDuration:true, shareProgress:false };
  let state;
  try { state={...DEFAULTS,...JSON.parse(localStorage.getItem(STATE_KEY)||'{}')}; }
  catch { state={...DEFAULTS}; }
  let view='feed', modal=null, returnView='feed', dock, appMain, root;

  const icon = name => ({
    activity:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
    users:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/></svg>',
    request:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6m3-3h-6"/></svg>',
    search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    share:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4.4m-6.8 7 6.8 4.1"/></svg>',
    clock:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    lift:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16M3 8v8m18-12v16m3-12v8M6 12h16"/></svg>',
    back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h11"/></svg>',
    trash:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>',
    close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>',
  }[name]);
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const getPerson = id => SAMPLE_PEOPLE.find(item=>item.id===id);
  const save = patch => { state={...state,...patch}; localStorage.setItem(STATE_KEY,JSON.stringify(state)); render(); };
  const getHistory = () => { try { const data=JSON.parse(localStorage.getItem('satzwerk-v2')||'{}'); return Array.isArray(data.history)?data.history:[]; } catch { return []; } };
  const getRows = ex => [ex?.rows,ex?.entries,ex?.setEntries,Array.isArray(ex?.sets)?ex.sets:null].find(Array.isArray)||[];
  const getSetCount = ex => { const rows=getRows(ex); return rows.length||Number(ex?.sets)||0; };
  const getWorkoutStats = workout => {
    const exercises=Array.isArray(workout?.exercises)?workout.exercises:[];
    const sets=exercises.reduce((sum,ex)=>sum+getSetCount(ex),0);
    const volume=exercises.reduce((sum,ex)=>sum+getRows(ex).reduce((subtotal,row)=>subtotal+(Number(row?.kg??row?.weight)||0)*(Number(row?.reps)||0),0),0);
    return { exercises:exercises.length,sets,volume };
  };
  const timeLabel = seconds => { const min=Math.max(1,Math.round((Number(seconds)||0)/60)); return min>=60?`${Math.floor(min/60)} h ${min%60} min`:`${min} Min.`; };
  const openModal = (type,data,from=view) => { modal={type,data}; returnView=from; render(); };
  const closeModal = () => { modal=null; render(); };
  const go = next => { modal=null; view=next; render(); };
  const profileButton = (person,cls='') => `<button type="button" class="sp-profile-trigger ${cls}" data-profile="${esc(person.id)}"><span class="sp-avatar sp-${esc(person.banner)}">${esc(person.name.slice(0,1).toUpperCase())}</span><span class="sp-person-copy"><strong>${esc(person.name)}</strong><small>@${esc(person.handle)} · ${esc(person.focus)}</small></span></button>`;
  const actions = (id,kind) => kind==='find'
    ? `<button class="sp-accept" data-action="add" data-id="${esc(id)}" aria-label="Freundschaftsanfrage senden">+</button>`
    : kind==='request'
      ? `<span class="sp-actions"><button class="sp-accept" data-action="accept" data-id="${esc(id)}" aria-label="Annehmen">✓</button><button class="sp-icon-btn" data-action="decline" data-id="${esc(id)}" aria-label="Ablehnen">×</button></span>`
      : `<button class="sp-swipe-trash" data-action="remove-open" data-id="${esc(id)}" aria-label="Freund entfernen">${icon('trash')}</button>`;
  const profileRow = (person,kind) => `<div class="sp-swipe-wrap" data-friend-row="${esc(person.id)}"><article class="sp-person" data-swipe-row="${esc(person.id)}">${profileButton(person)}${actions(person.id,kind)}</article></div>`;
  const summaryLine = (workout,stats,showDuration=state.shareDuration) => `<div class="sp-stats"><span>${icon('lift')} ${stats.exercises} Übungen</span>${showDuration?`<span>${icon('clock')} ${timeLabel(workout.durationSeconds??workout.duration)}</span>`:''}<span>${stats.sets} Sätze</span>${stats.volume?`<span>${Math.round(stats.volume).toLocaleString('de-DE')} kg Volumen</span>`:''}</div>`;
  const exerciseDetail = (workout,level=state.detailLevel) => {
    const exercises=Array.isArray(workout?.exercises)?workout.exercises:[];
    if(!exercises.length)return '<p class="sp-muted">Für dieses Training sind keine Übungsdetails gespeichert.</p>';
    return `<div class="sp-exercise-list">${exercises.map((ex,index)=>{
      const rows=getRows(ex),n=getSetCount(ex);
      const sets=level==='sets'&&rows.length?`<ul class="sp-set-list">${rows.map((row,i)=>`<li><span>Satz ${i+1}</span><strong>${esc(row.kg??row.weight??'–')} kg · ${esc(row.reps??'–')} Wdh.</strong></li>`).join('')}</ul>`:'';
      return `<article class="sp-exercise"><div><strong>${esc(ex.name||`Übung ${index+1}`)}</strong><small>${n} Sätze${level==='sets'?' · Gewicht und Wiederholungen':''}</small></div>${sets}</article>`;
    }).join('')}</div>`;
  };
  const sampleWorkout = { id:'sample-mara-upper', name:'Oberkörper', durationSeconds:2880, at:'vor 2 Stunden', exercises:[
    {name:'Bankdrücken',sets:[{kg:55,reps:8},{kg:55,reps:8},{kg:52.5,reps:9}]},
    {name:'Rudern',sets:[{kg:45,reps:10},{kg:45,reps:10},{kg:45,reps:9}]},
    {name:'Schulterdrücken',sets:[{kg:25,reps:10},{kg:25,reps:9},{kg:22.5,reps:10}]},
    {name:'Lat Pulldown',sets:[{kg:50,reps:10},{kg:50,reps:10},{kg:50,reps:9}]},
    {name:'Hammer Curls',sets:[{kg:12.5,reps:12},{kg:12.5,reps:11},{kg:10,reps:12}]},
    {name:'Face Pulls',sets:[{kg:20,reps:15}]},
  ]};
  const progressChart = (history=null) => {
    if(!Array.isArray(history))return '<div class="sp-chart"><div class="sp-chart-title"><strong>Kraftverlauf</strong><small>Letzte Trainings · Bankdrücken</small></div><svg viewBox="0 0 300 108" role="img" aria-label="Kraftverlauf"><path class="sp-chart-grid" d="M20 20H292M20 48H292M20 76H292"/><path class="sp-chart-line" d="M24 78 76 68 128 72 180 49 232 42 286 23"/><circle cx="24" cy="78" r="3"/><circle cx="76" cy="68" r="3"/><circle cx="128" cy="72" r="3"/><circle cx="180" cy="49" r="3"/><circle cx="232" cy="42" r="3"/><circle cx="286" cy="23" r="3"/></svg><div class="sp-chart-labels"><span>6 Trainings</span><strong>+12,5 kg</strong></div></div>';
    const recent=history.slice(0,10).reverse();
    const target=[...recent].reverse().flatMap(workout=>workout.exercises||[]).find(ex=>getRows(ex).some(row=>Number(row.kg??row.weight)>0));
    if(!target)return '<div class="sp-chart sp-muted">Für den Kraftverlauf fehlen gespeicherte Gewichte.</div>';
    const exerciseName=String(target.name||'Übung');
    const points=recent.map((workout,index)=>{
      const ex=(workout.exercises||[]).find(item=>String(item.name||'').trim().toLowerCase()===exerciseName.trim().toLowerCase());
      const weights=getRows(ex).map(row=>Number(row.kg??row.weight)).filter(Number.isFinite);
      return weights.length?{index,value:Math.max(...weights)}:null;
    }).filter(Boolean);
    if(points.length<2)return '<div class="sp-chart sp-muted">Für den Kraftverlauf werden zwei Trainings mit '+esc(exerciseName)+' benötigt.</div>';
    const min=Math.min(...points.map(point=>point.value)),max=Math.max(...points.map(point=>point.value)),span=Math.max(1,max-min);
    const coords=points.map((point,index)=>({x:24+(points.length===1?0:index*262/(points.length-1)),y:82-(point.value-min)/span*58}));
    const path=coords.map((point,index)=>`${index?'L':'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
    const dots=coords.map(point=>`<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3"/>`).join('');
    const change=points.at(-1).value-points[0].value,delta=`${change>0?'+':''}${change.toLocaleString('de-DE',{maximumFractionDigits:1})} kg`;
    return `<div class="sp-chart"><div class="sp-chart-title"><strong>Kraftverlauf</strong><small>Letzte ${points.length} Trainings · ${esc(exerciseName)}</small></div><svg viewBox="0 0 300 108" role="img" aria-label="Kraftverlauf für ${esc(exerciseName)}"><path class="sp-chart-grid" d="M20 24H292M20 53H292M20 82H292"/><path class="sp-chart-line" d="${path}"/>${dots}</svg><div class="sp-chart-labels"><span>Erstes bis letztes Training</span><strong>${delta}</strong></div></div>`;
  };

  function ensureUI(){
    dock=document.querySelector('nav.tabbar.glass-dock'); appMain=document.querySelector('main.app-main');
    if(!dock||!appMain)return false;
    if(!dock.querySelector('[data-social-tab]')){
      const button=document.createElement('button'); button.type='button';button.dataset.socialTab='true';button.dataset.dockTab='Social';button.setAttribute('aria-label','Social');button.title='Social';button.innerHTML=icon('users');
      ['pointerdown','pointermove','pointerup'].forEach(type=>button.addEventListener(type,event=>event.stopPropagation()));
      button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(root?.hidden)show();else go('feed');});
      dock.querySelector('[data-dock-tab]')?.after(button);
    }
    if(!root){root=document.createElement('section');root.className='social-preview-screen';root.hidden=true;root.setAttribute('aria-label','Social');document.body.append(root);}
    updateDock(); return true;
  }
  function updateDock(){
    if(!dock||!root)return;
    dock.style.setProperty('--dock-count','4');dock.style.setProperty('--lens-size','calc((100% - 14px) / 4)');dock.style.gridTemplateColumns='repeat(4,minmax(0,1fr))';
    const socialOn=!root.hidden,native=[...dock.querySelectorAll('[data-dock-tab]:not([data-social-tab])')],current=native.findIndex(button=>button.getAttribute('aria-current')==='page');
    dock.style.setProperty('--dock-slot',socialOn?'1':String(current<1?0:current+1));
    dock.querySelectorAll('[data-dock-tab]').forEach(button=>{const selected=button.hasAttribute('data-social-tab')?socialOn:(!socialOn&&button.getAttribute('aria-current')==='page');if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  }
  function show(){if(!ensureUI())return;root.hidden=false;appMain.hidden=true;updateDock();render();}
  function hide(){if(root&&!root.hidden){root.hidden=true;if(appMain)appMain.hidden=false;updateDock();requestAnimationFrame(()=>requestAnimationFrame(updateDock));}}

  function makeFeedCard(person,workout,own=false){
    const stats=getWorkoutStats(workout);
    const level=own?state.detailLevel:'basic';
    const previousLevel=state.detailLevel;
    if(own)state.detailLevel=level;
    const summary=summaryLine(workout,stats,own?state.shareDuration:true);
    if(own)state.detailLevel=previousLevel;
    const detail=own&&state.detailLevel!=='basic'?exerciseDetail(workout):'';
    return `<article class="sp-card sp-feed-card"><div class="sp-card-head">${profileButton(person,'sp-feed-profile')}<span class="sp-chip">${own?'Du':'Freund'}</span><small>${esc(workout.at||'')}</small></div><button class="sp-workout-open" data-workout="${esc(workout.id||'sample')}"><span class="sp-workout-name">${esc(workout.name||'Training')}</span>${summary}${detail?`<div class="sp-card-detail">${detail}</div>`:''}<span class="sp-detail-link">Details ${icon('back')}</span></button>${(own?state.shareProgress:true)?progressChart(own?getHistory():null):''}</article>`;
  }
  function renderBody(){
    const friends=state.friends.map(getPerson).filter(Boolean),incoming=state.incoming.map(getPerson).filter(Boolean),outgoing=state.outgoing.map(getPerson).filter(Boolean);
    const candidates=SAMPLE_PEOPLE.filter(person=>![...state.friends,...state.incoming,...state.outgoing].includes(person.id));
    const history=state.shareWorkouts?getHistory().slice(0,1):[];
    if(view==='feed')return `<section class="sp-stack">${makeFeedCard(getPerson('mara'),sampleWorkout)}${history.map(workout=>makeFeedCard({id:'self',name:'Du',handle:'dein_profil',focus:''},workout,true)).join('')}</section>`;
    if(view==='friends')return `<section class="sp-card"><h2>Freunde</h2>${friends.length?friends.map(person=>profileRow(person,'friend')).join(''):'<p class="sp-empty">Noch keine Freunde.</p>'}</section>`;
    if(view==='requests')return `<section class="sp-card"><h2>Anfragen</h2>${incoming.length?incoming.map(person=>profileRow(person,'request')).join(''):'<p class="sp-empty">Keine offenen Anfragen.</p>'}${outgoing.length?`<h3>Gesendet</h3>${outgoing.map(person=>`<div class="sp-person">${profileButton(person)}<span class="sp-pending">Ausstehend</span></div>`).join('')}`:''}</section>`;
    if(view==='find')return `<section class="sp-card"><h2>Freunde finden</h2><label class="sp-search">${icon('search')}<input type="search" placeholder="Name oder @Benutzername" aria-label="Name oder Benutzername suchen"></label><div class="sp-results">${candidates.map(person=>profileRow(person,'find')).join('')}</div><p class="sp-empty sp-no-results" hidden>Keine passenden Profile.</p></section>`;
    if(view==='sharing')return `<section class="sp-card sp-sharing"><h2>Training teilen</h2><p>Lege fest, welche Trainingsdaten deine bestätigten Freunde sehen können.</p><label class="sp-toggle"><span><strong>Workouts teilen</strong><small>Dein letztes abgeschlossenes Training im Feed.</small></span><input type="checkbox" data-pref="shareWorkouts" ${state.shareWorkouts?'checked':''}></label><div class="sp-setting-block"><div><strong>Workout-Details</strong><small>Wähle die Detailstufe für geteilte Trainings.</small></div><div class="sp-detail-choices" role="group" aria-label="Geteilte Workout-Details"><button data-level="basic" aria-pressed="${state.detailLevel==='basic'}"><strong>Übersicht</strong><small>Name, Übungen, Sätze und Volumen</small></button><button data-level="exercises" aria-pressed="${state.detailLevel==='exercises'}"><strong>Übungen</strong><small>Zusätzlich Übungsnamen und Satzanzahl</small></button><button data-level="sets" aria-pressed="${state.detailLevel==='sets'}"><strong>Sätze und Gewichte</strong><small>Zusätzlich Wiederholungen und Gewicht je Satz</small></button></div></div><label class="sp-toggle"><span><strong>Trainingsdauer anzeigen</strong></span><input type="checkbox" data-pref="shareDuration" ${state.shareDuration?'checked':''}></label><label class="sp-toggle"><span><strong>Kraftverlauf teilen</strong><small>Fortschritt aus den letzten Trainings als Diagramm.</small></span><input type="checkbox" data-pref="shareProgress" ${state.shareProgress?'checked':''}></label></section>`;
    return '';
  }
  function render(){
    if(!root||root.hidden)return;
    const tabs=[['feed','Feed','activity'],['friends','Freunde','users'],['requests','Anfragen','request'],['find','Finden','search'],['sharing','Teilen','share']];
    root.innerHTML=`<div class="sp-content"><header class="sp-heading"><h1>Social</h1></header><nav class="sp-tabs" role="tablist" aria-label="Social-Navigation">${tabs.map(([id,label,ico])=>`<button data-view="${id}" aria-selected="${view===id}">${icon(ico)}<span>${label}</span>${id==='requests'&&state.incoming.length?`<b class="sp-count">${state.incoming.length}</b>`:''}</button>`).join('')}</nav>${renderBody()}</div>${modal?renderModal():''}`;
    bindEvents();updateDock();
  }
  function renderModal(){
    const {type,data}=modal;
    let title='',content='';
    if(type==='workout'){
      title=data.name||'Training';const stats=getWorkoutStats(data);
      content=`<div class="sp-workout-summary">${summaryLine(data,stats,data.id==='sample-mara-upper'?true:state.shareDuration)}</div>${data.id==='sample-mara-upper'?'<p class="sp-modal-subtitle">Oberkörper · heute</p>':''}${exerciseDetail(data,data.id==='sample-mara-upper'?'sets':state.detailLevel)}${data.id==='sample-mara-upper'?progressChart():state.shareProgress?progressChart(getHistory()):''}`;
    }else if(type==='profile'){
      const person=data;title=person.name;
      content=`<div class="sp-profile-banner sp-banner-${esc(person.banner)}"></div><div class="sp-profile-card"><span class="sp-avatar sp-profile-avatar sp-${esc(person.banner)}">${esc(person.name.slice(0,1).toUpperCase())}</span><h2>${esc(person.name)}</h2><p class="sp-handle">@${esc(person.handle)} · ${esc(person.focus)}</p><p class="sp-bio">${esc(person.bio)}</p>${person.status?`<div class="sp-status">${esc(person.status)}</div>`:''}${state.friends.includes(person.id)?'<span class="sp-chip">Freund</span>':state.outgoing.includes(person.id)?'<span class="sp-pending">Anfrage gesendet</span>':`<button class="sp-accept sp-profile-add" data-action="add" data-id="${esc(person.id)}">${icon('users')} Freund hinzufügen</button>`}</div>`;
    }else if(type==='remove'){
      title='Freund entfernen?';content=`<p>${esc(data.name)} wird aus deiner Freundesliste entfernt.</p><div class="sp-modal-actions"><button class="sp-secondary" data-modal-close>Abbrechen</button><button class="sp-danger" data-action="remove-confirm" data-id="${esc(data.id)}">Entfernen</button></div>`;
    }
    return `<div class="sp-modal-backdrop" data-modal-backdrop><section class="sp-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sp-sheet-handle" data-sheet-handle aria-label="Nach unten ziehen zum Schließen"><i></i></div><header class="sp-sheet-head"><button class="sp-back" data-modal-close aria-label="Zurück">${icon('back')}</button><h2>${esc(title)}</h2><button class="sp-close" data-modal-close aria-label="Schließen">${icon('close')}</button></header><div class="sp-sheet-scroll">${content}</div></section></div>`;
  }
  function bindEvents(){
    root.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>go(button.dataset.view)));
    root.querySelectorAll('[data-profile]').forEach(button=>button.addEventListener('click',()=>{const p=getPerson(button.dataset.profile);if(p)openModal('profile',p,view);}));
    root.querySelectorAll('[data-workout]').forEach(button=>button.addEventListener('click',()=>openModal('workout',button.dataset.workout==='sample-mara-upper'?sampleWorkout:(getHistory().find(item=>item.id===button.dataset.workout)||{}),view)));
    root.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',event=>{
      event.stopPropagation();const id=button.dataset.id;
      if(button.dataset.action==='add')save({outgoing:[...new Set([...state.outgoing,id])]});
      if(button.dataset.action==='accept')save({incoming:state.incoming.filter(value=>value!==id),friends:[...new Set([...state.friends,id])]});
      if(button.dataset.action==='decline')save({incoming:state.incoming.filter(value=>value!==id)});
      if(button.dataset.action==='remove-open')openModal('remove',getPerson(id),view);
      if(button.dataset.action==='remove-confirm'){save({friends:state.friends.filter(value=>value!==id)});modal=null;render();}
    }));
    root.querySelectorAll('[data-pref]').forEach(input=>input.addEventListener('change',()=>save({[input.dataset.pref]:input.checked})));
    root.querySelectorAll('[data-level]').forEach(button=>button.addEventListener('click',()=>save({detailLevel:button.dataset.level})));
    const search=root.querySelector('input[type="search"]');search?.addEventListener('input',()=>{const query=search.value.toLowerCase().replace(/^@/,'').trim();let visible=0;root.querySelectorAll('.sp-results [data-profile]').forEach(button=>{const match=button.textContent.toLowerCase().includes(query);button.closest('.sp-person').hidden=!match;if(match)visible++;});const empty=root.querySelector('.sp-no-results');if(empty)empty.hidden=visible>0;});
    root.querySelectorAll('[data-modal-close]').forEach(button=>button.addEventListener('click',closeModal));
    root.querySelector('[data-modal-backdrop]')?.addEventListener('click',event=>{if(event.target===event.currentTarget)closeModal();});
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointerdown',event=>{event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.dataset.startY=String(event.clientY);});
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointerup',event=>{const delta=event.clientY-Number(event.currentTarget.dataset.startY||event.clientY);if(delta>60)closeModal();else event.currentTarget.closest('.sp-sheet').style.removeProperty('--sheet-drag');});
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointermove',event=>{if(event.currentTarget.hasPointerCapture(event.pointerId)){const delta=Math.max(0,event.clientY-Number(event.currentTarget.dataset.startY||event.clientY));event.currentTarget.closest('.sp-sheet').style.setProperty('--sheet-drag',`${delta}px`);}});
    root.querySelectorAll('[data-swipe-row]').forEach(row=>{
      let startX=0,startY=0;
      row.style.touchAction='pan-y';
      row.addEventListener('touchstart',event=>{startX=event.touches[0].clientX;startY=event.touches[0].clientY;},{passive:true});
      row.addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-startX,dy=event.changedTouches[0].clientY-startY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){row.closest('.sp-swipe-wrap')?.classList.toggle('is-open',dx<0);row.dataset.preventClick='true';setTimeout(()=>delete row.dataset.preventClick,350);}},{passive:true});
      row.addEventListener('click',event=>{if(row.dataset.preventClick){event.preventDefault();event.stopPropagation();delete row.dataset.preventClick;}},true);
    });
    root.onkeydown=event=>{if(event.key==='Escape'&&modal)closeModal();};
  }
  document.addEventListener('click',event=>{if(event.target.closest('nav.tabbar.glass-dock [data-dock-tab]:not([data-social-tab])'))hide();},true);
  const observer=new MutationObserver(()=>{if(ensureUI()&&!root.hidden&&appMain.hidden!==true)appMain.hidden=true;});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  const start=()=>ensureUI();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
