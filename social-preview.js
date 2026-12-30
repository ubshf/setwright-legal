(() => {
  const STATE_KEY = 'setwright-social-preview-v1';
  const SAMPLE_PEOPLE = [
    { id:'mara', name:'Mara', handle:'mara_moves', focus:'Krafttraining', bio:'Konstanz schlägt Motivation.', status:'Heute: Oberkörper', banner:'fjord' },
    { id:'jonas', name:'Jonas', handle:'jonas_lifts', focus:'Powerlifting', bio:'Stark werden, Schritt für Schritt.', status:'Auf dem Weg zum nächsten PR', banner:'amber' },
    { id:'lena', name:'Lena', handle:'lena_strong', focus:'3× pro Woche', bio:'Training und Alltag in Balance.', status:'Beine erledigt ✓', banner:'violet' },
    { id:'kim', name:'Kim', handle:'kimtraining', focus:'Fitness & Mobility', bio:'Bewegen, lernen, wiederholen.', status:'Mobility am Abend', banner:'forest' },
    { id:'sam', name:'Sam', handle:'sam_sets', focus:'Krafttraining', bio:'Ein Satz nach dem anderen.', status:'Ready for the next set', banner:'amber' },
  ];
  const DEFAULTS = { friends:[], incoming:[], outgoing:[], shareWorkouts:true, shareExercises:false, shareSets:false, shareDuration:true, shareProgress:true, reactions:{}, messages:[], settingsVersion:2 };
  let state;
  try {
    const stored=JSON.parse(localStorage.getItem(STATE_KEY)||'{}');
    state={...DEFAULTS,...stored,friends:[],incoming:[],outgoing:[],messages:[],reactions:{}};
    if(stored.settingsVersion!==2)state={...state,shareWorkouts:true,shareExercises:false,shareSets:false,shareDuration:true,shareProgress:true,settingsVersion:2};
  }
  catch { state={...DEFAULTS}; }
  let pendingAttachments=[],editingAttachments=[];const signedFiles=new Map();
  let publishQueue=Promise.resolve();
  let lastPublishedWorkoutSignature='';
  let keyboardLayout=null,searchTimer=null,searchSequence=0,refreshSequence=0,mentionSearchTimer=null,mentionSearchSequence=0,sendingMessage=false,composerDraft='',pendingMessageId=null,replyingMessageId=null,mentionMatches=[];
  let people=[],remotePosts=[],sessionUser=null,serverError='',editingMessage=null,lastProfileSyncUser=null,lastProfileSyncSignature='',profileSyncPromise=null;
  let view='feed', modal=null, returnView='feed', dock, appMain, root;
  let pendingNotificationPost=null,pendingNotificationRequests=false,pendingNotificationFriend=null;
  try{if(typeof screen.orientation?.lock==='function')screen.orientation.lock('portrait').catch(()=>{});}catch{}

  const icon = name => ({
    activity:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
    users:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/></svg>',
    group:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-6.5a4 4 0 0 1 0 7.7M18 15h.5a3.5 3.5 0 0 1 3.5 3.5V21"/></svg>',
    request:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6m3-3h-6"/></svg>',
    search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    share:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4.4m-6.8 7 6.8 4.1"/></svg>',
    clock:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    lift:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16M3 8v8m18-12v16m3-12v8M6 12h16"/></svg>',
    back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h11"/></svg>',
    trash:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>',
    close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>',
    settings:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>',
    clip:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 11-9 9a6 6 0 0 1-8-8L14 2a4 4 0 0 1 6 6L10 18a2 2 0 0 1-3-3l9-9"/></svg>',
    plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    down:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7 7 7 7-7"/></svg>',
    send:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  }[name]);
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const getPerson = id => {const person=people.find(item=>item.id===id)||SAMPLE_PEOPLE.find(item=>item.id===id);if(!person)return person;if(person.id!==sessionUser&&String(person.name||'').trim().toLowerCase()==='du')return {...person,name:person.handle||'Freund'};return person;};
  const bannerPreset = person => ['fjord','amber','violet','forest'].includes(person?.banner)?person.banner:'fjord';
  const isImageSource = value => typeof value==='string'&&(/^(data:image\/[a-z0-9.+-]+;base64,)/i.test(value)||/^https:\/\//i.test(value));
  const profileBannerImage = person => isImageSource(person?.banner)?`<img class="sp-profile-banner-image" loading="lazy" decoding="async" src="${esc(person.banner)}" alt="">`:'';
  const staticAvatarCache=new Map();
  function freezeAnimatedAvatars(container=root){
    if(!container)return;
    for(const image of container.querySelectorAll('.sp-avatar img,.profile-avatar-image')){
      const source=image.currentSrc||image.src;
      if(!/^data:image\/gif/i.test(source)&&!/\.gif(?:[?#]|$)/i.test(source))continue;
      if(image.dataset.staticPending)continue;
      image.dataset.staticPending='true';image.style.visibility='hidden';
      let pending=staticAvatarCache.get(source);
      if(!pending){pending=new Promise(resolve=>{const frame=new Image();if(/^https:\/\//i.test(source))frame.crossOrigin='anonymous';frame.onload=()=>{try{const scale=Math.min(1,320/Math.max(frame.naturalWidth,frame.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(frame.naturalWidth*scale));canvas.height=Math.max(1,Math.round(frame.naturalHeight*scale));canvas.getContext('2d').drawImage(frame,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/webp',.82));}catch{resolve(null);}};frame.onerror=()=>resolve(null);frame.src=source;});staticAvatarCache.set(source,pending);}
      pending.then(url=>{if(!image.isConnected)return;if(url){image.src=url;image.style.visibility='';delete image.dataset.staticPending;}else{const parent=image.parentElement,initial=parent?.dataset.initial||'?';image.remove();if(parent)parent.textContent=initial;}});
    }
  }
  const shortStatus = value => { const original=String(value||'').trim(),words=original.split(/\s+/);let result='';for(let word of words){if(!result&&Array.from(word).length>24)word=`${Array.from(word).slice(0,21).join('')}…`;const next=result?`${result} ${word}`:word;if(Array.from(next).length>48)break;result=next;}return result===original?result:`${result||Array.from(words[0]||'').slice(0,21).join('')}…`; };
  const save = patch => {state={...state,...patch};const {shareWorkouts,shareExercises,shareSets,shareDuration,shareProgress,settingsVersion}=state;localStorage.setItem(STATE_KEY,JSON.stringify({shareWorkouts,shareExercises,shareSets,shareDuration,shareProgress,settingsVersion}));render();if('reactions' in patch)syncReactions(patch.reactions).catch(showServerError);if('shareWorkouts' in patch||'shareExercises' in patch||'shareSets' in patch||'shareDuration' in patch)publishWorkout().then(refreshSocial).catch(showServerError);};
  const getHistory = () => { try { const data=JSON.parse(localStorage.getItem('satzwerk-v2')||'{}'); return Array.isArray(data.history)?data.history:[]; } catch { return []; } };
  const socialCutoff = () => new Date(Date.now()-7*86400000).toISOString();
  const getRows = ex => [ex?.rows,ex?.entries,ex?.setEntries,Array.isArray(ex?.sets)?ex.sets:null].find(Array.isArray)||[];
  const getSetCount = ex => { const rows=getRows(ex); return rows.length||Number(ex?.sets)||0; };
  const getWorkoutStats = workout => {
    const exercises=Array.isArray(workout?.exercises)?workout.exercises:[];
    if(workout?.summary)return workout.summary;
    const sets=exercises.reduce((sum,ex)=>sum+(getRows(ex).length?getRows(ex).filter(row=>row&&row.done!==false).length:getSetCount(ex)),0);
    const workingRows=exercises.flatMap(getRows).filter(row=>row&&row.done!==false&&!row.warmup);
    const volume=workingRows.reduce((sum,row)=>sum+(Math.max(0,Number(row?.kg??row?.weight)||0)+Math.max(0,Number(row?.extraKg)||0))*Math.max(0,Number(row?.reps)||0),0);
    return { exercises:exercises.length,sets,volume,unknownExtra:workingRows.some(row=>Number(row.extraPlates)>0) };
  };
  const timeLabel = seconds => { const min=Math.max(1,Math.round((Number(seconds)||0)/60)); return min>=60?`${Math.floor(min/60)} h ${min%60} min`:`${min} Min.`; };
  const openModal = (type,data,from=view) => { modal={type,data}; returnView=from; render(); };
  const closeModal = () => { modal=null; render(); };
  const go = next => { modal=null; view=next; render(); };
  const profileButton = (person,cls='') => `<button type="button" class="sp-profile-trigger ${cls}" data-profile="${esc(person.id)}"><span class="sp-avatar sp-${bannerPreset(person)}" data-initial="${esc((person.name||'?').slice(0,1).toUpperCase())}">${person.avatar?`<img class="profile-avatar-image" src="${esc(person.avatar)}" alt="">`:esc(person.name.slice(0,1).toUpperCase())}</span><span class="sp-person-copy"><strong>${esc(person.name)}</strong><small>@${esc(person.handle)}${person.focus?` · ${esc(person.focus)}`:''}</small></span></button>`;
  const actions = (id,kind) => kind==='find'
    ? `<button class="sp-accept" data-action="add" data-id="${esc(id)}" aria-label="Freundschaftsanfrage senden">+</button>`
    : kind==='request'
      ? `<span class="sp-actions"><button class="sp-accept" data-action="accept" data-id="${esc(id)}" aria-label="Annehmen">✓</button><button class="sp-icon-btn" data-action="decline" data-id="${esc(id)}" aria-label="Ablehnen">×</button></span>`
      : '';
  const profileRow = (person,kind) => `<div class="sp-swipe-wrap ${kind==='friend'?'is-friend-row':''}" data-friend-row="${esc(person.id)}"><article class="sp-person" data-swipe-row="${esc(person.id)}">${profileButton(person)}${kind==='friend'?`<button class="sp-friend-remove" data-action="remove-open" data-id="${esc(person.id)}" aria-label="${esc(person.name)} als Freund entfernen">${icon('trash')}</button>`:actions(person.id,kind)}</article></div>`;
  const searchRow = person => {
    const status=state.friends.includes(person.id)?'Freund':state.incoming.includes(person.id)?'Anfrage erhalten':state.outgoing.includes(person.id)?'Anfrage gesendet':'';
    return `<article class="sp-person">${profileButton(person)}${status?`<span class="sp-search-status">${status}</span>`:actions(person.id,'find')}</article>`;
  };
  const suggestedPeople = () => people.filter(person=>person.id!==sessionUser).sort((a,b)=>Number(state.friends.includes(b.id))-Number(state.friends.includes(a.id))||String(a.handle||a.name).localeCompare(String(b.handle||b.name),'de')).slice(0,8);
  const summaryLine = (workout,stats,showDuration=state.shareDuration) => `<div class="sp-stats"><span>${icon('lift')} ${stats.exercises} Übungen</span>${showDuration&&(workout.durationSeconds??workout.duration)!=null?`<span>${icon('clock')} ${timeLabel(workout.durationSeconds??workout.duration)}</span>`:''}<span>${stats.sets} Sätze</span>${stats.volume?`<span title="Gewicht × Wiederholungen aller abgehakten Arbeitssätze dieser Einheit, ohne Aufwärmsätze${stats.unknownExtra?' und ohne unbekannte Zusatzlast':''}">${Number(stats.volume).toLocaleString('de-DE',{maximumFractionDigits:2})} kg Volumen${stats.unknownExtra?' (ohne unbekannte Scheiben)':''}</span>`:stats.unknownExtra?'<span>Volumen unbekannt (Zusatzscheiben)</span>':''}</div>`;
  const exerciseDetail = (workout,level=state.shareSets?'sets':state.shareExercises?'exercises':'basic') => {
    if(level==='basic')return '<p class="sp-muted">Übungsdetails werden nicht geteilt.</p>';
    const exercises=Array.isArray(workout?.exercises)?workout.exercises:[];
    if(!exercises.length)return '<p class="sp-muted">Für dieses Training sind keine Übungsdetails gespeichert.</p>';
    return `<div class="sp-exercise-list">${exercises.map((ex,index)=>{
      const rows=getRows(ex),n=getSetCount(ex);
      const sets=level==='sets'&&rows.length?`<ul class="sp-set-list">${rows.map((row,i)=>`<li><span>Satz ${i+1}${row.warmup?' · Aufwärmen':''}${row.dropSet?' · Drop-Satz':''}</span><strong>${esc(row.kg??row.weight??'–')} kg${Number(row.extraKg)>0?` + ${esc(Number(row.extraKg).toLocaleString('de-DE',{maximumFractionDigits:2}))} kg`:''}${Number(row.extraPlates)>0?` + ${esc(row.extraPlates)} Scheibe(n) (Gewicht unbekannt)`:''} · ${esc(row.reps??'–')} Wdh.</strong></li>`).join('')}</ul>`:'';
      return `<article class="sp-exercise"><div><strong>${esc(ex.name||`Übung ${index+1}`)}</strong><small>${level==='sets'?`${n} Sätze · Gewicht und Wiederholungen`:`${n} Sätze`}</small></div>${sets}</article>`;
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
    if(!Array.isArray(history))return '<div class="sp-chart"><div class="sp-chart-title"><strong>Kraftverlauf</strong><small>Letzte 5 Trainings · Bankdrücken</small></div><svg viewBox="0 0 300 120" role="img" aria-label="Kraftverlauf"><path class="sp-chart-grid" d="M32 20H292M32 50H292M32 80H292"/><text x="0" y="23">60</text><text x="0" y="53">50</text><text x="0" y="83">40</text><path class="sp-chart-line" d="M36 82 100 70 164 75 228 49 288 28"/><circle cx="36" cy="82" r="4"/><circle cx="100" cy="70" r="4"/><circle cx="164" cy="75" r="4"/><circle cx="228" cy="49" r="4"/><circle cx="288" cy="28" r="4"/></svg><div class="sp-chart-labels"><span>Ältestes bis neuestes</span><strong>+12,5 kg</strong></div></div>';
    const recent=history.slice(0,5).reverse();
    const target=[...recent].reverse().flatMap(workout=>workout.exercises||[]).find(ex=>getRows(ex).some(row=>row.done!==false&&!row.warmup&&Number(row.kg??row.weight)>0));
    if(!target)return '<div class="sp-chart sp-muted">Für den Kraftverlauf fehlen gespeicherte Gewichte.</div>';
    const exerciseName=String(target.name||'Übung');
    const points=recent.map((workout,index)=>{
      const ex=(workout.exercises||[]).find(item=>String(item.name||'').trim().toLowerCase()===exerciseName.trim().toLowerCase());
      const weights=getRows(ex).filter(row=>row.done!==false&&!row.warmup).map(row=>Math.max(0,Number(row.kg??row.weight)||0)+Math.max(0,Number(row.extraKg)||0)).filter(value=>value>0);
      return weights.length?{index,value:Math.max(...weights)}:null;
    }).filter(Boolean);
    if(points.length<2)return '<div class="sp-chart sp-muted">Für den Kraftverlauf werden zwei Trainings mit '+esc(exerciseName)+' benötigt.</div>';
    const min=Math.min(...points.map(point=>point.value)),max=Math.max(...points.map(point=>point.value)),span=Math.max(1,max-min);
    const coords=points.map((point,index)=>({x:24+(points.length===1?0:index*262/(points.length-1)),y:82-(point.value-min)/span*58}));
    const path=coords.map((point,index)=>`${index?'L':'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
    const dots=coords.map(point=>`<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3"/>`).join('');
    const change=points.at(-1).value-points[0].value,delta=`${change>0?'+':''}${change.toLocaleString('de-DE',{maximumFractionDigits:1})} kg`;
    return `<div class="sp-chart"><div class="sp-chart-title"><strong>Kraftverlauf</strong><small>Letzte ${points.length} Trainings · ${esc(exerciseName)}</small></div><svg viewBox="0 0 300 108" role="img" aria-label="Kraftverlauf für ${esc(exerciseName)}"><path class="sp-chart-grid" d="M20 24H292M20 53H292M20 82H292"/><path class="sp-chart-line" d="${path}"/>${dots}</svg><div class="sp-chart-labels"><span>Ältestes bis neuestes</span><strong>${delta}</strong></div></div>`;
  };

  function ensureUI(){
    dock=document.querySelector('nav.tabbar.glass-dock'); appMain=document.querySelector('main.app-main');
    if(!dock||!appMain)return false;
    if(!dock.querySelector('[data-social-tab]')){
      const button=document.createElement('button'); button.type='button';button.dataset.socialTab='true';button.dataset.dockTab='Social';button.setAttribute('aria-label','Social');button.title='Social';button.innerHTML=icon('group');

      button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(root?.hidden)show();else go('feed');});
      dock.querySelector('[data-dock-tab]')?.after(button);
    }
    if(!root){root=document.createElement('section');root.className='social-preview-screen';root.hidden=true;root.setAttribute('aria-label','Social');root.addEventListener('scroll',()=>root.classList.toggle('has-scrolled',root.scrollTop>120),{passive:true});document.body.append(root);}
    installDockGesture();updateDock(); return true;
  }
  function installDockGesture(){
    if(dock.dataset.socialGesture)return;dock.dataset.socialGesture='true';let gesture=null;
    dock.addEventListener('pointerdown',event=>{if(!event.isPrimary||event.button!==0)return;event.stopPropagation();gesture={x:event.clientX,y:event.clientY,id:event.pointerId,dragged:false};},true);
    dock.addEventListener('pointermove',event=>{if(!gesture||gesture.id!==event.pointerId)return;event.stopPropagation();if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<9&&!gesture.dragged)return;gesture.dragged=true;dock.setPointerCapture(event.pointerId);dock.dataset.dragging='true';const buttons=[...dock.querySelectorAll('[data-dock-tab]')],first=buttons[0].getBoundingClientRect(),last=buttons.at(-1).getBoundingClientRect(),vertical=last.top>first.top+10;const ratio=vertical?(event.clientY-first.top-first.height/2)/(last.top-first.top):(event.clientX-first.left-first.width/2)/(last.left-first.left);dock.style.setProperty('--dock-slot',String(Math.max(0,Math.min(buttons.length-1,ratio*(buttons.length-1)))));},true);
    dock.addEventListener('pointerup',event=>{if(!gesture)return;event.stopPropagation();const dragged=gesture.dragged;gesture=null;dock.dataset.dragging='false';if(dragged){const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dock-tab]');if(target)target.click();}updateDock();},true);
    dock.addEventListener('pointercancel',()=>{gesture=null;dock.dataset.dragging='false';updateDock();},true);
  }
  function updateDock(){
    if(!dock||!root||dock.dataset.dragging==='true')return;
    dock.style.setProperty('--dock-count','4');dock.style.setProperty('--lens-size','calc((100% - 14px) / 4)');dock.style.gridTemplateColumns='repeat(4,minmax(0,1fr))';
    const socialOn=!root.hidden,native=[...dock.querySelectorAll('[data-dock-tab]:not([data-social-tab])')],current=native.findIndex(button=>button.getAttribute('aria-current')==='page');
    dock.style.setProperty('--dock-slot',socialOn?'1':String(current<1?0:current+1));
    const buttons=[...dock.querySelectorAll('[data-dock-tab]')],box=dock.getBoundingClientRect(),first=buttons[0]?.getBoundingClientRect(),second=buttons[1]?.getBoundingClientRect(),lens=dock.querySelector('.dock-lens');if(first&&second&&lens){const vertical=second.top>first.top+10;lens.style.left=(first.left-box.left-dock.clientLeft)+'px';lens.style.top=(first.top-box.top-dock.clientTop)+'px';lens.style.bottom='auto';lens.style.width=first.width+'px';lens.style.height=first.height+'px';lens.style.transform=vertical?'translateY(calc(var(--dock-slot) * '+(second.top-first.top)+'px))':'translateX(calc(var(--dock-slot) * '+(second.left-first.left)+'px))';}
    const socialButton=dock.querySelector('[data-social-tab]');
    if(socialOn)socialButton?.setAttribute('aria-current','page');
    else socialButton?.removeAttribute('aria-current');
  }
  function show(){if(!ensureUI())return;root.hidden=false;appMain.hidden=true;updateDock();render();refreshSocial().then(publishWorkout).then(()=>refreshSocial()).then(()=>requestAnimationFrame(focusNotificationPost)).catch(showServerError);}
  function hide(){releaseKeyboard();if(root&&!root.hidden){root.hidden=true;if(appMain)appMain.hidden=false;updateDock();requestAnimationFrame(()=>requestAnimationFrame(updateDock));}}
  function openNotificationSocial(){const url=new URL(location.href);if(url.searchParams.get('open')!=='social'||!ensureUI())return;pendingNotificationPost=url.searchParams.get('post');pendingNotificationRequests=url.searchParams.get('requests')==='incoming';pendingNotificationFriend=url.searchParams.get('friend');view=pendingNotificationRequests||pendingNotificationFriend?'friends':'feed';modal=null;show();for(const key of ['open','post','requests','friend'])url.searchParams.delete(key);history.replaceState(history.state,'',url.pathname+url.search+url.hash);}
  function focusNotificationFriend(){if(!sessionUser||!root||root.hidden)return;if(pendingNotificationRequests){pendingNotificationRequests=false;openModal('requests',null,'friends');return;}if(pendingNotificationFriend){const person=getPerson(pendingNotificationFriend);if(person){pendingNotificationFriend=null;openModal('profile',person,'friends');}}}
  function focusNotificationPost(){if(!pendingNotificationPost||!root||root.hidden)return;const id=CSS.escape(pendingNotificationPost),target=root.querySelector(`[data-message-id="${id}"], [data-feed-card="${id}"]`);if(!target)return;pendingNotificationPost=null;target.scrollIntoView({block:'center'});target.classList.add('sp-message-highlight');setTimeout(()=>target.classList.remove('sp-message-highlight'),1600);}

  function postTime(value){const time=Date.parse(value);if(!Number.isFinite(time))return value||'';const minutes=Math.max(0,Math.floor((Date.now()-time)/60000));return minutes<1?'gerade eben':minutes<60?`vor ${minutes} Min.`:new Date(time).toDateString()===new Date().toDateString()?`vor ${Math.floor(minutes/60)} Std.`:new Date(time).toDateString()===new Date(Date.now()-86400000).toDateString()?'gestern':new Date(time).toLocaleDateString('de-DE');}
  function makeFeedCard(person,workout,own=false){
    const stats=getWorkoutStats(workout);
    const summary=summaryLine(workout,stats,own?state.shareDuration:true);
    const id=String(workout.id||'sample');
    const reactions=Object.values(state.reactions?.[id]||{}).filter(Boolean),groups=[...new Set(reactions)].map(emoji=>{const count=reactions.filter(value=>value===emoji).length;return `<button class="sp-reaction-badge ${state.reactions?.[id]?.you===emoji?'is-yours':''}" data-badge-emoji="${esc(emoji)}" data-id="${esc(id)}" aria-label="${emoji}${count>1?`, ${count} Reaktionen`:''}">${emoji}${count>1?`<span>${count}</span>`:''}</button>`;}).join('');
    const presets=['💪','👏','🔥','❤️','🙌'].map(emoji=>`<button type="button" data-reaction="${emoji}" data-id="${esc(id)}" aria-label="Reagieren mit ${emoji}">${emoji}</button>`).join('');
    return `<article class="sp-card sp-feed-card" data-feed-card="${esc(id)}"><div class="sp-card-head">${profileButton(person,'sp-feed-profile')}<span class="sp-chip">${own?'Du':'Freund'}</span><small>${esc(postTime(workout.at))}</small></div><div class="sp-workout-open"><span class="sp-workout-name">${esc(workout.name||'Training')}</span>${summary}<button class="sp-detail-link" data-workout="${esc(id)}">Details ${icon('back')}</button></div><div class="sp-reaction-area" data-reaction-area>${groups}<div class="sp-reaction-picker" data-reaction-picker hidden>${presets}<label class="sp-emoji-add" aria-label="Eigenes Emoji hinzufügen">${icon('plus')}<input type="text" inputmode="text" enterkeyhint="done" maxlength="32" autocomplete="off" data-custom-emoji="${esc(id)}" aria-label="Emoji eingeben"></label></div></div></article>`;
  }
  function renderRequests(){
    const incoming=state.incoming.map(getPerson).filter(Boolean),outgoing=state.outgoing.map(getPerson).filter(Boolean);
    const outgoingRows=outgoing.map(person=>`<div class="sp-person">${profileButton(person)}<button class="sp-pending sp-pending-button" data-action="withdraw" data-id="${esc(person.id)}">Ausstehend · Zurückziehen</button></div>`).join('');
    const incomingRows=incoming.map(person=>profileRow(person,'request')).join('');
    return `<div class="sp-request-tabs" role="tablist"><button data-request-view="incoming" aria-selected="${(modal.requestView||'incoming')==='incoming'}">Anfragen <b>${incoming.length}</b></button><button data-request-view="outgoing" aria-selected="${modal.requestView==='outgoing'}">Gesendet <b>${outgoing.length}</b></button></div><section class="sp-request-list">${modal.requestView==='outgoing'?(outgoingRows||'<p class="sp-empty">Keine offenen gesendeten Anfragen.</p>'):(incomingRows||'<p class="sp-empty">Keine offenen Anfragen.</p>')}</section>`;
  }
  function updateRequestModalContent(){
    const container=root.querySelector('.sp-requests-sheet .sp-sheet-scroll');if(!container||modal?.type!=='requests')return;
    container.innerHTML=renderRequests();
    container.querySelectorAll('[data-request-view]').forEach(button=>button.addEventListener('click',()=>{modal.requestView=button.dataset.requestView;updateRequestModalContent();}));
    container.querySelectorAll('[data-profile]').forEach(button=>button.addEventListener('click',()=>{const person=getPerson(button.dataset.profile);if(person)openModal('profile',person,view);}));
    container.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();friendAction(button.dataset.action,button.dataset.id).catch(showServerError);}));
    container.scrollTop=0;
  }
  function bindSwipeRows(scope=root){
    scope.querySelectorAll('[data-swipe-row][data-swipe-enabled]').forEach(row=>{
      let startX=0,startY=0;row.style.touchAction='pan-y';
      row.addEventListener('touchstart',event=>{startX=event.touches[0].clientX;startY=event.touches[0].clientY;},{passive:true});
      row.addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-startX,dy=event.changedTouches[0].clientY-startY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){row.closest('.sp-swipe-wrap')?.classList.toggle('is-open',dx<0);row.dataset.preventClick='true';setTimeout(()=>delete row.dataset.preventClick,350);}},{passive:true});
      row.addEventListener('click',event=>{if(row.dataset.preventClick){event.preventDefault();event.stopPropagation();delete row.dataset.preventClick;}},true);
    });
  }
  function renderBody(){
    const friends=state.friends.map(getPerson).filter(Boolean);
    const history=state.shareWorkouts?getHistory().slice(0,1):[];
    if(view==='feed')return `<section class="sp-stack">${serverError?`<p class="sp-empty" role="status">${esc(serverError)}</p>`:''}${!remotePosts.length&&!serverError?'<div class="sp-card" role="status"><h2>Hier ist es noch ruhig</h2><p>Nachrichten und geteilte Trainings bleiben sieben Tage sichtbar. Neue Beiträge erscheinen hier.</p></div>':''}${sessionUser&&state.friends.length&&remotePosts.length&&!remotePosts.some(post=>post.kind==='workout'&&post.author!==sessionUser)?'<p class="sp-empty">Von deinen Freunden gibt es derzeit keine geteilten Trainings der letzten sieben Tage.</p>':''}${remotePosts.map(post=>post.kind==='workout'?makeFeedCard(getPerson(post.author),{...post.body,id:post.id,at:post.body.completedAt||post.created_at},post.author===sessionUser):renderMessages(post.id)).join('')}</section>`;
    if(view==='friends')return `<section class="sp-card"><h2>Freunde</h2><button class="sp-requests-link sp-requests-top" data-open-requests>${icon('request')} Anfragen${state.incoming.length?`<span>${state.incoming.length}</span>`:''}</button>${friends.length?`<div class="sp-friends-list">${friends.map(person=>profileRow(person,'friend')).join('')}</div>`:'<p class="sp-empty">Noch keine Freunde.</p>'}</section>`;
    if((view==='find'||view==='friends'||view==='sharing')&&!sessionUser)return '<section class="sp-card"><p>Bitte melde dich für diese Funktion über dein Profil an.</p></section>';
    if(view==='find')return `<section class="sp-card"><h2>Freunde finden</h2><label class="sp-search">${icon('search')}<input type="search" placeholder="Name oder @Benutzername" aria-label="Name oder Benutzername suchen"></label><h3 class="sp-search-heading">Vorschläge</h3><div class="sp-results">${suggestedPeople().map(searchRow).join('')}</div><p class="sp-empty sp-no-results" hidden>Keine passenden Profile.</p></section>`;
    if(view==='sharing')return `<section class="sp-card sp-sharing"><h2>Social-Einstellungen</h2><p>Du legst fest, welche Trainingsdaten bestätigte Freunde sehen.</p><div class="sp-setting-block"><strong>Training teilen</strong><label class="sp-toggle"><span><strong>Workouts teilen</strong><small>Deine Trainings der letzten sieben Tage im Feed.</small></span><input type="checkbox" data-pref="shareWorkouts" ${state.shareWorkouts?'checked':''}></label></div><div class="sp-setting-block"><div><strong>Workout-Details</strong><small>Mehr Details bauen auf der Übersicht auf.</small></div><div class="sp-detail-choices" role="group" aria-label="Geteilte Workout-Details"><button data-detail="overview" aria-pressed="${state.shareWorkouts}" ${!state.shareWorkouts?'disabled':''}><strong>Übersicht</strong><small>Name, Übungen, Sätze und Volumen</small></button><button data-detail="exercises" aria-pressed="${state.shareExercises}" ${!state.shareWorkouts?'disabled':''}><strong>Übungen</strong><small>Zusätzlich Übungsnamen und Satzanzahl</small></button><button data-detail="sets" aria-pressed="${state.shareSets}" ${!state.shareExercises?'disabled':''}><strong>Sätze und Gewichte</strong><small>Zusätzlich Wiederholungen und Gewicht je Satz</small></button></div></div><label class="sp-toggle"><span><strong>Trainingsdauer anzeigen</strong></span><input type="checkbox" data-pref="shareDuration" ${state.shareDuration?'checked':''}></label><label class="sp-toggle"><span><strong>Kraftverlauf teilen</strong><small>Steigerung aus höchstens fünf Trainings.</small></span><input type="checkbox" data-pref="shareProgress" ${state.shareProgress?'checked':''}></label></section>`;
    return '';
  }
  function render(){
    if(!root||root.hidden)return;
    const existingInput=root.querySelector('[data-message-input]');if(existingInput)composerDraft=existingInput.value;releaseKeyboard();
    const tabs=[['feed','Feed','activity'],['friends','Freunde','users'],['find','Finden','search'],['sharing','Einstellungen','settings']];
    root.innerHTML=`<div class="sp-content"><header class="screen-title dashboard-title sp-heading"><h1>Social</h1><nav class="sp-square-nav" aria-label="Social-Navigation">${tabs.map(([id,label,ico])=>`<button class="circle sp-square-button ${view===id?'is-active':''}" data-view="${id}" aria-label="${label}" aria-current="${view===id?'page':'false'}">${icon(ico)}</button>`).join('')}</nav></header>${renderBody()}</div><button class="circle sp-scroll-top" data-scroll-top aria-label="Nach oben scrollen">${icon('down')}</button>${view==='feed'?renderComposer():''}${modal?renderModal():''}`;
    root.classList.toggle('has-scrolled',root.scrollTop>120);
    bindEvents();updateDock();const input=root.querySelector('[data-message-input]');if(input){input.value=composerDraft;input.dispatchEvent(new Event('input'));}requestAnimationFrame(updateFloatingControls);
  }
  function ownProfile(){let p={};try{p=JSON.parse(localStorage.getItem('satzwerk-v2')||'{}').profile||{};}catch{}const trigger=document.querySelector('.profile-trigger'),auth=authSession(),metadata=auth?.user?.user_metadata||{},handle=String(p.username||p.handle||metadata.username||p.name||'dein_profil').replace(/^@/,'');const placeholders=new Set(['du','ich','you','me','dein trainingsprofil','your profile']);const candidates=[p.displayName,p.name,metadata.display_name,metadata.full_name,metadata.name];const name=candidates.map(value=>String(value||'').trim()).find(value=>value&&!placeholders.has(value.toLocaleLowerCase()))||p.username||p.handle||metadata.username||handle||'Setwright';return {name,handle,avatar:p.avatar||trigger?.querySelector('img')?.src||''};}
  function extractMentions(text){const tokens=[...String(text||'').matchAll(/(?:^|\s)@([\p{L}\p{N}_.-]+)/gu)].map(match=>match[1].toLocaleLowerCase());return [...new Set(tokens.flatMap(token=>people.filter(person=>String(person.handle||'').replace(/^@/,'').toLocaleLowerCase()===token).map(person=>person.id)))].filter(id=>id!==sessionUser);}
  const avatarHTML=person=>person.avatar?`<img src="${esc(person.avatar)}" alt="">`:esc((person.name||'?').slice(0,1).toUpperCase());
  function findReplyTarget(id){if(!id)return null;const message=state.messages.find(item=>item.id===id);if(message)return message;const post=remotePosts.find(item=>item.id===id&&item.kind==='workout');if(!post)return null;const person=getPerson(post.author);return {...person,id:post.id,authorId:post.author,text:`Training · ${post.body?.name||'Training'}`,attachments:[],isWorkout:true};}
  function renderMessages(id){return (state.messages||[]).filter(message=>!id||message.id===id).map(message=>{const target=findReplyTarget(message.replyTo),reactions=Object.values(state.reactions?.[message.id]||{}).filter(Boolean),groups=[...new Set(reactions)].map(emoji=>{const count=reactions.filter(value=>value===emoji).length;return `<button class="sp-reaction-badge ${state.reactions?.[message.id]?.you===emoji?'is-yours':''}" data-badge-emoji="${esc(emoji)}" data-id="${esc(message.id)}" aria-label="${emoji}${count>1?`, ${count} Reaktionen`:''}">${emoji}${count>1?`<span>${count}</span>`:''}</button>`;}).join(''),presets=['💪','👏','🔥','❤️','🙌'].map(emoji=>`<button type="button" data-reaction="${emoji}" data-id="${esc(message.id)}" aria-label="Reagieren mit ${emoji}">${emoji}</button>`).join('');return `<article class="sp-message ${message.authorId===sessionUser?'sp-message-own':''}" data-message-id="${esc(message.id)}"><button class="sp-avatar" data-initial="${esc((message.name||'?').slice(0,1).toUpperCase())}" data-profile="${esc(message.authorId)}">${avatarHTML(message)}</button><div class="sp-message-bubble">${target?`<button class="sp-reply-ref" data-jump-message="${esc(target.id)}"><span class="sp-reply-ref-copy"><strong>${esc(target.name||target.handle)} · @${esc(target.handle)}</strong><span>${esc((target.text||'').split(/\n/)[0]||target.attachments?.[0]?.name||'Anhang')}</span></span>${target.attachments?.[0]?.type?.startsWith('image/')?`<span class="sp-reply-ref-thumb" data-file-path="${esc(target.attachments[0].path)}" data-file-image="true" aria-label="Bildvorschau"></span>`:''}</button>`:''}<button class="sp-message-author" data-profile="${esc(message.authorId)}">@${esc(message.handle)}</button>${message.text?`<p>${esc(message.text)}</p>`:''}${renderAttachments(message.attachments)}<div class="sp-reaction-area sp-message-reaction-area" data-reaction-area>${groups}<div class="sp-reaction-picker" data-reaction-picker hidden>${presets}<label class="sp-emoji-add" aria-label="Eigenes Emoji hinzufügen">${icon('plus')}<input type="text" inputmode="text" enterkeyhint="done" maxlength="32" autocomplete="off" data-custom-emoji="${esc(message.id)}" aria-label="Eigenes Emoji eingeben"></label></div></div></div></article>`;}).join('');}
  function renderComposer(){if(!sessionUser)return `<button type="button" class="sp-composer sp-login-composer" data-social-login>Zum Schreiben anmelden</button>`;const reply=findReplyTarget(replyingMessageId),attachment=reply?.attachments?.[0],replyImage=attachment?.type?.startsWith('image/');return `<div class="sp-compose-stack" data-compose-stack>${reply?`<div class="sp-reply-compose"><div class="sp-reply-preview"><strong>${esc(reply.name||reply.handle)} <small>@${esc(reply.handle)}</small></strong><span>${esc((reply.text||'').split(/\n/)[0]||attachment?.name||'Anhang')}</span></div>${attachment?`<button class="sp-reply-thumb" type="button" ${replyImage?`data-file-path="${esc(attachment.path)}" data-file-image="true"`:''} aria-label="${esc(attachment.name)}">${replyImage?'':icon('clip')}</button>`:''}<button type="button" data-cancel-reply aria-label="Antwort abbrechen">×</button></div>`:''}<div class="sp-mention-suggestions" data-mention-suggestions hidden></div><div class="sp-outside-previews"><div data-attachment-preview>${renderPendingAttachments()}</div></div><form class="sp-composer" data-composer><label class="sp-attach-button" aria-label="Datei oder Bild hinzufügen">${icon('clip')}<small data-attachment-count ${pendingAttachments.length+editingAttachments.length===0?'hidden':''}>${pendingAttachments.length+editingAttachments.length}/4</small><input type="file" multiple ${pendingAttachments.length+editingAttachments.length>=4?'disabled':''} data-attachment-input aria-label="Datei oder Bild hinzufügen"></label><div class="sp-compose-fields"><textarea rows="1" maxlength="4000" inputmode="text" placeholder="Nachricht schreiben…" aria-label="Nachricht schreiben" data-message-input></textarea></div><button type="submit" data-send-message disabled aria-label="Nachricht senden">${icon('send')}</button></form></div>`;}
  function updateAttachmentCount(){const count=pendingAttachments.length+editingAttachments.length;root.querySelectorAll('[data-attachment-count]').forEach(label=>{label.textContent=`${count}/4`;label.hidden=count===0;});const input=root.querySelector('[data-attachment-input]');if(input)input.disabled=count>=4||sendingMessage;}
  function clearPendingAttachments(){for(const item of pendingAttachments)if(item.previewUrl)URL.revokeObjectURL(item.previewUrl);pendingAttachments=[];}
  function renderPendingAttachments(){const items=[...editingAttachments.map((file,index)=>({file,index,kind:'saved'})),...pendingAttachments.map((item,index)=>({file:item.file,index,kind:'new',url:item.previewUrl}))];return items.map(({file,index,kind,url})=>`<div class="sp-attachment-thumb"><button type="button" class="sp-thumb-open" data-preview-attachment="${index}" data-attachment-kind="${kind}" ${kind==='saved'?`data-file-path="${esc(file.path)}" data-file-image="${file.type?.startsWith('image/')?'true':'false'}"`:''} aria-label="${esc(file.name)} vollständig anzeigen">${file.type?.startsWith('image/')&&url?`<img src="${esc(url)}" alt="${esc(file.name)}">`:`<span>${esc(file.name)}</span>`}</button><button type="button" class="sp-thumb-remove" data-remove-attachment="${index}" data-attachment-kind="${kind}" aria-label="${esc(file.name)} entfernen">${icon('close')}</button></div>`).join('');}
  function renderAttachments(files=[]){return files.map(file=>`<a class="sp-file" data-file-path="${esc(file.path)}" data-file-image="${file.type?.startsWith('image/')?'true':'false'}" target="_blank" rel="noopener noreferrer" download="${esc(file.name)}">${esc(file.name)}</a>`).join('');}
  async function storageRequest(path,method,body,contentType='application/json'){const session=authSession(),headers={apikey:'sb_publishable_rckKi68fVvPM9MV2HzG6ww_BUE9YuEI','Content-Type':contentType};if(session?.access_token)headers.Authorization='Bearer '+session.access_token;const response=await fetch('https://vagcazatgskfdvwhbntk.supabase.co/storage/v1/'+path,{method,headers,body});if(!response.ok)throw Error('Anhang konnte nicht geladen oder hochgeladen werden.');return response.json();}
  async function uploadAttachments(){for(const item of pendingAttachments){if(item.uploaded)continue;const path=`${sessionUser}/${pendingMessageId}/${item.id}`;await storageRequest('object/social-message-files/'+path,'POST',item.file,item.file.type||'application/octet-stream');item.uploaded={path,name:item.file.name,type:item.file.type,size:item.file.size};}return [...editingAttachments,...pendingAttachments.map(item=>item.uploaded)];}
  async function attachmentURL(path){let entry=signedFiles.get(path);if(!entry||entry.until<Date.now()){const result=await storageRequest('object/sign/social-message-files/'+path,'POST',JSON.stringify({expiresIn:600}));const signed=result.signedURL||result.signedUrl;entry={url:signed.startsWith('http')?signed:'https://vagcazatgskfdvwhbntk.supabase.co/storage/v1'+signed,until:Date.now()+540000};signedFiles.set(path,entry);}return entry.url;}
  async function hydrateAttachments(){for(const link of root.querySelectorAll('[data-file-path]')){try{const url=await attachmentURL(link.dataset.filePath);link.href=url+(url.includes('?')?'&':'?')+'download=';if(link.dataset.fileImage==='true'){const img=document.createElement('img');img.src=url;img.alt=link.getAttribute('aria-label')||link.textContent;img.loading='lazy';link.replaceChildren(img);}}catch{link.textContent+=' · nicht verfügbar';}}}
  function updateFloatingControls(){if(!root||root.hidden)return;const anchor=root.querySelector('[data-compose-stack]')||root.querySelector('[data-composer]')||dock;if(!anchor)return;const rootRect=root.getBoundingClientRect(),anchorRect=anchor.getBoundingClientRect(),safe=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom'))||0;root.style.setProperty('--social-scroll-button-bottom',`${Math.max(12,rootRect.bottom-anchorRect.top+12)}px`);const content=root.querySelector('.sp-content');if(content)content.style.paddingBottom=`${Math.max(180,rootRect.bottom-anchorRect.top+42+safe)}px`; }
  window.addEventListener('resize',()=>requestAnimationFrame(updateFloatingControls));
  function holdKeyboardLayout(){if(keyboardLayout)return;keyboardLayout={rootScroll:root.scrollTop};document.documentElement.classList.add('social-keyboard-open');alignKeyboard();}
  function releaseKeyboard(){if(!keyboardLayout)return;const layout=keyboardLayout;keyboardLayout=null;root.style.setProperty('--social-keyboard','0px');root.style.removeProperty('height');root.style.removeProperty('top');root.style.removeProperty('bottom');document.documentElement.classList.remove('social-keyboard-open','social-keyboard-visible');root.scrollTop=layout.rootScroll;requestAnimationFrame(updateFloatingControls);}
  function alignKeyboard(){const viewport=window.visualViewport;if(!keyboardLayout||document.activeElement!==root?.querySelector('[data-message-input]'))return;const offset=viewport?.offsetTop||0,height=viewport?.height||window.innerHeight,keyboard=Math.max(0,window.innerHeight-height-offset);root.style.top=`${offset}px`;root.style.bottom='auto';root.style.height=`${height}px`;root.style.setProperty('--social-keyboard',`${keyboard}px`);document.documentElement.classList.toggle('social-keyboard-visible',keyboard>100);if(window.scrollY)window.scrollTo(0,0);requestAnimationFrame(updateFloatingControls);}
  window.visualViewport?.addEventListener('resize',alignKeyboard);
  window.visualViewport?.addEventListener('scroll',alignKeyboard);
  function renderModal(){
    const {type,data}=modal;
    let title='',content='';
    if(type==='attachment')return `<div class="sp-modal-backdrop sp-attachment-backdrop" data-modal-backdrop><section class="sp-attachment-viewer" role="dialog" aria-modal="true" aria-label="${esc(data.name)}"><button class="sp-profile-close" data-modal-close aria-label="Vorschau schließen">${icon('close')}</button>${data.type?.startsWith('image/')?`<img src="${esc(data.url)}" alt="${esc(data.name)}">`:`<p>${esc(data.name)}</p><a href="${esc(data.url)}" download="${esc(data.name)}">Datei herunterladen</a>`}</section></div>`;
    if(type==='message'){title='Nachricht';content=`<div class="sp-modal-actions"><button data-message-edit="${esc(data.id)}">Bearbeiten</button><button class="sp-danger" data-message-delete="${esc(data.id)}">Löschen</button></div>`;}else if(type==='workout'){
      title=data.name||'Training';const stats=getWorkoutStats(data);
      const level=data.detailLevel||'basic';
      content=`<div class="sp-workout-summary">${summaryLine(data,stats,true)}</div>${data.id==='sample-mara-upper'?'<p class="sp-modal-subtitle">Oberkörper · heute</p>':''}${exerciseDetail(data,level)}${''}`;
    }else if(type==='profile'){
      const person=data;title=person.name;
      const isFriend=state.friends.includes(person.id),isPending=state.outgoing.includes(person.id);
      const action=person.id===sessionUser?'':isFriend?'<span class="sp-profile-action is-friend">Freund</span>':isPending?`<button class="sp-profile-action is-pending" data-action="withdraw" data-id="${esc(person.id)}">Anfrage gesendet</button>`:`<button class="sp-profile-action" data-action="add" data-id="${esc(person.id)}">${icon('users')} Freund hinzufügen</button>`;
      content=`<div class="sp-profile-banner sp-banner-${bannerPreset(person)}">${profileBannerImage(person)}</div><div class="sp-profile-card"><div class="sp-profile-topline"><div class="sp-profile-avatar-anchor"><span class="sp-avatar sp-profile-avatar sp-${bannerPreset(person)}" data-initial="${esc((person.name||'?').slice(0,1).toUpperCase())}">${person.avatar?`<img class="profile-avatar-image" src="${esc(person.avatar)}" alt="">`:esc(person.name.slice(0,1).toUpperCase())}</span>${person.status?`<span class="profile-status sp-profile-status">${esc(shortStatus(person.status))}</span>`:''}</div>${action}</div><h2>${esc(person.name)}</h2><p class="sp-handle">@${esc(person.handle)}${person.focus?` · ${esc(person.focus)}`:''}</p><p class="sp-bio">${esc(person.bio)}</p></div>`;
      return `<div class="sp-modal-backdrop sp-profile-backdrop" data-modal-backdrop><section class="sp-profile-dialog" role="dialog" aria-modal="true" aria-label="Profil von ${esc(title)}"><button class="sp-profile-close" data-modal-close aria-label="Schließen">${icon('close')}</button><div class="sp-profile-scroll">${content}</div></section></div>`;
    }else if(type==='remove'){
      title='Freund entfernen?';content=`<p>${esc(data.name)} wird aus deiner Freundesliste entfernt.</p><div class="sp-modal-actions"><button class="sp-secondary" data-modal-close>Abbrechen</button><button class="sp-danger" data-action="remove-confirm" data-id="${esc(data.id)}">Entfernen</button></div>`;
    }else if(type==='requests'){
      title='Anfragen';content=renderRequests();
    }
    const isRequests=type==='requests';
    return `<div class="sp-modal-backdrop" data-modal-backdrop><section class="sp-sheet ${isRequests?'sp-requests-sheet':type==='message'||type==='remove'?'sp-compact-sheet':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sp-sheet-handle" data-sheet-handle aria-label="Nach unten ziehen zum Schließen"><i></i></div><header class="sp-sheet-head"><button class="circle sp-back" data-modal-close aria-label="Schließen">${icon('down')}</button><h2>${esc(title)}</h2><span class="sp-close-placeholder" aria-hidden="true"></span></header><div class="sp-sheet-scroll">${content}</div></section></div>`;
  }
  function bindEvents(){
    freezeAnimatedAvatars(root);
    root.querySelectorAll('.sp-profile-banner-image').forEach(image=>image.addEventListener('error',()=>image.remove(),{once:true}));
    root.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>go(button.dataset.view)));
    root.querySelectorAll('[data-profile]').forEach(button=>button.addEventListener('click',()=>{const p=getPerson(button.dataset.profile);if(p)openModal('profile',p,view);}));
    root.querySelectorAll('[data-workout]').forEach(button=>button.addEventListener('click',()=>openModal('workout',remotePosts.find(item=>item.id===button.dataset.workout)?.body||getHistory().find(item=>item.id===button.dataset.workout)||{},view)));
    root.querySelector('[data-open-requests]')?.addEventListener('click',()=>openModal('requests',null,view));
    root.querySelectorAll('[data-request-view]').forEach(button=>button.addEventListener('click',()=>{modal.requestView=button.dataset.requestView;updateRequestModalContent();}));
    root.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',event=>{
      event.stopPropagation();const id=button.dataset.id;friendAction(button.dataset.action,id).catch(showServerError);return;
      if(button.dataset.action==='add')save({outgoing:[...new Set([...state.outgoing,id])]});
      if(button.dataset.action==='accept')save({incoming:state.incoming.filter(value=>value!==id),friends:[...new Set([...state.friends,id])]});
      if(button.dataset.action==='decline')save({incoming:state.incoming.filter(value=>value!==id)});
      if(button.dataset.action==='withdraw')save({outgoing:state.outgoing.filter(value=>value!==id)});
      if(button.dataset.action==='remove-open')openModal('remove',getPerson(id),view);
      if(button.dataset.action==='remove-confirm'){save({friends:state.friends.filter(value=>value!==id)});modal=null;render();}
    }));
    root.querySelectorAll('[data-pref]').forEach(input=>input.addEventListener('change',()=>{
      if(input.dataset.pref==='shareWorkouts'&&!input.checked)save({shareWorkouts:false,shareExercises:false,shareSets:false});
      else save({[input.dataset.pref]:input.checked});
    }));
    root.querySelectorAll('[data-detail]').forEach(button=>button.addEventListener('click',()=>{
      if(button.disabled)return;
      if(button.dataset.detail==='exercises')save({shareExercises:!state.shareExercises,shareSets:state.shareExercises?false:state.shareSets});
      if(button.dataset.detail==='sets')save({shareSets:!state.shareSets});
    }));
    const search=root.querySelector('input[type="search"]');search?.addEventListener('input',()=>{clearTimeout(searchTimer);const sequence=++searchSequence;searchTimer=setTimeout(()=>searchPeople(search.value,sequence).catch(showServerError),200);});
    root.querySelectorAll('[data-modal-close]').forEach(button=>button.addEventListener('click',closeModal));
    root.querySelector('[data-modal-backdrop]')?.addEventListener('click',event=>{if(event.target===event.currentTarget)closeModal();});
    root.querySelectorAll('[data-feed-card]').forEach(card=>{
      let timer=null,held=false,startX=0,startY=0,tracking=false;
      card.addEventListener('pointerdown',event=>{if(event.target.closest('button,a,input'))return;held=false;tracking=true;startX=event.clientX;startY=event.clientY;card.classList.add('sp-feed-holding');timer=setTimeout(()=>{held=true;card.querySelector('[data-reaction-picker]')?.removeAttribute('hidden');},480);});
      card.addEventListener('pointermove',event=>{if(!tracking)return;const dx=event.clientX-startX,dy=event.clientY-startY;if(timer&&Math.hypot(dx,dy)>10){clearTimeout(timer);timer=null;card.classList.remove('sp-feed-holding');}if(dx>8&&Math.abs(dx)>Math.abs(dy)*1.3){event.preventDefault();card.classList.add('sp-feed-swiping');card.style.setProperty('--reaction-swipe',`${Math.min(88,dx)}px`);}});
      card.addEventListener('contextmenu',event=>{if(held)event.preventDefault();});
      const endWorkoutGesture=event=>{if(!tracking)return;tracking=false;clearTimeout(timer);timer=null;const dx=event.clientX-startX,dy=event.clientY-startY;card.classList.remove('sp-feed-holding','sp-feed-swiping');card.style.removeProperty('--reaction-swipe');if(event.type==='pointerup'&&dx>56&&Math.abs(dx)>Math.abs(dy)*1.3){replyingMessageId=card.dataset.feedCard;render();root.querySelector('[data-message-input]')?.focus();}startX=0;startY=0;};
      card.addEventListener('pointerup',endWorkoutGesture);card.addEventListener('pointercancel',endWorkoutGesture);card.addEventListener('pointerleave',()=>{clearTimeout(timer);timer=null;});
      card.addEventListener('click',event=>{if(held){event.preventDefault();event.stopPropagation();held=false;}},true);
    });
    root.querySelectorAll('[data-reaction]').forEach(button=>button.addEventListener('click',event=>{
      event.stopPropagation();const reactions={...(state.reactions||{})},entry={...(reactions[button.dataset.id]||{})};
      if(entry.you===button.dataset.reaction)delete entry.you;else entry.you=button.dataset.reaction;
      reactions[button.dataset.id]=entry;save({reactions});
    }));
    root.querySelectorAll('[data-own-reaction]').forEach(button=>button.addEventListener('click',event=>{
      event.stopPropagation();const reactions={...(state.reactions||{})},entry={...(reactions[button.dataset.ownReaction]||{})};delete entry.you;reactions[button.dataset.ownReaction]=entry;save({reactions});
    }));
    root.querySelectorAll('[data-badge-emoji]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();const reactions={...(state.reactions||{})},entry={...(reactions[button.dataset.id]||{})};if(entry.you===button.dataset.badgeEmoji)delete entry.you;else entry.you=button.dataset.badgeEmoji;reactions[button.dataset.id]=entry;save({reactions});}));
    root.querySelectorAll('[data-custom-emoji]').forEach(input=>{
      let timer=null;
      input.addEventListener('input',()=>{
        clearTimeout(timer);timer=setTimeout(()=>{
          const value=input.value.trim();if(!value)return;
          const parts=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value)].map(item=>item.segment):Array.from(value);
          if(parts.length!==1||!/[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(value))return;
          const reactions={...(state.reactions||{})},entry={...(reactions[input.dataset.customEmoji]||{}),you:value};reactions[input.dataset.customEmoji]=entry;save({reactions});
        },180);
      });
      input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();input.blur();}});
    });
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointerdown',event=>{event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.dataset.startY=String(event.clientY);});
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointerup',event=>{const delta=event.clientY-Number(event.currentTarget.dataset.startY||event.clientY);if(delta>60)closeModal();else event.currentTarget.closest('.sp-sheet').style.removeProperty('--sheet-drag');});
    root.querySelector('[data-sheet-handle]')?.addEventListener('pointermove',event=>{if(event.currentTarget.hasPointerCapture(event.pointerId)){const delta=Math.max(0,event.clientY-Number(event.currentTarget.dataset.startY||event.clientY));event.currentTarget.closest('.sp-sheet').style.setProperty('--sheet-drag',`${delta}px`);}});
    root.querySelector('[data-scroll-top]')?.addEventListener('click',()=>root.scrollTo({top:0,behavior:'smooth'}));
    hydrateAttachments();
    root.querySelector('[data-attachment-input]')?.addEventListener('change',event=>{const files=[...event.target.files];event.target.value='';if(sendingMessage)return;if(pendingAttachments.length+editingAttachments.length+files.length>4||files.some(file=>file.size>10*1024*1024)){showServerError(Error(`Maximal 4 Anhänge, jeweils höchstens 10 MB. Bereits ausgewählt: ${pendingAttachments.length+editingAttachments.length}/4. Die zusätzliche Auswahl wurde nicht übernommen.`));return;}pendingAttachments.push(...files.map(file=>({file,id:crypto.randomUUID(),previewUrl:URL.createObjectURL(file)})));root.querySelector('[data-attachment-preview]').innerHTML=renderPendingAttachments();hydrateAttachments();root.querySelector('[data-message-input]').dispatchEvent(new Event('input'));});
    root.querySelector('[data-attachment-preview]')?.addEventListener('pointerdown',event=>{if(event.target.closest('button'))event.preventDefault();});
    root.querySelector('[data-attachment-preview]')?.addEventListener('click',async event=>{event.stopPropagation();if(sendingMessage)return;const remove=event.target.closest('[data-remove-attachment]');if(remove){const items=remove.dataset.attachmentKind==='saved'?editingAttachments:pendingAttachments;const [item]=items.splice(Number(remove.dataset.removeAttachment),1);if(item?.previewUrl)URL.revokeObjectURL(item.previewUrl);event.currentTarget.innerHTML=renderPendingAttachments();hydrateAttachments();root.querySelector('[data-message-input]').dispatchEvent(new Event('input'));return;}const preview=event.target.closest('[data-preview-attachment]');if(preview){const saved=preview.dataset.attachmentKind==='saved',item=(saved?editingAttachments:pendingAttachments)[Number(preview.dataset.previewAttachment)];if(!item)return;try{const file=saved?item:item.file;openModal('attachment',{name:file.name,type:file.type,url:saved?await attachmentURL(file.path):item.previewUrl});}catch(error){showServerError(error);}}});
    root.querySelector('[data-social-login]')?.addEventListener('click',()=>{hide();document.querySelector('.profile-trigger')?.click();});
    root.querySelector('[data-send-message]')?.addEventListener('pointerdown',event=>event.preventDefault());
    root.querySelector('[data-cancel-reply]')?.addEventListener('click',()=>{replyingMessageId=null;render();});
    root.querySelectorAll('[data-jump-message]').forEach(button=>button.addEventListener('click',()=>{const id=CSS.escape(button.dataset.jumpMessage),target=root.querySelector(`[data-message-id="${id}"], [data-feed-card="${id}"]`);if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('sp-message-highlight');setTimeout(()=>target.classList.remove('sp-message-highlight'),1400);}}));
    root.querySelectorAll('[data-message-reaction]').forEach(button=>button.addEventListener('click',()=>{const reactions={...(state.reactions||{})},entry={...(reactions[button.dataset.messageReaction]||{})};if(entry.you===button.dataset.emoji)delete entry.you;else entry.you=button.dataset.emoji;reactions[button.dataset.messageReaction]=entry;save({reactions});}));
    root.querySelectorAll('[data-message-id]').forEach(card=>{let startX=0,startY=0,offset=0,tracking=false;card.addEventListener('pointerdown',event=>{if(event.target.closest('button,a,input'))return;startX=event.clientX;startY=event.clientY;offset=0;tracking=true;});card.addEventListener('pointermove',event=>{if(!tracking)return;const dx=event.clientX-startX,dy=event.clientY-startY;if(dx>8&&Math.abs(dx)>Math.abs(dy)*1.3){event.preventDefault();offset=Math.min(88,Math.max(0,dx));card.classList.add('sp-message-swiping');card.style.setProperty('--reply-swipe',`${offset}px`);}});const endSwipe=event=>{if(!tracking)return;tracking=false;const dx=event.clientX-startX,dy=event.clientY-startY;card.classList.remove('sp-message-swiping');card.style.removeProperty('--reply-swipe');if(event.type==='pointerup'&&dx>56&&Math.abs(dx)>Math.abs(dy)*1.3){replyingMessageId=card.dataset.messageId;render();root.querySelector('[data-message-input]')?.focus();}};card.addEventListener('pointerup',endSwipe);card.addEventListener('pointercancel',endSwipe);});
    root.querySelector('[data-composer]')?.addEventListener('submit',async event=>{event.preventDefault();const input=root.querySelector('[data-message-input]'),text=input?.value.trim();if((!text&&!pendingAttachments.length&&!editingAttachments.length)||sendingMessage)return;sendingMessage=true;pendingMessageId??=crypto.randomUUID();const messageId=pendingMessageId,wasEditing=editingMessage,replyTo=replyingMessageId,button=root.querySelector('[data-send-message]');composerDraft='';if(input){input.value='';input.disabled=true;input.dispatchEvent(new Event('input'));input.blur();}button.disabled=true;releaseKeyboard();let persisted=false;try{const attachments=await uploadAttachments();if(wasEditing)await api(`social_posts_test?id=eq.${wasEditing}`,'PATCH',{body:{text,attachments}});else {await api('social_posts_test','POST',{id:messageId,author:sessionUser,kind:'message',body:{text,attachments,...(replyTo?{replyTo}:{}),mentions:extractMentions(text)}});notifyPush('notify-message',messageId);}persisted=true;editingMessage=null;replyingMessageId=null;clearPendingAttachments();editingAttachments=[];pendingMessageId=null;try{await refreshSocial(true);root.scrollTo({top:0,behavior:'smooth'});}catch(error){showServerError(error);}}catch(error){showServerError(error);if(!persisted){composerDraft=text||'';const currentInput=root.querySelector('[data-message-input]');if(currentInput){currentInput.value=composerDraft;currentInput.disabled=false;currentInput.dispatchEvent(new Event('input'));}}}finally{sendingMessage=false;const currentInput=root.querySelector('[data-message-input]');if(currentInput){currentInput.disabled=false;currentInput.dispatchEvent(new Event('input'));}updateAttachmentCount();}});
    root.querySelectorAll('[data-message-id]').forEach(card=>{let timer=null,held=false,startX=0,startY=0;card.addEventListener('pointerdown',event=>{if(!event.target.closest('.sp-message-bubble')||event.target.closest('button.sp-message-author'))return;startX=event.clientX;startY=event.clientY;held=false;card.classList.add('sp-message-holding');timer=setTimeout(()=>{held=true;card.querySelector('[data-reaction-picker]')?.removeAttribute('hidden');},480);});card.addEventListener('pointermove',event=>{if(timer&&Math.hypot(event.clientX-startX,event.clientY-startY)>10){clearTimeout(timer);timer=null;card.classList.remove('sp-message-holding');}});card.addEventListener('contextmenu',event=>{if(held)event.preventDefault();});['pointerup','pointercancel'].forEach(type=>card.addEventListener(type,()=>{clearTimeout(timer);timer=null;card.classList.remove('sp-message-holding');}));card.addEventListener('click',event=>{if(held){event.preventDefault();event.stopPropagation();held=false;}},true);const message=state.messages.find(item=>item.id===card.dataset.messageId),author=card.querySelector('.sp-message-author');if(message?.authorId===sessionUser&&author){let editTimer,x,y;author.addEventListener('pointerdown',event=>{x=event.clientX;y=event.clientY;editTimer=setTimeout(()=>openModal('message',message),500);});author.addEventListener('pointermove',event=>{if(Math.hypot(event.clientX-x,event.clientY-y)>10)clearTimeout(editTimer);});['pointerup','pointercancel','pointerleave'].forEach(type=>author.addEventListener(type,()=>clearTimeout(editTimer)));}});
    root.querySelector('[data-message-delete]')?.addEventListener('click',async event=>{try{await api(`social_posts_test?id=eq.${event.currentTarget.dataset.messageDelete}`,'DELETE');modal=null;await refreshSocial();}catch(error){showServerError(error);}});
    root.querySelector('[data-message-edit]')?.addEventListener('click',event=>{editingMessage=event.currentTarget.dataset.messageEdit;const message=state.messages.find(m=>m.id===editingMessage);clearPendingAttachments();editingAttachments=[...(message.attachments||[])];closeModal();const input=root.querySelector('[data-message-input]');input.value=message.text||'';input.dispatchEvent(new Event('input'));input.focus();});
    const messageInput=root.querySelector('[data-message-input]'),sendButton=root.querySelector('[data-send-message]');messageInput?.addEventListener('input',()=>{composerDraft=messageInput.value;if(sendButton)sendButton.disabled=sendingMessage||(!messageInput.value.trim()&&!pendingAttachments.length&&!editingAttachments.length);messageInput.style.height='auto';messageInput.style.height=`${Math.min(messageInput.scrollHeight,67)}px`;const match=messageInput.value.match(/(?:^|\s)@([\p{L}\p{N}_.-]*)$/u),suggestions=root.querySelector('[data-mention-suggestions]');if(match&&suggestions){const term=match[1].toLocaleLowerCase();suggestions.hidden=false;suggestions.dataset.mentionHasMore='false';suggestions.dataset.mentionOffset='0';suggestions.dataset.mentionLoading='true';suggestions.innerHTML='<span class="sp-mention-loading">Personen werden geladen …</span>';clearTimeout(mentionSearchTimer);const sequence=++mentionSearchSequence;mentionSearchTimer=setTimeout(()=>searchMentionPeople(term,sequence).catch(()=>{if(sequence===mentionSearchSequence){suggestions.innerHTML='<span class="sp-mention-loading">Personen konnten nicht geladen werden.</span>';suggestions.dataset.mentionLoading='false';}}),term?120:0);}else if(suggestions){suggestions.hidden=true;mentionMatches=[];mentionSearchSequence++;clearTimeout(mentionSearchTimer);}updateAttachmentCount();requestAnimationFrame(updateFloatingControls);});
    root.querySelector('[data-mention-suggestions]')?.addEventListener('scroll',event=>{const box=event.currentTarget;if(box.scrollTop+box.clientHeight>=box.scrollHeight-20&&box.dataset.mentionHasMore==='true'&&box.dataset.mentionLoading!=='true'){box.dataset.mentionLoading='true';searchMentionPeople(box.dataset.mentionTerm||'',mentionSearchSequence,Number(box.dataset.mentionOffset||0),true).catch(()=>{box.dataset.mentionLoading='false';});}});
    root.querySelector('[data-mention-suggestions]')?.addEventListener('click',event=>{const option=event.target.closest('[data-mention-id]');if(!option||!messageInput)return;const start=messageInput.selectionStart,match=messageInput.value.slice(0,start).match(/(?:^|\s)@([\p{L}\p{N}_.-]*)$/u);if(!match)return;const from=start-match[0].length+(match[0].startsWith(' ')?1:0),insert='@'+option.dataset.mentionHandle+' ';messageInput.value=messageInput.value.slice(0,from)+insert+messageInput.value.slice(start);messageInput.setSelectionRange(from+insert.length,from+insert.length);messageInput.dispatchEvent(new Event('input'));messageInput.focus();});
    messageInput?.addEventListener('pointerdown',holdKeyboardLayout);
    messageInput?.addEventListener('focus',()=>{holdKeyboardLayout();alignKeyboard();setTimeout(alignKeyboard,300);});
    messageInput?.addEventListener('blur',releaseKeyboard);
    bindSwipeRows(root);
    root.onkeydown=event=>{if(event.key==='Escape'&&modal)closeModal();};
  }
  function authSession(){try{return JSON.parse(localStorage.getItem('satzwerk-auth')||'null');}catch{return null;}}
  const SUPABASE_URL='https://vagcazatgskfdvwhbntk.supabase.co';
  const SUPABASE_KEY='sb_publishable_rckKi68fVvPM9MV2HzG6ww_BUE9YuEI';
  const PROFILE_MEDIA_BUCKET='social-profile-media';
  const profileMediaCache=new Map();
  async function api(path,method='GET',body){const session=authSession();if(!session?.access_token&&method!=='GET')throw Error('Bitte melde dich über dein Profil an.');const response=await fetch(SUPABASE_URL+'/rest/v1/'+path,{method,headers:{apikey:SUPABASE_KEY,...(session?.access_token?{Authorization:'Bearer '+session.access_token}:{}),'Content-Type':'application/json',Prefer:(method==='POST'&&path==='social_posts_test'&&body?.kind==='message'?'return=representation,resolution=ignore-duplicates':'return=representation,resolution=merge-duplicates')},body:body===undefined?undefined:JSON.stringify(body)});if(!response.ok)throw Error(response.status===401?'Bitte melde dich erneut an.':'Social konnte nicht synchronisiert werden. Bitte erneut versuchen.');return response.status===204?[]:response.json();}
  async function notifyPush(action,postId,friendId){const session=authSession();if(!session?.access_token)return;try{const response=await fetch(SUPABASE_URL+'/functions/v1/push-notifications',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,postId,friendId})});if(!response.ok)console.warn('Social-Benachrichtigung konnte nicht zugestellt werden:',response.status);}catch(error){console.warn('Social-Benachrichtigung:',error);}}
  async function searchMentionPeople(term,sequence,offset=0,append=false){const filter=term?`&handle=ilike.${encodeURIComponent(term)}*`:'';const results=await api(`social_profiles_test?select=id,name,handle,avatar&id=neq.${sessionUser}${filter}&order=handle.asc&limit=100&offset=${offset}`);if(sequence!==mentionSearchSequence||view!=='feed')return;for(const person of results){const index=people.findIndex(existing=>existing.id===person.id);if(index<0)people.push({...person,focus:''});else people[index]={...people[index],...person,focus:''};}const suggestions=root.querySelector('[data-mention-suggestions]');if(!suggestions)return;const found=results.filter(person=>person.id!==sessionUser);mentionMatches=append?[...mentionMatches,...found]:found;suggestions.dataset.mentionTerm=term;suggestions.dataset.mentionOffset=String(offset+results.length);suggestions.dataset.mentionHasMore=String(results.length===100);suggestions.dataset.mentionLoading='false';const markup=found.map(person=>`<button type="button" data-mention-id="${esc(person.id)}" data-mention-handle="${esc(String(person.handle||'').replace(/^@/,''))}"><span class="sp-mention-avatar">${avatarHTML(person)}</span><span class="sp-mention-names"><strong>${esc(person.name)}</strong><small>@${esc(String(person.handle||'').replace(/^@/,''))}</small></span></button>`).join('');if(append)suggestions.insertAdjacentHTML('beforeend',markup);else suggestions.innerHTML=markup;suggestions.hidden=!mentionMatches.length;}
  async function publishProfileMedia(value,userId,field){
    if(typeof value!=='string'||!value.startsWith('data:image/'))return value||null;
    const cacheKey=`${userId}:${field}`;
    const cached=profileMediaCache.get(cacheKey);
    if(cached?.source===value)return cached.url;
    const match=/^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i.exec(value);
    if(!match)throw Error('Das Profilbild konnte nicht synchronisiert werden.');
    const mime=match[1].toLowerCase(),bytes=Uint8Array.from(atob(match[2]),char=>char.charCodeAt(0));
    if(bytes.byteLength>3_000_000)throw Error('Profilbilder und Banner dürfen höchstens 3 MB groß sein.');
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    const extension=({'image/gif':'gif','image/webp':'webp','image/jpeg':'jpg','image/png':'png','image/avif':'avif'})[mime];
    if(!extension)throw Error('Dieses Bildformat kann nicht geteilt werden.');
    const path=`${userId}/${field}-${hash}.${extension}`;
    const session=authSession();
    const response=await fetch(`${SUPABASE_URL}/storage/v1/object/${PROFILE_MEDIA_BUCKET}/${path}`,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${session?.access_token||''}`,'Content-Type':mime,'x-upsert':'false'},body:new Blob([bytes],{type:mime})});
    if(!response.ok&&response.status!==409)throw Error('Das animierte Profilbild konnte nicht hochgeladen werden. Bitte versuche es erneut.');
    const url=`${SUPABASE_URL}/storage/v1/object/public/${PROFILE_MEDIA_BUCKET}/${path}`;
    profileMediaCache.set(cacheKey,{source:value,url});
    return url;
  }
  async function removeProfileMedia(value,userId){
    const prefix=`${SUPABASE_URL}/storage/v1/object/public/${PROFILE_MEDIA_BUCKET}/`;
    if(typeof value!=='string'||!value.startsWith(prefix))return;
    const path=decodeURIComponent(value.slice(prefix.length));
    if(!path.startsWith(`${userId}/`))return;
    const session=authSession();
    await fetch(`${SUPABASE_URL}/storage/v1/object/${PROFILE_MEDIA_BUCKET}`,{method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${session?.access_token||''}`,'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path]})});
  }
  async function syncOwnProfile(profile,userId){
    if(profileSyncPromise)return profileSyncPromise;
    profileSyncPromise=(async()=>{
      const signature=JSON.stringify(profile);
      if(lastProfileSyncUser===userId&&lastProfileSyncSignature===signature)return;
      const current=(await api(`social_profiles_test?id=eq.${userId}&select=avatar,banner&limit=1`))[0]||{};
      const synced={...profile,avatar:current.avatar??null,banner:current.banner??null};
      for(const field of ['avatar','banner']){
        try{synced[field]=await publishProfileMedia(profile[field],userId,field);}
        catch(error){console.warn('Social profile media was not synced:',field,error);}
      }
      await api('social_profiles_test','POST',synced);
      lastProfileSyncUser=userId;lastProfileSyncSignature=signature;
      if(current.avatar!==synced.avatar)await removeProfileMedia(current.avatar,userId);
      if(current.banner!==synced.banner&&current.banner!==current.avatar)await removeProfileMedia(current.banner,userId);
    })();
    try{return await profileSyncPromise;}finally{profileSyncPromise=null;}
  }
  function showServerError(error){serverError=error.message||'Social konnte nicht synchronisiert werden.';if(!root||root.hidden)return;if(view==='feed'){render();return;}const target=modal?.type==='remove'?root.querySelector('.sp-sheet-scroll'):root.querySelector('.sp-content');let status=target?.querySelector('[data-social-error]');if(!status){status=document.createElement('p');status.dataset.socialError='true';status.setAttribute('role','alert');target?.prepend(status);}status.textContent=serverError;}
  function showSearchResults(candidates){const container=root.querySelector('.sp-results'),empty=root.querySelector('.sp-no-results');if(!container)return;container.innerHTML=candidates.map(searchRow).join('');container.querySelectorAll('[data-profile]').forEach(button=>button.addEventListener('click',()=>{const person=getPerson(button.dataset.profile);if(person)openModal('profile',person);}));container.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>friendAction(button.dataset.action,button.dataset.id).catch(showServerError)));if(empty)empty.hidden=!!candidates.length;}
  async function searchPeople(value,sequence){const query=value.trim().replace(/^@/,'').replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,64),heading=root.querySelector('.sp-search-heading');if(!query){if(heading)heading.textContent='Vorschläge';showSearchResults(suggestedPeople());return;}if(heading)heading.textContent='Ergebnisse';const filter=`&or=(handle.ilike.${encodeURIComponent(query)}*,name.ilike.${encodeURIComponent(query)}*)`;const results=await api(`social_profiles_test?select=*&id=neq.${sessionUser}${filter}&order=handle.asc&limit=30`);if(sequence!==searchSequence||view!=='find')return;for(const person of results){const index=people.findIndex(p=>p.id===person.id);if(index<0)people.push({...person,focus:''});else people[index]={...person,focus:''};}showSearchResults(results.filter(person=>person.id!==sessionUser));}
  async function friendAction(action,id){
    if(action==='remove-open'){openModal('remove',getPerson(id));return;}
    if(action==='add'){await api('social_friends_test','POST',{sender:sessionUser,recipient:id});await notifyPush('notify-friend-request',null,id);}
    else if(action==='accept'){const changed=await api(`social_friends_test?sender=eq.${id}&recipient=eq.${sessionUser}&status=eq.pending`,'PATCH',{status:'accepted'});if(!changed.length)throw Error('Anfrage konnte nicht angenommen werden.');await notifyPush('notify-friend-accepted',null,id);}
    else if(['decline','withdraw','remove-confirm'].includes(action)){
      const pair=await api(`social_friends_test?select=sender,recipient&or=(and(sender.eq.${sessionUser},recipient.eq.${id}),and(sender.eq.${id},recipient.eq.${sessionUser}))`);
      if(!pair.length)throw Error('Freundschaft konnte nicht gefunden werden.');
      const deleted=await api(`social_friends_test?sender=eq.${pair[0].sender}&recipient=eq.${pair[0].recipient}`,'DELETE');
      if(!deleted.length)throw Error('Freundschaft konnte nicht entfernt werden.');
    }
    if(action==='remove-confirm')modal=null;
    await refreshSocial(true);
    if(modal)render();
  }
  async function syncReactions(reactions){for(const [postId,entry] of Object.entries(reactions)){if(!remotePosts.some(p=>p.id===postId))continue;if(entry.you){const existing=await api(`social_reactions_test?post_id=eq.${postId}&user_id=eq.${sessionUser}`);if(existing[0]?.emoji===entry.you)continue;if(existing[0])await api(`social_reactions_test?post_id=eq.${postId}&user_id=eq.${sessionUser}`,'PATCH',{emoji:entry.you});else await api('social_reactions_test','POST',{post_id:postId,user_id:sessionUser,emoji:entry.you});notifyPush('notify-reaction',postId);}else await api(`social_reactions_test?post_id=eq.${postId}&user_id=eq.${sessionUser}`,'DELETE');}await refreshSocial();}
  function publishWorkout(){publishQueue=publishQueue.catch(()=>{}).then(publishWorkoutNow);return publishQueue;}
  async function fetchSocialPosts(filter){const posts=[];for(let offset=0;;offset+=200){const page=await api(`social_posts_test?select=*&${filter}&order=created_at.desc&limit=200&offset=${offset}`);posts.push(...page);if(page.length<200)return posts;}}
  const stableJson=value=>JSON.stringify(value,(key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(name=>[name,item[name]])):item);
  async function publishWorkoutNow(){
    if(!sessionUser)return;
    const cutoff=Date.parse(socialCutoff());
    const history=getHistory().filter(workout=>Number.isFinite(Date.parse(workout.at))&&Date.parse(workout.at)>=cutoff);
    const signature=JSON.stringify([sessionUser,state.shareWorkouts,state.shareExercises,state.shareSets,state.shareDuration,history]);
    if(signature===lastPublishedWorkoutSignature)return;
    const existing=await fetchSocialPosts(`author=eq.${sessionUser}&kind=eq.workout`);
    if(!state.shareWorkouts){if(existing.length)await api(`social_posts_test?author=eq.${sessionUser}&kind=eq.workout`,'DELETE');lastPublishedWorkoutSignature=signature;return;}
    const bySource=new Map(existing.map(post=>[String(post.body?.sourceWorkoutId||''),post]));
    for(const [index,workout] of history.entries()){
      const sourceWorkoutId=String(workout.id||workout.at||`legacy-${index}`);
      const body={sourceWorkoutId,completedAt:workout.at,name:workout.name,detailLevel:state.shareSets?'sets':state.shareExercises?'exercises':'basic',summary:getWorkoutStats(workout),durationSeconds:state.shareDuration?(workout.durationSeconds??workout.duration):undefined,exercises:(workout.exercises||[]).map(ex=>({name:state.shareExercises?ex.name:'Übung',sets:state.shareSets?getRows(ex):getSetCount(ex)}))};
      const previous=bySource.get(sourceWorkoutId);
      if(previous){if(stableJson(previous.body)!==stableJson(body))await api(`social_posts_test?id=eq.${previous.id}`,'PATCH',{body});continue;}
      const id=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sourceWorkoutId)?sourceWorkoutId:crypto.randomUUID();
      await api('social_posts_test','POST',{id,author:sessionUser,kind:'workout',body});
      bySource.set(sourceWorkoutId,{id,body});
      if(index===0&&Date.now()-Date.parse(workout.at)>=0&&Date.now()-Date.parse(workout.at)<10*60*1000)await notifyPush('notify-workout',id);
    }
    lastPublishedWorkoutSignature=signature;
  }
  async function refreshSocial(force=false){
    const sequence=++refreshSequence,session=authSession();
    sessionUser=session?.user?.id||null;
    if(!sessionUser){
      const cutoff=encodeURIComponent(socialCutoff());
      const [profiles,posts]=await Promise.all([api('social_profiles_test?select=id,name,handle,avatar,banner&limit=200'),fetchSocialPosts(`kind=eq.message&created_at=gte.${cutoff}`)]);
      if(sequence!==refreshSequence)return;
      people=profiles;remotePosts=posts;state={...state,friends:[],incoming:[],outgoing:[],messages:posts.map(p=>({...getPerson(p.author),id:p.id,authorId:p.author,text:p.body.text,attachments:p.body.attachments||[],replyTo:p.body.replyTo,mentions:p.body.mentions||[]})),reactions:{}};
      if(root&&!root.hidden&&!modal)render();
      return;
    }
    const profile=ownProfile(),usernames=await api(`setwright_usernames?user_id=eq.${sessionUser}&select=username`);
    if(usernames[0]?.username)profile.handle=usernames[0].username;
    let card={};try{card=JSON.parse(localStorage.getItem('satzwerk-v2')||'{}').profile||{};}catch{}
    syncOwnProfile({id:sessionUser,...profile,bio:card.bio||'',status:card.status||'',banner:card.banner||'fjord'},sessionUser).catch(error=>console.warn('Social profile sync skipped:',error));
    const cutoffDate=socialCutoff(),cutoff=encodeURIComponent(cutoffDate);
    const [profiles,friends,messages,workouts,reactions]=await Promise.all([api('social_profiles_test?select=*&limit=200'),api('social_friends_test?select=*'),fetchSocialPosts(`kind=eq.message&created_at=gte.${cutoff}`),fetchSocialPosts(`kind=eq.workout&created_at=gte.${cutoff}`),api('social_reactions_test?select=*')]);
    if(sequence!==refreshSequence)return;
    const completedCutoff=Date.parse(cutoffDate);
    const posts=[...messages,...workouts.filter(post=>{const completed=Date.parse(post.body?.completedAt);return !Number.isFinite(completed)||completed>=completedCutoff;})];
    people=profiles.map(p=>({...p,focus:''}));
    const postDate=post=>{const completed=post.kind==='workout'?Date.parse(post.body?.completedAt):NaN;return Number.isFinite(completed)?completed:Date.parse(post.created_at)||0;};
    remotePosts=posts.sort((a,b)=>postDate(b)-postDate(a)||Date.parse(b.created_at)-Date.parse(a.created_at));
    const grouped={};reactions.forEach(r=>{(grouped[r.post_id]??={})[r.user_id===sessionUser?'you':r.user_id]=r.emoji;});
    state={...state,friends:friends.filter(f=>f.status==='accepted').map(f=>f.sender===sessionUser?f.recipient:f.sender),incoming:friends.filter(f=>f.status==='pending'&&f.recipient===sessionUser).map(f=>f.sender),outgoing:friends.filter(f=>f.status==='pending'&&f.sender===sessionUser).map(f=>f.recipient),messages:posts.filter(p=>p.kind==='message').map(p=>({...getPerson(p.author),id:p.id,authorId:p.author,text:p.body.text,attachments:p.body.attachments||[],replyTo:p.body.replyTo,mentions:p.body.mentions||[]})),reactions:grouped};
    serverError='';
    if(root&&!root.hidden&&!modal&&(force||!root.querySelector('input:focus,textarea:focus')))render();
    focusNotificationFriend();
  }
  let lastObservedWorkoutId=String(getHistory()[0]?.id||'');
  refreshSocial().then(publishWorkout).catch(showServerError);setInterval(()=>{
    const latest=String(getHistory()[0]?.id||''),newWorkout=!!latest&&latest!==lastObservedWorkoutId;
    lastObservedWorkoutId=latest;
    if(document.hidden)return;
    if(root&&!root.hidden)refreshSocial().then(publishWorkout).then(()=>refreshSocial()).catch(showServerError);
    else if(newWorkout)refreshSocial().then(publishWorkout).catch(showServerError);
  },5000);
  document.addEventListener('click',event=>{if(event.target.closest('nav.tabbar.glass-dock [data-dock-tab]:not([data-social-tab])'))hide();},true);
  document.addEventListener('pointerdown',event=>{if(!event.target.closest('.sp-reaction-area'))root?.querySelectorAll('.sp-reaction-picker:not([hidden])').forEach(picker=>picker.hidden=true);},true);
  const observer=new MutationObserver(()=>{if(ensureUI()){if(!root.hidden&&appMain.hidden!==true)appMain.hidden=true;openNotificationSocial();}});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  const start=()=>{if(ensureUI())openNotificationSocial();};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
