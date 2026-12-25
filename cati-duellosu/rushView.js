import {tuneGun} from './ballistics.js';
// The image in the optic and the unprojected shot use the very same camera.
import * as T from './three.module.js';
import {batch,buildSet,themes,unlit} from './scenery.js';
import {makeFighter} from './fighter.js';
import {SoftwareRenderer} from './software.js';
import {skyline,weapons} from './rules.js';
import {t} from './i18n.js';
import {floodlights,nightScope} from './night.js';
import {motorSound} from './audio.js';

const clamp=T.MathUtils.clamp,tau=Math.PI*2;
export function rushPosition(player,time){
 const m=player.moves.findLast(v=>v.t<=time)||player.moves[0];
 return m.x+(m.to-m.x)*clamp((time-m.t)/360,0,1);
}
export function safeWidth(s,time){
 return s.mode==='survival'&&!s.last?clamp(5.3-(time-s.start)/14000,.7,5.3):5.3;
}
function shield(){
 const base=batch(),stripes=batch();
 base.box(0x162b46,0,.65,0,.89,1.20,.126);
 for(const sign of [-1,1]){
  base.box(0x859bb0,sign*.439,.646,.021,.049,1.26,.161);
  base.box(0x445670,sign*.302,.636,.087,.219,1.11,.066);
  for(let i=0;i<4;i++)base.box(0x8398ad,sign*.32,.18+i*.3,.13,.041,.04,.026);
  for(let i=0;i<2;i++)stripes.box(0xffc033,.103*sign,.45+i*.174,.147,.26,.055,.021,-.54*sign);
 }
 base.box(0x344660,0,.66,.084,.405,1.16,.104);
 base.box(0xa1bacc,0,1.238,0,.96,.08,.225);
 stripes.box(0x6efff0,0,1.176,.154,.817,.036,.017);
 const node=base.mesh(),accent=stripes.mesh(unlit);
 node.add(accent);
 return {node,accent};
}
function circle(ctx,x,y,r){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);
}
export function rushView(canvas,s,seat){
 const ctx=canvas.getContext('2d',{alpha:false});
 const target=document.createElement('canvas');
 let renderer;
 try{
  const gl=target.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:false});
  if(gl)renderer=new T.WebGLRenderer({canvas:target,context:gl,antialias:true,alpha:true});
 }catch{}
 const software=!renderer;
 if(software)renderer=new SoftwareRenderer();
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.08,108),vec=new T.Vector3();
 const me=s.players[seat],map=s.players[0].kit.map,theme=themes[map],set=buildSet(map,22);
 const night=s.players[0].kit.night===1;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const sky=new Image();sky.decoding='async';sky.src=new URL(skyline(map),import.meta.url).href;
 const light=new T.DirectionalLight(theme.sun,2.1),rim=new T.DirectionalLight(theme.rim,.9);
 light.position.set(-14,20,-3);light.target.position.set(0,0,-11);rim.position.set(2,3,-6);
 scene.add(light,light.target,rim,new T.HemisphereLight(theme.sky,0x92add0,1.77),set.group);
 camera.position.set(0,1.98,-1.61);camera.lookAt(0,1.1,-22);
 // Seven detailed opponents in Survival used to be constructed in a single task.
 // Build during the countdown and present only complete rosters.
 const actors=s.players.map(()=>null);
 const opponents=s.players.map((p,i)=>p.team===me.team?-1:i).filter(i=>i>=0);
 let built=0;
 function addActor(i){
  const p=s.players[i];
  const fighter=makeFighter(true,p.kit.skin,p.kit.weapon,p.kit.paint,{...p.kit,name:p.kit.tag||p.name}),cover=shield();
  fighter.root.rotation.y=Math.PI;
  const smear=batch();smear.box(0x253248,0,.009,0,.84,.012,.48);
  const shadow=smear.mesh(unlit);
  scene.add(fighter.root,cover.node,shadow);
  actors[i]={fighter,cover,shadow};
 }
 function prepare(urgent=false){
  while(built<opponents.length){
   addActor(opponents[built]);
   built++;
   // Leave the first render (including GPU program setup) its own frame.
   if(!urgent)return false;
  }
  return true;
 }
 const overlay=document.createElement('canvas'),back=overlay.getContext('2d',{alpha:false});
 let w=0,h=0,ratio=1,r=0,rendered=0,resizePending=true,pixelRatio=0;
 const observer=globalThis.ResizeObserver&&new ResizeObserver(()=>{resizePending=true});
 observer?.observe(canvas);
 const mag=(me.role===0?2:1.58)*tuneGun(weapons[me.kit.weapon],me.kit.gear).zoom;
 function resize(aim){
  const dpr=devicePixelRatio||1;
  if(observer&&!resizePending&&pixelRatio===dpr)return;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  resizePending=false;
  if(w===width&&h===height&&pixelRatio===dpr)return;
  pixelRatio=dpr;rendered=0;
  aim.x=w?aim.x*width/w:width*.5;aim.y=h?aim.y*height/h:height*.485;
  w=width;h=height;r=Math.min(w,h)*.306;
  ratio=Math.min(dpr,2.5,Math.sqrt(2400000/(w*h)));
  canvas.width=overlay.width=Math.round(w*ratio);canvas.height=overlay.height=Math.round(h*ratio);
  const res=software?Math.min(1,Math.sqrt(470000/(w*h))):ratio;
  renderer.setSize(Math.round(w*res),Math.round(h*res),false);
  ctx.setTransform(ratio,0,0,ratio,0,0);back.setTransform(ratio,0,0,ratio,0,0);
  camera.aspect=w/h;
  camera.fov=2*Math.atan(Math.max(5.15,11.7*h/w)/40.78)*180/Math.PI;
  camera.updateProjectionMatrix();
 }
 function screen(x,y){
  vec.set(x,y,-22).project(camera);
  return {x:(vec.x+1)*w/2,y:(1-vec.y)*h/2};
 }
 function coordinate(aim){
  vec.set(aim.x*2/w-1,1-aim.y*2/h,.5).unproject(camera).sub(camera.position);
  const k=(-22-camera.position.z)/vec.z;
  return {x:camera.position.x+vec.x*k,y:camera.position.y+vec.y*k};
 }
 function snap(aim,x,y,tap=false){
  if(tap&&Math.hypot(x-aim.x,y-aim.y)<r*.98){
   x=aim.x+(x-aim.x)/mag;y=aim.y+(y-aim.y)/mag;
  }
  aim.x=clamp(x,6,w-6);aim.y=clamp(y,6,h-6);
 }
 function optic(aim,ready,spent){
  ctx.save();ctx.translate(aim.x,aim.y);
  ctx.fillStyle='#06192c50';ctx.fillRect(-w,-h,w*2,h*2);
  circle(ctx,0,0,r);ctx.strokeStyle='#081327';ctx.lineWidth=15;ctx.stroke();
  ctx.strokeStyle='#89c0cd';ctx.lineWidth=1.7;ctx.stroke();
  ctx.save();circle(ctx,0,0,r-2);ctx.clip();
  ctx.drawImage(overlay,-aim.x*mag,-aim.y*mag,w*mag,h*mag);
  if(night)nightScope(ctx,{},r,null,0,0,mag);
  const vignette=ctx.createRadialGradient(0,0,r*.64,0,0,r);
  vignette.addColorStop(0,'#57ffdc00');vignette.addColorStop(1,'#041628a0');
  ctx.fillStyle=vignette;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  ctx.strokeStyle='#07182b';ctx.lineWidth=1.4;
  for(let q=0;q<4;q++){
   ctx.rotate(Math.PI*.5);ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(0,r);
   for(let j=1;j<6;j++){ctx.moveTo(-3,r*j/8);ctx.lineTo(3,r*j/8)}
   ctx.stroke();ctx.fillStyle='#07182b';ctx.fillRect(-2,r*.70,4,r*.30);
  }
  for(let j=0;j<48;j++){
   ctx.rotate(tau/48);ctx.fillStyle=j%6?'#5a7184':'#d9eeff';ctx.fillRect(-1,r+2,2,j%6?2:5);
  }
  circle(ctx,0,0,2.8);ctx.fillStyle=spent?'#a0b1ca':'#ff4439';ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r+7,Math.PI*.25,Math.PI*(.25+ready*.5));
  ctx.lineWidth=4;ctx.strokeStyle=ready===1?'#51ffe3':'#ffc22b';ctx.stroke();ctx.restore();
 }
 function world(s,now){
  const time=now*.001;set.update(time);
  const fxs=s.events.filter(e=>now-e.time<850);
  actors.forEach((actor,i)=>{
   if(!actor)return;
   const p=s.players[i],x=rushPosition(p,now),stride=clamp((x-rushPosition(p,now-45))*5,-1,1);
   const kick=fxs.findLast(e=>e.src===i&&e.kind!=='repair');
   const hit=s.events.findLast(e=>e.dst===i&&e.damage);
   const fall=p.hp?0:p.fall?clamp((now-p.fall)/1050,0,1):1;
   const {fighter,cover,shadow}=actor;
   fighter.root.visible=shadow.visible=!!(p.hp||p.fall);
   cover.node.visible=!!(p.hp&&p.wall);
   if(!fighter.root.visible)return;
   fighter.root.position.set(x,0,-22);shadow.position.set(x,0,-22);
   cover.node.position.set(x*.981,0,-21.59);
   cover.accent.visible=p.wall===2;
   fighter.update(time+i*.52,0,-stride,kick?clamp(1-(now-kick.time)/185,0,1):0,fall,1,
    hit?clamp(1-(now-hit.time)/380,0,1):0,hit?.kind,hit?.x>x?1:-1);
  });
  // Once the referee closes the round, move the real camera towards the
  // last fallen opponent. Never change projection during an active shot.
  const finisher=s.events.findLast(e=>e.damage&&actors[e.dst]&&s.players[e.dst].fall===e.time);
  const follow=finisher&&s.status!=='playing'&&!reduced;
  if(follow){
   const age=Math.max(now-finisher.time,0),k=T.MathUtils.smoothstep(age,0,740);
   const x=rushPosition(s.players[finisher.dst],now);
   const dolly=20.39*(1-Math.max(.38,3.65/Math.max(5.15,11.7*h/w)));
   camera.position.set((x+Math.sign(x||1)*1.35)*k,1.98-.18*k,-1.61-dolly*k);
   camera.lookAt(x*k,1.1-.63*k,-22);
  }else{
   camera.position.set(0,1.98,-1.61);camera.lookAt(0,1.1,-22);
  }
  renderer.render(scene,camera);
  back.fillStyle='#5e9ec6';back.fillRect(0,0,w,h);
  if(sky.naturalWidth){
   const f=Math.max(w/sky.naturalWidth,h/sky.naturalHeight);
   const a=f*sky.naturalWidth,b=f*sky.naturalHeight;
   back.drawImage(sky,(w-a)/2,(h-b)/2,a,b);
  }
  back.drawImage(renderer.domElement,0,0,w,h);
  if(night)floodlights(back,w,h,{worldTime:now/1000},now,reduced);
  const radius=safeWidth(s,now);
  if(radius<5.1&&!follow){
   for(const sign of [-1,1]){
    const u=screen(sign*radius,1).x;
    back.fillStyle='#ff3f4260';back.fillRect(u,0,sign*w,h);
    back.fillStyle='#ff7660';back.fillRect(u,0,2,h);
   }
  }
  for(const e of fxs){
   if(e.dst<0||!actors[e.dst])continue;
   const {x,y}=screen(e.x,e.y),age=clamp((now-e.time)/700,0,1);
   if(e.kind==='break'||e.kind==='block'){
    back.save();back.translate(x,y);back.globalAlpha=1-age;
    for(let j=0;j<(e.kind==='break'?27:9);j++){
     const speed=(.07+(j%6)*.04)*r;
     const dx=Math.sin(j*2.4)*speed*age*2,dy=age*(age*r*.86-speed*3.2);
     back.save();back.translate(dx,dy);back.rotate(j+age*13);
     back.fillStyle=['#a5ccdd','#ffa130','#ffe59d','#213c58'][j%4];
     back.fillRect(-3,-3,4+j%7,3+j%4);back.restore();
    }
    back.restore();
   }
  }
  if(follow)return;
  const occupied=[];
  for(let i=0;i<actors.length;i++){
   const p=s.players[i];
   if(!actors[i]||!p.hp)continue;
   const pt=screen(rushPosition(p,now),2.04);
   const x=clamp(pt.x,32,w-32);
   let y=pt.y-16;
   while(occupied.some(o=>Math.abs(o.x-x)<63&&Math.abs(o.y-y)<21))y-=22;
   occupied.push({x,y});
   back.fillStyle='#091c35ee';back.fillRect(x-30,y-2,60,18);
   back.fillStyle='#ff6451';back.fillRect(x-30,y+14,60*(s.last?1:p.hp/120),3);
   back.fillStyle='#fff';back.font='900 12px "Barlow Condensed",sans-serif';back.textAlign='center';
   back.fillText((p.bot?'• ':'')+p.name,x,y+10,54);
  }
 }
 function draw(s,now,aim,ready,flash){
  resize(aim);if(!w||!h)return;
  const player=s.players[seat];
  if(built<opponents.length)prepare(true);
  if(!rendered||!software||now-rendered>=48){world(s,now);rendered=now}
  ctx.drawImage(overlay,0,0,w,h);
  if(player.hp&&s.status==='playing')optic(aim,ready,player.ammo===0);
  const hit=s.events.findLast(e=>e.dst===seat&&e.kind!=='repair');
  if(hit&&now-hit.time<320){
   ctx.save();ctx.globalAlpha=clamp(1-(now-hit.time)/320,0,1);
   const grad=ctx.createRadialGradient(w/2,h/2,h*.15,w/2,h/2,Math.max(w,h)*.55);
   grad.addColorStop(0,'#ff291900');grad.addColorStop(1,hit.damage?'#ff332ab8':'#ffcf4a80');
   ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.restore();
  }
  if(flash>0){ctx.save();ctx.globalAlpha=flash*.38;ctx.fillStyle='#fff4d0';ctx.fillRect(0,0,w,h);ctx.restore()}
  const shot=s.events.findLast(e=>e.src===seat&&e.kind!=='repair');
  if(shot&&now-shot.time<720){
   const msg=shot.kind==='head'?t('KAFA','HEADSHOT'):shot.kind==='body'?t('İSABET','HIT'):
    shot.kind==='miss'?t('ISKA','MISS'):shot.kind==='break'?t('SİPER YIKILDI','COVER BROKEN'):t('SİPER','COVER');
   ctx.font='900 22px "Barlow Condensed",sans-serif';ctx.textAlign='center';
   ctx.fillStyle=shot.damage?'#ffda4d':'white';ctx.lineWidth=4;ctx.strokeStyle='#04162e';
   const text=msg+(shot.damage?' −'+shot.damage:'');
   ctx.strokeText(text,w/2,h*.5-r*.67);ctx.fillText(text,w/2,h*.5-r*.67);
  }
  motorSound(map,1);
 }
 function dispose(){
  observer?.disconnect();set.dispose();actors.forEach(a=>{
   if(!a)return;
   a.fighter.dispose();a.shadow.geometry.dispose();a.cover.node.geometry.dispose();a.cover.accent.geometry.dispose();
  });
  renderer.dispose?.();renderer.forceContextLoss?.();
 }
 return {draw,prepare,snap,coordinate,dispose,get rendered(){return rendered}};
}
