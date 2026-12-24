import * as T from './three.module.js';
import {sides,pi,mod,ink,steel,silver,white,red,cyan,gold,flint,ball,tube,tip,noise,put,beam,rod,drift,repeat} from './landscape65.js';
import {highway} from './toros65.js';
import {blend} from './sculpt65.js';
const {sin,cos,abs,max,min}=Math;
const speed={49:14,50:19,54:22,55:18,56:20};
export function landscape(ctx){
 const {map}=ctx;
 [valley,bosphorus,trail,trail,rio,shanghai,fjord,trail,trail,passes][map-47](ctx);
}
// Profile of an inflated envelope with circumferential bands and coloured gores.
export function envelope(b,x,y,z,r,palette,n){
 const profile=[[0,.277],[.39,.481],[.77,.81],[1.13,.966],[1.48,1],[1.867,.876],[2.12,.641],[2.307,.307],[2.346,.003]];
 const point=(i,j)=>{
  const [h,rho]=profile[j],a=i*2*pi/n,w=r*rho*(1-.047*(i%2));
  return [x+w*cos(a),y+r*h,z+w*sin(a)];
 };
 for(let i=0;i<n;i++)for(let j=0;j<8;j++){
  const k=Math.floor(i/2),c=j===0?0x573541:j===3||j===6?(k%2?0xffe8a6:palette[2]):palette[k%2];
  b.quad(c,point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j));
 }
}
function valley(ctx){
 const {batch,world,animate,low}=ctx,b=batch();
 b.box(0xdf9471,0,-20,-20,159,3,108);
 const rock=new T.CylinderGeometry(.26,1,1,7);
 for(let i=0;i<(low?72:148);i++){
  const x=noise(i)*113-59,z=5-noise(i+321)*73;
  const h=5+noise(i+78)*11,r=h*(.17+noise(i+157)*.24);
  b.solid(rock,i%2?0xdaa081:0xefba8e,x,-18+h*.5,z,r,h,r);
  b.solid(flint,0xa15e4a,x,-18+h,z,.535*r,.144*h,.508*r);
  for(let j=0;j<2;j++)b.box(0x6b392e,x,-19+h-j*.97,z+r*(.272+.063*j),.327,.471,.36);
 }
 rock.dispose();
 put(world,b,'fairy-chimneys');
 for(let i=0;i<(low?11:19);i++){
  const balloon=batch(),r=i<2?3.44:1.16+noise(i)*1.327;
  envelope(balloon,0,0,0,r,[[red,0xfda635,gold],[0x196899,0x10abb6,white],[0xb62752,0xfc9271,white],[0x553c96,0xf55965,gold]][i%4],low?12:24);
  balloon.box(0x8e4c1e,0,-r*.51,0,r*.544,r*.349,r*.454);
  for(const d of sides)beam(balloon,ink,[d*r*.229,0,0],[d*r*.219,-.4*r,0],.036);
  const o=put(world,balloon,'sunrise-flight');
  animate.push(t=>o.position.set((i<2?(i?13:-16):noise(i+52)*81-44)+2*sin(t*.21+i),-7+noise(i+65)*12+sin(t*.7+i),i<2?-35:-46-26*noise(i+96)));
 }
}
export function water(ctx,y,warm,base){
 const {world,batch,animate,unlit,low}=ctx,b=batch(),m=low?28:50,n=low?25:45;
 const colors=warm?[0x096487,0x1d8da6,0x26889e,0x50b5bd]:[0x102037,0x123550,0x1a4d5e,0x117865];
 if(base)for(let i=0;i<4;i++)colors[i]=blend(colors[i],base,.64);
 const p=(i,j)=>[(i-m/2)*110/m+noise(i+411*j),0,18-j*102/n];
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const k=i+j*m,p1=p(i,j),p2=p(i+1,j+1);
  b.tri(colors[k%3],p1,p(i+1,j),p2);
  b.tri(colors[noise(k)>.82?3:(k+1)%3],p1,p2,p(i,j+1));
 }
 const sea=put(world,b,'sea65',unlit);sea.position.y=y;
 const a=sea.geometry.attributes.position;
 a.setUsage(T.DynamicDrawUsage);
 animate.push(t=>{
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i);
   a.setY(i,.147*sin(x*1.07+t*4+z*.37)+.076*cos(z*2.5+x*.32+t*1.76));
  }
  a.needsUpdate=true;
 });
 drift(ctx,world,'sun-glint',warm?[white,0xffdc92,0x7ce4e1]:[0x00dbad,0xa390fa,cyan],430,(mark,i,t)=>{
  mark(mod(noise(i)*66-t*(warm?14:24),66)-33,y+.117,-45*noise(i+167),.44+.41*cos(i+t*5),.022);
 });
}
function bosphorus(ctx){
 water(ctx,-3,true);
 const {batch,world,animate}=ctx,b=batch();
 for(const d of sides){
  for(const z of [-52,-49]){
   b.box(0xdde0da,d*21,6.26,z,.845,19,.864);
   const top=x=>[x,5.96+.0214*x*x,z];
   beam(b,steel,[d*21,15.42,z],[d*37,4.12,z],.087);
   for(let i=0;i<14;i++){
    const x=i*1.5*d;
    beam(b,steel,top(x),top(x+1.5*d),.194);
    beam(b,steel,top(x),[x,4.14,z],.062);

   }
  }
  for(const h of [3.49,11.7,14.88])b.box(0xdbdcdd,d*21,h,-50.5,.863,.738,3.1);
 }
 b.box(0x788492,0,3.96,-50.5,128,.61,4.11);
 b.box(white,0,4.3,-50.5,128,.147,4.17);
 for(let i=0;i<60;i++){
  const x=noise(i)*109-51,h=noise(i+14)*5,z=-65+noise(i+221)*5;
  b.box(i%2?0xf8d1ad:0xd4c3b0,x,-3+h*.5,z,3.4,h,2.93);
  b.box(0xb3553c,x,-3+h,z,3.49,.34,3.18);
 }
 for(let i=0;i<60;i++){
  const x=noise(i)*109-51,h=noise(i+14)*5,z=-65+noise(i+221)*5;
  for(let j=0;j<3;j++)if(h>1+j)b.box(0x435768,x,-3+h-j-.63,z+1.492,2.271,.365,.033);
 }
 b.box(0xe6cdb2,-12,-.37,-60,7.71,5.21,6.38);
 for(let i=-3;i<=3;i++)b.box(0x734837,-12+i,.37,-56.792,.52,2.473,.077);
 b.solid(ball,0x86b2ba,-12,2,-60,3.93,3.307,3.829);
 for(const d of sides){
  b.solid(tube,white,-12+5*d,3.18,-61,.42,12,.42);
  b.solid(tip,steel,-12+5*d,10.41,-61,.51,3,.51);
 }
 put(world,b,'suspension-bridge');
 const ship=batch();
 ship.box(white,0,1.19,0,10.58,2.42,3.26);
 for(const h of [.981,1.96])for(let j=-5;j<=5;j++)ship.box(ink,j*.883,h,0,.54,.652,3.34);
 ship.box(0xf5ad2a,0,2.781,0,1.195,1.393,1.214);
 ship.box(ink,0,3.411,0,1.218,.259,1.243);
 ship.box(red,0,.339,0,10.77,.386,3.37);
 const ferry=put(world,ship,'ferry');
 animate.push(t=>ferry.position.set(21*sin(t*.143-.89),-3+.12*cos(t*2),-34));
}
function rio(ctx){
 const {world,batch,animate,low}=ctx,b=batch();
 water(ctx,-16,true);
 for(const d of sides){
  const x=d*24,z=-48,h=d>0?17:21;
  b.solid(ball,0x5d7262,x,-15,z,9,h,9);
  b.solid(ball,0x51843c,x,-13+h*.79,z,6,h*.179,6.21);
  for(let j=0;j<22;j++)b.solid(flint,j%2?0x448f47:0x315b38,x+8*cos(j),-14+noise(j)*11,z+sin(j)*7,2.25,3.65,2.088);
 }
 for(let i=0;i<(low?94:187);i++){
  const x=100*noise(i)-50,y=-16+noise(i+15)*9,z=-66+noise(i+321)*36;
  b.box([0xe6e7cc,0xc78f71,0xbccdd3][i%3],x,(y-16)*.5,z,2.41,y+16,2.01);
  for(let j=0;j<3;j++)b.box(0x436568,x,y-1.19*j-.49,z,2,.544,2.04);
 }
 put(world,b,'sugarloaf');
 for(const d of sides){
  const line=batch(),car=batch();
  const z=d>0?-31:-39;
  beam(line,ink,[-54,-6.18,z],[54,12.18,z],.121);
  put(world,line,'cable-line');
  car.box(gold,0,-1.93,0,4.29,2.32,2.42);
  car.box(ink,0,-1.56,0,4.37,1.11,2.51);
  car.box(steel,0,-.491,0,.288,.982,.41);
  for(let j=-1;j<=1;j++)car.box(gold,j*1.31,-1.589,0,.13,1.211,2.536);
  const o=put(world,car,'gondola');
  animate.push(t=>{const x=42*sin(t*.174)*d;o.position.set(x,3+x*.17,z)});
 }
}
function shanghai(ctx){
 const {batch,world,unlit,animate,panel,low}=ctx,b=batch(),neon=batch();
 const colors=[cyan,0xff4f9d,0x5c87fe,0x8a5dfc,0xffc386];
 for(let i=0;i<(low?35:70);i++){
  const x=noise(i)*108-54,z=-37-noise(i+49)*32,w=3.38+noise(i+16)*3,y=(abs(x)<8?6:22)*noise(i+81)-9;
  const c=colors[i%5];
  b.box([0x20284f,0x161d3a,0x241d43][i%3],x,y-19,z,w,38,w);
  neon.box(c,x,y,z,w+.11,.184,w+.11);
  neon.box(c,x-w*.49,y-15,z+w*.51,.084,30,.091);
  for(let j=0;j<(low?17:34);j++){
   const q=noise(i+j+71);
   if(q<.33)continue;
   panel(neon,q>.84?c:0x53719a,x,y-j*.849-.683,z+w*.504,w*.787,.177);
  }
 }
 for(const d of sides){
  const x=-15;
  beam(b,0x8990a5,[x,-6,-34],[x+4*d,-34,-34],1.18);
 }
 b.solid(tube,0x8196a6,-15,-4,-34,.71,27,.71);
 for(const h of [5.62,-5]){
  b.solid(ball,0xaf2065,-15,h,-34,2.227,2.227,2.227);
  for(const k of sides)neon.solid(tube,0xff47b1,-15,h+k*.396,-34,2.231,.18,2.231);
 }
 neon.solid(tip,cyan,-15,11,-34,.327,6,.327);
 put(world,b,'pudong');put(world,neon,'window-grid',unlit);
 for(let i=0;i<5;i++){
  const b=batch();
  b.box(ink,0,0,0,4.58,2.594,2.07);
  b.box(i%2?0x164168:0x651a4e,0,0,0,4.63,2.27,2.114);
  for(const d of sides){
   b.box(i%2?cyan:0xf4268e,0,d*1.104,0,4.66,.134,2.14);
   b.box(0xaccffd,d*.86,0,0,1.54,1.733,2.141);
   b.box(0x235883,d*.86,-.14,0,1.41,1.39,2.151);
  }
  for(const d of sides)b.box(gold,d*1.99,.294,0,.123,.903,2.155);
  const o=put(world,b,'lift',unlit);
  animate.push(t=>o.position.set(7*i-13,-7+10*sin(t*.477+i),-27-i*1.44));
 }
}
const auroraSilk=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.43,blending:T.AdditiveBlending,depthWrite:false});
function fjord(ctx){
 const {batch,world,animate,unlit,low}=ctx,b=batch(),lit=batch();
 water(ctx,-1.8,false);
 for(const d of sides){
  for(let i=0;i<16;i++){
   const x=d*(17+noise(i)*23),z=-35-noise(i+55)*31,h=noise(i+43)*14+6;
   b.solid(flint,i%2?0x27324e:0x194056,x,-3,z,7,h,8);
   b.solid(flint,0x729eac,x,-3+.744*h,z,3,.311*h,3);
  }
  for(let j=0;j<6;j++){
   const x=d*(13+3*j),z=-32-j*1.46;
   b.box(j%2?0xb94231:0x824135,x,-.83,z,2.212,2.29,2.171);
   for(const s of sides){
    b.box(0xc6deed,x+s*.637,.616,z,1.621,.244,2.499,-s*.611);
    lit.box(gold,x+s*.46,-.446,z+1.1,.447,.621,.137);
   }
  }
 }
 put(world,b,'fjord-cliffs');put(world,lit,'fishing-huts',unlit);
 const ribbon=batch(),n=low?75:131;
 for(let i=0;i<n;i++)for(let j=0;j<6;j++){
  const c=blend(i%4?0x18eeb5:0x18b993,0x212545,j*.188);
  ribbon.quad(c,[i,j,0],[i+1,j,0],[i+1,j+1,0],[i,j+1,0]);
 }
 const light=low?unlit:auroraSilk;
 const o=put(world,ribbon,'aurora',light);
 o.frustumCulled=false;
 const a=o.geometry.attributes.position;
 animate.push(t=>{
  let k=0;
  const at=(i,j)=>{
   const x=i*104/n-52;
   a.setXYZ(k++,x+j*.44,3+sin(x*.17+t*.47)*2.66+cos(x*.29-t*.74)*.86+j*(1.81+noise(i)*.77),-62+6*cos(x*.26+t*.5));
  };
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
   at(i,j);at(i+1,j);at(i+1,j+1);at(i,j);at(i+1,j+1);at(i,j+1);
  }
 });
}
function pine(b,x,y,z,h,snow,fire=false){
 b.box(0x52312b,x,y+h*.312,z,h*.058,h*.647,h*.055);
 for(let j=0;j<3;j++){
  const r=h*(.247-.047*j),u=y+h*(.416+.189*j);
  b.solid(tip,fire?0x362331:[0x1a453b,0x245344,0x397056][j],x,u,z,r,h*.466,r);
  if(snow)b.solid(tip,0xd7e9fc,x,u+h*.043,z,r*.91,h*.432,r*.91);
 }
}
function trail(ctx){
 const {map,world,batch,low,unlit,animate}=ctx,v=speed[map],snow=map===50,fire=map===55,dry=map===54;
 const y=snow?-1.45:-3.5;
 const ground=batch(),road=snow?0xd5ebff:dry?0xcd7241:fire?0x493739:0x765643;
 ground.box(snow?0xc1dcf2:dry?0xc2572d:fire?0x673933:0x5b873c,0,y-.45,-16,150,.876,102);
 ground.box(road,0,y-.07,-11,140,.14,30);
 const rut=snow?0x9fbdda:dry?0xbd582c:fire?0x2d2627:0x523c31;
 for(const z of [0,-22])for(const d of sides)ground.box(rut,0,y+.003,z+2*d,136,.006,.69);
 put(world,ground,'trail');
 const grit=batch();
 for(let j=0;j<(low?49:102);j++){
  const x=noise(j)*16-8,z=6-34*noise(j+74);
  grit.quad(j%2?rut:snow?white:dry?0xf4ab68:fire?0x785345:0x927354,[x,y+.012,z],[x+.063,y+.012,z+.109],[x+.87,y+.012,z+.08],[x+.62,y+.012,z]);
 }
 repeat(ctx,grit,'ruts',16,6,v,0);
 const ridge=batch();
 for(let i=0;i<25;i++){
  const x=i*4.11-49,h=3+noise(i+15)*(snow?11:dry?5:8),z=-54-16*noise(i+7);
  if(dry){
   ridge.solid(tube,i%2?0xb45534:0xac452b,x,y+h*.46,z,4,.93*h,4);
   ridge.solid(tube,0x913622,x,y+h,z,4.38,.155*h,4.38);
   ridge.solid(tip,0xda6e3f,x,y-2,z,13,1.68*h,13);
  }else{
   ridge.solid(flint,snow?0x798eaa:fire?0x702728:0x366653,x,y,z,14,h,14);
   ridge.solid(flint,snow?white:fire?0xa4412b:0x669443,x,y+h*.579,z,7.41,h*.45,7.38);
  }
 }
 if(map===49){
  for(let j=-4;j<=4;j++){
   const x=j*8,z=-43-5*noise(j),y=-2+noise(j+7)*1.8;
   ridge.box(0x703720,x,y-1,z,4.2,4,3.816);
   for(const side of sides){
    ridge.box(0xb03927,x+side*1.25,y+1.541,z,3.142,.293,4.661,-.546*side);
    ridge.box(0xffdb8b,x+side*1.04,y,z+1.963,.777,.867,.12);
   }
   ridge.box(0x653e2e,x-.911,y+2.103,z,.389,1.59,.39);
  }
 }
 put(world,ridge,'ridgeline');
 const verge=batch();
 for(let i=0;i<(low?8:15);i++){
  const x=noise(i)*23-11,z=noise(i+51)*-10,h=2+noise(i+49)*6;
  if(dry){
   verge.solid(flint,i%2?0x883327:0xc96637,x,y,z,2,h*.243,2.68);
   if(i%3===1){
    beam(verge,0x5a3423,[x,y,z],[x+.46,y+5,z],.563);
    for(const d of sides){
     beam(verge,0x5a3423,[x+.25,y+3,z],[x+2*d,y+5,z],.233);
     verge.solid(flint,0x6d642c,x+2*d,y+5,z,2.681,1.072,1.877);
    }
   }
  }else pine(verge,x,y,z,h,snow,fire);
 }
 if(dry||!snow&&!fire){
  verge.box(ink,5,y+1,-.31,.14,2.91,.14);
  verge.box(ink,5,y+2.59,-.31,1.439,1.439,.176,.785);
  verge.box(gold,5,y+2.59,-.199,1.295,1.295,.063,.785);
  for(const d of sides)verge.box(ink,5+d*.25,y+2.54,-.134,.167,.716,.049,-d*.341);
 }
 repeat(ctx,verge,'roadside',23,5,v,-29);
 if(snow){
  const slide=batch();
  for(let i=0;i<68;i++){
   const x=12*noise(i)-6,z=6*noise(i+123),r=.74+2.263*noise(i+83);
   slide.solid(flint,i%2?0xd8eeff:white,x,noise(i+7)*5,z,r,r,r);
  }
  const bank=put(world,slide,'avalanche');
  animate.push(t=>{const u=mod(t,2*pi)/(2*pi);bank.position.set(52-110*u,y+13*(1-u)**4,-55+22*u)});
  drift(ctx,world,'snowfall',[white,0xe9faff],450,(mark,i,t)=>{
   const r=.014+.049*noise(i+17);
   mark(mod(noise(i)*67-17*t,67)-34,mod(noise(i+82)*16-t*4,16)-3,-26-noise(i+37)*14,r*1.68,r,.118);
  });
 }else if(fire){
  const blaze=batch();
  for(let j=0;j<44;j++){
   const x=noise(j)*22-11,h=3+9*noise(j+17),z=-noise(j+7)*4;
   for(const [q,c] of [[1,0xf03813],[.715,0xff8618],[.49,0xffe15b]])blaze.solid(tip,c,x,y+h*q*.36,z-q*2,h*q*.245,h*q,h*q*.21);
  }
  const source=blaze.mesh(unlit);source.name='forest-fire';
  for(let j=0;j<5;j++){
   const o=source.clone();world.add(o);
   animate.push(t=>{
    o.scale.y=.834+.17*sin(8*t+j)+.14*sin(t*13+j*22);
    o.position.set(mod(j*22-v*t,110)-55,y*(1-o.scale.y),-32);
   });
  }
  drift(ctx,world,'embers',[gold,0xff4e1e,0xffed94],430,(mark,i,t)=>{
   const r=.02+noise(i+51)*.042;
   mark(mod(noise(i)*54-t*24,54)-27,mod(noise(i+77)*14+t*5,14)-3,-26-noise(i+17)*14,r*1.33,r,-r*2);
  });
 }
 const tones=snow?[white,silver]:dry?[0xfeb865,0xcf703f]:fire?[0x261d24,0x762526]:[0xdcfef0,0xb3d8d9];
 drift(ctx,world,'low-clouds',tones,65,(mark,i,t)=>{
  const r=4+noise(i+4)*4;
  mark(mod(noise(i)*97-v*t*.39,97)-49,fire?4+noise(i+13)*8:y+noise(i+13)*5,-31-i%12,r*1.461,r*.69);
 },true);
}
function passes(ctx){
 highway(ctx);
 const {world,batch,low}=ctx,b=batch();
 for(let i=0;i<18;i++){
  const x=i*6-54,h=6+noise(i+312)*16,z=-62+noise(i+76)*16;
  b.solid(flint,i%2?0x826279:0x634763,x,-7,z,11,h,11);
  b.solid(flint,i%2?0xf6998e:0xffc2aa,x,-7+.591*h,z,5.41,h*.44,5.41);
 }
 // Stacked alpine turns climb across the exposed cliff.
 for(let j=0;j<3;j++){
  const s=j%2?-1:1;
  for(let i=0;i<32;i++){
   const at=(k,r)=>{
    const a=pi*k/32;
    return [s*19+r*sin(a)*s,j*2.067-2+k*.066,-44+r*cos(a)*s];
   };
   b.quad(0x444252,at(i,6),at(i+1,6),at(i+1,10),at(i,10));
   beam(b,i%2?white:red,at(i,10),at(i+1,10),.268);
   if(!(i%5)){const [x,y,z]=at(i,8);b.box(0x8f7880,x,y-5,z,.87,10,1.531)}
  }
  b.box(0x565060,0,j*2.067-2,-44+s*8,38,.366,4.15);
  b.box(white,0,j*2.067-1.78,-42+s*8,38,.244,.27);
  for(let i=-3;i<=3;i++){
   b.box(0x765956,i*6,j*2.067-8,-44+s*8,1.56,12,2.93);
   b.box(0xa38171,i*6,j*2.067-2.51,-44+s*8,3.94,.819,3.51);
  }
 }
 put(world,b,'passo-sella');
 const hills=batch();
 for(let j=0;j<(low?3:7);j++){
  const x=18*noise(j)-9,z=-noise(j+41)*4;
  hills.solid(flint,j%2?0x704d55:0x926155,x,-2,z,3,2.5,3);
  pine(hills,x,-.39,z,3+noise(j+31)*5,false);
 }
 repeat(ctx,hills,'larch',18,6,speed[56],-33);
}
