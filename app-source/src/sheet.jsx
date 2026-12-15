import React, { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { currentLocale } from './i18n';

let openSheets=0;
let previousOverflow;
export function BottomSheet({title, onClose, children, tall = false, className = '', dismissible = true, hideHeader = false, initialFocusRef = null}) {
  const panel = useRef(null);
  const start = useRef(null);
  const [offset,setOffset] = useState(0);
  useEffect(() => {
    panel.current.showModal();
    initialFocusRef?.current?.focus({preventScroll:true});
    if(openSheets++===0){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}
    return ()=>{if(--openSheets===0)document.body.style.overflow=previousOverflow;};
  }, []);
  const end = event => {
    if (dismissible && start.current != null && event.clientY-start.current > 65) onClose();
    start.current = null;
    setOffset(0);
  };
  return <dialog ref={panel} className={'bottom-sheet'+(tall?' tall-sheet':'')+(className?' '+className:'')} aria-label={title} onCancel={event => {event.preventDefault();if(dismissible)onClose();}} onClick={event => {if(dismissible&&event.target===event.currentTarget)onClose();}}>
    <div className="bottom-content" style={{'--drag':offset+'px'}}>
      <div className="grip" aria-hidden="true" onPointerDown={event=>{if(!dismissible)return;start.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}}
        onPointerMove={event=>{if(dismissible&&start.current!=null)setOffset(Math.max(0,event.clientY-start.current));}} onPointerUp={end} onPointerCancel={()=>{start.current=null;setOffset(0);}}><i/></div>
      {!hideHeader&&<header><h2>{title}</h2>{dismissible&&<button className="icon-btn" type="button" aria-label="Schließen" onClick={onClose}><X size={20}/></button>}</header>}
      {children}
    </div>
  </dialog>;
}

export function ChoiceSheet({title,options,value,onSave,onClose}){
  return <BottomSheet title={title} onClose={onClose}><div className="stat-options">{options.map(([id,label])=><button key={id} type="button" aria-pressed={id===value} onClick={()=>onSave(id)}>{label}{id===value&&<Check size={18}/>}</button>)}</div></BottomSheet>;
}
export function NumberSheet({title,value,unit,step=1,max=1800,decimal=false,clear=false,wheelOnly=false,replaceOnFirstInput=false,compact=false,tabs=null,activeTab=null,onTab,getTabValue,onRemove,autoSave=false,onChange,onSave,onClose}){
  const locale=currentLocale();
  const format=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
  const decimalMark=locale==='en-US'?'.':',';
  const [draft,setDraft]=useState(value==null||value===''?'':String(value));
  const [replace,setReplace]=useState(replaceOnFirstInput);
  const gesture=useRef(null);
  const [reelOffset,setReelOffset]=useState(0);
  const [pressed,setPressed]=useState(null);
  const wheelRef=useRef(null);
  useEffect(()=>{if(!pressed)return;const timeout=setTimeout(()=>setPressed(null),155);return()=>clearTimeout(timeout);},[pressed]);
  const set=value=>{setDraft(value);setReplace(false);onChange?.(value===''?'':Math.min(max,Math.max(0,Number(value)||0)));};
  const move=(delta,base=Number(draft)||0)=>set(String(Number(Math.min(max,Math.max(0,base+delta*step)).toFixed(2))));
  const type=key=>{
    if(key==='⌫'){set(replace?'':draft.slice(0,-1));return;}
    const current=replace?'':draft;
    if((key===','||key==='.')&&(!decimal||current.includes('.')))return;
    if(current.length>=8)return;
    const next=key===','||key==='.'?(current||'0')+'.':(current==='0'?'':current)+key;
    if(Number(next)<=max)set(next);
  };
  const sheetClass=compact||autoSave?'number-entry-sheet':'';
  return <BottomSheet title={title} onClose={onClose} hideHeader={compact||autoSave} initialFocusRef={compact?wheelRef:null} className={sheetClass}>
    {tabs&&<div className="felix-mode-list two-tabs">{tabs.map(([mode,label])=><button key={mode} type="button" className="outline" aria-pressed={mode===activeTab} onClick={()=>{const next=getTabValue?.(mode);setDraft(next==null||next===''?'':String(next));setReplace(replaceOnFirstInput);onTab?.(mode);}}>{label}</button>)}</div>}
    <div className={'number-wheel'+(wheelOnly?' reel-wheel':'')}><button className={'quiet'+(compact?' wheel-step':'')} aria-label="Wert verringern" onClick={()=>move(-1)}><Minus size={21}/></button>
      <div ref={wheelRef} className="wheel-value" role="spinbutton" tabIndex={0} aria-label={title} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Number(draft)||0}
        onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(e.key==='ArrowUp'?1:-1);}else if(/^[0-9]$/.test(e.key))type(e.key);else if(e.key==='Backspace')type('⌫');else if(e.key===','||e.key==='.')type(decimalMark);}}
        onWheel={e=>move(e.deltaY>0?1:-1)}
        onPointerDown={e=>{gesture.current={y:e.clientY,base:Number(draft)||0};e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{if(gesture.current){const travel=gesture.current.y-e.clientY;const stride=wheelOnly?42:21;const offset=Math.round(travel/stride);if(wheelOnly)setReelOffset(offset*stride-travel);if(offset||gesture.current.moved){gesture.current.moved=true;move(offset,gesture.current.base);}}}}
        onPointerUp={()=>{gesture.current=null;setReelOffset(0);}} onPointerCancel={()=>{gesture.current=null;setReelOffset(0);}}>
        <div className="wheel-track" style={{transform:reelOffset?`translateY(${reelOffset}px)`:undefined}}>
        <small aria-hidden="true">{format.format(Math.max(0,(Number(draft)||0)-step))}</small><strong>{draft===''?'–':draft.replace('.',decimalMark)}{unit&&<span> {unit}</span>}</strong><small aria-hidden="true">{format.format(Math.min(max,(Number(draft)||0)+step))}</small></div>
      </div><button className={'quiet'+(compact?' wheel-step':'')} aria-label="Wert erhöhen" onClick={()=>move(1)}><Plus size={21}/></button></div>
    <div className="keypad">{['1','2','3','4','5','6','7','8','9',decimalMark,'0','⌫'].map(key=><button key={key} type="button" disabled={!decimal&&key===decimalMark} aria-label={key==='⌫'?(locale==='en-US'?'Delete digit':'Ziffer löschen'):key} data-pulsed={pressed?.key===key} onClick={()=>{type(key);setPressed({key});}}>{key}</button>)}</div>
    {!compact&&!autoSave&&<button className="primary full" type="button" onClick={()=>onSave?.(draft===''&&clear?'':Math.min(max,Math.max(0,Number(draft)||0)))}>Übernehmen</button>}
    {onRemove&&<button className="quiet full felix-extra-remove" type="button" onClick={onRemove}>Zusatzgewicht entfernen</button>}
  </BottomSheet>;
}

const categories = {
  Training:['🦄','💪','🏋️','⚡','🔥','🏆','🎯','🚀','🥇','🤸','🦾','⏱️'],
  Gesichter:['😎','🤩','🥳','😈','🤯','🤘','👏','😂','😻','🥹','🙌','💯'],
  Tiere:['🦄','🐉','🦖','🦁','🐯','🐺','🐻','🦊','🐸','🐙','🐝','🦋'],
  Effekte:['✨','🎉','🌈','⭐','💫','💥','🎆','🎊','🌟','🪩','☄️','💎'],
};
export function EmojiSheet({symbols, onAdd, onClose}) {
  const [category,setCategory] = useState('Training');
  const [custom,setCustom] = useState('');
  const [picked,setPicked] = useState([]);
  const graphemes = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(custom.trim())].map(item=>item.segment) : Array.from(custom.trim());
  const all=[...new Set([...picked,...graphemes.filter(symbol=>/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Presentation}\u20e3]/u.test(symbol))])].filter(symbol=>!symbols.includes(symbol));
  return <BottomSheet title="Emoji hinzufügen" onClose={onClose}>
    <div className="emoji-tabs">{Object.keys(categories).map(name=><button key={name} className="outline" aria-pressed={name===category} onClick={()=>setCategory(name)}>{name}</button>)}</div>
    <div className="emoji-picker picker-library">{categories[category].map(symbol=><button key={symbol} type="button" disabled={symbols.includes(symbol)} aria-pressed={picked.includes(symbol)} onClick={()=>setPicked(current=>current.includes(symbol)?current.filter(item=>item!==symbol):[...current,symbol])}>{symbol}</button>)}</div>
    <label className="custom-emoji">Eigene Emojis<input value={custom} placeholder="Emoji eingeben oder einfügen" onChange={event=>setCustom(event.target.value)}/></label>
    <button type="button" className="primary full" disabled={!all.length} onClick={()=>onAdd(all)}>Hinzufügen{all.length>0&&' · '+all.length}</button>
  </BottomSheet>;
}
