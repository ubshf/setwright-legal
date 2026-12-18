import { PreferenceChoice } from './preference-choice';
import { accountClient, accountDeletionRequested, useAccount } from './account';
import { AccountSettings, ProfilePopup, UsernameSetup } from './profile';
import { Capacitor } from '@capacitor/core';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowLeft, ArrowUp, BarChart3, CalendarDays, Check, ChevronDown, ChevronRight, Layers, Link2, LayoutGrid, Minus, Pause, Pencil, Play, Plus, RefreshCw, Settings, Trash2, X } from 'lucide-react';
import { celebrate } from './celebrate';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import './mobile.css';
import { CalendarView, Statistics } from './activity';
import { Dashboard, localDay } from './dashboard';
import { BottomSheet, ChoiceSheet, EmojiSheet, NumberSheet } from './sheet';
import './dashboard.css';
import './minimal.css';
import './glass.css';
import './android-polish.css';
import { PlanWizard, weekDays } from './onboarding';
import { formatTime, restSeconds } from './timers';
import { primeTimerAudio, previewRestSound, scheduleRestSounds } from './timer-sounds';
import { connects, linkedExercises, afterSupersetSet } from './superset';
import { CheckButton, SetScreen, setCount, isDone } from './session';
import {exerciseDisplayName} from './training-metrics';
import { TransferSheet } from './transfer';
import {ExerciseLibrary,ExerciseEdit} from './library';
import {newExercise} from './plans';
import { applyLanguage } from './i18n';


const nav = [['Dashboard', LayoutGrid], ['Statistik', BarChart3], ['Einstellungen', Settings]];
const animationTemplates=[
  {id:'unicorn-sunshine',name:'Einhorn & Sonnenschein',symbols:['🦄','🌈','☀️','✨','🌸','🫧','💖']},
  {id:'gym',name:'Gym Motivation',symbols:['🏋️','💪','⚡️','🔥','🏆','🎯']},
  {id:'blm',name:'Black Lives Matter',symbols:['✊🏿','✊🏾','🖤','🤝','✨']},
  {id:'pride',name:'LGBTQ+',symbols:['🏳️‍🌈','🏳️‍⚧️','🌈','💜','✨']},
];
const storageKey = new URLSearchParams(location.search).get('test')==='erststart'?'satzwerk-erststart':'satzwerk-v2';
const initial = { plans: [], active: null, sessions: {}, history: [] };
const profileKey=name=>String(name||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
const applyExerciseProfiles=data=>{
  const defaults=data.exerciseDefaults??{};
  if(!Object.keys(defaults).length)return data;
  return {...data,plans:(data.plans??[]).map(plan=>({...plan,exercises:plan.exercises.map(ex=>{
    const profile=defaults[profileKey(ex.name)];
    return profile?{...ex,sets:profile.sets??ex.sets,reps:profile.reps??ex.reps,rest:profile.rest??ex.rest,restSeconds:profile.restSeconds??ex.restSeconds,lastValues:profile.lastValues??ex.lastValues,userNote:profile.userNote??ex.userNote}:ex;
  })}))};
};
const readData = () => {
  try { return applyExerciseProfiles(JSON.parse(localStorage.getItem(storageKey)) ?? initial); }
  catch { return initial; }
};
function RestBar({remaining,duration,until,paused,onToggle,onSkip,onReduce,next,label,actionLabel,dashboard=false,sound='boxing'}){
  const progressRef=useRef(null);
  useEffect(()=>{
    let cancel=scheduleRestSounds(until&&!paused?until:null,sound);
    const resume=()=>{if(!document.hidden){cancel();cancel=scheduleRestSounds(until&&!paused?until:null,sound);}};
    document.addEventListener('visibilitychange',resume);
    return()=>{document.removeEventListener('visibilitychange',resume);cancel();};
  },[until,paused,sound]);
  useEffect(()=>{
    const bar=progressRef.current;
    if(!bar)return;
    let frame;
    const paint=()=>{
      const left=until&&!paused?Math.max(0,until-Date.now())/1000:remaining;
      bar.style.transform=`scaleX(${Math.max(0,Math.min(1,1-left/Math.max(1,duration)))})`;
      if(until&&!paused&&left>0)frame=requestAnimationFrame(paint);
    };
    paint();
    return()=>cancelAnimationFrame(frame);
  },[until,paused,duration]);
  if(!remaining&&!next)return null;
  return <div className={'rest-bar'+(dashboard?' rest-bar-dashboard':'')+(!remaining?' no-rest':'')} role="status" aria-label={remaining?'Satzpause '+formatTime(remaining):next}>
    {remaining>0&&<button className="rest-toggle" aria-label={paused?'Satzpause fortsetzen':'Satzpause pausieren'} onClick={onToggle}>{paused?<Play size={22}/>:<Pause size={22}/>}</button>}
    <span className="rest-time">{remaining?formatTime(remaining):'Nächster Satz'}<small>{label|| (remaining?'Satzpause':next)}</small></span>
    <div className="rest-actions">{remaining>0&&onReduce&&<button className="rest-reduce" onClick={onReduce} aria-label="Pausenzeit um 30 Sekunden verkürzen" title="30 Sekunden abziehen"><Minus size={16}/><span>30s</span></button>}<button className="rest-continue" onClick={onSkip}>{actionLabel||(next?'Nächstes':'Überspringen')}</button></div>
    {remaining>0&&<span className="rest-fill" aria-hidden="true"><i ref={progressRef}/></span>}
  </div>;
}
function App() {
  const [data, setData] = useState(readData);
  const account=useAccount(data,snapshot=>setData(applyExerciseProfiles(snapshot)));
  const [profileOpen,setProfileOpen]=useState(accountDeletionRequested || window.__setwrightOAuthReturn === true);
  const [page, setPage] = useState('Dashboard');
  const [active, setActive] = useState(()=>Object.entries(readData().clocks??{}).find(([,clock])=>clock?.startedAt)?.[0]??null);
  const sheetGesture=useRef(null);
  const [finishHolding,setFinishHolding]=useState(false);
  const finishHoldTimer=useRef(null);
  const workoutScroll=useRef({planId:null,top:0});
  const workoutRows=useRef(null);
  const stopFinishHold=()=>{clearTimeout(finishHoldTimer.current);finishHoldTimer.current=null;setFinishHolding(false);};
  const [sheetClosing,setSheetClosing]=useState(false);
  const [sheetAnchor,setSheetAnchor]=useState(0);
  const dockGesture=useRef(null);
  const [dockOffset,setDockOffset]=useState(null);
  const dockIndex=Math.max(0,nav.findIndex(([title])=>title===page));
  React.useLayoutEffect(()=>{
    if(page!=='Training')return;
    const title=document.querySelector('.workout-underlay .dashboard-title');
    if(!title)return;
    const measure=()=>setSheetAnchor(Math.ceil(title.getBoundingClientRect().bottom+12));
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(title);
    window.addEventListener('resize',measure);
    return()=>{observer.disconnect();window.removeEventListener('resize',measure);};
  },[page]);
  const [sheetDrag,setSheetDrag]=useState(0);
  const [exercise, setExercise] = useState(null);
  const [draft,setDraft] = useState(null);
  const [planSettings,setPlanSettings] = useState(null);
  const [workoutTemplateOpen,setWorkoutTemplateOpen] = useState(false);
  const [workoutTemplateName,setWorkoutTemplateName] = useState('');
  useEffect(() => {
    const onEditorAction = event => {
      if(event.detail?.type==='replace'){setReplaceExerciseId(event.detail.id);setLibrary(true);return;}
      if(event.detail?.type==='edit'){const item=(draft??data.plans.find(plan=>plan.id===active))?.exercises.find(ex=>ex.id===event.detail.id);if(item)setEditExercise(item);return;}
      if(draft)setDraft(current=>window.SetwrightEditor?.reduceDraft(current,event.detail)??current);
      else setData(current=>({...current,plans:current.plans.map(plan=>plan.id===active?window.SetwrightEditor?.reduceDraft(plan,event.detail)??plan:plan)}));
    };
    window.addEventListener('setwright-editor-action', onEditorAction);
    return () => window.removeEventListener('setwright-editor-action', onEditorAction);
  }, [active,draft,data.plans]);
  const [library,setLibrary] = useState(false);
  const [replaceExerciseId,setReplaceExerciseId] = useState(null);
  const [editExercise,setEditExercise] = useState(null);
  const [finished, setFinished] = useState(false);
  const [reveal,setReveal] = useState(null);
  const [emojiPicker,setEmojiPicker] = useState(false);
  const [templateCreate,setTemplateCreate]=useState(false);
  const [templateName,setTemplateName]=useState('');
  const [templateDelete,setTemplateDelete]=useState(null);
  const templateDrag=useRef(null);
  const [draggingTemplate,setDraggingTemplate]=useState(null);
  const [templateTarget,setTemplateTarget]=useState(null);
  const [wizard,setWizard]=useState(false);
  const [reset,setReset]=useState(false);
  const [selection,setSelection]=useState(null);
  const [settingMenu,setSettingMenu]=useState(null);
  const [transfer,setTransfer]=useState(false);
  const [replacement,setReplacement]=useState(null);
  const [removePlan,setRemovePlan]=useState(false);
  const [archive,setArchive]=useState(false);
  const [archiveDelete,setArchiveDelete]=useState(null);
  const [progressExercise,setProgressExercise]=useState('');

  const [now,setNow]=useState(Date.now);
  const [confirmFinish,setConfirmFinish] = useState(false);
  useEffect(()=>{if(!reveal)return;const timeout=setTimeout(()=>setReveal(null),920);return()=>clearTimeout(timeout);},[reveal]);
  const prefs = { theme: 'dark', backdrop:'glow-only', symbols: ['🏋️','💪','⚡️','🔥'], animation: true, restSeconds:120, restSound:'boxing', unit:'kg', ...data.prefs };
  if(prefs.backdrop==='pixel-light'||prefs.backdrop==='pixel-only')prefs.backdrop='glow-only';
  const visibleTemplates=[...animationTemplates.filter(item=>!(prefs.hiddenTemplates??[]).includes(item.id)),...(prefs.customTemplates??[])].sort((a,b)=>{const order=prefs.templateOrder??[];const ai=order.indexOf(a.id),bi=order.indexOf(b.id);return (ai<0?1000:ai)-(bi<0?1000:bi);});
  const setPref = (key, value) => setData(current => ({ ...current, prefs: { ...current.prefs, [key]: value } }));
  useEffect(()=>{applyLanguage(prefs.language??'de');},[prefs.language]);
  const moveTemplate=(id,target)=>{const ids=visibleTemplates.map(item=>item.id),from=ids.indexOf(id),to=ids.indexOf(target);if(from<0||to<0||from===to)return;ids.splice(from,1);ids.splice(to,0,id);setPref('templateOrder',ids);};
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(data)); }, [data]);
  useEffect(() => { document.documentElement.dataset.theme = prefs.theme; document.documentElement.dataset.backdrop=prefs.backdrop; document.querySelector('meta[name="theme-color"]').content = prefs.theme === 'dark' ? '#080d13' : '#e8eef0'; }, [prefs.theme,prefs.backdrop]);
  const plan = data.plans.find(item => item.id === active);
  const ex = plan?.exercises.find(item => item.id === exercise);
  const session = data.sessions[active] ?? {};
  const clock=data.clocks?.[active];
  useEffect(()=>{
    if(!clock?.startedAt)return;
    const timer=setInterval(()=>setNow(Date.now()),250);
    return()=>clearInterval(timer);
  },[clock?.startedAt]);
  const startWorkout=()=>{
    const running=Object.entries(data.clocks??{}).find(([id,entry])=>id!==active&&entry?.startedAt);
    if(running){open(running[0]);return;}
    const timestamp=Date.now();setNow(timestamp);
    setData(current=>({...current,clocks:{...current.clocks,[active]:current.clocks?.[active]??{startedAt:timestamp}}}));
  };
  const setRest=(seconds,nextFromId)=>{
    const timestamp=Date.now();setNow(timestamp);
    setData(current=>({...current,clocks:{...current.clocks,[active]:{startedAt:current.clocks?.[active]?.startedAt??timestamp,restUntil:seconds?timestamp+seconds*1000:null,restPaused:0,restDuration:seconds,lastExerciseId:nextFromId}}}));
  };
  const clearRest=()=>setData(current=>({...current,clocks:{...current.clocks,[active]:{...current.clocks[active],restUntil:null,restPaused:0}}}));
  const pauseRest=()=>setData(current=>{const c=current.clocks[active];return {...current,clocks:{...current.clocks,[active]:{...c,restPaused:Math.max(0,Math.ceil((c.restUntil-Date.now())/1000)),restUntil:null}}};});
  const resumeRest=()=>setData(current=>{const c=current.clocks[active];return {...current,clocks:{...current.clocks,[active]:{...c,restUntil:Date.now()+(c.restPaused||0)*1000,restPaused:0}}};});
  const reduceRest=()=>{setNow(Date.now());setData(current=>{
    const c=current.clocks?.[active];
    if(!c)return current;
    const left=c.restPaused||Math.max(0,Math.ceil(((c.restUntil??0)-Date.now())/1000));
    const reduced=Math.max(0,left-30);
    return {...current,clocks:{...current.clocks,[active]:{...c,restUntil:c.restPaused?null:(reduced?Date.now()+reduced*1000:null),restPaused:c.restPaused?reduced:0}}};
  });};
  const restRemaining=clock?.restPaused||Math.max(0,Math.ceil(((clock?.restUntil??0)-now)/1000));
  const workoutTime=clock?.startedAt?Math.floor((now-clock.startedAt)/1000):0;

  const required = plan?.exercises.filter(item => !item.optional) ?? [];
  const completed = required.filter(item => isDone(session[item.id], item)).length;
  const setsDone = plan?.exercises.reduce((total, item) => total + (session[item.id] ?? []).filter(row => row?.done).length, 0) ?? 0;
  const fire = (button, large = false) => { if (prefs.animation) celebrate(button, large, prefs.symbols); };
  useEffect(()=>{
    if(accountDeletionRequested&&account.user){
      setProfileOpen(false);
      setPage('Einstellungen');
    }
  },[account.user?.id]);
  const go = target => { setConfirmFinish(false);setSelection(null);setProgressExercise('');setPage(target); setDraft(null); setActive(Object.entries(data.clocks??{}).find(([,entry])=>entry?.startedAt)?.[0]??null); setExercise(null); setFinished(false); window.scrollTo(0, 0); };
  const closeWorkout=()=>{setSheetClosing(true);setSheetDrag(0);setTimeout(()=>{setPage('Dashboard');setExercise(null);setDraft(null);setFinished(false);setSheetClosing(false);window.scrollTo(0,0);},240);};
  const open = id => { go('Training'); setActive(id); };
  const showExercise=id=>setExercise(id);
  const completeSet=(item,rows,index)=>{
    primeTimerAudio(prefs.restSound);
    if(index!=null&&rows[index+1]?.dropSet){setRest(0,item.id);return;}
    const group=linkedExercises(plan.exercises,item.id);
    if(group.length<2||index!=null&&rows[index]?.warmup){
      setRest(restSeconds(item,prefs.restSeconds),item.id);return;
    }
    const result=afterSupersetSet(group,item,session,rows,index);
    setRest(result.rest?Math.max(...group.map(ex=>restSeconds(ex,prefs.restSeconds))):0,result.next?.id??item.id);
    if(result.next)showExercise(result.next.id);
  };
  const updateRows = (id, rows) => {
    setFinished(false);
    const lastValues=rows.map(row=>{const {done,warmup,dropSet,_key,...values}=row??{};return values;});
    setData(current => {
      const exercise=current.plans.find(plan=>plan.id===active)?.exercises.find(item=>item.id===id);
      const key=exerciseKey(exercise?.name);
      const sets=Math.max(1,rows.length);
      const defaults={...(current.exerciseDefaults??{})};
      if(exercise)defaults[key]={...(defaults[key]??{}),sets,reps:exercise.reps,rest:exercise.rest,restSeconds:exercise.restSeconds,lastValues};
      return {...current,exerciseDefaults:defaults,plans:current.plans.map(plan=>({...plan,exercises:plan.exercises.map(ex=>exercise&&exerciseKey(ex.name)===key?{...ex,sets,lastValues}:ex)})),sessions:{...current.sessions,[active]:{...current.sessions[active],[id]:rows}}};
    });
  };
  const updateExerciseNote = (name, value) => {
    const key=exerciseKey(name);
    setData(current=>({...current,exerciseDefaults:{...(current.exerciseDefaults??{}),[key]:{...(current.exerciseDefaults?.[key]??{}),userNote:value}},plans:current.plans.map(plan=>({...plan,exercises:plan.exercises.map(item=>exerciseKey(item.name)===key?{...item,userNote:value}:item)}))}));
  };
  const clearSession=()=>{
    setData(current=>{const clocks={...current.clocks},sessions={...current.sessions};delete clocks[active];delete sessions[active];return {...current,clocks,sessions};});
    setConfirmFinish(false);
    setExercise(null);
  };
  const finish = target => {
    const exercises = plan.exercises.map(item => ({id:item.id, name:exerciseDisplayName(item.name,session[item.id]?.[0]?.equipment), rows:session[item.id] ?? []})).filter(item => item.rows.some(row => row?.done));
    const entry = { id: crypto.randomUUID(), planId: plan.id, name: plan.name, exercises, sets: setsDone, durationSeconds:clock?.startedAt?Math.floor((Date.now()-clock.startedAt)/1000):undefined, at: new Date().toISOString() };
    const button=target?.currentTarget??target;
    if(button)fire(button, true);
    try { navigator.vibrate?.(25); } catch {}
    setData(current => {const clocks={...current.clocks};delete clocks[active];return {...current,clocks,history:[entry,...current.history],sessions:{...current.sessions,[active]:{}}};});
    setConfirmFinish(false);
    setExercise(null);
    setFinished(true);
    if(prefs.animation) setReveal(localDay(new Date(entry.at)));
  };
  const replacePlans=mode=>{
    setData(current=>({
      ...current,plans:replacement,
      archivedPlans:mode==='archive'?[...(current.archivedPlans??[]),...current.plans]:(current.archivedPlans??[]),
      sessions:{},clocks:{},
    }));
    setReplacement(null);
  };
  const deletePlan=()=>{
    setData(current=>{const clocks={...current.clocks},sessions={...current.sessions};delete clocks[active];delete sessions[active];return {...current,clocks,sessions,plans:current.plans.filter(item=>item.id!==active)};});
    setRemovePlan(false);go('Dashboard');
  };
  const lastExerciseIndex=plan?.exercises.findIndex(item=>item.id===clock?.lastExerciseId)??-1;
  const nextExercise=lastExerciseIndex>=0
    ?plan.exercises.slice(lastExerciseIndex).find(item=>!isDone(session[item.id],item))
    :plan?.exercises.find(item=>!item.optional&&!isDone(session[item.id],item))??plan?.exercises.find(item=>!isDone(session[item.id],item));
  const runningPlanId=Object.entries(data.clocks??{}).find(([id,entry])=>id!==active&&entry?.startedAt)?.[0];
  const activeWorkout=!!clock?.startedAt;
  const exerciseTemplates=data.exerciseOrderTemplates??[];
  const exerciseKey=profileKey;
  const exerciseDefaults=data.exerciseDefaults??{};
  const exerciseProfileFor=name=>{
    const key=exerciseKey(name);
    const previous=data.plans.flatMap(plan=>plan.exercises).find(item=>exerciseKey(item.name)===key&&item.lastValues?.length);
    return {...(previous?{sets:previous.sets,reps:previous.reps,rest:previous.rest,restSeconds:previous.restSeconds,lastValues:previous.lastValues}:{}),...(exerciseDefaults[key]??{})};
  };
  const withExerciseDefaults=item=>{
    const defaults=exerciseProfileFor(item.name);
    const fresh=newExercise();
    return {...fresh,...item,...defaults,id:item.id||fresh.id,sets:defaults.sets??item.sets??fresh.sets,reps:defaults.reps??item.reps,rest:defaults.rest??item.rest,restSeconds:defaults.restSeconds??item.restSeconds,lastValues:defaults.lastValues??item.lastValues};
  };
  const saveExerciseOrderTemplate=()=>{
    const name=workoutTemplateName.trim();
    if(!name||!plan?.exercises?.length)return;
    const template={id:crypto.randomUUID(),name,exercises:plan.exercises.map(({sets,lastValues,weight,kg,load,startingWeight,...item})=>item)};
    setData(current=>({...current,exerciseOrderTemplates:[...(current.exerciseOrderTemplates??[]),template]}));
    setWorkoutTemplateName('');
  };
  const applyExerciseOrderTemplate=template=>{
    const remaining=[...plan.exercises];
    const ordered=[],idMap=new Map();
    for(const entry of template.exercises??[]){
      let index=remaining.findIndex(item=>item.id===entry.id);
      if(index<0)index=remaining.findIndex(item=>exerciseKey(item.name)===exerciseKey(entry.name));
      const current=index>=0?remaining.splice(index,1)[0]:null;
      const defaults=exerciseProfileFor(entry.name);
      const fresh=newExercise();
      const item={...fresh,...defaults,...current,...entry,id:current?.id||entry.id||fresh.id,sets:defaults.sets??current?.sets??fresh.sets,reps:defaults.reps??current?.reps??entry.reps,lastValues:defaults.lastValues??current?.lastValues};
      idMap.set(entry.id,item.id);
      ordered.push(item);
    }
    const resolved=ordered.map(item=>item.supersetNext?{...item,supersetNext:idMap.get(item.supersetNext)??null}:item);
    setData(current=>({...current,plans:current.plans.map(item=>item.id===plan.id?{...item,exercises:resolved}:item)}));
    setWorkoutTemplateOpen(false);
  };
  const finishSheet=()=>setConfirmFinish('choose');
  const save = updated => {
    setData(current => {
      const nextDefaults={...(current.exerciseDefaults??{})};
      for(const item of updated.exercises??[]){const key=exerciseKey(item.name);if(key)nextDefaults[key]={...(nextDefaults[key]??{}),sets:item.sets,reps:item.reps,rest:item.rest,restSeconds:item.restSeconds,lastValues:item.lastValues??nextDefaults[key]?.lastValues};}
      return {...current,exerciseDefaults:nextDefaults,plans:current.plans.some(item=>item.id===updated.id)?current.plans.map(item=>item.id===updated.id?updated:item):[...current.plans,updated]};
    });
    setDraft(null);
    open(updated.id);
  };
  React.useLayoutEffect(()=>{if(page==='Training'&&!exercise&&workoutRows.current&&workoutScroll.current.planId===active)workoutRows.current.scrollTop=workoutScroll.current.top;},[page,exercise,active]);
  return <div className="app">{page==='Training'&&<><div className="app-main workout-underlay"><Dashboard data={data} onWidgets={()=>{}} onPlan={()=>{}} onEditPlan={()=>{}} onPlans={()=>{}} onNew={()=>{}} onTransfer={()=>{}} onCalendar={()=>{}} onStats={()=>{}} profileAvatar={account.user||!accountClient?data.profile:undefined} onProfile={()=>setProfileOpen(true)} activePlanId={activeWorkout?active:null}/></div><button className="training-backdrop" aria-label="Training schließen" onClick={closeWorkout}/></>}
    <main className={'app-main'+(page==='Training'?' training-active'+(activeWorkout&&!draft?' has-rest':''):'')+(page==='Dashboard'&&active&&(clock?.restUntil||clock?.restPaused)?' dashboard-rest-active':'')} style={page==='Training'?{top:sheetClosing?'100dvh':`min(100dvh, calc(${sheetAnchor || 120}px + ${sheetDrag}px))`}:undefined}>
      {page==='Training'&&<div className="training-grip" aria-label="Trainingsfenster ziehen" onPointerDown={event=>{sheetGesture.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(sheetGesture.current!==null)setSheetDrag(Math.max(0,event.clientY-sheetGesture.current));}} onPointerUp={event=>{const delta=event.clientY-(sheetGesture.current??event.clientY);sheetGesture.current=null;setSheetDrag(0);if(delta>65)closeWorkout();}} onPointerCancel={()=>{sheetGesture.current=null;setSheetDrag(0);}}><i/></div>}
      {page === 'Dashboard' && <><Dashboard data={data} onWidgets={widgets=>setData(current=>({...current,widgets}))} onPlan={open} onEditPlan={item=>{open(item.id);setPlanSettings({name:item.name,day:item.day||''});}} onTransfer={()=>setTransfer(true)} onNew={()=>setWizard(true)} onPlans={plans=>setData(current=>({...current,plans}))} profileAvatar={account.user||!accountClient?data.profile:undefined} onProfile={()=>setProfileOpen(true)} onOrder={dashboardOrder=>setData(current=>({...current,dashboardOrder}))} onCalendar={()=>go('Kalender')} onStats={()=>go('Statistik')} onDeleteSession={id=>setData(current=>({...current,history:current.history.filter(item=>item.id!==id)}))} reveal={reveal} saved={finished} activePlanId={data.clocks?.[active]?.startedAt?active:null}/>{active&&(data.clocks[active]?.restUntil||data.clocks[active]?.restPaused)&&<RestBar dashboard sound={prefs.restSound} remaining={Math.max(0,data.clocks[active].restPaused||Math.ceil((data.clocks[active].restUntil-now)/1000))} duration={data.clocks[active].restDuration} until={data.clocks[active].restUntil} paused={!!data.clocks[active].restPaused} onToggle={data.clocks[active].restPaused?resumeRest:pauseRest} onReduce={reduceRest} onSkip={()=>open(active)} next="Training öffnen" actionLabel="Training öffnen" label={data.plans.find(item=>item.id===active)?.name}/>}</>}
      {page === 'Training' && (plan || draft) && <>{library&&(draft||plan)?<ExerciseLibrary inline singleSelect={Boolean(replaceExerciseId)} existing={(draft??plan).exercises.filter(item=>item.id!==replaceExerciseId)} custom={data.customExercises??[]} onCreate={item=>setData(current=>({...current,customExercises:[...(current.customExercises??[]).filter(ex=>ex.name.toLowerCase()!==item.name.toLowerCase()),item]}))} onAdd={items=>{const replacements=items.map(withExerciseDefaults);const update=owner=>({...owner,exercises:replaceExerciseId&&replacements[0]?owner.exercises.map(ex=>ex.id===replaceExerciseId?{...replacements[0],supersetNext:ex.supersetNext}:ex.supersetNext===replaceExerciseId?{...ex,supersetNext:replacements[0].id}:ex):[...owner.exercises,...replacements]});if(draft)setDraft(update(draft));else setData(current=>({...current,plans:current.plans.map(item=>item.id===active?update(item):item)}));setReplaceExerciseId(null);setLibrary(false);}} onClose={()=>{setLibrary(false);setReplaceExerciseId(null);}}/>:editExercise&&(draft||plan)?<ExerciseEdit inline globalRest={prefs.restSeconds} exercise={editExercise} onClose={()=>setEditExercise(null)} onSave={item=>{const update=owner=>({...owner,exercises:owner.exercises.map(ex=>ex.id===item.id?item:ex)});if(draft)setDraft(update(draft));else setData(current=>{const key=exerciseKey(item.name),previous=current.exerciseDefaults?.[key]??{},shared={sets:item.sets,reps:item.reps,rest:item.rest,restSeconds:item.restSeconds,lastValues:previous.lastValues??item.lastValues};return {...current,exerciseDefaults:{...(current.exerciseDefaults??{}),[key]:{...previous,...shared}},plans:current.plans.map(value=>({...value,exercises:(value.id===active?update(value):value).exercises.map(ex=>exerciseKey(ex.name)===key?{...ex,...shared}:ex)}))};});setEditExercise(null);}} onRemove={()=>{const update=owner=>({...owner,exercises:owner.exercises.filter(ex=>ex.id!==editExercise.id)});if(draft)setDraft(update(draft));else setData(current=>({...current,plans:current.plans.map(value=>value.id===active?update(value):value)}));setEditExercise(null);}}/>:exercise?<SetScreen key={ex.id} ex={ex} rows={session[ex.id]} userNote={exerciseDefaults[exerciseKey(ex.name)]?.userNote??ex.userNote??''} onNote={value=>updateExerciseNote(ex.name,value)} onRows={rows=>updateRows(ex.id,rows)} onCelebrate={fire} pauseSeconds={restSeconds(ex,prefs.restSeconds)} onSetDone={(rows,index)=>completeSet(ex,rows,index)} unit={prefs.unit} elapsed={activeWorkout?workoutTime:null} onBack={()=>showExercise(null)} onNavigateExercise={id=>showExercise(id)} exerciseList={plan.exercises} onFinish={finish} onProgress={()=>{go('Statistik');setProgressExercise(ex.name);}}/>:<>
        <div className="backline"><button className="circle" aria-label={draft?'Bearbeitung abbrechen':'Training einklappen'} onClick={() => draft&&plan?setDraft(null):draft?go('Dashboard'):closeWorkout()}>{draft?<ArrowLeft size={22}/>:<ArrowDown size={21}/>}</button>
        {draft?<div className="workout-tools">{plan&&<button className="circle delete-plan" aria-label="Trainingstag löschen" title="Trainingstag löschen" onClick={()=>setRemovePlan(true)}><Trash2 size={19}/></button>}<button className="primary" disabled={!draft.name.trim()||!draft.exercises.length} onClick={()=>save({...draft,name:draft.name.trim()})}>Fertig</button></div>:<div className="workout-tools"><button className="circle" aria-label="Plan bearbeiten" title="Plan bearbeiten" onClick={()=>setPlanSettings({name:plan.name,day:plan.day||''})}><Pencil size={19}/></button>{!activeWorkout&&<button className="circle" aria-label="Trainingsvorlagen" title="Trainingsvorlagen" onClick={()=>{setWorkoutTemplateName(plan.name);setWorkoutTemplateOpen(true);}}><Layers size={19}/></button>}{activeWorkout&&<button className="circle discard-session" aria-label="Einheit verwerfen" onClick={()=>setConfirmFinish('discard')}><X size={19}/></button>}<button className={activeWorkout?'outline finish-hold'+(finishHolding?' holding':''):'primary'} aria-label={activeWorkout?'Fertig':undefined} onClick={activeWorkout?undefined:startWorkout} onContextMenu={activeWorkout?event=>event.preventDefault():undefined} onPointerDown={activeWorkout?event=>{if(event.pointerType==='mouse'&&event.button!==0)return;event.currentTarget.setPointerCapture(event.pointerId);stopFinishHold();setFinishHolding(true);const button=event.currentTarget;finishHoldTimer.current=setTimeout(()=>{finishHoldTimer.current=null;setFinishHolding(false);finish(button);},500);}:undefined} onPointerUp={activeWorkout?stopFinishHold:undefined} onPointerCancel={activeWorkout?stopFinishHold:undefined} onKeyDown={activeWorkout?event=>{if((event.key==='Enter'||event.key===' ')&&!event.repeat){event.preventDefault();stopFinishHold();setFinishHolding(true);const button=event.currentTarget;finishHoldTimer.current=setTimeout(()=>{finishHoldTimer.current=null;setFinishHolding(false);finish(button);},500);}}:undefined} onKeyUp={activeWorkout?stopFinishHold:undefined}>{activeWorkout?<><span className="finish-fill"/><span className="finish-label">Fertig</span><span className="finish-label-inverse">Fertig</span></>:runningPlanId?'Laufendes Training öffnen':'Start'}</button></div>}</div>
        <header className="screen-title">{draft?<div className="simple-form"><h1>{draft.name||'Neuer Trainingstag'}</h1><label>Name des Trainingstags<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="z. B. Arme"/></label><button className="pref-row flat-setting" onClick={()=>setSelection('weekday')}>Wochentag <strong>{draft.day||'Flexibel'} <ChevronRight size={16}/></strong></button></div>:<><h1>{activeWorkout?<time>{formatTime(workoutTime)}</time>:plan.name}</h1><p>{activeWorkout&&plan.name+' · '}{completed} / {required.length} Pflichtübungen</p></>}</header>
        <div className="workout-rows" ref={workoutRows} onScroll={event=>{workoutScroll.current={planId:active,top:event.currentTarget.scrollTop};}}>{(draft??plan).exercises.map((item,index,list)=>{
          const rows=session[item.id], done=isDone(rows,item), next=list[index+1];
          const linked=connects(item,next);
          return <React.Fragment key={item.id}><div className="workout-row" data-edit-id={item.id}>
            <div className="editor-row-actions"><button type="button" className="editor-edit-action" aria-label={item.name+' anpassen'} title="Übung anpassen"><Pencil size={18}/></button><button type="button" className="editor-replace-action" aria-label={item.name+' ersetzen'} title="Übung ersetzen"><RefreshCw size={18}/></button><button type="button" className="editor-delete-action" aria-label={item.name+' entfernen'} title="Übung entfernen"><Trash2 size={18}/></button></div>
            {draft&&<span className="workout-progress edit-progress" aria-hidden="true"><Pencil size={17}/></span>}{!draft&&<button className="workout-progress" data-current={activeWorkout&&nextExercise?.id===item.id} aria-label={item.name+' öffnen · '+(rows??[]).filter(row=>row?.done).length+' von '+setCount(rows,item)+' Sätzen'} style={{'--done':Math.round(100*(rows??[]).filter(row=>row?.done).length/Math.max(1,setCount(rows,item)))+'%'}} onClick={()=>showExercise(item.id)}>{done?'✓':''}</button>}
            <button className="row-open" onClick={()=>draft?setEditExercise(item):showExercise(item.id)}><span><strong>{exerciseDisplayName(item.name,rows?.[0]?.equipment)}</strong><small>{setCount(rows,item)} Sätze · {item.reps} Wdh. · Pause {formatTime(restSeconds(item,prefs.restSeconds))}{item.optional&&<span className="optional-tag"> · Optional</span>}</small></span><ChevronRight size={17}/></button>
          </div>{next&&<button className={'superset-link '+(linked?'linked':'')} aria-label={item.name+' und '+next.name+(linked?' Supersatz lösen':' als Supersatz verbinden')} aria-pressed={!!linked} onClick={()=>{const owner=draft??plan;const updated={...owner,exercises:list.map(ex=>ex.id===item.id?{...ex,supersetNext:linked?null:next.id}:ex)};if(draft)setDraft(updated);else setData(current=>({...current,plans:current.plans.map(value=>value.id===owner.id?updated:value)}));}}><Link2 size={20}/>{linked&&<span>Supersatz</span>}</button>}</React.Fragment>;
        })}<button className="outline full add-exercise" onClick={()=>setLibrary(true)}><Plus size={20}/> Übungen hinzufügen</button></div>
        </>}
      </>}
      {page === 'Kalender' && <CalendarView history={data.history} plans={data.plans} onPlan={open} onDeleteSession={id=>setData(current=>({...current,history:current.history.filter(item=>item.id!==id)}))} unit={prefs.unit}/>}
      {page === 'Statistik' && <Statistics history={data.history} plans={data.plans} customExercises={data.customExercises??[]} initialExercise={progressExercise} unit={prefs.unit}/>}
      {page === 'Einstellungen' && <>
        <header className="screen-title"><h1>Einstellungen</h1></header>
        <section className="sheet preferences">
          <h2>Darstellung</h2>
          <PreferenceChoice label="Farbschema" value={prefs.theme} options={[['dark','Dunkel'],['light','Hell']]} onChange={value=>setPref('theme',value)}/>
          <PreferenceChoice label="Hintergrund" value={prefs.backdrop} options={[['glow-only','Leuchten'],['dot-fade','Punktnebel']]} onChange={value=>setPref('backdrop',value)}/>
          <PreferenceChoice label="Satzpausen-Ton" value={prefs.restSound} options={ [['off','Lautlos'],['boxing','Boxglocke'],['chime','Klarer Glockenton'],['digital','Digitaler Ton'],['wood','Holzklopfen']] } onChange={value=>{setPref('restSound',value);previewRestSound(value);}}/>
          <button type="button" className="outline full" disabled={prefs.restSound==='off'} onClick={()=>previewRestSound(prefs.restSound)}>Ton abspielen</button>
        </section>
        <section className="sheet preferences"><h2>Allgemein</h2>
          <PreferenceChoice label="Sprache" value={prefs.language??'de'} options={[['de','Deutsch'],['en','English']]} displayValue={prefs.language==='en'?'English':'Deutsch'} onChange={value=>{applyLanguage(value);setPref('language',value);}}/>
          <button className="pref-row flat-setting" onClick={()=>setSelection('rest')}>Globale Satzpause <strong>{formatTime(prefs.restSeconds)} <ChevronRight size={16}/></strong></button>
          <PreferenceChoice label="Gewichtseinheit" value={prefs.unit} options={[['kg','Kilogramm (kg)'],['lb','Pfund (lb)']]} displayValue={prefs.unit} onChange={value=>setPref('unit',value)}/>
          <button className="pref-row flat-setting" onClick={()=>setArchive(true)}>Archivierte Trainingspläne <strong>{(data.archivedPlans??[]).length} <ChevronRight size={16}/></strong></button>
          <button className="pref-row flat-setting" onClick={()=>setTransfer(true)}>Import und Export <ChevronRight size={16}/></button>
          <button className="quiet" onClick={()=>setReset(true)}>Trainingsdaten zurücksetzen</button>
        </section>
        <section className="sheet preferences"><h2>Animation</h2>
          <label className="pref-row">Emojis beim Abhaken<input type="checkbox" checked={prefs.animation} onChange={e => setPref('animation', e.target.checked)}/></label>
          <div className="emoji-picker" aria-label="Deine Emojis">{prefs.symbols.map(symbol=><button type="button" key={symbol} aria-label={symbol+' entfernen'} title="Emoji entfernen" disabled={prefs.symbols.length===1} onClick={()=>setPref('symbols',prefs.symbols.filter(item=>item!==symbol))}>{symbol}<small>×</small></button>)}<button type="button" aria-label="Emoji hinzufügen" onClick={()=>setEmojiPicker(true)}><Plus size={22}/></button></div>
          {emojiPicker&&<EmojiSheet symbols={prefs.symbols} onClose={()=>setEmojiPicker(false)} onAdd={symbols=>{setPref('symbols',[...new Set([...prefs.symbols,...symbols])]);setEmojiPicker(false);}}/>}
          <button className="outline" disabled={!prefs.animation} onClick={e => fire(e.currentTarget)}>Vorschau</button>
          <div className="template-heading"><h3>Emoji-Vorlagen</h3><button className="quiet" onClick={()=>{setTemplateName('');setTemplateCreate(true);}}>Aktuelle Emojis speichern</button></div>
          <p className="template-hint">Tippe auf eine Vorlage, um ihre Emojis beim Abhaken zu verwenden.</p>
          <div className="template-list">{visibleTemplates.map(item=><div className="template-row" key={item.id} data-template-id={item.id} data-dragging={draggingTemplate===item.id} data-target={draggingTemplate&&templateTarget===item.id&&draggingTemplate!==item.id}><button className="template-apply" aria-pressed={JSON.stringify(prefs.symbols)===JSON.stringify(item.symbols)} onClick={()=>setPref('symbols',item.symbols)}><span aria-hidden="true">{item.symbols[0]}</span><strong>{item.name}</strong></button><button className="template-grip" aria-label={item.name+' verschieben'} title="Ziehen oder mit Pfeiltasten verschieben" onPointerDown={event=>{templateDrag.current=item.id;setDraggingTemplate(item.id);event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(templateDrag.current)setTemplateTarget(document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-template-id]')?.dataset.templateId??null);}} onPointerUp={event=>{const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-template-id]')?.dataset.templateId;moveTemplate(item.id,target);templateDrag.current=null;setDraggingTemplate(null);setTemplateTarget(null);}} onPointerCancel={()=>{templateDrag.current=null;setDraggingTemplate(null);setTemplateTarget(null);}} onKeyDown={event=>{const index=visibleTemplates.findIndex(value=>value.id===item.id);if(event.key==='ArrowUp'&&index>0){event.preventDefault();moveTemplate(item.id,visibleTemplates[index-1].id);}if(event.key==='ArrowDown'&&index<visibleTemplates.length-1){event.preventDefault();moveTemplate(item.id,visibleTemplates[index+1].id);}}}>⠿</button><button className="template-delete" aria-label={item.name+' löschen'} onClick={()=>setTemplateDelete(item)}><Trash2 size={17}/></button></div>)}</div>
          {(prefs.hiddenTemplates??[]).length>0&&<button className="quiet" onClick={()=>setPref('hiddenTemplates',[])}>Standardvorlagen wiederherstellen</button>}
        </section>
        <AccountSettings account={account} openProfile={()=>setProfileOpen(true)}/>
      </>}
      {page==='Training'&&activeWorkout&&!draft&&<RestBar sound={prefs.restSound} remaining={restRemaining} duration={clock.restDuration} until={clock.restUntil} paused={!!clock.restPaused} onToggle={clock.restPaused?resumeRest:pauseRest} onReduce={reduceRest} onSkip={exercise?clearRest:()=>{clearRest();if(nextExercise)showExercise(nextExercise.id);}} next={!exercise&&nextExercise?.name} label={!exercise&&nextExercise?.name} actionLabel={exercise?'Überspringen':nextExercise?'Nächstes':'Überspringen'}/>}
    </main>
    {wizard&&<PlanWizard onClose={()=>setWizard(false)} onManual={()=>{setWizard(false);go('Training');setDraft({id:crypto.randomUUID(),name:'',day:'',detail:'',exercises:[]});}} onSave={plans=>{setWizard(false);if(data.plans.length)setReplacement(plans);else setData(current=>({...current,plans}));}}/>}
    {selection==='weekday'&&draft&&<ChoiceSheet title="Wochentag" value={draft.day} options={ [['','Flexibel'],...weekDays.map(day=>[day,day])] } onSave={day=>{setDraft({...draft,day});setSelection(null);}} onClose={()=>setSelection(null)}/>}{selection==='plan-weekday'&&planSettings&&<ChoiceSheet title="Wochentag" value={planSettings.day} options={ [['','Flexibel'],...weekDays.map(day=>[day,day])] } onSave={day=>{setPlanSettings({...planSettings,day});setSelection(null);}} onClose={()=>setSelection(null)}/>}
    {templateCreate&&<BottomSheet title="Emoji-Vorlage speichern" onClose={()=>setTemplateCreate(false)}><label className="template-name">Name der Vorlage<input value={templateName} maxLength={40} autoFocus onChange={event=>setTemplateName(event.target.value)} placeholder="Meine Vorlage"/></label><p>Diese Emojis werden gespeichert: {prefs.symbols.join(' ')}</p><button className="primary full" disabled={!templateName.trim()} onClick={()=>{const item={id:crypto.randomUUID(),name:templateName.trim(),symbols:[...prefs.symbols]};setPref('customTemplates',[...(prefs.customTemplates??[]),item]);setTemplateCreate(false);}}>Vorlage speichern</button></BottomSheet>}
    {workoutTemplateOpen&&plan&&!activeWorkout&&<BottomSheet title="Trainingsvorlagen" onClose={()=>setWorkoutTemplateOpen(false)}><p>Die Vorlage speichert Übungen und Reihenfolge. Satzanzahl und Gewichte bleiben bei den einzelnen Übungen.</p><label className="template-name">Name der Vorlage<input value={workoutTemplateName} maxLength={60} autoFocus onChange={event=>setWorkoutTemplateName(event.target.value)} placeholder="z. B. Unterkörper A"/></label><button className="primary full" disabled={!workoutTemplateName.trim()||!plan.exercises.length} onClick={saveExerciseOrderTemplate}>Aktuelle Reihenfolge speichern</button>{exerciseTemplates.length>0&&<div className="workout-template-list">{exerciseTemplates.map(template=><div className="workout-template-row" key={template.id}><button className="outline" onClick={()=>applyExerciseOrderTemplate(template)}><Layers size={17}/><span><strong>{template.name}</strong><small>{(template.exercises??[]).length} Übungen</small></span></button><button className="template-delete" aria-label={template.name+' löschen'} onClick={()=>setData(current=>({...current,exerciseOrderTemplates:(current.exerciseOrderTemplates??[]).filter(item=>item.id!==template.id)}))}><Trash2 size={17}/></button></div>)}</div>}</BottomSheet>}
    {templateDelete&&<BottomSheet title="Vorlage löschen?" onClose={()=>setTemplateDelete(null)}><p>„{templateDelete.name}“ aus der Vorlagenliste entfernen? Deine aktuell ausgewählten Emojis bleiben erhalten.</p><button className="danger full" onClick={()=>{if(animationTemplates.some(item=>item.id===templateDelete.id))setPref('hiddenTemplates',[...(prefs.hiddenTemplates??[]),templateDelete.id]);else setPref('customTemplates',(prefs.customTemplates??[]).filter(item=>item.id!==templateDelete.id));setTemplateDelete(null);}}>Vorlage löschen</button></BottomSheet>}
    {selection==='rest'&&<NumberSheet title="Globale Satzpause" unit="Sek." value={prefs.restSeconds} step={15} onSave={value=>{setPref('restSeconds',value);setSelection(null);}} onClose={()=>setSelection(null)}/>}
    {confirmFinish==='choose'&&<BottomSheet title="Training abschließen" onClose={()=>setConfirmFinish(false)}><p>{setsDone?'Möchtest du die Einheit eintragen oder verwerfen?':'Du hast noch keine Sätze abgehakt. Du kannst die Trainingszeit trotzdem eintragen.'}</p><button className="outline full" onClick={()=>setConfirmFinish('discard')}>Einheit verwerfen</button><button className="primary full" onClick={finish}>Einheit eintragen</button></BottomSheet>}
    {confirmFinish==='discard'&&<BottomSheet title="Einheit verwerfen?" onClose={()=>setConfirmFinish(false)}><p>Die Eingaben und die Dauer dieser Einheit werden verworfen. Dein Trainingsplan bleibt erhalten.</p><button className="danger full" onClick={clearSession}>Ja, Einheit verwerfen</button><button className="quiet full" onClick={()=>setConfirmFinish(false)}>Zurück</button></BottomSheet>}
    {planSettings&&plan&&<BottomSheet title="Training bearbeiten" onClose={()=>setPlanSettings(null)}><label className="plan-settings-name">Name des Trainingstags<input value={planSettings.name} maxLength={60} onChange={event=>setPlanSettings({...planSettings,name:event.target.value})}/></label><button className="pref-row flat-setting" onClick={()=>setSelection('plan-weekday')}>Wochentag <strong>{planSettings.day||'Flexibel'} <ChevronRight size={16}/></strong></button><button className="primary full" disabled={!planSettings.name.trim()} onClick={()=>{const updated={...plan,name:planSettings.name.trim(),day:planSettings.day};setData(current=>({...current,plans:current.plans.map(item=>item.id===updated.id?updated:item)}));setPlanSettings(null);}}>Änderungen speichern</button><button className="danger full" onClick={()=>{setPlanSettings(null);setRemovePlan(true);}}><Trash2 size={18}/> Trainingstag löschen</button></BottomSheet>}
    {removePlan&&<BottomSheet title="Trainingstag löschen?" onClose={()=>setRemovePlan(false)}><p>Der Trainingstag und seine laufende Einheit werden entfernt. Frühere Einträge bleiben im Verlauf.</p><button className="danger full" onClick={deletePlan}>Trainingstag löschen</button></BottomSheet>}
    {transfer&&<TransferSheet plans={data.plans} data={data} onClose={()=>setTransfer(false)} onRestore={backup=>{setData(backup);setTransfer(false);setPage('Dashboard');setActive(null);setDraft(null);setExercise(null);}} onImport={plans=>{setData(current=>({...current,plans:[...current.plans,...plans]}));setTransfer(false);go('Dashboard');}}/>}
    {replacement&&<BottomSheet title="Bisherigen Plan ersetzen?" onClose={()=>setReplacement(null)}><p>Archiviere oder lösche deine bisherigen Trainingstage, bevor du den neuen Wochenplan übernimmst. Gespeicherte Einheiten bleiben im Verlauf.</p><button className="primary full" onClick={()=>replacePlans('archive')}>Bisherigen Plan archivieren</button><button className="danger full" onClick={()=>replacePlans('delete')}>Bisherigen Plan löschen</button><button className="quiet full" onClick={()=>setReplacement(null)}>Abbrechen</button></BottomSheet>}
    {archive&&<BottomSheet title="Archivierte Trainingspläne" onClose={()=>setArchive(false)}>{(data.archivedPlans??[]).length?(data.archivedPlans??[]).map(plan=><div className="archive-row" key={plan.id}><span>{plan.name}</span><button className="quiet" onClick={()=>setData(current=>({...current,plans:[...current.plans,plan],archivedPlans:current.archivedPlans.filter(item=>item.id!==plan.id)}))}>Wiederherstellen</button><button className="quiet delete-plan" onClick={()=>setArchiveDelete(plan)}>Löschen</button></div>):<p>Das Archiv ist leer.</p>}</BottomSheet>}
    {archiveDelete&&<BottomSheet title="Archivierten Plan löschen?" onClose={()=>setArchiveDelete(null)}><p>{archiveDelete.name} wird dauerhaft aus dem Archiv entfernt. Gespeicherte Trainingseinheiten bleiben erhalten.</p><button className="danger full" onClick={()=>{setData(current=>({...current,archivedPlans:(current.archivedPlans??[]).filter(item=>item.id!==archiveDelete.id)}));setArchiveDelete(null);}}>Plan löschen</button></BottomSheet>}
    {reset&&<BottomSheet title="Trainingsdaten zurücksetzen" onClose={()=>setReset(false)}><p>Trainingspläne, laufende Einheiten und der Verlauf werden auf diesem Gerät gelöscht. Farbschema, Emojis, Widgets und die Übungsbibliothek bleiben erhalten.</p><button className="primary full" onClick={()=>{setData(current=>({...current,plans:[],archivedPlans:[],sessions:{},history:[],clocks:{},active:null}));setReset(false);go('Dashboard');}}>Trainingsdaten löschen</button></BottomSheet>}

    {profileOpen&&<ProfilePopup profile={data.profile??{}} account={account}
      onClose={()=>setProfileOpen(false)}
      onSettings={()=>{setProfileOpen(false);go('Einstellungen');}}
      onSave={profile=>setData(current=>({...current,profile}))}/>}
    <UsernameSetup account={account}/>
    {page!=='Training'&&<nav className="tabbar glass-dock" aria-label="Hauptnavigation" data-dragging={dockOffset!==null} style={{'--dock-slot':dockOffset??dockIndex,'--dock-count':nav.length}}
      onPointerDown={event=>{
        if(!event.isPrimary||event.button!==0)return;
        dockGesture.current={x:event.clientX,y:event.clientY,id:event.pointerId,dragged:false};
      }}
      onPointerMove={event=>{
        const gesture=dockGesture.current;
        if(!gesture||gesture.id!==event.pointerId)return;
        if(!gesture.dragged&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<9)return;
        if(!gesture.dragged)event.currentTarget.setPointerCapture(event.pointerId);
        gesture.dragged=true;
        const buttons=event.currentTarget.querySelectorAll('[data-dock-tab]');
        const first=buttons[0].getBoundingClientRect();
        const last=buttons[buttons.length-1].getBoundingClientRect();
        const vertical=last.top>first.top+10;
        const ratio=vertical?(event.clientY-first.top-first.height/2)/(last.top-first.top):(event.clientX-first.left-first.width/2)/(last.left-first.left);
        setDockOffset(Math.max(0,Math.min(buttons.length-1,ratio*(buttons.length-1))));
      }}
      onPointerUp={event=>{
        const gesture=dockGesture.current;
        if(!gesture||gesture.id!==event.pointerId)return;
        const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dock-tab]');
        if(gesture.dragged&&target)go(target.dataset.dockTab);
        dockGesture.current=null;
        setDockOffset(null);
      }}
      onPointerCancel={()=>{dockGesture.current=null;setDockOffset(null);}}
      onContextMenu={event=>event.preventDefault()}><span className="dock-lens" aria-hidden="true"/>{nav.map(([title, Icon]) => <button key={title} data-dock-tab={title} aria-label={title==='Dashboard'?'Workouts':title} title={title==='Dashboard'?'Workouts':title} aria-current={page===title?'page':undefined} onClick={()=>go(title)}><Icon size={23}/></button>)}</nav>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);

if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline-Cache:',error));
}
