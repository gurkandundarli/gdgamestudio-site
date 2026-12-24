// Scope Rivals • world-space impacts. The same event is projected once into
// the scene and once through the optical view, under the reticle and rim.
const tau=Math.PI*2, sat=n=>Math.max(0,Math.min(1,n));
const power={pierce:.66,block:1,blast:1.65,crate:2.02};
const ease=x=>1-(1-sat(x))**3;
function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function sprite(paint){
 const c=document.createElement('canvas');c.width=c.height=144;
 const brush=c.getContext('2d');brush.translate(72,72);paint(brush);
 return c;
}
function bloom(brush,x,y,r,colors){
 const grad=brush.createRadialGradient(x,y,0,x,y,r);
 colors.forEach(([offset,color])=>grad.addColorStop(offset,color));
 brush.fillStyle=grad;brush.fillRect(x-r,y-r,r*2,r*2);
}
// Cache soft overlapping lobes once, with different colours at the lit and shaded edge.
function cloud(seed,colors){
 const rand=random(seed);
 return sprite(b=>{
  bloom(b,0,0,68,[[0,colors[1]],[.74,colors[2]+'66'],[1,colors[2]+'00']]);
  for(let n=0;n<19;n++){
   const a=n*2.399,d=n<11?rand()*15+20:rand()*25,x=Math.sin(a)*d,y=Math.cos(a)*d,r=17+rand()*18;
   bloom(b,x,y,r,[[0,(y<8?colors[0]:colors[1])+'cf'],[.48,colors[1]+'b8'],[.8,colors[2]+'75'],[1,colors[2]+'00']]);
  }
 });
}
function textures(){
 return {
  dust:cloud(407,['#fff0cc','#dac6af','#687484']),
  soot:cloud(89,['#837b7b','#545266','#303744']),
  flame:cloud(194,['#ff7131','#ffab28','#e33910']),
  light:sprite(c=>bloom(c,0,0,72,[[0,'#fff'],[.17,'#fff9bf'],[.33,'#ffd142dd'],[.61,'#ff70295d'],[1,'#ff470200']])),
  arc:sprite(c=>bloom(c,0,0,72,[[0,'#fff'],[.25,'#c0faff'],[.6,'#18cbff95'],[1,'#137cff00']]))
 };
}
let sheet;
function stamp(ctx,img,x,y,r,alpha,ratio=1){
 if(alpha<=0||r<.01)return;
 ctx.globalAlpha=sat(alpha);
 ctx.drawImage(img,x-r,y-r*ratio,r*2,r*2*ratio);
}
function stroke(ctx,x,y,u,v,c,width){
 ctx.strokeStyle=c;ctx.lineWidth=width;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function paint(ctx,e,unit){
 const t=e.age,f=e.strength,blast=f>1,arc=e.kind==='crate',color=arc?'#95fdff':'#ffcf75';
 const life=t/e.life;
 if(e.reduced){
  stamp(ctx,sheet.dust,0,0,unit*.28*f,.57*(1-life));return;
 }
 // Heavy dust follows the displaced chunks. Darker material rises with the heat.
 for(const p of e.clouds){
  const u=(t-p.delay)/p.life;
  if(u<=0||u>=1)continue;
  const drift=ease(u*.84);
  const x=unit*f*(p.x*drift+.062*Math.sin(p.seed+u*4)*u),y=-unit*f*(p.y*drift+u*u*.18);
  const r=unit*f*p.r*(.32+ease(u)*.87);
  const opacity=Math.min(1,u*7)*(1-u)**1.65;
  stamp(ctx,p.soot?sheet.soot:sheet.dust,x,y,r,opacity*(p.soot?.78:.62),p.squash);
  if(blast&&u<.38&&p.soot)stamp(ctx,sheet.flame,x,y,r*.85,(1-u/.38)*.98,p.squash);
 }
 ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const wave=t/(blast?.36:.21);
 if(wave<1){
  const r=unit*f*(.075+.99*ease(wave));
  ctx.globalAlpha=(1-wave)**2*.82;ctx.lineWidth=Math.max(1,unit*.045*(1-wave));
  ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(0,0,r,r*(blast?.78:.56),0,0,tau);ctx.stroke();
 }
 if(arc&&t<.215){
  ctx.globalAlpha=(1-t/.215)*.96;
  for(let j=0;j<5;j++){
   let x=0,y=0;
   for(let k=1;k<=7;k++){
    const a=tau*j/5+.43*Math.sin(j*17+k*3+t*54),d=k*unit*(.10+t*.41);
    const u=Math.cos(a)*d,v=Math.sin(a)*d;
    stroke(ctx,x,y,u,v,'#68dfff',Math.max(1.7,unit*.038));
    stroke(ctx,x,y,u,v,'#eefdff',Math.max(.7,unit*.013));x=u;y=v;
   }
  }
 }
 const heat=1-sat(t/(blast?.33:.14));
 if(heat>0){
  const glow=arc?sheet.arc:sheet.light;
  stamp(ctx,glow,0,0,(.31+.44*ease(t*20))*unit*f,heat*1.2);
  stamp(ctx,glow,0,0,unit*f*(.38+heat),heat**2,.102);
  // Hot fragments separate from the white core during the first flash.
  if(blast&&t<.095){
   const k=t/.095;
   for(const p of e.trails.slice(0,5)){
    const d=unit*f*(.017+.062*k);
    stamp(ctx,glow,p.vx*d,p.vy*d,unit*f*.122,(1-k)*.8);
   }
  }
 }
 const k=unit*f;
 for(const p of e.trails){
  const age=t-p.delay;
  if(age<0||age>=p.life)continue;
  const v=age/p.life,drag=(1-Math.exp(-age*3.6))*.278;
  const dx=k*p.vx*drag,dy=k*p.vy*drag+unit*2.75*age*age;
  const tail=(.024+.035*p.width)*(1-v)*Math.exp(-3.6*age);
  const x=dx-k*p.vx*tail,y=dy-k*p.vy*tail-unit*5.5*age*tail;
  const hot=arc&&p.blue;
  ctx.globalAlpha=(1-v)**1.25;
  stroke(ctx,x,y,dx,dy,hot?'#28caff':'#ff821d',Math.max(1.35,unit*.04*p.width));
  stroke(ctx,(x+dx)*.5,(y+dy)*.5,dx,dy,hot?'#f1feff':'#fff2aa',Math.max(.8,unit*.017*p.width));
 }
}
export function createImpacts(){
 const active=[];
 let overlay=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function reset(){
  active.length=0;overlay=null;sheet??=textures();
 }
 function hit(point,kind,far){
  const f=power[kind]||1,big=f>1;
  const seed=(Math.round(point.x*1051)^Math.round(point.y*4123)^(far?359:671))>>>0;
  const rand=random(seed);
  const clouds=[],trails=[];
  if(!reduced){
   for(let i=0;i<(big?13:8);i++){
    const a=tau*i/(big?13:8)+rand()*.33;
    clouds.push({
     x:Math.cos(a)*(.38+rand()*.55),y:Math.sin(a)*.32+rand()*.26+.04,
     r:.24+rand()*.25,delay:rand()*.073,life:.54+rand()*(big?.55:.28),squash:.8+rand()*.37,
     seed:i,soot:big&&i%3!==0
    });
   }
   for(let i=0;i<(big?35:18);i++){
    const a=i*2.399+rand()*.23,velocity=1.7+rand()*(big?4.6:3.65);
    trails.push({vx:Math.cos(a)*velocity,vy:Math.sin(a)*velocity*.86-.93,
      delay:rand()*.05,life:.17+rand()*(big?.57:.35),width:.34+rand()*.7,blue:i%3!==0});
   }
  }
  if(active.length>=4)active.shift();
  const effect={point:{...point},kind,far,strength:f,reduced,clouds,trails,life:reduced?.18:big?1.18:.91,age:0};
  active.push(effect);
  // The authoritative packet may arrive between two rate-limited frames.
  // Light the defender's last displayed view immediately. The next redraw
  // clears this overlay and continues the same effect on the game clock.
  if(!far&&big&&!reduced&&overlay){
   const {ctx,arena,size}=overlay;
   project(effect,ctx,arena,size,0,0,1);
  }
 }
 function step(dt){
  for(let i=active.length-1;i>=0;i--)if((active[i].age+=dt)>active[i].life)active.splice(i,1);
 }
 function clearSide(far){for(let i=active.length-1;i>=0;i--)if(active[i].far===far)active.splice(i,1)}
 function project(e,ctx,arena,size,x,y,mag){
   const {x:a,y:b,z}=e.point,p=arena.screen(a,b,z),edge=arena.screen(a+1,b,z);
   const unit=Math.min(size*.24,Math.max(size*.057,Math.hypot(edge.x-p.x,edge.y-p.y)));
   ctx.save();ctx.translate((p.x-x)*mag,(p.y-y)*mag);ctx.scale(mag,mag);
   paint(ctx,e,unit);ctx.restore();
 }
 function draw(ctx,arena,size,x=0,y=0,mag=1){
  if(!x&&!y&&mag===1)overlay={ctx,arena,size};
  for(const e of active)project(e,ctx,arena,size,x,y,mag);
 }
 return {hit,step,reset,clearSide,draw};
}
