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
export function clipRecorder(){
 const frames=[];
 return {
  push(state){
   if(state.phase==='wait'||state.now<state.begin)return;
   const frame={at:state.at,bikes:state.bikes,call:state.call};
   if(frames.at(-1)?.at===frame.at)frames.pop();
   frames.push(frame);
   while(frames.length>90||frames[0].at<frame.at-6500)frames.shift();
  },
  get length(){return frames.length},
  get duration(){return frames.length?frames.at(-1).at-frames[0].at:0},
  get hits(){return frames.flatMap(f=>f.bikes.filter(b=>b.last?.damage&&b.last.at===f.at).map(()=>f.at-frames[0].at))},
  sample(ms,team){
   const at=frames[0].at+clamp(ms,this.duration);
   const i=frames.findIndex(s=>s.at>=at),right=frames[i],left=frames[Math.max(0,i-1)];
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
 const vocal=call&&at>=call.at?clamp((call.at+1400-at)/250):0;
 return Object.assign(g,{crewAt:at,crew95:[a,b],px:a.x,ex:b.x,ps:a.steer,es:b.steer,me:a.hp,them:b.hp,ammo:a.ammo,
  pAccel:a.accel,eAccel:b.accel,pStop:Math.max(0,-a.accel),eStop:Math.max(0,-b.accel),
  pBrace:brace(a),eBrace:brace(b),pRadio:vocal,eRadio:0,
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
// along the outer lane keeps the passenger, helmet and front wheel in frame.
export function dolly105(camera,bike,far,p){
 const aspect=camera.aspect,d=far?-1:1,arc=(-.86+1.54*p),z=bike.lane-(far?22:0);
 const range=aspect<1?3.45/aspect:4.4,mid=bike.x+.43;
 camera.position.set(mid+Math.sin(arc)*range,1.08+.83*Math.sin(Math.PI*p),z+d*range*Math.cos(arc));
 camera.lookAt(mid,1,z);camera.fov=aspect<1?50:37;
}
export function driveLabel(b,at){
 if(b.assist>at)return phrases.steady+' · '+((b.assist-at)/1000).toFixed(1)+' s';
 if(b.focus>=100)return t('Denge hazır','Steady ready');
 return t('Denge','Stability')+' '+Math.floor(b.focus||0)+'%';
}
// Track personal records on this device. Only finished matches count.
export function driveRecord(state,team){
 const b=state.bikes[team],key='sr.gs105.'+state.map;
 let best={};
 try{best=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const speed=Math.round((b.top||b.speed)*3.6),hits=b.shots?Math.round(100*b.hits/b.shots):0;
 const line=Math.round(clamp((b.aligned||0)/Math.max(1,state.at-state.begin))*100);
 const record={speed:Math.max(best.speed||0,speed),passes:Math.max(best.passes||0,b.passes),links:Math.max(best.links||0,b.links||0)};
 try{localStorage.setItem(key,JSON.stringify(record))}catch{}
 return {record,speed,hits,line};
}
