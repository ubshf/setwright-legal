export function restSeconds(ex,globalSeconds=120) {
  if(ex.restSeconds!==undefined&&ex.restSeconds!==null)return Number(ex.restSeconds);
  if(ex.restSeconds===null)return globalSeconds;
  const legacy=ex.rest?.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*(min|sek)/i);
  return legacy?Number(legacy[2]??legacy[1])*(legacy[3].toLowerCase()==='min'?60:1):globalSeconds;
}
export function formatTime(seconds) {
  const count=Math.max(0,Math.floor(seconds));
  const parts=[Math.floor(count/3600),Math.floor(count/60)%60,count%60];
  return (parts[0]?parts:parts.slice(1)).map(value=>String(value).padStart(2,'0')).join(':');
}
