const modes = ['point','left','bottomBurst','up','down','right','split','sides'];
const isFlight = mode => ['left','right','up','down','split'].includes(mode);
const random = (min,max) => min+Math.random()*(max-min);
let previousMode;
let eventCount=0;

function flight(mode,index,count,width,height) {
  const horizontal = mode==='left'||mode==='right'||mode==='split';
  const backwards = mode==='right'||mode==='up'||(mode==='split'&&index%2===0);
  const primary = horizontal?width:height;
  const cross = horizontal?height:width;
  const lane = .07+.86*(index+Math.random())/count;
  const end = Math.max(.06,Math.min(.94,lane+random(-.26,.26)));
  const bend = random(-.23,.23)*cross;
  const flutter = random(6,24);
  const phase = random(0,Math.PI*2);
  const pace = random(.74,1.3);
  return t => {
    const progress=t**pace;
    const along=backwards?primary+52-(primary+104)*progress:-52+(primary+104)*progress;
    const arc=Math.sin(Math.PI*t);
    const across=Math.max(12,Math.min(cross-12,cross*(lane+(end-lane)*t)+arc*(bend+flutter*Math.sin(phase+t*8))));
    return horizontal?[along,across]:[across,along];
  };
}

function explosion(mode,index,count,box,width,height) {
  let x=box.x+box.width/2, y=box.y+box.height/2;
  let angle=index/count*Math.PI*2+random(-.12,.12);
  if(mode==='bottomBurst'){
    x=width/2;y=height;
    angle=-Math.PI+(index+.5)/count*Math.PI+random(-.12,.12);
  }
  if(mode==='sides'){
    x=index%2?width:0;y=height/2;
    const lane=(Math.floor(index/2)+.5)/Math.ceil(count/2);
    angle=(index%2?Math.PI:0)-Math.PI/2+lane*Math.PI+random(-.12,.12);
  }
  const speed=random(.8,1.65)*Math.max(width,height*.83,300);
  const gravity=Math.max(850,height*1.6);
  const launch=mode==='bottomBurst'?speed*1.22:speed;
  const vx=Math.cos(angle)*launch;
  const vy=Math.sin(angle)*launch;
  const duration=(-vy+Math.sqrt(vy*vy+2*gravity*(height+65-y)))/gravity;
  return {duration:duration*1000,path:t=>{
    const time=t*duration;
    return [x+vx*time,y+vy*time+.5*gravity*time*time];
  }};
}

export function celebrate(button,big=false,symbols=['🦄']) {
  const box=button.getBoundingClientRect();
  const width=document.documentElement.clientWidth;
  const height=document.documentElement.clientHeight;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mainBurst=eventCount++%4===0;
  const choices=modes.filter(mode=>mode!=='point'&&mode!==previousMode&&(previousMode==='point'||isFlight(mode)!==isFlight(previousMode)));
  const mode=reduced||mainBurst?'point':choices[Math.floor(Math.random()*choices.length)];
  if(!reduced)previousMode=mode;
  const stream=isFlight(mode);
  const count=reduced?1:stream?(big?32:24):mode==='sides'||mode==='bottomBurst'?(big?52:44):(big?80:60);
  const layer=document.createElement('div');
  layer.className='burst';
  layer.dataset.mode=mode;
  layer.setAttribute('aria-hidden','true');
  (button.closest('dialog[open]')??document.body).append(layer);
  const animations=[];
  for(let i=0;i<count;i++){
    const particle=document.createElement('span');
    const motion=reduced?{duration:440,path:()=>[box.x+box.width/2,box.y+box.height/2]}:stream?{duration:random(680,1760),path:flight(mode,i,count,width,height)}:explosion(mode,i,count,box,width,height);
    const spin=reduced?0:random(-380,380);
    particle.textContent=symbols[i%symbols.length]||'🦄';
    particle.style.cssText=`left:0;top:0;font-size:${stream?random(17,36):random(20,46)}px`;
    layer.append(particle);
    const frames=Array.from({length:25},(_,j)=>{
      const t=j/24;
      const [x,y]=motion.path(t);
      return {transform:`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${spin*t}deg) scale(${stream?1:.7+Math.min(t*3,.45)})`};
    });
    animations.push(particle.animate(frames,{duration:motion.duration,delay:stream?random(0,470):0,fill:'both'}).finished);
  }
  Promise.allSettled(animations).then(()=>layer.remove());
}
