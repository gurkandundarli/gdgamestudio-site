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
 return {x,z,yaw,spin:-speed*elapsed/(traffic[i][4]?.445:.306)};
}
function makeVehicle(parent,index,batch,unlit,low,axles){
 const [,,_,color,truck]=traffic[index],b=batch(),glow=batch(),frame=node(parent,truck?'freight85':'coupe85');
 const wheels=[],r=truck?.445:.306,span=truck?1.04:.87;
 const pane=0x24435c,glint=0x8ac8da;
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
  b.box(ink,0,.335,0,4.45,.218,1.76);
  b.box(color,0,.579,0,4.39,.43,1.79);
  b.box(color,1.61,.764,0,1.16,.154,1.706,-.062);
  b.box(pane,-.28,.914,0,1.95,.38,1.617);
  b.box(pane,.886,.897,0,.701,.33,1.53,-.47);
  b.box(pane,-1.269,.865,0,.607,.37,1.52,.38);
  b.box(color,-.284,1.118,0,1.605,.075,1.617);
  b.box(ink,2.201,.412,0,.068,.214,.932);
  b.box(silver,-2.217,.468,0,.046,.15,.54);
  for(const side of [-1,1]){
   b.box(color,-.356,.89,side*.819,.086,.42,.042,.12);
   b.box(pane,.62,.88,side*.968,.207,.103,.236);
   b.box(glint,.32,1.035,side*.815,.493,.049,.023,-.055);
   b.box(ink,.14,.433,side*.91,1.624,.117,.03);
   glow.box(0xfffae4,2.177,.646,side*.638,.108,.127,.456);
   glow.box(0xff2623,-2.192,.652,side*.631,.068,.112,.489);
  }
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
