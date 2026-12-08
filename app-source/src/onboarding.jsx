import React,{useState} from 'react';
import {BottomSheet} from './sheet';
import {newExercise} from './plans';

export const weekDays=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const schedules=[[1],[1,4],[0,2,4],[0,1,3,5],[0,1,3,4,6],[0,1,2,4,5,6],[0,1,2,3,4,5,6]];
const layouts={
  full:['Ganzkörper'], upper:['Oberkörper','Unterkörper'], ppl:['Push','Pull','Beine'],
  arnold:['Brust & Rücken','Schultern & Arme','Beine'],
  limbs:['Rumpf & Oberkörper','Arme & Beine'],
  fullAB:['Ganzkörper A','Ganzkörper B'], fullABC:['Ganzkörper A','Ganzkörper B','Ganzkörper C'], mixed:['Oberkörper','Unterkörper','Ganzkörper'], power:['Oberkörper Kraft','Unterkörper Kraft','Oberkörper Volumen','Unterkörper Volumen'],
  hybrid:['Push','Pull','Beine','Oberkörper','Unterkörper'], classic:['Brust','Rücken','Beine','Schultern','Arme'],
  lifts:['Kniebeuge & Zubehör','Bankdrücken & Zubehör','Kreuzheben & Zubehör'],
  seven:['Push','Pull','Beine','Oberkörper','Unterkörper','Ganzkörper leicht','Mobilität & Core'],
};
const names={full:'Ganzkörper',upper:'Oberkörper / Unterkörper',ppl:'Push / Pull / Legs',arnold:'Arnold-Split',limbs:'Torso / Limbs',fullAB:'Ganzkörper A/B',fullABC:'Ganzkörper · A/B/C',mixed:'Oberkörper / Unterkörper / Ganzkörper',power:'Kraft & Volumen · Ober-/Unterkörper',hybrid:'PPL + Ober-/Unterkörper',classic:'Muskelgruppen-Split',lifts:'Powerlifting · 3 Hauptübungen',seven:'6 Krafttage + leichter Tag'};
const beginnerLiftNames={'Kniebeuge & Zubehör':'Beine & Grundkraft','Bankdrücken & Zubehör':'Brust & Rücken','Kreuzheben & Zubehör':'Hüfte & Rücken'};
const splitName=(split,experience)=>split==='lifts'&&experience==='Einsteiger'?'Grundkraft · 3 Schwerpunkte':names[split];
const blockName=(block,experience)=>experience==='Einsteiger'?beginnerLiftNames[block]??block:block;
const exercises={
  'Ganzkörper':['Squat','Bankdrücken','Kabelrudern','Romanian Deadlift','Schulterdrücken','Lat Pulldown','Beinbeuger','Wadenheben stehend','Plank'],
  'Oberkörper':['Bankdrücken','Kabelrudern','Schulterdrücken','Lat Pulldown','Hammer Curls'],
  'Unterkörper':['Squat','Romanian Deadlift','Beinbeuger','Wadenheben stehend','Cable Crunches'],
  'Push':['Bankdrücken','Schulterdrücken','Incline Bench Press','Seitheben Kabel','Rope Pushdowns'],
  'Pull':['T-Bar Row','Lat Pulldown','Kabelrudern','Face Pulls','Hammer Curls'],
  'Beine':['Squat','Romanian Deadlift','Beinpresse','Beinbeuger','Wadenheben stehend'],
  'Brust & Rücken':['Bankdrücken','T-Bar Row','Incline Bench Press','Lat Pulldown','Cable Flys'],
  'Schultern & Arme':['Schulterdrücken','Seitheben Kabel','Rear Delt Flys','Hammer Curls','Rope Pushdowns'],
  'Rumpf & Oberkörper':['Bankdrücken','Kabelrudern','Schulterdrücken','Lat Pulldown','Cable Crunches'],
  'Arme & Beine':['Squat','Romanian Deadlift','Beinbeuger','Hammer Curls','Rope Pushdowns'],
  'Ganzkörper A':['Squat','Bankdrücken','Kabelrudern','Romanian Deadlift','Wadenheben stehend','Plank'],
  'Ganzkörper B':['Ausfallschritte','Schulterdrücken','Lat Pulldown','Hip Thrust','Beinbeuger','Dead Bug'],
  'Ganzkörper C':['Goblet Squat','Incline Bench Press','Kurzhantelrudern','Glute Bridge','Seitheben Kurzhantel','Wadenheben stehend','Side Plank'],
  'Oberkörper Kraft':['Bankdrücken','T-Bar Row','Schulterdrücken','Lat Pulldown','Hammer Curls'],
  'Unterkörper Kraft':['Squat','Romanian Deadlift','Beinpresse','Wadenheben stehend','Plank'],
  'Oberkörper Volumen':['Incline Bench Press','Kabelrudern','Seitheben Kabel','Lat Pulldown','Rope Pushdowns'],
  'Unterkörper Volumen':['Beinpresse','Hip Thrust','Beinstrecker','Beinbeuger','Wadenheben stehend'],
  Brust:['Bankdrücken','Incline Bench Press','Cable Flys','Liegestütze','Dips'],
  Rücken:['Deadlift','Lat Pulldown','T-Bar Row','Kabelrudern','Face Pulls'],
  Schultern:['Schulterdrücken','Seitheben Kabel','Rear Delt Flys','Frontheben','Shrugs'],
  Arme:['Hammer Curls','Cable Curls','Rope Pushdowns','Overhead Cable Extension','Bizepscurls'],
  'Kniebeuge & Zubehör':['Squat','Beinpresse','Hip Thrust','Romanian Deadlift','Beinbeuger','Beinstrecker','Wadenheben stehend','Adduktorenmaschine','Plank','Side Plank'],
  'Bankdrücken & Zubehör':['Bankdrücken','Kabelrudern','Schulterdrücken','Lat Pulldown','Incline Bench Press','Butterfly','Rope Pushdowns','Face Pulls','Hammer Curls'],
  'Kreuzheben & Zubehör':['Deadlift','T-Bar Row','Lat Pulldown','Beinbeuger','Ausfallschritte','Hyperextensions','Wadenheben stehend','Side Plank'],
  'Ganzkörper leicht':['Goblet Squat','Liegestütze','Kurzhantelrudern','Glute Bridge','Dead Bug'],
  'Mobilität & Core':['Dead Bug','Bird Dog','Side Plank','Thoraxrotation','90/90 Hüftrotation'],

};
const home={
  Squat:'Goblet Squat',Bankdrücken:'Kurzhantel-Floor-Press',Kabelrudern:'Kurzhantelrudern','Romanian Deadlift':'Kurzhantel-RDL',
  Schulterdrücken:'Kurzhantel-Schulterdrücken','Lat Pulldown':'Kurzhantel-Pullover','T-Bar Row':'Einarmiges Kurzhantelrudern',
  'Incline Bench Press':'Kurzhantel-Floor-Press','Seitheben Kabel':'Seitheben Kurzhantel','Rope Pushdowns':'Kurzhantel-Trizepsstrecken',
  Beinbeuger:'Sliding Leg Curl',Beinpresse:'Bulgarian Split Squat','Face Pulls':'Reverse Flys','Cable Flys':'Kurzhantel-Flys','Cable Crunches':'Crunches',
};
const goals=['Einstieg','Kraft','Muskelaufbau','Kraftausdauer','Schnellkraft','Allgemeine Fitness','Beweglichkeit'];
const equipmentOptions=['Voll ausgestattetes Studio','Kleines Studio','Kurzhanteln zu Hause','Widerstandsbänder','Calisthenics · Stange und Barren','Bodyweight · ohne Geräte'];
const limited={'T-Bar Row':'Langhantelrudern','High Row':'Kurzhantelrudern','Chest Press':'Bankdrücken','Hack Squat':'Squat',Beinpresse:'Goblet Squat',Beinstrecker:'Step-ups',Beinbeuger:'Romanian Deadlift','Cable Flys':'Kurzhantel-Flys','Cable Curls':'Bizepscurls','Lat Pulldown':'Kurzhantel-Pullover','Kabelrudern':'Kurzhantelrudern','Rope Pushdowns':'Kurzhantel-Trizepsstrecken','Overhead Cable Extension':'Kurzhantel-Trizepsstrecken','Seitheben Kabel':'Seitheben Kurzhantel','Cable Crunches':'Crunches','Face Pulls':'Reverse Flys'};
const dumbbell={'Deadlift':'Kurzhantel-RDL','Dips':'Enge Liegestütze','Shrugs':'Kurzhantel-Shrugs','Cable Curls':'Bizepscurls','Overhead Cable Extension':'Kurzhantel-Trizepsstrecken',Beinstrecker:'Step-ups','Frontheben':'Frontheben Kurzhantel',...home};
const bodyUpper=['Liegestütze','Pike Push-ups','Prone Y-T-W','Reverse Snow Angels','Enge Liegestütze'];
const bodyLower=['Kniebeuge ohne Gewicht','Reverse Lunges','Einbeinige Glute Bridge','Sliding Leg Curl','Wadenheben einbeinig'];
const bodyCore=['Dead Bug','Bird Dog','Side Plank','Thoraxrotation','90/90 Hüftrotation'];
const bandUpper=['Band Chest Press','Band Row','Band Overhead Press','Band Pull-Aparts','Band Curls'];
const bandLower=['Band Squat','Band Good Morning','Band Lateral Walk','Glute Bridge mit Band','Wadenheben stehend'];
function exerciseNames(block,equipment,goal,experience) {
  const lower=/Beine|Unterkörper|Kniebeuge/.test(block), whole=/Ganzkörper|Arme & Beine/.test(block), mobility=/Mobilität/.test(block);
  if(mobility)return bodyCore;
  if(equipment==='Widerstandsbänder'){
    const power=goal==='Schnellkraft'&&experience==='Erfahren'?(lower?['Sprungkniebeuge']:whole?['Sprungkniebeuge','Plyo Push-Ups']:['Plyo Push-Ups']):[];
    return [...power,...(whole?[...bandLower.slice(0,2),...bandUpper.slice(0,3),bandLower.at(-1),bodyCore[0]]:lower?bandLower:bandUpper)];
  }
  if(equipment==='Bodyweight · ohne Geräte'||equipment==='Calisthenics · Stange und Barren'){
    const upper=equipment==='Bodyweight · ohne Geräte'?bodyUpper:['Klimmzüge','Dips','Pike Push-ups','Chin-ups','Reverse Snow Angels'];
    const power=goal==='Schnellkraft'?(lower?['Sprungkniebeuge']:whole?['Sprungkniebeuge','Plyo Push-Ups']:['Plyo Push-Ups']):[];
    return [...power,...(whole?[...bodyLower.slice(0,2),...upper.slice(0,3),...bodyLower.slice(3),bodyCore[0]]:lower?bodyLower:upper)];
  }
  const powerPlans={
    'Ganzkörper A':['Box Jumps','Push Press','Plyo Push-Ups','Front Squat','Chest-Supported Row','Kettlebell Swings','Pallof Press'],
    'Ganzkörper B':['Broad Jumps','Landmine Push Press','Kettlebell Swings','Beinpresse','Klimmzüge','Cable Crunches'],
    'Ganzkörper C':['Sprungkniebeuge','Push Press','Plyo Push-Ups','Hip Thrust','Chest-Supported Row','Landmine Rotation','Side Plank'],
    Ganzkörper:['Box Jumps','Push Press','Plyo Push-Ups','Front Squat','Chest-Supported Row','Kettlebell Swings','Pallof Press'],
    Oberkörper:['Push Press','Plyo Push-Ups','Landmine Push Press','Chest-Supported Row','Klimmzüge','Face Pulls'],
    Unterkörper:['Box Jumps','Front Squat','Kettlebell Swings','Beinpresse','Beinbeuger','Plank'],
  };
  const base=goal==='Schnellkraft'&&experience==='Erfahren'&&equipment==='Voll ausgestattetes Studio'&&powerPlans[block]?powerPlans[block]:exercises[block];
  const hypertrophy={'Bankdrücken':'Chest Press','Squat':'Hack Squat','Deadlift':'Romanian Deadlift'};
  const beginner={'Squat':'Beinpresse','Front Squat':'Beinpresse','Deadlift':'Hip Thrust','Romanian Deadlift':'Beinbeuger','Bankdrücken':'Chest Press','Incline Bench Press':'Butterfly','T-Bar Row':'High Row','Schulterdrücken':'Machine Shoulder Press'};
  const focused=base.map(name=>experience==='Einsteiger'?beginner[name]??name:goal==='Muskelaufbau'?hypertrophy[name]??name:goal==='Kraft'&&experience==='Erfahren'&&block==='Oberkörper'&&name==='Kabelrudern'?'T-Bar Row':name);
  const adapted=focused.map(name=>equipment==='Kurzhanteln zu Hause'?dumbbell[name]??name:equipment==='Kleines Studio'?limited[name]??name:name);
  const power=goal==='Schnellkraft'&&experience==='Erfahren'&&equipment!=='Voll ausgestattetes Studio'?(lower?['Sprungkniebeuge']:whole?['Sprungkniebeuge',equipment==='Kurzhanteln zu Hause'?'Kurzhantel Push Press':'Plyo Push-Ups']:[equipment==='Kurzhanteln zu Hause'?'Kurzhantel Push Press':'Plyo Push-Ups']):[];
  return [...new Set([...power,...adapted])];
}
const compound=/Squat|Deadlift|Kreuzheben|Bankdrücken|Bench Press|Floor-Press|Beinpresse|Schulterdrücken|Klimmzüge|Dips|Hip Thrust|Ausfallschritte|T-Bar Row|Kniebeuge|Liegestütze|Band Chest Press/i;
const powerMove=/Box Jumps|Broad Jumps|Sprungkniebeuge|Explosive erhöhte Liegestütze|Plyo Push-Ups|Push Press|Kettlebell Swings|Landmine Push Press/i;
const core=/Plank|Thoraxrotation|Hüftrotation|Dead Bug|Bird Dog/i;
function prescription(name,index,block,days,targets){
  const [primary]=targets;
  const muscle=targets.includes('Muskelaufbau');
  const strength=targets.includes('Kraft')&&!/Volumen|leicht|Mobilität/.test(block);
  const explosive=targets.includes('Schnellkraft')&&powerMove.test(name);
  if(explosive)return {sets:3,reps:/Kettlebell Swings/.test(name)?'6–8':/Plyo Push-Ups/.test(name)?'4–8':'3–5',restSeconds:150,recoveryHours:48};
  const primaryLift=strength&&compound.test(name)&&index<(/& Zubehör/.test(block)?1:2);
  if(primaryLift)return {sets:3,reps:'4–6',restSeconds:180,recoveryHours:72};
  if(/Thoraxrotation|Hüftrotation/.test(name))return {sets:2,reps:'6–8 je Seite',restSeconds:30,recoveryHours:24};
  if(core.test(name))return {sets:2,reps:'6–10',restSeconds:60,recoveryHours:24};
  if(primary==='Kraftausdauer'||targets.includes('Kraftausdauer')&&index>2)return {sets:2,reps:'12–20',restSeconds:75,recoveryHours:36};
  if(primary==='Schnellkraft'&&compound.test(name))return {sets:3,reps:'3–6',restSeconds:150,recoveryHours:48};
  return {sets:muscle&&days<6&&index<5?3:2,reps:muscle?'8–12':primary==='Allgemeine Fitness'?'8–15':compound.test(name)?'6–10':'10–15',restSeconds:compound.test(name)||/rudern|row/i.test(name)?120:90,recoveryHours:compound.test(name)?48:36};
}
function exercisePurpose(name){
  if(/Box Jumps|Broad Jumps|Sprungkniebeuge/.test(name))return 'Sprungkraft und schnelle Hüftstreckung; plane die Übung vor ermüdenden Kraftsätzen ein.';
  if(/Plyo Push-Ups|Explosive erhöhte Liegestütze|Push Press/.test(name))return 'Schnelle Druckbewegung für die Explosivkraft; jede Wiederholung bewusst beschleunigen.';
  if(/Kettlebell Swings/.test(name))return 'Dynamische Hüftstreckung; die Bewegung kommt aus der Hüfte, nicht aus den Armen.';
  if(/Deadlift|Kreuzheben/.test(name))return 'Schwere Hüftstreckung mit Beteiligung von Rücken und Beinen. Halte den Rücken stabil und steigere die Last schrittweise.';
  if(/Squat|Beinpresse|Hack Squat/.test(name))return 'Kniebetonte Beinübung für Oberschenkel und Gesäß. Nutze einen kontrollierten Bewegungsumfang.';
  if(/Face Pulls|Reverse Flys/.test(name))return 'Ergänzt die Druckübungen mit Arbeit für hintere Schulter und oberen Rücken.';
  if(/Row|rudern|Klimmzüge|Pulldown/.test(name))return 'Zugübung für Rücken und Armbeuger; halte den Rumpf stabil.';
  if(/Bankdrücken|Chest Press|Fly|Liegestütze/.test(name))return 'Druckübung für Brust und Trizeps; wähle eine Belastung mit sauberer Technik.';
  return '';
}
function build(days,assignment,split,targets,equipment,experience,minutes){
  return days.map((day,index)=>{
    const block=assignment[index];
    const all=split==='mixed'&&block==='Ganzkörper'&&targets.includes('Kraft')&&equipment==='Voll ausgestattetes Studio'&&experience==='Erfahren'?['Deadlift','Incline Bench Press','Chest-Supported Row','Beinpresse','Schulterdrücken','Wadenheben stehend','Plank']:exerciseNames(block,equipment,targets[0],experience);
    const secondaryPower=targets[0]!=='Schnellkraft'&&targets.includes('Schnellkraft')&&experience==='Erfahren';
    const powerAccessory=/Unterkörper|Beine|Ganzkörper/.test(block)?equipment==='Voll ausgestattetes Studio'?'Box Jumps':'Sprungkniebeuge':'Plyo Push-Ups';
    const base=secondaryPower&&!all.includes(powerAccessory)?[...all.slice(0,2),powerAccessory,...all.slice(2)]:all;
    const atHome=/zu Hause|Bodyweight|Calisthenics|Widerstandsbänder/.test(equipment);
    const extras=/Unterkörper|Beine|Kniebeuge/.test(block)?(atHome?['Wadenheben einbeinig','Side Plank']:['Beinstrecker','Adduktorenmaschine','Abduktorenmaschine','Wadenheben stehend','Side Plank']):/Oberkörper|Push|Pull|Brust|Rücken/.test(block)?(atHome?['Enge Liegestütze','Reverse Snow Angels']:['Butterfly','Face Pulls','Rope Pushdowns','Hammer Curls']):(atHome?['Side Plank','Wadenheben einbeinig']:['Seitheben Kabel','Wadenheben stehend','Cable Crunches']);
    const raw=[...new Set([...(targets.includes('Beweglichkeit')&&!/Mobilität/.test(block)?[...base,...bodyCore.slice(3)]:base),...extras])];
    const lower=/Unterkörper|Beine|Kniebeuge|Kreuzheben/.test(block);
    const list=lower?raw.map((name,position)=>({name,position,rank:/Plank|Crunch|Dead Bug/.test(name)?8:/Wadenheben/.test(name)?7:/Adduktoren|Abduktoren/.test(name)?6:/Beinstrecker/.test(name)?5:/Beinbeuger/.test(name)?4:position<3?position:5})).sort((a,b)=>a.rank-b.rank||a.position-b.position).map(item=>item.name):raw;
    const limit=Math.min(days.length===1?11:10,minutes<=30?4:minutes<=60?6:minutes<=90?8:10,experience==='Einsteiger'?minutes>=120?8:minutes>=90?7:minutes>=60?6:4:10);
    const mandatory=minutes<=30?limit:Math.max(3,limit-1);
    return {id:crypto.randomUUID(),day:weekDays[day],name:blockName(block,experience)+(assignment.filter(value=>value===block).length>1?' '+weekDays[day].slice(0,2):''),detail:splitName(split,experience)+' · '+targets.join(' + '),
      exercises:list.slice(0,limit).map((name,i)=>{const rx=prescription(name,i,block,days.length,targets);if(experience==='Einsteiger')rx.sets=Math.min(rx.sets,2);const power=powerMove.test(name),mainLift=targets[0]==='Kraft'&&rx.restSeconds>=150;const guidance=power?`Explosivübung: Stoppe den Satz, sobald die Geschwindigkeit nachlässt. Qualität geht vor hoher Wiederholungszahl.`:mainLift?`Kraftfokus: Wähle ein Gewicht, mit dem jede Wiederholung sauber bleibt.`:targets[0]==='Kraftausdauer'?`Kraftausdauer: Führe die Wiederholungen kontrolliert und zügig aus.`:targets.includes('Muskelaufbau')?`Muskelaufbau: Beende den Satz mit etwa 1–3 möglichen Wiederholungen in Reserve.`:'Steigere die Belastung schrittweise und achte auf saubere Ausführung.';const note=`${guidance} ${exercisePurpose(name)}`.trim();return {...newExercise(),name,...rx,note:window.SetwrightI18n.t(note),optional:power&&secondaryPower||i>=mandatory};})};
  });
}
const optionsByDays=[[],['full'],['fullAB','full','upper','limbs'],['fullABC','mixed','ppl','lifts'],['upper','limbs','power','fullAB','full'],['hybrid','classic','upper','limbs','fullAB'],['ppl','arnold','upper','limbs','classic'],['seven','ppl','upper','limbs']];
const focus=block=>/Ganzkörper/.test(block)?['push','pull','legs']:/Oberkörper|Brust & Rücken/.test(block)?['push','pull']:/Kreuzheben/.test(block)?['pull','legs']:/Unterkörper|Beine|Kniebeuge/.test(block)?['legs']:/Push|Brust|Schultern|Bankdrücken/.test(block)?['push']:/Pull|Rücken/.test(block)?['pull']:[block];
const recoveryScore=(days,assignment)=>{
  return assignment.reduce((score,block,index)=>{const j=(index+1)%assignment.length;const gap=(days[j]-days[index]+7)%7;return score+(gap===1?focus(block).filter(group=>focus(assignment[j]).includes(group)).length:0);},0);
};
function betterSpacing(days,assignment){
  const score=recoveryScore(days,assignment);
  let best=null,least=score;
  for(let i=0;i<assignment.length;i++)for(let j=i+1;j<assignment.length;j++){
    const candidate=[...assignment];[candidate[i],candidate[j]]=[candidate[j],candidate[i]];
    const cost=recoveryScore(days,candidate);
    if(cost<least){best=candidate;least=cost;}
  }
  return best;
}
export function PlanWizard({onClose,onManual,onSave}){
  const [step,setStep]=useState(0),[days,setDays]=useState(schedules[2]),[targets,setTargets]=useState([]),[equipment,setEquipment]=useState(equipmentOptions[0]),[experience,setExperience]=useState('Einsteiger'),[minutes,setMinutes]=useState(60),[split,setSplit]=useState(''),[order,setOrder]=useState(null),[swap,setSwap]=useState(null);
  const studio=equipmentOptions.slice(0,2).includes(equipment);
  const available=(optionsByDays[days.length]??[]).filter(id=>(!['lifts','power'].includes(id)||studio)&&(id!=='lifts'||targets[0]==='Kraft')&&(id!=='power'||targets.includes('Kraft'))&&(targets[0]!=='Schnellkraft'||!['ppl','classic','arnold'].includes(id)));
  const suggested=days.length===3&&targets[0]==='Kraft'&&studio&&experience!=='Einsteiger'?'lifts':days.length===3&&targets.includes('Muskelaufbau')&&studio&&experience!=='Einsteiger'?'ppl':days.length===4&&targets.includes('Kraft')&&targets.includes('Muskelaufbau')&&studio?'power':available[0];
  const chosen=available.includes(split)?split:suggested;
  const sorted=[...days].sort((a,b)=>a-b);
  const blocks=layouts[chosen]??[];
  const assignment=order??sorted.map((_,i)=>blocks[i%blocks.length]);
  const better=step===6?betterSpacing(sorted,assignment):null;
  const canRotate=new Set(assignment).size>1;
  return <BottomSheet title={['Training hinzufügen','Deine Trainingswoche','Dein Trainingsziel','Deine Ausstattung','Dein Trainingsalltag','Split wählen','Dein Wochenplan'][step]} onClose={onClose} tall={step>0}>
    {step===0?<div className="wizard-options"><button className="outline" onClick={onManual}>Individueller Trainingstag</button><button className="outline" onClick={()=>setStep(1)}>Ich habe noch keinen Trainingsplan</button></div>:<div className="wizard-body">
      <p className="wizard-progress">Schritt {step} von 6</p>
      {step===1&&<><p>Wie oft möchtest du trainieren?</p><div className="wizard-days">{schedules.map((indices,i)=><button className="outline" key={i} aria-pressed={days.length===i+1} onClick={()=>{setDays(indices);setSplit('');setOrder(null);}}>{i+1}</button>)}</div><p>Wähle deine Wochentage.</p><div className="wizard-days">{weekDays.map((name,i)=><button key={name} className="outline" aria-label={name} aria-pressed={days.includes(i)} onClick={()=>{setDays(current=>current.includes(i)?current.filter(day=>day!==i):[...current,i]);setOrder(null);}}>{name.slice(0,2)}</button>)}</div></>}
      {step===2&&<><p>Wähle ein oder zwei Ziele. Das zuerst gewählte Ziel hat Vorrang.</p><div className="wizard-options">{goals.map(name=><button key={name} className="outline" aria-pressed={targets.includes(name)} disabled={targets.length>=2&&!targets.includes(name)} onClick={()=>{setTargets(current=>current.includes(name)?current.filter(value=>value!==name):[...current,name]);setSplit('');setOrder(null);}}>{name}{targets.length===2&&targets[0]===name&&<small> Hauptziel</small>}</button>)}</div></>}
      {step===3&&<div className="wizard-options">{equipmentOptions.map(name=><button key={name} className="outline" aria-pressed={equipment===name} onClick={()=>{setEquipment(name);setSplit('');setOrder(null);}}>{name}</button>)}</div>}
      {step===4&&<><p>Wie viel Erfahrung hast du mit Krafttraining?</p><div className="wizard-options">{['Einsteiger','Wiedereinstieg','Erfahren'].map(value=><button key={value} className="outline" aria-pressed={experience===value} onClick={()=>setExperience(value)}>{value}</button>)}</div><p>Wie viel Zeit hast du pro Einheit?</p><div className="wizard-duration">{[30,60,90,120].map(value=><button key={value} className="outline" aria-pressed={minutes===value} onClick={()=>setMinutes(value)}>{value===120?'120+':value} Min.</button>)}</div></>}
      {step===5&&<><div className="wizard-options">{available.map(id=><button key={id} className="outline" aria-pressed={chosen===id} onClick={()=>{setSplit(id);setOrder(null);}}>{splitName(id,experience)}{id===suggested&&<small> Empfohlen</small>}</button>)}</div><p>{days.length===1?'Ganzkörper deckt mit einem Termin mehr Muskelgruppen ab.':'Die Auswahl passt zur Zahl deiner Trainingstage. Die Reihenfolge kannst du im nächsten Schritt anpassen.'}</p></>}
      {step===6&&<><div className="wizard-preview">{sorted.map((day,i)=><button key={day} className="plan-swap quiet" aria-pressed={swap===i} onClick={()=>{if(swap===null){setSwap(i);return;}const next=[...assignment];[next[swap],next[i]]=[next[i],next[swap]];setOrder(next);setSwap(null);}}><strong>{weekDays[day]}</strong><span>{blockName(assignment[i],experience)}</span></button>)}</div>
        {canRotate&&<><p>Zwei Tage antippen, um ihre Einheiten zu tauschen.</p><div className="wizard-footer"><button className="outline" onClick={()=>{setOrder([...assignment.slice(1),assignment[0]]);setSwap(null);}}>Reihenfolge wechseln</button>{better&&<button className="outline" onClick={()=>{setOrder(better);setSwap(null);}}>Abstände verbessern</button>}</div></>}
        {recoveryScore(sorted,assignment)>0&&<p>Einige aufeinanderfolgende Einheiten haben ähnliche Schwerpunkte. Du kannst Tage tauschen oder mehr Abstand einplanen.</p>}
        <div className="wizard-sources"><a href="https://www.acsm.org/wp-content/uploads/2026/03/Resistance-Training-Position-Stand-infographic.pdf" target="_blank" rel="noreferrer">ACSM-Empfehlungen</a><a href="https://pubmed.ncbi.nlm.nih.gov/38595233/" target="_blank" rel="noreferrer">Studie zu Trainingssplits</a><a href="https://pubmed.ncbi.nlm.nih.gov/28933024/" target="_blank" rel="noreferrer">Übersicht zu Satzpausen</a></div></>}
      <div className="wizard-footer"><button className="quiet" onClick={()=>{setSwap(null);setStep(step-1);}}>Zurück</button><button className="primary" disabled={!days.length||(step===2&&!targets.length)} onClick={()=>step===6?onSave(build(sorted,assignment,chosen,targets,equipment,experience,minutes)):setStep(step+1)}>{step===6?'Plan übernehmen':'Weiter'}</button></div>
    </div>}
  </BottomSheet>;
}

