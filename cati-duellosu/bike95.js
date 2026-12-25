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
 // Tuck affects the actual target silhouette. Even with reduced motion
 // enabled, preserve the driver's pose while disabling incidental sway.
 const tuck=clamp((far?g.eTuck:g.pTuck)||0,0,1)*(1-smooth(f,0,.21));
 const gustLoad=still||!crew?0:smooth(speed,20,34);
 const sync=still||!crew||f?0:clamp((far?g.eSync:g.pSync)||0,0,1);
 const chatter=still?0:clamp(crew?.jolt||0,0,1);
 const assist=clamp((far?g.eBrace:g.pBrace)||0,0,1)*(1-smooth(f,0,.25));
 const kick=still?0:clamp((far?g.eRecoil:g.recoil)||0,0,1);
 const age=(g.t??t)-((far?g.eLoad:g.pLoad)??-5);
 const check=still?0:smooth(age,.14,.31)*(1-smooth(age,.41,.75));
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
 // The fork loads first on a lane-edge strike, then the rear unit
 // compresses as the back wheel crosses the same patch of rough road.
 const edge=chatter*.076,settle=tuck*.047;
 const fork=(frontFilter-.222*brake+.092*drive-.059*abs(lean)-settle+edge*sin(4.12*path))*(1-slide)-.098*shake;
 const rearDrop=(rearFilter-.054*brake-.105*drive-.057*abs(lean)+settle*.38+edge*sin(4.12*(path-1.642)))*(1-slide)+.067*shake;
 const speedLoss=1-smooth(f,.1,.83);
 const rpm=clamp(1270+speed*131+920*drive-430*brake+87*sin(t*3.7),1120,7900);
 Object.assign(out,{tuck,sync,gustLoad,chatter,crew:!!crew,assist,kick,check,clock:t,lane:crew?.lane??0,wet,tunnel,dist,speed,accel,steer,bank,yaw,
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

// One mesh contains two tyre footprints and a longer shade below the sump.
// Four-channel colour gives WebGL a continuous feather. The small colour
// gradient keeps contact points legible in the opaque CPU path too.
const rubberShadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,
 side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
export function contact105(mount){
 const points=[],rgba=[],index=[];
 function oval(x,h,rx,rz,opacity){
  const start=points.length/3,segments=16;
  for(let j=0;j<3;j++){
   const size=[0,.51,1][j];
   const tint=[.004,.011,.034][j];
   for(let i=0;i<segments;i++){
    const a=i*PI/8;
    points.push(x+size*rx*cos(a),h,size*rz*sin(a));
    rgba.push(tint,tint*1.48,tint*2.32,opacity*[1,.72,0][j]);
    if(!j)continue;
    const p=start+j*segments+i,q=start+j*segments+(i+1)%segments;
    index.push(p-segments,p,q);
    if(j===2)index.push(q,q-segments,p-segments);
   }
  }
 }
 oval(0,.042,2.47,.68,.64);
 oval(1.61,.044,.461,.242,.96);
 oval(-1.61,.044,.51,.316,.98);
 const g=new T.BufferGeometry();
 g.setIndex(index);
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
 const contact=new T.Mesh(g,rubberShadow);
 contact.name='contact-patch';mount.add(contact);
 return contact;
}

// Simulate a dipped beam, two projector hot spots and the tail light's
// broken reflection in one additive draw. No light/shadow passes are added.
// Every patch is an ellipse with a separately lit centre and falloff ring.
export function roadLights105(mount,low){
 const points=[],rgba=[],index=[];
 const light=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true});
 function oval(x,z,rx,rz,warm){
  const base=points.length/3,n=low?10:16;
  points.push(x,.057,z);
  rgba.push(...warm,1);
  for(let j=0;j<n;j++){
   const a=2*PI*j/n;
   points.push(x+cos(a)*rx,.057,z+sin(a)*rz);rgba.push(0,0,0,0);
   index.push(base,base+j+1,base+(j+1)%n+1);
  }
 }
 oval(7.28,0,5.7,1.989,[.34,.57,.79]);
 oval(6.25,-.39,3.93,.72,[.91,.91,.77]);
 oval(6.51,.39,4.29,.81,[.77,.9,1.06]);
 const tail=points.length/3;
 oval(-3.33,0,1.89,.39,[0,0,0]);
 if(!low)for(let i=0;i<7;i++){
  oval(-2.1-.41*i,.083*sin(i*13.49),.119+.045*sin(i*22.5),.19+.081*cos(3.54*i),[0,0,0]);
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(points,3),color=new T.Float32BufferAttribute(rgba,4);
 geo.setIndex(index);geo.setAttribute('position',pos);geo.setAttribute('color',color);
 geo.boundingSphere=new T.Sphere(new T.Vector3(2.1,0,0),13);
 pos.setUsage(T.DynamicDrawUsage);color.setUsage(T.DynamicDrawUsage);
 const lamps=new T.Mesh(geo,light);lamps.name='running-beam';mount.add(lamps);
 geo.addEventListener('dispose',()=>light.dispose());
 const n=low?11:17;
 return (s,dark,f,assist)=>{
  const {wet,bank,steer,yaw,brake,dist,tunnel}=s;
  const braking=brake>.235,blue=assist>0&&!braking,signal=braking||blue;
  lamps.visible=f<.2&&(!low||dark>.12);
  lamps.rotation.y=yaw;
  if(!lamps.visible)return;
  const dip=1-.26*brake+.055*s.drive,turn=.82*steer-.13*bank;
  const strength=(signal?(blue?assist:brake):.034)*(.21+.62*dark+.23*(wet?1-tunnel:0));
  light.opacity=.084+.52*dark;
  // Angle the beam with the front wheel. The rear reflection stays on
  // the rear tyre line even while the front telelever countersteers.
  for(let i=0;i<tail;i++){
   const x=points[i*3],lead=x-1.85;
   pos.setXYZ(i,1.85+dip*lead,.056,points[3*i+2]-turn*lead);
  }
  const inv=strength/light.opacity;
  for(let i=tail;i<pos.count;i+=n){
   const k=i===tail?.8:(.55+.354*sin(dist*2.38+i))*(wet?1-tunnel:.16);
   const amount=inv*k;
   color.setXYZ(i,blue?.024*amount:1.04*amount,blue?.79*amount:.035*amount,blue?amount:.014*amount);
  }
  // Skip the rear lobe completely when its contribution is negligible.
  geo.setDrawRange(0,signal||!low?index.length:9*(n-1));
  pos.needsUpdate=true;color.needsUpdate=true;
 };
}
