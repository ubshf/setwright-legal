import React,{useState} from 'react';
import {BottomSheet} from './sheet';
import {newExercise} from './plans';
import {restSeconds} from './timers';
import {saveExport} from './download';
const headers=['Plan','Wochentag','Übung','Sätze','Wiederholungen','Satzpause (Sek.)','Erholung (h)','Notiz','Optional','Supersatz'];
const norm=value=>String(value??'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const days=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const english=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const dayOf=value=>days.find(day=>norm(day)===norm(value))??days[english.indexOf(norm(value))]??'';
function parseCSV(input){
  const first=input.trimStart().split(/\r?\n/,1)[0];
  const delimiter=first.includes(';')&&!first.includes(',')?';':',';
  const lines=[];let row=[],value='',quoted=false;
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='"'){if(quoted&&input[i+1]==='"'){value+='"';i++;}else if(quoted||!value)quoted=!quoted;else value+=c;}
    else if(!quoted&&(c===delimiter||c==='\n')){row.push(value.replace(/\r$/,''));value='';if(c==='\n'){lines.push(row);row=[];}}
    else value+=c;
  }
  if(quoted)throw Error('Eine CSV-Zeile enthält offene Anführungszeichen.');
  if(value||row.length)lines.push([...row,value.replace(/\r$/,'')]);
  return lines;
}
const integer=(value,fallback,max)=>value==null||String(value).trim()===''||!Number.isFinite(Number(value))?fallback:Math.max(0,Math.min(max,Math.trunc(Number(value))));
function cleanPlan(plan){
  if(typeof plan?.name!=='string'||!plan.name.trim()||!Array.isArray(plan.exercises)||!plan.exercises.length)throw Error('Jeder Trainingstag braucht einen Namen und mindestens eine Übung.');
  const ids=new Map(plan.exercises.map(ex=>[ex?.id,crypto.randomUUID()]));
  return {id:crypto.randomUUID(),name:plan.name.trim(),day:dayOf(plan.day),detail:String(plan.detail??''),exercises:plan.exercises.map(ex=>{
    if(typeof ex?.name!=='string'||!ex.name.trim())throw Error('Eine Übung hat keinen Namen.');
    return {...newExercise(),id:ex.id?ids.get(ex.id):crypto.randomUUID(),name:ex.name.trim(),sets:Math.max(1,integer(ex.sets,3,30)),reps:String(ex.reps??'8–12'),rest:String(ex.rest??''),restSeconds:ex.restSeconds===undefined&&ex.rest?undefined:integer(ex.restSeconds,null,1800),recoveryHours:integer(ex.recoveryHours,48,336),note:String(ex.note??''),optional:ex.optional===true,supersetNext:ex.supersetNext===undefined?undefined:ids.get(ex.supersetNext)??null,group:String(ex.group??'Übungen')};
  })};
}
export function readPlans(raw,fileName){
  const input=raw.replace(/^\uFEFF/,'').trim();
  if(input.startsWith('{')||input.startsWith('[')){
    const json=JSON.parse(input);const records=Array.isArray(json)?json:json.plans??[json];
    if(!Array.isArray(records)||!records.length)throw Error('Die JSON-Datei enthält keine Trainingspläne.');
    return records.map(cleanPlan);
  }
  const [header=[],...rows]=parseCSV(input);
  const fields=header.map(norm);
  const col=(...aliases)=>fields.findIndex(field=>aliases.includes(field));
  const indices={plan:col('plan','training','workout','workout name','trainingstag','routine','routine name'),day:col('wochentag','day','weekday'),exercise:col('ubung','uebung','exercise','exercise name','name'),sets:col('satze','saetze','sets'),reps:col('wiederholungen','reps'),restSeconds:col('satzpause (sek.)','rest','rest seconds'),recoveryHours:col('erholung (h)','recovery hours'),note:col('notiz','notes','note'),optional:col('optional'),superset:col('supersatz','superset')};
  if(indices.exercise<0)throw Error('Die CSV braucht eine Spalte „Übung“, „Exercise“ oder „Name“.');
  const plans=new Map();
  for(const row of rows){
    const read=key=>row[indices[key]]?.trim();
    if(!read('exercise'))continue;
    const name=read('plan')||fileName.replace(/\.[^.]+$/,'')||'Importiertes Training';
    const day=dayOf(read('day'));const key=name+'\0'+day;
    if(!plans.has(key))plans.set(key,{name,day,exercises:[]});
    const list=plans.get(key).exercises;
    const ex={id:crypto.randomUUID(),name:read('exercise'),sets:read('sets'),reps:read('reps')||'8–12',restSeconds:read('restSeconds'),recoveryHours:read('recoveryHours'),note:read('note'),optional:/^(1|ja|true|yes)$/i.test(read('optional')??'')};
    if(list.at(-1)?.linkNext)list.at(-1).supersetNext=ex.id;
    ex.linkNext=/^(1|ja|true|yes)$/i.test(read('superset')??'');
    list.push(ex);
  }
  if(!plans.size)throw Error('Keine Übungen gefunden.');
  return [...plans.values()].map(cleanPlan);
}
export async function downloadPlans(plans,type){
  const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const csv=[headers,...plans.flatMap(plan=>plan.exercises.map((ex,i)=>[plan.name,plan.day,ex.name,ex.sets,ex.reps,ex.restSeconds===undefined&&ex.rest?restSeconds(ex):ex.restSeconds,ex.recoveryHours,ex.note,ex.optional?'ja':'',plan.exercises[i+1]&&(ex.supersetNext===plan.exercises[i+1].id||(ex.supersetNext===undefined&&ex.group?.startsWith('Superset')&&ex.group===plan.exercises[i+1].group))?'ja':'']))].map(row=>row.map(quote).join(',')).join('\r\n');
  await saveExport(type==='csv'?'\uFEFF'+csv:JSON.stringify({format:'satzwerk-plans-v1',plans},null,2),'setwright-trainingsplaene.'+type,type==='csv'?'text/csv;charset=utf-8':'application/json');
}
export async function downloadBackup(data){
  const contents=JSON.stringify({format:'satzwerk-backup-v1',exportedAt:new Date().toISOString(),data},null,2);
  await saveExport(contents,'setwright-komplett-'+new Date().toISOString().slice(0,10)+'.json','application/json');
}
export function readBackup(raw){
  const backup=JSON.parse(raw.replace(/^\uFEFF/,''));
  if(backup?.format!=='satzwerk-backup-v1'||!backup.data||typeof backup.data!=='object'||Array.isArray(backup.data))throw Error('Das ist keine vollständige Setwright-Sicherung.');
  const data=backup.data;
  if(!Array.isArray(data.plans)||!Array.isArray(data.history)||!data.sessions||typeof data.sessions!=='object')throw Error('Die Sicherung enthält keine gültigen Trainingsdaten.');
  if(data.archivedPlans!=null&&!Array.isArray(data.archivedPlans))throw Error('Das Planarchiv ist ungültig.');
  if(data.widgets!=null&&!Array.isArray(data.widgets))throw Error('Die Widgetdaten sind ungültig.');
  if(data.prefs!=null&&(typeof data.prefs!=='object'||Array.isArray(data.prefs)))throw Error('Die Einstellungen sind ungültig.');
  return data;
}
export function TransferSheet({onClose,onImport,onRestore,plans,data}){
  const [error,setError]=useState(''),[preview,setPreview]=useState([]),[backup,setBackup]=useState(null);
  const exportFile=async action=>{setError('');try{await action();}catch(cause){setError('Die Datei konnte nicht geteilt werden: '+cause.message);}};
  return <BottomSheet title="Trainingspläne importieren und exportieren" onClose={onClose}>
    <p>Eine vollständige Sicherung enthält Trainingspläne, Verlauf, laufende Einheiten, eigene Übungen, Widgets und Einstellungen.</p>
    <h3>Export</h3>
    <button className="primary full" onClick={()=>exportFile(()=>downloadBackup(data))}>Gesamte App als JSON sichern</button>
    <h3>Import</h3>
    <div className="simple-form"><label>Setwright-Sicherung, CSV oder Plan-JSON importieren<input type="file" accept=".csv,.json,text/csv,application/json" onChange={async event=>{const file=event.target.files?.[0];if(!file)return;setError('');setPreview([]);setBackup(null);try{if(file.size>10_000_000)throw Error('Die Datei darf maximal 10 MB groß sein.');const raw=await file.text();if(raw.includes('"satzwerk-backup-v1"'))setBackup(readBackup(raw));else setPreview(readPlans(raw,file.name));}catch(error){setError(error.message);}}}/></label></div>
    {error&&<p role="alert">{error}</p>}
    {backup&&<><p>Vollständige Sicherung erkannt: {backup.plans.length} Trainingspläne und {backup.history.length} gespeicherte Einheiten. Die aktuellen Daten auf diesem Gerät werden ersetzt.</p><button className="primary full" onClick={()=>onRestore(backup)}>Gesamte App wiederherstellen</button></>}
    {!!preview.length&&<div className="wizard-preview">{preview.map(plan=><p key={plan.id}><strong>{plan.name}</strong><span>{plan.day||'Flexibel'} · {plan.exercises.length} Übungen</span></p>)}</div>}
    {!!preview.length&&<button className="primary full" onClick={()=>onImport(preview)}>Pläne importieren</button>}
    {!!plans.length&&<><h3>Pläne exportieren</h3><div className="wizard-footer"><button className="outline" onClick={()=>exportFile(()=>downloadPlans(plans,'csv'))}>CSV exportieren</button><button className="outline" onClick={()=>exportFile(()=>downloadPlans(plans,'json'))}>JSON exportieren</button></div></>}
  </BottomSheet>;
}
