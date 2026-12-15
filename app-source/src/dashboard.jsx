import { Avatar } from './profile';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Settings, GripVertical } from 'lucide-react';
import { BottomSheet } from './sheet';
import { CalendarView } from './activity';
import { currentLocale } from './i18n';

const definitions = {
  heat:{title:'Trainingsaktivität',size:'wide'},
  plans:{title:'Schnellstart',size:'wide'},
  recovery:{title:'Regeneration',size:'wide'},
  streak:{title:'Aktuelle Streak',size:'small'},
  week:{title:'Diese Woche',size:'small'},
  last:{title:'Letztes Training',size:'small'},
  work:{title:'Arbeitssätze · Woche',size:'small'},
  calendar:{title:'Kalender',size:'large'},
};
const sizes = {small:'Klein · Quadrat',wide:'Breit · Rechteck',large:'Groß · Quadrat'};
const allowedSizes={heat:['wide'],plans:['wide','large'],recovery:['wide','large'],streak:['small'],week:['small'],last:['small','wide'],work:['small'],calendar:['large']};
export const localDay = date => [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
const dayAt = (date, offset) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset);
const monday = date => dayAt(date,-(date.getDay()+6)%7);
const normalize = name => name.trim().toLocaleLowerCase('de');
const hours = ms => Math.ceil(ms/60000);
const timeLeft = ms => `${Math.floor(hours(ms)/60)} h ${String(hours(ms)%60).padStart(2,'0')} min`;

function Heatmap({history, size, reveal, now}) {
  const dateLabel = new Intl.DateTimeFormat(currentLocale(),{dateStyle:'medium'});
  const count = 21;
  const start = dayAt(monday(now),-7*(count-1));
  const today = localDay(now);
  const daily = new Map();
  for(const entry of history){const k=localDay(new Date(entry.at));daily.set(k,(daily.get(k)||0)+1);}
  const [picked,setPicked] = useState(null);
  return <div className="heat-widget">
    <div className="heat-grid" style={{'--weeks':count}}>
      
      {Array.from({length:count},(_,i)=>{
        const first=dayAt(start,i*7);
        return <div className="heat-column" key={localDay(first)}>
          {Array.from({length:7},(_,j)=>{
            const date=dayAt(first,j),key=localDay(date),n=daily.get(key)||0;
            const popping=reveal===key;
            const label=`${dateLabel.format(date)} · ${n} ${n===1?'Training':'Trainings'}`;
            return +date>+now?<i key={key} className="heat-future"/>:<button key={key} type="button" className={'heat-cell '+(popping?'heat-reveal':'')} data-level={Math.min(3,n)} aria-label={label} aria-current={key===today?'date':undefined} title={label} onClick={()=>setPicked(label)}>{popping&&<span aria-hidden="true">🦄</span>}</button>;
          })}
        </div>;
      })}
    </div>
    {picked&&<p className="heat-caption" aria-live="polite">{picked}</p>}
  </div>;
}

function Recovery({history,plans,now,onPlan}) {
  const latest = new Map();
  for(const entry of history)for(const exercise of entry.exercises){
    if(!exercise.rows.some(row=>row?.done&&!row.warmup))continue;
    const at=+new Date(entry.at);
    for(const key of [exercise.id,normalize(exercise.name)]) if(at>(latest.get(key)||0))latest.set(key,at);
  }
  const [expanded,setExpanded] = useState(null);
  if(!latest.size)return <p className="widget-empty">Beginnt nach einem gespeicherten Arbeitssatz.</p>;
  return <div className="recovery-list">{plans.map(plan=>{
    const tracked=plan.exercises.map(ex=>{
      const at=Math.max(latest.get(ex.id)||0,latest.get(normalize(ex.name))||0);
      return {id:ex.id,name:ex.name,left:at?at+(ex.recoveryHours ?? 48)*3600000-+now:0,tracked:!!at};
    }).filter(ex=>ex.tracked);
    if(!tracked.length)return null;
    tracked.sort((a,b)=>b.left-a.left);
    const left=tracked[0].left;
    return <div className="recovery-plan" key={plan.id}><button className="widget-action" type="button" aria-expanded={expanded===plan.id} onClick={()=>setExpanded(expanded===plan.id?null:plan.id)}><span>{plan.name}</span><strong>{left>0?timeLeft(left):'Fenster abgelaufen'}</strong></button>
      {expanded===plan.id&&<div className="recovery-detail">{tracked.map(ex=><p key={ex.id}>{ex.name}<span>{ex.left>0?timeLeft(ex.left):'Abgelaufen'}</span></p>)}<button className="outline" type="button" onClick={()=>onPlan(plan.id)}>Plan öffnen</button></div>}</div>;
  })}<small className="widget-empty">Planungswert aus der pro Übung eingestellten Pause.</small></div>;
}


function PlanStatus({plan,history,now}) {
  const logged=history.filter(entry=>entry.planId?entry.planId===plan.id:entry.name===plan.name);
  const weeks=new Set(logged.map(entry=>localDay(monday(new Date(entry.at)))));
  let week=monday(now),streak=0;
  if(!weeks.has(localDay(week)))week=dayAt(week,-7);
  while(weeks.has(localDay(week))){streak++;week=dayAt(week,-7);}
  const latest=new Map();
  for(const entry of history)for(const exercise of entry.exercises){
    if(!exercise.rows.some(row=>row?.done&&!row.warmup))continue;
    const at=+new Date(entry.at);
    for(const key of [exercise.id,normalize(exercise.name)])latest.set(key,Math.max(at,latest.get(key)||0));
  }
  const windows=plan.exercises.map(ex=>{
    const at=Math.max(latest.get(ex.id)||0,latest.get(normalize(ex.name))||0);
    const total=(ex.recoveryHours??48)*3600000;
    return {tracked:!!at,left:at?at+total-+now:0,total};
  });
  const slowest=windows.reduce((longest,item)=>item.left>longest.left?item:longest,{left:0,total:1});
  const progress=slowest.left?Math.max(0,1-slowest.left/slowest.total):1;
  return <><span className="workout-streak" aria-label={streak+' Wochen in Folge'}><strong>{streak}</strong></span>
    <span className="workout-recovery"><span>{slowest.left?timeLeft(slowest.left)+' Erholung':windows.some(item=>item.tracked)?'Erholt':'Startklar'}</span><progress aria-label="Erholungsfortschritt" value={progress} max="1"/><span className="running-track" aria-hidden="true"><i/></span></span></>;

}

const previewDetails={heat:'Trainings pro Tag',plans:'Pläne direkt öffnen',recovery:'Restzeit je Plan',streak:'Trainingstage in Folge',week:'Trainings seit Montag',last:'Zuletzt gespeicherte Einheit',work:'Arbeitssätze seit Montag',calendar:'Monat und Trainingstag'};
function WidgetPreview({type}) {
  if(type==='heat')return <span className="preview-heat" aria-hidden="true">{Array.from({length:35},(_,i)=><i key={i} style={{opacity:i%4===0?.85:i%3===0?.4:.13}}/>)}</span>;
  if(type==='calendar')return <span className="preview-number" aria-hidden="true">31<small>Kalender</small></span>;
  if(type==='plans'||type==='recovery')return <span className="preview-list" aria-hidden="true">{(type==='plans'?['Unterkörper','Oberkörper']:['Unterkörper · 18 h','Oberkörper · 6 h']).map(label=><small key={label}>{label}{type==='recovery'&&<i/>}</small>)}</span>;
  const [value,unit]={streak:['3','Tage'],week:['2','Einheiten'],last:['Ganzkörper','Mittwoch'],work:['24','Sätze']}[type];
  return <span className="preview-number" aria-hidden="true">{value}<small>{unit}</small></span>;
}

export function Dashboard({data,onWidgets,onPlan,onEditPlan,onPlans,onNew,onTransfer,onOrder,profileAvatar,onProfile,onCalendar,onStats,onDeleteSession,reveal,saved,activePlanId}) {
  const dateLabel = new Intl.DateTimeFormat(currentLocale(),{dateStyle:'medium'});
  const plans=data.plans;
  const widgets=data.widgets ?? [];
  const editing=false;
  const grid=useRef(null);
  const suppressClick=useRef(false);
  const available=[...plans.map(plan=>plan.id),...widgets.map(widget=>widget.id)];
  const order=[...new Set([...(data.dashboardOrder??[]),...available])].filter(id=>available.includes(id));
  const press=useRef(null);
  const [dragging,setDragging]=useState(null);
  const [target,setTarget]=useState(null);
  useEffect(()=>()=>clearTimeout(press.current?.timer),[]);
  const [adding,setAdding] = useState(false);
  const [addMenu,setAddMenu]=useState(false);
  const [planPanel,setPlanPanel]=useState(null);
  const selectedPlan=data.plans.find(item=>item.id===planPanel);
  const [selectedWidget,setSelectedWidget] = useState(null);
  const selectedIndex=widgets.findIndex(widget=>widget.id===selectedWidget);
  const selected=widgets[selectedIndex];
  const [type,setType] = useState('heat');
  const [size,setSize] = useState('wide');
  const [now,setNow] = useState(()=>new Date());
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),10000);return()=>clearInterval(timer);},[]);
  const doneDays=new Set(data.history.map(entry=>localDay(new Date(entry.at))));
  let streak=0, cursor=doneDays.has(localDay(now))?now:dayAt(now,-1);
  while(doneDays.has(localDay(cursor))){streak++;cursor=dayAt(cursor,-1);}
  const from=monday(now);
  const thisWeek=data.history.filter(entry=>+new Date(entry.at)>=+from && +new Date(entry.at)<=+now);
  const work=thisWeek.reduce((sum,entry)=>sum+entry.exercises.reduce((total,ex)=>total+ex.rows.filter(row=>row?.done&&!row.warmup).length,0),0);
  const movePlan=(index,delta)=>{const updated=[...plans];const next=index+delta;if(next<0||next>=updated.length)return;[updated[index],updated[next]]=[updated[next],updated[index]];onPlans(updated);};
  const move=(index,delta)=>{
    const to=index+delta;
    if(to<0||to>=widgets.length)return;
    const order=[...widgets];
    [order[index],order[to]]=[order[to],order[index]];
    onWidgets(order);
  };
  useEffect(()=>{
    const node=grid.current;
    const preventScroll=event=>{if(press.current?.ready&&event.cancelable)event.preventDefault();};
    node?.addEventListener('touchmove',preventScroll,{passive:false});
    return()=>{node?.removeEventListener('touchmove',preventScroll);clearTimeout(press.current?.timer);};
  },[]);
  const insertionAt=(x,y)=>{
    const item=document.elementFromPoint(x,y)?.closest('[data-item]');
    if(!item||!grid.current?.contains(item))return null;
    const rect=item.getBoundingClientRect();
    return {id:item.dataset.item,edge:y<rect.top+rect.height/2?'before':'after'};
  };
  const startDrag=(event,id,kind='widget')=>{
    if(!onOrder||event.button!==0||event.target.closest('button'))return;
    suppressClick.current=false;
    const gesture={id,kind,x:event.clientX,y:event.clientY,ready:false};
    gesture.timer=setTimeout(()=>{gesture.ready=true;suppressClick.current=true;setDragging(id);navigator.vibrate?.(18);},300);
    press.current=gesture;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const dragMove=event=>{
    const gesture=press.current;
    if(!gesture)return;
    if(!gesture.ready){
      if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>12)clearTimeout(gesture.timer);
      return;
    }
    const edge=event.clientY;
    if(edge<60)window.scrollBy(0,-12);
    if(edge>innerHeight-90)window.scrollBy(0,12);
    setTarget(insertionAt(event.clientX,event.clientY));
  };
  const stopDrag=(event,cancel=false)=>{
    const gesture=press.current;
    clearTimeout(gesture?.timer);
    if(gesture?.ready&&!cancel){
      const insertion=insertionAt(event.clientX,event.clientY);
      if(insertion&&insertion.id!==gesture.id){
        const result=order.filter(id=>id!==gesture.id);
        const index=result.indexOf(insertion.id);
        if(index>=0){
          result.splice(index+(insertion.edge==='after'?1:0),0,gesture.id);
          if(result.some((id,index)=>id!==order[index]))onOrder(result);
        }
      }
    }
    press.current=null;setDragging(null);setTarget(null);
  };
  const contents = {
    heat:widget=><Heatmap history={data.history} size={widget.size} reveal={reveal} now={now}/>,
    plans:()=> <div className="widget-links">{plans.map(plan=><button type="button" className="widget-action" key={plan.id} onClick={()=>onPlan(plan.id)}><span>{plan.name}<small>{plan.day||'Flexibel'}</small></span></button>)}</div>,
    recovery:()=> <Recovery history={data.history} plans={data.plans} now={now} onPlan={onPlan}/>,
    streak:()=> <><strong className="metric-number">{streak}</strong><p>{streak===1?'Tag in Folge':'Tage in Folge'}</p></>,
    week:()=> <><strong className="metric-number">{thisWeek.length}</strong><button className="text-button" onClick={onCalendar}>Kalender</button></>,
    work:()=> <><strong className="metric-number">{work}</strong><button className="text-button" onClick={onStats}>Statistik</button></>,
    last:()=> <><strong className="metric-name">{data.history[0]?.name||'–'}</strong><p>{data.history[0]?dateLabel.format(new Date(data.history[0].at)):'Kein Eintrag'}</p></>,
    calendar:()=> <CalendarView compact history={data.history} plans={data.plans} onPlan={onPlan} onDeleteSession={onDeleteSession}/>,
  };
  return <>
    <header className="screen-title title-actions dashboard-title"><h1>Dein Training</h1><div className="workout-tools"><button className="circle" aria-label="Hinzufügen" onClick={()=>setAddMenu(true)}><Plus size={23}/></button>{onProfile&&<button className="circle profile-trigger" aria-label="Profil" onClick={onProfile}><Avatar profile={profileAvatar}/></button>}</div></header>
    {saved && <p className="dash-saved" role="status">Training gespeichert</p>}
    
    <div className={'widget-grid dashboard-mixed'+(!plans.length?' dashboard-no-plans':'')} ref={grid} onClickCapture={event=>{
      if(suppressClick.current){suppressClick.current=false;event.preventDefault();event.stopPropagation();}
    }}>
    <section className="dashboard-plans">
    {!plans.length&&<div className="dashboard-empty"><h3>Dein erster Trainingsplan</h3><p>Erstelle einen Plan passend zu deinem Ziel oder importiere einen vorhandenen Plan.</p><div><button className="primary" onClick={onNew}>Plan erstellen</button><button className="outline" onClick={onTransfer}>Plan importieren</button></div></div>}
    {plans.map((plan,index)=><div className={'plan-panel plan-'+(plan.panelSize??'wide')} key={plan.id} data-item={plan.id} style={{order:order.indexOf(plan.id)}} onPointerDown={event=>startDrag(event,plan.id)} onPointerMove={dragMove} onPointerUp={stopDrag} onPointerCancel={event=>stopDrag(event,true)} onContextMenu={event=>event.preventDefault()} data-plan={plan.id} data-active={activePlanId===plan.id} data-dragging={dragging===plan.id} data-insertion={target?.id===plan.id&&dragging!==plan.id?target.edge:undefined}><button className="plan-entry" onClick={()=>onPlan(plan.id)}><span><strong>{plan.name}</strong><small>{plan.day||'Flexibel'} · {plan.exercises.length} Übungen</small></span><PlanStatus plan={plan} history={data.history} now={now}/></button>{editing&&<div className="plan-order"><button className="quiet" aria-label={plan.name+' Panel anpassen'} onClick={()=>setPlanPanel(plan.id)}>···</button><button className="widget-drag" aria-label={plan.name+' ziehen'} onContextMenu={event=>event.preventDefault()} onPointerDown={event=>startDrag(event,plan.id,'plan')} onPointerMove={dragMove} onPointerUp={stopDrag} onPointerCancel={event=>stopDrag(event,true)}><GripVertical size={18}/></button><button className="quiet" aria-label={plan.name+' nach oben'} disabled={!index} onClick={()=>movePlan(index,-1)}><ArrowUp size={16}/></button><button className="quiet" aria-label={plan.name+' nach unten'} disabled={index===plans.length-1} onClick={()=>movePlan(index,1)}><ArrowDown size={16}/></button></div>}</div>)}</section>
    <section className="dashboard-widgets" aria-label="Widgets">
    <div className={'widget-grid '+(editing?'arranging':'')}>{widgets.map((widget,index)=>{
      const def=definitions[widget.type];

      const displaySize=allowedSizes[widget.type].includes(widget.size)?widget.size:definitions[widget.type].size;
      return <section className={'widget widget-'+displaySize+' widget-'+widget.type} key={widget.id} data-item={widget.id} style={{order:order.indexOf(widget.id)}} onPointerDown={event=>startDrag(event,widget.id)} onPointerMove={dragMove} onPointerUp={stopDrag} onPointerCancel={event=>stopDrag(event,true)} onContextMenu={event=>event.preventDefault()} data-widget={widget.id} data-dragging={dragging===widget.id} data-insertion={target?.id===widget.id&&dragging!==widget.id?target.edge:undefined}>
        <header><h2>{def.title}</h2><div className="widget-actions">{editing&&<button className="widget-drag" aria-label={def.title+' ziehen'} onContextMenu={event=>event.preventDefault()} onPointerDown={event=>startDrag(event,widget.id)} onPointerMove={dragMove} onPointerUp={stopDrag} onPointerCancel={event=>stopDrag(event,true)}><GripVertical size={18}/></button>}<button className="widget-edit-link" aria-label={def.title+' anpassen'} onClick={()=>setSelectedWidget(widget.id)}>···</button></div></header>
        <div className="widget-body">{contents[widget.type]({...widget,size:displaySize})}</div>
      </section>;
    })}</div></section></div>
    {selected&&<BottomSheet title={definitions[selected.type].title} onClose={()=>setSelectedWidget(null)}>
      {allowedSizes[selected.type].length>1&&<label className="pref-row">Größe<select value={allowedSizes[selected.type].includes(selected.size)?selected.size:definitions[selected.type].size} onChange={event=>onWidgets(widgets.map(item=>item.id===selected.id?{...item,size:event.target.value}:item))}>{allowedSizes[selected.type].map(id=><option key={id} value={id}>{sizes[id]}</option>)}</select></label>}
      <p>Position {selectedIndex+1} von {widgets.length}</p>
      <div className="widget-position"><button className="outline" disabled={!selectedIndex} onClick={()=>move(selectedIndex,-1)}>Nach vorne</button><button className="outline" disabled={selectedIndex===widgets.length-1} onClick={()=>move(selectedIndex,1)}>Nach hinten</button></div>
      <button className="danger" onClick={()=>{onWidgets(widgets.filter(item=>item.id!==selected.id));setSelectedWidget(null);}}>Widget entfernen</button>
    </BottomSheet>}
    {selectedPlan&&<BottomSheet title={selectedPlan.name} onClose={()=>setPlanPanel(null)}>
      <div className="stat-options">{Object.entries(sizes).map(([id,label])=><button key={id} aria-pressed={(selectedPlan.panelSize??'wide')===id} onClick={()=>onPlans(plans.map(item=>item.id===selectedPlan.id?{...item,panelSize:id}:item))}>{label}</button>)}</div>
      <button className="outline" onClick={()=>{setPlanPanel(null);onEditPlan(selectedPlan);}}>Trainingstag bearbeiten</button>
    </BottomSheet>}
    {addMenu&&<BottomSheet title="Hinzufügen" onClose={()=>setAddMenu(false)}><div className="wizard-options"><button className="outline" onClick={()=>{setAddMenu(false);onNew();}}>Training hinzufügen</button><button className="outline" onClick={()=>{setAddMenu(false);setAdding(true);}}>Widget hinzufügen</button><button className="outline" onClick={()=>{setAddMenu(false);onTransfer();}}>Trainingspläne importieren</button></div></BottomSheet>}
    {adding&&<BottomSheet title="Widget hinzufügen" onClose={()=>setAdding(false)}>
      <div className="widget-options">{Object.entries(definitions).map(([id,def])=>{return <button className="outline" key={id} type="button" aria-pressed={type===id} onClick={()=>{setType(id);setSize(def.size);}}><WidgetPreview type={id}/><span>{def.title}<small className="preview-detail">{previewDetails[id]}</small></span></button>;})}</div>
      {allowedSizes[type].length>1&&<label className="pref-row">Größe<select value={size} onChange={e=>setSize(e.target.value)}>{allowedSizes[type].map(id=><option key={id} value={id}>{sizes[id]}</option>)}</select></label>}
      <button className="primary full" onClick={()=>{onWidgets([...widgets,{id:crypto.randomUUID(),type,size}]);setAdding(false);}}>Hinzufügen</button>
    </BottomSheet>}
  </>;
}
