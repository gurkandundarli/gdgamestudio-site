import {hazardHeight,hazardX} from './rules.js';
// The same room clock drives the sweep of both lights. The sights are optical
// effects only. The thermal layer samples exposed sections at the cover plane.
export function floodlights(ctx,w,h,g,now,reduced){
 const dark=now<g.outage, time=reduced?2:g.worldTime;
 ctx.save();
 const shade=ctx.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,dark?'#01061bec':'#071337d8');
 shade.addColorStop(.62,dark?'#020a1bc7':'#0a194d83');shade.addColorStop(1,'#050525b8');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 if(!dark&&!g.cine){
  ctx.globalCompositeOperation='screen';
  for(const dir of [-1,1]){
   const x=w*(.5+dir*.49),y=.04*h,end=w*(.5+dir*.37*Math.sin(time*.73+dir*.57)),r=Math.min(w,h)*.116;
   const beam=ctx.createLinearGradient(x,y,end,.74*h);
   beam.addColorStop(0,'#bffaff18');beam.addColorStop(.8,'#8bf6ff30');beam.addColorStop(1,'#e0ffff00');
   ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end-r,.76*h);ctx.lineTo(end+r,.76*h);ctx.fill();
   const halo=ctx.createRadialGradient(end,.67*h,1,end,.67*h,r);
   halo.addColorStop(0,'#c0faff55');halo.addColorStop(1,'#86e7ff00');ctx.fillStyle=halo;ctx.fillRect(end-r,.67*h-r,r*2,r*2);
  }
 }
 ctx.restore();
}
// Read the rendered pose after the 3D pass so the thermal silhouette follows
// stride, aim, crouch and knockdown without replaying the animation solver.
const bones=new WeakMap();
function joints(root){
 if(!bones.has(root)){
  const pose=root.getObjectByName('pose');
  const pair=name=>pose.children.filter(node=>node.name===name);
  bones.set(root,{head:pose.getObjectByName('head'),hips:pose.getObjectByName('torso'),
   arms:[pair('sleeve'),pair('forearm'),pair('glove')],legs:[pair('thigh'),pair('shin'),pair('boot')]});
 }
 return bones.get(root);
}
function thermalFighter(ctx,root,g,r,arena,x,y,mag){
 const tx=root.position.x,centre=arena.screen(tx,1,-22);
 const unit=Math.abs(arena.screen(tx+1,1,-22).x-centre.x)*mag;
 if(unit<3||Math.hypot(centre.x-x,centre.y-y)*mag>r+1.58*unit)return;
 const rig=joints(root);
 function project(node){
  const m=node.matrixWorld.elements,p=arena.screen(m[12],m[13],m[14]);
  return {x:(p.x-x)*mag,y:(p.y-y)*mag};
 }
 const head=project(rig.head),hips=project(rig.hips);
 const limbs=pair=>pair.map(nodes=>nodes.map(project));
 const [shoulder,elbow,hand]=limbs(rig.arms),[thigh,knee,ankle]=limbs(rig.legs);
 const neck={x:(shoulder[0].x+shoulder[1].x)/2,y:(shoulder[0].y+shoulder[1].y)/2};
 ctx.save();
 // Subtract intact cover from the silhouette, including partially demolished
 // columns. Intersect each mask separately so overlapping edges stay opaque.
 function exclude(cx,width,top,bottom){
  const left=cx-width/2,right=cx+width/2;
  const a=arena.screen(left,top,-20.57),b=arena.screen(right,top,-20.57);
  const l=(Math.min(a.x,arena.screen(left,top,-20.98).x)-x)*mag;
  const h=(Math.max(b.x,arena.screen(right,top,-20.98).x)-x)*mag;
  const v=(Math.min(a.y,b.y)-y)*mag;
  const end=bottom?(arena.screen(cx,bottom,-20.57).y-y)*mag:r;
  if(h<-r||l>r||v>r||end<-r)return;
  ctx.beginPath();ctx.rect(-r,-r,2*r,2*r);ctx.rect(l-1,v-1,h-l+2,end-v+2);ctx.clip('evenodd');
 }
 const wallX=tx+((g.px||0)*.27-tx)*1.37/20.39;
 for(let panel=-2;panel<=2;panel++)for(let i=-1;i<=1;i++){
  const u=panel*2.32+i*.6;
  if(Math.abs(u-wallX)>1.32)continue;
  for(let j=panel%2===0?2:1;j>=0;j--){
   if(!arena.blockAt(true,u,.47*(j+.5)))continue;
   exclude(u,.6,.47*(j+1),0);break;
  }
 }
 for(const side of [-1,1]){
  if(Math.abs(-hazardX(-side,g.mounts)-wallX)>1.24||g.enemyCrates&(side<0?1:2))continue;
  const h=hazardHeight(g.map);
  exclude(-hazardX(-side,g.mounts),.44,h+.34,h-.34);
 }
 ctx.globalCompositeOperation='source-over';
 ctx.lineCap=ctx.lineJoin='round';
 // Cooler fabric at the contour and warmer tissue along the bones. Both
 // limbs share each stroke; only the head and thorax need a gradient.
 function links(a,b,c,width,hot){
  ctx.beginPath();
  for(let i=0;i<2;i++){
   ctx.moveTo(a[i].x,a[i].y);ctx.lineTo(b[i].x,b[i].y);ctx.lineTo(c[i].x,c[i].y);
  }
  ctx.strokeStyle='#b5155093';ctx.lineWidth=unit*width*1.09;ctx.stroke();
  ctx.strokeStyle='#f9302ba6';ctx.lineWidth=unit*width*.92;ctx.stroke();
  ctx.strokeStyle='#ff561fa3';ctx.lineWidth=unit*width*.73;ctx.stroke();
  ctx.strokeStyle=hot;ctx.lineWidth=unit*width*.54;ctx.stroke();
  ctx.lineWidth=unit*width*.32;ctx.stroke();
 }
 links(thigh,knee,ankle,.195,'#ffac238e');
 ctx.beginPath();ctx.moveTo(neck.x,neck.y);ctx.lineTo(head.x,head.y);
 ctx.strokeStyle='#ff7425';ctx.lineWidth=unit*.195;ctx.stroke();
 const chestX=neck.x*.72+hips.x*.28,chestY=neck.y*.72+hips.y*.28;
 const core=ctx.createRadialGradient(chestX,chestY,0,chestX,chestY,unit*.405);
 core.addColorStop(0,'#fff394ed');core.addColorStop(.37,'#ffb827ec');
 core.addColorStop(.71,'#ff5422dd');core.addColorStop(1,'#bb1748d9');
 ctx.beginPath();
 ctx.moveTo(shoulder[0].x,shoulder[0].y);ctx.lineTo(shoulder[1].x,shoulder[1].y);
 ctx.lineTo(thigh[1].x,thigh[1].y);ctx.lineTo(thigh[0].x,thigh[0].y);ctx.closePath();
 ctx.fillStyle=ctx.strokeStyle=core;ctx.lineWidth=unit*.146;ctx.stroke();ctx.fill();
 links(shoulder,elbow,hand,.182,'#ffc34488');
 const face=ctx.createRadialGradient(head.x,head.y,0,head.x,head.y,unit*.241);
 face.addColorStop(0,'#fffcc4d2');face.addColorStop(.48,'#ffe755ca');
 face.addColorStop(.77,'#ff7822b9');face.addColorStop(1,'#cf14488a');
 ctx.fillStyle=face;ctx.beginPath();ctx.ellipse(head.x,head.y,unit*.203,unit*.235,0,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
export function nightScope(ctx,g,r,arena,x,y,mag){
 ctx.save();
 ctx.globalCompositeOperation='multiply';ctx.fillStyle=g.thermal?'#573e86':'#57ee88';ctx.fillRect(-r,-r,2*r,2*r);
 ctx.globalCompositeOperation='screen';ctx.fillStyle=g.thermal?'#160a37':'#135d2e';ctx.fillRect(-r,-r,2*r,2*r);
 if(g.thermal&&!g.fog){
  const actor=arena.foe?.root;
  if(actor?.visible)thermalFighter(ctx,actor,g,r,arena,x,y,mag);
  if(actor&&Number.isFinite(g.decoy)){
   const double=actor.parent.children.find(o=>o!==actor&&o.visible&&o.name===actor.name);
   if(double)thermalFighter(ctx,double,g,r,arena,x,y,mag);
  }
 }
 ctx.fillStyle='#a8ffe323';for(let dy=-r;dy<r;dy+=4)ctx.fillRect(-r,dy,2*r,1);
 ctx.restore();
}
