export function connects(ex,next){
  return !!next&&(ex.supersetNext===next.id||(ex.supersetNext===undefined&&ex.group?.startsWith('Superset')&&ex.group===next.group));
}
export function linkedExercises(exercises,id){
  const at=exercises.findIndex(ex=>ex.id===id);
  if(at<0)return [];
  let start=at,end=at;
  while(start>0&&connects(exercises[start-1],exercises[start]))start--;
  while(end+1<exercises.length&&connects(exercises[end],exercises[end+1]))end++;
  return exercises.slice(start,end+1);
}
export function afterSupersetSet(group,item,session,rows,index){
  const rowsFor=ex=>ex.id===item.id?rows:(session[ex.id]??Array.from({length:ex.sets},()=>({})));
  const workFor=ex=>rowsFor(ex).filter(row=>!row.warmup);
  const position=group.findIndex(ex=>ex.id===item.id);
  const ordered=[...group.slice(position+1),...group.slice(0,position)];
  if(index==null){
    const pending=ordered.find(ex=>rowsFor(ex).some(row=>!row.done));
    return {next:pending,rest:!pending};
  }
  const round=rows.slice(0,index+1).filter(row=>!row.warmup).length-1;
  const pending=ordered.find(ex=>{const row=workFor(ex)[round];return row&&!row.done;});
  if(pending)return {next:pending,rest:false};
  return {next:group.find(ex=>workFor(ex).some(row=>!row.done)),rest:true};
}
