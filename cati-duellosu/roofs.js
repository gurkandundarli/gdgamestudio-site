import {faces} from './studio55.js';
import {roadFleet} from './traffic85.js';
import {roadY,rideCamera85,motoMap,garage,mountFighter,showroom} from './moto75.js';
import {contactField} from './contact65.js';
import {establishingShot,mountainPass,crashShot,vehicleSpeed,governor} from './direction65.js';
import {cover65,edgeScar75} from './cover65.js';
import {cineLight,waterLevel} from './cinelight55.js';
import {weaveActor} from './surface55.js';
import {lightRig,rainOn,finishSurface} from './atmosphere.js';
import {actionEffects} from './action45.js';
import * as T from './three.module.js';
import {materialFor,hazardHeight} from './rules.js';
import {batch,buildSet,themes,unlit} from './scenery.js';
import {motorSound,sound} from './audio.js';
import {makeFighter,costumeWind} from './fighter.js';
import {SoftwareRenderer} from './software.js';
const V=T.Vector3, mix=T.MathUtils.lerp, pi=Math.PI, clamp=T.MathUtils.clamp;
export const DIST=22, STEP=.47, PITCH=.6, WALL=1.20;
const dark=0x253e5d,steel=0x97adbe,amber=0xffac0c;
const coverPaint={
 ice:{fill:0x98cde4,frame:0x647c9f,trim:0xdbfeff,edge:0xffffff,sides:[0xe8feff,0x709ebe,0xafffff,0xcbf0fb],depth:.104,scatter:1.18,bounce:.17},
 sandbag:{fill:0xb09b65,frame:0x6a4e36,trim:0xf5cf91,edge:0xf9d893,sides:[0x93754d,0xe2bf86,0x875f42,0xd5b48b],depth:.119,scatter:.66,bounce:.085},
 wood:{fill:0xc2783d,frame:0x603721,trim:0xe9ac60,edge:0xffd393,sides:[0x9e5327,0xe3a167,0x803f1f,0xe4ae77],depth:.128,scatter:1.03,bounce:.31},
 glass:{fill:0x6fc9e4,frame:0x2f7199,trim:0xdbfeff,edge:0xffffff,sides:[0xb7efff,0x4696bc,0x96ffff,0xebfeff],depth:.041,scatter:1.33,bounce:.23},
 metal:{fill:0x536681,frame:0x1f3049,trim:0xffb229,edge:0xe5f4fa,sides:[0x6c7893,0x435269,0xa8bacc,0xb6d3f1],depth:.081,scatter:.77,bounce:.43}
};
function barricades(scene,theme,map){
 const blocks=[],templates=new Map();
 for(const far of [false,true])for(let panel=-2;panel<=2;panel++){
  const x=panel*2.32, z=far?-DIST+WALL:-WALL;
  const rows=panel%2===0?3:2,material=materialFor(panel,map);
  for(let i=-1;i<=1;i++)for(let j=0;j<rows;j++){
   const key=[material,i,j].join();
   let mesh=templates.get(key);
   if(!mesh){
    mesh=cover65(material,map,theme,i,j);templates.set(key,mesh);
   }
   let obj=mesh.clone();obj.position.set(x+i*PITCH,(j+.5)*STEP,z);
   blocks.push({far,panel,i,j,obj,material,x:obj.position.x,y:obj.position.y,z});scene.add(obj);
  }
 }
 return blocks;
}
function shade(scene){
 const anchor=new T.Object3D();scene.add(anchor);return anchor;
}
// All replay transforms depend on playback progress, independent of frame rate.
// The projectile uses local +Z, with the camera orbiting its actual flight path.
function finishingShot(scene,fallback){
 const stage=new T.Group(),projectile=new T.Group(),spin=new T.Group(),flash=new T.Group();
 stage.add(projectile,flash);projectile.add(spin);scene.add(stage);stage.visible=false;
 const skin=batch(),glint=batch(),turn=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2);
 function band(c,z,length,front,rear=front,b=skin){
  const shape=new T.CylinderGeometry(front,rear,length,16);
  b.solid(shape,c,0,0,z,1,1,1,turn);shape.dispose();
 }
 band(0xf99034,-.016,.079,.022);
 band(0xffbe54,.031,.017,.018,.022);
 band(0xfb7523,.05,.021,.009,.018);
 band(0xffd473,.064,.008,.002,.009);
 band(0xa8441a,-.059,.007,.022,.019);
 band(0xfdd58c,-.065,.007,.022);
 band(0xffd475,-.015,.008,.0224);
 // Turned jacket and copper driving bands. A broken spiral reads as spin,
 // even if the camera is looking along the projectile's axis.
 for(let i=0;i<4;i++)band(i%2?0xffdd93:0x763821,-.047+.0044*i,.0023,.0227);
 for(let i=0;i<12;i++){
  const a=i*pi/6,b=a+.66;
  skin.beam(i%3?0xa34a25:0xffe3b4,new V(.022*Math.cos(a),.022*Math.sin(a),-.032),
   new V(.022*Math.cos(b),.022*Math.sin(b),.021),i%3?.00078:.00129);
 }
 band(0xffeb92,-.069,.003,.017,.017,glint);
 band(0xfff6dd,-.072,.004,.009,.009,glint);
 for(let i=0;i<8;i++){
  const a=i*pi/4;
  skin.box(i%2?0xffe7a0:0xdc691f,.0216*Math.cos(a),.0216*Math.sin(a),.002,.0014,.004,.041,a);
  glint.beam(i%2?0xff9e27:0xffd947,new V(.017*Math.cos(a),.017*Math.sin(a),-.065),
   new V(.026*Math.cos(a),.026*Math.sin(a),-.22-i*.022),i%2?.00088:.0016);
 }
 band(0xffe18c,-.315,.49,.007,.0001,glint);
 band(0xffffe0,-.184,.226,.013,.001,glint);
 const slug=skin.mesh();if(!fallback)finishSurface(slug,'brass');spin.add(slug,glint.mesh(unlit));
 // Three phase-offset wisps rotate in the bullet's own frame of reference.
 const plume=batch();
 for(let j=0;j<3;j++){
  let last;
  for(let i=0;i<=16;i++){
   const k=i/16,a=j*pi*2/3+4.9*k,r=.027+.048*k;
   const v=new V(r*Math.cos(a),r*Math.sin(a),-.041-.53*k);
   if(last)plume.beam(j===1?0x9cdbff:0xffd28a,last,v,.0014*(1-.8*k));
   last=v;
  }
 }
 const wake=plume.mesh(unlit);wake.name='ballistic-wake';projectile.add(wake);
 const pressure=new T.Group();pressure.name='mach-cone';projectile.add(pressure);
 for(let i=0;i<3;i++){
  const haze=new T.Mesh(new T.TorusGeometry(1,.008,4,48),new T.MeshBasicMaterial({
   color:i===0?0xffdfb4:0xbde4fc,transparent:true,opacity:.32,depthWrite:false
  }));pressure.add(haze);
 }
 const shards=batch(),flares=new T.Group();stage.add(flares);
 flares.name='directional-sparks';
 for(let i=0;i<13;i++){
  const a=i*2.4,r=.47+.27*Math.cos(i*.7);
  shards.beam(i%3?0xf9c981:0xfff3d8,new V(.23*Math.sin(a),.23*Math.cos(a),-.09),
   new V(Math.sin(a)*r,Math.cos(a)*r,-.23-.24*Math.cos(i*1.31)),.004+.002*Math.cos(i*2.1));
 }
 flares.add(shards.mesh(unlit));
 const stars=batch();
 for(let k=0;k<24;k++){
  const a=pi*k/12,r=.12+.18*(.5+.5*Math.cos(k*37)),dx=Math.cos(a),dy=Math.sin(a),dz=.36*Math.sin(k*2.7);
  stars.beam(k%2?0xffbf41:0xfff3b9,new V(dx*r*.56,dy*r*.56,dz*r*.56),new V(dx*r,dy*r,dz*r),k%2?.009:.005);
 }
 const sparks=stars.mesh(unlit);
 const ring=new T.Mesh(new T.TorusGeometry(.229,.0056,4,40),new T.MeshBasicMaterial({color:0xffdd7e}));
 const fire=new T.Group();
 const ember=new T.IcosahedronGeometry(1,0),orange=new T.MeshBasicMaterial({color:0xff8221});
 const centre=new T.Mesh(ember,new T.MeshBasicMaterial({color:0xffffbf}));
 centre.scale.setScalar(.47);fire.add(centre);
 for(let n=0;n<9;n++){
  const petal=new T.Mesh(ember,orange);
  petal.position.set(.436*Math.cos(n*2.4),.398*Math.sin(n*2.4),-.138*Math.cos(n*4.27));
  petal.scale.setScalar(.246+.104*Math.sin(n*2.15));fire.add(petal);
 }
 flash.add(sparks,ring,fire);
 const origin=new V(),end=new V(),point=new V(),look=new V(),direction=new V(),side=new V(),forward=new V(0,0,1);
 const smooth=(x,min,max)=>T.MathUtils.smoothstep(x,min,max);
 function move(camera,g){
  const shot=g.cine;
  stage.visible=!!shot&&Number.isFinite(shot.p);
  if(!stage.visible)return false;
  const reverse=shot.mine===false,heading=reverse?-1:1;
  const p=clamp(shot.p,0,1),u=Math.min(1,p/.46),post=clamp((p-.46)/.54,0,1);
  const k=u+u*(1-u)*(.17+.37*u),portrait=camera.aspect<1;
  const tx=(reverse?g.px:g.ex)||0,tz=reverse?0:-DIST;
  const fx=(reverse?g.ex:g.px)||0, c=motoMap(g.map)?0:(reverse?g.pc:g.ec)||0;
  const height=.885-.68*c+.034*c*c,headshot=shot.kind==='head';
  const blast=shot.kind==='blast';
  const mountBit=(reverse?tx:-tx)<0?1:2;
  const x=blast?Math.sign(tx)*((g.mounts&mountBit)?1.16:3.48):tx+clamp((shot.x??tx)-tx,-.142,.142);
  const y=blast?hazardHeight(g.map):height+clamp(shot.y-height,headshot?.708:.133,headshot?.886:.497);
  origin.set(fx*.27,1.98,tz+heading*(DIST-1.61));
  end.set(x,y,tz+heading*(blast?WALL:headshot?.199:.129));
  direction.subVectors(end,origin).normalize();
  side.set(-direction.z,0,direction.x).normalize();
  point.lerpVectors(origin,end,k);point.y+=.29*k*(1-k);
  projectile.visible=p<.46;
  projectile.position.copy(point);
  projectile.quaternion.setFromUnitVectors(forward,direction);
  spin.rotation.z=40*u+1.46*Math.sin(u*3.1);
  pressure.visible=!shot.angle&&u>.018&&u<.89;
  if(pressure.visible)pressure.children.forEach((ring,i)=>{
   const a=(u*3.45+i/3)%1;
   ring.position.z=.033-a*.67;
   ring.scale.setScalar(.021+a*.119);
   ring.material.opacity=.38*(1-a)*smooth(u,0,.07)*(1-smooth(u,.67,.89));
  });
  flares.visible=post>0&&post<.21;
  if(flares.visible){
   const weight=post/.21;
   flares.quaternion.copy(projectile.quaternion);
   flares.position.copy(end).addScaledVector(direction,-.38*weight);
   flares.position.y-=.39*weight*weight;
   flares.scale.setScalar(1.17*Math.sin(pi*Math.sqrt(weight)));
  }
  wake.rotation.z=-11*u;
  wake.scale.setScalar((.92+.15*Math.sin(21*u))*smooth(u,0,.068)*(1-smooth(u,.73,.927)));
  wake.visible=wake.scale.x>.004&&!shot.angle;
  const sign=tx>0?-1:1,angle=shot.angle||0;
  const aspectScale=portrait?Math.min(2.65,.98/camera.aspect):1;
  const kneel=1-.31*c,drop=shot.nonLethal?0:smooth(post,.092,.656);
  const focusY=mix(.99*kneel+(blast?.121:headshot?.095:.063),.37,drop);
  const recoil=Math.exp(-13*post)*Math.sin(post*58);
  if(angle===1){
   // Track from the low reverse side of the roof. The lens follows the
   // shoulder down to the deck while the shooter stays out of frame.
   const approach=smooth(p,0,.56);
   camera.position.set(tx-sign*(2.89-.669*approach+.721*post)*Math.pow(aspectScale,.62),
    1.045+.093*approach+.774*drop,tz+heading*(.71-.52*approach+.26*post));
   look.set(tx,focusY,tz-heading*(.042+.532*drop));
   camera.fov=(portrait?58:54)+3*drop;
  }else if(angle===2){
   // High crane, inside the parapet, drifting overhead on impact.
   const push=smooth(p,0,.689),r=3.37+.75*(1-push);
   camera.position.set(tx+sign*r*(.717-.36*push),r*(.68+.327*push)*Math.pow(aspectScale,.6),
     tz-heading*r*(.49-.38*push));
   look.set(tx,focusY*.67,tz-heading*(.173+.356*drop));
   camera.fov=(portrait?54:44)+1.5*post;
  }else{
   // Dolly with the projectile and climb past the lip of the wall before
   // turning parallel to the deck. The follow-through reveals the whole fall.
   const turn=smooth(u,.07,.83),pull=smooth(u,.656,1),reveal=smooth(u,.937,1);
   const a=mix(1.26,.21,turn),radius=(.487+.111*Math.cos(2*pi*u))*aspectScale;
   camera.position.copy(point).addScaledVector(side,heading*sign*radius*Math.sin(a)).addScaledVector(direction,-radius*Math.cos(a));
   camera.position.y+=radius*(.17+.24*Math.cos(pi*(u+.06)));
   look.copy(point).addScaledVector(direction,.033+.185*smooth(u,.51,.96));
   camera.position.x=mix(camera.position.x,tx+sign*(2.21+.55*post)*Math.pow(aspectScale,.68),pull);
   camera.position.y=mix(camera.position.y,Math.max(2.28,y+.76),pull);
   camera.position.z=mix(camera.position.z,point.z+heading*(.537-(blast?1.68:.642)*smooth(u,.827,1)-.912*post),pull);
   camera.position.y=mix(camera.position.y,focusY+.37+1.227*post,reveal);
   look.x=mix(look.x,tx,pull);
   look.z=mix(look.z,point.z-heading*(Math.min(.434,Math.abs(point.z-end.z)*.43)+.748*drop+(blast?.974*pull:0)),pull);
   look.y=mix(look.y,focusY,pull);
   camera.fov=mix(34,portrait?57:51,pull)+Math.sin(post*pi)*4;
   // Pull focus from copper to the eyes before easing into the fall. Only
   // the lens moves, preserving the authoritative impact time and point.
   if(!blast&&!shot.nonLethal){
    const glance=smooth(u,.68,.913)*(1-smooth(u,.95,1.));
    const close=glance*(portrait?.57:1);
    look.y=mix(look.y,height+.731,close*.87);
    look.z=mix(look.z,tz,glance*.73);
    camera.fov-=11*close;
    camera.position.y=mix(camera.position.y,height+1.17,.74*glance);
    camera.position.x=mix(camera.position.x,tx+1.44*sign*Math.pow(aspectScale,.64),close*.62);
   }
  }
  camera.fov+=(portrait?6*drop:0)+(blast?5*smooth(u,.64,.96)*(1-drop):0);
  camera.position.y+=.036*recoil;
  camera.lookAt(look);
  camera.rotateZ(sign*((angle?0:.109*Math.cos(pi*1.92*u)*(1-smooth(u,.656,1)))+.036*recoil));
  flash.visible=p>=.46&&post<.136;
  if(flash.visible){
   flash.position.copy(end);
   flash.quaternion.copy(camera.quaternion);
   const q=post/.136;
   fire.visible=blast;
   if(blast){
    fire.scale.setScalar(.082+1.282*Math.sin(pi*Math.sqrt(q)));
    fire.rotation.z=q*.53;
   }
   sparks.scale.setScalar((blast?1.57:1)*(.56+3.2*Math.sqrt(q)));
   sparks.scale.z*=.74;
   sparks.rotation.z=q*.14;
   sparks.visible=q<.89;
   ring.scale.setScalar(.782+2.95*Math.sqrt(q));ring.visible=q<.52;
  }
  return true;
 }
 return {move,look};
}
// Precut the panel in local space. Each shard is the part of the rectangle
// closest to one seed, so neighbouring pieces share an exact fracture line.
function fractureCells(layer){
 const seeds=Array.from({length:10},(_,i)=>{
  const angle=2.4*i+layer*1.17,r=Math.sqrt((i+.2)/10);
  return [.289*r*Math.sin(angle),.227*r*Math.cos(angle)];
 });
 return seeds.map(([x,y],i)=>{
  let poly=[[-.297,-.232],[.297,-.232],[.297,.232],[-.297,.232]];
  for(const [u,v] of seeds){
   if(x===u&&y===v)continue;
   const side=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y);
   const next=[];
   for(let k=0;k<poly.length;k++){
    const a=poly[k],b=poly[(k+1)%poly.length],s=side(a),t=side(b);
    if(s<=0)next.push(a);
    if((s<0&&t>0)||(s>0&&t<0))next.push([mix(a[0],b[0],s/(s-t)),mix(a[1],b[1],s/(s-t))]);
   }
   poly=next;
  }
  const cx=poly.reduce((a,p)=>a+p[0],0)/poly.length,cy=poly.reduce((a,p)=>a+p[1],0)/poly.length;
  return {cx,cy,outline:poly.map(([a,b])=>[a-cx,b-cy]),seed:i};
 });
}
// One local outline per piece, cut along grain for timber, radiating away
// from the impact for glass, or splitting at plate seams for metal.
function panelCuts(material,layer){
 const shapes=[];
 function add(outline){
  const cx=outline.reduce((a,p)=>a+p[0],0)/outline.length,cy=outline.reduce((a,p)=>a+p[1],0)/outline.length;
  shapes.push({cx,cy,outline:outline.map(([x,y])=>[x-cx,y-cy]),seed:shapes.length});
 }
 const w=.297,h=.232;
 if(material==='glass'){
  const rim=[[-w,-h],[-.14,-h],[.06,-h],[w,-h],[w,-.069],[w,.092],[w,h],[.108,h],[-.066,h],[-w,h],[-w,.14],[-w,-.097]];
  const spark=[.06*Math.sin(layer*4+.8),.044*Math.cos(layer*3)];
  for(let k=0;k<rim.length;k++)add([spark,rim[k],rim[(k+1)%rim.length]]);
 }else{
  const wood=material==='wood',n=wood?5:2;
  let l=[-w,-h],r=[w,-h],m=[-.073,-h];
  for(let k=1;k<=n;k++){
   const y=h*(2*k/n-1),dy=k===n?0:wood?.027:.048;
   const left=[-w,y-dy],right=[w,y+dy],mid=[.123*Math.sin(1.79*k+layer),y];
   const notch=[m[0]+(mid[0]-m[0])*.4+(wood?.088:.024),(y+m[1])/2];
   add([l,m,notch,mid,left]);add([m,r,right,mid,notch]);
   l=left;m=mid;r=right;
  }
 }
 return shapes;
}
function shardShape({cx,cy,outline,seed},paint,cap,base){
 const b=batch(),corners=[];
 const depth=paint.depth||.17,edge=paint.edge||0xeff2e6,stone=paint.sides||[0x82909f,0x647388,0x505a6c,0x9dabb8];
 const face=cap&&cy>.102?paint.trim:base&&cy<-.018?paint.frame:paint.fill;
 const torn=paint===coverPaint.metal;
 const warp=(x,y)=>torn?.131*Math.sin(7*x+seed)*Math.cos(y*9):0;
 const front=outline.map(([x,y])=>[x*.94,y*.94,depth+warp(x,y)]);
 const rim=outline.map(([x,y],i)=>[x,y,depth*(.76+.116*Math.sin(i+seed))+warp(x,y)]);
 const back=outline.map(([x,y])=>[x*.95,y*.95,-.95*depth+warp(x,y)]);
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;
  b.quad(i%3===0?edge:stone[3],front[i],rim[i],rim[j],front[j]);
  b.quad(stone[(i+seed)%4],rim[i],back[i],back[j],rim[j]);
  corners.push(new V(...front[i]),new V(...rim[i]),new V(...back[i]));
  if(i>0&&j>0){
   b.tri(face,front[0],front[i],front[j]);
   b.tri(paint.frame,back[0],back[j],back[i]);
  }
 }
 return {cx,cy,corners,attrs:b.mesh().geometry.attributes};
}
function chips(paint){
 const gem=new T.TetrahedronGeometry(1,0);
 const colors=paint?[paint.fill,paint.trim,paint.edge,paint.sides[1],0xffac38]:[0xd8d2bc,0x535c75,0xe3ecf0,0xffb431,0x9f2413];
 const shapes=colors.map(color=>{
  const b=batch();b.solid(gem,color,0,0,0,1.36,.77,.72);
  const attrs=b.mesh().geometry.attributes;
  return {attrs,corners:Array.from({length:attrs.position.count},(_,i)=>new V().fromBufferAttribute(attrs.position,i))};
 });
 gem.dispose();
 return shapes;
}
// Render all active chunks in a single draw call, including on the CPU path.
// The pool and upload size are bounded even when a whole wall detonates.
function rubbleBatch(scene,limit){
 const geometry=new T.BufferGeometry(),capacity=limit*120;
 const buffers=['position','normal','color'].map(name=>{
  const a=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(name,a);return a;
 });
 const obj=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
 obj.name='cover-debris';obj.frustumCulled=false;obj.visible=false;scene.add(obj);
 const coord=new V();
 return function draw(items){
  obj.visible=items.length>0;
  let start=0;
  for(const item of items){
   const {attrs:a}=item.shape,{q,p,scale}=item;
   for(let i=0;i<a.position.count;i++){
    coord.fromBufferAttribute(a.position,i).applyQuaternion(q).multiplyScalar(scale).add(p).toArray(buffers[0].array,start+3*i);
    coord.fromBufferAttribute(a.normal,i).applyQuaternion(q).toArray(buffers[1].array,start+3*i);
   }
   buffers[2].array.set(a.color.array,start);start+=a.position.count*3;
  }
  geometry.setDrawRange(0,start/3);
  if(!start)return;
  for(const a of buffers){
   a.clearUpdateRanges();a.addUpdateRange(0,start);a.needsUpdate=true;
  }
 };
}
function breakage(scene,reduced){
 const pieces=[],limit=96,draw=rubbleBatch(scene,limit);
 const pool=Array.from({length:limit},()=>({p:new V(),v:new V(),q:new T.Quaternion(),axis:new V()}));
 const cells=[0,1,2].map(fractureCells),slabs={},chipsByMaterial={concrete:chips()};
 for(const [key,p] of Object.entries(coverPaint)){
  chipsByMaterial[key]=chips(p);
  slabs[key]=[0,1,2].map(j=>panelCuts(key==='ice'?'glass':key==='sandbag'?'wood':key,j).map(cell=>shardShape(cell,p,j===2,j===0)));
 }
 const cracks={concrete:[-1,1,0].map(dir=>{
  const b=batch(),ink=0x282e44;
  const point=(x,y)=>new V(dir?x*dir:y,dir?y:x*.78,.195);
  // A charred, uneven exposed edge with a pale chipped lip.
  for(let k=-3;k<=3;k++){
   const u=Math.abs(k),p=point(.273,.052*k);
   const width=.055+.042*Math.sin(k*4.76+dir*.5);
   b.box(k%2?0x485468:0x343d52,p.x,p.y,p.z,dir?width:.054,dir?.055:width,.021,.09*(k%3));
   const bevel=point(.248-width*.4,.052*k);
   if(u%2)b.box(0xc2cbce,bevel.x,bevel.y,.199,dir?.008:.043,dir?.043:.008,.009,.21*k);
  }
  for(const points of [
   [[.295,.044],[.212,.017],[.172,.067],[.125,.038],[.019,.104]],
   [[.212,.017],[.134,-.091],[.083,-.093],[.041,-.146]],
   [[.296,-.012],[.221,-.067],[.156,-.126]]
  ])for(let k=1;k<points.length;k++)b.beam(ink,point(...points[k-1]),point(...points[k]),.024-k*.004);
  // Rusted bars kink as the neighbouring column breaks free.
  for(const side of [-1,1]){
   const base=point(.234,side*.112),tip=point(.38,side*.12);
   base.z=.097;tip.z=.113;
   const bend=point(.456+.032*side,side*.164);bend.z=.068;
   b.beam(0x803c24,base,tip,.026);
   b.beam(0x673428,tip,bend,.024);
   b.beam(0xd5b397,bend,bend.clone().lerp(tip,.14),.028);
   for(let k=1;k<5;k++)b.beam(0xb46941,base.clone().lerp(tip,k/5),base.clone().lerp(tip,k/5+.047),.031);
  }
  return b.mesh();
 })};
 for(const [material,p] of Object.entries(coverPaint))cracks[material]=[-1,1,0].map(dir=>{
  const marks=batch(),glass=material==='glass',wood=material==='wood';
  const point=(x,y)=>new V(dir?x*dir:y,dir?y:x*.78,glass?.081:.196);
  for(let k=-1;k<=1;k++){
   const a=point(.288,k*.049),b=point(.195,k*.081+.034);
   const c=point(wood?-.134:.012,k*(wood?.086:.139));
   marks.beam(glass?p.edge:p.frame,a,b,.019);
   marks.beam(glass?p.edge:p.sides[0],b,c,.012);
   if(glass){
    marks.beam(p.frame,b,point(.123,k*.146+.043),.009);
    marks.beam(p.edge,c,point(-.132,k*.15-.038),.005);
    marks.beam(0x95e5ff,c,point(-.066,k*.137+.077),.006);
   }
   else marks.beam(p.edge,a,point(.221,k*.072),.009);
  }
  if(material==='metal'){
   const spot=point(.165,.015);
   // Raised, torn rim over the dark crater on the neighbouring segment.
   for(let k=0;k<10;k++){
    const a=k*pi/5,r=.06+.018*Math.sin(k*19);
    const tip=spot.clone().add(new V(Math.cos(a)*r,Math.sin(a)*r,.014*Math.sin(k*3)));
    marks.beam(k%3?0x19232c:0xcfbb8b,spot,tip,.018);
   }
   for(let i=0;i<3;i++){
    const shape=new T.CylinderGeometry(.058-i*.015,.063-i*.015,.012,9);
    marks.solid(shape,[0xbfcad8,0x35415a,0x101829][i],spot.x,spot.y,.189+i*.009,1,1,.82,new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2));shape.dispose();
   }
  }
  return marks.mesh();
 });
 function crack(blocks,b){
  for(const n of blocks){
   if(!n.obj.visible||n.far!==b.far||n.panel!==b.panel)continue;
   if(n.j===b.j&&Math.abs(n.i-b.i)===1||n.i===b.i&&n.j===b.j-1){
    const index=n.i===b.i?2:n.i>b.i?0:1;
    const mark=edgeScar75(n,index)??cracks[n.material][index];
    if(!n.obj.children.some(m=>m.geometry===mark.geometry))n.obj.add(mark.clone());
   }
  }
 }
 function clear(far){
  for(let i=pieces.length-1;i>=0;i--){
   if(far===undefined||pieces[i].far===far)pool.push(pieces.splice(i,1)[0]);
  }
  draw(pieces);
 }
 function fling(b,shape,x,y,size,above,kind){
  // A 3-column blast can release 90 full-size pieces. Prefer reclaiming
  // settled material and tiny chips so the centre of the burst stays intact.
  let s=pool.pop();
  if(!s){
   const old=pieces.findIndex(item=>item.asleep||item.small||item.life<.75);
   if(old===-1&&size<.25)return;
   s=pieces.splice(Math.max(0,old),1)[0];
  }
  const rand=Math.random;
  const small=size<.25,blast=kind==='blast'||kind==='crate';
  const mat=coverPaint[b.obj.userData.finish]||coverPaint[b.material];
  s.bounce=mat===coverPaint.sandbag?.076:small?.49:mat?.bounce??.32;
  const speed=(mat?.scatter??1)*(above?(blast?.76:.39):1)*(small?1.7:1)*(blast?1.45:kind==='pierce'?1.17:1);
  const sign=b.far?-1:1;
  const side=kind==='crate'?Math.sign(b.x-Math.sign(b.x)*3.48)*1.35:0;
  // Small impact-side splinters rebound toward the shooter. The heavier
  // pieces carry the momentum of the round through the rear of the panel.
  const back=rand()<(small?.56:blast?.41:.14);
  s.shape=shape;s.far=b.far;s.small=small;s.size=s.scale=size;
  s.p.set(b.x+x,b.y+y,b.z+(small?.166:0));
  s.v.set((side+x*6.4+rand()*1.48-.74)*speed,
   (above?.04:1.1)+(.42+rand()*1.94+y*3)*speed,
   (back?-1:1)*sign*(.78+rand()*1.73)*speed);
  s.q.identity();
  s.axis.set(rand()-.5,rand()-.5,rand()-.5).normalize();
  s.spin=(4+rand()*9)*speed*(b.material==='glass'?1.32:1);
  s.life=(small?.82:1.74)+rand()*.51;
  s.delay=above?(blast?.016:.039)*above:0;
  s.asleep=false;
  pieces.push(s);
 }
 function hit(blocks,b,animate=true,kind='block'){
  if(!b)return;
  for(const slab of blocks){
   if(!slab.obj.visible||slab.far!==b.far||slab.panel!==b.panel||slab.i!==b.i||slab.j<b.j)continue;
   slab.obj.visible=false;crack(blocks,slab);
   if(!animate||reduced?.matches)continue;
   const cap=slab.j===(slab.panel%2===0?2:1),above=slab.j-b.j;
   const finish=slab.obj.userData.finish,surface=slabs[finish]?finish:slab.material;
   const shapes=slabs[surface][cap?2:slab.j],chip=chipsByMaterial[surface];
   const swarm=surface==='glass'||surface==='ice'?24:surface==='sandbag'?19:kind==='blast'?13:9;
   for(const shape of shapes)fling(slab,shape,shape.cx,shape.cy,1,above,kind);
   for(let i=0;i<(above?3:swarm);i++){
    fling(slab,chip[i%(kind==='crate'?5:4)],Math.random()*.47-.235,Math.random()*.36-.18,.028+Math.random()*.057,above,kind);
   }
  }
 }
 const vertex=new V(),spinStep=new T.Quaternion();
 function update(dt,moving,edge,map){
  const gravity=map===23?.11:map===31?1.62:11.8;
  if(!pieces.length)return;
  if(reduced?.matches){clear();return}
  const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps;
  for(let i=pieces.length-1;i>=0;i--){
   const s=pieces[i],{p,v,q}=s;
   s.life-=dt;
   if(s.life<=0||p.y<-6){pool.push(pieces.splice(i,1)[0]);continue}
   if(s.life<.37){
    const next=s.size*T.MathUtils.smoothstep(s.life,0,.37);
    if(s.asleep)p.y=.012+(p.y-.012)*next/s.scale;
    s.scale=next;
   }
   if(s.asleep&&Math.abs(p.x)>edge)s.asleep=false;
   if(s.asleep)continue;
   for(let n=0;n<steps;n++){
    if(s.delay>0){s.delay-=h;continue}
    p.addScaledVector(v,h);p.y-=.5*h*h*gravity;v.y-=h*gravity;
    q.multiply(spinStep.setFromAxisAngle(s.axis,s.spin*h));
    const local=s.far?-DIST-p.z:p.z;
    const inside=moving?Math.abs(local)<=2.08:local>=-1.86&&local<=4.94;
    if(!inside||Math.abs(p.x)>edge||p.y>.5||p.y<-.51)continue;
    let floor=.012;
    for(const vtx of s.shape.corners)floor=Math.max(floor,.012-vertex.copy(vtx).applyQuaternion(q).y*s.scale);
    if(p.y>floor)continue;
    p.y=floor;
    if(v.y>0)continue;
    v.y*=-s.bounce;v.x*=.67;v.z*=.67;s.spin*=.53;
    if(v.y<.25&&v.lengthSq()<.29){s.asleep=true;break}
   }
  }
  draw(pieces);
 }
 function tint(p){
  slabs.concrete=cells.map((layer,j)=>layer.map(cell=>shardShape(cell,p,j===2,j===0)));
 }
 return {hit,clear,crack,update,tint};
}
// The four fuses are independent of the rebuildable wall. Replaying a
// reconnect snapshot silently starts with the same fuses already missing.
function powerBoxes(scene,reduced){
 const cabinet=batch(),mark=batch(),post=batch(),blast=batch(),core=batch();
 post.box(0x273451,0,.151,0,.124,.302,.109);
 post.box(steel,0,.048,0,.367,.096,.281);
 cabinet.box(0x222839,0,0,0,.439,.679,.298);
 cabinet.box(0xeb3621,0,0,.127,.423,.641,.059);
 for(const s of [-1,1]){
  cabinet.box(0xffbd25,0,s*.289,.146,.414,.059,.036);
  cabinet.box(0x303452,0,s*.241,.157,.411,.039,.017);
  cabinet.box(0x842225,s*.186,0,.158,.034,.455,.024);
  for(const d of [-1,1])cabinet.box(steel,s*.166,d*.294,.173,.035,.034,.019);
 }
 mark.tri(0xfff663,[-.127,-.034,.171],[.051,-.012,.171],[.052,.207,.171]);
 mark.tri(0xfff663,[-.061,-.202,.171],[.131,.045,.171],[-.057,.037,.171]);
 for(let j=0;j<29;j++){
  const a=pi*2*j/29,r=.35+.51*(1+Math.cos(7.102*j));
  const point=new V(Math.cos(a)*r,Math.sin(a)*r,.6*Math.sin(3.51*j));
  blast.beam(j%3?0xffcb2a:0xfff3c9,point,point.clone().multiplyScalar(.53+.31*Math.sin(5*j)),.019+.009*Math.sin(3*j));
 }
 const gem=new T.IcosahedronGeometry(1,0);
 core.solid(gem,0xfffcac,0,0,0,.457,.436,.426);
 for(let n=0;n<7;n++)core.solid(gem,0xff7928,.348*Math.cos(4*n),.364*Math.sin(4*n),-.05,.258,.249,.274);
 gem.dispose();
 const box=cabinet.mesh();box.add(mark.mesh(unlit));box.castShadow=true;
 const stem=post.mesh(),rays=blast.mesh(unlit),fire=core.mesh(unlit);
 const drum=batch(),load=batch(),rope=batch();
 const steelDrum=new T.CylinderGeometry(1,1,1,12);
 drum.solid(steelDrum,0xf53f18,0,0,0,.213,.661,.204);
 drum.solid(steelDrum,amber,0,0,0,.216,.11,.208);
 for(const h of [-.319,-.169,.169,.319])drum.solid(steelDrum,0x344258,0,h,0,.222,.032,.218);
 drum.solid(steelDrum,0xffd23b,0,.34,.04,.055,.035,.055);steelDrum.dispose();
 load.box(0x25374e,0,0,0,.434,.65,.337);
 load.box(0xff9618,0,0,.11,.384,.53,.134);
 for(let j=-1;j<=1;j++)load.box(0x191d34,0,j*.152,.191,.339,.071,.026,.33);
 for(const side of [-1,1]){
  load.box(0xffdb45,0,side*.29,.17,.44,.061,.04);
  rope.beam(0x202d41,new V(side*.16,.31,0),new V(0,.62,0),.031);
 }
 rope.box(0x19354d,0,4.58,0,.029,8,.029);
 rope.box(0xf6b43b,0,.58,0,.13,.19,.1);
 const barrel=drum.mesh(),cargo=load.mesh(),cable=rope.mesh();
 const boxes=[];
 for(const far of [false,true])for(const sign of [-1,1]){
  const x=sign*3.48,z=far?-DIST+WALL:-WALL;
  const unit=new T.Group(),base=stem.clone(),sparks=rays.clone(),flash=fire.clone();
  const power=box.clone(),fuel=barrel.clone(),weight=cargo.clone(),wire=cable.clone();
  unit.add(power,fuel,weight,wire);
  base.position.set(x,0,z);
  unit.position.set(x,.64,z);
  sparks.position.set(x,.64,z+.188);flash.position.copy(sparks.position);
  scene.add(base,unit,sparks,flash);
  boxes.push({far,bit:sign<0?1:2,unit,sparks,flash,base,power,fuel,weight,wire});
 }
 function reset(g){
  for(const b of boxes){
   const mount=b.far?3-b.bit:b.bit;
   const x=(b.bit===1?-1:1)*((g?.mounts&mount)?1.16:3.48);
   for(const mesh of [b.base,b.unit,b.sparks,b.flash])mesh.position.x=x;
   b.missing=((b.far?g?.enemyCrates:g?.crates)||0)&b.bit;
   const crane=hazardHeight(g?.map)>2,fuel=[7,8,11,12,13,14,19,20,24,25,26,29,32,33,34].includes(g?.map);
   b.base.visible=!crane;b.power.visible=!crane&&!fuel;b.fuel.visible=fuel;
   b.weight.visible=b.wire.visible=crane;
   b.unit.position.y=hazardHeight(g?.map);b.unit.rotation.z=0;
   b.unit.visible=!b.missing;b.base.visible=b.base.visible&&!b.missing;
   b.sparks.visible=b.flash.visible=false;b.age=1;
  }
 }
 function update(g,dt){
  for(const b of boxes){
   if(motoMap(g.map)||g.map===15||(g.map===17&&g.collapse>=4)){
    b.unit.visible=b.base.visible=b.sparks.visible=b.flash.visible=false;continue;
   }
   const absent=(b.far?g.enemyCrates:g.crates)&b.bit;
   if(absent&&!b.missing){
    b.age=0;b.unit.visible=false;b.missing=absent;
    sound('crate',b.unit.position.x/6);
    if(reduced?.matches)b.age=1;
    else if(b.weight.visible){b.wire.visible=false;b.unit.visible=true;b.age=-.49}
   }
   if(b.age>=.51)continue;
   if(b.age<0){
    const elapsed=.49+b.age;
    b.unit.position.y=2.56-9*elapsed*elapsed;b.unit.rotation.z=.28*elapsed;
    b.age+=Math.max(0,dt);continue;
   }
   b.unit.visible=false;
   const p=b.age/.51;
   b.sparks.visible=p<.72;
   b.sparks.scale.setScalar(.239+1.42*Math.sqrt(p));
   b.sparks.position.y=.64+p*.638-p*p*1.16;
   b.sparks.rotation.z=p*.24;
   b.flash.visible=p<.41;
   b.flash.scale.setScalar(Math.max(.02,(1-p/.41)*(.73+1.15*Math.sin(p*6))));
   b.flash.rotation.z=p*.91;
   b.age+=Math.max(0,dt);
   if(b.age>=.51)b.flash.visible=b.sparks.visible=false;
  }
 }
 reset();
 function cutaway(far){
  return boxes.filter(b=>b.far===far).flatMap(b=>[b.unit,b.base]).filter(m=>m.visible);
 }
 return {reset,update,cutaway};
}
// World-space ribbons and metal spall share a small dynamic mesh. Evaluating
// from the referee time also makes a backwards scrub restore the same sparks.
function crewTracers(scene){
 const geo=new T.BufferGeometry(),data=new Float32Array(18*28),color=new Float32Array(data.length);
 const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage),rgb=new T.BufferAttribute(color,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',attr);geo.setAttribute('color',rgb);geo.setDrawRange(0,0);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,depthWrite:false}));
 mesh.name='crew-tracers';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4;scene.add(mesh);
 const start=new V(),end=new V(),a=new V(),b=new V(),across=new V(),ray=new V();
 let cursor=0;
 function vertex(p,side,blue,unit){
  data[cursor]=p.x+side*across.x;data[cursor+1]=p.y+side*across.y;data[cursor+2]=p.z+side*across.z;
  color[cursor++]=(blue?.22:1.75)*unit;color[cursor++]=(blue?1.48:.84)*unit;color[cursor++]=(blue?1.65:.19)*unit;
 }
 function streak(width,blue){
  across.crossVectors(across.subVectors(b,a),ray.subVectors(a,eye)).normalize().multiplyScalar(width);
  vertex(a,-.16,blue,.44);vertex(a,.16,blue,.44);vertex(b,1,blue,1);
  vertex(a,-.16,blue,.44);vertex(b,1,blue,1);vertex(b,-1,blue,1);
 }
 let eye;
 return(g,camera,me,foe,quiet)=>{
  mesh.visible=false;
  if(!g.crew95||!g.crewAt||quiet)return;
  cursor=0;eye=camera.position;
  for(let i=0;i<2;i++){
   const shot=g.crew95[i].last,other=g.crew95[1-i];
   if(!shot)continue;
   const age=(g.crewAt-shot.at)*.001;
   if(age<0||age>.46)continue;
   const who=i?foe:me;
   who.muzzle.getWorldPosition(start);
   const dx=shot.offset??(shot.x-other.x);
   end.set(other.x+dx,shot.y,(i?0:-22)+other.lane+(i?-.26:.26));
   if(age<.16){
    a.lerpVectors(start,end,clamp(age/.115-.42,0,1));
    b.lerpVectors(start,end,clamp(.17+age/.115,0,1));
    streak(.018,shot.assisted);
   }
   if(!shot.damage||age<.06)continue;
   const u=age-.06;
   for(let j=0;j<11;j++){
    const phi=j*2.4+shot.at%7,v=1.66+.65*(j%5);
    if(u>.22+(j%5)*.047)continue;
    const dx=v*Math.sin(phi)-1.35,dy=v*Math.cos(phi)+1,dz=(i?-1:1)*(1.62+.3*j);
    const t0=Math.max(0,u-.031);
    a.set(end.x+t0*dx,end.y+t0*(dy-5*t0),end.z+t0*dz);
    b.set(end.x+u*dx,end.y+u*(dy-5*u),end.z+u*dz);
    streak(.016*(1-u*1.95),shot.assisted||j%5===0);
   }
  }
  if(cursor){geo.setDrawRange(0,cursor/3);attr.needsUpdate=rgb.needsUpdate=true;mesh.visible=true}
 };
}
// Two merged meshes share geometry on both roads. Never put a vertical
// support between the bikes: it would obscure a shot that the server allows.
export function sectorGates(scene){
 const parts=[];
 const ink=0x0b1a30,white=0xf0f8ff;
 for(const finish of [false,true]){
  const c=finish?0xffbe35:0x32f3dd;
  const {box,quad,mesh}=batch();
  for(const s of [-1,1]){
   box(ink,0,2.96,4.23*s,.17,.28,1.5);
   box(c,-.09,2.95,4.23*s,.012,.14,1.35);
   for(let k=0;k<4;k++)box(ink,-.1,2.95,s*(4.28+k*.16),.018,.2,.058,0,0,s*.46);
  }
  box(ink,0,1.71,4.82,.31,3.42,.25);
  box(c,-.16,1.81,4.82,.018,2.86,.092);
  box(ink,0,.19,4.82,.8,.38,.56);
  box(ink,0,2.81,4.33,.14,.13,1.44,0,0,.79);
  box(ink,0,3.45,0,.16,.62,9.8);
  box(c,0,3.15,0,.18,.053,9.8);
  box(white,0,3.76,0,.18,.036,9.8);
  for(const s of [-1,1]){
   for(let k=0;k<3;k++)box(c,-.1,3.48,s*(3.3+k*.26),.018,.45,.154,0,0,s*.43);
   for(let k=0;k<8;k++)box(c,k*-.86-.64,.028,s*3.04,.54,.014,.104);
  }
  for(let i=0;i<24;i++)for(let j=0;j<2;j++){
   const stripe=(i+j)%2===0,z=(i-12)*.25,x=(j-1)*.25,y=.034;
   quad(finish?(stripe?white:ink):c,[x,y,z],[x,y,z+.25],[x+.25,y,z+.25],[x+.25,y,z]);
   if(finish&&stripe)quad(white,[-.091,3.22+j*.25,z],[-.091,3.22+j*.25,z+.25],[-.091,3.47+j*.25,z+.25],[-.091,3.47+j*.25,z]);
  }
  if(!finish)for(let j=0;j<14;j++)box(j%2?white:c,-.09,3.45,(j-6.5)*.38,.02,.19,.21,0,0,-.48);
  const obj=mesh(unlit);
  for(const side of [0,1]){
   const m=side?obj.clone():obj;
   m.visible=false;m.name=(finish?'finish-':'split-')+side;
   m.scale.z=side?-1:1;scene.add(m);parts.push(m);
  }
 }
 return g=>{
  for(let n=0;n<4;n++){
   const part=parts[n],i=n%2,b=g.sprint&&g.crew95?.[i];
   if(!b){part.visible=false;continue}
   const remain=(n<2?b.distance<265?250:500:750)-b.distance;
   part.visible=remain<=82&&remain>=-14;
   if(part.visible){
    part.position.set(b.x+remain,roadY,-22*i);
   }
  }
 };
}
export function createArena(target){
 const can=document.createElement('canvas');
 const gl=can.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false});
 let renderer;
 if(gl)try{renderer=new T.WebGLRenderer({canvas:can,context:gl,alpha:true,antialias:true});}catch{}
 const fallback=!renderer;
 if(fallback) renderer=new SoftwareRenderer();
 target.replaceChildren(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.08,108);
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const movie=finishingShot(scene,fallback),debris=breakage(scene,reduced),fuses=powerBoxes(scene,reduced);
 const ambient=new T.HemisphereLight(0xfffaff,0x92add0,1.77);
 const sunlight=new T.DirectionalLight(0xffebc5,2.1);
 const rim=new T.DirectionalLight(0x95e2ff,.71);
 rim.position.set(2,3,-6);
 sunlight.position.set(-14,20,-3);sunlight.target.position.set(0,0,-11);
 scene.add(ambient,sunlight,sunlight.target,rim);
 if(!fallback){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
  Object.assign(sunlight.shadow.camera,{left:-20,right:20,bottom:-18,top:18,near:1,far:58});
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.bias=-.00038;sunlight.shadow.normalBias=.025;
 }
 const rig=lightRig(scene,sunlight,ambient,rim,fallback),effects=actionEffects(scene,fallback);
 const contact=contactField(scene,fallback),traces105=crewTracers(scene);
 let gates;
 const cinema=fallback?null:cineLight(renderer,scene);
 let currentMap,location,blocks=[],me,foe,decoy,meShadow,foeShadow,fakeShadow;
 function loadMap(map=0){
  if(!Number.isInteger(map)||!themes[map])map=0;
  if(currentMap===map)return;
  if(location){
   location.dispose();scene.remove(location.group);
  }
  currentMap=map;
  const theme=themes[map];
  ambient.color.setHex(theme.sky);sunlight.color.setHex(theme.sun);
  rim.color.setHex(theme.rim);rim.intensity=map===1?1.65:.71;
  rig.load(map,theme);location=buildSet(map,DIST,fallback||light);
  if(motoMap(map)){
   location.traffic=roadFleet(location.group,batch,unlit,fallback||light);
   // Only bike panels change on a model swap. The seat sockets are permanent.
   location.frontSeat=location.group.getObjectByName('first-seat');
   location.rearSeat=location.group.getObjectByName('second-seat');
  }
  contact.setDeck(!motoMap(map)&&map!==15);
  // Legacy roof and chassis batches already carry their material colours.
  // Preserve emissive signs and bespoke materials on the newer scenery.
  if(!fallback&&quality>0)location.group.traverse(o=>{
   if(!o.material?.isMeshLambertMaterial||!o.material.vertexColors)return;
   if(o.name==='structure'){
    const key=[16,22,29,35,38,39,45].includes(map)?'wood':
     [17,21,30,31,37,41,42].includes(map)?'concrete':'paint';
    finishSurface(o,key);o.receiveShadow=true;
   }else if(map<5&&o.castShadow)finishSurface(o,map===1?'paving':'concrete');
  });
  cinema?.load(location.group,map);
  const old=blocks;
  blocks=motoMap(map)?[]:barricades(location.group,theme,map);
  for(const b of blocks)finishSurface(b.obj,b.material);
  // An online reconnect may reapply the damage history before the first render.
  if(blocks.length)old.forEach((b,i)=>{blocks[i].obj.visible=b.obj.visible});
  if(!motoMap(map)&&map!==15)debris.tint(theme);
  if(!motoMap(map))for(const b of old)if(!b.obj.visible)debris.crack(blocks,b);
  meShadow=shade(location.group,theme);foeShadow=shade(location.group,theme);
  fakeShadow=shade(location.group,theme);fakeShadow.visible=false;
  scene.add(location.group);
 }
 // Only a team rotation changes actors during a live duel. Keep the other
 // pair detached for the next turn, and free both when the match resets.
 const reserve=[null,null];
 let priming=0;
 function fits(a,skin,weapon,paint,gear,look,name){
  return a&&a.skin===skin&&a.weapon===weapon&&a.paint===paint&&a.gear===gear&&a.look===look&&a.name===name;
 }
 function buildActor(enemy,skin,weapon,paint,gear,look,name){
  const next=makeFighter(enemy,skin,weapon,paint,{gear,look,name});
  if(!fallback)weaveActor(next.root);
  return Object.assign(next,{skin,weapon,paint,gear,look,name});
 }
 function dress(actor,enemy,skin=0,weapon=0,paint=0,gear=0,look=0,name="",rotate=false){
  if(fits(actor,skin,weapon,paint,gear,look,name))return actor;
  if(actor){
   scene.remove(actor.root);
   if(rotate){
    const side=enemy?1:0,other=reserve[side];
    reserve[side]=actor;
    if(fits(other,skin,weapon,paint,gear,look,name)){scene.add(other.root);return other}
    other?.dispose();
   }else actor.dispose();
  }
  const next=buildActor(enemy,skin,weapon,paint,gear,look,name);
  scene.add(next.root);
  return next;
 }
 function prepareMap(map){priming++;loadMap(map)}
 function prepareRide(gear){
  if(motoMap(currentMap)&&gear.map===currentMap)location.update(0,{...gear,t:0,px:0,ex:1,worldTime:0,me:160,them:160,turn:1,enemyBike:gear.enemyBike??((gear.bike||0)+2)%5});
 }
 function warmOpponent(k){
  foe=dress(foe,true,k.skin,k.weapon,k.paint,k.gear,k.look,k.name);
 }
 let compiledFor;
 function warmShaders(){
  if(fallback||!renderer.compileAsync||!me||!foe||!location)return;
  const stamp=[currentMap,quality,me.root.id,foe.root.id,scene.environment?.id].join('/');
  if(compiledFor===stamp)return;
  compiledFor=stamp;
  // Issue shader builds on both the display and the linear render path.
  // No frame is submitted and there is never a synchronous GPU wait here.
  try{
   renderer.compileAsync(scene,camera).catch(()=>{compiledFor=null});
   if(quality>=2)cinema?.warm(camera);
  }catch{compiledFor=null}
 }
 function preparePlayer(k){
  priming++;
  me=dress(me,false,k.skin,k.weapon,k.paint,k.gear,k.look,k.name);
 }
 // The team roster arrives at the start of the countdown. Build one reserve
 // per idle slot, never replacing a player or submitting an extra frame.
 function primeTeam(state,seat,now=Date.now()){
  const token=++priming;
  if(state?.mode!=='team'||state.status!=='playing'||state.turn!==1||
    state.roster?.length!==4||state.active?.length!==2||!me||!foe)return;
  const end=performance.now()+Math.min(3000,state.start-now-300);
  const active=[me,foe];
  function schedule(side){
   const run=()=>{
    if(token!==priming||performance.now()>=end||me!==active[0]||foe!==active[1])return;
    const p=state.roster[state.active[side?1-seat:seat]^2];
    if(p&&!reserve[side]){
     const args=[p.skin,p.weapon,p.paint,p.gear||0,p.look||0,p.tag||faces[p.skin]];
     if(!fits(active[side],...args))reserve[side]=buildActor(!!side,...args);
    }
    if(!side)schedule(1);
   };
   setTimeout(()=>{
    if(token!==priming||performance.now()>=end)return;
    if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:600});
    else run();
   },150);
  }
  schedule(0);
 }
 let shadowStep=0,w,h,small,light=false,adapt=governor(),pressure=0,cinematic=false,quality=2,edge=7,layout;
 // Build the requested map and kits on reset, after the quality is known.
 function setQuality(level,fps=60){
  cinematic=level===4;
  quality=Number.isInteger(level)?clamp(level,0,3):2;
  light=quality===0;adapt=governor(fps);pressure=0;
  if(!fallback){
   renderer.shadowMap.enabled=quality>=2;sunlight.castShadow=quality>=2;renderer.shadowMap.autoUpdate=true;shadowStep=0;
  }
  if(w&&h)resize(viewportWidth,viewportHeight);
 }
 // Preserve the actual viewport through device rotations during a 9:16 export.
 let portraitCapture=false,viewportWidth=0,viewportHeight=0;
 function setPortrait(on){
  if(portraitCapture===on)return;
  portraitCapture=on;resize(viewportWidth,viewportHeight);
 }
 function resize(width,height){
  viewportWidth=width;viewportHeight=height;
  w=portraitCapture?(cinematic?1080:720):width;h=portraitCapture?(cinematic?1920:1280):height;small=Math.min(w,h);
  const budget=fallback?[510000,630000,780000,1050000][quality]:[510000,1250000,2600000,4400000][quality];
  const ratio=Math.min(quality===0?1:fallback?[1,1.25,1.5,1.75][quality]:Math.min(globalThis.devicePixelRatio||1,quality===3?3:2),Math.sqrt(budget/(w*h)));
  // Decouple effects from resolution. Avoid the old second downscale when
  // switching off shadows under load. Protect the scope's minimum detail.
  const minScale=Math.min(ratio,Math.sqrt((quality===0?300000:quality===1?395000:510000)/(w*h)));
  const resolution=portraitCapture?1:Math.max(minScale,ratio*[1,.91,.82,.74][pressure]);
  const widthPx=Math.round(w*resolution),heightPx=Math.round(h*resolution);
  if(renderer.domElement.width!==widthPx||renderer.domElement.height!==heightPx)
   renderer.setSize(widthPx,heightPx,false);
  renderer.domElement.style.cssText='display:block;width:100%;height:100%';
  camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 function setBounds(g){
  edge=currentMap===17?6.5-(g.collapse||0):currentMap>=5?6.5:7;
  layout=g.layout?.length===15?g.layout:null;
 }
 function reset(g){
  for(const actor of reserve)actor?.dispose();
  reserve.fill(null);
  if(g){
   loadMap(g.map);setBounds(g);
   me=dress(me,false,g.skin,g.weapon,g.paint,g.gear,g.look,g.name);
   foe=dress(foe,true,g.enemySkin,g.enemyWeapon,g.enemyPaint,g.enemyGear,g.enemyLook,g.enemyName);
  }
  rebuild();fuses.reset(g);effects.reset();
  if(decoy)decoy.root.visible=false;
  if(fakeShadow)fakeShadow.visible=false;
 }
 function rebuild(far){
  for(const b of blocks){
   if(far!==undefined&&far!==b.far)continue;
   const column=(b.panel+2)*3+b.i+1;
   b.obj.visible=currentMap!==15&&Math.abs(b.x)<=edge&&(!layout||b.j<layout[b.far?14-column:column]);
   b.obj.clear();
  }
  debris.clear(far);effects.clear(far);
 }
 function impact(b,animate=true,kind='block'){
  if(animate)effects.scar(b,currentMap,kind);
  debris.hit(blocks,b,animate,kind);
 }
 function render(g,dt=0){
  // A highlight from an earlier turn shares the bullet camera, but never
  // drives death cues on the actor, the ship or the collapsing vehicle.
  if(g.cine?.nonLethal)g={...g,pFall:0,eFall:0,victory:0};
  const {px=0,ex=0,t=0,pc=0,ec=0,es=0,ps=0,zoom=0,shake=0,recoil=0}=g;
  // Keep aim responsive on software WebGL and thermally throttled phones.
  if(!portraitCapture&&dt>0){
   const next=adapt.sample(dt);
   if(pressure!==next){
    pressure=next;light=quality===0||pressure===3;
    // Keep the set of compiled light types stable; changing castShadow
    // at a handover otherwise recompiles every visible PBR material.
    if(!fallback)renderer.shadowMap.autoUpdate=pressure<2;
    resize(viewportWidth,viewportHeight);
   }
  }
  const fly=!!g.showFly&&!g.cine&&!g.victory&&!reduced?.matches;
  const mounted=motoMap(g.map);
  const bikeCrash=mounted&&!reduced?.matches&&g.cine?.p>.53&&!g.cine.nonLethal;
  const bikeHero=mounted&&!reduced?.matches&&(fly||g.victory>0);
  if(g.showFly&&!fly)g={...g,showFly:false};
  const presentation=g.map>=36&&g.worldTime===0&&g.showIntro&&!g.cine&&!reduced?.matches;
  const windTime=presentation?t:g.worldTime??t;
  loadMap(g.map);
  const roadT=mounted&&!presentation?g.roadTime??windTime:windTime;
  location.update(roadT,g);
  location.traffic?.(g,roadT,!!reduced?.matches);
  setBounds(g);
  if(currentMap===17||currentMap===15)for(const b of blocks)if(currentMap===15||Math.abs(b.x)>edge)b.obj.visible=false;
  if(currentMap>=5&&dt>0&&(g.phase!=='end'||mounted&&g.cine))motorSound(currentMap,zoom,g,location.frontSeat?.userData);
  me=dress(me,false,g.skin,g.weapon,g.paint,g.gear,g.look,g.name,g.online);
  foe=dress(foe,true,g.enemySkin,g.enemyWeapon,g.enemyPaint,g.enemyGear,g.enemyLook,g.enemyName,g.online);
  me.root.position.set(px,0,0);foe.root.position.set(ex,0,-DIST);
  me.root.rotation.y=Math.atan2(px-ex,DIST);
  foe.root.rotation.y=pi+Math.atan2(px-ex,DIST);
  const pf=g.pFall||0,ef=g.eFall||0,hit=g.lastImpact||g.cine;
  foe.root.rotation.x=foe.root.rotation.z=0;
  const intro=!fly&&!!g.showIntro&&!g.cine&&!reduced?.matches;
  const progress=clamp(g.intro||0,0,1),second=progress>=.5;
  me.root.visible=zoom<(mounted?.59:.43)||!!g.cine||intro||!!g.victory||(mounted&&(fly||garage(g)));
  foe.root.visible=!(mounted&&garage(g));
  const wound=pf?0:clamp((g.injured||0)/.48,0,1);
  me.root.rotation.x=me.root.rotation.z=0;
  const psign=hit?((hit.x??px)>px?-1:1):g.pHitSide||1, esign=hit?((hit.x??ex)>ex?1:-1):g.eHitSide||-1;
  if(mounted){
   mountFighter(me,location.frontSeat,false,pf);
   mountFighter(foe,location.rearSeat,true,ef);
  }
  // Keep gameplay coordinates authoritative. Only the post-impact skeleton
  // travels beyond a platform, driven by replay time rather than frame count.
  const wind=costumeWind(currentMap,g.turn,windTime,reduced?.matches);
  function pose(actor,far,f,sign,stride){
   const x=actor.root.position.x,air=currentMap===15;
   const lateral=currentMap<5&&Math.abs(x)>4.58&&
    (hit?.kind==='blast'||Math.sign(x)===(far?-sign:sign));
   const over=lateral||air||currentMap>=26||[5,6,7,13,14,16,19,20,23,24,25].includes(currentMap)||
    (currentMap>=5&&(hit?.kind==='blast'||Math.abs(x)>edge-2.56));
   // Catch on the lip for a beat, then accelerate away from the deck.
   const edgeHold=!mounted&&over&&!air&&![23,31].includes(currentMap);
   const launch=over?T.MathUtils.smoothstep(f,.068,edgeHold?.59:.75):0;
   const tumble=!mounted&&over?clamp((f-(air?.14:.54))/(air?.86:.46),0,1):0;
   const dir=far?-1:1;
   const dropStart=over&&f>0&&!mounted&&!air?actor.root.position.clone():null;
   if(f>0&&!mounted){
    const sea=waterLevel(currentMap,windTime);
    const pace=vehicleSpeed(currentMap);
    const drop=sea!=null?Math.min(10,-sea+1.02):[13,26,36].includes(currentMap)?3.06:[47,51,52].includes(currentMap)?8.1:[49,54,55].includes(currentMap)?3.5:currentMap===50?1.45:currentMap===45?4.36:currentMap===23?-.75:currentMap===31?.81:3.78;
    actor.root.position.x+=lateral?Math.sign(x)*(3.19*launch+.88*tumble):dir*sign*(.29*T.MathUtils.smoothstep(f,.06,.624)+.62*launch);
    actor.root.position.z+=dir*(lateral?.72*launch:(air?1.2:[24,33].includes(currentMap)?3.5:2.51)*launch+.83*tumble);
    // Preserve the horizontal momentum at launch, then let drag pull
    // the body behind its moving deck. The referee's x is untouched.
    actor.root.position.x-=Math.min(2.47,pace*.057)*tumble*tumble;
    const gravity=currentMap===31?.77:1;
    actor.root.position.y+=(currentMap===31?1.24:.36)*Math.sin(pi*launch*gravity)-drop*tumble*tumble;
    if(edgeHold)actor.root.position.y-=.125*Math.sin(pi*T.MathUtils.smoothstep(f,.47,.75));
   }
   const blast=g.detonated?clamp(1-(t-g.detonated.time)*1.65,0,1)*Math.min(1,3/Math.max(.01,Math.abs(g.detonated.z-actor.root.position.z))):0;
   const region=f?(hit?.region||hit?.kind):far?g.eRegion:g.pRegion;
   const reloadAt=far?g.eLoad:g.pLoad;
   const victory=(far?pf:ef)?g.victory||0:0;
   const crouch=mounted?0:(far?ec:pc)||0,bank=g.bank||0;
   const close=far?g.otherWhiz:g.whiz;
   const surprise=!close||reduced?.matches?0:close.d*Math.sin(pi*clamp((t-close.at)/.37,0,1));
   return {map:currentMap,mounted,travelX:dir*(far?ex:px),
    rideSpeed:mounted?(g.crew95?.[far?1:0]?.speed??g.rideSpeed??20):0,crew:!!g.crew95,
    sync:(far?g.eSync:g.pSync)||0,tuck:(far?g.eTuck:g.pTuck)||0,brace:(far?g.eBrace:g.pBrace)||0,radio:(far?g.eRadio:g.pRadio)||0,
    accel:mounted?(actor.ride85?.accel??(far?g.eAccel:g.pAccel)??0):0,
    bank:mounted?(actor.ride85?.bank||0):bank,dodge:mounted&&!reduced?.matches?clamp(stride,-1,1):0,surprise,
    saddleYaw:-pi*.5-actor.root.rotation.y,blast,rain:rainOn(g),water:[20,29,34,48,53].includes(currentMap)?.35+.3*Math.sin(windTime*1.55):0,
    intro:intro&&far===second?progress*2-(far?1:0):0,
    deckTravel:dropStart?.sub(actor.root.position).applyQuaternion(actor.root.quaternion.clone().invert()),
    variant:((g.variant||0)+(far?1:0))%3, lowAmmo:g.ammo===1&&(far?g.eAim:g.pAim)>.5?1:0,
    stop:reduced?.matches?0:(far?g.eStop:g.pStop)||0,
    dodgeSmile:reduced?.matches?0:Math.sin(pi*((far?g.eSmile:g.pSmile)||0)),
    lastLook:g.cine&&!g.cine.nonLethal&&g.cine.mine===far?T.MathUtils.smoothstep(g.cine.p,.23,.435)*(1-T.MathUtils.smoothstep(g.cine.p,.47,.58)):0,
    snow:[4,9,27,40,50,53].includes(currentMap)?Math.min(1,.32+t*.04):0,cold:[4,9,27,40,50,53].includes(currentMap),
    hold:far?undefined:clamp(Number(g.hold)||0,0,1),
    gesture:reduced?.matches?0:clamp((far?g.eGesture:g.pGesture)||0,0,1),
    nearMiss:surprise,whizPhase:close&&!reduced?.matches?clamp((t-close.at)/.53,0,1):0,whizDir:close?.d||0,
    health:clamp(((far?g.them:g.me)??160)/160,0,1),
    feedback:clamp((far?g.eMood:g.pMood)||0,-1,1),
    // The online referee uses a fixed head ellipse. Keep the rendered
    // head within that ellipse, including during the maximum bank.
    online:!!g.online,balance:clamp(bank*dir,-.18,.18),
    peek:reduced?.matches?0:(g.online?.29:.42)*crouch*Math.sin(windTime*2.17+(far?1.38:0)),
    edge:edgeHold&&f>0,edgeDir:lateral?Math.sign(x)*dir:sign,
    gaze:clamp((ex-px)*.19,-1,1),region,reload:clamp((t-(reloadAt??-100))/.98,0,1)%1,
    victory,celebration:clamp(g.celebration||0,0,9),wind:dir*wind,windTime,reduced:reduced?.matches,tumble,air:air?1:0,roll:reduced?.matches?0:far?g.eRoll:g.pRoll,dir:Math.sign(stride)||1};
  }
  const player=pose(me,false,pf,psign,ps),opponent=pose(foe,true,ef,esign,-es);
  if(me.root.visible)me.update(t,mounted||intro?0:g.shelter?1:pc,ps,g.recoil,pf,g.pAim,wound,hit?.kind,psign,player);
  if(foe.root.visible)foe.update(t+.7,mounted||intro?0:ec,-es,g.eRecoil,ef,g.eAim,ef?0:clamp((g.stun||0)/.32,0,1),hit?.kind,esign,opponent);
  fakeShadow.visible=!mounted&&Number.isFinite(g.decoy)&&!g.cine&&!intro;
  if(fakeShadow.visible){
   decoy=dress(decoy,true,g.enemySkin,g.enemyWeapon,g.enemyPaint,g.enemyGear,g.enemyLook,g.enemyName);
   decoy.root.position.set(g.decoy,0,-DIST);
   decoy.root.rotation.y=pi+Math.atan2(px-g.decoy,DIST);
   decoy.update(t+.12,ec,0,0,0,g.eAim,0,'body',1,{...opponent,edge:false,tumble:0,victory:0});
   fakeShadow.position.set(g.decoy,0,-DIST);
  }
  if(decoy)decoy.root.visible=fakeShadow.visible;
  if(currentMap===15)fakeShadow.visible=false;
  for(const [shadow,who,f,sign] of [[meShadow,me,pf,psign],[foeShadow,foe,ef,esign]]){
   const down=T.MathUtils.smoothstep(f,.122,.657),a=who.root.rotation.y+sign*down*.134;
   shadow.visible=!mounted&&currentMap!==15&&Math.abs(who.root.position.x)<edge&&Math.abs(who.root.position.z+(who===foe?DIST:0))<1.29;
   shadow.rotation.y=a;
   shadow.position.set(who.root.position.x+.82*down*Math.sin(a),0,who.root.position.z+.82*down*Math.cos(a));
   shadow.scale.set(1-.11*down,1,1+down*1.79);
  }
  let focus=0;
  if(fly||intro)movie.move(camera,g);
  if(fly){
   establishingShot(camera,currentMap,g.fly||0);
  }else if(intro){
   const actor=second?foe:me,u=progress*2-(second?1:0);
   const push=T.MathUtils.smoothstep(u,0,.94),side=second?1:-1;
   const head=actor.root.getObjectByName('head').getWorldPosition(new V());
   const range=(w<h?3.32:2.84)-push*(w<h?.86:1.18);
   const arc=side*(.69-.86*push)-Math.atan2(px-ex,DIST);
   const target=head.clone();target.y-=mix(.39,.14,push);
   camera.position.set(head.x+side*range*Math.sin(arc),head.y+.14+.52*(1-push),head.z+side*range*Math.cos(arc));
   camera.fov=w<h?43:39;camera.lookAt(target);
   camera.rotateZ(side*.029*(1-push));
   focus=camera.position.distanceTo(head)-.105;
  }else if(!movie.move(camera,g)){
   const portrait=w<h;
   const x=mix(portrait?px*1.13+.27:px*.91+.69,px*.27,zoom),y=mix(2.68,1.98,zoom);
   camera.position.set(x,y,mix(portrait?5.17:4.78,-1.61,zoom));
   const span=mounted?Math.max(6.55,12.42*small/w):g.online?Math.max(6.55,11.85*small/w):Math.max(6.36,8.4*small/w);
   const fovScoped=2*Math.atan((span*h/small)/((DIST-1.61)*2))*180/pi;
   camera.fov=mix(portrait?54:48,fovScoped,zoom)-recoil*.16;
   const aim=new V(mix(px*.79,0,zoom)+shake*(Math.random()-.5),mix(1.04,1.1,zoom)+recoil*.24+shake*(Math.random()-.5),mix(-3.18,-DIST,zoom));
   if(mounted){
    const pull=1-zoom;
    const shoulder=px+.83+(portrait?.21*(px-ex):0),back=portrait?6.14:5.27;
    camera.position.x=mix(shoulder,px*.27,zoom);
    camera.position.y+=.59*pull;
    camera.position.z+=(portrait?.97:.49)*pull;
    aim.y+=.125*pull;
    aim.z-=1.25*pull;
    // Interpolate the sight line on the target plane, keeping a rider at
    // either extreme on screen throughout a portrait scope transition.
    const centre=px+.67+(ex-px)*(portrait?.19:.12);
    const distant=shoulder+(centre-shoulder)*(back+DIST)/(back+4.43);
    const target=mix(distant,aim.x-px*.79*pull,zoom);
    aim.x=mix(camera.position.x,target,(camera.position.z-aim.z)/(camera.position.z+DIST));
   }
   camera.lookAt(aim);
   if(!zoom&&g.quake)camera.rotateZ(.005*g.quake*Math.cos(22*t));
  }
  if(g.cine)focus=camera.position.distanceTo(movie.look);
  if(g.cine&&!mounted&&(pf||ef)){
   const who=pf?me:foe;
   camera.position.x+=who.root.position.x-(pf?px:ex);
   camera.position.z+=who.root.position.z+(pf?0:DIST);
   camera.position.y+=who.root.position.y;
   const tumble=(pf?player:opponent).tumble;
   camera.fov+=12*tumble;
   if(tumble>0){
    const at=who.root.getObjectByName('torso').getWorldPosition(new V());
    const head=who.root.getObjectByName('head').getWorldPosition(new V());
    at.lerp(head,.32);
    const follow=T.MathUtils.smoothstep(tumble,0,.65);
    const water=waterLevel(currentMap,windTime);
    const roll=[6,11,15,24,33].includes(currentMap)?.42:[23,31].includes(currentMap)?.26:.094;
    const dir=pf?1:-1;
    if(water!=null){
     camera.position.y=Math.max(camera.position.y,water+.83);
     camera.position.z+=dir*2.55*follow;
    }else if(currentMap>=5){
     camera.position.z+=dir*1.84*follow;
    }else{
     camera.position.x+=Math.sign(who.root.position.x)*1.5*follow;
    }
    const start=camera.quaternion.clone();
    camera.lookAt(at);camera.rotateZ(dir*roll*tumble);
    camera.quaternion.copy(start.slerp(camera.quaternion,T.MathUtils.smoothstep(tumble,0,.23)));
    focus=camera.position.distanceTo(at);
   }
  }
  if(g.victory>0){
   const side=pf?1:-1,actor=pf?foe:me,angle=.61-.85*T.MathUtils.smoothstep(g.victory,0,1);
   const x=actor.root.position.x,z=actor.root.position.z;
   // An unobstructed portrait above the deck, then a wider shot on bikes.
   const radius=(w<h?3.5:2.93)-g.victory*.28;
   camera.position.set(x+side*radius*Math.sin(angle),1.96+.11*Math.sin(pi*g.victory),z+side*radius*Math.cos(angle));
   camera.fov=w<h?48:39;
   camera.lookAt(x,1.295,z);
   focus=camera.position.distanceTo(new V(x,1.38,z));
   if(currentMap===13||currentMap===26){
    const pull=T.MathUtils.smoothstep(g.victory,.25,.95);
    camera.position.lerp(new V(side*4.8,-.45,z+side*(currentMap===26?(w<h?16:12):w<h?15:10)),pull);
    camera.lookAt(x*(1-pull),1.295-2.27*pull,z);
    focus=camera.position.distanceTo(new V(x,1,z));
   }
  }
  if(mounted&&garage(g)){
   showroom(camera,g,me);focus=0;
  }else if(bikeHero){
   mountainPass(camera,fly?g.fly||0:g.victory,!fly,pf?foe.root.position:me.root.position);
   focus=0;
  }else if(bikeCrash){
   crashShot(camera,g);focus=0;
  }
  if(mounted&&g.view85&&!g.cine&&!g.victory&&(garage(g)||!reduced?.matches&&
   (fly||g.chase&&!zoom&&['hide','incoming','return','recover'].includes(g.phase)))){
   if(rideCamera85(camera,g,me,g.view85)){focus=0;if(g.view85===1||g.view85===3)me.root.visible=false}
  }
  // Use the actual animated bodies. Only change the presentation camera,
  // never the authoritative aim or the coordinates stored with a clip.
  const broadcast=g.cine?g.cine.angle:g.director95;
  if(broadcast>=3){
   const nearShot=g.cine?g.cine.mine!==false:!!g.aiming;
   const near=broadcast===4?!nearShot:nearShot;
   const subject=near?me:foe,other=near?foe:me;
   const root=subject.root.position,target=other.root.position;
   const dir=near?1:-1,cut=g.cine?.p??(.5+.5*Math.sin(windTime*.63));
   if(broadcast===5){
    const center=me.root.position.clone().lerp(foe.root.position,.5);
    const span=me.root.position.distanceTo(foe.root.position)+4;
    const range=Math.max(1,1/camera.aspect)*span*1.07;
    const swing=.37*(cut-.5);
    camera.position.set(center.x+range*Math.cos(swing),center.y+2.7+.14*range,center.z+range*Math.sin(swing));
    camera.fov=54;center.y+=1;camera.lookAt(center);focus=range;
   }else{
    const helmet=broadcast===6;
    const kick=g.cine?Math.pow(Math.max(0,1-5*cut),2):0;
    const sight=target.clone();sight.y+=1.28;
    const axis=root.clone().sub(target);axis.y=0;axis.normalize();
    camera.position.copy(root).addScaledVector(axis,helmet?-.26:2.9-.48*cut);
    const side=helmet?.12:camera.aspect<1?.43:.71;
    camera.position.x+=side*axis.z;camera.position.z-=side*axis.x;
    camera.position.y+=(helmet?1.71:1.97)+.07*kick;
    camera.fov=(helmet?23:camera.aspect<1?36:30)-cut*3;
    camera.lookAt(sight);camera.rotateZ(dir*.027*kick);focus=camera.position.distanceTo(sight);
    if(helmet)subject.root.visible=false;
   }
  }
  if(mounted&&g.crew95&&g.crewCamera){g.crewCamera(camera,me,foe);focus=0}
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  traces105(g,camera,me,foe,reduced?.matches);
  if(g.sprint&&g.crew95&&!gates)gates=sectorGates(scene);
  gates?.(g);
  debris.update(dt,currentMap>=5,edge,currentMap);fuses.update(g,dt);
  const level=light?0:Math.max(1,quality-pressure);
  rig.step(g,reduced?.matches?0:windTime,light,level,me,foe);
  effects.update(g,dt,!!reduced?.matches,light,me,foe,location.group);
  if(!fallback&&quality>=2&&pressure>=2){
   renderer.shadowMap.needsUpdate=dt===0||++shadowStep%(pressure===2?2:3)===0;
  }
  const draw=()=>{
   contact.update(sunlight,blocks,[meShadow,foeShadow,fakeShadow],fallback||level<2,[me,foe,decoy]);
   if(!cinema){
    renderer.field=mounted||currentMap===15?null:contact.bytes;
    renderer.wet=[1,32,44].includes(currentMap)?2:rainOn(g)?1:0;
    renderer.quality=level;renderer.render(scene,camera);return}
   const quiet=!!reduced?.matches;
   const hot=!quiet&&!focus&&zoom<.43&&Math.max(recoil,g.eRecoil||0)>.016;
   const heat=hot?(recoil>g.eRecoil?me:foe).muzzle.getWorldPosition(new V()):null;
   cinema.draw(camera,g,quiet?0:windTime,level,quiet?0:focus,heat);
  };
  if(mounted)draw();
  else if(g.victory||intro){
   // Both cuts are presentation-only. Restore the exact damage state even
   // if the GPU is lost before the frame completes.
   const far=intro?second:!!pf;
   const foreground=blocks.filter(b=>b.far===far&&b.obj.visible).map(b=>b.obj).concat(fuses.cutaway(far));
   for(const mesh of foreground)mesh.visible=false;
   try{draw()}finally{for(const mesh of foreground)mesh.visible=true}
  }else draw();
 }
 const tmp=new V();
 function screen(x,y,z){
  const p=tmp.set(x,y,z).project(camera);
  return {x:(p.x+1)*w*.5,y:(1-p.y)*h*.5};
 }
 function toPlane(x,y,z){
  const ray=tmp.set(x/w*2-1,1-y/h*2,.5).unproject(camera).sub(camera.position);
  const k=(z-camera.position.z)/ray.z;
  return {x:camera.position.x+ray.x*k,y:camera.position.y+ray.y*k,z};
 }
 function blockAt(far,x,y){
  return blocks.find(b=>b.far===far&&b.obj.visible&&Math.abs(x-b.x)<=PITCH*.5&&Math.abs(y-b.y)<=STEP*.5);
 }
 return {resize,setQuality,setPortrait,prepareMap,preparePlayer,prepareRide,warmOpponent,warmShaders,primeTeam,render,reset,rebuild,impact,screen,toPlane,blockAt,get cinematic(){return cinematic},get me(){return me},get foe(){return foe},camera,fallback,canvas:renderer.domElement};
}
