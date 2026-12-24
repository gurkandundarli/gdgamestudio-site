import * as T from './three.module.js';
import {seaImpact} from './locations45.js';

const {PI,sin,cos,abs,min,max}=Math,{euclideanModulo:mod,smoothstep:smooth}=T.MathUtils;
const steel=0x57718e,ice=0xa8d6ed,glass=0x1b465f,white=0xfaf4e5,ink=0x172338,black=0x0b1020,
 gold=0xffc038,red=0xe32c31,orange=0xfe6e14,cyan=0x44faff,pink=0xff349c,wood=0x653725;
const sides=[-1,1],V=T.Vector3,rock=new T.IcosahedronGeometry(1),orb=new T.IcosahedronGeometry(1,1),
 tube=new T.CylinderGeometry(1,1,1,12),rim=new T.CylinderGeometry(1,1,1,8),cone=new T.ConeGeometry(1,1,10);
const axis=(x,y,z,a)=>new T.Quaternion().setFromAxisAngle(new V(x,y,z),a);
const front=axis(1,0,0,PI/2),along=axis(0,0,1,PI/2),down=axis(1,0,0,PI);

export const themes55=[
 [0x35435b,ink,gold,white,ink,0xdee6ff,0xffdb98,0xff8888],
 [0xc5dce5,0x728b9c,red,white,0x324964,0xe2f8ff,0xfff4da,0x78cfff],
 [0x746a62,0x443d3e,orange,0xf1d4af,0x373946,0xb1cbd2,0xffe1af,0xc1e6ff],
 [0xb67037,wood,0xffb24b,white,0x452723,0xffe7ca,0xffdb90,0x9ef1ff],
 [0x63798a,0x303944,gold,white,ink,0xd2eeff,0xffdebd,0x74cfff],
 [0xa9b9c8,0x34445b,orange,white,ink,0x9cb9f4,0xfff9f1,0x82beff],
 [0x24204a,0x161628,cyan,0xab9ddb,0x191933,0xc3acff,0xc7ebff,pink],
 [0x657991,0x364665,gold,ice,ink,0xc1dfff,0xffead1,0x76bfff],
 [0x648d8c,0x304757,0xff9731,white,glass,0xd2f6ff,0xffefce,0x68e7ff],
 [0xa38c7d,0x4d4144,0xe9b656,0xeac48d,0x503232,0xffdfba,0xffb574,0x8db3ff]
].map(([deck,line,trim,fill,frame,sky,sun,rim])=>({deck,line,trim,fill,frame,sky,sun,rim}));

// All mechanisms, projectiles and damage poses derive from playback time.
// Only the landscape inherits roll and heave. Feet and gun rays stay level.
export function floodDepth(t){return 6.6-5.15*smooth(t,0,16)}
const pulse=(t,scale)=>Math.pow(.5+.5*cos(t*scale),18);
export function motion55(map,t){
 let rise=0,bank=0,sway=0,quake=0;
 switch(map){
  case 26:sway=.66*sin(1.12*t);bank=.028*sin(1.12*t+.32);rise=.049*sin(14*t)+.027*cos(23*t);break;
  case 27:rise=.91*sin(.47*t);bank=.046*sin(1.4*t);sway=.81*cos(.81*t);break;
  case 28:quake=pulse(t-2,1.39);rise=.121*sin(7*t);sway=.64*sin(t*1.8)+.11*quake*sin(25*t);bank=.055*cos(2.53*t);break;
  case 29:quake=pulse(t-1.21,PI/1.7);rise=.47*sin(1.49*t)+.17*sin(2.72*t);bank=.044*cos(1.49*t);sway=.61*cos(t*.56);break;
  case 30:rise=1.6*sin(.48*t);bank=.039*sin(t*1.2);sway=1.21*cos(.77*t);break;
  case 31:quake=pulse(t-2.9,1.1);rise=.29*sin(.59*t)+.092*quake*sin(19*t);sway=.51*sin(.46*t);bank=.016*cos(.91*t);break;
  case 32:rise=1.11*sin(.87*t);bank=.063*cos(.67*t);sway=1.6*sin(.67*t);break;
  case 33:rise=2.23*sin(.72*t);bank=.21*sin(.83*t)+.061*sin(2*t);sway=2.52*sin(.41*t);break;
  case 34:quake=pulse(t-3.7,.95);rise=.19*sin(t*2)+.065*quake*sin(21*t);bank=.026*cos(1.44*t);break;
  case 35:quake=pulse(t-2.26,PI/2.5);rise=quake*.15*sin(27*t);bank=.011*sin(14*t)*quake;sway=quake*.12*cos(19*t);break;
 }
 return {rise,sway,bank,quake,tunnel:0};
}
const loss=(g,far)=>smooth((far?g.eFall:g.pFall)||0,.08,.99);
const win=(g,far)=>smooth((far?g.pFall:g.eFall)?g.victory||0:0,.03,.93);
function put(parent,b,name,material){
 const part=b.mesh(material);part.name=name;parent.add(part);return part;
}
function group(parent,name,x=0,y=0,z=0){
 const part=new T.Group();part.name=name;part.position.set(x,y,z);parent.add(part);return part;
}
function beam(b,c,a,d,r){b.beam(c,new V(...a),new V(...d),r)}
function scroll({world,animate},b,name,n,step,speed,z,offset=0,material){
 const model=b.mesh(material);model.name=name;
 for(let i=0;i<n;i++){
  const m=model.clone();world.add(m);
  animate.push(t=>m.position.set(mod(i*step+offset-speed*t,n*step)-step*n*.5,0,z));
 }
}
// A single pooled draw per spray of splinters, foam, sparks or contrails.
// World-space vertices avoid a scene node and matrix per particle.
function particles({batch,animate,unlit,low},parent,name,colors,n,sample){
 const b=batch();n=low?Math.ceil(.55*n):n;
 for(let i=0;i<n;i++)b.tri(colors[i%colors.length],[0,0,0],[0,0,0],[0,0,0]);
 const m=put(parent,b,name,unlit),p=m.geometry.attributes.position;
 p.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;
 let at=0;
 function mark(x,y,z,w,h,skew=0){
  p.setXYZ(at++,x-w,y-h,z);p.setXYZ(at++,x+w,y-h,z);p.setXYZ(at++,x+skew,y+h,z);
 }
 animate.push((t,g)=>{
  at=0;
  for(let i=0;i<n;i++)sample(mark,i,t,g);
  p.needsUpdate=true;
 });
 return m;
}
export function location55(ctx){
 const {map,world,dist,batch,reduced,unlit}=ctx,animate=[];
 const scene={...ctx,animate};
 const [background,platform]=[
  [motorway,superbike],[slopes,gondola],[twister,farmhouse],[strait,galleon],
  [highrise,container],[moon,lander],[nightCity,skimmer],[dogfight,fighter],
  [surge,refuge],[siege,battlement]
 ][map-26];
 background(scene);
 for(const far of [false,true]){
  const frame=group(ctx.group,far?'far-deck':'near-deck',0,0,far?-dist:0);
  const b=batch(),light=batch(),accent=far?0xe33425:0x00a5c8;
  platform({...scene,b,light,far,frame,accent});
  put(frame,b,'structure');
  put(frame,light,'running-lights',unlit);
 }
 ctx.animate.push((time,g={})=>{
  const t=reduced?.matches?0:time;
  const {rise,bank,sway}=motion55(map,t);
  world.position.set(reduced?.matches?0:-sway,reduced?.matches?0:-rise,0);
  world.rotation.z=reduced?.matches?0:bank;
  for(const fn of animate)fn(t,g);
 });
}

// A reusable tapered taxi body, also seen aloft in the tornado.
function sedan({batch,hull},color,taxi=false){
 const b=batch();
 hull(b,[color,color,color,ink,ink],[[-2,.62,.71,.31],[-1.6,.62,.88,.38],[1.27,.56,.87,.32],[2.1,.48,.76,.24]]);
 hull(b,[color,glass,glass,glass,ink],[[-1.67,.91,.74,.03],[-.89,1.16,.73,.36],[.26,1.13,.71,.37],[1.26,.86,.69,.04]]);
 for(const d of sides){
  b.solid(rim,black,d*1.32,.34,0,.352,1.84,.352,front);
  b.solid(rim,steel,d*1.32,.34,0,.181,1.88,.181,front);
  b.box(d<0?red:0xffedb8,d*1.97,.65,0,.34,.17,1.56);
 }
 b.box(ink,-.47,1.15,0,.089,.62,1.504);
 if(taxi)b.box(gold,-.19,1.62,0,.46,.23,.71);
 return b;
}
function motorway(ctx){
 const {batch,world,stripe,animate,low,unlit}=ctx,road=batch(),lane=batch(),gate=batch(),median=batch();
 stripe(road,0x34374a,0,-4.81,-11,168,36);
 // A raised centre carriageway keeps cross traffic visible over the near parapet.
 median.box(0x424354,0,-3.66,-11,164,2.64,11.01);
 for(const z of [-5.51,-16.49]){
  median.box(0x787c8b,0,-2.21,z,160,.41,.21);
  median.box(gold,0,-2.09,z+.14,160,.068,.13);
 }
 for(let i=-1;i<=7;i++){
  const z=i*-3.68,y=i>=2&&i<=4?-2.33:-4.8;
  stripe(i>=2&&i<=4?median:road,0x2f3144,0,y,z,164,.62);
  stripe(lane,white,0,y+.02,z+1.84,3.8,.16);
 }
 for(const z of [-25.8,3.6]){
  road.box(steel,0,-4.18,z,162,.48,.28);
  lane.box(ink,0,-4.46,z,.16,.84,.24);
  lane.box(gold,0,-4.16,z,.71,.18,.35);
 }
 put(world,road,'expressway');
 const divider=put(world,median,'centre-carriageway'),markings=group(world,'lane-markings');
 scroll({...ctx,world:markings},lane,'dashes',low?8:14,8.4,28,0);
 // The centre lanes merge down to grade just before the wheelie reveal.
 const merge=g=>smooth(g.victory||0,.1,.58);
 animate.push((t,g)=>{
  divider.position.y=-2.48*merge(g);
  markings.visible=!g.victory;
 });
 for(let i=1;i<6;i++){
  const car=sedan(ctx,[red,0xaac7e8,gold,white,0x54749d][i-1],i===3);
  stripe(car,0x171e30,0,.052,0,4.3,1.88);
  for(const s of sides)car.box(s<0?red:white,s*2.26,.64,.69,.66,.055,.061);
  const model=car.mesh();model.name=i===3?'istanbul-taxi':'express-traffic';
  const n=low?3:5;
  for(let j=0;j<n;j++){
   const m=model.clone();world.add(m);m.scale.setScalar(1.19);
   animate.push((t,g)=>{
    const u=t*.8+j+i*2.11;
    m.position.set(mod(17*j+7.1*i-(i>3?39-i:7+i)*t,n*17)-n*8.5,i>=2&&i<=4?-2.31:-4.8,-3.68*i+.46*sin(u));
    if(i>=2&&i<=4)m.position.y-=2.48*merge(g);
    // Leave an open lane in front of the two victory cameras.
    m.position.x+=Math.sign(m.position.x||1)*merge(g)*14;
    m.rotation.y=(i>3?PI:0)+.049*cos(u);
   });
  }
 }
 gate.box(ink,0,-.57,0,.21,8.52,.21);
 gate.box(steel,0,3.49,0,.29,.39,29);
 gate.box(white,0,3.18,0,.31,.091,28);
 gate.box(0x118268,0,2.4,-.32,6.32,2.51,.29);
 for(let i=-1;i<=1;i++)for(const d of sides)gate.box(white,i*1.74+d*.31,2.47,-.15,.91,.22,.051,-d*.77);
 gate.box(red,1.13,5.21,0,2.33,1.48,.069);
 gate.solid(tube,white,.84,5.21,.055,.47,.035,.47,front);
 gate.solid(tube,red,.981,5.21,.089,.367,.035,.367,front);
 for(let i=0;i<5;i++)gate.box(white,1.452+.081*cos(i*1.257),5.21+.081*sin(i*1.257),.12,.19,.068,.04,i*1.257);
 scroll(ctx,gate,'gantry',4,39,28,-28,11,unlit);
}
function superbike(ctx){
 const {b,light,frame,batch,hull,accent:c,far,animate,unlit,stripe}=ctx;
 b.box(ink,0,-.14,0,12.49,.28,3.36);
 for(let i=-5;i<=5;i++)stripe(b,0x354261,i*1.13,.007,0,.049,1.76,.38);
 for(const s of sides){
  stripe(b,c,0,.002,s*1.38,12.4,.46);
  stripe(b,white,0,.004,s*.94,12.4,.07);
  for(let i=-6;i<=6;i++)stripe(light,gold,i,.006,s*1.32,.42,.24,.55);
  beam(b,steel,[s*3.35,-.22,0],[s*1.93,-2.16,0],.25);
  beam(b,ink,[s*1.81,-.22,.45],[s*2.79,-1.76,.45],.23);
  b.box(c,s*2.87,-.68,.43,.29,.85,.47,-s*.63);
  b.box(steel,s*2.42,-.49,0,1.66,.41,1.41);
  b.box(c,0,-.3,1.62*s,12.39,.24,.17);
 }
 const bike=group(frame,'superbike'),body=batch(),lamp=batch();
 // Coordinates are relative to the rear tyre's contact patch for a wheelie.
 hull(body,[c,c,c,ink,black],[[-1.28,3.24,.27,.12],[.5,2.92,.95,.43],[2.01,2.03,1.02,.94],[4.52,2.1,1.08,1.45],[5.77,2.59,.93,.91],[7.11,2.93,.36,.18]]);
 hull(body,[0x68c8ec,glass,glass,ink,ink],[[4.26,3.48,.47,.11],[5.01,3.69,.77,.31],[6.89,3.01,.35,.09]]);
 body.box(black,1.84,2.97,0,2.21,.3,1.74,-.19);
 for(const d of sides){
  const z=d*1.065;
  body.box(white,4.51,2.48,z,2.11,.22,.12,.34);
  for(let i=0;i<4;i++)body.box(ink,3.51+i*.29,1.7,z,.14,.61,.12,.43);
  body.solid(tube,black,2.47,1.67,z,.66,.19,.66,front);
  body.solid(tube,steel,2.47,1.67,z*1.12,.425,.13,.425,front);
  beam(body,steel,[0,1.25,d*.59],[2.52,1.63,z],.275);
  beam(body,black,[-1,2.26,z],[1.83,1.28,z],.48);
  beam(body,ice,[-.99,2.28,z*1.19],[.91,1.64,z*1.19],.15);
  lamp.box(0xfcffff,6.34,2.88,d*.66,1.12,.14,.21,.24,.21*d);
  lamp.box(red,-1.1,3.28,d*.32,.54,.15,.29,-.12);
 }
 put(bike,body,'fairing');put(bike,lamp,'headlights',unlit);
 const tyre=batch();
 tyre.solid(tube,black,0,0,0,1.26,1,1.26,front);
 for(const d of sides){
  for(const [r,z,color] of [[1.01,.52,c],[.91,.56,ink],[.41,.62,steel],[.21,.69,black]])tyre.solid(tube,color,0,0,d*z,r,.07,r,front);
  for(let i=0;i<4;i++)tyre.box(i?steel:white,0,0,d*.6,1.83,.137,.067,PI*i/4);
 }
 const rear=put(bike,tyre,'rear-wheel'),axle=rear.clone();axle.name='front-wheel';bike.add(axle);
 const fork=batch();
 for(const s of sides){
  fork.box(gold,0,1.61,s*.76,.22,1.63,.22);
  fork.box(ice,0,.64,s*.76,.14,1.27,.14);
  for(let j=0;j<5;j++)fork.box(ink,0,1.08+j*.18,s*.76,.26,.081,.27);
 }
 const shock=put(bike,fork,'suspension');
 animate.push((t,g)=>{
  const bend=sin(1.12*t),roll=loss(g,far),lift=win(g,far)*.178;
  const bounce=.055*sin(t*14)+.025*sin(t*23),travel=.114*sin(t*14+.71);
  bike.position.set(-3.04-3*roll,-4.81-bounce,roll*1.9);
  bike.rotation.set(-.13*bend+.82*roll,.035*bend-.22*roll,lift);
  rear.position.set(0,1.26,0);axle.position.set(6.08,1.26+travel,0);
  rear.rotation.z=axle.rotation.z=-t*28/1.26;
  shock.position.copy(axle.position);shock.rotation.z=.38;shock.scale.y=1-travel*.47;
 });
 particles(ctx,frame,'exhaust',[gold,orange,white],27,(mark,i,t,g)=>{
  const u=mod(2.82*t+i*.617,1),r=sin(PI*u)*(.05+.091*loss(g,far));
  mark(-4.19-7*u,-2.56-u*(.4+cos(i)),1.13*cos(i*2.16),r*6,r);
 });
}

function slopes(ctx){
 const {world,batch,animate,low}=ctx,land=batch(),cable=batch();
 for(let i=-6;i<=6;i++){
  const x=5.94*i,y=-9.21+.069*x*x*.22+1.4*sin(i*2);
  land.solid(rock,0xc8e1f3,x,y-4,-32,9,6,12);
  for(let j=0;j<(low?2:4);j++){
   const r=.78+.28*cos(j+i);
   land.solid(cone,0x245064,x+j*1.54,y+2,-29+j*1.42,r*1.58,r*5,r*1.58);
   land.solid(cone,white,x+j*1.54,y+2.52,-29+j*1.42,r*1.48,r*4.45,r*1.48);
  }
 }
 for(const s of sides){
  const x=14*s;
  land.box(wood,x,-4.7,-31,8,6,5);
  for(const d of sides)land.box(white,x+d*2,-.61,-31,5.36,.49,6,-d*.48);
  for(let j=-2;j<=2;j++)land.box(gold,x+1.34*j,-3.31,-28.41,.78,1.53,.12);
  for(const d of sides)beam(land,steel,[x+1.1*d,-13,-34],[x+.48*d,7,-34],.29);
  land.box(steel,x,7,-34,4.1,.24,6);
 }
 put(world,land,'ski-village');
 // The descending cable is below the firing corridor, return cars cross
 // in silhouette up the slope behind the far roof.
 for(const [k,z] of [-11,-32,-37].entries()){
  const slope=k===1?.14:k===2?-.16:.026,height=k?5+k*.62:-1.42;
  for(const d of sides)beam(cable,ink,[-54,height-54*slope,z+d*.16],[54,height+54*slope,z+d*.16],.069);
  const car=batch(),c=[0xffa21a,red,0x1675bb][k];
  car.box(c,0,-2.8,0,3.83,3.11,2.77);
  car.box(glass,0,-2.43,0,3.92,1.69,2.83);
  car.box(0x6db6dc,0,-2.02,0,3.96,.38,2.88);
  car.box(white,0,-1.25,0,4.08,.29,2.98);
  for(let j=-1;j<=1;j++)car.box(ink,j*1.59,-2.77,0,.117,2.91,2.96);
  car.box(ink,0,-.61,0,.23,1.19,.21);
  car.box(steel,0,0,0,1.27,.24,.52);
  for(const d of sides)car.box(white,0,-3.87,1.43,.79,.13,.06,d*PI/4);
  const model=car.mesh();model.name='crossing-gondola';
  for(let i=0;i<3;i++){
   const m=model.clone();world.add(m);
   animate.push(t=>{
    const x=mod(25*i+8*k+t*(k===1?-7:8.2),75)-37.5;
    m.position.set(x,height+x*slope,z);m.rotation.z=.074*sin(t*2.45+2*i);
   });
  }
 }
 put(world,cable,'cableway');
 particles(ctx,world,'snowfall',[white,ice],100,(mark,i,t)=>{
  const u=mod(.24*t+i*.619,1);
  mark(23*sin(i*6.91)-3*u,11-19*u,-29-i%17,.043,.09,-.058);
 });
}
function gondola(ctx){
 const {b,light,accent:c,deck,p,far,frame,batch,animate,unlit}=ctx;
 deck(b,27,p,c);
 b.box(c,0,-1.91,0,12.71,3.55,4.03);
 b.box(glass,0,-1.63,0,12.79,1.95,4.13);
 b.box(0x6da1ba,0,-1.23,0,12.81,.67,4.14);
 for(let i=-4;i<=4;i++)b.box(ink,1.51*i,-1.82,0,.127,3.49,4.21);
 for(const s of sides){
  b.box(white,0,-2.93,s*2.05,12.63,.13,.073);
  light.box(gold,0,-.48,s*2.08,12.61,.088,.09);
  for(let j=0;j<2;j++)beam(b,steel,[s*6.42,-2,1.8-j*3.6],[s*6.69,5.49,0],.17);
  b.box(ink,s*6.69,5.49,0,2.14,.37,.72);
  b.box(black,0,5.44,s*.13,81,.059,.059);
  for(const d of sides)b.solid(tube,steel,s*6.69+d*.67,5.66,0,.29,.76,.29,front);
  const door=batch();
  door.box(c,0,0,0,1.42,3.37,.11);
  door.box(glass,0,.19,.074,1.13,2.42,.05);
  door.box(ice,0,.69,.11,1.03,.32,.03);
  const m=put(frame,door,'sliding-door');
  animate.push((t,g)=>m.position.set(s*(.75+1.19*loss(g,far)),-1.91,2.18));
 }
 particles(ctx,frame,'snow-shed',[white,ice],69,(mark,i,t,g)=>{
  const u=loss(g,far),r=sin(u*PI)*.146;
  mark(6.35*cos(i*2.41),u*(2+1.2*sin(i))-6*u*u,2.21+u*(2+cos(i)),r*2,r);
 });
}

function twister(ctx){
 const {batch,world,animate,unlit,low}=ctx;
 const vortex=group(world,'tornado'),sky=batch(),wire=batch();
 // Sample a bent funnel as successively wider rings. Offset each ring's
 // azimuth to shear the rotating facets around the descending core.
 const n=low?13:23;
 function point(i,j){
  const h=j/16,r=.57+7.8*h*h+.21*cos(i*1.74+j*.51),a=i*2*PI/n+j*.37;
  return [1.71*sin(h*PI)+r*cos(a),j*1.42-9,r*sin(a)];
 }
 for(let j=0;j<16;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,c=[0x444554,0x515361,0x666a72,0x6a726f,0x7a8178][(i*7+j)%5];
  sky.quad(c,point(i,j),point(i,j+1),point(k,j+1),point(k,j));
 }
 const funnel=put(vortex,sky,'funnel');
 for(let i=0;i<47;i++){
  const u=i/47,y=-8+u*20,r=2.1+6.9*u*u,a=i*2.4;
  beam(wire,i%3?0x8e9289:0xb4b0a0,[r*cos(a),y,r*sin(a)],[r*cos(a+.68),y+.54,r*sin(a+.68)],.07+.1*u);
 }
 const spiral=put(vortex,wire,'spiral',unlit);
 animate.push(t=>{
  vortex.position.set(9.73+2.14*sin(.67*t),0,-36);
  funnel.rotation.y=t*2.17;spiral.rotation.y=t*3.03;
 });
 for(let i=0;i<(low?12:23);i++){
  const car=i<3,b=car?sedan(ctx,[red,gold,steel][i]):batch();
  if(!car)b.box(i%2?wood:0x8a7462,0,0,0,.46+i%3,.15,.65);
  const m=put(vortex,b,car?'airborne-car':'airborne-debris');
  animate.push(t=>{
   const u=mod(t*.128+i*.618,1),a=t*(2+.012*i)+i*2.73,r=3+7*u;
   m.position.set(r*cos(a),-8+18*u,r*sin(a));m.rotation.set(t*3+i,a,t*1.83+i);
   m.scale.setScalar((car?1.12:.81)*smooth(u,0,.095)*(1-smooth(u,.91,1)));
  });
 }
 const land=batch(),bolt=batch();
 for(let i=-3;i<=3;i++){
  const x=i*8;
  land.box(i%2?0x654242:0x998775,x,-7,-31,6,5,5);
  for(const d of sides)land.box(0x4a4549,x+d*1.56,-3.9,-31,3.91,.32,6,-d*.43);
  land.box(wood,x,-4,-18,.21,7,.21);
  land.box(wood,x,-1.1,-18,1.78,.15,.19);
 }
 let a=[-13,13,-32];
 for(let i=0;i<12;i++){
  const d=[-12+sin(i*2.83)*1.16,11-i*1.38,-32];
  beam(bolt,white,a,d,.111);a=d;
 }
 put(world,land,'storm-valley');
 const flash=put(world,bolt,'lightning',unlit);
 animate.push(t=>flash.visible=motion55(28,t).quake>.83);
}
function farmhouse(ctx){
 const {b,light,far,frame,batch,animate,stripe,p}=ctx;
 b.box(p.deck,0,-.14,0,13,.28,4.26);
 b.box(0x944b34,0,-4.61,0,12.7,8.8,4.11);
 for(let i=-8;i<=8;i++)stripe(b,p.line,i*.77,.004,0,.025,4.24);
 for(let i=-4;i<=4;i++){
  const x=i*1.42;
  b.box(white,x,-1.87,2.09,1.02,1.92,.12);
  light.box(i%3?glass:gold,x,-1.87,2.16,.86,1.74,.04);
  b.box(wood,x,-1.87,2.21,.093,1.78,.08);
  b.box(wood,x,-1.87,2.21,.95,.085,.08);
  const tin=batch();
  for(let j=-2;j<=2;j++)tin.box(j%2?steel:0x6f8598,j*.28,0,0,.28,.096,1.04);
  const m=put(frame,tin,'torn-roof');
  animate.push((t,g)=>{
   const u=smooth(loss(g,far),.03*abs(i),.86),gust=sin(t*8+i);
   m.position.set(x+u*(7-i),-.37+u*(4+.29*i),2.15+u*cos(2*i));
   m.rotation.set(.16*gust+u*7,i*u,u*4);
  });
 }
 for(const s of sides){
  b.box(steel,s*6.26,.69,0,.117,1.81,.11);
  const sock=batch();
  for(let j=0;j<6;j++)sock.box(j%2?white:orange,.15+j*.29,0,0,.3,.42-.037*j,.39-.039*j);
  const vane=put(frame,sock,'windsock');vane.position.set(s*6.26,1.46,0);
  animate.push(t=>vane.rotation.set(0,.21*sin(9*t),.38*sin(t*4+s)));
 }
}

function ocean(ctx,flood){
 const {world,batch,unlit,stripe,animate}=ctx,sea=batch(),ripples=batch();
 stripe(sea,flood?0x15798e:0x126d89,0,0,-21,166,95);
 const water=put(world,sea,'sea55',unlit);
 for(let j=0;j<186;j++){
  const x=37*sin(j*4.11),z=18*cos(j*7.3)-12;
  stripe(ripples,[0x43c3ca,0x178ca6,0x98e4df,0x1cb0bc][j%4],x,.021+.006*(j%6),z,.41+j%7,.074+.04*(j%4),.041*sin(j));
 }
 const foam=put(water,ripples,'wavelets',unlit);
 animate.push(t=>{
  water.position.y=flood?-floodDepth(t):-2.8;
  foam.position.set(2*sin(1.26*t),0,1.3*cos(.83*t));
 });
 return water;
}
function strait(ctx){
 const {batch,group,world,animate,unlit}=ctx;
 ocean(ctx,false);
 for(let k=0;k<2;k++){
  const ball=batch(),flash=batch(),s=k?1:-1;
  ball.solid(orb,ink,0,0,0,.205,.205,.205);
  for(let i=0;i<8;i++)flash.solid(rock,i%2?orange:gold,.37*sin(i),.32*cos(i),.69*sin(i*3.11),.32,.31,.84);
  const shot=put(group,ball,'cannonball'),fire=put(group,flash,'broadside',unlit);
  animate.push(t=>{
   const age=mod(t-k*1.7,3.4),u=min(1,age/1.21);
   shot.visible=age<1.21;shot.position.set(s*3.52,-1.34+4.66*u*(1-u),-11+s*(8.13-16.26*u));
   fire.visible=age<.26||abs(age-1.21)<.14;
   fire.position.set(s*3.52,-1.34,-11+s*(age<.3?8.13:-8.13));
   fire.scale.setScalar(.3+.94*abs(sin(12*age)));
  });
 }
 particles(ctx,world,'sea-spray',[white,ice,cyan],116,(mark,i,t)=>{
  const u=mod(.75*t+i*.618,1),r=sin(PI*u)*.13;
  mark(10.11-13*u,-2.84+5*u*(1-u),-11+(i%2?1:-1)*(8-1.3*sin(i)-1.7*u),r*2,r);
 });
}
function galleon(ctx){
 const {frame,b,light,far,animate,batch,unlit,hull,stripe,p}=ctx;
 hull(b,[0xb27843,0xad652d,wood,0x462321,0x281e2a],[[-10,-1.43,1.71,2.09],[-7,-1.71,2.31,1.58],[5.8,-1.71,2.31,1.58],[9,-1.19,1.28,1.5],[11,-.51,.09,.97]]);
 b.box(p.deck,0,-.091,0,13.96,.182,4.21);
 for(let i=-6;i<=6;i++){
  stripe(b,wood,0,.003,i*.32,13.94,.025);
  for(let j=-1;j<=1;j++)stripe(b,wood,j*4.57+(i%2)*1.69,.004,i*.32,.022,.32);
 }
 for(let j=-6;j<=5;j++){
  b.box(0x753e25,j*1.17,-1.19,2.33,.13,1.88,.14);
  b.box(gold,j*1.17,-.36,2.38,.21,.23,.17);
 }
 for(let j=0;j<6;j++){
  const x=-9.54+j*.42;
  b.box(wood,x,-.52,2.04,.41,1.51,.27);
  light.box(0xf09c39,x,-.31,2.21,.29,.62,.091);
  b.box(wood,x,-.31,2.26,.31,.091,.047);
 }
 for(const s of sides){
  b.box(gold,-.58,-.42,s*2.27,13.31,.14,.12);
  b.box(0xc08940,-.58,-2.11,s*2.27,13.31,.14,.14);
  for(let j=-2;j<=2;j++){
   const x=j*1.76;
   b.box(ink,x,-1.36,2.34*s,1.02,.97,.12);
   b.solid(tube,steel,x,-1.34,2.49*s,.34,.74,.34,front);
   b.solid(tube,black,x,-1.34,2.87*s,.23,.045,.23,front);
   light.box(orange,x,-.36,2.35*s,.32,.13,.09);
  }
  const x=s*7.61,mast=batch(),sail=batch(),flag=batch();
  mast.solid(tube,wood,0,4.74,0,.21,10.11,.21);
  mast.box(wood,0,7.78,0,6.63,.18,.18);
  mast.box(wood,0,3.67,0,5.78,.15,.15);
  for(const d of sides)beam(mast,wood,[0,9.03,0],[3.17*d,7.78,0],.058);
  beam(mast,wood,[0,6.02,0],[s*2.17,.17,1.31],.063);
  beam(mast,wood,[0,6.02,0],[-s*1.43,.17,1.31],.063);
  // Curved double-sided canvas tied to the yardarms. The lower edge bows
  // and the belly expands independently of the spar as each gust arrives.
  const cloth=(i,j)=>{
   const u=i/8,v=j/8;
   return [(u-.5)*(5.59+.86*v),3.67+4.11*v-.23*sin(u*PI)*(1-v),.17+sin(v*PI)*(.61+.25*sin(u*PI))];
  };
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const stripe=far?0x9f2926:0x1c5872;
   const color=i===0||i===7||j===0||j===7?stripe:i===3||i===4?0x46262b:i%2?0xffe2a4:0xf2bf74;
   const corners=[cloth(i,j),cloth(i+1,j),cloth(i+1,j+1),cloth(i,j+1)];
   sail.quad(color,...corners);sail.quad(color,...corners.reverse());
  }
  sail.solid(tube,black,0,5.68,1.06,1.11,.09,1.11,front);
  for(const d of sides)sail.box(white,0,5.51,1.14,1.74,.15,.061,d*.61);
  sail.solid(tube,white,0,5.96,1.21,.56,.082,.56,front);
  for(const d of sides)sail.box(ink,d*.23,5.99,1.29,.18,.21,.071);
  flag.box(black,1.19,0,0,2.41,1.42,.06);
  for(const d of sides)flag.box(white,1.22,-.21,.05,1.71,.12,.04,d*.51);
  flag.solid(tube,white,1.21,.19,.077,.42,.072,.42,front);
  for(const d of sides)flag.box(ink,1.21+.19*d,.22,.13,.16,.19,.048);
  const spar=put(frame,mast,'breaking-mast'),sheet=put(spar,sail,'square-sail'),jolly=put(spar,flag,'jolly-roger',unlit);
  jolly.position.y=9.14;spar.position.set(x,0,-.63);
  animate.push((t,g)=>{
   const u=loss(g,far);
   spar.rotation.z=.029*sin(t*2+s)-s*u*(s>0?1.63:.62);spar.position.y=-u*u*2.51;
   sheet.rotation.y=.05*s+.054*sin(1.8*t);sheet.scale.z=1+.23*sin(3*t+s);
   jolly.rotation.set(0,.29*sin(4.7*t),.078*cos(5*t));
  });
 }
 seaImpact(frame,far,batch,animate,unlit,2.8);
}

function cargo(ctx,color,w){
 const {batch,panel}=ctx,b=batch();
 b.box(color,0,-1.54,0,w,3.08,4.03);
 for(const s of sides){
  b.box(ink,0,-1.54+1.46*s,0,w+.09,.16,4.13);
  b.box(ink,s*(w*.5-.07),-1.54,0,.17,3.08,4.16);
  for(let j=0;j<3;j++)b.box(white,s*(w*.5-.33),-.44-j*.21,2.064,.35,.095,.11);
  for(let j=-2;j<=2;j++)b.box(steel,s*w*.5,-1.54,.76*j,.13,2.91,.084);
 }
 for(let i=.91;i<w-.5;i+=.55)b.box(color,i-w*.5,-1.54,0,.21,2.83,4.19);
 panel(b,white,0,-1.54,2.111,1.78,.92);
 for(const d of sides)b.box(ink,d*.31,-1.54,2.129,.91,.18,.036,d*.54);
 return b;
}
function highrise(ctx){
 const {world,batch,animate}=ctx,site=batch();
 for(let i=-3;i<=3;i++){
  const x=9*i,y=-6.8+2*sin(i*5.56);
  site.box(0x5f6c7e,x,y-8,-41,8.52,16,8);
  for(let j=0;j<5;j++)site.box(0x8e9aaa,x,y-2.1*j,-41,8.81,.25,8.41);
  for(let j=-2;j<=2;j++)site.box(steel,x+2.05*j,y-5,-36.6,.26,14,.33);
 }
 for(const s of sides){
  const x=14.8*s,z=s<0?-31:-42,h=s<0?7.74:9.23;
  for(const d of sides)site.box(gold,x+d*.79,h-12.3,z,.23,24.6,1.02);
  for(let j=0;j<15;j++)site.box(orange,x,h-.81-j*1.61,z,2.17,.18,.69,j%2?.77:-.77);
  const boom=batch(),cabin=group(world,'tower-crane',x,h,z);
  boom.box(ink,0,.1,0,2.48,.66,2.38);
  boom.box(gold,1.44,-.3,0,1.76,2.26,1.81);
  boom.box(glass,1.59,-.03,0,1.74,1.18,1.93);
  boom.box(steel,-6.33,-.39,0,3.3,2.21,2.17);
  for(let j=0;j<2;j++)boom.box(gold,5.48,j*1.06,0,27.8,.17,1.23);
  for(let j=0;j<23;j++)boom.box(gold,-7.66+j*1.18,.52,0,1.59,.09,1,j%2?.73:-.73);
  boom.box(gold,0,2.96,0,.31,5.91,.33);
  for(const j of [-7,9,18])beam(boom,ink,[0,5.91,0],[j,1.06,0],.072);
  put(cabin,boom,'jib');
  const winch=batch();
  for(const d of sides){
   winch.box(black,d*.11,-.5,0,.061,1,.069);
   winch.box(orange,0,-1,d*.33,.69,.077,.73);
  }
  const cable=put(cabin,winch,'winch'),load=put(cabin,cargo(ctx,s>0?0xe9902e:0x0d9891,6),'moving-container');
  animate.push(t=>{
   const phase=t*.57+s*2.56,u=10+5.61*sin(phase),length=5.1+2.91*sin(phase*1.68);
   cabin.rotation.y=(s>0?PI:0)+.191*sin(t*.57+s);
   cable.position.x=u;cable.scale.y=length;
   load.position.set(u,-length,0);load.rotation.z=.093*sin(t*2+s);
  });
 }
 put(world,site,'unfinished-towers');
 const girders=batch();
 for(let i=-2;i<=2;i++){
  girders.box(orange,0,-7.66,i*2.7,66,.57,.37);
  for(let j=-3;j<=3;j++)girders.box(0xa04e20,8*j,-12,i*2.7,.54,8.4,.53);
 }
 put(world,girders,'crossmembers');
}
function container(ctx){
 const {frame,far,accent,b,light,stripe,animate,p,unlit,batch}=ctx;
 b.box(accent,0,-.109,0,13,.218,4.13);
 for(let j=-12;j<=12;j++)b.box(p.line,j*.51,0,0,.053,.024,4.07);
 for(const s of sides){
  stripe(b,ink,0,.014,s*1.71,13,.39);
  for(let i=-12;i<=12;i++)stripe(light,gold,i*.505,.017,s*1.71,.21,.39,.48);
  for(const d of sides){
   const x=s*6.41,z=d*1.91;
   b.box(steel,x,.17,z,.31,.41,.31);
   b.solid(tube,gold,x,.49,z,.173,.34,.173);
   beam(b,ink,[x,.48,z],[x*.96,3.2,d*1.31],.081);
   beam(b,ink,[x*.96,3.2,d*1.31],[x*.3,7,d*.27],.081);
   beam(b,steel,[x+.13*s,.48,z],[x*.96+.13*s,3.2,d*1.31],.047);
   b.box(gold,x*.96,3.2,d*1.31,.38,.41,.41);
  }
 }
 const load=put(frame,cargo(ctx,accent,12.96),'suspended-container');
 animate.push((t,g)=>{
  const u=loss(g,far);
  load.rotation.set(.041*sin(t*1.69)+.4*u,.032*cos(1.87*t),.68*u*u);
  load.position.set(.09*sin(t*1.54),-.19-5.6*u*u,.12*cos(1.5*t));
 });
 particles(ctx,frame,'grinding-sparks',[white,gold,orange],34,(mark,i,t,g)=>{
  const u=mod(i*.618+t*1.5,1),r=.047*sin(u*PI)*(1+loss(g,far));
  mark(-6.43+u*2*cos(i),.21+u-4*u*u,2.03+u*sin(i),r,r*2,r*2);
 });
}

function moon(ctx){
 const {world,batch,animate,unlit,stripe,low}=ctx,land=batch(),dust=batch();
 stripe(land,0x8790a4,0,-5.11,-21,141,92);
 for(let i=0;i<(low?24:49);i++){
  const x=27*sin(7.29*i),z=-16+17*cos(i*3.16),r=1.12+.78*sin(i*2.61);
  land.solid(rock,0x596073,x,-5.05,z,r*.94,r*.47,r*.88);
  land.solid(rock,0xb2bdc9,x+.17,-4.91,z,r*.71,r*.51,r*.71);
 }
 for(let i=-3;i<=3;i++)land.solid(rock,i%2?0x8993aa:0x6f768b,i*8,-8,-43,12,6+2.6*cos(i*2.1),8);
 for(let j=0;j<4;j++){
  const x=13*sin(j*4.7),z=-24+j*5.14;
  land.solid(tube,0x565e70,x,-5.07,z,2.8,.053,2.8);
  for(let i=0;i<12;i++)land.solid(rock,0xa4afc0,x+2.66*cos(i*PI/6),-5.03,z+2.66*sin(i*PI/6),.92,.23+.19*cos(i*3.22),.74);
 }
 put(world,land,'lunar-craters');
 for(let i=0;i<84;i++){
  const x=44*sin(7.43*i),y=7+18*cos(1.67*i);
  dust.tri(ice,[x-.074,y,-51],[x+.074,y,-51],[x,y+.14,-51]);
 }
 put(world,dust,'starlight',unlit);
 const probe=batch();
 probe.solid(tube,white,0,0,0,.71,1.76,.71,along);
 probe.solid(tube,gold,0,0,0,.74,.81,.74,along);
 probe.solid(cone,ice,0,-1.12,0,1.14,1.03,1.14);
 probe.box(steel,0,0,0,8.92,.14,.16);
 for(const d of sides)for(let i=0;i<5;i++){
  const x=d*(1.69+i*.71);
  probe.box(ice,x,0,0,.694,1.61,.19);
  probe.box(0x27498e,x,0,0,.637,1.53,.21);
  probe.box(0x8494c6,x,0,0,.654,.063,.22);
 }
 const satellite=put(world,probe,'orbiter');
 animate.push(t=>{
  const x=mod(t*3.24+10,78)-39;
  satellite.position.set(x,5.1+.0034*x*x,-42);
  satellite.rotation.set(.39*cos(t*.77),.23*sin(t*.37),.116+t*.041);
 });

 for(let i=0;i<4;i++){
  const body=batch(),trail=batch(),meteor=group(world,'meteor');
  body.solid(rock,0x493131,0,0,0,.58,.61,.51);
  for(let j=0;j<8;j++)body.solid(rock,j%2?orange:gold,.44*sin(j*3.15),.53*cos(j*2.3),.36*sin(1.75*j),.21,.23,.21);
  const direction=axis(0,0,1,-.815);
  trail.solid(cone,orange,2.77,2.61,0,.64,7.25,.64,direction);
  trail.solid(cone,gold,2.12,2,.12,.61,5.32,.61,direction);
  trail.solid(cone,0xffecbc,1.37,1.29,.26,.49,3.34,.49,direction);
  const core=put(meteor,body,'meteor-core');put(meteor,trail,'meteor-trail',unlit);
  const blast=batch();
  for(let k=0;k<11;k++)blast.solid(rock,k%3?0xc3bbaf:0xf9bb65,1.86*sin(k*3.75),.71+.32*cos(5*k),sin(k*8),1.02,.94,1.41);
  const crater=put(world,blast,'lunar-impact');
  animate.push(t=>{
   const u=mod(t-2.9+1.43*i,5.712),x=i%2?8+i*2:-9-i*2,z=-31-i*3;
   const age=u-5.712;
   meteor.visible=age>-2.22;meteor.position.set(x-age*10,-4.66-age*10.53-.81*age*age,z);
   core.rotation.set(t*2,t*3.4,t);
   crater.visible=u<1.82;crater.position.set(x,-5.18,z);crater.scale.set(1+u,2.21*sin(PI*min(1,u/1.82)),1+u);
  });
 }
}
function lander(ctx){
 const {frame,b,light,p,deck,batch,far,unlit,animate}=ctx;
 deck(b,31,p,orange);
 b.box(white,0,-.83,0,11.86,1.31,3.91);
 for(let j=-4;j<=4;j++){
  b.box(ink,j*1.24,-.86,2.01,1.06,.88,.15);
  light.box(j%2?cyan:gold,j*1.24,-.91,2.11,.71,.19,.061);
 }
 for(const s of sides){
  b.solid(tube,0xce8a25,s*3.73,-1.95,0,1.51,1.28,1.51);
  b.solid(cone,steel,s*3.73,-2.88,0,1.16,2.41,1.16);
  for(const d of sides){
   beam(b,steel,[s*4.41,-.68,d*1.26],[s*6.41,-4.81,d*2.35],.24);
   beam(b,gold,[s*3.16,-1.74,d*1.62],[s*6.11,-4.03,d*2.13],.19);
   b.solid(tube,ink,s*6.41,-4.81,d*2.35,.71,.21,.71);
  }
  const panel=batch();
  panel.box(ink,0,0,0,4.63,.17,3.41);
  for(let j=-3;j<=3;j++)panel.box(0x325396,j*.63,.1,0,.58,.069,3.2);
  const wing=put(frame,panel,'solar-wing');wing.position.set(8.55*s,-.67,0);
  animate.push((t,g)=>{
   wing.rotation.set(.43+.22*sin(.76*t),0,s*loss(g,far)*1.59);
   wing.position.y=-.67+2.95*loss(g,far);
  });
 }
 const dish=batch();
 dish.solid(cone,white,0,0,0,1.22,.74,1.22,down);
 dish.box(steel,0,.53,0,.081,1.12,.081);
 dish.solid(rock,gold,0,1.12,0,.21,.21,.21);
 const antenna=group(frame,'radio-dish',-7.73,.95,0);
 b.box(steel,-7.73,.31,0,.16,1.31,.16);
 put(antenna,dish,'reflector').rotation.z=.92;
 animate.push(t=>antenna.rotation.y=1.37*sin(.77*t));
 particles(ctx,frame,'lunar-ejecta',[white,0x99acc3,ice],48,(mark,i,t,g)=>{
  const u=loss(g,far),x=(far?g.ex:g.px)||0,r=.101*sin(2.54*u);
  mark(x+u*2.66*cos(i*3.72),u*(1.4+1.62*sin(i*4.1))-.81*u*u,u*2*sin(i),r,r*1.32);
 });
}

function nightCity(ctx){
 const {world,batch,animate,panel,unlit,hull,low}=ctx,city=batch();
 for(let i=-3;i<=3;i++){
  const x=6.71*i,h=abs(i)<2?-4:10-2*(i%2),z=-40-7*(i%2);
  city.box(0x191738,x,h-14,z,5.61,28,5.42);
  for(let j=0;j<13;j++)panel(city,j%4?0x383567:i%2?0x8761aa:0x207989,x,h-1.69*j-1,z+2.74,5.16,.38);
  city.box(i%2?cyan:pink,x+2.67,h-9,z+2.76,.076,18,.063);
 }
 put(world,city,'neon-spires',unlit);
 for(const s of sides){
  const c=s<0?pink:cyan,sign=batch(),icon=batch();
  sign.box(0x10142d,0,0,0,6.91,7.32,.36);
  for(let i=-12;i<=12;i++)panel(sign,0x373452,0,i*.28,.19,6.76,.11);
  for(const d of sides){
   sign.box(c,d*3.35,0,.23,.089,7.16,.043);
   sign.box(c,0,d*3.51,.23,6.75,.08,.044);
   if(s<0){
    icon.tri(c,[d*1.88,.34,0],[d*1.66,2.21,0],[d*.34,.93,0]);
    icon.tri(c,[d*.34,.93,0],[d*1.66,2.21,0],[d*1.88,.34,0]);
    icon.box(ink,d*.88,.14,.22,.73,.31,.13,-d*.31);
   }else{
    icon.box(c,d*.9,.26,0,3.41,.47,.14,d*.93);
    icon.box(c,d*.65,-.77,0,2.74,.31,.14,d*.93);
   }
   for(let j=0;j<3;j++)sign.box(c,d*(.26+.77*j),-2.64,.28,.41,.19,.06);
  }
  if(s<0){
   icon.solid(tube,c,0,0,0,1.83,.26,1.61,front);
   icon.box(ink,0,-.46,.21,.45,.26,.09);
  }
  const board=put(world,sign,'holo-billboard',unlit),holo=put(board,icon,'hologram',unlit);
  const scan=batch();scan.box(white,0,0,0,6.72,.047,.071);
  const line=put(board,scan,'scan-line',unlit);board.position.set(12.71*s,2.49,-29);
  animate.push(t=>{
   board.position.y=2.49+.42*sin(1.73*t+s);
   line.position.set(0,3.45-mod(3.9*t,6.9),1.22);
   holo.position.set(0,.31+.21*sin(t*2.61),.81);holo.rotation.y=.25*sin(2.7*t);
  });
 }
 for(let i=0;i<(low?3:5);i++){
  const car=batch(),c=i%2?pink:cyan;
  hull(car,[steel,glass,0x3a3672,ink,c],[[-2.81,.21,.56,.44],[-1.81,.11,.84,.46],[-1,.26,.91,.67],[.71,.13,.84,.53],[2.88,0,.48,.17]]);
  car.box(c,-.26,-.18,0,4.73,.089,1.76);
  car.box(white,2.28,.12,0,.81,.14,1.31);
  car.box(c,-4.66,.11,0,3.91,.091,.37);
  const m=put(world,car,'flying-car',unlit),s=i%2?1:-1;
  animate.push(t=>{
   m.position.set(s*(mod(19.8*i+(13+i*2)*t,65)-32.5),(i<2?-5.21-i*2:5.4+i*.29)+.81*sin(t*1.51+i),i<2?-10-i*5:-26-i*3);
   m.rotation.set(.21*cos(1.51*t+i),s<0?PI:0,.058*cos(1.51*t+i));
  });
 }
}
function skimmer(ctx){
 const {frame,b,light,p,hull,batch,far,animate,unlit,stripe}=ctx,c=far?pink:cyan;
 hull(b,[p.deck,p.frame,p.line,ink,black],[[-8,-.34,.51,.19],[-6.37,-.57,2.46,.57],[6.38,-.57,2.46,.57],[8,-.34,.51,.19]]);
 b.box(p.deck,0,-.08,0,12.8,.16,4.23);
 for(let i=-5;i<=5;i++)stripe(b,0x463a72,i*1.11,.007,0,.061,4.12,.46);
 for(const d of sides){
  light.box(c,0,-.28,d*2.41,12.74,.089,.117);
  stripe(light,c,0,.009,d*1.91,12.69,.091);
  for(let i=0;i<4;i++)stripe(light,c,d*(5.64-.41*i),.009,0,.14,.98,d*.58);
  const jet=batch();
  for(let i=0;i<4;i++){
   jet.solid(tube,ink,0,-i*.33,0,1.45-i*.11,.29,1.45-i*.11);
   jet.solid(tube,c,0,-i*.33-.16,0,1.43-i*.11,.061,1.43-i*.11);
  }
  jet.solid(cone,c,0,-2.11,0,.91,2.02,.91,down);
  jet.solid(cone,white,0,-2.21,0,.56,2.39,.56,down);
  const m=put(frame,jet,'ion-drive',unlit);m.position.set(4.8*d,-1.12,0);
  animate.push((t,g)=>{
   const u=loss(g,far);
   m.scale.y=(1+.073*sin(19*t+d))*(1-.81*u+win(g,far)*.5);
   m.rotation.z=d*(.19*sin(2*t)+.98*u);
   m.position.y=-1.12-2.7*u*u;
  });
 }
}

function sweptJet(b,hull,c){
 hull(b,[0x92a4b6,0x6f859d,0x475b74,0x364761,ink],[[-8.5,-1.25,.91,.76],[-5.56,-1.16,1.74,1.14],[2.93,-1.1,1.71,1.09],[6.13,-.82,1.34,.81],[8.36,-1.09,.91,.58],[11.73,-1.34,.035,.062]]);
 hull(b,[0xbbe3ee,0x5587a8,glass,ink,ink],[[5.62,-.28,.64,.06],[6.7,.39,.93,.68],[7.58,.41,.83,.51],[8.71,-.74,.39,.08]]);
 for(const d of sides){
  const fin=[[-9.21,2.41,d*2.21],[-7.84,2.41,d*2.21],[-4.18,-.81,d*1.21],[-8.13,-.81,d*1.21]];
  b.quad(0x717f97,...fin);b.quad(0x55677d,...fin.reverse());
  b.box(c,-8.31,2.34,d*2.21,1.71,.26,.16);
  b.box(c,-7.42,1.17,d*1.89,1.81,.29,.29,.08,0,d*.29);
  const wing=[[-7,-1.17,d],[-6.6,-1.34,6.09*d],[-4.19,-1.35,6.09*d],[3.86,-1.14,d]];
  b.quad(0x8797ac,...wing);b.quad(steel,...wing.reverse());
  beam(b,ice,[-4.19,-1.35,6.09*d],[3.86,-1.14,d],.087);
  b.box(c,-5.41,-1.34,6.12*d,2.58,.131,.17);
  b.solid(tube,ink,-8.23,-1.34,d*.87,.76,1.86,.76,along);
  b.solid(tube,steel,-9.12,-1.34,d*.87,.68,.34,.68,along);
  b.solid(tube,white,-2.44,-1.59,d*4.33,.18,3.88,.18,along);
  b.solid(cone,ink,-.15,-1.59,d*4.33,.18,.74,.18,axis(0,0,1,-PI/2));
 }
}
function dogfight(ctx){
 const {batch,world,animate,hull,unlit,low}=ctx;
 // Clouds remain well under the combat corridor even during a hard bank.
 const cloud=batch();
 for(let i=-3;i<=3;i++){
  const y=-11.43+1.4*sin(i*4.27);
  cloud.solid(orb,0x9ab7d9,i*6,y,0,6,3.34,5);
  cloud.solid(orb,0xf3f6ff,i*6,y+1.8,0,5.63,2.67,4.94);
 }
 scroll(ctx,cloud,'cloud-sea',low?3:5,42,18,-19,11,unlit);
 const pack=batch();
 sweptJet(pack,hull,red);
 for(let i=0;i<(low?2:3);i++){
  const jet=put(world,pack,'interceptor'),trail=batch(),s=i===1?-1:1;
  jet.scale.setScalar(.34+i*.039);
  for(const d of sides){
   trail.solid(cone,gold,-11.7,-1.36,d*.84,.62,5.81,.62,along);
   trail.solid(cone,white,-10.82,-1.36,d*.84,.54,4.02,.54,along);
  }
  put(jet,trail,'boost',unlit);
  const speed=12.7+i*1.91;
  const track=t=>mod(t*speed+i*24+11,96)-48;
  const arc=x=>3.76+2.79*sin(.143*x+i*2.43)+.0017*x*x;
  // A short burst follows the tangent at the instant of firing. The jet
  // continues through a climbing turn while the tracers travel straight.
  const volley=batch();
  for(let j=0;j<4;j++)volley.box(j%2?gold:white,-j*1.42,0,0,.86,.074,.084);
  const tracers=put(world,volley,'tracers',unlit);
  animate.push(t=>{
   const x=track(t);
   const age=(x+18)/speed;
   tracers.visible=age>=0&&age<.87;
   const slope=.399*cos(.143*-18+i*2.43)-.0612;
   tracers.position.set(s*(-14.29+age*51),arc(-18)-.28+(3.71+age*51)*slope,-33-i*6);
   tracers.rotation.set(0,s>0?0:PI,Math.atan(slope),'YZX');
   jet.position.set(s*x,arc(x),-33-i*6);
   jet.rotation.set(.91*sin(.15*x)+2*PI*smooth(x,3,22),s>0?0:PI,Math.atan(.399*cos(.143*x+i*2.43)+.0034*x),'YZX');
  });
  particles(ctx,world,'contrail',[white,0xc3e4ff],60,(mark,j,t)=>{
   const u=mod(j*.618+t*.54,1),x=track(t)-3.09-17*u,r=.12*(1-u);
   mark(x*s,arc(x)-.44,-33-i*6+(j%2?1:-1)*.34,.45,r,s*.28);
  });
 }
}
function fighter(ctx){
 const {frame,b,light,accent,far,stripe,batch,hull,animate,unlit,p}=ctx;
 sweptJet(b,hull,accent);
 b.box(p.deck,0,-.082,0,12.52,.164,4.17);
 for(const d of sides){
  stripe(b,white,0,.004,d*1.71,12.41,.087);
  stripe(b,accent,0,.004,d*1.51,12.41,.24);
  for(let j=0;j<5;j++)stripe(b,p.line,d*(.57+j*1.14),.003,0,.022,4.11,.34);
  for(let j=0;j<3;j++)stripe(b,gold,-4.91+j*.62,.011,d*.34,.14,.81,d*.64);
  stripe(b,white,2.51,.007,d*.52,2.61,.065);
  stripe(b,white,3.82,.008,d*.32,.065,.46);
  light.box(d>0?red:0x20ffaa,-4.24,-1.27,6.11*d,.39,.15,.18);
  b.box(ink,-1,-.76,d*1.89,4.99,1.13,.36);
  b.box(steel,-.67,-.78,d*2.1,3.17,.93,.27,-.13);
  for(let i=0;i<6;i++)b.box(ink,-2.01+.43*i,-.73,d*2.26,.154,.69,.12,.34);
  const thrust=batch();
  thrust.solid(cone,orange,-3.52,0,0,.76,7.46,.76,along);
  thrust.solid(cone,white,-2.61,0,0,.79,5.34,.79,along);
  const burner=put(frame,thrust,'afterburner',unlit);burner.position.set(-9.12,-1.34,d*.87);
  animate.push((t,g)=>burner.scale.x=(1+.21*sin(23*t+d))*(1-.93*loss(g,far)+.72*win(g,far)));
 }
 particles(ctx,frame,'countermeasures',[white,gold,orange],75,(mark,i,t,g)=>{
  const u=loss(g,far),r=sin(u*PI)*.17;
  mark(-5.18-u*(1.6+7*abs(sin(i*3.46))),-1.38+u*(1+6*cos(i*1.13))-3*u*u,6*sin(i*3.28),r*2.5,r,3*r);
 });
}

function surge(ctx){
 const {world,batch,animate,unlit,low}=ctx,water=ocean(ctx,true),land=batch();
 // Fold the wave over itself with a forward-projecting lip. Whitecaps
 // follow the same displaced profile as the plume of spray.
 const breaker=group(world,'tidal-wave'),surf=batch(),span=low?19:24;
 const crest=x=>7.86+.71*sin(x*.84)+.51*cos(x*1.36)+1.41*sin(.21*x);
 const profile=[[0,0],[.14,-3],[.39,-5],[.77,-4.59],[.98,-2],[1,-.23],[.87,1.15]];
 const palette=[0x126981,0x12859d,0x0c758d,0x19a1aa,0x61cfd0,0xd6f8ed];
 for(let j=-span;j<span;j++){
  const x=1.51*j;
  const p=(v,k)=>[v,crest(v)*profile[k][0],profile[k][1]+.49*sin(.49*v)];
  for(let k=0;k<6;k++)surf.quad(palette[k],p(x,k),p(x+1.51,k),p(x+1.51,k+1),p(x,k+1));
  surf.solid(orb,j%2?0xabeae6:white,x,crest(x)-.29,.55,1.29,.52,1.19);
  for(let k=0;k<(low?2:4);k++)surf.solid(rock,k%2?0xabeae6:white,x+.7*cos(k+j),crest(x)-.74+.57*sin(j*1.38+k),1.21,.68,.34,.74);
  if(!low)surf.solid(rock,0xa5e4eb,x,crest(x)-1.16,.52,1.12,1.23,.49);
 }
 put(breaker,surf,'crest',unlit);
 particles(ctx,breaker,'spindrift',[white,ice,0x8fedea],151,(mark,i,t)=>{
  const u=mod(i*.618+t*.86,1),x=24*sin(i*6.79),r=.26*sin(PI*u);
  mark(x+u,crest(x)+u*(4+2*sin(i))-8*u*u,.68+u*3,r,r*1.32);
 });
 animate.push(t=>{
  const q=.5+.5*cos((t-3.7)*.95);
  breaker.position.set(1.34*sin(t*.83),-floodDepth(t)-.26,-39+9.41*q);
  breaker.scale.y=.62+.53*q;
 });
 for(let i=-3;i<=3;i++){
  if(!i)continue;
  const x=i*10.44,h=abs(i)===1?-2.21:1.34+1.31*cos(i*4);
  land.box(i%2?0xa89879:0x798e99,x,h-7,-31,6.71,14,6.52);
  for(let j=0;j<6;j++)land.box(0x365a6f,x,h-1.31-1.82*j,-31,6.79,.79,6.57);
  for(let j=-2;j<=2;j++)land.box(0x799499,x+j*1.33,h-4,-27.67,.16,7.91,.14);
  land.box(white,x,h,-31,7.16,.26,6.91);
  land.box(steel,x-1.4,h+.76,-31,1.84,1.3,2.74);
 }
 put(world,land,'submerged-district');
 for(let i=0;i<4;i++){
  const raft=batch();
  if(i===0){
   raft.solid(tube,orange,0,.17,0,1.01,.42,1.01);
   raft.solid(tube,white,0,.78,0,.41,.91,.41);
   raft.solid(tube,red,0,1.17,0,.27,.49,.27);
  }else{
   raft.box(wood,0,0,0,3.31,.19,.41);
   raft.box(0xb88e5b,0,0,0,.61,.23,1.59);
  }
  const m=put(water,raft,'flotsam');
  animate.push(t=>{
   const z=-9-i*1.61;
   m.position.set(mod(t*3.8+13*i,48)-24,.048*sin(t*5.1+i),z+.61*sin(t+i));
   m.rotation.set(.21*sin(t*2.1+i),.51*sin(t*.74+i),.19*sin(3.7*t+i));
  });
 }
}
function refuge(ctx){
 const {b,p,light,batch,frame,far,animate,unlit,stripe}=ctx;
 b.box(p.deck,0,-.14,0,13,.28,4.21);
 b.box(0x8f9e9c,0,-6,0,12.71,11.71,4.07);
 for(let i=-4;i<=4;i++){
  const x=i*1.39;
  b.box(glass,x,-4.11,2.06,1.16,7.45,.12);
  for(let j=0;j<4;j++)b.box(0x4e8e97,x,-.79-2*j,2.13,1.14,.57,.053);
 }
 for(let i=0;i<4;i++)b.box(white,0,-.31-1.91*i,2.19,13.01,.21,.23);
 for(const d of sides){
  stripe(b,white,0,.006,d*1.67,12.98,.15);
  stripe(b,orange,0,.006,d*1.44,12.98,.27);
  b.box(ink,6.36*d,.8,0,.11,1.62,.11);
  light.box(red,6.36*d,1.73,0,.23,.31,.23);
  b.solid(tube,orange,6.35*d,.74,0,.54,.19,.54,front);
  b.solid(tube,ink,6.35*d,.74,0,.31,.23,.31,front);
  for(let j=-2;j<=2;j++)stripe(b,0x419ea8,1.84*j,.006,d*.81,.85,.19,.06);
 }
 seaImpact(frame,far,batch,animate,unlit,1.45);
 const foam=frame.getObjectByName('impact-spray');
 animate.push(t=>foam.position.y=-floodDepth(t)-motion55(34,t).rise);
 particles(ctx,frame,'roof-surge',[white,ice,0x3ac3d5],88,(mark,i,t,g)=>{
  const u=mod(i*.618+1.2*t,1),r=.16*sin(PI*u),h=loss(g,far);
  mark(6.61*cos(i*2.76),-floodDepth(t)+u*(1-u)*(2+10*h),2.45+u*cos(i),r,r*1.49);
 });
}

function tower(b,x,z,y,c){
 b.solid(tube,0x978373,x,y-7,z,2.51,14,2.51);
 b.solid(tube,0xc9a87e,x,y-.21,z,2.77,.67,2.77);
 b.solid(cone,c,x,y+2.79,z,2.41,5.41,2.41);
 b.solid(rock,gold,x,y+5.59,z,.26,.42,.26);
 for(let j=0;j<12;j++){
  const a=j*PI/6;
  b.box(0xb19c87,x+2.36*sin(a),y+.41,z+2.36*cos(a),.81,1.11,.72,0,a);
  if(j%2===0)b.box(0x322c35,x+2.47*sin(a),y-1.91,z+2.47*cos(a),.39,1.73,.15,0,a);
 }
}
function siege(ctx){
 const {batch,world,animate,unlit}=ctx,land=batch();
 for(const s of sides){
  tower(land,12.51*s,-32,4.2,0x524355);
  land.box(0x898182,s*18,-6.51,-34,11,16,4.91);
  for(let j=0;j<9;j++)land.box(0xb39980,s*(13+j*1.46),1.91,-34,.91,1.28,4.91);
 }
 land.box(0x336375,0,-8.81,-14,112,.38,81);
 put(world,land,'keep');
 const fire=batch(),shell=batch();
 shell.solid(orb,0x5c352b,0,0,0,.61,.61,.61);
 for(let j=0;j<8;j++)fire.solid(rock,j%2?gold:orange,sin(j*4.2)*.42,.47*cos(j*5),.46*sin(j*6),.38,.49,.42);
 const shot=put(world,shell,'trebuchet-shot');put(shot,fire,'burning-pitch',unlit);
 animate.push(t=>{
  const u=mod(t,5)/2.26;
  shot.visible=u<1;shot.rotation.set(4*t,t,-t*3);
  shot.position.set(-19+28*u,2.31+23*u*(1-u)-2.81*u,-31+7*u);
 });
 for(let i=0;i<10;i++){
  const rock=batch();rock.box(i%2?0x8f817b:0xa89585,0,0,0,.53,.55,.47);
  const debris=put(world,rock,'siege-rubble');
  animate.push(t=>{
   const u=mod(t-2.26,5);
   debris.visible=u<2;
   debris.position.set(9+u*3.4*cos(i*4.3),-.51+u*(3.81+sin(i))-5*u*u,-24+u*3*sin(i*3.67));
   debris.rotation.set(u*3,u*i,u*5);
  });
 }
}
function battlement(ctx){
 const {b,p,light,batch,frame,far,stripe,animate,unlit}=ctx,c=far?0xb92429:0x197b9c;
 b.box(p.deck,0,-.25,0,13,.5,4.26);
 b.box(p.line,0,-6.32,0,13,12.11,3.91);
 for(let j=-2;j<=2;j++)stripe(b,0x634e43,0,.005,j*.92,12.98,.031);
 for(let j=-4;j<=4;j++)stripe(b,0x634e43,j*1.43,.006,0,.026,4.11);
 for(const s of sides){
  tower(b,s*9.32,0,2.21,c);
  b.box(wood,s*6.89,1.58,1.79,.19,3.32,.21);
  light.solid(rock,orange,s*6.89,2.89,1.79,.32,.41,.32);
  const flag=batch();
  flag.box(c,0,-1.46,0,1.51,2.97,.1);
  flag.box(gold,0,-1.46,.081,.97,.16,.07);
  flag.box(gold,0,-1.46,.081,.16,1.57,.07);
  const banner=put(frame,flag,'heraldry');banner.position.set(s*9.32,1.71,2.61);
  animate.push(t=>banner.rotation.x=.18*sin(t*3.17+s)-.21);
  particles(ctx,frame,'brazier',[gold,orange,white],17,(mark,i,t)=>{
   const u=mod(i*.618+1.41*t,1),r=(1-u)*.17;
   mark(s*6.89+.18*sin(i)+u*.36,2.97+u*.89,1.97,r,r*2,r);
  });
 }
 for(let i=-4;i<=4;i++){
  const masonry=batch(),x=i*1.44;
  for(let j=0;j<8;j++)masonry.box([0xb9a48e,0x998475,0xa79380][(i+j+6)%3],0,-.67-j*.84,0,1.409,.81,.45);
  masonry.box(0xc1aa92,0,.17,0,.91,.78,.61);
  const block=put(frame,masonry,'crumbling-wall');
  animate.push((t,g)=>{
   const u=smooth(loss(g,far),.044*abs(i),.97)*(i%3===0?.21:1);
   block.position.set(x+u*sin(i)*1.37,-7*u*u,2.08+u*(1.41+.91*cos(i)));
   block.rotation.set(-1.41*u,.8*u,.64*u*cos(i));
  });
 }
 // Hinge faces into the moat. Counter-chains run down from the gate,
 // entirely below the battlement and the player's line of fire.
 const dir=far?1:-1,bridge=batch();
 for(let j=0;j<12;j++)bridge.box(j%2?0x824a2b:0xa76a38,0,0,dir*(j+.5)*.56,4.71,.29,.54);
 for(const s of sides)bridge.box(ink,s*2.06,.13,dir*3.36,.21,.14,6.69);
 const drawbridge=put(frame,bridge,'drawbridge');
 drawbridge.position.set(0,-4.11,dir*2.31);
 b.box(ink,0,-3.91,dir*2.34,4.76,4.61,.21);
 b.solid(tube,ink,0,-2.59,dir*2.34,2.36,.19,2.36,front);
 for(let j=-4;j<=4;j++)b.box(wood,j*.49,-2.97,2.49*dir,.15,4.46-.13*j*j,.19);
 b.box(wood,0,-2.49,2.49*dir,4.63,.21,.24);
 for(let j=-4;j<=4;j++)b.box(0xd4b587,2.58*sin(j*.35),-2.94+2.39*cos(j*.35),2.53*dir,.84,.44,.35,-j*.35);
 for(const s of sides){
  const chain=batch();
  chain.box(ink,0,.5,0,.078,1,.078);
  const rope=put(frame,chain,'chain');rope.position.set(2.11*s,-.91,2.31*dir);
  animate.push((t,g)=>{
   const a=(.082+.62*(.5+.5*sin(t*.84)))*(1-loss(g,far));
   drawbridge.rotation.x=-dir*a;
   const y=6.52*sin(a)-3.2,z=6.52*cos(a)*dir;
   rope.scale.y=Math.hypot(y,z);rope.rotation.x=Math.atan2(z,y);
  });
 }
}
