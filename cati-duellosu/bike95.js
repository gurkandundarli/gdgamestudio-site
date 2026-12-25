import * as T from './three.module.js';
import {garage,motoTunnel} from './moto75.js';
import {skyConditions} from './ballistics.js';
import {roadClock} from './race85.js';
import {sides,put,steel,silver,ink} from './landscape65.js';
const {sin,cos,abs,max,min,PI}=Math;
const {smoothstep:smooth,clamp}=T.MathUtils;

// Distances are metres. Road time already integrates the boost ramp.
// Both tyres cross each seam at the same coordinate, one wheelbase apart.
// The delayed, filtered sample is the displacement reaching the sprung mass.
function surface(x){
 const ripple=.014*sin(1.42*x)+.009*sin(2.15*x)+.005*sin(3.12*x+.6);
 const seam=max(0,cos(.492*x))**18;
 return ripple+.044*seam-.012*max(0,sin(.492*x))**6;
}
// Integrate the spin-down curve in seconds. Reconstruct the wheel phase
// from the impact time, so a seek into a slide matches continuous play.
function rollTime(g,t,fall){
 if(!fall)return t;
 const duration=g.cine?2.72*.54:1.34;
 const elapsed=fall*duration+(fall===1?max(0,(g.age||0)-(g.cine?2.72:1.34)):0);
 const time=max(0,elapsed-duration*.14),span=duration*.59;
 const u=min(1,time/span);
 const slip=span*u**3*(1-.5*u)+max(0,time-span);
 return g.roadTime!=null&&g.worldTime!=null?roadClock(g,g.worldTime-slip).time:t-slip;
}
export function suspension(out,g,map,far,t,x,f,hero,still){
 const crew=g.crew95?.[+far],d=far?-1:1;
 const {kind,wind}=skyConditions(map,g.turn);
 const tunnel=motoTunnel(t),wet=kind==='rain'||kind==='storm';
 const v=clamp((far?g.es:g.ps)||0,-1,1);
 const speed=still?20:clamp(crew?.speed??((g.rideSpeed??20)+3.7*v),0,55);
 const braking=abs((far?g.eStop:g.pStop)||0);
 const throttle=(far?g.eAccel:g.pAccel)??.476*sin(2.18*t+.3*d);
 const accel=still?0:clamp(min(braking?-braking:1,throttle),-1,1);
 const brake=max(0,-accel),drive=max(0,accel);
 const wheelTime=rollTime(g,t,far?g.eFall:g.pFall);
 const dist=still?0:20*wheelTime+x+(map===46?.43*sin(1.51*wheelTime):.42*sin(1.42*wheelTime));
 const phase=1.51*t+.16*d,turn=sin(phase)+.136*sin(phase*2.21);
 const gust=still?0:wind/9*(.64+.36*sin(3.1*t))*(1-.93*tunnel);
 const corner=hero||g.victory||(garage(g)&&g.view85);
 const curve=corner?.512:garage(g)?.342:g.chase?.336:.197;
 const input=still?0:clamp(crew?.steer??0,-1,1);
 const natural=curve*turn*clamp(.63+speed*.018,.38,1.21)+.045*gust+(still?0:g.bank||0);
 const lean=clamp(crew&&!still?crew.lean??natural:natural,-.684,.684);
 // Initial steering oscillation, front washout, then a low-side slide
 // with a short rebound on the engine guard and luggage.
 const slide=smooth(f,.122,.811);
 const shake=sin(PI*min(f/.48,1))*sin(23*f);
 const bounce=sin(PI*smooth(f,.716,.962));
 const bank=lean*(1-slide)-1.442*slide+.119*shake+.083*bounce;
 const yaw=(-.103*lean+.184*input-.013*gust)*(1-slide)+.84*smooth(f,.09,.99)+.15*shake;
 const steer=(-.236*lean+.145*input+.038*cos(phase)+.019*gust)*(1-slide)+.34*shake+.41*slide;
 const path=dist+.879*d,lag=.029*speed;
 const frontRoad=surface(path+.821)*(1-slide),rearRoad=surface(path-.821)*(1-slide);
 const frontFilter=.43*surface(path+.821-lag)+.24*surface(path+.821-1.85*lag);
 const rearFilter=.43*surface(path-.821-lag)+.24*surface(path-.821-1.85*lag);
 const fork=(frontFilter-.222*brake+.092*drive-.059*abs(lean))*(1-slide)-.098*shake;
 const rearDrop=(rearFilter-.054*brake-.105*drive-.057*abs(lean))*(1-slide)+.067*shake;
 const speedLoss=1-smooth(f,.1,.83);
 const rpm=clamp(1270+speed*131+920*drive-430*brake+87*sin(t*3.7),1120,7900);
 Object.assign(out,{clock:t,lane:crew?.lane??0,wet,tunnel,dist,speed,accel,steer,bank,yaw,
  brake,drive,slide,bounce,shake,fork,rearDrop,frontRoad,rearRoad,rpm:1150+(rpm-1150)*speedLoss,
  frontTravel:frontRoad-fork,rearTravel:rearRoad-rearDrop,rolling:still?0:speed*speedLoss});
}

// A shutter sweeps each spoke into a short sector while the axle, rotor,
// calliper and sidewall stay sharp. No temporal buffers or camera blur.
const smears=Array.from({length:16},(_,i)=>new T.MeshBasicMaterial({vertexColors:true,
 side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.016*i,forceSinglePass:true}));
export function wheelBlur(batch,spin,low){
 const b=batch(),n=low?10:20;
 for(const d of sides)for(let i=0;i<n;i++){
  const a=i*2*PI/n;
  const point=(r,u)=>[r*cos(a+u),r*sin(a+u),d*(r>.32?.109:.103)];
  for(let j=0;j<3;j++){
   const u=j*.106,v=u+.106,c=j===0?silver:j===1?steel:ink;
   b.quad(c,point(.113,u-.15),point(.463,u),point(.463,v),point(.113,v-.15));
  }
 }
 const sweep=put(spin,b,'radial-spoke-blur',smears[0]);
 return speed=>{
  sweep.visible=speed>5;
  sweep.rotation.z=.18*smooth(speed,5,34);
  sweep.material=smears[Math.round(15*smooth(speed,5,27))];
 };
}

// The reflection field follows the curved lens and camera. Generate sky,
// cloud banks, the mountain horizon and bright tunnel strips in one pass.
// A tinted ramp is also baked into the geometry for the CPU renderer.
export function visorGlass(neck){
 const geo=new T.SphereGeometry(1,24,12),norm=geo.attributes.normal;
 const colors=new T.BufferAttribute(new Float32Array(norm.count*3),3);
 for(let i=0;i<norm.count;i++){
  const y=norm.getY(i),h=smooth(y,-.11,.27);
  colors.setXYZ(i,.028+.074*h,.081+.253*h,.138+.412*h);
 }
 geo.setAttribute('color',colors);
 const glass=new T.MeshStandardMaterial({vertexColors:true,metalness:.41,roughness:.115});
 const weather=new T.Vector3();
 glass.customProgramCacheKey=()=> 'rider-visor-95';
 glass.onBeforeCompile=shader=>{
  shader.uniforms.sky95={value:weather};
  shader.fragmentShader='uniform vec3 sky95;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r95=inverseTransformDirection(reflect(normalize(vViewPosition)*-1.,normal),viewMatrix);
   float u95=r95.x*4.+r95.z*2.+sky95.x*.71;
   float v95=r95.y*7.+sin(u95)*.36;
   float clouds95=smoothstep(.25,1.15,sin(u95)+.55*cos(u95*3.+v95)+sin(v95*2.8));
   float edge95=smoothstep(-.025,.06,r95.y-.034*sin(4.*u95)-.025*sin(7.*u95));
   vec3 skyColor95=mix(vec3(.05,.26,.48),vec3(.78,.89,.97),.76*clouds95);
   vec3 mirror95=mix(vec3(.016,.033,.06),skyColor95,edge95)*(1.-.72*sky95.z);
   float bars95=smoothstep(.78,.98,cos(12.*r95.x+sky95.x*19.))*smoothstep(.02,.21,r95.y);
   mirror95=mix(mirror95,vec3(.022,.041,.064)+bars95*vec3(.98,.66,.29),sky95.y);
   outgoingLight=.38*outgoingLight+mirror95*.82;
   #include <opaque_fragment>
  `);
 };
 const lens=new T.Mesh(geo,glass);
 lens.name='iridium-visor';lens.scale.set(.402,.217,.451);lens.position.set(.164,.042,0);
 neck.add(lens);
 geo.addEventListener('dispose',()=>glass.dispose());
 return (t,tunnel,night)=>weather.set(t,tunnel,+!!night);
}
