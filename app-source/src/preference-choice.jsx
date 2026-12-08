import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';

export function PreferenceChoice({ label, value, options, onChange, displayValue }) {
  const trigger = useRef(null);
  const popup = useRef(null);
  const [position, setPosition] = useState(null);

  useEffect(() => {
    if (!position) return;
    const dialog = popup.current;
    dialog.showModal();
    const close = () => setPosition(null);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('resize', close);
      if (dialog.open) dialog.close();
      trigger.current?.focus({ preventScroll: true });
    };
  }, [position]);

  function open() {
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(256, window.innerWidth - 24);
    const height = Math.min(480, window.innerHeight * 0.56, 60 + options.length * 52);
    const below = rect.bottom + height + 12 <= window.innerHeight;
    const top = below ? rect.bottom + 5 : Math.max(12, Math.min(rect.top - height - 5, window.innerHeight - height - 12));
    setPosition({ width, top, left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)) });
  }

  return <>
    <button ref={trigger} className="pref-row flat-setting" type="button" aria-haspopup="dialog" aria-expanded={Boolean(position)} onClick={open}>
      {label}<strong>{displayValue ?? options.find(([key]) => key === value)?.[1]} <ChevronRight size={16}/></strong>
    </button>
    {position && <dialog ref={popup} className="preference-popover" style={position} aria-label={label}
      onCancel={event => { event.preventDefault(); setPosition(null); }}
      onClick={event => { if (event.target === event.currentTarget) setPosition(null); }}>
      <div className="preference-popover-content">
        <h3>{label}</h3>
        {options.map(([key, text]) => <button key={key} type="button" aria-pressed={key === value} onClick={() => {
          onChange(key);
          setPosition(null);
        }}>
          {text}{key === value && <Check size={17} aria-hidden="true"/>}
        </button>)}
      </div>
    </dialog>}
  </>;
}
