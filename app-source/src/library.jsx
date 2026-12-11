import React,{useRef,useState} from 'react';
import {ArrowLeft,Check,Plus} from 'lucide-react';
import {BottomSheet} from './sheet';
import {newExercise} from './plans';
import {restSeconds} from './timers';

const catalog={
  Beine:'Squat|Front Squat|Goblet Squat|Hack Squat|Pendulum Squat|Beinpresse|Beinstrecker|Beinbeuger|Bulgarian Split Squat|Ausfallschritte|Step-ups|Adduktorenmaschine|Abduktorenmaschine|Wadenheben stehend|Wadenheben sitzend|Box Jumps|Sprungkniebeuge|Broad Jumps',
  Rücken:'Deadlift|Romanian Deadlift|Klimmzüge|Chin-ups|Lat Pulldown|T-Bar Row|Langhantelrudern|Kurzhantelrudern|Kabelrudern|High Row|Face Pulls|Reverse Flys|Hyperextensions',
  Brust:'Bankdrücken|Incline Bench Press|Kurzhantelbankdrücken|Schrägbank mit Kurzhanteln|Chest Press|Butterfly|Cable Flys|Liegestütze|Dips|Plyo Push-Ups|Explosive erhöhte Liegestütze',
  Schultern:'Schulterdrücken|Arnold Press|Seitheben Kurzhantel|Seitheben Kabel|Frontheben|Rear Delt Flys|Landmine Press|Shrugs|Push Press|Kurzhantel Push Press|Landmine Push Press',
  Arme:'Bizepscurls|Hammer Curls|Cable Curls|Preacher Curls|Incline Dumbbell Curls|Overhead Cable Extension|Trizepsdrücken|Rope Pushdowns|Skull Crushers',
  Core:'Plank|Side Plank|Cable Crunches|Hanging Leg Raises|Russian Twists|Dead Bug|Bird Dog|Pallof Press|Landmine Rotation|Woodchoppers|Ab Wheel',
  Kurzhanteln:'Goblet Squat|Kurzhantel-RDL|Einarmiges Kurzhantelrudern|Kurzhantel-Schulterdrücken|Kurzhantel-Pullover|Kurzhantel-Trizepsstrecken|Kurzhantel-Flys|Renegade Row|Zottman Curls|Kurzhantel-Shrugs',
  Ausdauer:'Ruderergometer|Fahrradergometer|Laufband|Air Bike|Crosstrainer|Seilspringen|Treppensteiger|SkiErg',
  Mobilität:'World’s Greatest Stretch|Knie zur Wand|Cat-Cow|Schulterrotation|90/90 Hüftrotation|Thoraxrotation',
  Ganzkörper:'Sliding Leg Curl|Crunches|Hip Thrust|Glute Bridge|Kettlebell Swings|Farmer Walk|Sled Push|Burpees|Battle Ropes|Power Clean|Thrusters',
};
const extra={
 Beine:'Good Mornings|Belt Squat|Sissy Squat|Spanish Squat|Reverse Nordic|Nordic Hamstring Curl|Single-Leg RDL|Cossack Squat|Jefferson Squat|Tibialis Raises|Donkey Calf Raise|Poliquin Step-up|Copenhagen Plank|Glute Kickbacks|Frog Pumps',
 Rücken:'Meadows Row|Seal Row|Chest-Supported Row|Wide-Grip Pulldown|Straight-Arm Pulldown|Scapular Pull-ups|Inverted Row|Assisted Pull-ups|Deficit Deadlift|Rack Pull|Pullover am Kabel|Band Row',
 Brust:'Decline Bench Press|Pec Deck|Low-to-High Cable Fly|Svend Press|Floor Press|Kurzhantel-Floor-Press|Diamond Push-ups|Archer Push-ups|Band Chest Press',
 Schultern:'Machine Shoulder Press|Y-Raise|Lu Raise|Reverse Pec Deck|Cable Y-Raise|Pike Push-ups|Handstand Push-ups|Band Overhead Press|Band Pull-Aparts',
 Arme:'Spider Curls|Bayesian Curls|Reverse Curls|Drag Curls|Concentration Curls|EZ-Bar Curls|Wrist Curls|Reverse Wrist Curls|French Press|JM Press|Enges Bankdrücken|Trizeps-Kickbacks|Band Curls',
 Core:'Hollow Hold|Dragon Flag|McGill Curl-up|Suitcase Carry|L-Sit|V-ups|Bicycle Crunches|Hanging Knee Raises|Reverse Crunches|Ab Crunch Machine|Stir the Pot|Prone Y-T-W',
 Ganzkörper:'Bear Crawl|Turkish Get-up|Sandbag Carry|Squat to Press|Clean and Press|Dumbbell Snatch|Kettlebell Clean|Band Squat|Band Good Morning|Reverse Lunges',
};
const heavy=/Squat|Deadlift|Kreuzheben|Bankdrücken|Power Clean|Beinpresse/i;
const low=/Plank|Mobilität|Rotation|Stretch|Cat-Cow|Dead Bug|Bird Dog/i;
export const recoveryDefault=name=>heavy.test(name)?72:low.test(name)?24:48;
const examples=Object.entries(catalog).flatMap(([group,names])=>[names,extra[group]].filter(Boolean).join('|').split('|').map(name=>({name,group,recoveryHours:recoveryDefault(name)})));
const initialLetter=name=>{const first=name.normalize('NFD').charAt(0).toUpperCase();return /[A-Z]/.test(first)?first:'#';};

const clean=name=>name.trim().toLocaleLowerCase('de');
function InlineSheet({title,onClose,children}) { return <section className="inline-library"><header><button className="circle" aria-label="Zurück" onClick={onClose}><ArrowLeft size={22}/></button><h2>{title}</h2></header>{children}</section>; }

export function ExerciseLibrary({custom=[],onCreate,onAdd,onClose,existing=[],inline=false,choices=null,onSelect=null,currentChoice=null,singleSelect=false}) {
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('');
  const [picked,setPicked]=useState([]);
  const [creating,setCreating]=useState(false);
  const listRef=useRef(null);
  const items=[...new Map((choices?choices.map(name=>({name,group:'Übungen'})):[...examples,...custom]).map(item=>[clean(item.name),item])).values()].map(item=>({...item,displayName:item.group==='Eigene'?item.name:window.SetwrightI18n.exerciseName(item.name)})).filter(item=>(!filter||item.group===filter)&&(clean(item.name).includes(clean(query))||clean(item.displayName).includes(clean(query)))).sort((a,b)=>a.displayName.localeCompare(b.displayName,window.SetwrightI18n.currentLocale()));
  const Frame=inline?InlineSheet:BottomSheet;
  if(creating)return <Frame title="Eigene Übung" onClose={()=>setCreating(false)}>
    <form className="simple-form" onSubmit={event=>{event.preventDefault();const name=query.trim();if(!name)return;const item={name,group:'Eigene'};onCreate(item);if(singleSelect)onAdd([{...newExercise(),...item}]);else setPicked(current=>[...current.filter(x=>clean(x.name)!==clean(name)),item]);setFilter('');setQuery('');setCreating(false);}}>
      <label>Name<input required value={query} onChange={event=>setQuery(event.target.value)} placeholder="Übungsname"/></label>
      <button className="primary full" disabled={!query.trim()}>Übung erstellen</button>
    </form>
  </Frame>;
  return <Frame title={onSelect?"Übung auswählen":"Übungsbibliothek"} onClose={onClose} tall className={onSelect?'statistics-exercise-sheet':undefined}>
    <div className="library-tools"><input type="search" aria-label="Übung suchen" placeholder="Übung suchen" value={query} onChange={e=>setQuery(e.target.value)}/>{!onSelect&&<button className="icon-btn" aria-label="Eigene Übung erstellen" onClick={()=>setCreating(true)}><Plus size={22}/></button>}</div>
    <select className="library-group-filter" aria-label="Muskelgruppe filtern" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Alle Muskelgruppen</option>{(onSelect&&choices?['Übungen']:[...Object.keys(catalog),'Eigene']).map(group=><option key={group} value={group}>{group}</option>)}</select>
    <div className={"library-index-layout"+(onSelect?" stats-exercise-index-layout":"")}><div className="library-list" ref={listRef}>{items.map((item,index)=>{
      const selected=onSelect?clean(currentChoice||'')===clean(item.name):picked.some(x=>x.name===item.name), added=existing.some(x=>clean(x.name)===clean(item.name));
      return <button key={item.name} translate={item.group==='Eigene'?'no':undefined} data-letter={initialLetter(item.displayName)!==initialLetter(items[index-1]?.displayName??'')||index===0?initialLetter(item.displayName):undefined} aria-pressed={selected||added} disabled={added} onClick={()=>onSelect?onSelect(item.name):singleSelect?onAdd([{...newExercise(),...item}]):setPicked(selected?picked.filter(x=>x.name!==item.name):[...picked,item])}><span className="library-check">{(selected||added)&&<Check size={18}/>}</span>{item.displayName}</button>;
    })}{!items.length&&<p>Keine passende Übung.</p>}</div><div className="library-index" aria-label="Alphabetischer Schnellzugriff">{[...new Set(items.map(item=>initialLetter(item.displayName)))].map(letter=><button key={letter} aria-label={'Zu '+letter+' springen'} onClick={()=>{const row=listRef.current.querySelector('[data-letter="'+letter+'"]');if(row)listRef.current.scrollTop=row.offsetTop;}}>{letter}</button>)}</div></div>
    {!onSelect&&!singleSelect&&<button className="primary full" disabled={!picked.length} onClick={()=>onAdd(picked.filter(item=>!existing.some(x=>clean(x.name)===clean(item.name))).map(item=>({...newExercise(),...item})))}>Hinzufügen{picked.length>0&&' · '+picked.length}</button>}
  </Frame>;
}

export function ExerciseEdit({exercise,onSave,onClose,onRemove,globalRest,inline=false}) {
  const [form,setForm]=useState({...exercise,restSeconds:exercise.restSeconds??(exercise.restSeconds===null||!exercise.rest?'':restSeconds(exercise))});
  const change=(key,value)=>setForm({...form,[key]:value});
  const Frame=inline?InlineSheet:BottomSheet;
  return <Frame title="Übung bearbeiten" onClose={onClose}>
    <form className="simple-form" onSubmit={event=>{event.preventDefault();if(form.name.trim())onSave({...form,name:form.name.trim(),restSeconds:form.restSeconds===''?null:Number(form.restSeconds),sets:Number(form.sets),recoveryHours:Number(form.recoveryHours??recoveryDefault(form.name))});}}>
      <label>Name<input required value={form.name} onChange={e=>change('name',e.target.value)}/></label>
      <div className="form-grid"><label>Sätze<input type="number" required min="1" max="30" value={form.sets} onChange={e=>change('sets',e.target.value)}/></label><label>Wiederholungen<input required value={form.reps} onChange={e=>change('reps',e.target.value)}/></label></div>
      <div className="form-grid"><label>Satzpause (Sek.)<input type="number" min="0" max="1800" value={form.restSeconds} onChange={e=>change('restSeconds',e.target.value)} placeholder={String(globalRest)}/></label><label>Erholung (h)<input type="number" required min="0" max="336" value={form.recoveryHours??recoveryDefault(form.name)} onChange={e=>change('recoveryHours',e.target.value)}/></label></div>
      <label>Notiz (optional)<input value={form.note} onChange={e=>change('note',e.target.value)}/></label>
      <label className="pref-row">Optional<input type="checkbox" checked={form.optional} onChange={e=>change('optional',e.target.checked)}/></label>
      <button className="primary full">Übernehmen</button><button type="button" className="quiet" onClick={onRemove}>Übung aus Plan entfernen</button>
    </form>
  </Frame>;
}

