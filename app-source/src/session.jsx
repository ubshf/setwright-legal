import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Info,Plus,Trash2,Zap} from 'lucide-react';
import {BottomSheet,NumberSheet} from './sheet';
import {formatTime} from './timers';
import {currentLocale} from './i18n';
import {exerciseDisplayName} from './training-metrics';
const pounds=2.2046226218;

export function CheckButton({checked,title,onClick,warmup=false,dropSet=false}){
  return <button type="button" className={'tick '+(checked?'checked ':'')+(warmup?'warmup-mark':'')+(dropSet?' drop-set-mark':'')} aria-label={title} aria-pressed={checked} onClick={onClick}>{warmup?<Zap size={20}/>:dropSet?'↘':checked?<Check size={21}/>:null}</button>;
}
export const setCount=(rows,ex)=>rows==null?ex.sets:rows.length;
export const isDone=(rows,ex)=>setCount(rows,ex)>0&&Array.from({length:setCount(rows,ex)},(_,i)=>rows?.[i]?.done).every(Boolean);
const plannedReps=value=>{const match=String(value??'').match(/(\d+)(?:[–-](\d+))?/);return match?Math.round((Number(match[1])+Number(match[2]??match[1]))/2):'';};

export function SetScreen({ex,rows,onRows,userNote='',onNote,onCelebrate,pauseSeconds,onSetDone,unit,onProgress,onFinish,onBack,onNavigateExercise,exerciseList=[],elapsed}){
  const format=new Intl.NumberFormat(currentLocale(),{maximumFractionDigits:2});
  const [editing,setEditing]=useState(null);
  const [actions,setActions]=useState(null);
  const [extra,setExtra]=useState(null);
  const [extraMode,setExtraMode]=useState('none');
  const [extraAmount,setExtraAmount]=useState('');
  const [equipmentOpen,setEquipmentOpen]=useState(false);
  const [customEquipment,setCustomEquipment]=useState('');
  const [info,setInfo]=useState(false);
  const drag=useRef(null);
  const ignoreClick=useRef(false);
  const [swiped,setSwiped]=useState(null);
  const gesture=useRef(null);
  const scrollContent=useRef(null);
  const noteInput=useRef(null);
  const [pull,setPull]=useState(null);
  useEffect(()=>{const input=noteInput.current;if(input){input.style.height='auto';input.style.height=`${input.scrollHeight}px`;}},[userNote]);
  const exerciseIndex=exerciseList.findIndex(item=>item.id===ex.id);
  const startSwipe=y=>{gesture.current={start:y,last:y,target:null,readyAt:0,ready:false,timer:null,maxDistance:0,maxDelta:0,cancelled:false};};
  const moveSwipe=event=>{
    if(event.pointerType==='touch')return;
    const state=gesture.current;if(!state)return;
    const delta=state.start-event.clientY,distance=Math.abs(delta);
    if(state.cancelled)return;
    if(state.maxDistance>=44&&(Math.sign(delta)!==Math.sign(state.maxDelta)||distance<state.maxDistance-24)){clearTimeout(state.timer);state.cancelled=true;state.ready=false;setPull(null);return;}
    if(distance>state.maxDistance){state.maxDistance=distance;state.maxDelta=delta;}
    const direction=delta>0?1:-1,target=exerciseList[exerciseIndex+direction]??null;
    if(!target){clearTimeout(state.timer);state.target=null;state.readyAt=0;state.ready=false;setPull(null);return;}
    if(state.target&&state.target.id!==target.id){clearTimeout(state.timer);state.readyAt=0;state.ready=false;}
    state.target=target;
    if(distance>44&&!state.readyAt){state.readyAt=Date.now();state.timer=setTimeout(()=>{if(gesture.current===state){state.ready=true;navigator.vibrate?.(12);setPull({name:target.name,direction,progress:1,ready:true});}},110);}
    if(distance<=44&&state.readyAt){clearTimeout(state.timer);state.readyAt=0;state.ready=false;}
    setPull(distance>44?{name:target.name,direction,progress:Math.min(1,(distance-44)/48),ready:state.ready}:null);
  };
  const endSwipe=(event,cancel=false)=>{if(event.pointerType==='touch')return;const state=gesture.current;if(!state)return;clearTimeout(state.timer);const delta=state.start-event.clientY,target=!cancel&&!state.cancelled&&state.ready&&Math.abs(delta)>=68&&state.target;gesture.current=null;setPull(null);if(target)onNavigateExercise?.(target.id);};
  useEffect(()=>{const node=scrollContent.current;if(!node)return;
    const start=event=>{if(event.touches.length===1){startSwipe(event.touches[0].clientY);gesture.current.noteInput=!!event.target.closest('.exercise-note');}};
    const move=event=>{const state=gesture.current;if(!state||event.touches.length!==1)return;const y=event.touches[0].clientY;if(state.noteInput){const delta=state.last-y,canScroll=delta>0?node.scrollTop<node.scrollHeight-node.clientHeight-1:node.scrollTop>1;if(canScroll){event.preventDefault();node.scrollTop+=delta;state.last=y;state.start=y;state.noteBoundary=false;clearTimeout(state.timer);state.readyAt=0;state.ready=false;state.maxDistance=0;setPull(null);return;}event.preventDefault();if(!state.noteBoundary){state.noteBoundary=true;state.start=y;state.last=y;return;}state.last=y;moveSwipe({clientY:y});return;}if(Math.abs(state.start-y)>44||state.maxDistance>=44){event.preventDefault();moveSwipe({clientY:y});}else{node.scrollTop+=state.last-y;state.last=y;}};
    const end=event=>{if(gesture.current)endSwipe({clientY:event.changedTouches[0]?.clientY??gesture.current.start});};
    const cancel=event=>{if(gesture.current)endSwipe({clientY:event.changedTouches[0]?.clientY??gesture.current.start},true);};
    node.addEventListener('touchstart',start,{passive:true});node.addEventListener('touchmove',move,{passive:false});node.addEventListener('touchend',end,{passive:true});node.addEventListener('touchcancel',cancel,{passive:true});
    return()=>{node.removeEventListener('touchstart',start);node.removeEventListener('touchmove',move);node.removeEventListener('touchend',end);node.removeEventListener('touchcancel',cancel);};
  },[exerciseIndex,exerciseList,onNavigateExercise]);
  const items=Array.from({length:setCount(rows,ex)},(_,i)=>{const {done,warmup,dropSet,_key,...defaults}=ex.lastValues?.[i]??{};return {reps:plannedReps(ex.reps),...defaults,...rows?.[i],_key:rows?.[i]?._key??`set-${i}`};});
  const update=(i,change)=>onRows(items.map((row,index)=>index===i?{...row,...change}:row));
  const remove=i=>{let end=i+1;if(!items[i]?.dropSet)while(items[end]?.dropSet)end++;onRows([...items.slice(0,i),...items.slice(end)]);setSwiped(null);setActions(null);};
  const toggleDropSet=i=>{let source=i;while(items[source+1]?.dropSet)source++;const row=items[source];const half=value=>value===''||value==null?value:Number((Number(value)*.5).toFixed(2));const child={...row,_key:`drop-${Date.now()}-${Math.random().toString(36).slice(2)}`,kg:half(row.kg),extraKg:half(row.extraKg),extraPlates:0,done:false,warmup:false,dropSet:true};onRows([...items.slice(0,source+1),child,...items.slice(source+1)]);setActions(null);};
  const shown=kg=>kg===''||kg==null?'':Number((Number(kg)*(unit==='lb'?pounds:1)).toFixed(2));
  const setEquipment=equipment=>{onRows(items.map(row=>({...row,equipment})));setEquipmentOpen(false);};
  return <>
    <div className="exercise-swipe-surface"><div className="exercise-static-header"><div className="backline"><button className="circle" aria-label="Zur Trainingsübersicht" onClick={onBack}><ArrowLeft size={22}/></button><div className="workout-tools"><button className="circle" aria-label="Übungsinfo" onClick={()=>setInfo(true)}><Info size={20}/></button></div></div></div>
    <div ref={scrollContent} className="exercise-scroll-content" onPointerDown={event=>{if(event.pointerType!=='mouse'&&event.pointerType!=='touch'&&!event.target.closest('.exercise-note'))startSwipe(event.clientY);}} onPointerMove={moveSwipe} onPointerUp={endSwipe} onPointerCancel={event=>endSwipe(event,true)}><div className={'exercise-scroll-moving'+(pull?' is-pulling':'')} style={pull?{'--pull-shift':`${(pull.direction>0?-1:1)*9*pull.progress}px`}:undefined}>
    <header className="screen-title"><h1>{exerciseDisplayName(ex.name,items[0]?.equipment)}</h1><p>{ex.reps} Wdh. · Satzpause {formatTime(pauseSeconds)}{elapsed!=null&&' · '+formatTime(elapsed)}</p></header>
    <div className="sets">
      {items.map((row,i)=><div className={'swipe-set '+(row.dropSet||items[i+1]?.dropSet?'drop-group '+(row.dropSet?'drop-child'+(items[i+1]?.dropSet?' drop-middle':' drop-tail'):'drop-parent'):'')} key={row._key}>
        {swiped===i&&<button className="swipe-trash" aria-label={`Satz ${i+1} entfernen`} onClick={()=>remove(i)}><Trash2 size={20}/></button>}
        <div className={'setline session-set '+(swiped===i?'swiped':'')} data-extra={row.extraPlates?`+ ${format.format(row.extraPlates)} ${row.extraPlates===1?'Scheibe':'Scheiben'} · Gewicht unbekannt`:Number(row.extraKg)>0?`+ ${format.format(shown(row.extraKg))} ${unit}`:undefined} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY};ignoreClick.current=false;}}
          onPointerUp={e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;drag.current=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){ignoreClick.current=true;setSwiped(dx<0?i:null);}}}
          onPointerCancel={()=>{drag.current=null;}} onClickCapture={e=>{if(ignoreClick.current){e.preventDefault();e.stopPropagation();ignoreClick.current=false;}}}>
          <CheckButton warmup={row.warmup} dropSet={row.dropSet} checked={!!row.done} title={`Satz ${i+1} ${row.done?'wieder öffnen':'abhaken'}`} onClick={e=>{const changed=items.map((item,index)=>index===i?{...item,done:!row.done}:item);onRows(changed);if(!row.done){onCelebrate(e.currentTarget);onSetDone(changed,i);}}}/>
          <button className="value-pad" aria-label={`Satz ${i+1} Gewicht bearbeiten`} onClick={()=>setEditing({i,field:'kg'})}>{shown(row.kg)===''?'–':format.format(shown(row.kg))} <small>{unit}</small></button>
          <button className="value-pad" aria-label={`Satz ${i+1} Wiederholungen bearbeiten`} onClick={()=>setEditing({i,field:'reps'})}>{row.reps===''||row.reps==null?'–':format.format(Number(row.reps))} <small>Wdh.</small></button>
          <button className="quiet set-more" aria-label={`Satz ${i+1} Optionen`} onClick={()=>setActions(i)}>···</button>
        </div>
      </div>)}
      <button className="outline add-set" onClick={()=>onRows([...items,{_key:`set-${Date.now()}-${Math.random().toString(36).slice(2)}`}])}><Plus size={19}/> Satz hinzufügen</button>
      <div className={'exercise-swipe-target inline-hint'+(pull?' is-visible':'')} data-direction={pull?.direction===1?'next':'previous'} aria-hidden="true"><strong>{pull?.name??''}</strong><span>{pull?.direction===1?'↑':'↓'}</span></div>
      <label className="exercise-note"><span>Notizen</span><textarea ref={noteInput} value={userNote} onChange={event=>onNote?.(event.target.value)} placeholder="Notiz zu dieser Übung …" aria-label={`Notiz zu ${ex.name}`} rows={1} maxLength={4000}/></label>
    </div></div></div></div>
    {editing&&<NumberSheet title={editing.field==='kg'?'Gewicht':'Wiederholungen'} compact wheelOnly value={editing.field==='kg'?shown(items[editing.i].kg):items[editing.i].reps} step={.5} max={editing.field==='kg'?3000:999} decimal clear replaceOnFirstInput onClose={()=>setEditing(null)} onChange={value=>update(editing.i,{[editing.field]:editing.field==='kg'&&value!==''?Number((value/(unit==='lb'?pounds:1)).toFixed(8)):value})}/>}
    {actions!==null&&<BottomSheet title="Satzoptionen" onClose={()=>setActions(null)}>{!items[actions].dropSet&&!items[actions].warmup&&<button className="outline" onClick={()=>{update(actions,{warmup:true,dropSet:false});setActions(null);}}>Als Aufwärmsatz markieren</button>}<button className="outline" onClick={()=>toggleDropSet(actions)}>{items[actions].dropSet?'Weiteren Drop-Satz hinzufügen':'Drop-Satz hinzufügen'}</button><button className="outline" onClick={()=>{const row=items[actions];setExtraMode(row.extraPlates?'plates':'kg');setExtraAmount(row.extraPlates?String(row.extraPlates):Number(row.extraKg)>0?String(shown(row.extraKg)):'');setExtra(actions);setActions(null);}}>Zusatzgewicht</button><button className="danger" onClick={()=>remove(actions)}>Satz entfernen</button></BottomSheet>}
    {extra!==null&&<NumberSheet title="Zusatzgewicht" autoSave wheelOnly value={extraMode==='kg'?shown(items[extra]?.extraKg)||'':items[extra]?.extraPlates||''} step={extraMode==='kg'?.5:1} max={extraMode==='kg'?3000:100} decimal clear replaceOnFirstInput tabs={[["kg",`Zusätzliche ${unit}`],["plates","Scheiben · Gewicht unbekannt"]]} activeTab={extraMode} getTabValue={mode=>mode==='kg'?shown(items[extra]?.extraKg)||'':items[extra]?.extraPlates||''} onTab={setExtraMode} onClose={()=>setExtra(null)} onChange={value=>{setExtraAmount(String(value));const amount=Number(value)||0;if(amount>0)update(extra,{extraKg:extraMode==='kg'?Number((amount/(unit==='lb'?pounds:1)).toFixed(8)):0,extraPlates:extraMode==='plates'?amount:0});}} onRemove={()=>{update(extra,{extraKg:0,extraPlates:0});setExtra(null);}}/>}
    {equipmentOpen&&<BottomSheet title="Equipment" onClose={()=>setEquipmentOpen(false)}><div className="felix-equipment-list">{['Keines','Langhantel','Kurzhantel','Kettlebell','Smith','Maschine','Kabelzug'].map(value=><button className="outline" key={value} onClick={()=>setEquipment(value==='Keines'?'':value)}>{value}</button>)}</div><input className="felix-number-input" value={customEquipment} maxLength={40} onChange={event=>setCustomEquipment(event.target.value)} placeholder="Anderes Equipment oder Griff"/><button className="primary full" disabled={!customEquipment.trim()} onClick={()=>setEquipment(customEquipment.trim())}>Übernehmen</button></BottomSheet>}
    {info&&<BottomSheet title={ex.name} onClose={()=>setInfo(false)}><p>{ex.sets} Sätze · {ex.reps} Wdh. · {formatTime(pauseSeconds)} Satzpause</p><p translate={ex.note&&!window.SetwrightI18n.isStandardNote(ex.note)?'no':undefined}>{ex.note||'Wähle Gewicht und Wiederholungen und hake jeden absolvierten Satz ab.'}</p><button className="outline" onClick={()=>{setInfo(false);setCustomEquipment(items[0]?.equipment||'');setEquipmentOpen(true);}}>Equipment wählen</button><button className="outline" onClick={onProgress}>Fortschritt ansehen <ArrowRight size={17}/></button></BottomSheet>}
  </>;
}
