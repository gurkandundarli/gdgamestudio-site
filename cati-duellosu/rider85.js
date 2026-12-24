import * as T from './three.module.js';
import {roadY} from './moto75.js';
import {sides,pi,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,ball,tube,rot,front,node,put,beam,rod,alloy,paint,leather,visor} from './landscape65.js';
const {sin,cos,sqrt,max}=Math;
const V=T.Vector3;
const shell=new T.SphereGeometry(1,16,10),up=new V(0,1,0),cuff=new T.CylinderGeometry(.81,1,1,9);
const titanium=0xa9b9c4,pearl=0xeaf2f2,graphite=0x313744;
const led=[63,6,91,79,102,109,125,7,127,111];
function dash85({batch,unlit},body){
 const panel=node(body,'tft-display',1.25,2.666);
 panel.rotation.z=-.427;
 const hood=batch(),labels=batch();
 hood.box(rubber,0,0,0,.085,.396,.735);
 hood.box(steel,-.044,0,0,.01,.363,.704);
 labels.box(0x081022,-.053,0,0,.012,.343,.688);
 hood.box(ink,-.063,.211,0,.216,.029,.77);
 for(const d of sides)hood.box(ink,-.059,.145,.374*d,.164,.131,.021);
 for(let j=0;j<19;j++)labels.box(j<15?0x245585:0x883344,-.063,.119,.032*j-.289,.012,.028,.025);
 labels.box(cyan,-.066,-.108,-.124,.01,.01,.343);
 for(let i=0;i<5;i++)labels.box(i===4?0x16406a:0x97f426,-.067,-.131,.07+i*.045,.014,.016,.033);
 labels.box(0x1d4d80,-.066,-.024,.239,.009,.131,.126);
 for(const [a,b] of [[.008,.23],[-.016,.205],[-.046,.242],[-.072,.247]])labels.box(cyan,-.073,a,b,.011,.034,.013,a);
 // Small vector legends stay legible without loading a typeface or canvas.
 const glyphs=[
  [[0,0],[0,1],[0,.48],[.86,1],[0,.48],[1,0]],
  [[0,0],[0,1],[.5,.42],[1,1],[1,0]],[[0,0],[1,1]],
  [[0,1],[0,0],[0,.47],[1,.47],[1,1],[1,0]]
 ];
 for(let i=0;i<glyphs.length;i++){
  const path=glyphs[i].map(([x,y])=>[-.069,-.144+y*.024,-.277+.023*i+.014*x]);
  for(let j=1;j<path.length;j++)beam(labels,pearl,path[j-1],path[j],.0036);
 }
 for(let i=0;i<3;i++)labels.box(silver,-.069,-.132,-.15+.044*i,.004,.007,.031);
 put(panel,hood,'display-visor',paint);
 put(panel,labels,'navigation',unlit);
 const bar=batch();bar.box(cyan,0,0,.5,.011,.021,1);
 const tach=put(panel,bar,'tachometer',unlit);tach.position.set(-.076,.119,-.302);
 // Repack the illuminated strokes into one dynamic draw, shared by CPU and GPU.
 const digits=batch();
 for(let i=0;i<21;i++)digits.quad(i<14?white:gold,[0,0,0],[0,0,0],[0,0,0],[0,0,0]);
 const speed=put(panel,digits,'speed-kmh',unlit);
 speed.frustumCulled=false;
 const pos=speed.geometry.attributes.position;pos.setUsage(T.DynamicDrawUsage);
 let previous=-1;
 return (mps,thrust)=>{
  const kmh=Math.min(199,Math.round(3.6*mps));
  tach.scale.z=.199+.0025*kmh+.052*thrust;
  if(kmh===previous)return;
  previous=kmh;
  let p=0;
  for(let n=0;n<3;n++){
   const bits=n===0&&kmh<100?0:led[Math.floor(kmh/10**(2-n))%10];
   for(let i=0;i<7;i++){
    const a=[0,1,1,0,-1,-1,0][i],b=[2,1,-1,-2,-1,1,0][i];
    const z=(n-1)*.127-.068+.042*a,y=.037*b,w=a?.009:.039,h=a?.035:.008;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     if(bits&(1<<i))pos.setXYZ(p++,-.075,y+v*h,z+u*w);else pos.setXYZ(p++,0,0,0);
    }
   }
  }
  pos.needsUpdate=true;
 };
}
// A convex mirror has a small moving road image. Two fading lane marks
// track road distance without a second scene render on handheld devices.
function mirrorFace(batch,unlit,mount){
 const a=batch(),marks=batch(),p=(z,y)=>[-.079,y,z];
 a.quad(0x85c6ec,p(-.209,.011),p(.209,.011),p(.146,.093),p(-.146,.093));
 a.quad(0x4f7a95,p(-.205,-.017),p(.205,-.017),p(.209,.011),p(-.209,.011));
 for(const [x,h] of [[-.124,.069],[.048,.043],[.115,.064]]){
  a.tri(0x496d8b,[-.081,.01,x-.061],[-.081,.01,x+.054],[-.081,h,x]);
 }
 a.quad(0x26394d,p(-.123,-.091),p(.123,-.091),p(.205,-.017),p(-.205,-.017));
 for(const k of sides)beam(a,silver,[-.084,-.019,.026*k],[-.084,-.089,.12*k],.006);
 put(mount,a,'mirror-glass',unlit);
 marks.box(white,-.085,0,0,.003,.023,.007);
 return put(mount,marks,'mirror-lane',unlit);
}
function controls85({batch,unlit},body){
 const hub=node(body,'steering',.923,2.36),bar=batch(),lights=batch(),mirrors=[];
 for(const d of sides){
  rod(bar,steel,[.121,-.171,.091*d],[-.034,.106,.26*d],.051);
  rod(bar,silver,[-.034,.106,.26*d],[-.215,.142,.935*d],.04);
  rod(bar,rubber,[-.147,.134,.627*d],[-.218,.145,.977*d],.056);
  bar.solid(tube,steel,-.21,.139,.981*d,.073,.059,.073,front);
  bar.box(ink,-.15,.144,.639*d,.171,.136,.108);
  lights.box(d>0?red:cyan,-.241,.158,.639*d,.024,.046,.048);
  beam(bar,graphite,[-.134,.154,.667*d],[.037,.121,.687*d],.043);
  beam(bar,graphite,[.037,.121,.687*d],[-.041,.085,1.073*d],.047);
  bar.box(pearl,-.029,.16,.914*d,.102,.201,.497,.224);
  lights.box(gold,.026,.164,.943*d,.021,.041,.352,.224);
  rod(bar,ink,[-.095,.179,.654*d],[.031,.479,.714*d],.022);
  rod(bar,ink,[.031,.479,.714*d],[.217,.61,.97*d],.022);
  const mount=node(hub,'mirror',.217,.613,.994*d),back=batch();
  back.solid(ball,rubber,0,0,0,.079,.156,.266);
  put(mount,back,'mirror-housing',paint);
  mirrors.push({mount,d,road:mirrorFace(batch,unlit,mount)});
 }
 bar.box(ink,0,.149,0,.135,.105,.261);
 put(hub,bar,'handlebars',alloy);put(hub,lights,'indicator-strip',unlit);
 return (steer,t,rough)=>{
  hub.rotation.y=steer;
  for(const {mount,d,road} of mirrors){
   mount.rotation.y=-.524*d+steer*.205+.012*sin(24*t+d);
   mount.rotation.z=-.197+rough*.67+.014*sin(15*t);
   mount.rotation.x=d*.115;
   const u=1-t*3.7+Math.floor(t*3.7);
   road.position.set(0,-.021-u*.053,steer*.129);
   road.scale.y=.15+u;
  }
 };
}
// Limbs share a unit-length local Y axis. The elbow lies on the intersection
// of two spheres. Offset its preferred bend direction away from the torso.
function reach(a,b,elbow,dir,pole,r,s){
 dir.subVectors(b,a);
 const span=max(.001,dir.length());
 dir.divideScalar(span);
 const along=T.MathUtils.clamp((span*span+r*r-s*s)/(2*span),0,span);
 pole.addScaledVector(dir,-pole.dot(dir)).normalize();
 elbow.copy(a).addScaledVector(dir,along).addScaledVector(pole,sqrt(max(0,r*r-along*along)));
}
const ray=new V();
function link(part,a,b){
 part.position.copy(a);ray.subVectors(b,a);
 part.scale.y=ray.length();
 part.quaternion.setFromUnitVectors(up,ray.normalize());
}
function limb({batch},parent,name,color,r,accent){
 const b=batch();
 b.solid(cuff,color,0,.486,0,r,.929,r);
 b.solid(ball,ink,0,.976,0,r*.856,.174,r*.856);
 b.solid(tube,graphite,0,.778,0,r*.93,.166,r*.93);
 b.solid(tube,accent,0,.666,0,r*.953,.044,r*.953);
 return put(parent,b,name,leather);
}
export function rider85(ctx,body){
 const {batch,far,unlit}=ctx,c=far?red:blue;
 const turnBars=controls85(ctx,body),dash=dash85(ctx,body);
 const rider=node(body,'adventure-rider',-.612,2.009),jacket=node(rider,'rider-spine');
 const neck=node(jacket,'rider-neck',.591,1.351);
 node(neck,'helmet-cam',.478,-.012);
 const suit=batch(),helmet=batch(),lens=batch(),light=batch(),legs=[],arms=[];
 suit.solid(ball,rubber,.031,.121,0,.392,.259,.446);
 suit.solid(ball,ink,.184,.448,0,.384,.654,.453,rot(0,0,-.379));
 suit.solid(ball,c,.292,.691,0,.382,.446,.539,rot(0,0,-.386));
 suit.solid(ball,rubber,.486,.993,0,.227,.246,.251);
 suit.solid(ball,graphite,-.129,.597,0,.241,.501,.367,rot(0,0,-.391));
 for(let i=0;i<5;i++)suit.box(i===2?silver:ink,-.373+.067*i,.381+.141*i,0,.101,.114,.481,-.394);
 suit.box(silver,.567,.629,0,.028,.588,.027,-.358);
 for(const d of sides){
  suit.solid(ball,ink,.317,.794,.434*d,.227,.211,.195);
  suit.solid(ball,pearl,.347,.814,.501*d,.212,.168,.161);
  suit.box(white,.092,.526,.436*d,.44,.079,.031,.39);
  helmet.solid(shell,graphite,-.014,-.019,d*.414,.118,.116,.049);
  helmet.solid(tube,silver,.011,-.021,d*.462,.059,.013,.059,front);
  helmet.box(c,-.046,.19,.378*d,.361,.069,.038,-.14);
  helmet.box(c,.282,-.21,.318*d,.257,.049,.039,.126);
  helmet.box(ink,.199,.346,.244*d,.211,.037,.089,.106);
  // Helmet vents, rear spoiler and reflective stripes.
  for(let j=0;j<3;j++)helmet.box(graphite,-.388-j*.013,.163-j*.048,.219*d,.036,.019,.083,.24,.361*d);
  helmet.box(c,-.402,-.106,.185*d,.094,.056,.187,-.192,.451*d);
  helmet.box(ink,-.354,.256,.128*d,.119,.042,.137,.521,.174*d);
  helmet.box(silver,-.38,.272,.124*d,.101,.019,.087,.521,.174*d);
  const hand=batch(),foot=batch();
  hand.solid(ball,ink,0,0,0,.145,.123,.147);
  for(let i=-1;i<=2;i++)hand.solid(ball,i===-1?graphite:steel,.037,.085,i*.052-.029,.093,.057,.031);
  hand.box(c,-.093,.046,.033*d,.063,.124,.159);
  foot.box(rubber,.105,.008,0,.541,.194,.282,-.086);
  foot.box(steel,.116,-.081,0,.551,.042,.289,-.075);
  foot.box(ink,.31,.044,0,.164,.121,.291,-.071);
  foot.box(white,-.057,.017,.141*d,.108,.079,.021);
  const a=limb(ctx,rider,'rider-upper-arm',c,.167,white),b=limb(ctx,rider,'rider-forearm',ink,.146,c);
  arms.push({a,b,hand:put(rider,hand,'rider-glove',leather),d});
  const plate=batch();
  plate.solid(ball,steel,.049,0,.079*d,.209,.182,.121);
  plate.box(titanium,.06,.041,.191*d,.16,.046,.022,-.21);
  legs.push({a:limb(ctx,rider,'rider-thigh',ink,.203,steel),b:limb(ctx,rider,'rider-shin',rubber,.168,c),
   foot:put(rider,foot,'rider-boot',leather),knee:put(rider,plate,'rider-knee',paint),d});
 }
 helmet.box(graphite,-.47,-.031,0,.024,.107,.211,-.091);
 helmet.box(c,-.488,-.028,0,.013,.032,.159,-.091);
 helmet.solid(shell,pearl,0,0,0,.482,.467,.45,rot(0,0,-.123));
 helmet.solid(shell,c,-.003,.291,0,.394,.191,.188);
 helmet.solid(ball,pearl,.306,-.184,0,.249,.168,.377);
 helmet.box(ink,.491,-.191,0,.12,.079,.338);
 helmet.box(c,.356,.312,0,.616,.053,.725,-.142);
 lens.solid(shell,0x184769,.164,.042,0,.402,.217,.451);
 light.box(0xa9e2f7,.558,.072,0,.015,.028,.241,-.32);
 put(jacket,suit,'riding-suit',leather).castShadow=true;
 put(neck,helmet,'enduro-helmet',paint).castShadow=true;
 put(neck,lens,'iridium-visor',visor);
 const glint=put(neck,light,'visor-glint',unlit);
 const joint=new V(),start=new V(),end=new V(),pole=new V(),dir=new V();
 const bike=body.parent,pose=new T.Quaternion(),relative=new T.Quaternion(),land=new T.Quaternion();
 const flight=new T.Euler(),p=new V(),finish=new V(),bounds=new T.Box3();
 return (t,steer,bank,accel,rough,speed,f,win,cue=0,jolt=0)=>{
  // A shoulder check and a brief left-hand signal accompany the passenger.
  // Use the same replicated gesture clock. Never release the throttle.
  const signal=smooth(cue,.025,.26)*(1-smooth(cue,.57,.89));
  const brace=sin(pi*jolt/.45);
  turnBars(steer,t,rough);dash(speed,accel);
  const release=smooth(f,.015,.44),drop=smooth(f,.12,.862),roll=smooth(f,.69,1);
  // Detach the rider from the rolling machine. Compute flight entirely in
  // road space so scrubbing the replay reconstructs the same separation.
  rider.position.set(-.612,2.009,0);rider.quaternion.identity();
  if(f){
   relative.copy(bike.quaternion).multiply(body.quaternion).invert();
   p.copy(rider.position).applyQuaternion(body.quaternion).add(body.position).applyQuaternion(bike.quaternion).add(bike.position);
   finish.set(.951+1.04*drop,2.052-1.55*drop*drop+.167*sin(pi*roll),1.947+.72*drop);
   p.lerp(finish,release);p.y+=.619*sin(pi*drop)+.23*sin(pi*release);
   p.sub(bike.position).applyQuaternion(pose.copy(bike.quaternion).invert()).sub(body.position).applyQuaternion(pose.copy(body.quaternion).invert());
   rider.position.copy(p);
   land.setFromEuler(flight.set(-.34-2.41*roll,-.131+.456*roll,-1.396-.127*roll,'YXZ'));
   rider.quaternion.slerp(pose.copy(relative).multiply(land),drop);
  }
  jacket.rotation.set(.196*bank+.041*sin(2.3*t)+.23*release,.236*bank-.332*release,.089*accel-.011*sin(10*t)+.056*win-.35*release+.28*roll,'YXZ');
  neck.rotation.set(-.48*bank-.241*drop,-.88*bank-.43*release,-.084*accel+.017*sin(t*4.1)-.29*release,'YXZ');
  neck.rotation.y+=.34*signal;neck.rotation.z-=.14*brace;
  jacket.rotation.y+=.055*signal;jacket.rotation.z-=.076*brace;
  glint.position.z=.116*sin(t*3.2);glint.visible=cos(2.6*t)>.03;
  for(const {a,b,d,hand} of arms){
   start.set(.33,.794,.452*d).applyQuaternion(jacket.quaternion);
   end.set(-.206, .14,.881*d).applyAxisAngle(up,steer);
   end.x+=.923+.612;end.y+=2.36-2.009;
   if(d===-1&&signal>0)end.lerp(finish.set(.59+.074*sin(17*cue),1.28+.052*sin(22*cue),-1.04),signal);
   if(release)end.lerp(finish.set(.62+.44*d-.52*roll,1.67-.93*roll,.886*d+.21*sin(f*8)),release);
   reach(start,end,joint,dir,pole.set(-.16,-1,.37*d),.651,.749);
   link(a,start,joint);link(b,joint,end);
   hand.position.copy(end);hand.rotation.set(.049*d+release*d,steer,-.086-.861*release+(d===-1?1.22*signal:0));
  }
  for(const {a,b,d,foot,knee} of legs){
   start.set(.02,.057,.317*d);
   end.set(.159,-1.063,.664*d);
   if(release)end.lerp(finish.set(.35+.52*d*roll,-1.544+.334*d*drop,.581*d-.28*roll),release);
   reach(start,end,joint,dir,pole.set(1,0,.27*d),.911,.922);
   link(a,start,joint);link(b,joint,end);
   knee.position.copy(joint);foot.position.copy(end);
   foot.rotation.z=-.8*release+.3*roll;
  }
  if(f>.09){
   // The rolling shoulder, boot and head touch in turn. Evaluate the posed
   // mesh only during a crash to keep all of them above the road.
   rider.updateWorldMatrix(true,true);
   bounds.setFromObject(rider,true);
   const lift=Math.max(0,roadY+.008-bounds.min.y);
   if(lift)rider.position.add(p.set(0,lift/body.parent.parent.scale.y,0).applyQuaternion(relative));
  }
 };
}
