import {tuck115} from './sprint115.js';
import {t} from './i18n.js';
const clamp=(v,hi=1)=>Math.max(0,Math.min(hi,v));
const fields=['x','lane','lean','steer','accel','speed','line','dx','dy','distance','jolt'];
// Render the same continuous path between received bike poses in the game
// and replay. Discrete events such as an impact must never appear early.
export function tweenBike(before,after,f,live=false){
 if(!before||f>=1)return after;
 const out={...(live?after:before)};
 for(const key of fields)out[key]=before[key]+(after[key]-before[key])*f;
 return out;
}
export function clipRecorder(windowMs=6500){
 const frames=[];
 return {
  push(state){
   if(state.phase==='wait')return;
   // A single countdown snapshot anchors every camera at the same 0 m mark.
   if(state.now<state.begin&&frames.length)return;
   const frame={at:state.at,bikes:state.bikes,call:state.call};
   if(frames.at(-1)?.at===frame.at)frames.pop();
   frames.push(frame);
   while(frames.length>Math.ceil(windowMs/50)+2||frames[0].at<frame.at-windowMs)frames.shift();
  },
  get length(){return frames.length},
  get duration(){return frames.length?frames.at(-1).at-frames[0].at:0},
  events(team){
   const events=[],seen=[0,0],boost=[0,0],kick=[0,0],passes=[0,0],gates=[0,0];
   for(const frame of frames)for(const side of [0,1]){
    const b=frame.bikes[team^side],at=frame.at-frames[0].at;
    if(b.last?.damage&&b.last.at>seen[side]){
     seen[side]=b.last.at;
     events.push({side,at,word:b.last.combo?t('Takım kombosu','Team combo'):b.last.head?t('Kafa vuruşu','Headshot'):t('İsabet','Hit')});
    }
    if(b.tuck>boost[side]){boost[side]=b.tuck;events.push({side,at,word:t('Atak','Boost')})}
    if(b.kicks>kick[side]){kick[side]=b.kicks;events.push({side,at,word:t('Takip ivmesi','Pursuit surge')})}
    if(b.passes>passes[side]){passes[side]=b.passes;events.push({side,at,word:t('Sollama','Pass')})}
    if(b.splits?.length>gates[side]){gates[side]=b.splits.length;events.push({side,at,word:250*b.splits.length+' m'})}
   }
   return events;
  },
  get hits(){return frames.flatMap(f=>f.bikes.filter(b=>b.last?.damage&&b.last.at===f.at).map(()=>f.at-frames[0].at))},
  sample(ms,team){
   const at=frames[0].at+clamp(ms,this.duration);
   let lo=0,hi=frames.length-1;
   while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(frames[mid].at<at)lo=mid+1;else hi=mid;
   }
   const right=frames[lo],left=frames[Math.max(0,lo-1)];
   const f=right===left?1:(at-left.at)/(right.at-left.at);
   const bike=n=>tweenBike(left.bikes[n],right.bikes[n],f);
   return {a:bike(team),b:bike(team^1),at,call:(f>=1?right:left).call};
  }
 };
}
export function crewPose(g,a,b,at,begin,view,call){
 const elapsed=Math.max(0,at-begin)*.001;
 const recoil=v=>v.last&&at>=v.last.at?clamp(1-(at-v.last.at)*.0032):0;
 const brace=v=>clamp(((v.assist||0)-at)/300)*clamp((at+2500-(v.assist||0))/180);
 const sync=v=>v.syncUntil&&at>=v.syncUntil-1100?clamp((v.syncUntil-at)/1100):0;
 const vocal=call&&at>=call.at?clamp((call.at+1400-at)/250):0;
 return Object.assign(g,{crewAt:at,crew95:[a,b],px:a.x,ex:b.x,ps:a.steer,es:b.steer,me:a.hp,them:b.hp,ammo:a.ammo,
  pAccel:a.accel,eAccel:b.accel,pStop:Math.max(0,-a.accel),eStop:Math.max(0,-b.accel),
  pSync:sync(a),eSync:sync(b),pTuck:tuck115(a,at),eTuck:tuck115(b,at),pBrace:brace(a),eBrace:brace(b),pRadio:vocal,eRadio:0,
  pGesture:a.mark>at?clamp(1-(a.mark-2600-at)/1000):0,eGesture:b.mark>at?clamp(1-(b.mark-2600-at)/1000):0,
  injured:b.last?.damage? .45*recoil(b):0,stun:a.last?.damage? .32*recoil(a):0,
  pLoad:a.reload?elapsed+(a.reload-at)/1000-1.9:-10,eLoad:b.reload?elapsed+(b.reload-at)/1000-1.9:-10,
  roadTime:(a.distance+b.distance)/40,rideSpeed:a.speed,t:elapsed,worldTime:elapsed,zoom:view===2?1:0,chase:view===1,
  recoil:recoil(a),eRecoil:recoil(b)});
}
export const phrases={
 hold:t('Çizgiyi tut','Hold the line'),attack:t('Şimdi ateş et','Fire now'),reload:t('Dolduruyorum','Reloading'),
 pass:t('Solluyorum','Passing'),duck:t('Fren yap','Brake'),steady:t('Denge aktif','Steady aim')
};
// Replay follows bike sockets rather than a screen crop. A small dolly
// from the median faces the gunner, avoiding the tunnel wall, guardrail and gantries.
export function dolly105(camera,bike,far,p){
 const aspect=camera.aspect,d=far?1:-1,arc=(-.86+1.54*p),z=bike.lane-(far?22:0);
 // Keep wheels and helmet above the time slider; widen before the finish.
 const gate=Math.min(1,Math.max(0,(bike.distance-695)/48))*(bike.splits?.length>=2?1:0);
 const range=aspect<1?Math.min(12,3.7/aspect):5.3+1.05*gate,mid=bike.x+.43;
 camera.position.set(mid+Math.sin(arc)*range,1.08+.83*Math.sin(Math.PI*p),z+d*range*Math.cos(arc));
 camera.lookAt(mid,.81+.14*gate,z);camera.fov=aspect<1?50:40+3*gate;
}
export function driveLabel(b,at){
 if(b.assist>at)return phrases.steady+' · '+((b.assist-at)/1000).toFixed(1)+' s';
 if(b.focus>=100)return t('Denge hazır','Steady ready');
 return t('Denge','Stability')+' '+Math.floor(b.focus||0)+'%';
}
// Track personal records on this device. Only finished matches count.
export function driveRecord(state,team){
 const b=state.bikes[team],key=(state.sprint?'sr.speed115.':'sr.gs105.')+state.map;
 let best={};
 try{best=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const speed=Math.round((b.top||b.speed)*3.6),hits=b.shots?Math.round(100*b.hits/b.shots):0;
 const line=Math.round(clamp((b.aligned||0)/Math.max(1,state.at-state.begin))*100);
 const record={speed:Math.max(best.speed||0,speed),passes:Math.max(best.passes||0,b.passes),links:Math.max(best.links||0,b.links||0)};
 try{localStorage.setItem(key,JSON.stringify(record))}catch{}
 return {record,speed,hits,line};
}

// One chart per result. Read the same time-indexed tape as the replay;
// neither the chart nor the viewer issues network or simulation commands.
export function speedGraph135(tape,team){
 const curves=[[],[]],max=45;
 for(let i=0;i<=100;i++){
  const {a,b}=tape.sample(tape.duration*i/100,team);
  for(const [side,v] of [a,b].entries()){
   const y=49-45*clamp((v.speed||0)/max);
   curves[side].push((i?'L':'M')+4*i+' '+y.toFixed(1));
  }
 }
 const path=(side,color)=>'<path d="'+curves[side].join('')+'" stroke="'+color+'" opacity="'+(side?.83:1)+'"/>';
 return '<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 52" fill="none" stroke-width="2.5" stroke-linejoin="round">'+
  '<path d="M0 16H400M0 33H400M100 0V52M200 0V52M300 0V52" stroke="#7393ad" opacity=".24" stroke-width="1" stroke-dasharray="4 4"/>'+
  path(1,'#ff907f')+path(0,'#61f5da')+'</svg>';
}
