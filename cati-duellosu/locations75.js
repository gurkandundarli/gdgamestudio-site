import {motoTunnel} from './moto75.js';
import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,flint,ball,tube,tip,rot,front,along,noise,lost,won,broken,node,put,beam,rod,alloy,paint,visor,screen,drift} from './landscape65.js';
import {adventure} from './toros65.js';
import {landscape,envelope} from './terrain75.js';
const {sin,cos,max}=Math;
const honey=0xd88b44,wicker=0x9f552e,wood=0x4d271b,pearl=0xeef2fc,glass=0x18435b,amber=0xff7a1e;
export const themes75=[
 [honey,wood,0xffbc41,0xffe2a6,wood,0xffe1e2,0xffca97,0xff7071],
 [pearl,glass,0xe99f43,white,glass,0xe1ffff,0xffdfab,cyan],
 [0x355045,ink,0xff9144,0xffe9cc,0x293734,0xd7ebe2,0xffdfac,0x66f7b7],
 [0xb8e5ff,ink,red,pearl,0x204581,0xc5efff,0xffebd4,cyan],
 [gold,ink,0x3bfac7,pearl,0x15324a,0xe3fffa,0xffe7b0,0x50ffbe],
 [0x2d466e,ink,cyan,0xffcefa,0x1d1837,0xb7cbff,0xffbac6,0xff2791],
 [0x202d46,rubber,0x54ffbc,0xb5feff,0x163444,0xb8d5ff,0xffdad9,0x21ffc1],
 [0xa68362,wood,0xfeb23c,0xffe8bb,ink,0xffe1ca,0xffc08a,0xff7945],
 [0x4e4038,ink,0xff8022,0xffd690,0x311e23,0xffceb3,0xffba7b,0xff3012],
 [0x46596b,ink,red,white,ink,0xfce1ff,0xffc49e,0xff839e]
].map(([deck,line,trim,fill,frame,sky,sun,rim])=>({deck,line,trim,fill,frame,sky,sun,rim}));

export function motion75(map,t){
 const quake=map===50?(.5+.5*cos(t-3))**10:map===54?.21*(.5+.5*sin(t*2))**6:0;
 const [rise,sway,bank]=[
  [.77*sin(.61*t),1.15*sin(.38*t),.022*sin(.44*t)],
  [.24*sin(t*1.91),.27*sin(t),.019*sin(1.91*t)],
  [.082*sin(14*t),.31*sin(t*.81),.007*sin(7*t)],
  [.049*sin(t*12),.6*cos(t*1.13),.01*cos(1.13*t)],
  [.63*sin(.45*t),.3*sin(t),.012*cos(t)],
  [0,0,0],
  [.178*sin(t*3.2),.39*cos(1.46*t),.019*cos(t*2)],
  [.1*sin(t*15),.51*sin(.89*t),.008*sin(t*6)],
  [.087*sin(12*t),.3*cos(t),.009*cos(t*3)],
  [0,.42*sin(1.42*t),0]
 ][map-47];
 return {rise,sway,bank,quake,tunnel:map===56?motoTunnel(t):0};
}
export function location75(ctx){
 const {world,map,group,dist,reduced,batch,unlit,low}=ctx,animate=[],env={...ctx,animate};
 landscape(env);
 for(const far of [false,true]){
  const frame=node(group,far?'far-deck':'near-deck',0,0,far?-dist:0);
  const b=batch(),light=batch(),accent=far?0xda2139:0x087ebb;
  const build=[basket,vessel,truck,sled,cableCar,skywalk,vessel,truck,truck,adventure][map-47];
  if(build===adventure){build({...env,frame,b,light,far,accent});continue}
  // Only the bodywork moves. The decks and gameplay collision planes stay fixed.
  const body=node(frame,'suspension');
  build({...env,frame:body,b,light,far,accent});
  put(body,b,'structure',low||map===47?undefined:paint).receiveShadow=true;
  put(body,light,'running-lights',unlit);
  animate.push((t,g)=>{
   const f=lost(g,far),hit=broken(g,far),side=hit===1?-1:1,boat=map===48||map===53;
   body.rotation.x=(far?-1:1)*(boat?.29*f+(hit?.04:0):.048*f);
   body.rotation.z=side*((map===52?.004:.01)*(hit?1:0)+f*(map===51?.16:.063));
   body.position.y=-f*(boat?1.12:map===47||map===51?2:.18);
  });
 }
 ctx.animate.push((time,g={})=>{
  const still=reduced?.matches,t=still?0:time,{rise,sway,bank}=motion75(map,t);
  world.position.set(-sway,-rise,0);world.rotation.z=bank;
  for(const fn of animate)fn(t,g);
 });
}

function basket(ctx){
 const {frame,b,light,far,batch,animate,accent,low}=ctx;
 b.box(wood,0,-1.02,0,12.7,2.02,4.13);
 for(let i=-10;i<=10;i++)b.box(i%2?honey:0xe4a359,i*.6,-.039,0,.582,.078,4.11);
 for(const d of sides){
  const z=d*2.084;
  for(let i=0;i<13;i++)b.box(i%2?honey:wicker,0,-.18-.141*i,z,12.77,.12,.119);
  for(let i=-12;i<=12;i++){
   const x=.513*i;
   b.box(i%6?0xae6437:wood,x,-1,z,i%6?.073:.25,1.95,.17);
   if(i%6===0){
    b.box(gold,x,-.331,z,.32,.33,.2);
    b.solid(ball,0xe1ba82,x,-1.36,z*1.15,.426,.55,.37);
    b.solid(tube,wood,x,-.886,z*1.15,.138,.11,.13);
   }
  }
  for(const y of [-.05,-1.85])rod(b,wood,[-6.5,y,z],[6.5,y,z],.12);
  b.box(accent,0,-.648,z*1.05,11.9,.24,.088);
  for(const s of sides){
   const x=6.48*s;
   rod(b,wood,[x,-2,z],[x,3.14,z],.086);
   for(const h of [.1,2.88])b.solid(tube,gold,x,h,z,.12,.35,.12);
   for(const k of [-1,0,1])beam(b,wood,[x,2.92,z],[s*(4.3+k*1.71),7.42,d*(2.15-k)],.05);
  }
 }
 for(const d of sides){
  b.box(wood,6.37*d,-1,0,.14,2,4.12);
  b.box(honey,6.45*d,-1,0,.1,1.53,3.93);
  rod(b,ink,[6.48*d,3,-2.1],[6.48*d,3,2.1],.09);
  b.solid(tube,ink,6.09*d,3.24,0,.59,.87,.61);
  light.solid(tube,amber,6.09*d,3.64,0,.6,.14,.62);
  const jet=batch();
  for(let i=0;i<6;i++)jet.solid(tip,i%2?gold:0xffed9c,.25*cos(i),1.5,.25*sin(i),.34,3+noise(i),.33);
  const o=put(frame,jet,'burner',ctx.unlit);
  animate.push((t,g)=>{
   o.position.set(6.09*d,3.72,0);
   o.scale.y=.44+.69*(.5+.5*sin(t*2+d))**4+.063*sin(t*25)+won(g,far)*.26;
  });
 }
 const canopy=batch();
 envelope(canopy,0,6.76,0,10.7,far?[0xc51d3a,0xff6b31,0xffbf46]:[0x144983,0x05b8cb,0xfed05e],low?28:56);
 put(frame,canopy,'silk');
}
function vessel(ctx){
 const {b,light,frame,hull,map,far,stripe,accent}=ctx,fast=map===53,y=fast?-1.8:-3;
 const body=fast?0x142540:pearl,trim=fast?0x5effcd:gold;
 hull(b,[body,body,accent,body,ink],[[-7,y+.35,2.22,.73],[-4.2,y+.38,2.38,.88],[3.89,y+.41,2.42,.93],[6.5,y+.78,1.865,.86],[8.43,y+1.26,.028,.36]]);
 if(!fast){
  hull(b,[pearl,glass,0x133048,glass,white],[[-6.72,-1.53,2.24,.34],[-4.67,-1.12,2.19,.88],[2.42,-1.097,2.21,.93],[6.66,-1.62,1.78,.312]]);
  for(const d of sides){
   for(let i=-3;i<=2;i++)b.box(pearl,i*1.36,-1.15,d*2.22,.094,1.59,.09,-.27);
   for(let i=-4;i<=4;i++)b.solid(tube,glass,i*1.19,-2.511,d*2.403,.192,.082,.192,front);
   rod(b,silver,[-6,-1.78,d*2.38],[4,-1.78,d*2.38],.054);
   for(const x of [-5.65,4.67]){
    const ring=new T.TorusGeometry(.43,.121,6,22);
    b.solid(ring,amber,x,-1.13,d*2.31,1,1,1);
    ring.dispose();
    for(const s of sides)b.box(white,x+s*.43,-1.13,d*2.31,.253,.166,.26);
   }
  }
 }else{
  for(const d of sides){
   hull(b,[ink,accent,glass,ink,rubber],[[-8,-1.23,.88,.19],[-5,-.946,1,.91],[-2.63,-1.37,1,.29]]);
   b.box(ink,-7.114,-1.29,.83*d,1.62,1.26,.86,-.149);
   light.box(trim,-7.14,-1.12,.83*d,1.68,.097,.88,-.149);
   for(let i=0;i<5;i++)b.box(ink,-4.35+.273*i,-1.18,2.382*d,.159,.588,.07,-.393);
  }
 }
 b.box(body,0,-.135,0,13,.268,4.21);
 for(let i=-9;i<=9;i++)stripe(b,fast?i%2?ink:0x283c55:i%2?honey:0xc17c48,0,.004,i*.21,12.86,.2);
 for(const d of sides){
  light.box(trim,0,-.168,d*2.115,13.07,.063,.054);
  b.box(accent,0,-.331,d*2.02,12.92,.181,.146);
  stripe(b,trim,0,.014,d*1.81,12.79,.048);
  for(let i=-6;i<=6;i++)b.box(silver,i,-.006,2.029*d,.279,.105,.078);
  for(let j=0;j<4;j++)light.box(white,4.58+.264*j,y+.56+j*.073,d*(2.36-j*.056),.17,.103,.168,.196);
 }
 drift(ctx,frame,'bow-spray',[pearl,cyan,0xb9e6fa],330,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*(fast?1.5:.944),1),q=lost(g,far)+.6*!!broken(g,far);
  const r=(.05+noise(i+12)*.188)*(1+q);
  mark(6.16-18*a,y+.051+(1-a)*a*(noise(i+8)*3+q*2.6),(i%2?1:-1)*(2+noise(i+68)*a*3.87),r*2.14,r,-r*.76);
 });
}
function truck(ctx){
 const {b,frame,batch,animate,light,accent,map,hull,far,low}=ctx,fire=map===55,trail=map===49;
 const c=fire?(far?red:0xf39318):trail?(far?0xbb4326:0x237661):accent;
 hull(b,[c,c,c,ink,rubber],[[-6.38,-1.79,1.86,.67],[-5.92,-1.84,2.14,.77],[4.84,-1.89,2.17,.77],[6.43,-1.97,2.09,.53]]);
 hull(b,[c,glass,0x15354b,c,c],[[trail?-5.77:1.64,-.871,1.987,.67],[3.81,-.751,1.86,.596],[5.12,-1.36,2.063,.192]]);
 b.box(ink,0,-.127,0,12.83,.247,4.06);
 for(let i=-15;i<=15;i++)b.box(i%3?c:trail?0x3f5543:steel,.412*i,-.062,0,.394,.126,4);
 if(!trail)b.box(fire?red:0x8c744f,-2.43,-.836,0,7.627,1.31,3.918);
 b.box(ink,6.44,-1.902,0,.16,.82,2.44);
 for(let i=-6;i<=6;i++)b.box(silver,6.557,-1.827,i*.182,.09,.681,.07);
 for(const d of sides){
  b.box(ink,d*6.429,-2.326,0,.4,.337,4.38);
  b.box(silver,0,-.053,d*2.06,12.91,.112,.092);
  b.box(ink,0,-2.52,d*2.18,5.31,.149,.331);
  b.box(c,4.45,-.812,d*1.923,1.86,.17,.18,-.706);
  b.box(ink,4.412,-1.01,d*2.346,.378,.568,.262);
  b.box(silver,4.4,-1.23,d*2.193,.083,.076,.55);
  light.box(0xffffc9,6.405,-1.799,d*1.664,.21,.439,.81);
  light.box(red,-6.38,-1.713,d*1.64,.095,.316,.511);
  light.box(fire?red:gold,3.396,-.226,d*2.028,1.456,.16,.147);
  for(let j=-2;j<=1;j++){
   b.box(trail?c:ink,j*1.74,-.926,d*1.964,.163,1.684,.16);
   if(!trail){
    b.box(fire?0x94a9b1:0x635848,j*1.74-.869,-.883,d*1.976,1.51,1.043,.105);
    for(let k=0;k<5;k++)b.box(fire?steel:0x907657,j*1.74-.869,-.49-.19*k,d*2.04,1.41,.076,.049);
   }
  }
  for(const x of trail?[-3.945,4.227]:[-4.98,-2.707,4.625]){
   const wheel=batch(),tire=new T.TorusGeometry(.802,.258,low?5:8,low?16:28);
   wheel.solid(tire,rubber,0,0,0,1,1,1.36);
   tire.dispose();
   for(let i=0;i<(low?14:24);i++){
    const a=2*pi*i/(low?14:24);
    wheel.box(0x20202a,1.02*cos(a),1.02*sin(a),0,.135,.184,.649,a,0,.17);
    if(i%2===0)wheel.box(silver,.436*cos(a),.436*sin(a),.221*d,.293,.089,.131,a);
   }
   for(const [r,z,k] of [[.627,0,steel],[.53,.104,ink],[.249,.161,c],[.153,.208,silver]])wheel.solid(tube,k,0,0,z*d,r,.341,r,front);
   b.box(ink,x,-1.25,d*2.191,2.42,.191,.572);
   const o=put(frame,wheel,'mud-terrain');
   animate.push((t,g)=>{
    const f=lost(g,far),hit=broken(g,far)&(x<0?1:2);
    o.position.set(x,-2.434-(hit?.18:0),d*(2.068+f*.742));
    o.rotation.set(f*.549*d,0,-t*(trail?14:fire?18:22));
    o.scale.setScalar(hit?.849:1);
   });
  }
  for(let j=0;j<6;j++)light.box(fire?0xffdd41:white,-1.26+j*.414,-1.998,2.174*d,.211,.275,.078,.472);
 }
 if(trail){
  const tire=new T.TorusGeometry(.76,.259,7,22);
  b.solid(tire,rubber,-6.45,-1.319,0,1,1,1.18,rot(0,pi*.5,0));
  tire.dispose();
  b.solid(tube,steel,-6.47,-1.319,0,.541,.42,.541,along);
 }else{
  for(const d of sides){
   b.solid(tube,steel,1.807,-1.279,2.179*d,.171,2.498,.171);
   b.solid(tube,rubber,1.807,-.029,2.179*d,.13,.036,.13);
  }
 }
 drift(ctx,frame,'dust-trails',trail?[0x65442a,0xb68b52]:fire?[0xb35b33,0xf9c275]:[0xfeae62,0xab5226],112,(mark,i,t,g)=>{
  const u=mod(noise(i)+t*.94,1),r=(.02+noise(i+58)*.091)*(1+lost(g,far));
  mark((i%2?-4:4)-12*u,-3.399+6*u*(1-u)*noise(1+i),(i%3?1:-1)*(2.2+noise(i+78)*u*2),r*2,r);
 });
}
function sled(ctx){
 const {b,hull,accent,frame,light,far,animate,batch}=ctx;
 hull(b,[accent,accent,ink,ink,rubber],[[-6.73,-.087,1.52,.034],[-4,-.294,1.92,.283],[1.11,-.53,2.09,.514],[4.1,-.526,2.231,.52],[5.876,-.366,1.613,.098]]);
 b.box(ink,-1,-.122,0,10.83,.24,4.038);
 for(let i=-19;i<=19;i++)b.box(i%2?rubber:steel,.301*i,-.068,0,.248,.136,3.864);
 for(const d of sides){
  b.box(rubber,-2.415,-.991,d*1.482,6.15,.817,.932);
  for(let i=-5;i<=0;i++)b.solid(tube,steel,i,-.963,1.98*d,.336,.114,.336,front);
  b.box(accent,-2.31,-.349,2*d,7.82,.487,.159);
  light.box(cyan,-2.31,-.168,2.095*d,7.77,.076,.044);
  light.box(white,4.531,-.263,2.176*d,1.517,.182,.147,.093,d*.276);
  const ski=batch();
  ski.box(ink,0,0,0,4.317,.132,.473);
  ski.box(accent,2.444,.223,0,.969,.183,.478,.551);
  for(const x of [-.86,.86])rod(ski,silver,[x,.018,0],[-x*.25,1.17,-d*.32],.066);
  const o=put(frame,ski,'runner');
  animate.push((t,g)=>{
   const f=lost(g,far);
   o.position.set(4.37,-1.286+.077*sin(13*t),2.019*d+d*f);
   o.rotation.y=.097*sin(t*1.2)+f*d*.85;
  });
 }
 drift(ctx,frame,'powder',[white,0xc5edff],182,(mark,i,t,g)=>{
  const u=mod(noise(i)+t*1.93,1),r=.076+.13*noise(i+4);
  mark(4-16*u,-1.411+u*noise(i+43)*(2+lost(g,far)*2),(i%2?1:-1)*(2+u*noise(i+20)*2.23),r,r*.61);
 });
}
function cableCar(ctx){
 const {b,light,far,frame,accent,batch,animate}=ctx,c=far?0xff9d14:0x04a48e;
 b.box(ink,0,-.121,0,12.963,.243,4.286);
 b.box(glass,0,-1.732,0,12.758,3.084,4.119);
 for(const h of [-.36,-3.184])b.box(c,0,h,0,13,.385,4.305);
 for(const d of sides){
  light.box(white,0,-.57,d*2.109,12.92,.057,.078);
  b.box(white,0,-2.758,d*2.123,12.893,.483,.17);
  for(let i=-5;i<=5;i++){
   b.box(i%2?0x37738c:0x29516a,i*1.121,-1.617,d*2.067,1.047,1.712,.08);
   b.box(ink,i*1.121+.551,-1.49,d*2.138,.107,2.167,.13);
   b.box(0x5099b2,i*1.121,-1.617,d*2.121,.192,1.677,.016,-.277);
  }
  const x=d*6.596;
  b.box(c,x,-1.544,0,.331,3.64,4.32);
  for(const s of sides){
   beam(b,ink,[x,0,s*1.87],[x,4.637,s*.32],.179);
   beam(b,silver,[x,4.59,s*.336],[x,d*5.99*.061+5.67,s*.057],.158);
   b.solid(tube,ink,x,5.21,s*.441,.53,.24,.53,front);
   light.solid(tube,gold,x,5.21,s*.591,.299,.061,.299,front);
  }
 }
 for(let i=-8;i<=8;i++)b.box(i%2?silver:steel,i*.751,-.048,0,.726,.097,4.06);
 for(const d of sides)beam(b,ink,[-80,.789,d*.401],[80,10.541,d*.401],.114);
 const doors=batch();
 for(const d of sides){
  doors.box(ink,0,-1.785,d*2.238,1.97,3.138,.115);
  doors.box(glass,0,-1.472,d*2.32,1.779,1.984,.079);
  doors.box(c,0,-2.83,d*2.32,1.801,.62,.083);
 }
 const pair=put(frame,doors,'tram-doors');
 animate.push((t,g)=>pair.position.x=lost(g,far)*1.76);
}
function skywalk(ctx){
 const {b,light,frame,far,batch,animate,low}=ctx;
 for(const d of sides){
  b.box(ink,0,-.436,d*2.038,19,.863,.231);
  for(const h of [-.079,-.838])light.box(d>0?cyan:0xff397a,0,h,d*2.17,19,.072,.062);
  for(let i=-7;i<7;i++)b.box(silver,i*1.233,-.437,d*2.179,1.421,.077,.086,i%2?.519:-.519);
  b.box(0x172342,d*12.16,-8.7,0,6.12,34,7.31);
  for(let i=-13;i<=7;i++)light.box(i%3?0x356cff:cyan,d*12.16,i,0,6.192,.068,7.395);
 }
 const panes=batch();
 for(let j=-7;j<=7;j++){
  b.box(steel,j*1.221,-.179,0,.092,.269,4.151);
  panes.box(j%2?0x347b9f:0x3a6096,j*1.221-.611,-.048,0,1.161,.094,3.961);
  light.box(0x5abaff,j*1.221,-.014,0,.024,.031,3.97);
 }
 put(frame,panes,'laminated-glass',low?undefined:screen);
 for(const d of sides){
  const glass=batch();
  for(let i=0;i<13;i++){
   const x=noise(i)*3,y=noise(i+41);
   glass.tri(i%2?cyan:0x739fff,[x,y,0],[x+.32,y+.12,.24],[x,y+.387,.071]);
  }
  const shard=put(frame,glass,'shattered-glass',ctx.unlit);
  animate.push((t,g)=>{
   const f=lost(g,far);
   shard.visible=f>0;
   shard.position.set(d*3,-11*f*f,(far?1:-1)*(2.33+f));
   shard.rotation.x=f*7*d;
  });
 }
}
