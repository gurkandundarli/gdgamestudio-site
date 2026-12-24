import * as T from './three.module.js';

const {PI,sin,cos,abs}=Math,{smoothstep,euclideanModulo:mod}=T.MathUtils;
const V=T.Vector3,sides=[-1,1],ink=0x121e34,black=0x101420,white=0xf7f4e8,
 frost=0xbad3e0,steel=0x536b86,red=0xf43522,orange=0xff7514,gold=0xffc329,cyan=0x54faff;
const disc=new T.CylinderGeometry(1,1,1,12),rock=new T.IcosahedronGeometry(1),hex=new T.CylinderGeometry(1,1,1,6);
const axis=(x,y,z,a)=>new T.Quaternion().setFromAxisAngle(new V(x,y,z),a);
const forward=axis(1,0,0,PI/2),along=axis(0,0,1,PI/2);

export const locationThemes=[
 [0x445378,0x18233d,gold,0xb7c7e2,0x1f3048,0xa2beff,0xffcabe,0xfd365d],
 [0x313646,0x141820,white,0xf1f3f5,0x181827,0xe1f9ff,0xffefd4,0x80ecff],
 [0x386465,0x193745,0xffca41,0xeaf4f5,0x1e3648,0xadc8e3,0xd9f4ff,0xff8153],
 [0x484051,0x201e2a,0xff6b0e,0xb58c75,0x28212f,0xffc2ac,0xffcf82,0xff4104],
 [0xb87b41,0x553725,0xe9bc6f,0xf7d68b,0x42392f,0xceffde,0xffffbe,0x63ed9a],
 [0xa0b6cd,0x273957,cyan,0xe7f0ff,0x293b59,0xb5c7ff,0xf7fcff,0x469cfe],
 [0x68808d,0x2a3b51,gold,0xbac9cb,0x324151,0xcce8ff,0xffeccd,0x81cbff],
 [0x91674f,0x402937,0xffd223,0xffe2b1,0x3e3337,0xffeccc,0xffd595,0xff854c]
].map(([deck,line,trim,fill,frame,sky,sun,rim])=>({deck,line,trim,fill,frame,sky,sun,rim}));

// Measured in the frame of the fighters. All travel, wheel spin and weather
// are functions of clip time, so seeking backward reproduces the same pose.
export function locationMotion(map,t){
 let rise=0,bank=0,sway=0,quake=0;
 switch(map){
  case 18:sway=.86*sin(1.27*t);bank=.035*sin(1.27*t+.4);rise=.22*cos(2.54*t);break;
  case 19:bank=.018*sin(t*.92);sway=.39*sin(t*.92+.3);rise=.019*sin(31*t);break;
  case 20:rise=.61*sin(1.55*t)+.19*sin(3.36*t);bank=.047*cos(1.55*t)+.014*sin(2.4*t);break;
  case 21:quake=Math.pow(.5+.5*cos(t*.91-3),9);rise=.14*sin(29*t)*quake;bank=.019*cos(21*t)*quake;sway=.12*sin(23*t)*quake;break;
  case 22:rise=.14*sin(1.53*t);sway=.35*cos(1.12*t);bank=.021*sin(1.12*t);break;
  case 23:rise=1.5*sin(.29*t);bank=.14*cos(.31*t);sway=2.5*sin(.28*t);break;
  case 24:rise=1.9*sin(.72*t)+.28*sin(4.1*t);bank=.061*sin(.68*t)+.009*cos(5.33*t);break;
  case 25:{
   const u=Math.min(1,mod(t+1.1,4.6)/1.6),landing=mod(t+1.1,4.6)-1.6;
   rise=8.4*u*(1-u)+.084*sin(13*t)-(landing>0?.22*sin(landing*13)*Math.exp(-4*landing):0);
   bank=.059*sin(2*PI*u)+.015*sin(5*t);break;
  }
 }
 return {rise,bank,sway,quake,tunnel:0};
}
function add(parent,b,name,material){
 const m=b.mesh(material);m.name=name;parent.add(m);return m;
}
function line(b,c,a,d,w){b.beam(c,new V(...a),new V(...d),w)}
function scroll(parent,part,animate,n,step,speed,z,offset=0){
 for(let i=0;i<n;i++){
  const mesh=part.clone();parent.add(mesh);
  animate.push(t=>mesh.position.set(mod(i*step+offset-t*speed,n*step)-n*step/2,0,z));
 }
}
export function seaImpact(vehicle,far,batch,animate,unlit,depth){
 const spray=batch();
 for(let j=0;j<38;j++){
  const a=j*2.4,x=cos(a),z=sin(a),h=.55+.49*cos(j*17);
  spray.tri(j%3?0xc9efff:white,[x-.16,0,z],[x+.16,0,z],[x*1.55,h,z*1.55]);
  spray.tri(white,[1.66*x-.055,h+.11,1.66*z],[1.66*x+.055,h+.15,1.66*z],[1.72*x,h+.33,1.72*z]);
 }
 const foam=add(vehicle,spray,'impact-spray',unlit);
 animate.push((t,g={})=>{
  const u=smoothstep((far?g.eFall:g.pFall)||0,.81,1);
  foam.visible=u>0;
  foam.position.set((far?g.ex:g.px)||0,-depth,(far?-1:1)*3.4);
  foam.scale.set(.31+u,.04+1.9*sin(2.33*u),.31+u);
 });
}
export function location45(ctx){
 const {group,world,map,dist,animate,batch,unlit,reduced}=ctx;
 const ticks=[];
 const scene={...ctx,animate:ticks};
 const [environment,vehicle]=[
  [strait,cradle],[circuit,formula],[storm,tanker],[caldera,basalt],
  [forest,canopy],[orbit,dock],[sky,transport],[dunes,rally]
 ][map-18];
 environment(scene);
 for(const far of [false,true]){
  const frame=new T.Group(),b=batch(),light=batch(),accent=far?0xec271c:0x00b4ce;
  frame.name=far?'far-deck':'near-deck';frame.position.z=far?-dist:0;group.add(frame);
  vehicle({...scene,frame,far,b,light,accent});
  add(frame,b,'structure');
  if(map!==22)add(frame,light,'running-lights',unlit);
 }
 animate.push((t,g)=>{
  const time=reduced?.matches?0:t;
  const {rise,bank,sway}=locationMotion(map,time);
  world.position.set(reduced?.matches?0:-sway,reduced?.matches?0:-rise,0);
  world.rotation.z=reduced?.matches?0:bank;
  for(const fn of ticks)fn(time,g);
 });
}

function strait({world:root,batch,unlit,animate,low,stripe,panel}){
 const world=new T.Group();root.add(world);world.position.y=2.34;
 const b=batch(),neon=batch();
 b.box(0x1c2541,0,-5.55,-11,118,.96,13);
 for(let j=-2;j<=2;j++)stripe(b,0x8594ba,0,-5.062,-11+j*2.1,110,.045);
 for(const z of [-4.53,-17.47]){
  b.box(ink,0,-4.9,z,112,.45,.21);
  neon.box(0xff2137,0,-5.41,z,103,.13,.33);
  neon.box(0x2486ff,0,-5.82,z,103,.08,.33);
  for(const s of sides){
   b.box(0x44577b,16*s,-2,z,1.51,24,1.64);
   neon.box(0xfd283e,16*s,.85,z+.84,.5,18,.13);
   neon.box(0xffddca,16*s,10.27,z,.27,.35,.27);
  }
  const cable=x=>1.87+.031*x*x;
  for(let x=-16;x<16;x+=2){
   line(b,0x262d4e,[x,cable(x),z],[x+2,cable(x+2),z],.19);
   line(neon,0xfc293e,[x,cable(x)+.12,z],[x+2,cable(x+2)+.12,z],.092);
   if(abs(x)>=8){
    b.box(0x57719d,x,(cable(x)-5)/2,z,.055,cable(x)+5,.055);
    neon.box(0xffda95,x,-1.57,z,.39,.16,.34);
    b.box(steel,x,-3.18,z,.099,3.16,.099);
   }
  }
 }
 for(const s of sides){
  b.box(steel,16*s,9,-11,1.5,1.26,13);
  b.box(steel,16*s,-6.57,-11,1.5,1.27,15);
  line(neon,red,[16*s,9.7,-4.5],[31*s,-4.77,-4.5],.17);
 }
 for(let j=-4;j<=4;j++){
  const x=j*3.21;
  b.box(steel,x,-3.79,-11,.068,2.62,.069);
  b.box(steel,x,-2.48,-11,.09,.088,1.33);
  for(const side of sides)neon.box(0xffe19c,x,-2.57,-11+side*.53,.32,.11,.46);
 }
 add(world,b,'suspension-span');add(world,neon,'bridge-neon',unlit);
 for(let lane=0;lane<5;lane++){
  const car=batch(),dir=lane<2?1:-1;
  for(let j=0;j<2;j++){
   const x=j*6,h=j?.91:.68;
   car.box([0x4f649a,0x8c3452,0xc79541,0x90a4c3][(lane+j)%4],x,-4.6,0,3.48,.62,1.5);
   car.box(0x314369,x-.26*dir,-4.19,0,1.87,h,1.33);
   car.box(0x6278a2,x-.26*dir,-4.19+h/2,0,1.89,.079,1.36);
   car.box(0x7192bb,x+.65*dir,-4.22,0,.1,.31,1.34,dir*.38);
   for(const s of sides){
    car.box(black,x+1.13*s,-4.8,0,.57,.53,1.57);
    car.box(s===dir?0xfff6d1:0xff2145,x+1.72*s,-4.52,0,.17,.19,1.53);
    panel(car,s===dir?0xf7edca:0xd12139,x+1.51*s,-4.52,.76,.33,.13);
   }
   stripe(car,0x545474,x+dir*2.7,-5.05,0,1.9,1.33);
  }
  const cars=car.mesh(unlit);cars.name='traffic';
  scroll(world,cars,animate,low?4:6,15,(9+lane*1.36)*-dir,-6.8-lane*2.1,lane*3.8);
 }
}
function cradle({b,frame,light,p,accent,deck,far,batch,animate,unlit}){
 if(far){
  b.box(frost,-6.46,1.78,-1.87,.065,3.56,.069);
  const flag=batch();
  flag.box(0xdd1020,-1.1,0,0,2.2,1.44,.033);
  flag.solid(disc,white,-1.42,0,.034,.422,.016,.422,forward);
  flag.solid(disc,0xdd1020,-1.31,0,.05,.341,.016,.341,forward);
  for(let i=0;i<5;i++){
   const a=i*2*PI/5+.31;
   flag.tri(white,[-.826+.22*cos(a),.22*sin(a),.067],[-.826+.084*cos(a+1.24),.084*sin(a+1.24),.067],[-.826+.084*cos(a-1.24),.084*sin(a-1.24),.067]);
  }
  flag.solid(disc,white,-.826,0,.065,.084,.007,.084,forward);
  const cloth=add(frame,flag,'flag',unlit);cloth.position.set(-6.46,2.71,-1.87);
  animate.push(t=>{cloth.rotation.y=.17+.24*sin(3.74*t);cloth.rotation.z=.048*cos(4.53*t)});
 }
 deck(b,18,p,accent);
 for(const s of sides){
  for(const d of sides){
   const x=6.39*s,z=d*1.84;
   b.box(gold,x,.51,z,.28,1.21,.39);
   b.box(ink,x,.72,z,.31,.22,.4);
   light.box(0xff8844,x,1.19,z,.18,.22,.19);
   line(b,ink,[x,1,z],[s*7.24,7,d*2.1],.077);
   line(b,steel,[x+s*.18,1,z],[s*7.41,7,d*2.1],.033);
  }
  b.box(ink,7.32*s,7,0,.35,.32,4.8);
  b.solid(disc,frost,7.32*s,6.92,2.07,.34,.26,.34,forward);
  b.solid(disc,gold,7.32*s,6.92,2.23,.21,.08,.21,forward);
  line(b,ink,[7.31*s,7,0],[7.31*s,7,far?11:-11],.21);
  b.box(gold,0,-.92,s*1.91,13.07,.17,.18);
  b.box(ink,0,-.6,s*1.91,12.98,.12,.16);
  light.box(0x50caff,0,-.21,s*2.03,12.96,.048,.084);
  for(let j=0;j<16;j++)b.box(gold,-6.1+j*.813,-.534,s*1.94,.12,1.05,.15,j%2?.81:-.81);
  b.box(steel,s*6.4,.59,0,.08,.085,3.61);
  b.solid(disc,steel,s*6.26,-.57,1.99,.48,.26,.48,forward);
  b.solid(disc,gold,s*6.26,-.57,2.14,.31,.11,.31,forward);
  for(const d of sides)line(b,ink,[s*6.37,-.42,d*.14],[s*6.37,-1.41,(far?11:-11)+d*.14],.074);
 }
}

// Travelling tyre marks and paired curbs turn with the track. Keep the
// asphalt level under the axles while the horizon rolls into the bend.
function circuit({world,batch,animate,stripe,low}){
 const track=new T.Group(),road=batch(),rail=batch(),stands=batch();
 world.add(track);track.name='chicane';
 stripe(road,0x454651,0,-3.99,-11,155,42);
 for(const z of [-25,-18,-4,3]){
  stripe(road,0xd7dcda,0,-3.974,z,147,.18);
  stripe(road,black,0,-3.98,z+.4,147,.17);
  for(let j=-3;j<=3;j++)stripe(rail,j%2?white:red,j*2,-3.966,z,2,.68);
 }
 for(const z of [0,-22]){
  for(const d of sides){
   stripe(road,0x31303a,0,-3.97,z+d*2.19,155,.79);
   for(let j=-3;j<4;j++)stripe(rail,0x212433,j*2,-3.954,z+d*2.16,.91,.11,.11);
  }
 }
 for(let j=0;j<3;j++){
  stripe(rail,white,4.67*j,-3.96,-11,2,.22);
  stripe(rail,0x282934,1+4.67*j,-3.956,-9.18,3.7,.17,.03);
 }
 rail.box(0x357772,0,-4.05,-11,14,.13,12);
 add(track,road,'slick-asphalt');
 scroll(track,rail.mesh(),animate,9,14,31,0);
 // Stepped grandstands with checkered marshal flags and a cantilever roof.
 for(let j=0;j<6;j++){
  stands.box(j%2?0xbf2740:0xcc3441,0,-3.29+j*.43,-2-j*.82,18,.67,.96);
  for(let k=0;k<(low?12:27);k++){
   const x=-8.73+k*(low?1.5:.66);
   stands.box([0x2a394e,0xd3def3,0xe68f31,0x497099][(k*13+j*17)%4],x,-2.79+j*.43,-2-j*.82,.51,.48+.09*sin(k*j),.43);
  }
 }
 stands.box(white,0,3.11,-4,18,.28,7,0,0,.12);
 stands.box(red,0,3.34,-.52,18,.56,.32);
 stands.box(0x173845,0,-3,0,18,2.12,.61);
 for(let i=0;i<5;i++)for(const s of sides)stands.box(white,-8+3.53*i,-3+s*.31,.35,1.55,.31,.05,-s*.5);
 for(const s of sides){
  stands.box(steel,s*7,0,-6,.31,6.21,.29);
  line(stands,ink,[7*s,.27,-6],[7*s,3,-1],.16);
 }
 scroll(track,stands.mesh(),animate,7,18,26,-33);
 const marshal=batch();
 marshal.box(steel,0,-1.3,0,.11,5.4,.11);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)marshal.box((i+j)%2?white:ink,.19+i*.38,j*.38-.04,0,.38,.38,.05);
 scroll(track,marshal.mesh(),animate,4,32,29,-28);
 animate.push(t=>track.rotation.y=.128*sin(.92*t));
}
function tyres({frame,batch,animate,low,far,unlit,reduced},xs,y,z,r,race){
 const tire=batch(),sidewall=race?gold:0x574134;
 tire.solid(disc,black,0,0,0,1,.77,1,forward);
 for(const s of sides){
  for(const [radius,color,depth] of [[.9,sidewall,.39],[.84,ink,.406],[.58,race?steel:orange,.43],[.49,black,.46],[.18,frost,.49]]){
   if(low&&s<0)continue;
   tire.solid(disc,color,0,0,depth*s,radius,.033,radius,forward);
  }
  if(!low||s>0)for(let i=0;i<3;i++)tire.box(race?steel:frost,0,0,.48*s,.885,.082,.032,i*PI/3);
 }
 if(!race)for(let j=0;j<14;j++)tire.box(0x24212b,sin(j*PI/7),cos(j*PI/7),0,.29,.112,.84,-j*PI/7);
 tire.box(white,.712,0,.49,.113,.32,.028);
 const wheel=tire.mesh();wheel.name=race?'slick':'all-terrain';
 for(const x of xs)for(const s of sides){
  const m=wheel.clone();m.scale.setScalar(r);m.position.set(x,y,s*z);frame.add(m);
  const blaze=batch();
  for(let i=0;i<9;i++)blaze.solid(rock,[orange,red,gold][i%3],.69*sin(i*5),.52+.31*sin(i*1.6),.17*cos(i*2),.31,.49+.3*cos(i*1.42),.24);
  const fire=blaze.mesh(unlit);fire.name='tire-fire';frame.add(fire);
  fire.position.set(x-.53,y+.37,s*(z+r*.32));fire.visible=false;
  animate.push((t,g={})=>{
   const event=g.detonated;
   const hit=event?.kind==='crate'&&(event.z<-11)===far&&Math.sign(event.x)===Math.sign(x);
   if(hit&&!reduced?.matches){
    const age=(g.t??0)-event.time;
    fire.visible=age>=0&&age<8;
    fire.scale.set(1.24+.21*sin(12*t),1.11+.38*sin(23*t),1);
    fire.rotation.z=.34+.18*cos(t*13);
    m.rotation.y=.16*sin(14*t);m.rotation.z=-t*6;
   }else{
    fire.visible=false;
    m.rotation.z=-t*(race?31:19)/r;m.rotation.y=x>0?.088*sin(.92*t):0;
   }
  });
 }
}
// A single changing triangle buffer carries the spray, burnt rubber or sand.
// Non-indexed triangles make it work in the CPU renderer without transparency.
function plume({batch,frame,animate,low,unlit},x,y,z,color,speed,size,kind){
 const b=batch(),n=low?32:64;
 for(let i=0;i<n;i++)b.tri(color[i%color.length],[0,0,0],[0,0,0],[0,0,0]);
 const m=add(frame,b,kind,unlit),p=m.geometry.attributes.position;
 p.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;
 animate.push(t=>{
  for(let i=0;i<n;i++){
   const u=mod(t*(1.6+.44*sin(i*4))+i*.618,1),r=size*sin(u*PI)*(.72+.32*cos(i));
   const a=x-speed*u,b=y+size*u*(3.4+2.85*sin(i*13)),c=(z+u*size*(1+cos(i*3)))*(i%2?1:-1);
   p.setXYZ(i*3,a-r*2,b-r,c);p.setXYZ(i*3+1,a+r*2,b,c);p.setXYZ(i*3+2,a,b+r,c);
  }
  p.needsUpdate=true;
 });
}
function formula(ctx){
 const {b,far,light,hull,deck,p,panel,stripe}=ctx;
 const paint=far?0xed1818:0x02afbd;
 deck(b,19,p,paint);
 hull(b,[paint,paint,paint,ink,black],[[-7,-2.21,.27,.72],[-4.5,-1.85,.86,1.59],[-2.1,-1.8,1.83,1.72],[1.62,-1.77,1.76,1.61],[4.28,-1.86,.63,.83],[8.73,-2.45,.43,.34]]);
 b.box(ink,-.92,-3.44,0,9,.21,4.28);
 b.box(black,-1.67,-.88,0,8.32,.22,3.41);
 b.box(paint,-.58,-2.58,0,6.31,1.51,4.17);
 b.box(black,-.58,-3.19,0,6.44,.34,4.21);
 b.box(ink,-.16,-1.25,0,3.6,.7,2.03);
 b.solid(rock,gold,.62,-.82,0,.72,.65,.71);
 b.box(iceBlue,.87,-.8,0,.95,.29,1.33);
 for(const s of sides){
  const z=s*2.03;
  b.box(paint,0,-.27,z,13,.25,.21);
  b.box(white,1.65,-.263,z,3.76,.14,.229);
  b.box(ink,-6.95,-1.81,s*.57,.3,2.79,.16,-.23);
  b.box(paint,-7.92,-.78,z,1.36,1.53,.13,-.19);
  b.box(paint,8.34,-3.07,s*2.39,1.76,.75,.18,.22);

  for(let i=0;i<3;i++)b.box(i===1?white:paint,7.6+.53*i,-3.38+.18*i,s*1.39,.63,.091,2.02,.26);
  for(const x of [-5.32,5.29])for(const d of sides){
   line(b,ink,[x+d*1.41,-2.37,.46*s],[x,-2.67,2.2*s],.143);
   line(b,steel,[x+d*1.23,-1.84,.41*s],[x,-2.5,2.21*s],.085);
  }
  b.box(white,-.92,-2.24,z,4.37,.34,.22,-.08);
  for(let j=0;j<3;j++)b.box(ink,1.51+j*.37,-2.55,z,.238,.97,.23,-.36);
  line(b,paint,[-3.38,-.24,z],[-2.5,-1.94,z],.24);
  line(b,paint,[3.24,-.24,z],[2.37,-1.97,z],.24);
  stripe(b,paint,0,.013,s*.61,12.61,.33);
 }
 b.box(ink,8.05,-3.57,0,2.42,.12,4.94);
 for(let i=0;i<2;i++)b.box(i?paint:ink,-7.88,-.38-.51*i,0,1.31,.19,4.18,.22);
 light.box(red,-8.2,-1.74,0,.24,.28,.82);
 panel(b,white,-2.44,-2.53,2.172,.26,.94);panel(b,white,-2.71,-2.18,2.173,.62,.18);
 panel(b,black,-1.67,-2.56,2.172,.28,.93);
 tyres(ctx,[-5.32,5.29],-2.71,2.13,1.28,true);
 plume(ctx,-6.32,-3.81,2.25,[0x90939e,0x6e7887,0xced4e2],8,.48,'tyre-haze');
}
const iceBlue=0x5cc8f1;

function storm({world,batch,animate,low,unlit}){
 // Advect a pair of oblique swells and foam bands through one another.
 // Waves break behind the ships. In the channel their crests stay below
 // the first row of cover, even at maximum roll.
 const b=batch(),nx=low?24:46,nz=low?22:38;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=(i/nx-.5)*92,z=7-76*j/nz,w=92/nx,d=76/nz;
  b.quad(white,[x,0,z],[x+w,0,z],[x+w,0,z-d],[x,0,z-d]);
 }
 const mesh=add(world,b,'breaking-waves',unlit),{position,color}=mesh.geometry.attributes;
 mesh.frustumCulled=false;
 const water=[0x102d46,0x17415c,0x1f546d,0x246e81,0x47a2ac,0x91cbd3,0xe6fcff].map(c=>new T.Color(c));
 const width=nx+1,heights=new Float32Array(width*(nz+1)),tones=new Float32Array(heights.length);
 const indices=[0,1,width+1,0,width+1,width];
 animate.push(t=>{
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=(i/nx-.5)*92,z=7-76*j/nz,idx=j*width+i;
   const wave=.72*sin(x*.23+z*.36+2.28*t)+.22*cos(z*.57-.22*x-1.5*t)+.06*cos(x*.93+z*1.5+4*t);
   const amp=1.52+4.04*smoothstep(-z,26,44);
   heights[idx]=-3.27+amp*(wave+.28*wave*wave);
   tones[idx]=wave;
  }
  for(let j=0,k=0;j<nz;j++)for(let i=0;i<nx;i++){
   for(const index of indices){
    const q=j*width+i+index,w=tones[q];
    const c=water[w>.85?6:w>.74?5:w>.52?4:w>.15?3:w>-.09?2:w>-.42?1:0];
    position.setY(k,heights[q]);color.setXYZ(k++,c.r,c.g,c.b);
   }
  }
  position.needsUpdate=color.needsUpdate=true;
 });
}
function tanker(ctx){
 const {b,light,p,far,accent,frame,batch,animate,unlit,hull,panel,stripe,deck}=ctx;
 deck(b,20,p,accent);
 hull(b,[0x37676b,0x1e414c,0x1e3342,0xb02e24,0x88201c],[[-17,-2.43,2,2.27],[-14,-2.44,2.43,2.31],[11,-2.4,2.47,2.26],[15,-2.12,1.86,2.49],[18,-1.32,.2,2.06]]);
 b.box(0xc8311d,-1,-2.53,2.43,26,.94,.17);
 b.box(white,-1,-.48,2.46,26,.097,.14);
 for(let i=-12;i<=10;i++){
  panel(b,frost,i*1.09,-.91,2.489,.16,.11);
  if(i%3===0)panel(b,white,i*1.09,-2.12,2.55,.087,.67);
 }
 // Refinery manifold, shutoff wheels, deck cranes and the stern bridge.
 for(const s of sides){
  for(let k=0;k<3;k++){
   const x=(7.68+k*2.87)*s;
   b.solid(disc,steel,x,.29,0,1.26,.91,1.26);
   b.solid(disc,0xd1c39e,x,.84,0,1.31,.22,1.31);
   b.solid(disc,red,x,1.07,0,.29,.42,.29);
  }
  for(let i=0;i<3;i++){
   const x=s*(7.13+i*1.56),z=1.33-i*.34;
   b.solid(disc,i===0?gold:frost,x,.76,z,.117,1.87,.117);
   b.solid(disc,i===0?gold:frost,x+1.91*s,1.69,z,.113,4,.113,along);
   b.solid(disc,red,x,1.91,z,.34,.083,.34);
  }
  b.box(steel,0,-.29,2.16*s,13,.33,.15);
  for(let j=-6;j<=6;j++){
   b.box(steel,j,.16,2.19*s,.042,.61,.049);
   b.box(orange,j,.418,2.19*s,1,.047,.054);
  }
  light.box(0xffbb5d,s*6.3,.49,2.19,.26,.16,.13);
 }
 b.box(white,-12.42,2.09,0,4.09,4.37,4.27);
 b.box(white,-12.06,4.56,0,5.51,1.41,4.59);
 b.box(ink,-12.06,4.6,0,5.53,.76,4.63);
 b.box(0xff6228,-12.06,5.22,0,5.92,.22,4.81);
 for(let i=-3;i<=3;i++){
  light.box(i%3?0xffdd8d:0x63acc6,-12.06+i*.78,4.6,2.36,.66,.51,.04);
  for(let j=0;j<2;j++)panel(b,ink,-12.45+i*.54,2+j*.81,2.16,.39,.38);
 }
 b.box(steel,-12,6.81,0,.15,3.14,.15);
 light.box(red,-12,8.46,0,.17,.2,.17);
 b.box(red,-15.47,2.65,0,1.88,5.23,2.34,-.11);
 b.box(ink,-15.75,5.63,0,1.93,.96,2.4,-.11);
 line(b,gold,[11.31,.34,0],[13.25,4.99,0],.47);
 line(b,gold,[13.25,4.99,0],[8.17,3.41,0],.29);
 line(b,ink,[8.17,3.41,0],[8.17,1.72,0],.06);
 const wash=batch(),wake=batch();
 for(let k=0;k<64;k++){
  const x=6.17*sin(k*22.7),z=.72*cos(k*4.11);
  stripe(wash,k%3?0x9bdbd9:white,x,.029,z,.68+.36*sin(k),.092+.038*sin(k*3),.071);
  for(const s of sides)stripe(wake,k%3?0xc8fafc:white,x*2.24,.16*cos(k*13),s*(2.57+.82*sin(k*2)),2.36,.42,s*.27);
 }
 const foam=add(frame,wash,'deck-wash',unlit),trail=add(frame,wake,'bow-wave',unlit);
 animate.push(t=>{
  const u=mod(t*.29+(far?.59:.08),1);
  foam.position.z=6*u-3;foam.scale.z=.86*sin(PI*u);
  trail.position.set(.67*cos(7*t),-2.51-locationMotion(20,t).rise,.08*cos(5*t));
 });
 seaImpact(frame,far,batch,animate,unlit,2.91);
}

function caldera({world,batch,animate,low,unlit,stripe}){
 const crags=batch(),lava=batch(),stream=batch();
 stripe(lava,0xe02c08,0,-5,-24,126,90);
 for(let i=0;i<(low?86:175);i++){
  const x=28*sin(i*4.89),z=-15+23*cos(3.22*i);
  stripe(lava,[0xff7e08,0xffb814,0x982633,0xff5620][i%4],x,-4.97,z,3.41+2.41*sin(i*22),.34+.27*sin(i*3),-.19);
  if(i%2)crags.solid(rock,i%3?0x412433:0x662b28,x,-5,z,1.27,.52,1.12);
 }
 for(const s of sides){
  for(let k=0;k<11;k++){
   const x=s*(8.82+1.49*k),y=-1+6*sin(k*1.13+s),z=-31-4*sin(k);
   crags.solid(hex,k%3?0x3d2a3a:0x5d3843,x,y-5,z,2,12,2);
   crags.solid(hex,0x241f33,x,y+.98,z,1.86,.14,1.86);
   if(k%3===1){
    const h=y+6;
    lava.box(0xff5e00,x,-5+h/2,z+2.02,1.55,h,.21);
    lava.box(0xffcb26,x+.34,-5+h/2,z+2.16,.44,h,.19);
   }
  }
  for(let k=0;k<8;k++){
   const x=s*(10.33+2.24*k),h=3.31+2.64*sin(k*2+s),z=-8+6*cos(k*7+s);
   crags.solid(hex,0x382634,x,-5,z,1.62,h*2,1.67);
   lava.solid(hex,0xff4316,x,h-5.37,z,1.64,.107,1.69);
  }
 }
 for(let j=-5;j<=5;j++)for(let i=0;i<12;i++){
  stripe(stream,i%3?0xffba09:0xffe78e,j*3+.33*sin(i),-4.82,-12+1.79*i,.98,.178,cos(i)*.4);
 }
 add(world,crags,'basalt-spires');add(world,lava,'magma',unlit);
 scroll(world,stream.mesh(unlit),animate,4,33,2.83,-12);
 const burst=batch();
 for(let i=0;i<18;i++)burst.solid(rock,i%3?0xff9f17:0x501f22,sin(i*24)*1.64,1+.96*cos(i),1.66*cos(i*13),.12,.21,.13);
 const ejecta=burst.mesh(unlit);
 for(let k=0;k<6;k++){
  const m=ejecta.clone();world.add(m);
  animate.push(t=>{
   const u=mod(t*.41+k*.38,1);m.position.set((k%2?1:-1)*(7.4+k),-5+17*u*(1-u),-6-k*2.76);
   m.scale.set(.52+u,1+u,.52+u);m.rotation.y=u*5;
  });
 }
}
function basalt({b,light,p,accent,stripe,low}){
 for(let i=-6;i<=6;i++){
  for(let j=-1;j<=1;j++){
   const x=i+.016*cos(i*2+j),z=j*1.42,r=.983+.013*sin(i*3+j);
   const h=4.91+.47*sin(i+j*5);
   b.box([0x534552,0x433748,0x3a3142][(i+j+9)%3],x,-h*.5,z,r,h,1.412);
   if(!low||j===1)b.solid(rock,0x352536,x,-2.77,z,.84,2.35,.97);
   stripe(light,0xff6710,x+.491,.002,z,.024,1.412);
   if((i+j)%2===0)stripe(b,0x786064,x,.004,z,.64,.037,.64*sin(i));
  }
  light.box(i%3?0xff4920:0xffbc0f,i+.498,-2.66,2.104,.067,5.27,.08);
 }
 for(const s of sides){
  stripe(light,orange,0,.006,s*1.69,12.92,.073);
  stripe(b,p.line,0,.007,s*1.52,12.92,.233);
  for(let i=-6;i<=6;i++)stripe(light,i%3?0xffb82e:0xf86c22,i,.009,s*1.52,.53,.161,.18);
  for(let j=0;j<7;j++){
   const x=s*(6.97+.56*j),h=1+.91*sin(j*1.43+s);
   b.solid(hex,0x382836,x,h-3.91,.92*cos(j),.71,7,.72);
   light.solid(hex,0xf65313,x,h-.84,.92*cos(j),.722,.093,.73);
  }
  b.box(ink,s*6.14,.55,0,.13,1.11,.13);
  b.box(accent,s*6.14,.89,0,.61,.61,.12,PI/4);
  light.box(gold,s*6.14,.89,.08,.44,.44,.07,PI/4);
  b.box(ink,s*6.14,.93,.134,.076,.27,.043);
  b.box(ink,s*6.14,.718,.134,.084,.066,.044);
 }
}

// Paired leaflets fold around a central vein. Their tips droop under the
// rain and spring back with a slight delay along each layer of the canopy.
function palm({batch,world,animate,low},x,y,z,r,phase){
 const crown=batch();
 const shades=[0x14644c,0x228247,0x85b83e,0x438f31,0x97c84b,0x156b51];
 for(let i=0;i<(low?8:13);i++){
  const a=i*2.4+phase,c=cos(a),s=sin(a),length=2.81+.66*sin(i*3.2),up=1.71+1.18*cos(i*4.82);
  const point=(u,w)=>[c*length*u-s*w,up*u-2.05*u*u-.28*abs(w),s*length*u+c*w];
  for(let j=0;j<4;j++){
   const u=j/4,v=u+.25,d=.51*sin(PI*v),e=.51*sin(PI*u);
   for(const side of sides){
    const left=point(u,side*e),right=point(v,side*d),a=point(u,0),b=point(v,0);
    const color=shades[(i+side+1)%6];
    crown.quad(color,a,b,right,left);crown.quad(color,left,right,b,a);
   }
  }
 }
 const m=add(world,crown,'windblown-crown');
 m.position.set(x,y,z);m.scale.setScalar(r);
 animate.push(t=>{m.rotation.z=.12*sin(t*2.1+phase)+.054*cos(5.3*t);m.rotation.x=.071*sin(t*1.93+phase)});
}
function forest(ctx){
 const {world,batch,low,animate,unlit,stripe}=ctx;
 const trunks=batch(),river=batch(),glints=batch(),vines=batch();
 stripe(river,0x236461,0,-5.1,-28,143,91);
 for(let i=0;i<96;i++){
  stripe(river,i%3?0x39877b:0x83ac8f,25*sin(i*18.81),-5.08,-13+19*cos(i*3.01),3.7+2*sin(i),.26);
  stripe(glints,i%3?0x79caac:0xb4d1ab,9*sin(i*13.41),-5.05,-13+17*sin(i*11.02),1.24,.066);
 }
 for(const s of sides){
  for(let i=0;i<10;i++){
   const x=s*(9.1+3.02*(i%5)+2*cos(i+s)),z=i<5?-28-8*cos(2*i+s):-9-5*cos(i+s),y=2+3.4*cos(i*3.57+s);
   const bend=1.13*sin(i*3+s);
   line(trunks,0x574129,[x,-5.52,z],[x+bend,-1,z],.85);
   line(trunks,0x735838,[x+bend,-1,z],[x,y,z],.57);
   for(const d of sides){
    line(trunks,0x503e2b,[x+1.47*d,-5.21,z+1.2],[x+.36*bend,-2.96,z],.43);
    trunks.solid(rock,d>0?0x275836:0x388137,x+d*1.36,-3.94,z,2.21,1.28,2.16);
   }
   if(!low||i%2===0||i===5||i===7)palm(ctx,x,y,z,1+.44*cos(i),i+s*.65);
   else trunks.solid(rock,0x205b39,x,y,z,3.56,1.33,3.29);
  }
  const x=s*8.1,z=-23;
  for(let j=0;j<3;j++){
   const a=[x+s*j*.91,6.2,z+j*.48],b=[x+.73*j*s,1.64-j*.88,z+j*.48];
   line(vines,0x6f932e,a,b,.086);
   for(let k=0;k<8;k++)vines.solid(rock,k%2?0x8ab733:0x397c34,b[0]+.16*(k%2?1:-1),b[1]+.52*k,b[2],.33,.16,.24);
  }
  for(let k=0;k<12;k++)trunks.solid(rock,k%3?0x25643a:0x48973e,x+s*k*2,6.63+.89*cos(k),z,2.52,2.17,3.05);
 }
 add(world,trunks,'buttress-roots');add(world,river,'amazon',unlit);
 const canopy=add(world,vines,'lianas');
 animate.push(t=>canopy.position.x=.23*sin(2*t));
 scroll(world,glints.mesh(unlit),animate,4,18,2.76,0);
}
function canopy({b,frame,batch,animate,stripe,far}){
 for(let i=-10;i<=10;i++){
  const x=.62*i,d=4.25+.14*sin(31*i);
  b.box([0x9c6136,0xbe864a,0xae743e,0xd79d61][(i+12)%4],x,-.114,0,.604,.228,d);
  for(const s of sides){
   stripe(b,0x4c3827,x,.004,s*1.38,.11,.11,.55);
   stripe(b,0x785133,x+.15*sin(i*2.37),.002,s*.83,.025,.37+.28*cos(i*3),.067);
  }
 }
 for(const s of sides){
  for(const z of [1.71,.72])b.solid(disc,0x5f442c,0,-.32,z*s,.23,13.38,.23,along);
  b.box(0x462e20,0,-.47,s*1.88,13,.16,.18);
  stripe(b,0xf6cf86,0,.008,s*1.88,12.87,.054);
  for(let k=-5;k<=5;k++)for(const n of sides)b.box(0xd7bc85,k*1.19+n*.1,-.28,1.89*s,.069,.61,.21,n*.32);
  const x=6.41*s;
  for(const d of sides){
   b.solid(hex,0x986332,x,-1.9,d*1.76,.18,6.55,.18);
   for(let j=0;j<4;j++)b.solid(hex,0xe5cf8b,x,.77+.09*j,d*1.76,.21,.071,.21);
   for(let i=0;i<11;i++){
    const a=i*2.37,tx=x+cos(a)*.46;
    b.solid(rock,i%2?0x5b9329:0x337333,tx,.17+.11*sin(a),d*1.76+.51*sin(a),.61,.12,.24,axis(0,0,1,cos(a)*.72));
   }
   for(let j=0;j<4;j++){
    const tx=x+.17*sin(j*7);
    b.solid(rock,j%2?0xff431c:0xffb207,tx,.43+j*.14,1.86*d,.18,.115,.11,axis(0,0,1,j%2?.34:-.34));
   }
  }
  line(b,0xe4c082,[x,.86,-1.76],[x,.86,1.76],.079);
  const bridge=batch();
  const pitch=(11-1.84)/7,sag=z=>-.016*(z-2)*(20-z);
  for(let j=0;j<7;j++){
   const z=1.84+j*pitch,y=sag(z);
   line(bridge,0xa48643,[x,y+.7,z],[x,sag(z+pitch)+.7,z+pitch],.08);
   bridge.box(0x875433,x+.34*s,sag(z+pitch*.5)-.38,z+pitch*.5,.89,.15,pitch-.06);
   bridge.box(0xc4955c,x,y+.13,z,.067,1.15,.067);
  }
  const m=add(frame,bridge,'rope-bridge');m.scale.z=far?1:-1;
  animate.push(t=>m.rotation.x=(far?1:-1)*.019*sin(2.51*t));
 }
}
function orbit({world,batch,animate,low,unlit,panel}){
 const station=batch(),ring=batch(),lights=batch();
 station.solid(disc,0x98aabd,0,0,0,1.8,16,1.8,along);
 for(const s of sides){
  const x=7.93*s;
  station.solid(disc,ink,x,0,0,2.36,1.6,2.36,along);
  station.solid(disc,white,x+.16*s,0,0,2.12,1.66,2.12,along);
  for(let j=0;j<4;j++){
   const u=x+s*(4.5+j*5.3);
   station.box(steel,u,0,0,5.33,.41,.53);
   for(const d of sides){
    station.box(frost,u,d*3.92,0,4.87,7.13,.14);
    panel(station,0x224790,u,d*3.92,.082,4.56,6.83);
    for(let k=0;k<6;k++)panel(station,0x4564ae,u,d*(1.36+k*1.12),.092,4.56,.076);
    panel(station,0xacb8e3,u,d*3.92,.102,.099,6.91);
   }
  }
 }
 const n=32;
 for(let i=0;i<n;i++){
  const angle=i*PI*2/n,x=sin(angle),y=cos(angle);
  ring.box(i%4?0xb9c2d0:0x586582,x*10,y*10,0,1.99,1.27,2.1,-angle);
  ring.box(0x273458,x*10,y*10,1.08,1.91,.52,.11,-angle);
  lights.box(i%4?cyan:gold,x*10,y*10,1.16,1.73,.19,.063,-angle);
  if(i%4===0)line(ring,steel,[0,0,0],[x*10,y*10,0],.48);
 }
 const hub=add(world,station,'solar-farm');hub.position.set(-18,4.2,-54);hub.rotation.z=.36;hub.scale.setScalar(.79);
 const torus=add(hub,ring,'centrifuge');torus.position.z=3.3;torus.rotation.y=-.74;
 add(torus,lights,'portholes',unlit);
 animate.push(t=>torus.rotation.z=.17*t);
 for(let i=0;i<(low?10:20);i++){
  const b=batch(),panel=i%3===0;
  if(panel){
   b.box(steel,0,0,0,2.11,1,.16);
   for(let j=-2;j<=2;j++)b.box(0x2256b5,j*.411,0,0,.37,.94,.17);
   b.box(frost,1.31,0,0,.59,.12,.12);
  }else{
   b.box(i%2?0xf1b134:frost,0,0,0,.91,.72,.83);
   for(const s of sides)b.box(ink,.27*s,0,0,.11,.76,.87);
  }
  const part=add(world,b,'orbital-salvage');
  animate.push(t=>{
   part.position.set((i%2?1:-1)*(12+5.51*cos(i*7.31+t*.29)),.49+4.5*sin(i*1.72+t*.47),i%4?-32-3*cos(i): -10);
   if(i%4===0)part.position.x=Math.sign(part.position.x)*Math.max(11,abs(part.position.x));
   part.rotation.set(i+t*.53,2*i-t*.61,t*.25);
  });
 }
}
function dock({b,p,accent,frame,light,batch,animate,stripe,deck}){
 deck(b,23,p,accent);
 for(let i=-3;i<=3;i++){
  const x=i*1.78;
  b.box(frost,x,-.73,0,1.61,1.14,4.05);
  b.box(ink,x,-.67,2.05,1.57,.71,.12);
  light.box(cyan,x,-.84,2.13,1.25,.096,.07);
  for(const d of sides)b.box(white,x+.56*d,-.29,2.1,.32,.45,.22,.58*d);
  stripe(b,white,x,.013,0,1.69,1.29);
  stripe(b,steel,x,.017,0,1.52,1.12);
  stripe(b,frost,x,.02,0,1.47,1.06);
 }
 b.solid(disc,0x526486,0,-1.78,0,1.54,13.41,1.54,along);
 for(const s of sides){
  const x=6.81*s;
  b.solid(disc,ink,x,-1.69,0,1.71,.95,1.71,along);
  b.solid(disc,white,x+.15*s,-1.69,0,1.72,.76,1.72,along);
  b.box(ink,x,.38,0,.73,.91,3.77);
  for(const d of sides){
   b.box(frost,x,.96,d*1.51,.8,2.15,.78);
   light.box(cyan,x,1.67,d*1.51,.82,.25,.8);
   b.box(ink,x,2.16,d*1.51,.55,.26,.55);
   b.solid(disc,steel,x,-2.71,d*1.11,.63,2.42,.63);
   b.solid(disc,ink,x,-4,d*1.11,.71,.68,.71);
   light.solid(disc,cyan,x,-4.42,d*1.11,.61,.24,.61);
  }
  const arm=batch();
  for(let j=0;j<4;j++)arm.box(j%2?gold:ink,1.22*j*s,0,0,1.23,.31,.27);
  arm.box(white,4.46*s,0,0,1.07,1.11,1.17);
  arm.solid(disc,ink,4.46*s,0,.73,.39,.42,.39,forward);
  const boom=add(frame,arm,'docking-arm');boom.position.set(7*s,-1.11,0);
  animate.push(t=>boom.rotation.z=s*.39*sin(t*.81));
 }
}

function sky({world,batch,animate,unlit,low,cloudbanks}){
 if(!low)cloudbanks(world,batch,animate,unlit);
 else for(let i=0;i<2;i++){
  const cloud=batch();
  for(let j=-4;j<=4;j++)cloud.solid(rock,j%2?0xc9d9eb:0xdfe8f0,j*4.6,-7+2.11*cos(j*3),0,6,3.34,5.3);
  scroll(world,cloud.mesh(unlit),animate,4,54,13,-14-i*29);
 }
 const trail=batch();
 for(let k=0;k<12;k++)trail.box(0xdcefff,sin(k*9)*16,-5+2*cos(k),cos(k*3)*7,3.22,.069,.17);
 scroll(world,trail.mesh(unlit),animate,4,38,28,-9);
}
function transport({frame,far,b,light,p,accent,hull,batch,animate,deck,panel,stripe,unlit}){
 // Cargo bay open on both sides: the center is a clear flight path for
 // low cameras and falling actors. Support the high wing outside the bay.
 deck(b,24,p,accent);
 const paint=far?0x718482:0x687d8d,trim=far?orange:cyan;
 hull(b,[paint,paint,0x50606b,0x384961,ink],[[-20,3.57,.37,.71],[-15,2.68,1.51,1.47],[-11,1.54,2.58,2.21],[-7.11,1.1,2.66,2.86]]);
 hull(b,[paint,paint,0x526974,steel,ink],[[7.11,1.1,2.66,2.86],[10,1.11,2.57,2.88],[12.35,.86,2.31,2.45],[14.01,.56,1.88,1.77],[15.33,.42,.81,.85],[15.77,.46,.24,.38]]);
 for(const s of sides){
  b.box(steel,s*8.11,-1.81,0,2.31,.84,4.09);
  for(const d of sides)b.solid(disc,ink,s*8.11+d*.48,-2.04,1.89,.45,.39,.45,forward);
 }
 b.box(ink,0,-.81,0,14.41,1.21,3.81);
 b.box(paint,0,-1.27,0,14.52,.64,3.68);
 const roof=batch(),lamps=batch(),engines=new T.Group();
 roof.box(0x6a7781,0,3.94,0,14.48,.68,4.93);
 roof.box(0x293745,0,3.57,0,14.51,.23,4.22);
 for(let j=-5;j<=5;j++){
  const x=j*1.31;
  roof.box(steel,x,3.34,0,.13,.23,4.13);
  lamps.box(j%2?0xffdd9c:white,x,3.22,0,.49,.047,1.81);
  for(const d of sides){
   stripe(b,ink,x,.013,d*.92,.76,.42);
   for(const k of sides)stripe(b,frost,x+.18*k,.017,d*.92,.14,.37);
  }
 }
 for(const s of sides){
  b.box(ink,6.74*s,1.62,0,.57,3.71,4.16);
  b.box(0x919993,6.49*s,1.64,0,.14,3.37,4);
  for(let k=0;k<9;k++)b.box(k%2?ink:gold,6.69*s,.18+k*.354,2.098,.61,.31,.067,-.23);
  b.box(ink,10.74,2.49,2.26*s,3.68,1.18,.176,-.17,s*.13);
  b.box(iceBlue,10.73,2.71,2.39*s,3.41,.44,.093,-.17,s*.13);
  b.box(frost,11.43,2.61,2.34*s,.19,1.13,.44,.21);
  b.box(trim,-11.64,1.51,2.33*s,6.44,.56,.18,-.22,-s*.17);
  b.box(paint,-17.41,4.18,4.55*s,4.81,.32,9.67,0,-.24*s);
  b.box(ink,-17.71,4.07,9.17*s,3.44,.41,.37);
  roof.box(steel,.29,4.61,5.19*s,6.63,.65,10.61,0,-.11*s);
  roof.box(frost,3.51,4.57,5.19*s,.49,.55,10.63,0,-.11*s);
  roof.box(ink,.88,4.66,10.11*s,6.07,.64,1.04);
  lamps.box(s>0?0xff4034:0x5affa3,2.49,4.68,10.67*s,.93,.24,.49);
  // Turboprops sit clear of the door line, including the near camera.
  for(const j of [0,1]){
   const z=s*(4.63+4.92*j),x=2.73+j*.62;
   roof.solid(disc,paint,x,4.06,z,1.08,6.45,1.08,along);
   roof.solid(disc,ink,x+3.11,4.06,z,1.11,.41,1.11,along);
   roof.solid(disc,steel,x+3.44,4.06,z,.49,.84,.49,along);
   const blades=batch();
   for(let k=0;k<4;k++){
    const a=k*PI/2;
    blades.box(black,0,1.32*cos(a),1.32*sin(a),.16,2.3,.29,0,0,a);
    blades.box(gold,0,2.36*cos(a),2.36*sin(a),.18,.29,.32,0,0,a);
   }
   const rotor=add(engines,blades,'turboprop');
   rotor.position.set(x+3.89,4.06,z);
   animate.push(t=>rotor.rotation.x=s*t*18.11);
  }
  b.box(0x415562,0,-.23,2.24*s,13,.27,.74,0,0,.13*s);
  for(let k=-10;k<=10;k++)b.box(k%2?ink:gold,k*.61,-.29,2.62*s,.61,.21,.081);
  line(b,steel,[s*6.32,2.93,2.29],[s*6.31,-.19,2.56],.08);
  b.box(ink,s*6.73,1.67,2.25,.53,3.47,.27);
  light.box(trim,s*6.72,2.24,2.41,.15,1.46,.08);
 }
 // The shoulder view cuts away its own ceiling. Exterior replay cameras
 // see the whole aircraft. The two wings leave a gap between their tips.
 const ceiling=add(frame,roof,'high-wing');
 ceiling.add(engines);add(ceiling,lamps,'cargo-lamps',unlit);
 if(!far)animate.push((t,g={})=>{ceiling.visible=!!(g.cine||g.victory)});
 b.box(paint,-17.56,6.71,0,4.74,7.44,.54,.39);
 b.box(orange,-18.79,9.38,0,4.81,.69,.59,.39);
 b.box(ink,-18.49,8.53,0,4.88,.75,.61,.39);
 panel(b,white,-17.81,6.64,.36,1.88,.27);
 panel(b,white,-17.81,6.64,.37,.27,1.88);
 light.box(red,-19.03,10.58,0,.24,.27,.26);
}
function dunes({world,batch,animate,stripe}){
 const ground=batch(),ridge=batch(),gate=batch(),tracks=batch();
 stripe(ground,0xe6ad65,0,-4.79,-19,181,75);
 for(const z of [0,-22]){
  stripe(ground,0xc8894a,0,-4.773,z,147,9);
  for(const s of sides){
   stripe(ground,0xb06a39,0,-4.758,z+s*2.24,147,1.51);
   for(let i=-12;i<=12;i++)stripe(tracks,0x8e5637,.83*i,-4.747,z+s*2.26,.29,1.31,s*.48);
  }
 }
 for(let i=0;i<22;i++){
  const x=10.32*sin(4.21*i),z=-10.81+4.42*cos(i*13.29);
  stripe(tracks,i%2?0xd3944d:0xf0c276,x,-4.767,z,5.83,.46,.066*sin(i*18));
  if(i%2)tracks.solid(rock,i%3?0xbd7a42:0xda9750,x,-4.81,z,.49,.38,.39);
 }
 add(world,ground,'sand-road');
 scroll(world,tracks.mesh(),animate,5,20.75,19,0);
 for(let j=0;j<4;j++){
  const x=-18+11.73*j,y=1.73+1.27*sin(j*11.61);
  ridge.solid(rock,0xbf7241,x,-6.5,-5,18,5.61+y,9.69);
  ridge.solid(rock,0xe69746,x+2,-5,1,16,3.11+y,6);
  ridge.solid(rock,0xf6be6c,x-2,-5,3,12,2.81+y,7.21);
 }
 scroll(world,ridge.mesh(),animate,5,45,8,-39);
 for(const j of [-1,1]){
  gate.box(ink,j*1.27,-1.13,0,.11,7.38,.11);
  gate.box(red,j*1.27,.31,0,1.17,5.19,.16);
  for(const d of sides)for(let i=-1;i<=1;i++)gate.box(white,j*1.27+d*.21,i*1.21+.36,.11,.23,.78,.07,-d*.82);
  gate.box(black,j*1.27,-3.47,0,1.25,1.92,.27);
 }
 scroll(world,gate.mesh(),animate,4,34,19,-28);
}
function rally(ctx){
 const {b,light,p,deck,far,panel,stripe}=ctx;
 const paint=far?0xfb5721:0x08bcb9;
 deck(b,25,p,paint);
 b.box(ink,0,-2.76,0,14.79,.81,4.05);
 b.box(paint,-1,-1.36,0,11.34,2.39,4.16);
 b.box(paint,6.23,-2.02,0,3.61,1.29,4.34,-.15);
 b.box(black,2.17,-.97,0,5.71,1.58,4.28);
 b.box(0x386578,2.18,-.895,0,5.51,1.28,4.33);
 b.box(0x80bbc8,2.18,-.64,0,5.52,.36,4.36);
 for(const s of sides){
  const z=s*2.22;
  b.box(ink,2.26,-.924,z,.22,1.68,.17);
  b.box(ink,-.48,-.924,z,.38,1.69,.19);
  b.box(ink,5.21,-.79,z,.36,2.11,.25,.47);
  b.box(ink,3.51,-.39,z,2.12,.21,.25);
  b.box(ink,-3.27,-.99,z,4.99,1.55,.15);
  for(const d of sides){
   line(b,paint,[-5.94,-.96+d*.73,z*1.06],[-.47,-.96-d*.73,z*1.06],.21);
   b.box(black,5.17*d,-1.91,z,3.96,.41,.99);
   for(const j of sides)b.box(ink,5.17*d+2.09*j,-2.41,z,.29,1.53,.89,j*.67);
  }
  b.box(white,2.29,-2.16,z,2.39,1.36,.19);
  b.box(ink,.25,-3.11,z,6.33,.41,.61);
  for(let j=-3;j<=3;j++)b.box(frost,j*.75,-3.09,z*1.16,.31,.23,.05,.48);
  b.box(ink,7.94,-2.61,z*.71,.73,.52,1.48);
  light.box(0xfff5cd,8.24,-2.1,z*.83,.39,.47,1.29);
  b.box(steel,7.96,-2.97,z*.84,1.34,.26,1.31);
  stripe(b,paint,0,.013,s*1.12,12.99,.32);
  stripe(b,gold,0,.014,s*1.04,12.99,.072);
 }
 for(let j=-3;j<=3;j++)light.box(0xfffee4,5.77,-.27,.51*j,.44,.53,.41);
 b.solid(disc,black,-7.11,-1.77,0,1.34,.92,1.34,along);
 b.solid(disc,steel,-7.61,-1.77,0,.74,.15,.74,along);
 b.box(ink,-7.18,-.92,0,.27,3.31,.29,-.44);
 for(let i=-1;i<=1;i++)panel(b,black,1.88,-2.16+i*.39,2.34,.61,.15);
 panel(b,black,2.13,-1.98,2.34,.15,.43);
 panel(b,black,1.65,-2.33,2.34,.15,.43);
 panel(b,black,2.67,-2.16,2.34,.15,.93);
 panel(b,black,2.49,-1.77,2.34,.43,.15);
 tyres(ctx,[-5.14,5.14],-3.21,2.23,1.45,false);
 plume(ctx,-5.63,-4.29,2.46,[0xecbb76,0xd69a58,0xf8d898,0xc68348],11,.83,'dust-wake');
}
