import * as T from './three.module.js';
import {roadY} from './moto75.js';
import {roadOffset} from './pass85.js';
import {ink,steel,red,rubber,silver,white,paint,tube,node,put,beam,front,mod} from './landscape65.js';
const {sin,atan,abs,PI}=Math;
// x is longitudinal, z is across the carriageway. Never synthesize an
// opponent position here: wheels, steering and doors are scenery only.
const traffic=[
 [3.28,12,-18,0x296db0,0],[-25.41,13,12,0xd24928,1],
 [-8,-18,29,0xeeb324,0],[-14,10,17,0x2a94a0,0],
 [-25.41,13,68,0xecebf2,0],[3.28,12,45,0xe93137,1],
 [-18,-19,81,0x4664d2,0],[-4,-22,9,0xd35151,0]
];
// Opposing traffic, slow lorries and other cars all move in world time.
// A reconnect or seek reconstructs the same placement on either side.
export function trafficPose(i,elapsed,roadTime,seat=0){
 const [lane,speed,phase]=traffic[i],dir=speed>0?1:-1;
 const x=mod(phase+elapsed*speed-20*roadTime+57,114)-57;
 const z=(seat===1?-22-lane:lane)+roadOffset(x,roadTime);
 const yaw=(dir<0?PI:0)-atan(5*(roadOffset(x+.1,roadTime)-roadOffset(x-.1,roadTime)));
 // Oncoming vehicles already turn around at the parent. The axle still
 // rotates forward in its own local coordinates.
 return {x,z,yaw,spin:-abs(speed)*elapsed/(traffic[i][4]?.445:.306)};
}
// Taper the shoulder and greenhouse around a low bonnet. The roofline
// remains below the sight corridor, even on the taller estate variant.
function sportback(b,glow,color,estate,low){
 const pane=0x224363,roof=estate?1.149:1.121;
 const tail=estate?-1.419:-.932;
 const sections=[
  [-2.226,.731,.673],[-2.09,.857,.797],[-1.41,.944,.821],[-.43,.894,.761],
  [.782,.913,.762],[1.417,.94,.796],[2.086,.801,.669],[2.234,.655,.602]
 ];
 const nose=sections.at(-1),rear=sections[0];
 for(const d of [-1,1]){
  const face=(c,...pts)=>b.quad(c,...(d>0?pts:pts.reverse()));
  const shell=([x,w,h])=>[[x,.212,w*d*.874],[x,.358,w*d*.963],[x,h-.093,w*d],[x,h,.892*w*d],[x,h+.031,0]];
  for(let j=1;j<sections.length;j++){
   const prev=shell(sections[j-1]),next=shell(sections[j]);
   for(let k=0;k<4;k++)face(k===0?ink:color,prev[k],next[k],next[k+1],prev[k+1]);
  }
  // Both end caps have slightly different widths and heights.
  for(const row of [nose,rear]){
   const rings=shell(row);
   for(let j=0;j<3;j++){
    const a=rings[j],c=rings[j+1],v=[[a[0],a[1],0],a,c,[c[0],c[1],0]];
    face(j===1?rubber:color,...(row===nose?v.reverse():v));
   }
  }
  const p=(x,h,w)=>[x,h,d*w];
  const A=p(-1.655,.746,.81),B=p(1.226,.728,.796),C=p(.306,roof,.632),D=p(tail,roof,.63);
  face(pane,A,B,C,D);
  face(0x395c73,B,p(1.226,.828,0),p(.306,roof+.028,0),C);
  face(pane,D,p(tail,roof+.028,0),p(-1.655,.846,0),A);
  face(color,C,p(.306,roof+.028,0),p(tail,roof+.028,0),D);
  beam(b,color,A,D,.061);beam(b,color,B,C,.048);
  beam(b,color,C,D,.048);
  beam(b,ink,p(-.288,.747,.818),p(-.419,roof,.657),.052);
  b.box(pane,.62,.88,d*.968,.207,.103,.236);
  if(!low){
   beam(b,0x7f9bab,p(-1.51,.771,.84),p(1.11,.732,.823),.018);
   beam(b,ink,p(-.697,.334,.916),p(.802,.334,.903),.053);
   b.box(silver,-.116,.637,d*.918,.156,.034,.026);
   if(estate)beam(b,steel,p(-1.42,1.19,.516),p(.199,1.19,.516),.036);
   else beam(b,ink,p(-2.146,.863,0),p(-2.146,.863,.854),.068);
  }
  beam(glow,0xe4f9ff,p(2.239,.534,.39),p(2.103,.593,.794),.077);
  beam(glow,0xff352b,p(-2.246,.572,.104),p(-2.234,.56,.708),.059);
  beam(glow,red,p(-2.236,.56,.716),p(-2.08,.61,.871),.074);
 }
 b.box(silver,-2.24,.421,0,.039,.135,.512);
 b.box(ink,2.231,.352,0,.064,.184,.733);
}
function makeVehicle(parent,index,batch,unlit,low,axles){
 const [,,_,color,truck]=traffic[index],b=batch(),glow=batch(),frame=node(parent,truck?'freight85':'coupe85');
 const wheels=[],r=truck?.445:.306,span=truck?1.04:.87;
 const pane=0x24435c;
 function axle(x){
  const wheel=node(frame,'axle85',x,r,0);
  wheels.push(wheel);
  if(axles[truck]){wheel.add(axles[truck].clone());return}
  const w=batch();
  for(const d of [-1,1]){
   const z=d*span;
   w.solid(tube,rubber,0,0,z,r,.217,r,front);
   w.solid(tube,steel,0,0,z+.11*d,r*.665,.024,r*.665,front);
   if(!low)for(let k=0;k<3;k++)w.box(silver,0,0,z+.131*d,r*.124,r*1.22,.026,k*PI/3);
  }
  axles[truck]=put(wheel,w,'rubber85');
 }
 if(truck){
  for(const x of [-3.35,-2.36,1.32,3.35])axle(x);
  b.box(ink,0,.63,0,8.95,.42,2.08);
  b.box(0xd4d9d9,-1.23,2.34,0,6.34,2.99,2.29);
  b.box(color,3.37,1.97,0,2.26,2.34,2.3);b.box(color,3.52,3.27,0,1.63,.46,2.1,-.18);
  b.box(pane,4.39,2.51,0,.25,.92,2.19,.046);
  b.box(ink,4.515,1.35,0,.14,1.07,1.7);
  for(let i=0;i<4;i++)b.box(silver,4.6,1.07+.192*i,0,.04,.061,1.47);
  for(const d of [-1,1]){
   // Vertical door seals, hinge pins and the split reflective lower bar.
   b.box(steel,-4.419,2.355,.026*d,.074,2.981,.051);
   b.box(silver,-4.445,2.318,.596*d,.071,2.697,.079);
   b.box(ink,-4.396,2.318,1.12*d,.154,2.958,.093);
   b.box(white,-4.492,.521,.513*d,.168,.152,1.034);
   glow.box(0xff3432,-4.582,.526,.657*d,.029,.131,.609);
   if(!low)for(let j=0;j<3;j++){
    b.box(silver,-4.506,1.321+j*1.044,1.036*d,.094,.104,.267);
    b.box(steel,-4.49,1.32+j*1.043,.596*d,.052,.099,.186);
   }
   b.box(pane,3.89,2.43,1.165*d,.88,1.14,.037);
   b.box(color,-1.24,1.45,1.16*d,6.29,.54,.035);
   b.box(ink,4.04,2.41,1.38*d,.23,.52,.14);
   beam(b,steel,[4.37,2.8,d*1.05],[4.13,2.73,d*1.39],.055);
   for(let i=0;i<4;i++)b.box(i===2?0xffc936:ink,-2.67+.56*i,2.64,d*1.167,.37,1.03,.049,-.48);
   glow.box(0xfffac6,4.52,1.05,.968*d,.081,.23,.38);
   glow.box(red,-4.534,.782,.925*d,.13,.18,.38);
   for(let j=0;j<7;j++)glow.box(0xffbe29,-4+j,.85,1.16*d,.17,.075,.049);
  }
 }else{
  // The roadster roof stays below the entire scope-to-torso corridor.
  axle(-1.33);axle(1.33);
  sportback(b,glow,color,index===3||index===6,low);
 }
 b.box(0x242634,0,.01,0,truck?9.2:4.43,.018,span*2.13);
 put(frame,b,'body85',low?undefined:paint).castShadow=true;
 put(frame,glow,'running-lights85',unlit);
 return {frame,wheels};
}
export function roadFleet(parent,batch,unlit,low){
 const group=node(parent,'pursuit85'),models=[];
 // Wheel batches are identical on every axle of a given vehicle type.
 // Build the fleet once during map preparation, never during a camera cut.
 const axles=[];
 for(let i=0;i<(low?5:traffic.length);i++)models.push(makeVehicle(group,i,batch,unlit,low,axles));
 group.visible=false;
 return (g,t,quiet)=>{
  const parade=Number.isFinite(g.garage75);
  group.visible=!!g.chase&&!quiet&&!g.showFly&&(!parade||!!g.view85);
  if(!group.visible)return;
  const clock=g.worldTime??g.t??0;
  for(let i=0;i<(low?5:traffic.length);i++){
   const pose=trafficPose(i,clock,t,g.seat85);
   const car=models[i];
   const {frame,wheels}=car;
   // No foreground silhouettes in the firing corridor. Keep full traffic
   // during forward views. Outer lanes stay beyond the two motorcycles.
   const outer=i<2||i===4||i===5;
   const forward=!!g.view85&&!g.cine&&!g.victory&&(parade||!g.zoom&&['hide','incoming','return','recover'].includes(g.phase));
   frame.visible=abs(pose.x)<(low?41:54)&&(outer||forward||abs(pose.x)>11)
    &&(forward||pose.z<1||abs(pose.x-(g.px||0))>9);
   if(!frame.visible)continue;
   frame.position.set(pose.x,roadY+.014,pose.z);frame.rotation.y=pose.yaw;
   frame.rotation.z=.002*sin(pose.x*1.7+i);
   for(const wheel of wheels)wheel.rotation.z=pose.spin;
  }
 };
}
