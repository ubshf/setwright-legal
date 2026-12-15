const SAMPLE_RATE = 22050;
const played = new Set();
const sampleCache = new Map();
const waveCache = new Map();
const audioBufferCache = new WeakMap();
let audioContext;
let suspendTimer;
let mediaPlayers;
let mediaStrikeIndex = 0;

const soundSpecs = {
  boxing: {
    offsets:[0,310,650], pitches:[1,1,1], levels:[1,1,1], duration:1.08,
    // A boxing-round bell has a hard strike and one stable, bright metal ring.
    // Keep the modes inharmonic but remove the detuned duplicate partials that
    // made the previous version sound like a cowbell/synth.
    partials:[[1,0.74,3.8],[2.76,0.38,4.1],[4.31,0.2,5.7],[5.92,0.1,7.4]],
    // A brighter strike reads closer to a boxing bell than the earlier dark tone.
    base:1060, transient:0.035, transientDecay:240,
  },
  chime: {
    offsets:[0,285,590], pitches:[1,1.26,1.5], levels:[0.78,0.88,1], duration:0.88,
    // A clear, tuned chime: simple harmonic overtones and a gentle rising triad.
    partials:[[1,0.72,2.5],[2,0.22,3.8],[3,0.095,5.4],[4,0.035,7.2]],
    base:1046, transient:0.012, transientDecay:260,
  },
  digital: {
    offsets:[0,175,390], pitches:[1.2,1,0.78], levels:[0.82,0.95,1], duration:0.17,
    partials:[[1,0.78,16],[2.01,0.18,20]], base:890, transient:0.035, transientDecay:220,
  },
  wood: {
    offsets:[0,265,580], pitches:[1,0.94,1.08], levels:[1,0.84,0.96], duration:0.29,
    partials:[[1,0.5,22],[0.69,0.3,29],[1.81,0.2,38],[2.7,0.1,50]],
    base:355, transient:0.5, transientDecay:82,
  },
};

const validTone = tone => Object.hasOwn(soundSpecs,tone) ? tone : 'boxing';

function makeSamples(kind,tone='boxing',strike=0) {
  const safeTone=validTone(tone),key=`${kind}:${safeTone}:${strike}`;
  if(sampleCache.has(key))return sampleCache.get(key);
  const preset=soundSpecs[safeTone];
  const duration=kind==='countdown'?0.092:preset.duration;
  const count=Math.floor(SAMPLE_RATE*duration);
  const samples=new Float32Array(count);
  const seedStart=(safeTone+kind).split('').reduce((sum,char)=>sum+char.charCodeAt(0),strike*7919+71);
  let seed=seedStart>>>0;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const pitch=kind==='countdown'?1:(preset.pitches[strike%preset.pitches.length]??1);
  const level=kind==='countdown'?1:(preset.levels[strike%preset.levels.length]??1);
  let peak=0;
  for(let i=0;i<count;i++){
    const time=i/SAMPLE_RATE;
    const attack=1-Math.exp(-time/(kind==='countdown'?0.003:safeTone==='wood'?0.00055:0.0012));
    let value=0;
    if(kind==='countdown'){
      // Short, clear single beep at 3, 2 and 1 seconds; no long ringing tail.
      const envelope=attack*Math.min(1,(duration-time)/0.014);
      value=(Math.sin(2*Math.PI*960*time)*0.9+Math.sin(2*Math.PI*1920*time)*0.1)*envelope;
    }else{
      for(const [ratio,amplitude,decay] of preset.partials){
        const frequency=preset.base*pitch*ratio;
        value+=Math.sin(2*Math.PI*frequency*time)*amplitude*Math.exp(-time*decay)*attack;
      }
      value+=(random()*2-1)*preset.transient*Math.exp(-time*preset.transientDecay)*attack;
    }
    value*=level;
    samples[i]=value;
    peak=Math.max(peak,Math.abs(value));
  }
  const targetPeak=kind==='countdown'?0.52:0.94;
  const scale=peak>0?targetPeak/peak:1;
  for(let i=0;i<samples.length;i++)samples[i]*=scale;
  sampleCache.set(key,samples);
  return samples;
}

function makeWave(kind,tone='boxing',strike=0) {
  const key=`${kind}:${validTone(tone)}:${strike}`;
  if(waveCache.has(key))return waveCache.get(key);
  const samples=makeSamples(kind,tone,strike);
  const bytes=new Uint8Array(44+samples.length*2),view=new DataView(bytes.buffer);
  const write=(offset,value)=>{for(let index=0;index<value.length;index++)view.setUint8(offset+index,value.charCodeAt(index));};
  write(0,'RIFF');view.setUint32(4,bytes.length-8,true);write(8,'WAVE');write(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,SAMPLE_RATE,true);view.setUint32(28,SAMPLE_RATE*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
  write(36,'data');view.setUint32(40,samples.length*2,true);
  for(let index=0;index<samples.length;index++)view.setInt16(44+index*2,Math.max(-1,Math.min(1,samples[index]))*32767,true);
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
  const uri=`data:audio/wav;base64,${btoa(binary)}`;
  waveCache.set(key,uri);
  return uri;
}

function getAudioContext() {
  if(typeof window==='undefined')return null;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return null;
  try{audioContext??=new AudioContextClass({latencyHint:'interactive'});}
  catch{try{audioContext??=new AudioContextClass();}catch{return null;}}
  return audioContext;
}

function suspendWhenIdle(context){
  clearTimeout(suspendTimer);
  suspendTimer=setTimeout(()=>{
    if(context.state==='running')context.suspend().catch(()=>{});
  },1300);
}

function getBuffer(context,kind,tone='boxing',strike=0){
  let cache=audioBufferCache.get(context);
  if(!cache){cache=new Map();audioBufferCache.set(context,cache);}
  const key=`${kind}:${validTone(tone)}:${strike}`;
  if(!cache.has(key)){
    const samples=makeSamples(kind,tone,strike);
    const buffer=context.createBuffer(1,samples.length,SAMPLE_RATE);
    buffer.copyToChannel(samples,0);
    cache.set(key,buffer);
  }
  return cache.get(key);
}

export function primeTimerAudio(tone='boxing'){
  if(tone==='off')return false;
  // Don't claim the system playback session: that creates a lock-screen media
  // player and can interrupt audio from another app (including dictation).
  const context=getAudioContext();
  if(context&&context.state!=='running')context.resume().then(()=>suspendWhenIdle(context)).catch(()=>{});
  else if(context)suspendWhenIdle(context);
  return !!context;
}

function playBuffer(kind,tone='boxing',strike=0,deadline=Infinity){
  const context=getAudioContext();
  if(!context)return false;
  const start=()=>{
    if(document.hidden||Date.now()>deadline)return false;
    try{
      clearTimeout(suspendTimer);
      const source=context.createBufferSource();source.buffer=getBuffer(context,kind,tone,strike);source.connect(context.destination);source.onended=()=>suspendWhenIdle(context);source.start(0);return true;
    }catch{return false;}
  };
  if(context.state!=='running'){
    context.resume().then(()=>{if(context.state==='running')start();}).catch(()=>{});
    return true;
  }
  return start();
}

function playCountdown(deadline){return playBuffer('countdown','boxing',0,deadline);}

function playEndStrike(tone='boxing',strike=0,deadline){return playBuffer('end',validTone(tone),strike,deadline);}

export function previewRestSound(tone='boxing'){
  if(tone==='off')return;
  const safeTone=validTone(tone),offsets=soundSpecs[safeTone].offsets;
  playEndStrike(safeTone,0);
  offsets.slice(1).forEach((offset,index)=>setTimeout(()=>playEndStrike(safeTone,index+1),offset));
}

export function scheduleRestSounds(until,tone='boxing'){
  if(!until||tone==='off')return()=>{};
  const safeTone=validTone(tone),timers=[];
  let cancelled=false;
  const schedule=(timestamp,id,callback)=>{
    const key=`${until}-${id}`;
    if(played.has(key)||timestamp<Date.now())return;
    const timer=setTimeout(()=>{
      if(cancelled||played.has(key)||document.hidden||Date.now()-timestamp>450)return;
      played.add(key);if(played.size>64)played.delete(played.values().next().value);
      callback(timestamp+450);
    },timestamp-Date.now());
    timers.push(timer);
  };
  const now=Date.now();
  if(until<=now){
    if(!document.hidden&&now-until<15000&&!played.has(`${until}-end-0`)){
      soundSpecs[safeTone].offsets.forEach((_,index)=>played.add(`${until}-end-${index}`));
      playEndStrike(safeTone,0,now+1000);
      try { navigator.vibrate?.([80,40,80]); } catch {}
    }
  }else{
    // Exactly three countdown pips while 3, 2 and 1 seconds remain.
    // The timer reaching zero only starts the selected rest-end sound.
    [3,2,1].forEach(seconds=>{
      const timestamp=until-seconds*1000;
      if(timestamp>=now&&timestamp<until)schedule(timestamp,`countdown-${seconds}`,playCountdown);
    });
    soundSpecs[safeTone].offsets.forEach((offset,index)=>schedule(until+offset,`end-${index}`,deadline=>{
      if(index===0)try { navigator.vibrate?.([80,40,80]); } catch {}
      playEndStrike(safeTone,index,deadline);
    }));
  }
  return()=>{cancelled=true;timers.forEach(clearTimeout);};
}
