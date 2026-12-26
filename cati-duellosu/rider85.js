import * as T from './three.module.js';
import {crewLoad} from './cast95.js';
import {visorGlass} from './bike95.js';
import {roadY} from './moto75.js';
import {sides,pi,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,ball,tube,rot,front,node,put,beam,rod,alloy,paint,leather} from './landscape65.js';
const {sin,cos,sqrt,max}=Math;
const V=T.Vector3;
const up=new V(0,1,0),cuff=new T.CylinderGeometry(.81,1,1,9);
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
function controls85({batch,unlit,low},body){
 const hub=node(body,'steering',.923,2.36),bar=batch(),lights=batch(),mirrors=[];
 for(const d of sides){
  rod(bar,steel,[.121,-.171,.091*d],[-.034,.106,.26*d],.051);
  rod(bar,silver,[-.034,.106,.26*d],[-.215,.142,.935*d],.04);
  rod(bar,rubber,[-.147,.134,.627*d],[-.218,.145,.977*d],.056);
  bar.solid(tube,steel,-.21,.139,.981*d,.073,.059,.073,front);
  bar.box(ink,-.15,.144,.639*d,.171,.136,.108);
  lights.box(d>0?red:cyan,-.241,.158,.639*d,.024,.046,.048);
  // Brake master cylinder, cable sleeves and lever pivots live in
  // the handlebar mesh. The mobile fallback also bakes in the lever.
  bar.box(graphite,-.107,.205,.657*d,.091,.063,.1);
  bar.solid(tube,silver,-.102,.149,.684*d,.034,.042,.034);
  beam(bar,rubber,[-.102,.149,.679*d],[.018,.029,.362*d],.014);
  if(low)beam(bar,silver,[-.102,.149,.684*d],[-.114,.14,.971*d],.021);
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
 hub.userData.turn=(steer,t,rough)=>{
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
 return hub;
}
// Both pressure fingers surround the blade. Solve the blade point in
// the glove's frame after steering and wrist rotation. While signalling
// or falling they curl back to the palm instead of following the bars.
function lever135({batch},hub,palm,d){
 const blade=batch(),glove=batch();
 beam(blade,silver,[0,0,0],[.006,0,.101*d],.022);
 beam(blade,silver,[.006,0,.101*d],[-.015,-.013,.287*d],.022);
 blade.solid(ball,silver,-.015,-.013,.287*d,.023,.023,.023);
 const lever=put(hub,blade,d>0?'front-brake-lever':'clutch-lever',alloy);
 lever.position.set(-.102,.149,.684*d);
 for(const z of [-.026,.026]){
  glove.box(steel,-.065,.075,z,.127,.047,.045,.046);
  glove.box(ink,.002,.052,z,.092,.056,.049,-.54);
  glove.box(graphite,.026,-.006,z,.044,.091,.048,.179);
  glove.box(rubber,.003,-.036,z,.063,.034,.042,.316);
 }
 const fingers=put(palm,glove,'lever-fingers',leather);
 const home=new V(.066,-.006,-.054*d),grip=new V(-.206,.14,.881*d);
 const local=new T.Quaternion(),relaxed=new T.Quaternion();
 return (amount,free)=>{
  lever.rotation.y=-.182*d*amount;
  local.copy(palm.quaternion).invert().multiply(hub.quaternion);
  fingers.position.set(0,-.003,.145*d).applyQuaternion(lever.quaternion)
   .add(lever.position).sub(grip).applyQuaternion(local).lerp(home,free);
  fingers.quaternion.copy(local).multiply(lever.quaternion).slerp(relaxed,free);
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
// The helmet's rally bands follow the ellipsoid rather than hovering over
// it as planar decals. The visor recess is a continuous dark gasket.
function crown105(b,c,low){
 const n=low?20:28;
 function point(a,y){
  const w=sqrt(max(0,1-y*y)),x=.487*w*cos(a),v=.474*y;
  return [.992*x+.122*v,.992*v-.122*x,.453*w*sin(a)];
 }
 const heights=[-1,-.82,-.61,-.49,-.34,-.05,.12,.205,.34,.52,.66,.83,.95,1];
 for(let i=0;i<n;i++){
  const a=i*2*pi/n,A=(i+1)*2*pi/n,front=cos(a+pi/n),ridge=Math.abs(sin(a+pi/n));
  let previous;
  for(let q=0;q<heights.length;q++){
   const y=heights[q];
   const offset=u=>y+.226*(1-y*y)*cos(u)*Math.abs(cos(u));
   const row=[point(a,offset(a)),point(A,offset(A))];
   if(q){
    let color=q<3?ink:q===3||q===8?c:q===7?graphite:pearl;
    if(q>8){
     if(ridge<.38&&front>-.85||q>=12)color=c;
     else if(q===9||q===10&&front<-.36)color=graphite;
    }
    if(front>.31&&q>=4&&q<=8)color=ink;
    const [a,b1]=previous,[d,c1]=row;
    b.quad(color,a,d,c1,b1);
   }
   previous=row;
  }
 }
}
// Two reflective webbing tails are stitched into the shoulder buckles.
// Pin the first section and propagate a bend down each tail at constant
// strip length. Share a tiny dynamic buffer, leaving the suit static.
function webbing(jacket,strip,accent,low){
 const n=low?5:9,span=.47/n,zero=[0,0,0];
 for(const d of sides)for(let i=0;i<n;i++){
  const color=i===0?graphite:i===n-2?pearl:i===n-1?ink:accent;
  strip.quad(color,zero,zero,zero,zero);
  strip.quad(graphite,zero,zero,zero,zero);
 }
 const tails=put(jacket,strip,'rally-webbing',leather);
 tails.geometry.boundingSphere=new T.Sphere(new V(-.35,.52,0),.86);
 const {position,normal}=tails.geometry.attributes;
 const a=new V(),b=new V(),c=new V(),e=new V(),v=new V(),w=new V();
 const buffers=[position,normal];
 for(const buf of buffers)buf.setUsage(T.DynamicDrawUsage);
 let index;
 function triangle(p,q,r){
  v.subVectors(q,p).cross(w.subVectors(r,p)).normalize();
  position.setXYZ(index,p.x,p.y,p.z);
  position.setXYZ(index+1,q.x,q.y,q.z);
  position.setXYZ(index+2,r.x,r.y,r.z);
  for(let j=0;j<3;j++)normal.setXYZ(index++,v.x,v.y,v.z);
 }
 return (t,speed,bank,wet,tuck)=>{
  const lift=smooth(speed,0,32)*(wet?.83:1)*(1-.49*tuck);
  index=0;
  for(const d of sides){
   let x=-.114,y=.694,z=.423*d;
   a.set(x,y+.049,z);b.set(x,y-.049,z);
   for(let i=1;i<=n;i++){
    const u=i/n,phase=18.4*t-6.7*u+1.3*d;
    const pitch=.92-.825*lift+.555*lift*u*(sin(phase)+.41*sin(phase*1.71));
    const yaw=.149+lift*(.132*d*bank+.31*u*sin(phase*.79));
    const twist=lift*u*.025*cos(phase);
    x-=span*cos(pitch)*cos(yaw);y-=span*sin(pitch);z+=d*span*cos(pitch)*sin(yaw);
    c.set(x,y+.049-.012*u,z+twist);e.set(x,y-.049+.012*u,z-twist);
    if(d>0){triangle(a,c,e);triangle(a,e,b);triangle(e,c,a);triangle(b,e,a)}
    else{triangle(e,c,a);triangle(b,e,a);triangle(a,c,e);triangle(a,e,b)}
    a.copy(c);b.copy(e);
   }
  }
  position.needsUpdate=normal.needsUpdate=true;
 };
}

export function rider85(ctx,body){
 const {batch,far,unlit}=ctx,c=far?red:blue;
 const bars=controls85(ctx,body),dash=dash85(ctx,body),loads={};
 const rider=node(body,'adventure-rider',-.612,2.009),jacket=node(rider,'rider-spine');
 const neck=node(jacket,'rider-neck',.591,1.351);
 node(neck,'helmet-cam',.478,-.012);
 const suit=batch(),helmet=batch(),light=batch(),legs=[],arms=[];
 const road=body.userData;
 suit.solid(ball,rubber,.031,.121,0,.392,.259,.446);
 suit.solid(ball,ink,.184,.448,0,.384,.654,.453,rot(0,0,-.379));
 suit.solid(ball,c,.292,.691,0,.382,.446,.539,rot(0,0,-.386));
 suit.solid(ball,rubber,.486,.993,0,.227,.246,.251);
 suit.solid(ball,graphite,.486,1.071,0,.197,.291,.224);
 suit.solid(tube,rubber,.488,1.024,0,.261,.061,.294,rot(0,0,-.261));
 suit.solid(ball,graphite,-.129,.597,0,.241,.501,.367,rot(0,0,-.391));
 for(let i=0;i<5;i++)suit.box(i===2?silver:ink,-.373+.067*i,.381+.141*i,0,.101,.114,.481,-.394);
 suit.box(silver,.567,.629,0,.028,.588,.027,-.358);
 for(const d of sides){
  suit.solid(ball,ink,.317,.794,.434*d,.227,.211,.195);
  suit.solid(ball,pearl,.347,.814,.501*d,.212,.168,.161);
  suit.box(white,.092,.526,.436*d,.44,.079,.031,.39);
  helmet.solid(tube,graphite,-.014,-.019,d*.433,.126,.071,.126,front);
  helmet.solid(tube,silver,.011,-.021,d*.462,.059,.013,.059,front);
  helmet.box(c,-.026,.015,.478*d,.076,.022,.018,-.5);
  // Collar, the wraparound kidney belt, accordion panels and reflective
  // blades sewn into the shoulder protector share the existing suit draw.
  suit.box(graphite,.302,.79,.655*d,.241,.106,.057,-.328);
  suit.box(c,.269,.812,.689*d,.166,.052,.027,-.328);
  for(let k=0;k<3;k++)suit.box(k===1?white:c,.259-.039*k,.727-.059*k,.533*d,.276,.034,.043,.38);
  suit.box(rubber,.084,.309,.412*d,.422,.114,.073,-.14);
  suit.box(titanium,.102,.312,.451*d,.138,.076,.023,-.14);
  suit.box(graphite,-.119,.613,.354*d,.164,.329,.077,-.395);
  suit.box(c,-.141,.639,.403*d,.082,.263,.029,-.395);
  for(let k=0;k<3;k++)suit.box(silver,-.142+k*.024,.578+k*.047,.42*d,.094,.013,.019,-.395);
  helmet.box(c,.282,-.21,.318*d,.257,.049,.039,.126);
  helmet.box(ink,.199,.346,.244*d,.211,.037,.089,.106);
  // Helmet vents, rear spoiler and reflective stripes.
  for(let j=0;j<3;j++)helmet.box(graphite,-.388-j*.013,.163-j*.048,.219*d,.036,.019,.083,.24,.361*d);
  helmet.box(c,-.402,-.106,.185*d,.094,.056,.187,-.192,.451*d);
  helmet.box(ink,-.354,.256,.128*d,.119,.042,.137,.521,.174*d);
  helmet.box(silver,-.38,.272,.124*d,.101,.019,.087,.521,.174*d);
  const hand=batch(),foot=batch();
  // The palm sits behind the grip. Four padded fingers wrap over it
  // while the thumb hooks in below the switch cluster.
  hand.solid(ball,ink,-.067,.021,0,.086,.097,.134);
  hand.solid(ball,graphite,-.018,-.061,-.086*d,.089,.036,.057);
  for(let i=0;i<4;i++){
   const z=(i-1.5)*.054;
   if(!ctx.low&&z*d<0)continue;
   hand.box(steel,-.021,.093,z,.096,.054,.046,.125);
   hand.box(ink,.055,.069,z,.101,.063,.051,-.596);
   hand.box(graphite,.071,-.014,z,.058,.121,.049,.16);
   hand.box(rubber,.038,-.069,z,.084,.046,.044,.404);
  }
  hand.box(c,-.093,.046,.033*d,.063,.124,.159);
  foot.box(rubber,.105,.008,0,.541,.194,.282,-.086);
  foot.box(steel,.116,-.081,0,.551,.042,.289,-.075);
  foot.box(ink,.31,.044,0,.164,.121,.291,-.071);
  foot.box(white,-.057,.017,.141*d,.108,.079,.021);
  foot.box(c,.186,.044,.145*d,.138,.052,.02,-.19);
  foot.box(steel,.353,-.032,.132*d,.125,.064,.034,-.18);
  const a=limb(ctx,rider,'rider-upper-arm',c,.167,white),b=limb(ctx,rider,'rider-forearm',ink,.146,c);
  const palm=put(rider,hand,'rider-glove',leather);
  arms.push({a,b,hand:palm,d,lever:ctx.low?null:lever135(ctx,bars,palm,d)});
  const plate=batch();
  plate.solid(ball,steel,.049,0,.079*d,.209,.182,.121);
  plate.box(titanium,.06,.041,.191*d,.16,.046,.022,-.21);
  plate.box(graphite,.032,-.048,.202*d,.209,.098,.029,-.21);
  plate.box(c,.099,-.052,.22*d,.058,.063,.009,-.21);
  legs.push({a:limb(ctx,rider,'rider-thigh',ink,.203,steel),b:limb(ctx,rider,'rider-shin',rubber,.168,c),
   foot:put(rider,foot,'rider-boot',leather),knee:put(rider,plate,'rider-knee',paint),d});
 }
 helmet.box(graphite,-.47,-.031,0,.024,.107,.211,-.091);
 helmet.box(c,-.488,-.028,0,.013,.032,.159,-.091);
 crown105(helmet,c,ctx.low);
 helmet.solid(ball,pearl,.306,-.184,0,.249,.168,.377);
 helmet.box(ink,.491,-.191,0,.12,.079,.338);
 for(const s of sides){
  helmet.box(graphite,.418,-.225,.197*s,.112,.104,.133,-.096,.313*s);
  for(let i=0;i<3;i++)helmet.box(titanium,.553,-.19,.034*(i+.51)*s,.014,.065,.014,-.115);
  beam(helmet,ink,[.196,.163,.365*s],[.421,.259,.33*s],.046);
  beam(helmet,c,[.357,.312,.345*s],[.638,.262,.28*s],.046);
 }
 helmet.box(c,.356,.312,0,.616,.053,.725,-.142);
 // Directional intercom, perforated chin guard and visor tear-off
 // tabs on each shell. Matte surfaces contrast the specular visor.
 helmet.box(rubber,-.191,-.084,-.444,.258,.135,.072,-.166);
 helmet.box(graphite,-.21,-.073,-.482,.183,.092,.024,-.166);
 helmet.box(cyan,-.249,-.065,-.495,.052,.024,.009,-.166);
 for(const d of sides){
  helmet.box(white,.032,.106,.453*d,.159,.035,.025,-.121);
  for(let i=0;i<3;i++)helmet.box(ink,.234+.051*i,-.256+.011*i,.332*d,.028,.071,.043,-.29);
  // Wrap a contrasting diagonal patch over each shoulder and upper arm.
  suit.box(ink,.17,.81,d*.579,.128,.174,.071,-.33);
  suit.box(white,.148,.846,d*.62,.111,.044,.013,-.33);
  suit.box(c,.161,.791,d*.62,.111,.033,.014,-.33);
  suit.box(silver,-.202,.753,d*.263,.087,.268,.177,-.395);
  suit.box(rubber,-.211,.731,d*.254,.11,.203,.144,-.395);
 }
 // A padded panel and chevrons across the back give the chase camera a
 // distinct silhouette as the rider folds behind the screen.
 for(let j=0;j<3;j++)for(const d of sides){
  const y=.416+.119*j,x=-.423+.057*j;
  beam(suit,j===1?c:pearl,[x,y,0],[x+.045,y+.098,d*.223],.039);
 }
 const sky=visorGlass(neck);
 light.box(0xc9efff,0,0,0,.011,.021,.187,-.21);
 put(jacket,suit,'riding-suit',leather).castShadow=true;
 const stream=webbing(jacket,batch(),c,ctx.low);
 put(neck,helmet,'enduro-helmet',paint).castShadow=true;

 const glint=put(neck,light,'visor-glint',unlit);
 const joint=new V(),start=new V(),end=new V(),pole=new V(),dir=new V();
 const bike=body.parent,pose=new T.Quaternion(),relative=new T.Quaternion(),land=new T.Quaternion();
 const flight=new T.Euler(),p=new V(),finish=new V();
 const parts=[];
 rider.traverse(part=>{if(part.isMesh)parts.push(part)});
 return (t,steer,bank,accel,rough,speed,f,win,cue=0,jolt=0,night=false)=>{
  // A shoulder check and a brief left-hand signal accompany the passenger.
  // Use the same replicated gesture clock. Never release the throttle.
  const signal=road.sync?0:smooth(cue,.025,.26)*(1-smooth(cue,.57,.89))*(1-smooth(road.tuck,0,.19));
  const brace=sin(pi*jolt/.45);
  bars.userData.turn(steer,t,rough);dash(speed,accel);
  sky(t,road.tunnel,night);
  const release=smooth(f,.015,.44),drop=smooth(f,.12,.862),roll=smooth(f,.69,1);
  // Detach the rider from the rolling machine. Compute flight entirely in
  // road space so scrubbing the replay reconstructs the same separation.
  // Pilot and pillion read the same simulated shot/reload events. A
  // firm stance locks the hips; a recoil pulse rolls through the inside
  // shoulder. In a reload the driver looks across to the pillion once.
  const load=1-release,assist=load*road.assist,check=load*road.check;
  const recoil=load*sin(pi*(1-road.kick))*road.kick,side=far?-1:1;
  const tuck=load*road.tuck,burden=load*road.chatter;
  const wind=load*road.gustLoad;
  // The pilot sets the line with the chin and outside knee first,
  // then opens the inside arm as the chassis rolls under both riders.
  crewLoad(loads,bank,accel,road.rolling,load*(1-.88*tuck));
  const bend=loads.turn,press=loads.press,tipIn=loads.transfer;
  const shift=max(0,1-Math.abs(speed-Math.round(speed/7)*7)/.78);
  const clutch=shift*Math.abs(accel)*smooth(road.rolling,4,13)*(1-tuck);
  const damping=1-.73*assist,weight=.067*tipIn+load*(.218*bank*damping+.041*side*recoil)*(1-.54*tuck);
  // At speed the pilot grips the tank with the legs and lets the pegs
  // take the worst of a strike. The head stays quieter than the chassis.
  const unload=burden*(.076+.043*sin(road.dist*4.12))*(1-tuck);
  const buffeting=wind*(.69*sin(t*22.7)+.31*sin(t*31.23+side))*(1-.83*tuck);
  road.pilotCheck=check;road.pilotRecoil=recoil;

  const hipX=-.052*press+load*(-.051*accel+.009*sin(t*2.4)*damping+.044*assist)-.092*tuck+.023*burden;
  const rise=-.037*loads.squeeze+load*(.027*road.brake+max(0,road.rearTravel)*.31+.033*Math.abs(bank))+unload;
  rider.position.set(-.612+hipX,2.009+rise,weight);rider.quaternion.identity();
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
  jacket.rotation.set(.261*bank+.028*sin(2.3*t)+.23*release,-.194*bank-.332*release,-.124*road.drive-.087*road.brake-.012*sin(10*t)+.056*win-.35*release+.28*roll,'YXZ');
  neck.rotation.set(-.63*bank-.241*drop,-.67*bank-.43*release,.088*road.drive+.048*road.brake+.017*sin(t*4.1)-.29*release,'YXZ');
  neck.rotation.y+=.34*signal;neck.rotation.z-=.14*brace;
  jacket.rotation.y+=.055*signal;jacket.rotation.z-=.076*brace;
  const corner=bank*load*(.53+.47*damping);
  jacket.rotation.x-=.128*corner+.133*side*recoil;
  jacket.rotation.y+=side*(.127*check+.072*recoil);
  jacket.rotation.z-=.193*assist+.079*recoil;
  neck.rotation.x-=.121*corner;
  neck.rotation.y+=side*(.619*check+.157*recoil)-.095*steer*load;
  neck.rotation.z+=.157*assist-.137*check-.067*recoil;

  const tandem=road.crew?load:0;
  // The helmet leads the shoulders into a mirror check. The driver then
  // settles into the turn. A relay cue takes priority over the routine
  // scan; the rider acknowledges the pillion while holding both grips.
  const sync=road.sync,focus=tandem*(1-.64*tuck)*(1-.76*brace);
  const scan=focus*(1-check)*(1-assist)*(1-signal)*(1-smooth(sync,0,.12))*smooth(road.rolling,5,16);
  const glance=scan*smooth(Math.abs(steer),.068,.28)*steer;
  const nod=focus*smooth(sync,0,.26)*(1-smooth(sync,.64,1));
  const turn=focus*smooth(sync,.07,.54)*(1-smooth(sync,.86,1));
  jacket.rotation.y+=.297*glance*smooth(Math.abs(steer),.101,.28)+.153*turn*side;
  jacket.rotation.z-=.077*nod;
  jacket.rotation.x+=.064*nod*side;
  neck.rotation.y+=.973*glance+.441*turn*side*(1-check);
  neck.rotation.z-=.231*nod-.085*turn;
  jacket.rotation.x+=.169*bend*damping;
  jacket.rotation.y-=.149*tipIn;
  jacket.rotation.z+=.128*loads.trail-.094*press;
  neck.rotation.y-=.334*loads.lead-.088*tipIn;
  neck.rotation.z-=.18*loads.trail-.142*press;
  neck.rotation.x-=.148*bend;
  stream(t,road.rolling*load,bank,road.wet,tuck);
  // The crew sight uses a rider centre 1.04 m ahead of the pillion.
  // The pilot bends at the hip first, then extends the chin to keep
  // looking through the turn as the chest folds onto the tank.
  jacket.rotation.z+=tandem*(-.235+.116*road.drive+.082*road.brake+.119*assist)-.406*tuck-.068*wind-.081*burden;
  jacket.rotation.y+=.128*tuck*steer-.079*burden*side;
  jacket.rotation.x+=.117*tuck*bank-.016*buffeting-.49*bank*tandem;
  neck.rotation.z+=tandem*.147+.365*tuck+.061*wind+.036*burden+.017*buffeting;
  neck.rotation.y+=.151*steer*tandem-.093*tuck*bank+.011*buffeting;
  neck.rotation.x+=.327*bank*tandem;
  neck.position.set(.591,1.351,0);
  if(tandem){
   // Reconstruct in chassis space, keeping a little bob and lateral
   // movement. Do not shift the seat socket or the hands on the grips.
   p.copy(neck.position).applyQuaternion(jacket.quaternion).add(rider.position);
   p.x=T.MathUtils.lerp(p.x,-1.72+(1.04+.16*tuck)/.51,.89*tandem);
   p.y=T.MathUtils.lerp(p.y,3.355-.428*tuck+unload*.55-.044*brace+.31*bank*bank,.86*tandem);
   p.z-=.236*tandem*bank;
   neck.position.copy(p).sub(rider.position).applyQuaternion(pose.copy(jacket.quaternion).invert());
  }
  const shine=sin(t*3.2+bank)*.327;
  glint.rotation.y=-shine;
  const height=.031+.021*sin(t*3.7),arc=sqrt(1-(height/.217)**2);
  glint.position.set(.168+.402*arc*cos(shine),.042+height,.451*arc*sin(shine));
  glint.scale.z=.33+.68*(.5+.5*cos(2.6*t));
  glint.visible=!night||road.tunnel>.45;
  for(const {a,b,d,hand,lever} of arms){
   start.set(.33,.794,.452*d).applyQuaternion(jacket.quaternion);
   end.set(-.206, .14,.881*d).applyAxisAngle(up,steer);
   end.x+=.923+.612-hipX;end.y+=2.36-2.009-rise;end.z-=weight;
   if(d===-1&&signal>0)end.lerp(finish.set(.59+.074*sin(17*cue),1.28+.052*sin(22*cue),-1.04),signal);
   if(release)end.lerp(finish.set(.62+.44*d-.52*roll,1.67-.93*roll,.886*d+.21*sin(f*8)),release);
   const outside=max(0,-d*loads.lead);
   reach(start,end,joint,dir,pole.set(-.16-.115*assist-.48*tuck+.147*press,-1+.235*outside,
    (.48+.58*road.brake+.414*assist-.23*tuck+.13*burden-.13*nod+.37*outside)*d+.26*bank),.681,.779);
   link(a,start,joint);link(b,joint,end);
   hand.position.copy(end);hand.rotation.set(.036*d+release*d-.093*d*assist,steer-.201*d,-.086-.861*release+(d===-1?1.22*signal-.097*check:-.32*road.drive+.187*road.brake),'YXZ');
   if(lever){
    const free=d<0?max(release,signal):release;
    lever((d>0?road.brake:clutch)*(1-free),free);
   }
  }
  for(const {a,b,d,foot,knee} of legs){
   start.set(.02,.057,.317*d);
   end.set(.106-hipX,-1.063-rise,.664*d-weight);
   foot.rotation.z=-.8*release+.3*roll-(d>0?.216:.035)*road.brake*load;
   foot.rotation.x=-.168*corner;
   // The shifter lies under the left boot, the foot brake under the
   // right. Pivot at the sole, not the ankle, so the peg stays loaded.
   if(tandem){
    foot.rotation.z+=.171*tandem*(d<0?shift*accel:0)-.105*tuck-.087*unload;
    p.set(0,-.116,0).applyQuaternion(foot.quaternion);
    end.set(.092-hipX,-1.179-rise,.664*d-weight).sub(p);
   }
   if(release)end.lerp(finish.set(.35+.52*d*roll,-1.544+.334*d*drop,.581*d-.28*roll),release);
   const outside=max(0,-d*loads.lead),inside=max(0,d*bend);
   const kneeLoad=.13*inside-.139*outside-.149*loads.squeeze;
   reach(start,end,joint,dir,pole.set(1,.093*outside,d*(.217+kneeLoad+.879*max(0,bank*d)*load+.094*road.brake-.117*tuck+.14*burden-.124*nod)),.911,.922);
   link(a,start,joint);link(b,joint,end);
   knee.position.copy(joint);knee.rotation.x=load*bank*.284;foot.position.copy(end);
  }
  if(f>.09){
   // The rolling shoulder, boot and head touch in turn. Evaluate the posed
   // mesh only during a crash to keep all of them above the road.
   rider.updateWorldMatrix(true,true);
   // Only the ground-facing projection is required. Avoid recomputing
   // the full world-space bounding box of every mesh at each impact.
   let floor=Infinity;
   for(const part of parts){
    const e=part.matrixWorld.elements,a=part.geometry.attributes.position.array;
    for(let i=0;i<a.length;i+=3){
     const y=e[1]*a[i]+e[5]*a[i+1]+e[9]*a[i+2]+e[13];
     if(y<floor)floor=y;
    }
   }
   const lift=Math.max(0,roadY+.008-floor);
   if(lift)rider.position.add(p.set(0,lift/body.parent.parent.scale.y,0).applyQuaternion(relative));
  }
 };
}
