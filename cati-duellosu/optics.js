import {gearParts,tuneGun,skyConditions,windShift} from './ballistics.js';
import {weapons} from './rules.js';
import {t} from './i18n.js';

const TAU=Math.PI*2, limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const pref='catiduello.aim.v1';
let gain=1, gyro=false, previous, request=0, timer, offsetX=0,offsetY=0;
try{const n=Number(localStorage.getItem(pref));if(n>=.35&&n<=2)gain=n}catch{}
function calibrate(){previous=null;offsetX=offsetY=0}
function onTilt(e){
 if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 const a=(window.screen?.orientation?.angle??window.orientation??0)*Math.PI/180;
 const last=previous;
 previous={b:e.beta,g:e.gamma,a};
 if(!last||a!==last.a||document.hidden)return;
 const u=e.gamma-last.g,v=e.beta-last.b;
 if(Math.abs(u)+Math.abs(v)>24)return;
 offsetX+=u*Math.cos(a)+v*Math.sin(a);
 offsetY+=v*Math.cos(a)-u*Math.sin(a);
}
// Device permission is requested from the toggle gesture only. No samples leave the device.
export const aimPrefs={
 sensitivity:()=>gain,
 set(n){gain=limit(Number(n)||1,.35,2);try{localStorage.setItem(pref,String(gain))}catch{}},
 enabled:()=>gyro,calibrate,
 async toggle(status){
  const id=++request;
  clearTimeout(timer);
  function stop(message){
   window.removeEventListener('deviceorientation',onTilt);gyro=false;calibrate();status(message);
  }
  if(gyro)return stop(t('Jiroskop kapalı','Gyro off'));
  const device=window.DeviceOrientationEvent;
  const unavailable=t('Hareket verisi yok. Dokunarak nişan alabilirsin.','No motion data. Touch aiming is available.');
  if(!device)return stop(unavailable);
  try{
   if(typeof device.requestPermission==='function'){
    const permission=await device.requestPermission();
    if(id!==request)return;
    if(permission!=='granted')return stop(t('Hareket izni verilmedi.','Motion permission denied.'));
   }
   calibrate();gyro=true;
   window.addEventListener('deviceorientation',onTilt);
   status(t('Jiroskop açık · Cihazı hafifçe eğ.','Gyro on · Tilt gently.'));
   timer=setTimeout(()=>{if(id===request&&!previous&&!document.hidden)stop(unavailable)},4500);
  }catch{if(id===request)stop(unavailable)}
 }
};
function climate(kind){
 return {clear:t('Açık','Clear'),fog:t('Sis','Fog'),rain:t('Yağmur','Rain'),storm:t('Fırtına','Storm'),
  dust:t('Kum fırtınası','Dust storm'),snow:t('Kar','Snow'),wind:t('Rüzgâr','Wind')}[kind];
}
function driftText(d){
 return d?(d>0?'→ ':'← ')+Math.round(Math.abs(d)*100)+' cm':t('Sakin','Calm');
}
function shotText(s){
 const kind={body:t('Gövde','Body'),head:t('Kafa','Head'),miss:t('Iska','Miss'),
  block:t('Siper','Cover'),blast:t('Patlama','Blast'),crate:t('Sandık','Crate')}[s.kind]||t('Atış','Shot');
 const result=s.damage?' −'+s.damage:s.kind==='miss'&&Math.abs(s.dx)>.36?
  ' '+Math.round(Math.abs(s.dx)*100)+' cm '+(s.dx>0?t('sağ','right'):t('sol','left')):'';
 return kind+result+'  ·  '+t('Sapma ','Drift ')+driftText(s.shift);
}
function element(tag,id,root){
 const el=document.createElement(tag);el.id=id;root.append(el);return el;
}
// Water travels on the lens, independently of the magnified scene. Keep
// liquid area and momentum when a sliding drop picks up a stationary bead.
export function mergeBeads(items){
 for(let i=0;i<items.length;i++)for(let j=items.length-1;j>i;j--){
  const a=items[i],b=items[j];
  if(Math.hypot(a.x-b.x,(a.y-b.y)*.78)>a.r+b.r)continue;
  const area=a.r*a.r+b.r*b.r,u=b.r*b.r/area;
  a.x+=(b.x-a.x)*u;a.y+=(b.y-a.y)*u;
  a.v+=(b.v-a.v)*u;a.r=Math.sqrt(area);
  items.splice(j,1);
 }
}
function rainGlass(){
 const drops=[];
 let last,seed=0,clock=0;
 function pair(initial){
  const j=seed++,x=Math.cos(j*4.34)*.52+Math.sign(Math.cos(j*4.34))*.31;
  const y=initial?Math.sin(j*2.52)*.53:-Math.sqrt(1-x*x);
  drops.push({x,y:y-.085,v:.137,r:.019+.007*Math.sin(j)},{x:x+.007,y:y+.068,v:0,r:.011});
 }
 return (ctx,g,r,reduced,sample)=>{
  const now=reduced?0:g.t,dt=limit(now-(last??now),0,.08);
  if(last==null||now<last||now-last>1){
   drops.length=0;seed=clock=0;
   for(let i=0;i<10;i++)pair(true);
  }
  last=now;clock+=dt;
  if(clock>.38&&drops.length<24){pair(false);clock=0}
  for(let i=drops.length-1;i>=0;i--){
   const a=drops[i];
   a.v=limit(a.v+dt*Math.max(0,a.r-.011)*11,0,.49);
   a.y+=dt*a.v;a.x+=dt*a.v*.033*Math.cos(a.y*32);
   if(a.y>1||a.y>0&&Math.hypot(a.x,a.y)>1.06)drops.splice(i,1);
  }
  mergeBeads(drops);
  for(const a of drops){
   if(Math.hypot(a.x,a.y)<.3)continue;
   const d=Math.max(1.5,r*a.r);
   ctx.save();ctx.translate(a.x*r,a.y*r);
   ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-.64*d,-2*d,.12*d,-d*a.v*12);
   ctx.strokeStyle='#bff9ff48';ctx.lineWidth=.55*d;ctx.stroke();
   ctx.scale(1,1.07+a.v);ctx.beginPath();ctx.ellipse(0,0,d,d,0,0,TAU);ctx.fillStyle='#10335746';ctx.fill();
   ctx.beginPath();ctx.ellipse(0,0,d,d,0,3.5,5.3);ctx.strokeStyle='#f9ffffd6';ctx.lineWidth=1;ctx.stroke();
   // The glass magnifies a small off-axis area under the bead. Read only
   // from the composited optical surface, never the central reticle.
   if(sample&&d>2){
    const m=ctx.getTransform(),q=Math.abs(m.a);
    ctx.save();ctx.beginPath();ctx.ellipse(0,0,d*.82,d*.82,0,0,TAU);ctx.clip();
    ctx.globalAlpha*=.63;
    ctx.drawImage(sample.image,m.e-sample.x-d*q*.71,m.f-sample.y-d*q*.49,d*q*1.29,d*q*1.29,-d,-d,2*d,2*d);
    ctx.restore();
   }
   ctx.beginPath();ctx.ellipse(0,0,d*.84,d*.84,0,.55,1.6);ctx.strokeStyle='#c2ffff73';ctx.stroke();ctx.restore();
  }
 };
}
// Refract only the lower barrel plume and leave the centre of aim untouched.
function barrelHeat(ctx,g,r,sample){
 const age=g.t-g.lastReview?.at,canvas=ctx.canvas;
 if(!sample||!(age>=0&&age<.96&&canvas?.width>0))return;
 const a=ctx.getTransform();
 if(!a?.a||!a?.d)return;
 const k=(1-age/.96)*.017*r;
 ctx.save();ctx.globalAlpha*=.72;
 for(let i=0;i<16;i++){
  const y=r*(.36+.036*i),b=r*(.091+.027*Math.sin(2*i+age*11));
  const dx=k*Math.sin(i*.86-age*17)*Math.sin(Math.PI*i/16);
  ctx.drawImage(sample.image,a.e-sample.x-b*a.a,a.f-sample.y+y*a.d,2*b*a.a,.036*r*a.d,-b+dx,y,2*b,.036*r);
 }
 ctx.restore();
}
// Capture the sampled pixels just once, before drawing any refractions. Drawing
// a canvas back onto itself for every heat slice / rain bead can force a
// surface snapshot on every call. Keep the scratch surface at native density.
function lensSource(){
 let image,brush;
 const sample={};
 return (ctx,r,wet)=>{
  if(!(ctx.canvas?.width>0))return null;
  const a=ctx.getTransform();
  if(!(a?.a>0&&a.d>0))return null;
  const pad=wet?1.16:.13,top=wet?-pad:.34,bottom=wet?pad:.97;
  const sw=Math.ceil(2*r*pad*a.a)+4,sh=Math.ceil((bottom-top)*r*a.d)+4;
  const x=Math.floor(a.e-r*pad*a.a)-2,y=Math.floor(a.f+r*top*a.d)-2;
  if(!image){
   image=document.createElement('canvas');brush=image.getContext('2d');
   sample.image=image;
  }
  if(!brush)return null;
  if(image.width!==sw)image.width=sw;
  if(image.height!==sh)image.height=sh;
  brush.clearRect(0,0,sw,sh);
  brush.drawImage(ctx.canvas,x,y,sw,sh,0,0,sw,sh);
  sample.x=x;sample.y=y;
  return sample;
 };
}
export function createOptics(){
 const snapshot=lensSource();
 const droplets=rainGlass(),panorama=document.querySelector('#panorama');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const stage=document.querySelector('#stage'),panel=element('div','aimPanel',stage);
 const air=element('div','windReadout',panel),last=element('div','shotReadout',panel);
 const breath=element('button','holdBreath',panel);
 const label=t('Nefes tut','Hold breath');
 breath.type='button';breath.title=label+' (Shift)';
 breath.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v7m0 0c-3 0-3 4-3 7s-6 6-7 3S5 6 8 6m4 3c3 0 3 4 3 7s6 6 7 3S19 6 16 6"/></svg>'+label;
 panel.hidden=last.hidden=true;
 let percent=-1,pressed=null,held=false,shift=false,tank=1,empty=false,game,turn,active=false,dx=0,dy=0;
 function release(){held=shift=false;calibrate()}
 breath.onpointerdown=e=>{e.preventDefault();breath.setPointerCapture(e.pointerId);held=true};
 breath.onpointerup=breath.onlostpointercapture=breath.onpointercancel=()=>{held=false};
 window.addEventListener('keydown',e=>{if(e.key==='Shift'&&active)shift=true});
 window.addEventListener('keyup',e=>{if(e.key==='Shift')shift=false});
 window.addEventListener('blur',release);
 document.addEventListener('visibilitychange',release);
 function step(g,dt,size,aiming){
  const fresh=game!==g||turn!==g.turn;
  if(fresh||!aiming){
   if(active||fresh)release();
   dx=dy=0;tank=1;empty=false;
  }
  if(fresh){
   game=g;turn=g.turn;
   const {kind,wind}=skyConditions(g.map,g.turn);
   air.textContent=climate(kind)+'  ·  '+(wind?(wind>0?'→ ':'← ')+Math.abs(wind)+' m/s':t('Sakin','Calm'));
   last.hidden=true;
  }
  active=!!aiming;if(panel.hidden===active)panel.hidden=!active;g.hold=0;
  if(!aiming){offsetX=offsetY=0;return {x:0,y:0}}
  const hold=held||shift;
  if(!hold&&tank>.24)empty=false;
  const steady=hold&&!empty;g.hold=steady?1:0;
  tank=limit(tank+dt*(steady?-.29:.17),0,1);
  if(!tank)empty=true;
  const pct=Math.round(tank*100),hide=!g.lastReview||g.t-g.lastReview.at>3.3;
  if(percent!==pct){percent=pct;breath.style.setProperty('--air',pct+'%')}
  if(pressed!==steady){pressed=steady;breath.setAttribute('aria-pressed',String(steady))}
  if(last.hidden!==hide)last.hidden=hide;
  const k=1-Math.exp(-dt*26);
  const tiltX=offsetX*k,tiltY=offsetY*k;
  offsetX-=tiltX;offsetY-=tiltY;
  const amplitude=(reduced?0:.0065)*size*(g.gun||tuneGun(weapons[g.weapon]||weapons[0],g.gear)).sway;
  const x=amplitude*Math.sin(g.t*2.86),y=amplitude*.76*Math.sin(g.t*3.65);
  const delta={x:(x-dx)*(steady?.065:1)+tiltX*gain*size*.026,
   y:(y-dy)*(steady?.065:1)+tiltY*gain*size*.026};
  if(fresh||!dt||!g.aimReady)delta.x=delta.y=0;
  dx=x;dy=y;g.aimReady=true;
  return delta;
 }
 function shot(g,kind,damage,x){
  const shift=windShift(g.map,g.turn,g.gear);
  g.lastReview={kind,damage,shift,at:g.t,dx:Number.isFinite(x)?x-g.ex:0};
  last.textContent=shotText(g.lastReview);
 }
 function summary(g){return g.lastReview?'<div class="last-shot">'+t('Son atış','Last shot')+' · '+shotText(g.lastReview)+'</div>':''}
 function weather(ctx,g,w,h,mx,my){
  const {kind,wind}=skyConditions(g.map,g.turn),storm=kind==='storm',rain=storm||kind==='rain',dust=kind==='dust';
  const time=reduced?0:g.t;
  ctx.save();
  if(dust||kind==='fog'||rain){
   const spread=Math.max(w,h);
   for(let i=0;i<3;i++){
    const x=w*(.5+.57*Math.sin(time*.21+2*i)),y=h*(.4+i*.22);
    const haze=ctx.createRadialGradient(x,y,0,x,y,spread*.55);
    haze.addColorStop(0,dust?'#ffa74869':rain?'#447bae42':'#dbe9ff70');
    haze.addColorStop(1,dust?'#f4bb6900':'#badbff00');
    ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
   }
  }
  if(storm&&!reduced){
   const age=(time+6)%8.7;
   if(age<.65){
    ctx.globalAlpha=.42*Math.exp(-age*5);
    ctx.fillStyle='#deecff';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#fff';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(w*.78,0);
    for(let j=1;j<=13;j++)ctx.lineTo(w*(.78-j*.013+.023*Math.sin(j*2)),j*h*.022);
    ctx.stroke();
   }
  }
  if(dust||rain||kind==='snow'){
   ctx.globalAlpha=rain?.36:dust?.44:.66;
   ctx.strokeStyle=rain?'#ceebff':dust?'#ffcf80':'#fff';ctx.lineWidth=rain?1.15:2;
   ctx.beginPath();
   for(let j=0;j<(rain?94:60);j++){
    const v=.48+j%8*.125,span=w+30;
    const x=((j*137.15+time*wind*33*v+8*Math.sin(j+time))%span+span)%span-15;
    const y=(j*71.88+time*v*(rain?735:dust?21:53))%(h+40)-20;
    ctx.moveTo(x,y);ctx.lineTo(x+wind*v*(dust?1.8:.57),y+(rain?17:1.6)*v);
   }
   ctx.stroke();
  }
  ctx.restore();
  const age=g.t-g.lastReview?.at;
  if(!reduced&&age>=0&&age<.56&&g.zoom>.6){
   const sign=mx>w*.65?-1:1,s=limit(Math.min(w,h)/550,.64,1.6);
   ctx.save();ctx.translate(mx+sign*(73+450*age)*s,my+(87-331*age+1280*age*age)*s);
   ctx.rotate(age*19);ctx.scale(s,s);ctx.globalAlpha=limit((.56-age)*6,0,1);
   for(const [y,hue] of [[-4,'#783e14'],[-3,'#efac38'],[-1,'#ffe8a5'],[1,'#ac6a28']]){
    ctx.fillStyle=hue;ctx.fillRect(-11,y,22,2.6);
   }
   ctx.fillStyle='#ffcc67';ctx.fillRect(-12,-5,2.5,10);ctx.fillRect(10,-3,5,6);
   ctx.fillStyle='#482d18';ctx.fillRect(14,-2,1.6,4);ctx.restore();
  }
 }
 function lens(ctx,g,r,x,y,w,h){
  const {kind}=skyConditions(g.map,g.turn);
  const age=g.t-g.lastReview?.at,wet=kind==='rain'||kind==='storm';
  const sample=wet||(!reduced&&age>=0&&age<.96)?snapshot(ctx,r,wet):null;
  if(!reduced)barrelHeat(ctx,g,r,sample);
  ctx.save();
  if(age>=0&&age<.8&&!reduced){
   const u=age/.8;
   ctx.save();
   ctx.globalCompositeOperation='screen';
   for(let i=0;i<5;i++){
    const px=r*(.086*Math.sin(5*i+u*3)+u*.29);
    const py=r*(.85-.46*u-i*.056);
    const width=r*(.08+.11*u+.016*i);
    const fog=ctx.createRadialGradient(px,py,0,px,py,width);
    fog.addColorStop(0,u<.135?'#ffb94d':'#bed6d9');
    fog.addColorStop(1,'#a5bac600');
    ctx.fillStyle=fog;ctx.globalAlpha=(1-u)**2*(u<.135?.39:.18);
    ctx.fillRect(px-width,py-width,width*2,width*2);
   }
   ctx.restore();
  }
  const a=(x/w-.5)*.6+(y/h-.5)*.25;
  ctx.rotate(a+(reduced?0:.06*Math.sin(1.9*g.t)));
  // Reflection of the current arena moves in opposition to the lens.
  if(panorama?.complete&&panorama.naturalWidth){
   ctx.save();
   ctx.beginPath();ctx.ellipse(0,0,.946*r,.946*r,0,0,TAU);
   ctx.ellipse(0,0,.675*r,.675*r,0,0,TAU,true);ctx.clip('evenodd');
   ctx.globalAlpha*=.165;ctx.globalCompositeOperation='screen';ctx.scale(-1,1);
   ctx.drawImage(panorama,-r*(1.07+.48*x/w),-r*(1.22-.14*y/h),r*2.69,r*2.37);ctx.restore();
  }
  const glint=reduced?0:.5+.5*Math.cos(a*12+g.t*1.8);
  ctx.save();ctx.translate(-.56*r,-.724*r);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.4+.6*glint;
  const star=ctx.createRadialGradient(0,0,0,0,0,r*.129);
  star.addColorStop(0,'#ffffff');star.addColorStop(.22,'#91e7ff97');star.addColorStop(1,'#8bbcff00');
  ctx.fillStyle=star;ctx.fillRect(-.13*r,-.13*r,.26*r,.26*r);
  ctx.scale(1.8,.105);ctx.fillRect(-.13*r,-.13*r,.26*r,.26*r);ctx.restore();
  const glass=ctx.createRadialGradient(-.52*r,-.82*r,0,-.52*r,-.82*r,r*.79);
  glass.addColorStop(0,'#edffff61');glass.addColorStop(.44,'#76eeff22');glass.addColorStop(1,'#52dfff00');
  ctx.fillStyle=glass;ctx.fillRect(-r,-r,r*2,r*2);
  for(const [start,stop,radius,color,width] of [[3.45,4.68,.939,'#a2faff69',.014],[3.88,4.48,.913,'#f8ffff84',.006],[.45,1.62,.958,'#ffbf7944',.019]]){
   ctx.beginPath();ctx.arc(0,0,r*radius,start,stop);ctx.strokeStyle=color;ctx.lineWidth=r*width;ctx.stroke();
  }
  ctx.restore();
  if(wet)droplets(ctx,g,r,reduced,sample);
 }
 function reticle(ctx,g,r){
  const scope=gearParts(g.gear).scope;
  if(!scope)return false;
  ctx.save();
  for(const [color,width] of [['#0b1829',3.8],[scope===1?'#ff754c':'#89ffdf',1.65]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
   if(scope===1){
    for(let i=0;i<4;i++){
     ctx.moveTo(r*.17,0);ctx.lineTo(r*.29,0);
     ctx.moveTo(r*.135*Math.cos(.25),r*.135*Math.sin(.25));ctx.arc(0,0,r*.135,.25,1.32);
     ctx.rotate(Math.PI/2);
    }
   }else{
    ctx.moveTo(-r,0);ctx.lineTo(-9,0);ctx.moveTo(9,0);ctx.lineTo(r,0);
    ctx.moveTo(0,9);ctx.lineTo(0,r);
    for(let k=1;k<7;k++){
     const y=k*r*.1,b=r*(.044+.019*k);
     ctx.moveTo(-b,y);ctx.lineTo(b,y);
     for(const side of [-1,1]){ctx.moveTo(side*y,-3);ctx.lineTo(side*y,3)}
    }
   }
   ctx.stroke();
  }
  ctx.restore();return true;
 }
 return {step,weather,lens,reticle,shot,summary,sensitivity:aimPrefs.sensitivity};
}
