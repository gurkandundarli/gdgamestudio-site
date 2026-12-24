import * as T from './three.module.js';
import {batch,unlit} from './scenery.js';
import {finishSurface,rainOn} from './atmosphere.js';
const V=T.Vector3,{sin,cos,PI,exp,abs,max,min}=Math,clamp=n=>min(1,max(0,n));
const cars=[5,8,13,19,25];
export function hitRegion(g,point,far,kind){
 if(kind==='head'||kind==='blast')return kind;
 const x=far?g.ex:g.px,h=1-(far?g.ec:g.pc)*.41;
 return point.y<.57*h?'leg':point.y>1.05*h&&abs(point.x-x)>.127?'shoulder':'body';
}
export function salute(g,mine){
 if(g.map===6||g.map===24)return 4;
 if(cars.includes(g.map))return 3;
 const skin=mine?g.skin:g.enemySkin;
 return [0,1,2,5,8,11].includes(skin)&&g.map%2?1:(g.map+(skin||0))%2?2:0;
}
function pile(key){
 const rocks=batch(),stone=new T.DodecahedronGeometry(1,0);
 const colors={glass:[0xa7f3ff,0x56afdb],wood:[0x855433,0xe8ab6a],metal:[0x26283d,0x556679],concrete:[0x505768,0x9ca5b6]};
 for(let i=0;i<8;i++){
  const x=.248*sin(8.5*i),z=.393*cos(i*2.36),s=.02+.046*abs(sin(i*2.03));
  rocks.solid(stone,colors[key][i%2],x,.02+s*.44,z,s*(key==='wood'?2:1),s*.48,s*.76,new T.Quaternion().setFromAxisAngle(new V(0,1,0),i*2.42));
 }
 stone.dispose();return rocks.mesh();
}
export function actionEffects(scene,fallback){
 const fx=new T.Group();scene.add(fx);
 const piles=['wood','metal','glass','concrete'].map(pile);
 const marks=Array.from({length:24},()=>{const m=piles[0].clone();fx.add(m);return m});
 let cursor=0,fireIndex=0,lastTime,prev=[0,0],lastBlast;
 function scar(b){
  if(!b?.obj?.visible)return;
  const mesh=marks[cursor++%marks.length];
  const k=['wood','metal','glass','concrete'].indexOf(b.material);
  mesh.geometry=piles[k<0?3:k].geometry;mesh.visible=true;
  mesh.position.set(b.x,.005,b.z);mesh.rotation.y=b.x*3;
  mesh.userData.far=b.far;mesh.userData.age=0;
 }
 const plume=new T.IcosahedronGeometry(1,0);
 const charcoal=new T.MeshLambertMaterial({color:0x3e4050});
 const soot=new T.MeshBasicMaterial({color:0x231f2c});
 const sparks=new T.MeshBasicMaterial({color:0xffb22a});
 const scarShape=new T.CircleGeometry(1,16);
 const burning=Array.from({length:4},()=>{
  const pivot=new T.Group(),hole=new T.Mesh(scarShape,soot);
  hole.rotation.x=-PI/2;hole.position.y=.025;hole.scale.set(.55,.32,1);pivot.add(hole);
  const wave=new T.Mesh(new T.TorusGeometry(1,.012,4,36),sparks);pivot.add(wave);
  const flame=new T.Group(),torch=batch();
  for(let j=0;j<7;j++)torch.solid(plume,[0xff5211,0xff9925,0xffef83][j%3],.19*cos(j*2),.17+.13*cos(j*2.3),.16*sin(j*2),.14,.38+.14*sin(3*j),.19);
  flame.add(torch.mesh(unlit));pivot.add(flame);
  const trails=Array.from({length:7},()=>{const p=new T.Mesh(plume,charcoal);pivot.add(p);return p});
  fx.add(pivot);return {pivot,hole,wave,flame,trails};
 });
 const metal=batch(),cyl=new T.CylinderGeometry(.017,.017,.09,9);
 metal.solid(cyl,0xffba4e,0,0,0,1,1,1);metal.solid(cyl,0xffe8a8,0,-.04,0,1.12,.15,1.12);
 cyl.dispose();const casing=metal.mesh();finishSurface(casing,'brass');
 const cases=Array.from({length:10},()=>{const m=casing.clone();fx.add(m);return {m,v:new V()}});
 const mist=new T.MeshBasicMaterial({color:0xc8dbde,transparent:true,opacity:.22,depthWrite:false});
 const vapor=Array.from({length:8},()=>{const m=new T.Mesh(plume,mist);fx.add(m);return m});
 const curtain=batch();
 for(let j=0;j<130;j++){
  const a=.2+.97*abs(sin(j*1.44)),b=2.39996*j,x=cos(b)*a,y=sin(b)*a,z=-.58+(j%11)*.116;
  curtain.beam(j%3?0x94ceec:0xdff7ff,new V(x,y,z),new V(x+.007,y+.064,z+.004),.002);
 }
 const stream=curtain.mesh(unlit);fx.add(stream);
 const shardGeo=new T.TetrahedronGeometry(.056,0),shards=Array.from({length:21},(_,i)=>{
  const m=new T.Mesh(shardGeo,new T.MeshBasicMaterial({color:i%2?0xb5f4ff:0x5fb7d9}));fx.add(m);return m;
 });
 function clear(far){
  for(const m of marks)if(far==null||far===m.userData.far)m.visible=false;
 }
 function reset(){
  lastTime=lastBlast=null;prev=[0,0];cursor=fireIndex=0;
  for(const m of fx.children)m.visible=false;
 }
 function update(g,dt,quiet,light,me,foe){
  const t=g.t||0;
  if(lastTime!=null&&lastTime>t)reset();
  lastTime=t;
  const film=g.cine,orbit=g.map===23;
  const c=film?.p||0;
  stream.visible=!!film&&!quiet&&rainOn(g)&&c<.46&&!light;
  if(stream.visible){
   const f=c/.46,k=f+.22*f*(1-f),reverse=film.mine===false;
   const x=reverse?g.ex:g.px,z=reverse?-22:0;
   stream.position.set(x*.27*(1-k)+film.x*k,1.98*(1-k)+film.y*k,z+(reverse?1:-1)*(1.61+20.39*k));
   stream.rotation.z=.09*sin(9*k);stream.position.y+=.12-.46*(f*7%1);
  }
  for(let j=0;j<shards.length;j++){
   const m=shards[j],u=clamp((c-.412)/.153);
   m.visible=!!film?.glass&&u>0&&u<1&&!quiet;
   if(!m.visible)continue;
   const r=(j%4+1)*.067+u*1.57,a=j*2.4;
   m.position.set(film.x+r*sin(a),film.y+r*cos(a)-u*u*1.32,(film.mine===false?-1.2:-20.8)+(film.mine===false?1:-1)*u*1.4);
   m.rotation.set(j+u*5,j*3+u*14,u*6);m.scale.set(1-u,1.7*(1-u),.23);
  }
  for(const m of marks)if(m.visible){
   if(orbit||g.map===15||g.map===17&&abs(m.position.x)>6.5-g.collapse)m.visible=false;
   m.scale.setScalar(T.MathUtils.smoothstep(m.userData.age+=dt,.33,1.19));
  }
  const blast=g.detonated;
  if(blast&&blast!==lastBlast&&!quiet){
   const b=burning[fireIndex++%4];lastBlast=blast;
   b.at=blast.time;b.z=blast.z;b.pivot.visible=true;
   b.fuel=blast.kind==='crate';b.car=b.fuel&&cars.includes(g.map);
   b.pivot.position.set(blast.x,0,blast.z);
  }
  for(const b of burning)if(b.pivot.visible){
   const age=t-b.at,life=b.fuel?9:1.8;
   if(age<0||age>life||quiet||g.map===17&&g.collapse===4){b.pivot.visible=false;continue}
   b.wave.visible=age<.41;b.wave.position.y=.49;b.wave.scale.setScalar(.16+2.2*Math.sqrt(age));
   b.flame.visible=b.fuel||age<.45;b.flame.rotation.y=age*5;
   const s=(b.fuel?.8:1.5)*clamp((life-age)*2);
   b.flame.position.set(b.car?.42:0,.14,b.car?(b.z<-11?-.78:.78):0);
   b.flame.scale.set(s,(1.06+.35*sin(age*22))*s,s);
   for(let i=0;i<b.trails.length;i++){
    const m=b.trails[i],u=(age*.67+i/7)%1;
    m.visible=age>=u&&(!light||i<3);
    m.position.copy(b.flame.position);m.position.x+=.13*sin(i*9+3*u)+u*(b.car?1.6:.57);
    m.position.y+=u*1.94+.45;m.position.z+=.15*cos(11*i);
    m.rotation.z=u*2+i;m.scale.setScalar((.16+u*.23)*clamp((life-age)*1.3)*Math.sin(PI*u));
   }
  }
  for(let k=0;k<2;k++){
   const who=k?foe:me,kick=(k?g.eRecoil:g.recoil)||0;
   if(kick>.28&&kick>prev[k]+.14&&!film&&!quiet){
    const item=cases[fireIndex++%cases.length],d=k?-1:1;
    item.age=0;item.m.visible=true;
    const breech=who.root.getObjectByName('rifle');
    if(who.root.visible&&breech){
     breech.localToWorld(item.m.position.set(.071,.033,-.341));
     item.v.set(1.84,1.31,.38).applyQuaternion(breech.getWorldQuaternion(new T.Quaternion()));
    }else{
     item.m.position.set(who.root.position.x+d*.38,1.28,who.root.position.z-d*.48);
     item.v.set(1.84*d,1.31,.38*d);
    }
    const muzzle=who.root.visible?who.muzzle.getWorldPosition(new V()):new V(g.px,1.48,-1.12);
    for(let i=0;i<4;i++){
     const m=vapor[k*4+i];m.visible=!light;m.userData.at=t-i*.04;m.position.copy(muzzle);
    }
   }
   prev[k]=kick;
  }
  for(const m of vapor)if(m.visible){
   const a=t-m.userData.at;
   m.position.x+=dt*.43;m.position.y+=dt*.58;
   m.scale.setScalar(.14*sin(PI*clamp(a/.73)));if(a>.73)m.visible=false;
  }
  for(const item of cases)if(item.m.visible){
   const {m,v}=item;item.age+=dt;
   m.visible=item.age>.19&&item.age<6;
   if(item.age<=.19){m.visible=true;m.scale.setScalar(0)}else m.scale.setScalar(1);
   v.y-=dt*(orbit?.14:9.8);m.position.addScaledVector(v,dt);
   if(m.position.y<.035&&g.map!==15&&abs(m.position.x)<6.45){
    m.position.y=.035;v.y=abs(v.y)*.37;v.x*=.61;v.z*=.69;
    if(v.y<.41){v.set(0,0,0);m.rotation.z=PI/2;continue}
   }
   m.rotation.set(item.age*14,item.age*18,item.age*7);
  }
 }
 reset();return {scar,clear,reset,update};
}
