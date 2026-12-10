"""Apply the isolated Felix test changes to the exact shipped workout17 bundle.

The archived JSX predates some shipped workout interactions, so a full rebuild
would overwrite unrelated behavior. Every replacement below asserts one match.
"""
from pathlib import Path

bundle = Path('assets/index-workout17.js')
text = bundle.read_text()


def change(old, new):
    global text
    count = text.count(old)
    if count != 1:
        raise RuntimeError(f'expected one bundle match, found {count}: {old[:90]}')
    text = text.replace(old, new, 1)


# The first key press appends to the wheel value, including the decimal mark.
change('[v,y]=(0,yl.useState)(!0)', '[v,y]=(0,yl.useState)(!1)')

# A load with unknown add-on plates has no invented kilogram value.
change('function Pf({ex:e,rows:t,',
       'function felixKnownLoad(e){return Math.max(0,Number(e?.kg)||0)+Math.max(0,Number(e?.extraKg)||0)}'
       'function felixExerciseName(e,t){return t?`${t} ${e.replace(/^(Barbell|Dumbbell|Kettlebell|Smith|Langhantel|Kurzhantel|Kabelzug|Maschine)\\s+/i,``)}`:e}'
       'function Pf({ex:e,rows:t,')
change('[_,v]=(0,Ff.useState)(null),[y,b]=',
       '[_,v]=(0,Ff.useState)(null),[felixExtra,setFelixExtra]=(0,Ff.useState)(null),'
       '[felixMode,setFelixMode]=(0,Ff.useState)(`none`),[felixAmount,setFelixAmount]=(0,Ff.useState)(``),'
       '[felixEquipment,setFelixEquipment]=(0,Ff.useState)(!1),[felixCustom,setFelixCustom]=(0,Ff.useState)(``),[y,b]=')
change('se=e=>e===``||e==null?``:Number((Number(e)*(o===`lb`?If:1)).toFixed(2));return(0,Q.jsxs)',
       'se=e=>e===``||e==null?``:Number((Number(e)*(o===`lb`?If:1)).toFixed(2)),'
       'felixSetEquipment=t=>{n(ie.map(e=>({...e,equipment:t}))),setFelixEquipment(!1)};return(0,Q.jsxs)')
change('(0,Q.jsx)(`h1`,{children:e.name})',
       '(0,Q.jsx)(`h1`,{children:felixExerciseName(e.name,ie[0]?.equipment)} )')
change('className:`setline session-set `+(w===t?`swiped`:``),onPointerDown:',
       'className:`setline session-set `+(w===t?`swiped`:``),'
       '"data-extra":e.extraPlates?`+ ${e.extraPlates} ${e.extraPlates===1?`Scheibe`:`Scheiben`} · Gewicht unbekannt`:Number(e.extraKg)>0?`+ ${m.format(se(e.extraKg))} ${o}`:void 0,'
       'onPointerDown:')
change('(0,Q.jsx)(`button`,{className:`danger`,onClick:()=>oe(_),children:`Satz entfernen`})',
       '(0,Q.jsx)(`button`,{className:`outline`,onClick:()=>{'
       'let e=ie[_];setFelixMode(e.extraPlates?`plates`:Number(e.extraKg)>0?`kg`:`none`),'
       'setFelixAmount(e.extraPlates?String(e.extraPlates):Number(e.extraKg)>0?String(se(e.extraKg)):``),'
       'setFelixExtra(_),v(null)},children:`Zusatzgewicht${ie[_].extraPlates?` · ${ie[_].extraPlates} Scheibe(n)`:Number(ie[_].extraKg)>0?` · +${m.format(se(ie[_].extraKg))} ${o}`:``}`}),'
       '(0,Q.jsx)(`button`,{className:`danger`,onClick:()=>oe(_),children:`Satz entfernen`})')
change('y&&(0,Q.jsxs)(hl,{title:e.name,',
       'felixExtra!==null&&(0,Q.jsxs)(hl,{title:`Zusatzgewicht · Satz ${felixExtra+1}`,onClose:()=>setFelixExtra(null),children:['
       '(0,Q.jsx)(`p`,{children:`Wähle bekannte Zusatzlast oder die Anzahl unbekannter Scheiben. Nur bekannte Kilogramm zählen zum Volumen.`}),'
       '(0,Q.jsx)(`div`,{className:`felix-mode-list`,children:[[`none`,`Keines`],[`kg`,`Zusätzliche ${o}`],[`plates`,`Scheiben · Gewicht unbekannt`]].map(([e,t])=>(0,Q.jsx)(`button`,{className:`outline`,type:`button`,"aria-pressed":felixMode===e,onClick:()=>{setFelixMode(e),setFelixAmount(``)},children:t},e))}),'
       'felixMode!==`none`&&(0,Q.jsx)(`label`,{className:`felix-entry`,children:felixMode===`kg`?`Zusätzliche ${o}`:`Anzahl Scheiben`} ),'
       'felixMode!==`none`&&(0,Q.jsx)(`input`,{className:`felix-number-input`,type:`text`,inputMode:felixMode===`kg`?`decimal`:`numeric`,value:felixAmount,placeholder:felixMode===`kg`?`z. B. 0,25`:`z. B. 1`,onChange:e=>setFelixAmount(e.target.value)}),'
       '(0,Q.jsx)(`button`,{className:`primary full`,disabled:felixMode!==`none`&&(!(Number(felixAmount.replace(`,`,`.`))>0)||felixMode===`plates`&&!Number.isInteger(Number(felixAmount))),onClick:()=>{let e=Number(felixAmount.replace(`,`,`.`));ae(felixExtra,{extraKg:felixMode===`kg`?Number((e/(o===`lb`?If:1)).toFixed(8)):0,extraPlates:felixMode===`plates`?e:0}),setFelixExtra(null)},children:`Übernehmen`})]}),'
       'felixEquipment&&(0,Q.jsxs)(hl,{title:`Equipment`,onClose:()=>setFelixEquipment(!1),children:['
       '(0,Q.jsx)(`div`,{className:`felix-equipment-list`,children:[`Keines`,`Langhantel`,`Kurzhantel`,`Kettlebell`,`Smith`,`Maschine`,`Kabelzug`].map(t=>(0,Q.jsx)(`button`,{className:`outline`,onClick:()=>felixSetEquipment(t===`Keines`?``:t),children:t},t))}),'
       '(0,Q.jsx)(`input`,{className:`felix-number-input`,value:felixCustom,maxLength:40,placeholder:`Anderes Equipment oder Griff`,onChange:e=>setFelixCustom(e.target.value)}),'
       '(0,Q.jsx)(`button`,{className:`primary full`,disabled:!felixCustom.trim(),onClick:()=>felixSetEquipment(felixCustom.trim()),children:`Übernehmen`})]}),'
       'y&&(0,Q.jsxs)(hl,{title:e.name,')
change('(0,Q.jsxs)(`button`,{className:`outline`,onClick:s,children:[`Fortschritt ansehen `',
       '(0,Q.jsx)(`button`,{className:`outline`,onClick:()=>{b(!1),setFelixCustom(ie[0]?.equipment||``),setFelixEquipment(!0)},children:`Equipment wählen`}),'
       '(0,Q.jsxs)(`button`,{className:`outline`,onClick:s,children:[`Fortschritt ansehen `')

# Stats are based on completed work sets only; known extra load counts once.
change('Math.max(...e.map(e=>Number(e.kg)))', 'Math.max(...e.map(felixKnownLoad))')
change('e=>e.reduce((e,t)=>e+Number(t.kg)*Number(t.reps),0)',
       'e=>e.reduce((e,t)=>e+felixKnownLoad(t)*Math.max(0,Number(t.reps)||0),0)')
change('Number(e.kg)*(Number(e.reps)===1?1:1+Number(e.reps)/30)',
       'felixKnownLoad(e)*(Number(e.reps)===1?1:1+Number(e.reps)/30)')
change('new Map(Array.from(c.values(),e=>[l(e),e]))',
       'new Map([...e.flatMap(t=>t.exercises.map(e=>e.name)),...c.values()].map(e=>[l(e),e]))')
change('new Intl.NumberFormat(a,{maximumFractionDigits:1}),s=new Intl.DateTimeFormat(a,{day:`numeric`,month:`short`})',
       'new Intl.NumberFormat(a,{maximumFractionDigits:2}),s=new Intl.DateTimeFormat(a,{day:`numeric`,month:`short`})')
change('e.exercises.filter(e=>l(c.get(e.id)??e.name)===w)',
       'e.exercises.filter(e=>l(e.name||c.get(e.id))===w)')
change('(0,Y.jsxs)(`p`,{children:[s.format(k[0].at),` – `,s.format(k.at(-1).at),` · Nur Arbeitssätze`]})]}):(0,Y.jsx)(`p`,{children:`Für diese Auswahl sind noch keine passenden Sätze gespeichert.`})',
       '(0,Y.jsxs)(`p`,{children:[s.format(k[0].at),` – `,s.format(k.at(-1).at),` · Nur Arbeitssätze`]}),'
       'y===`volume`&&e.some(t=>+new Date(t.at)>=O&&t.exercises.some(t=>l(t.name||c.get(t.id))===w&&t.rows.some(t=>t?.done&&!t.warmup&&Number(t.extraPlates)>0)))&&(0,Y.jsx)(`p`,{children:`Unbekannte Zusatzscheiben sind im kg-Volumen nicht enthalten.`})]}):(0,Y.jsx)(`p`,{children:`Für diese Auswahl sind noch keine passenden Sätze gespeichert.`})')

# The normal finish action has no extra confirmation. Discard requires one.
change('name:e.name,rows:et[e.id]??[]',
       'name:felixExerciseName(e.name,et[e.id]?.[0]?.equipment),rows:et[e.id]??[]')
change('(0,n.jsx)(`strong`,{children:t.name}),(0,n.jsxs)(`small`,{children:[Lf(a,t)',
       '(0,n.jsx)(`strong`,{children:felixExerciseName(t.name,a?.[0]?.equipment)}),(0,n.jsxs)(`small`,{children:[Lf(a,t)')
change('children:(0,n.jsx)(`button`,{className:Ft?`outline`:`primary`,onClick:Ft?It:nt,children:Ft?`Fertig`:Pt?`Laufendes Training öffnen`:`Start`})',
       'children:[Ft&&(0,n.jsx)(`button`,{className:`circle discard-session`,"aria-label":`Einheit verwerfen`,onClick:()=>qe(`discard`),children:(0,n.jsx)(`svg`,{width:19,height:19,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:2,strokeLinecap:`round`,children:(0,n.jsx)(`path`,{d:`M18 6 6 18 M6 6 18 18`})})}),(0,n.jsx)(`button`,{className:Ft?`outline`:`primary`,onClick:Ft?ft?St:It:nt,children:Ft?`Fertig`:Pt?`Laufendes Training öffnen`:`Start`})]')
change('Ke===`discard`&&(0,n.jsxs)(hl,{title:`Einheit verwerfen?`,onClose:()=>qe(`choose`)',
       'Ke===`discard`&&(0,n.jsxs)(hl,{title:`Einheit verwerfen?`,onClose:()=>qe(!1)')
change('onClick:()=>qe(`choose`),children:`Zurück`',
       'onClick:()=>qe(!1),children:`Zurück`')

bundle.write_text(text)
