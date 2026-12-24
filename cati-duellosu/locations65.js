import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,flint,ball,tube,tip,rot,front,along,noise,lost,won,broken,node,put,beam,rod,alloy,paint,leather,visor,screen,masonry,drift,repeat} from './landscape65.js';
import {adventure,highway} from './toros65.js';
const {sin,cos,abs,max,min}=Math;
const sand=0xd49b60,wood=0x673426,plank=0xb46e42,rose=0xff7199,ice=0x89e9fc,neon=0xff2d9c;
export const themes65=[
 [0x6d455b,ink,0xffbb56,white,ink,0xffe4e4,0xffb975,0xff6274],
 [sand,wood,gold,0xffeac1,0x74462f,0xffedd2,0xffd597,0x7dd3ff],
 [plank,wood,rose,white,0x57212b,0xffedf4,0xffdfae,0xff859d],
 [0xb8804d,wood,0x84f9c6,white,0x463226,0xe2fff9,0xffeda9,0x61ffc8],
 [0xbeeeff,0x467ca6,cyan,white,0x215083,0xe0faff,0xfff6e0,0x6acfff],
 [0x392d41,ink,0xff771d,0xffcdc0,0x271727,0xccc3ee,0xff9854,0xff5523],
 [0xcbad94,0x6c4140,cyan,white,ink,0xffc3a2,0xffd297,0xff7541],
 [0x395182,ink,rose,white,0x241949,0xbdceff,0xffdae2,0xff34aa],
 [0x433464,ink,cyan,0xe8c4ff,0x20163c,0xc5c3ff,0xffbde9,0x21ffff],
 [plank,wood,gold,0xffdd9a,wood,0xffe2bb,0xffbb67,0xff8151],
 [0x53657b,ink,red,white,0x172139,0xe0f2ff,0xffdfa3,0x45ccff]
].map(([deck,line,trim,fill,frame,sky,sun,rim])=>({deck,line,trim,fill,frame,sky,sun,rim}));
export function motion65(map,t){
 const shake=map===37||map===41?(.5+.5*cos((t-4)*1.21))**12:0;
 const [rise,sway,bank]=[
  [.023*sin(15*t),.31*sin(.7*t),.009*cos(t)],[.076*shake*sin(18*t),.09*shake,.008*shake],
  [0,.079*sin(.38*t),0],[.22*sin(1.83*t),.8*cos(1.37*t),.047*cos(1.37*t)],
  [.19*sin(1.63*t),.32*cos(.78*t),.017*sin(1.57*t)],[.083*sin(1.6*t),.13*shake,.018*shake],
  [.43*sin(.55*t),.22*cos(.67*t),.016*sin(t)],[2.5*sin(.31*t),2.3*cos(.31*t),.021*sin(.62*t)],
  [4.76*sin(.387*t),0,0],[.081*sin(9*t),.44*sin(.81*t),.011*sin(4*t)],
  [.035*sin(12*t),.43*sin(1.51*t),.014*sin(1.51*t)]
 ][map-36];
 return {rise,sway,bank,quake:shake,tunnel:0};
}
export function location65(ctx){
 const {group,world,map,dist,reduced,batch,unlit,low}=ctx,animate=[],env={...ctx,animate};
 const [land,base]=[[coast,coupe],[desert,temple],[garden,temple],[falls,bridge],[pack,slab],[eruption,slab],[outpost,habitat],[park,gondola],[strip,lift],[highway,coach],[highway,adventure]][map-36];
 land(env);
 for(const far of [false,true]){
  const frame=node(group,far?'far-deck':'near-deck',0,0,far?-dist:0),b=batch(),light=batch();
  base({...env,far,frame,b,light,accent:far?0xe83032:0x139bc7});
  const shell=put(frame,b,'structure',low?undefined:map===36?paint:[37,40,41].includes(map)?masonry:undefined);
  shell.receiveShadow=true;
  const lights=put(frame,light,'running-lights',unlit);
  if(map!==46)animate.push((t,g)=>{
   const f=lost(g,far),v=won(g,far),d=far?1:-1;
   shell.rotation.z=lights.rotation.z=d*f*([36,45].includes(map)?.039:.016);
   shell.position.y=lights.position.y=-.21*f;
   lights.scale.z=1+.054*v;
  });
 }
 ctx.animate.push((time,g={})=>{
  const still=reduced?.matches,t=still?0:time,{rise,bank,sway}=motion65(map,t);
  world.position.set(still?0:-sway,still?0:-rise,0);world.rotation.z=still?0:bank;
  for(const fn of animate)fn(t,g);
 });
}
function sea(ctx,y,color){
 const {world,batch,unlit}=ctx,b=batch();
 b.quad(color,[-110,0,-96],[-110,0,30],[110,0,30],[110,0,-96]);
 put(world,b,'sea65',unlit).position.y=y;
 drift(ctx,world,'ripples',[0xafdfe2,0x7ac1d7,0xffe0bc],210,(mark,i,t)=>{
  const w=.05+.52*(.5+.5*cos(i*2+t*2));
  mark(79*noise(i)-40,y+.024,-63*noise(i+730),w,.013);
 });
}
function coast(ctx){
 const {batch,world,animate}=ctx;
 sea(ctx,-4.75,0x387898);highway(ctx);
 const sails=batch();
 for(let i=0;i<4;i++){
  const x=11*i-15;
  sails.box(white,x,-4.41,0,3.16,.59,1.43);
  sails.box(ink,x,-1.23,0,.08,6.43,.08);
  sails.tri(i%2?white:0xff8841,[x,-3.8,0],[x+2.1,-3.8,0],[x,1.99,0]);
  sails.tri(white,[x-1.65,-3.8,0],[x-.17,-3.8,0],[x-.17,.92,0]);
 }
 const fleet=put(world,sails,'regatta');
 animate.push(t=>fleet.position.set(5*sin(.17*t),.15*sin(2*t),-46));
}
function wheels(ctx,x,r,z,color,stage=false){
 const {frame,batch,animate,far}=ctx,b=batch();
 const rim=new T.TorusGeometry(r*.88,r*.122,6,24);
 b.solid(rim,stage?wood:rubber,0,0,0,1,1,stage?.78:2.19);
 if(!stage)b.solid(tube,ink,0,0,0,.781*r,.35,.781*r,front);
 for(const d of sides){
  for(let i=0;i<6;i++)b.box(color,0,0,d*(stage?.031:.189),.074,1.59*r,.059,i*pi/6);
  b.solid(tube,stage?wood:silver,0,0,.18*d,.205,.17,.205,front);
 }
 rim.dispose();
 const o=put(frame,b,'spoked-wheel',stage?undefined:alloy);
 animate.push((t,g)=>{
  const damage=broken(g,far)&(x<0?1:2),f=lost(g,far);
  o.position.set(x,-(stage?4.4:3.05)+r*(damage?.66:1),z+Math.sign(z)*f*.69);
  o.rotation.z=-t*(stage?11:25)/r;o.rotation.x=.92*f;
  o.scale.y=damage?.71:1;
 });
}
function coupe(ctx){
 const {b,frame,far,hull,light,animate}=ctx,c=far?0xe82b28:0x1475c5;
 hull(b,[c,c,c,ink,rubber],[[-6,-1.591,1.78,.43],[-5.36,-1.656,2.299,.763],[-3.89,-1.729,2.352,.856],[2.4,-1.763,2.22,.77],[4.67,-1.881,2.299,.643],[6.22,-2.042,1.92,.354]]);
 hull(b,[c,0x386483,0x143056,ink,ink],[[-4.73,-.948,2.13,.02],[-2.45,-.532,1.762,.527],[.91,-.531,1.722,.526],[3.47,-1.123,2.084,.066]]);
 for(const d of sides){
  b.box(c,-1.86,-.56,d*1.91,.23,1.37,.19,.197,0,-d*.39);
  b.box(c,2.14,-.599,d*1.906,2.87,.121,.174,-.422,-d*.118);
  b.box(ink,0,-2.368,2.27*d,6.52,.189,.18);
  for(const x of [-3.983,3.96])wheels(ctx,x,1.012,2.184*d,silver);
  light.box(white,5.414,-1.656,d*2.087,1.148,.144,.176,-.218,d*.238);
  light.box(red,-5.47,-1.136,2.198*d,.842,.164,.21,.44,-d*.208);
  b.box(ink,-5.28,-.764,d*1.37,.137,.77,.13);
  b.box(white,-.68,-1.525,d*2.275,3.54,.188,.06,.19);
  b.box(ink,-2.01,-1.871,d*2.34,.841,.576,.111,.282);
 }
 b.box(ink,-5.38,-.376,0,.794,.146,4.72);
 b.box(ink,0,-.08,0,12.3,.153,3.98);
 for(let i=-1;i<=1;i++)b.box(i?c:white,0,0,i*.574,12.29,.012,i?.714:.2);
 drift(ctx,frame,'tyre-smoke',[silver,0x9ba1bc],21,(mark,i,t,g)=>{
  const u=mod(t*2+noise(i),1),r=.13+u*(broken(g,far)?1.18:.26);
  mark(-4-u*6,-2.9+u,2.62,r,r);
 },true);
}

function sandSquall(ctx,redDust=false){
 const {world}=ctx,colors=redDust?[0xf0835b,0xb0422e,0xe76128]:[0xffcc85,0xf3bf77,0xffdfa3];
 drift(ctx,world,'dust-front',colors,32,(mark,i,t)=>{
  const u=mod(i*.69+t*.17,1),r=2+5*(.5+.5*sin(.67*t));
  mark(95*u-49,-3+noise(i)*10,-31-i%12,1.65*r,r*.89,2);
 },true);
 drift(ctx,world,'windblown-grit',colors,160,(mark,i,t)=>{
  const x=mod(t*(14+noise(i)*17)+noise(i+55)*66,66)-33;
  mark(x,noise(i+29)*13-4+.6*sin(i+t*4),-27-i%8,.119,.016,.022);
 });
}
function desert(ctx){
 const {world,batch}=ctx,b=batch();
 b.box(sand,0,-7,-19,145,.94,90);
 for(let j=0;j<61;j++){
  const x=77*noise(j)-38,z=8-noise(j+74)*56;
  b.solid(flint,j%2?0xdbac73:0xe1b57f,x,-6.63,z,6+3*noise(j+25),.37+noise(j+6)*.83,3.43);
 }
 for(const d of sides)for(let i=0;i<7;i++){
  const x=d*(14+2.78*i),z=-29-2.53*i;
  b.box(0x976440,x,-4.91,z,3.39,3.14,7.18);
  b.box(0xe7b675,x,-3.31,z,3.55,.37,7.45);
  b.solid(tube,0xb47540,x,-2.54,z,.71,.98+noise(i)*2,.71);
 }
 for(const [x,z,h] of [[-16,-54,15],[15,-63,21],[37,-69,13]]){
  const peak=[x,h-6,z];
  for(let i=0;i<4;i++){
   const corner=j=>[x+h*.99*cos(pi*j*.5+.23),-6.71,z+h*.99*sin(pi*j*.5+.23)];
   b.tri(i%2?0xc38753:0xe5b676,corner(i+1),corner(i),peak);
   if(h>15)b.tri(gold,...[corner(i+1),corner(i)].map(u=>u.map((v,k)=>peak[k]+.09*(v-peak[k]))),peak);
  }
 }
 for(let j=0;j<74;j++){
  const u=2*noise(j+38);
  b.solid(flint,j%3?0xbf854e:0xe5b786,75*noise(j)-37,-6+u*.4,-40*noise(j+113),u,.78*u,u);
 }
 put(world,b,'giza-necropolis',masonry);sandSquall(ctx);
}
function blossom(ctx,x,y,z){
 const {world,batch}=ctx,b=batch();
 rod(b,0x402734,[x,y-6,z],[x-.73,y-1,z],.369);
 for(let i=0;i<9;i++){
  const x1=x+sin(i*2.43)*3.1,y1=y+2*noise(i),z1=z+cos(2.43*i)*2;
  rod(b,0x422734,[x-.73,y-2.42,z],[x1,y1,z1],.116);
  for(let j=0;j<4;j++)b.solid(flint,[0xbd5074,0xef7598,0xffabc0,0xffd1d9][j],x1+sin(i+j)*.71,y1+j*.36,z1,1.69-j*.167,.86,1.69);
 }
 put(world,b,'cherry-tree');
}
function garden(ctx){
 const {world,batch}=ctx,b=batch();
 for(const d of sides){
  blossom(ctx,d*11,3,-32);blossom(ctx,d*22,1,-41);
  b.box(0xb32619,d*5,-1,-46,.76,13,.76);
  b.box(ink,d*5,-4,-46,.849,5,.849);
  b.box(ink,d*4.87,6.69,-46,7,1,1.51,d*.119);
 }
 b.box(0xd73722,0,5.64,-46,15,1.04,1.61);
 b.box(0xb22312,0,3.94,-46,14,.39,1.076);
 b.box(ink,0,6.41,-46,12,.56,1.77);
 b.box(gold,0,4.76,-45.59,1.314,1.8,.24);
 sea(ctx,-7.65,0x386675);
 for(let j=0;j<44;j++){
  const x=58*noise(j)-29,z=-32-noise(j+13)*14;
  b.solid(flint,j%2?0x4f5459:0x5c6266,x,-6,z,4.95,3.23,4.45);
  b.solid(flint,j%2?0x385747:0x628157,x,-4.21,z,3.72,2.71,3.44);
 }
 for(const d of sides){
  b.box(0x521d1b,d*7.4,-3.84,-28,5.11,.42,4.7);
  for(let j=-4;j<=4;j++){
   b.box(0xcc3419,d*7.4+.53*j,-3.17,-25.73,.144,1.55,.14);
  }
  b.box(red,d*7.4,-2.41,-25.73,5.21,.16,.21);
 }
 put(world,b,'torii');
 drift(ctx,world,'sakura',[0xffc7d7,rose,0xffeff5],282,(mark,i,t)=>{
  const u=mod(noise(i)+t*(.085+.093*noise(i+7)),1);
  mark(mod(i*4.63+t*1.6,53)-26+sin(i+t*2),11-u*19,-27-i%13,.081,.025+.035*abs(sin(t*4+i)),.073*sin(t*3+i));
 });
}
function pagoda(b){
 for(let j=0;j<3;j++){
  const h=2*j,r=(2.69-j*.37),w=1.51-j*.22;
  b.box(wood,0,h+.849,0,2*w,1.771,2*w);
  b.box(0xe99e5d,0,h+.9,0,w*2+.06,1.265,w*2+.06);
  for(let k=-3;k<=3;k++)b.box(0x6a1821,k*w/3,h+.82,0,.091,1.61,w*2+.126);
  b.box(0xbf3925,0,h+1.511,0,2.34*w,.27,2.34*w);
  for(const d of sides){
   b.box(ink,d*r*.39,h+1.929,0,.819*r,.231,1.768*r,-d*.26);
   b.box(0x294452,d*r*.837,h+1.779,0,.34*r,.219,1.92*r,d*.23);
   b.box(gold,d*r*.964,h+1.957,0,.053,.149,1.94*r);
   b.box(red,d*r*.72,h+1.35,.838*r,.343,.613,.343);
  }
 }
 b.solid(tip,gold,0,6.97,0,.29,2.21,.29);
}
function temple(ctx){
 const {b,frame,map,batch,light,animate,far}=ctx,japan=map===38;
 for(let j=-6;j<=6;j++){
  b.box(japan?plank:j%2?sand:0xe0ae72,j,-.327,0,.988,.653,4.29);
  for(const d of sides){
   b.box(japan?0xc72b19:0x14585b,j,-.477,d*2.15,.994,.21,.038);
   light.box(gold,j,-.474,d*2.18,.18,.17,.022,.77);
  }
 }
 for(const d of sides){
  b.box(japan?wood:0xad7446,d*4.73,-4,0,1.09,7,3.73);
  const pillar=batch(),rubble=batch();
  if(japan)pagoda(pillar);
  else{
   for(let j=0;j<7;j++){
    pillar.solid(tube,j%2?0xe7b780:sand,0,j*.928+.459,0,.842,.923,.841);
    pillar.solid(tube,j===5?0x206870:0xb48249,0,j*.928+.833,0,.853,.124,.853);
   }
   for(let i=0;i<4;i++)pillar.solid(tube,i%2?gold:0x206870,0,6.498+i*.199,0,.922+i*.101,.2,.922+i*.101);
   pillar.box(sand,0,7.338,0,2.63,.38,2.63);
  }
  const o=put(frame,pillar,japan?'pagoda':'lotus-column',japan?undefined:masonry);
  for(let j=0;j<18;j++)rubble.box(japan?wood:sand,3*noise(j)-1.5,noise(j+21)*3,noise(j+92)*2,japan?1.67:.47,.24,.31,j*.73,j*.31);
  const dust=put(frame,rubble,'falling-debris'),x=d*(japan?8.64:7.558);
  b.box(japan?wood:sand,x,-4.12,far?-3.4:3.4,3.53,8.25,3.65);
  b.box(japan?0x692820:sand,x,-.36,far?-3.4:3.4,4.26,.693,4.48);
  for(let j=0;j<9;j++){
   b.box(japan?0x7c2821:0xc69059,x,-.56-j*.78,far?-3.4:3.4,3.68,.14,3.72);
  }
  for(const z of [-1.68,1.68]){
   beam(b,japan?wood:0xb8834b,[4.75*d,-.48,z],[4.75*d,-8.46,z],.41);
   beam(b,japan?red:sand,[4.75*d,-3.21,z],[d*2.41,-.69,z],.231);
  }
  animate.push((t,g)=>{
   const hit=broken(g,far)&(d<0?1:2),impact=g.detonated;
   const age=hit&&impact&&Math.sign(impact.x)===d&&abs(impact.z-frame.position.z)<3?(g.t??0)-impact.time:2;
   const timer=japan?0:smooth(t,4+(far?0:10)+(d+1)*2,5.9+(far?0:10)+(d+1)*2);
   const u=max(timer,hit?smooth(age,0,1.15):0,lost(g,far));
   o.position.set(x,-3*u*u,far?-3.4:3.4);
   o.rotation.z=-d*1.42*u*u;
   dust.visible=u>0&&u<1;
   dust.position.set(x+d*u*3,1+3*u-8*u*u,o.position.z);
   dust.rotation.x=4*u;
  });
 }
}
function falls(ctx){
 const {world,batch,unlit}=ctx,b=batch(),foam=batch();sea(ctx,-9,0x27868d);
 for(const d of sides)for(let j=0;j<18;j++){
  const x=d*(9+noise(j)*17),y=1+5*noise(j+16),z=-36-noise(j+10)*8;
  b.solid(flint,j%2?0x29554c:0x274949,x,y-9,z,3.7,10,3.13);
  for(let k=0;k<4;k++)b.solid(flint,[0x09483a,0x176b40,0x468345,0x6aab47][k],x+.53*k,y+.39*k,z,2.37,1.52,2.12);
 }
 for(let j=-18;j<=18;j++){
  const h=4+.33*cos(j*2);
  b.box(j%3?0x55b6c7:0x76d3e3,j*.592,h-7,-43+sin(j)*.46,.739,14,1.74);
  foam.solid(flint,white,j*.592,h-.13,-42.5,.57,.358,.999);
  foam.solid(flint,ice,j*.592,-8,-41.3,1.46,1.74,1.63);
 }
 put(world,b,'rainforest');put(world,foam,'whitewater',unlit);
 drift(ctx,world,'cataract',[0xd6ffff,white,ice],187,(mark,i,t)=>{
  const u=mod(noise(i)+t*.654,1);
  mark(noise(i+7)*20-10,3.74-14*u*u,-41+u*1.33,.066+noise(i+11)*.056,.16+u*.89);
 });
 drift(ctx,world,'water-mist',[0xd3ffff,0xc7edf1],35,(mark,i,t)=>mark(26*noise(i)-13,-7+3*sin(i+t),-31+sin(i*8),4.7,3),true);
}
function bridge(ctx){
 const {frame,b,animate,batch,far}=ctx;
 for(const d of sides){
  b.solid(flint,0x2c5141,d*14,-4,0,5.1,7.25,5.36);
  for(let i=0;i<11;i++)b.solid(flint,i%2?0x49804b:0x225d3f,d*(11+noise(i)*6),.91+noise(i+1)*1.87,3.68*sin(i),1.81,1.431,1.44);
  for(const z of [-2.11,2.11]){
   b.box(wood,d*11.88,1.76,z,.39,4.84,.38);
   for(let j=0;j<5;j++)b.box(0xcc994d,d*11.88,2.61+.126*j,z,.48,.079,.491);
  }
 }
 for(let j=-15;j<=15;j++)b.box(j%2?plank:0xc68a47,j*.445,-.097,0,.422,.19,4.2+sin(j)*.23,0,.016*sin(j));
 for(const d of sides){
  const rope=batch();
  for(let j=-21;j<=21;j++){
   const x=.58*j,h=.022*x*x;
   for(const dy of [-.375,.239]){
    beam(rope,0x593325,[x,h+dy,0],[x+.58,.022*(x+.58)**2+dy,0],.089);
   }
   if(j%2===0)rope.box(0xac783d,x,h-.069,0,.056,.75,.056);
   if(abs(x)>7)rope.box(plank,x,h-.107,-d*2.22,.494,.19,4.43);
  }
  const o=put(frame,rope,'suspension-rope');
  animate.push((t,g)=>{
   const f=lost(g,far);
   o.position.set(0,-.424-f*.96+.094*sin(t*2+d),d*2.22+.373*sin(t*1.37));
   o.rotation.x=.093*sin(t*1.37)+d*f*.56;
  });
 }
}

function pack(ctx){
 const {world,batch,animate}=ctx;
 sea(ctx,-1.5,0x276a93);
 const iceField=batch();
 for(let i=0;i<87;i++){
  const x=noise(i)*69-34,z=6-noise(i+16)*43;
  if(abs(x)<8&&(abs(z)<4||abs(z+22)<4))continue;
  iceField.solid(flint,0x8cd2ed,x,-1.59,z,1.94,.394,1.43);
  iceField.solid(flint,white,x,-1.369,z,1.721,.217,1.293);
 }
 put(world,iceField,'sea-ice');
 for(let j=0;j<6;j++){
  const b=batch();
  for(let k=0;k<6;k++){
   const h=.7+noise(j*14+k)*4,x=k*1.12-3;
   b.solid(flint,0x4ca5cc,x,-.729,0,2,h,1.97);
   b.solid(flint,j%2?0x91def5:0xc1efff,x,.045,0,1.77,h*.95,1.61);
   b.solid(flint,white,x,.29+h*.407,0,1.33,h*.55,1.22);
  }
  const o=put(world,b,'iceberg');
  animate.push(t=>{
   o.position.set(j*11-28+2*cos(t*.2+j),-.39+.279*sin(t+j),-29-j%3*7);
   o.rotation.z=.094*sin(t*.44+j);
  });
 }
 drift(ctx,world,'spindrift',[white,ice],148,(mark,i,t)=>mark(mod(noise(i)*39-t*4,39)-19,mod(i*2.77-t*2,17)-6,-29-i%8,.043,.046,.033));
}
function eruption(ctx){
 const {world,batch,animate,unlit}=ctx,lava=batch(),rocks=batch();
 lava.box(0xf35017,0,-3.338,-19,110,.32,74);
 for(let j=0;j<194;j++){
  const x=noise(j)*70-35,z=7-noise(j+314)*49;
  lava.solid(flint,j%3?0xff8e10:0xffd832,x,-3.164,z,2,.09,1.132);
  if(abs(x)>9)rocks.solid(flint,j%2?0x4f2837:0x301a2a,x,-3.34,z,2.33,noise(j+15)*4.62,2.54);
 }
 for(let i=-12;i<=12;i++){
  const x=i*3.81,z=-38+cos(i)*3,h=1.64+noise(i)*6.41;
  rocks.solid(flint,i%2?0x502835:0x412239,x,-3.16,z,4.21,h,4.72);
  lava.solid(flint,0xff6a22,x,-3.17,z+.36,3.95,h*.82,4.99);
 }
 put(world,lava,'molten-river',unlit);put(world,rocks,'basalt');
 for(let j=0;j<7;j++){
  const rock=batch(),glow=batch(),x=8.6*(j%2?-1:1);
  rock.solid(flint,0x5c2f35,0,0,0,.731,.63,.612);
  for(let i=0;i<4;i++)glow.solid(flint,i%2?gold:0xff521a,.21*sin(i),-.27*i,.19*cos(i),.392,.642,.46);
  const o=node(world,'lava-bomb');put(o,rock,'cinder');put(o,glow,'magma',unlit);
  animate.push(t=>{
   const u=mod(j*.327+t*.27,1);
   o.position.set(x+5*sin(j+u*2),-4+u*(1-u)*43,-29-j);
   o.rotation.z=(u-.5)*4;
  });
 }
 drift(ctx,world,'embers',[0xffcc59,0xff731b,0xf84d1e],199,(mark,i,t)=>{
  const a=mod(i*.611+t*.343,1);
  mark(noise(i)*38-19+sin(t+i),9*a-3,-29+sin(i),.021,.069,.021);
 });
}
function slab(ctx){
 const {frame,b,light,batch,animate,map,far}=ctx,frozen=map===40;
 for(let j=-7;j<=7;j++){
  const x=j*.853;
  b.box(frozen?0xace4f2:0x421f2a,x,-.553,0,.876,1.06,3.78);
  b.box(frozen?0xf1ffff:0x423743,x,-.143,0,.842,.281,3.931,0,.015*sin(j));
  for(const d of sides){
   const z=d*(2.03+.14*cos(j));
   b.solid(flint,frozen?ice:0x59202a,x,-.81,z,.779,.79,.736);
   light.box(frozen?cyan:0xff7414,x,-.748,z,.88,.761,.126);
   light.box(frozen?0x62bedf:0xff6621,x+.404,-.013,d*1.228,.046,.021,1.51,0,.06*sin(j));
  }
 }
 for(const d of sides){
  const shard=batch();
  for(let j=-4;j<=4;j++)shard.solid(flint,frozen?(j%2?0x94deef:white):j%2?0x742936:0x3e2931,.14*sin(j),-.63,.51*j,.783,.739,.573);
  const o=put(frame,shard,frozen?'splitting-floe':'melting-edge');
  animate.push((t,g)=>{
   const f=max(lost(g,far),broken(g,far)&(d<0?1:2)?1:0,smooth(t,3+(d+1)*3,8+(d+1)*3));
   o.position.set(d*(6.38+f*(frozen?3:.81)),(frozen?-.51:-2.38)*f+.093*cos(t*3),f*.99*sin(.76*t));
   o.rotation.z=-d*f*(frozen?.19:1.2);o.rotation.y=.33*f;
   o.scale.y=frozen?1:1-.68*f;
  });
 }
 const cracks=batch();
 for(let j=-10;j<=10;j++){
  let x=j*.538;
  for(let k=0;k<5;k++){
   const nx=x+.31*sin(j+k);
   beam(cracks,frozen?0x3177a3:0xffc14f,[x,.012,k*.74-1.84],[nx,.012,(k+1)*.74-1.84],.028);
   x=nx;
  }
 }
 const lines=put(frame,cracks,'fracture',ctx.unlit);
 animate.push((t,g)=>lines.scale.z=.1+.89*max(smooth(t,1,11),lost(g,far)));
}
function outpost(ctx){
 const {world,batch,animate,unlit}=ctx,b=batch(),light=batch();sandSquall(ctx,true);
 const regolith=batch();
 regolith.box(0xaf482e,0,-6.45,-15,100,.65,83);
 put(world,regolith,'regolith',unlit);
 for(let i=0;i<149;i++){
  const x=noise(i)*59-29,z=8-noise(i+256)*53;
  b.solid(flint,i%2?0xbf6236:0x943925,x,-6.14,z,2.61,noise(i+11)*.57,.928);
 }
 for(const d of sides){
  b.solid(tube,silver,d*4.91,-4.39,-37,1.21,13.11,1.21,along);
  for(let j=0;j<7;j++)b.solid(tube,0x6c3f36,d*j*1.37,-4.39,-37,1.32,.23,1.32,along);
 }
 for(const d of sides){
  b.solid(ball,0x948287,d*13,-5,-39,7,6,6);
  b.solid(tube,0xc6a695,d*13,-4,-39,7.34,3.84,7.34);
  b.solid(tube,ink,d*13,-1.63,-39,6.83,.98,6.83);
  light.solid(tube,cyan,d*13,-1.51,-39,6.87,.132,6.87);
  for(let i=0;i<4;i++)b.box(silver,d*13,-2.49,-39,14.03,.14,.16,0,i*pi*.25);
  b.box(steel,d*6.21,-1,-42,.316,11,.316);
  const dish=batch();
  dish.solid(tip,white,0,.36,0,1.85,.873,1.85,rot(pi,0,0));
  dish.box(ink,0,.875,0,.11,1.72,.11);
  const o=put(world,dish,'telemetry');o.position.set(d*6.21,4.41,-42);
  animate.push(t=>o.rotation.set(.53,.51*t,.43));
 }
 put(world,b,'martian-base');put(world,light,'airlock',unlit);
 for(let j=0;j<9;j++){
  const rock=batch();rock.solid(flint,0x9b5033,0,0,0,.701,.502,.563);
  const o=put(world,rock,'low-gravity-rock');
  animate.push(t=>{
   const u=mod(t*.092+j*.623,1);
   o.position.set(j*3.2-14+u*2,-6+u*(1-u)*43,-31);
   o.rotation.set(t*.33,j,t*.36);
  });
 }
}
function habitat(ctx){
 const {b,light,batch,animate,frame,far,accent}=ctx;
 b.box(white,0,-1.5,0,13,3,4.13);
 for(const d of sides){
  b.solid(tube,steel,4.11*d,-4.65,0,1.23,3.31,1.23);
  for(let i=0;i<5;i++)b.solid(tube,i%2?ink:gold,4.11*d,-3.23-i*.65,0,1.35,.27,1.35);
 }
 b.box(ink,0,-1.46,0,13.04,1.092,4.16);
 for(let j=-6;j<=6;j++){
  b.box(steel,j,-1.5,0,.092,3.014,4.23);
  light.box(cyan,j,-1.44,0,.681,.077,4.211);
 }
 for(const d of sides){
  b.box(accent,0,-.318,2.079*d,13,.244,.086);
  const panel=batch();
  panel.box(0x134174,0,0,0,3.81,.096,4.33);
  for(let j=-4;j<=4;j++)panel.box(silver,j*.452,0,0,.036,.123,4.33);
  for(let j=-4;j<=4;j++)panel.box(silver,0,0,j*.51,3.81,.124,.038);
  const o=put(frame,panel,'solar-array',visor);
  animate.push((t,g)=>{
   const f=lost(g,far);
   o.position.set(d*(8.41+f*1.6),-1+f*1.32,-f*.84);
   o.rotation.set(.23*sin(.56*t)+2*f,f,.47*f);
  });
 }
}
function midway(ctx,vegas=false){
 const {world,batch,unlit}=ctx,b=batch(),lamp=batch();
 const floor=batch();
 floor.box(0x231d3c,0,-16.42,-21,120,1,90);
 put(world,floor,'plaza',unlit);
 for(const d of sides)for(let j=0;j<12;j++){
  const x=d*(4.83+j*2.63),z=-24-4.1*sin(j),y=-9-4.1*noise(j),c=[neon,cyan,gold][j%3];
  b.box(0x30204e,x,y-4.3,z,3.43,8.6,4.7);
  lamp.box(c,x,y,z,3.48,.24,4.78);
  if(!vegas){
   b.solid(tip,j%2?0xb5285e:0x0f83ad,x,y+1.42,z,2.94,3.13,2.94);
   lamp.solid(ball,gold,x,y+3.09,z,.24,.24,.24);
  }
  for(let i=0;i<4;i++)lamp.box(i%2?gold:c,x,y-1-i*.83,z,2.76,.252,4.74);
 }
 put(world,b,'midway');put(world,lamp,'street-lights',unlit);
}
function park(ctx){
 midway(ctx);
 const {world,batch,animate,unlit}=ctx;
 for(const d of sides){
  const stand=batch(),rim=batch(),lamps=batch(),bucket=batch();
  const x=d*10.3,y=d*1.84,z=-41+d*4,r=8.1,c=d>0?neon:cyan;
  for(const s of sides)beam(stand,silver,[x+s*5,y-13,z],[x,y,z],.422);
  put(world,stand,'wheel-supports');
  const hub=node(world,'ferris-wheel',x,y,z+.37);
  const point=(a,r,z)=>[r*cos(a),r*sin(a),z];
  for(let i=0;i<36;i++){
   const a=i*pi/18;
   for(const q of [r,r-.64]){
    beam(rim,silver,point(a,q,0),point(a+pi/18,q,0),.148);
    beam(lamps,q===r?c:gold,point(a,q,.099),point(a+pi/18,q,.099),.109);
   }
   beam(rim,white,point(a,r,0),point(a+pi/18,r-.64,0),.072);
   if(i%2===0){
    beam(rim,silver,[0,0,0],point(a,r-.64,0),.067);
    beam(lamps,i%4?white:c,point(a,1.82,.081),point(a,5.93,.081),.051);
   }
  }
  rim.solid(tube,ink,0,0,0,1.27,.66,1.27,front);
  lamps.solid(tube,gold,0,0,.36,1.09,.071,1.09,front);
  put(hub,rim,'spokes');put(hub,lamps,'marquee',unlit);
  bucket.box(c,0,-.72,0,1.46,.61,1.46);bucket.box(ink,0,-.14,0,1.29,.57,1.25);
  bucket.box(white,0,.18,0,1.49,.13,1.44);
  const cabin=bucket.mesh();
  for(let i=0;i<12;i++){
   const o=cabin.clone();hub.add(o);
   o.position.set(...point(pi*i/6,r,.47));
   animate.push(t=>o.rotation.z=-d*.255*t+.083*sin(t*2+i));
  }
  animate.push(t=>hub.rotation.z=d*.255*t);
 }
}
function gondola(ctx){
 const {frame,b,far,light,accent,batch,animate}=ctx;
 b.box(ink,0,-1.046,0,12.9,2.09,4.104);
 b.box(accent,0,-1.74,0,13.1,1,4.21);
 for(let j=-6;j<=6;j++){
  b.box(gold,j,-.637,0,.12,1.264,4.21);
  light.box(j%2?rose:cyan,j,-1.77,0,.325,.325,4.26,.785);
 }
 for(const d of sides){
  const arm=batch();
  beam(arm,silver,[0,0,0],[d*1.59,8,-2],.31);
  beam(arm,accent,[d*1.59,8,-2],[-d*7,8,-2],.48);
  for(let j=0;j<9;j++)arm.solid(flint,j%2?gold:rose,d*(1.59-j),7.69,-2,.16,.21,.16);
  const o=put(frame,arm,'swing-arm');o.position.set(6.68*d,-.8,0);
  animate.push((t,g)=>o.rotation.x=.232*sin(t*.67)+lost(g,far));
 }
}
function strip(ctx){
 midway(ctx,true);
 const {world,batch,unlit,animate}=ctx,b=batch(),sign=batch();
 for(const d of sides)for(let j=0;j<4;j++){
  const x=d*(10+j*6),z=-38-j%2*6,h=8+5*noise(j+d),c=j%2?neon:cyan;
  b.box(0x231c3e,x,h-18,z,7.41,36,5.18);
  for(let k=0;k<19;k++){
   sign.box(c,x,h-k*1.58,z,7.52,.079,5.24);
   for(let i=-3;i<=3;i++)if(noise(i+k*13)>.44)sign.box(k%2?0xe68858:0x5571c8,x+i,h-.82-k*1.58,z+2.63,.42,.68,.05);
  }
  sign.box(gold,x,h+.29,z,7.55,.22,5.38);
  for(const s of sides)b.box(steel,x+s*2.75,0,z+2.82,.12,39,.21);
  const cab=batch();
  cab.box(0x123253,0,0,0,4.85,3.5,2.21);
  cab.box(0xffbd64,0,0,0,4.97,1.83,2.28);
  for(const s of sides)cab.box(c,0,s*1.66,0,5,.24,2.47);
  const o=put(world,cab,'hotel-elevator',unlit);
  animate.push(t=>o.position.set(x,-4+10*sin(t*.529+j+d),z+3.78));
 }
 put(world,b,'casino');put(world,sign,'neon-cornice',unlit);
}
function lift(ctx){
 const {frame,b,light,batch,animate,far}=ctx;
 b.box(0x1d2142,0,-1.82,0,12.95,3.64,4.13);
 for(const d of sides){
  light.box(d<0?neon:cyan,0,-1.81+1.51*d,0,13.021,.131,4.21);
  b.box(gold,6.59*d,0,0,.171,35,.211);
  b.box(ink,6.91*d,0,0,.338,35,.421);
  b.box(steel,6.57*d,-2.05,0,.593,4,.901);
  light.box(cyan,6.58*d,-2.05,0,.61,2,.94);
  const door=batch();
  door.box(0x3f6591,0,0,0,5.931,2.23,4.17);
  for(let i=-2;i<=2;i++)door.box(ink,i*1.097,0,0,.13,2.23,4.22);
  const o=put(frame,door,'sliding-panel',visor);
  animate.push((t,g)=>o.position.set(d*(3+lost(g,far)*1.92),-1.84,0));
 }
}

function coach(ctx){
 const {frame,b,light,batch,animate,far}=ctx,c=far?0x922c24:0x20504f;
 b.box(wood,0,-2.857,0,12.17,.477,3.72);
 b.box(c,-.331,-1.344,0,9.84,2.666,3.56);
 b.box(0x41251b,0,-.149,0,12.86,.293,4.11);
 for(let j=-8;j<=8;j++)b.box(j%2?plank:0xb77b48,j*.749,-.023,0,.733,.042,4.03);
 for(const d of sides){
  for(const x of [-4.35,4.17])wheels(ctx,x,1.237,1.982*d,0xeead4d,true);
  for(let j=-2;j<=2;j++){
   b.box(wood,j*1.79,-1.004,1.791*d,1.708,1.34,.12);
   b.box(0x22202a,j*1.79,-1.028,1.858*d,1.442,1.139,.08);
   b.box(0xe49447,j*1.79,-.617,1.91*d,1.379,.21,.031);
  }
  for(const y of [-.302,-1.782,-2.53])b.box(gold,-.35,y,1.826*d,9.83,.071,.117);
  b.box(wood,5.13,-1.89,d*1.31,.219,1.64,.219);
  light.box(0xffcd6b,5.13,-1.132,d*1.31,.396,.593,.394);
  b.box(wood,7.14,-2.969,d*1.066,3.62,.167,.151,.187);
  const horse=node(frame,'mustang',8.35,-4.4,d*1.027),hide=batch(),chestnut=d>0?0x853e24:0xc07643;
  hide.solid(ball,chestnut,0,1.849,0,1.517,.674,.53);
  hide.solid(ball,chestnut,.995,2.314,0,.54,1.036,.456,rot(0,0,-.493));
  hide.solid(ball,chestnut,1.729,2.627,0,.796,.339,.362,rot(0,0,-.583));
  hide.solid(ball,wood,2.165,2.327,0,.362,.277,.366);
  hide.solid(ball,0x291918,.696,2.612,0,.247,.942,.218,rot(0,0,-.641));
  hide.solid(ball,0x301c16,-1.673,1.663,0,.932,.217,.19,rot(0,0,.37));
  for(const s of sides){
   hide.solid(tip,chestnut,1.401,3.157,.201*s,.128,.433,.13);
   hide.solid(flint,ink,1.678,2.759,.346*s,.119,.087,.054);
   beam(hide,wood,[1.908,2.477,s*.379],[-2.63,2.181,s*.567],.041);
   hide.box(wood,.371,1.832,.517*s,.179,1.181,.061,-.221);
   hide.box(gold,.36,1.82,.573*s,.214,.19,.069);
   for(const p of sides){
    const leg=node(horse,'gallop',s*.919,1.761,p*.291),thigh=batch(),shin=batch();
    rod(thigh,chestnut,[0,0,0],[.19*s,-.869,0],.191);
    rod(shin,chestnut,[0,0,0],[-.221*s,-.768,0],.119);
    shin.box(rubber,-.207*s,-.806,0,.369,.196,.297);
    put(leg,thigh,'haunch');const hoof=put(leg,shin,'hoof');hoof.position.set(.19*s,-.869,0);
    animate.push(t=>{
     const a=t*10+d+s*.75+p*1.46;
     leg.rotation.z=.718*sin(a);
     hoof.rotation.z=.539*cos(a)+.31*s;
    });
   }
  }
  put(horse,hide,'bridle',leather);
  animate.push((t,g)=>{
   horse.position.y=-4.43+.089*sin(t*20+d);
   horse.position.x=8.35+.103*cos(t*10+d)+2.19*lost(g,far);
   horse.rotation.z=.044*sin(t*10+d);
  });
 }
 drift(ctx,frame,'hoof-dust',[0xffd89b,0xe09e68],32,(mark,i,t)=>{
  const a=mod(noise(i)+t*.66,1);
  mark(8-a*19,-4.12+a*.987,2.34,.462+1.47*a,.33+a*.931);
 },true);
}

// Older vehicles retain their original gameplay frame. Only the visible
// chassis can list, lose a bogie or take on water. Seek and round resets
// rebuild all damage from the shared state, including custom crate layouts.
export function vehicleDamage65(ctx){
 const {group,map,animate,batch,unlit}=ctx;
 if(![5,7,8,11,13,14,19,20,25,26,29,33].includes(map))return;
 const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const steps=[],scene={...ctx,animate:steps};
 for(const far of [false,true]){
  const frame=group.getObjectByName(far?'far-deck':'near-deck');
  if([7,14,20,29].includes(map)){
   const depth=({7:1.65,14:2.95,20:3.27,29:2.8})[map];
   const listing=node(frame,'listing-hull');
   for(const child of frame.children.slice())if(child!==listing&&child.name!=='impact-spray')listing.add(child);
   const foam=batch();
   for(let j=-12;j<=12;j++)for(const d of sides)foam.solid(flint,j%2?white:ice,j*.47,0,d*2.39,.48,.23+noise(j)*.41,.47);
   const o=put(frame,foam,'floodwater',unlit);
   steps.push((t,g)=>{
    const hit=broken(g,far),u=lost(g,far),sign=hit===1?-1:1;
    listing.rotation.x=(far?1:-1)*(.346*u+(hit?.048:.0));
    listing.rotation.z=-sign*(.067*u+(hit?.008:.0));
    listing.position.y=-(hit?.084:0)-depth*.72*u;
    o.visible=!!hit||u>.06;
    o.position.set(.33*sin(t*6),-depth+.14+.18*sin(t*4),0);
    o.scale.set(1+u*.37,.44+u*1.79,1+.32*u);
   });
   drift(scene,frame,'breach-spray',[white,cyan,ice],55,(mark,i,t,g)=>{
    const a=mod(t*1.37+i*.78,1),hit=broken(g,far),f=lost(g,far);
    const r=.047*(f+(hit?.57:0));
    mark((hit===1?-3:3)+a*(noise(i)-.66)*4,-depth+.09+a*(1-a)*depth*2.91,(far?1:-1)*(2.55+a),r,r*1.62);
   });
  }
  if(map===5){
   const wagon=frame.getObjectByName('passenger-car');
   steps.push((t,g)=>{
    const f=lost(g,far),u=broken(g,far)?.32:0;
    wagon.position.set(-4*u-8*f,-2*f,-.8*f);
    wagon.rotation.z=.155*f+.023*u;wagon.rotation.y=.27*f;
   });
   drift(scene,frame,'rail-sparks',[gold,white,0xff731e],55,(mark,i,t,g)=>{
    const a=mod(t*2+noise(i),1),r=.09*max(lost(g,far),broken(g,far)?.6:0);
    mark(-6-a*7,-3.81+5*a*(1-a)*noise(i+2),1.92+sin(i)*a,r,r*.23);
   });
  }
  if(map===11||map===33)for(const d of sides){
   const jet=map===33;
   drift(scene,frame,'exhaust-plume',[0x7a7982,0x5c5c66,0xb9b6b2],19,(mark,i,t,g)=>{
    const a=mod(t*1.63+noise(i),1),f=max(lost(g,far),broken(g,far)&(d<0?1:2)?.79:0);
    const size=.26+a*(.68+f*1.44);
    mark((jet?-9.2:-.27)-18*a,(jet?-1.34:-3.581)+a*(sin(i)*.41+1.67*f),d*(jet?.87:4.584),size*2.1,size);
   },true);
   drift(scene,frame,'engine-fire',[gold,white,0xff551c],32,(mark,i,t,g)=>{
    const a=mod(t*4.52+noise(i),1),f=max(lost(g,far),broken(g,far)&(d<0?1:2)?1:0),r=.103*f;
    mark((jet?-9.2:-.27)-6*a,(jet?-1.34:-3.581)+sin(i*1.88)*a*.717,d*(jet?.87:4.584),r*3,r);
   });
  }
  if([8,13,19,25,26].includes(map)){
   frame.traverse(o=>{
    if(!['pneumatic','slick','all-terrain','front-wheel','rear-wheel'].includes(o.name))return;
    const bit=o.name==='rear-wheel'||o.position.x<0?1:2,scale=o.scale.clone();
    steps.push((t,g)=>{
     const f=broken(g,far)&bit?1:0;
     o.scale.copy(scale).multiplyScalar(1-.23*f);
     o.rotation.y=f*.42+.24*lost(g,far);
    });
   });
  }
 }
 animate.push((t,g={})=>{for(const fn of steps)fn(still?.matches?0:t,g)});
}
