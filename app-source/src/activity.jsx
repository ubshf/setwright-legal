import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Trash2 } from 'lucide-react';
import { BottomSheet } from './sheet';
import { ExerciseLibrary } from './library';
import { PreferenceChoice } from './preference-choice';
import {formatTime} from './timers';
import { currentLocale } from './i18n';
import {knownLoadKg,workingVolumeKg} from './training-metrics';

const weekdaysFor = locale => locale==='en-US'?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Mo','Di','Mi','Do','Fr','Sa','So'];
const weekday = new Intl.DateTimeFormat('de-DE', { weekday:'long' });
const key = date => [date.getFullYear(),date.getMonth(),date.getDate()].join('-');
const monthAt = (offset, origin = new Date()) => new Date(origin.getFullYear(),origin.getMonth()+offset,1);
const monthCells = month => {
  const offset = (month.getDay()+6)%7;
  const length = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  return Array.from({length:Math.ceil((offset+length)/7)*7},(_,i) => new Date(month.getFullYear(),month.getMonth(),i-offset+1));
};

export function CalendarView({history, plans, onPlan, onDeleteSession, unit='kg', compact=false}) {
  const locale=currentLocale();
  const monthTitle = new Intl.DateTimeFormat(locale, { month:'long',year:'numeric' });
  const longDate = new Intl.DateTimeFormat(locale, { dateStyle:'full' });
  const weekdays=weekdaysFor(locale);
  const [offset,setOffset] = useState(0);
  const [selected,setSelected] = useState(new Date());
  const [selectedSession,setSelectedSession] = useState(null);
  const [confirmDelete,setConfirmDelete] = useState(false);
  const month = monthAt(offset);
  const sessions = history.filter(entry => key(new Date(entry.at)) === key(selected));
  const scheduled = plans.filter(plan => plan.day === weekday.format(selected));
  const shift = delta => { setOffset(offset+delta); setSelected(monthAt(offset+delta)); };
  return <div className={compact?'calendar-compact':undefined}>
    <header className="screen-title title-actions"><div><p className="wordmark">KALENDER</p><h1>{monthTitle.format(month)}</h1></div><div className="month-actions"><button className="circle" aria-label="Vorheriger Monat" onClick={() => shift(-1)}><ChevronLeft size={20}/></button><button className="circle" aria-label="Nächster Monat" onClick={() => shift(1)}><ChevronRight size={20}/></button></div></header>
    <div className={compact?'month-grid':'sheet month-grid'}>
      {weekdays.map(day => <span className="weekday" key={day}>{day}</span>)}
      {monthCells(month).map(date => {
        const logged = history.filter(entry => key(new Date(entry.at)) === key(date)).length;
        const planned = plans.some(plan => plan.day === weekday.format(date));
        return <button key={key(date)} className={date.getMonth() !== month.getMonth() ? 'other-month' : ''} data-activity={logged?Math.min(logged,3):planned?'planned':undefined} aria-current={compact&&key(date)===key(new Date())?'date':undefined} aria-label={longDate.format(date)+(logged?' · Training gespeichert':planned?' · Training geplant':'')} aria-pressed={key(date)===key(selected)} onClick={() => setSelected(date)}>{date.getDate()}</button>;
      })}
    </div>
    <section className={compact?'calendar-list':'sheet preferences calendar-list'}><h2>{longDate.format(selected)}</h2>
      {sessions.map(item=><button type="button" className="outline full" key={item.id} onClick={()=>setSelectedSession(item)}>{item.name} · {item.sets} Sätze{item.durationSeconds!=null&&' · '+formatTime(item.durationSeconds)} <ChevronRight size={17}/></button>)}
      {!compact&&!sessions.length && !scheduled.length && <p>Kein Training</p>}
      {scheduled.map(plan => <button className="outline" key={plan.id} onClick={() => onPlan(plan.id)}>{plan.name} öffnen <ChevronRight size={17}/></button>)}
    </section>
    {selectedSession&&!confirmDelete&&<BottomSheet title={selectedSession.name} onClose={()=>setSelectedSession(null)}><p>{longDate.format(new Date(selectedSession.at))} · {selectedSession.sets} Sätze{selectedSession.durationSeconds!=null&&' · '+formatTime(selectedSession.durationSeconds)}</p>{(selectedSession.exercises??[]).map(ex=><div key={ex.id} className="calendar-session-exercise"><strong>{ex.name}</strong><span>{(ex.rows??[]).filter(row=>row?.done).length} Sätze</span></div>)}{onDeleteSession&&<button type="button" className="danger full" onClick={()=>setConfirmDelete(true)}><Trash2 size={18}/> Einheit löschen</button>}</BottomSheet>}
    {selectedSession&&confirmDelete&&<BottomSheet title="Einheit löschen?" onClose={()=>setConfirmDelete(false)}><p>Diese gespeicherte Einheit wird aus dem Kalender und der Statistik entfernt.</p><button type="button" className="danger full" onClick={()=>{onDeleteSession(selectedSession.id);setConfirmDelete(false);setSelectedSession(null);}}>Einheit löschen</button></BottomSheet>}
  </div>;
}

const metrics = {
  weight: ['Max. Gewicht','kg', rows => Math.max(...rows.map(knownLoadKg))],
  volume: ['Volumen','kg', workingVolumeKg],
  max: ['Geschätztes 1RM','kg', rows => Math.max(...rows.map(row => knownLoadKg(row)*(Number(row.reps)===1 ? 1 : 1+Number(row.reps)/30)))],
  reps: ['Wiederholungen','Wdh.', rows => rows.reduce((total,row) => total + Number(row.reps),0)],
};

export function Statistics({history, plans, customExercises=[], initialExercise, unit:weightUnit='kg'}) {
  const locale=currentLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits:2 });
  const entryDate = new Intl.DateTimeFormat(locale, { day:'numeric', month:'short' });
  const names = new Map(plans.flatMap(plan => plan.exercises).map(ex => [ex.id,ex.name]));
  for (const entry of history) for (const ex of entry.exercises) if (!names.has(ex.id)) names.set(ex.id,ex.name);
  const normalize = name => name.trim().toLocaleLowerCase('de');
  const uniqueNames = new Map([...history.flatMap(entry=>entry.exercises.map(ex=>ex.name)),...names.values()].map(name => [normalize(name),name]));
  const [choice,setChoice] = useState(initialExercise?normalize(initialExercise):'');
  const [chosenName,setChosenName] = useState(initialExercise??'');
  const [filter,setFilter]=useState(null);
  const [query,setQuery]=useState('');
  const exerciseListRef=useRef(null);
  const [metric,setMetric] = useState('reps');
  const [repFilter,setRepFilter] = useState('all');
  const [period,setPeriod] = useState('all');
  const selected = choice || uniqueNames.keys().next().value || '';
  const [label,baseUnit,measure] = metrics[metric];
  const unit=baseUnit==='kg'?weightUnit:baseUnit;
  const cutoff = period === 'all' ? -Infinity : Date.now()-Number(period)*86400000;
  const points = history.flatMap(entry => {
    const at = new Date(entry.at);
    if (+at < cutoff) return [];
    const rows = entry.exercises.filter(ex => normalize(ex.name || names.get(ex.id)) === selected).flatMap(ex => ex.rows).filter(row => row?.done && !row.warmup &&
      (repFilter==='all' || Number(row.reps)===Number(repFilter)) &&
      (metric === 'reps' || (row.kg != null && row.kg !== '' && Number(row.kg) >= 0)) &&
      (metric === 'weight' || Number(row.reps) > 0));
    return rows.length ? [{at,value:measure(rows)*(unit==='lb'?2.2046226218:1),id:entry.id}] : [];
  }).sort((a,b) => a.at-b.at);
  const delta = points.length>1 ? points.at(-1).value-points[0].value : null;
  const lastDelta = points.length>1 ? points.at(-1).value-points.at(-2).value : null;
  const change = value => (value>0?'+':'')+number.format(value)+' '+unit;
  const max = Math.max(0,...points.map(point => point.value));
  const min = Math.min(max,...points.map(point => point.value));
  const step = Math.max(1,(max-min)/4);
  const low = Math.max(0, min-(max===min ? step : step/4));
  const high = max+step/3;
  const y = value => 198-(value-low)/(high-low)*166;
  const first = +points[0]?.at;
  const span = +points.at(-1)?.at-first;
  const x = point => span ? 14+(+point.at-first)/span*250 : 139;
  const filters={
    exercise:{title:'Übung',value:selected,update:setChoice,options:[...uniqueNames].sort((a,b)=>a[1].localeCompare(b[1],'de'))},
    metric:{title:'Messwert',value:metric,update:setMetric,options:Object.entries(metrics).map(([id,[name]])=>[id,name])},
    period:{title:'Zeitraum',value:period,update:setPeriod,options:[['all','Gesamt'],['30','30 Tage'],['90','90 Tage']]},
    reps:{title:'Wiederholungen je Satz',value:repFilter,update:setRepFilter,options:[['all','Alle'],...Array.from({length:30},(_,i)=>[String(i+1),(i+1)+' Wdh.'])]},
  };
  return <>
    <header className="screen-title"><h1>Statistik</h1></header>
    <div className="stat-controls stat-sheet-controls">
      <button type="button" className="exercise-filter" aria-expanded={filter==='exercise'} onClick={()=>{setFilter(filter==='exercise'?null:'exercise');setQuery('');}}><span><small>Übung</small><strong>{filters.exercise.options.find(([value])=>value===selected)?.[1]??(choice?(window.SetwrightI18n?.exerciseName(chosenName)||chosenName):'Übung auswählen')}</strong></span><ChevronRight size={16}/></button>
      {['metric','period','reps'].map(id=><PreferenceChoice key={id} label={filters[id].title} value={filters[id].value} options={filters[id].options} onChange={filters[id].update}/>) }
    </div>
    {filter==='exercise'&&<ExerciseLibrary custom={customExercises} currentChoice={filters.exercise.options.find(([value])=>value===selected)?.[1]??chosenName} onSelect={name=>{setChoice(normalize(name));setChosenName(name);setFilter(null);}} onClose={()=>setFilter(null)}/>}
    <section className="sheet chart">
      <h2>{label}</h2>
      {points.length ? <>
        <p>{points.length} Einträge · Letzter Wert {number.format(points.at(-1).value)} {unit}</p>
        <dl className="stat-summary"><div><dt>Bestwert</dt><dd>{number.format(max)} {unit}</dd></div><div><dt>Seit erstem Eintrag</dt><dd>{delta===null?'–':change(delta)}</dd></div><div><dt>Zum vorigen Training</dt><dd>{lastDelta===null?'–':change(lastDelta)}</dd></div></dl>
        <svg className="training-chart" viewBox="0 15 350 195" role="img" aria-label={label + ' im Zeitverlauf'}>
          {Array.from({length:5},(_,i)=>low+(high-low)*i/4).map(value => <g key={value}><line x1="14" x2="268" y1={y(value)} y2={y(value)}/><text x="279" y={y(value)+4}>{number.format(value)} {unit}</text></g>)}
          <polyline points={points.map(point => [x(point),y(point.value)].join(',')).join(' ')}/>
          {points.map(point => <circle key={point.id} cx={x(point)} cy={y(point.value)} r="4"><title>{entryDate.format(point.at)} · {number.format(point.value)} {unit}</title></circle>)}
        </svg>
        <p>{entryDate.format(points[0].at)} – {entryDate.format(points.at(-1).at)} · Nur Arbeitssätze</p>
        {metric==='volume'&&history.some(entry=>+new Date(entry.at)>=cutoff&&entry.exercises.some(ex=>normalize(ex.name||names.get(ex.id))===selected&&ex.rows.some(row=>row?.done&&!row.warmup&&Number(row.extraPlates)>0)))&&<p>Unbekannte Zusatzscheiben sind im kg-Volumen nicht enthalten.</p>}
      </> : <p>Für diese Auswahl sind noch keine passenden Sätze gespeichert.</p>}
      {metric === 'max' && <p>Epley-Schätzung aus Gewicht und Wiederholungen.</p>}
    </section>
  </>;
}
