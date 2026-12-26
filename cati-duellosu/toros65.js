import {mountainRoad} from './pass85.js';
import {motoMap,roadY,garage} from './moto75.js';
import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,flint,ball,tube,tip,rot,front,along,noise,lost,won,node,put,beam,rod,alloy,paint,leather,visor,screen,masonry,drift,repeat} from './landscape65.js';
import {boxer85,cargo85} from './boxer85.js';
import {rider85} from './rider85.js';
import {suspension,wheelBlur,roadLights105,contact105} from './bike95.js';
const {sin,cos,abs}=Math;
const tyreBlack=0x12171e,brace=0x384356,titanium=0x969fa6,brass=0xd89b40,sky=0x9adcf3;
// A lathed section costs two triangles per band. Keep the sidewall, gold
// rim flanges, machined rotor faces and ABS rings as separate profiles.
function lathe(batch,profile,count){
 for(let i=1;i<profile.length;i++){
  const [r,z]=profile[i-1],[R,Z,c]=profile[i];
  let a=[r,0,z],b=[R,0,Z];
  for(let j=1;j<=count;j++){
   const v=j*2*pi/count;
   const A=[r*cos(v),r*sin(v),z],B=[R*cos(v),R*sin(v),Z];
   batch.quad(c,a,A,B,b);a=A;b=B;
  }
 }
}
// The two faces and the four cut walls are built around a swept slot.
// No alpha texture: the spokes are visible through the braking surface
// from the inside as well as the outside of either wheel.
function ventilatedDisc(b,rd,z,rear){
 const inner=rd-.039,outer=rd+.025,depth=.009,n=rear?16:20;
 const arc=2*pi/n;
 for(let i=0;i<n;i++){
  const lo=i*arc,hi=lo+arc,r=rd+(i%2?.003:-.017);
  const band=(dz,a,R)=>[R*cos(a),R*sin(a),z+dz];
  const corners=dz=>[
   band(dz,lo,inner),band(dz,lo,outer),band(dz,hi,outer),band(dz,hi,inner),
   band(dz,lo+arc*.31,r-.009),band(dz,lo+arc*.48,r+.009),
   band(dz,lo+arc*.75,r+.009),band(dz,lo+arc*.58,r-.009)
  ];
  const a=corners(depth),bck=corners(-depth);
  for(let k=0;k<4;k++){
   const j=(k+1)%4;
   const tone=k===1?0xb9c5c9:k===3?0x8792a0:i%2?0xa5b2be:0x9ba9b7;
   b.quad(tone,a[k],a[j],a[4+j],a[4+k]);
   b.quad(titanium,bck[j],bck[k],bck[k+4],bck[j+4]);
   b.quad(0x343b48,a[4+j],a[4+k],bck[4+k],bck[4+j]);
  }
  b.quad(silver,a[1],bck[1],bck[2],a[2]);
  b.quad(steel,a[3],bck[3],bck[0],a[0]);
 }
}
// Pistons live on the unsprung carrier. The rear unit sits above the
// hub, the front pair sit behind the fork legs, clear of the tread.
function caliper(carrier,rear,d,low){
 const a=rear?1.19:2.76,R=rear?.247:.293;
 const loc=(u,v,z)=>[(R+v)*cos(a)-u*sin(a),(R+v)*sin(a)+u*cos(a),d*z];
 const c=rear?0x486076:0xbc7933;
 const w=rear?.187:.263;
 carrier.box(c,...loc(0,0,.221),.118,w,.068,a);
 carrier.box(brace,...loc(0,.066,.175),.031,w*.78,.104,a);
 carrier.box(rear?steel:brass,...loc(0,.019,.256),.076,w*.88,.022,a);
 carrier.box(ink,...loc(0,.022,.271),.016,w*.54,.004,a);
 beam(carrier,brace,loc(-w*.31,-.024,.216),[0,0,d*.218],.054);
 if(!low)for(const sign of sides){
  const u=sign*w*.315;
  carrier.solid(bolt135,c,...loc(u,-.008,.266),.046,.019,.046,front);
  carrier.solid(bolt135,silver,...loc(u,-.008,.281),.019,.015,.019,front);
 }
 if(!rear){
  const point=loc(-.097,.016,.246);
  rod(carrier,ink,point,[-.24,.421,.28*d],.014);
  rod(carrier,ink,[-.24,.421,.28*d],[-.344,.706,.294*d],.012);
 }
}
const bolt135=new T.CylinderGeometry(1,1,1,6);
function mudguard(carrier,low){
 // Rolled edges run into the mount tabs at each end of the fork.
 const n=low?8:15,start=.676,end=2.779;
 const point=(i,z,r)=>{
  const a=start+(end-start)*i/n;
  return [r*cos(a),r*sin(a),z];
 };
 for(let i=0;i<n;i++)for(const d of sides){
  const ridge=low?0:.027*sin(pi*(i+.5)/n);
  const edge=.156+.029*sin(pi*i/n),after=.156+.029*sin(pi*(i+1)/n);
  const skin=(tone,...v)=>{if(d<0)v.reverse();carrier.quad(tone,...v)};
  skin(0x293749,point(i,0,.871),point(i+1,0,.871),point(i+1,d*after,.835),point(i,d*edge,.835));
  skin(0x131b29,point(i,d*edge,.835),point(i+1,d*after,.835),point(i+1,d*after,.792),point(i,d*edge,.792));
  if(!low)skin(0x596c79,point(i,d*edge,.835),point(i+1,d*after,.835),point(i+1,d*(after-ridge),.835+.29*ridge),point(i,d*(edge-ridge),.835+.29*ridge));
 }
}
function runningGear({batch,low},frame,x,rear){
 const b=batch(),rub=batch(),spokes=batch(),cast=batch(),carrier=batch(),r=rear?.96:1,s=rear?1.32:1;
 const wheel=node(frame,rear?'paralever-rear':'telelever-front',x,.745*r);
 const n=low?24:40,rd=rear?.254:.312;
 lathe(rub,[[.51,-.106],[.58,-.142,0x272934],[.651,-.14,tyreBlack],[.712,-.091,0x222829],[.738,-.033,tyreBlack],[.738,.033,tyreBlack],[.712,.091,tyreBlack],[.651,.14,0x222829],[.58,.142,tyreBlack],[.51,.106,0x272934]].map(([a,z,c])=>[a,z*s,c]),n);
 lathe(spokes,[[.517,-.127],[.535,-.116,brass],[.535,.116,brass],[.517,.127,brass],[.474,.111,brass],[.472,.087,0xa17d40],[.466,.077,brass],[.466,-.077,0x816245],[.474,-.111,brass],[.517,-.127,brass]].map(([a,z,c])=>[a,z*s,c]),n);
 // Split cast spokes and a satin rim for the standard 1300.
 lathe(cast,[[.52,-.127],[.539,-.109,ink],[.539,.109,brace],[.52,.127,ink],[.496,.124,silver],[.462,.094,brace],[.462,-.094,brace],[.496,-.124,brace],[.52,-.127,silver]].map(([a,z,c])=>[a,z*s,c]),n);
 for(let j=0;j<5;j++){
  const u=j*pi*.4;
  const point=(r,a)=>[r*cos(u+a),r*sin(u+a),0];
  beam(cast,brace,point(.081,0),point(.273,.06),.103);
  for(const k of sides)beam(cast,steel,point(.21,.062),point(.489,.232*k),.067);
 }
 b.solid(tube,steel,0,0,0,.113,.32,.113,front);
 for(const d of sides){
  const brake=!rear||d>0;
  const z=d*.174;
  if(brake){
   if(!low)ventilatedDisc(b,rd,z,rear);
   else lathe(b,[[rd-.034,-.012],[rd+.025,-.012,steel],[rd+.025,.011,silver],[rd-.039,.011,titanium],[rd-.034,-.012,steel]].map(([a,u,c])=>[a,u+z,c]),n);
   lathe(b,[[.115,-.004],[.144,-.004,steel],[.144,.004,silver],[.115,.004,titanium],[.115,-.004,steel]].map(([a,u,c])=>[a,u+z,c]),n);
  }
  for(let i=0;i<n;i++){
   const a=2*pi*i/n;
   if(brake){
    const r=rd+(i%2?-.019:.003);
    const cut=(radius,z,c)=>{
     const point=(v,k)=>[(radius+k)*cos(a+v*d),(radius+k)*sin(a+v*d),z*d];
     b.quad(c,point(-.035,-.009),point(-.035,.009),point(.035,.009),point(.035,-.009));
    };
    if(low)cut(r,.187,rubber);
    if(!low)cut(.131,.18,ink);
   }
   if(low&&i%2)continue;
   const v=a+d*.03;
   beam(rub,i%2?0x242731:0x2e3237,[.739*cos(v),.739*sin(v),.002*d],
    [.703*cos(v+d*.078),.703*sin(v+d*.078),d*.106*s],low?.041:.052);
   if(i%2===0)beam(rub,0x23252a,[.703*cos(v),.703*sin(v),.107*s*d],[.661*cos(v-.044),.661*sin(v-.044),.143*s*d],.042);
  }
  b.solid(tube,silver,0,0,.208*d,.077,.064,.077,front);
  for(let i=0;i<(low?12:20);i++){
   const a=i*pi/(low?6:10),u=a+(i%2?-.593:.593);
   beam(spokes,silver,[.089*cos(a),.089*sin(a),-d*.084],[.483*cos(u),.483*sin(u),.091*d*s],.015);
   if(!low)spokes.box(titanium,.462*cos(u),.462*sin(u),.087*d*s,.043,.021,.023,u);
  }
  if(brake)for(let i=0;i<6;i++){
   const a=i*pi/3,pt=(r,v)=>[r*cos(v),r*sin(v),z];
   for(const k of sides)beam(b,brace,pt(.083,a),pt(rd-.034,a+.28*k),.039);
   b.box(brass,...pt(rd-.073,a+.214),.037,.035,.043,a);
  }
  if(brake)caliper(carrier,rear,d,low);
  if(rear){
   if(d<0){
    carrier.solid(tube,brace,0,0,-.218,.207,.162,.207,front);
    carrier.solid(tube,titanium,0,0,-.299,.152,.031,.152,front);
    carrier.solid(tube,ink,0,0,-.331,.088,.048,.088,front);
   }
   continue;
  }
  // The sliders, front brake and mudguard follow the axle, not the tank.
  rod(carrier,silver,[0,0,.252*d],[-.186,.562,.252*d],.091);
  rod(carrier,brace,[-.142,.425,.252*d],[-.177,.526,.252*d],.102);
  carrier.solid(tube,titanium,0,0,.266*d,.098,.155,.098,front);
  carrier.solid(tube,brace,0,0,.348*d,.059,.025,.059,front);
  beam(carrier,brace,[-.085,.228,d*.243],[-.209,.811,d*.174],.067);
 }
 if(!rear)mudguard(carrier,low);
 const spin=put(wheel,b,'cross-spoke-rim',alloy);
 const blur=wheelBlur(batch,spin,low);
 const forged=put(spin,cast,'split-spokes',alloy),wire=put(spin,spokes,'wire-spokes',alloy);
 put(spin,rub,'enduro-tread',leather);
 put(wheel,carrier,rear?'shaft-drive':'fork-sliders',alloy);
 wheel.scale.set(r,r,1);
 return (model,f,steer,bump,dist,speed)=>{
  blur(speed);
  wire.visible=model!==1;forged.visible=!wire.visible;
  wheel.position.y=.745*r+bump;
  spin.rotation.z=-dist/(.51*.745*r);
  wheel.rotation.y=(rear?0:steer)+.42*f;
 };
}
// Profile, tank, colour blocking and lamp pattern all change with the model.
const trims=[
 [blue,red,white,2.51,1.88,.64],
 [0x699681,0xebfc41,0x202931,2.33,1.97,.56],
 [0xff6608,0xffffff,0x211e30,2.05,1.81,.64],
 [0xdb1930,0x215bd3,white,1.99,2.11,.54],
 [0xe80c18,0x26171d,0xbb0612,2.67,1.84,.67]
];
function fairing(ctx,suspension,model){
 const {batch,hull,unlit}=ctx;
 const body=batch(),hardware=batch(),glass=batch(),lamps=batch(),dark=batch();
 const [primary,trim,base,nose,height,tank]=trims[model];
 const boxer=model<2,lift=[0,-.103,.122,.229,-.13][model];
 const frameColor=model===2?primary:model===4?red:brace;
 // The rear subframe, stepped two-part saddle, hollow tank recess and beak.
 hull(body,[white,white,primary,ink,ink],[[-2.19,1.91,.32,.065],[-1.44,1.8,.47,.16],[-.39,1.63,.31,.21],[.24,1.51,.38,.11]]);
 hull(dark,[rubber,ink,rubber,rubber,rubber],[[-2.14,2.03,.34,.065],[-1.34,2,.436,.096],[-1.03,1.91,.46,.12],[-.39,1.87,.39,.094],[-.01,1.99,.31,.069]]);
 const high=boxer?boxer85(ctx,suspension,model,trims[model]):null;
 if(!boxer){
  hull(body,[primary,base,base,primary,ink],[[-.42,1.87,.29,.034],[.14,2,.58,.31],[.69,2.06,tank,model===4?.438:.377],[1.13,2.1,.48,.286],[1.5,2.13,.32,.139]]);
  hull(body,[base,primary,primary,trim,ink],[[1,2.02,.38,.2],[1.6,2.01,.524,.17],[nose-.17,height,.383,.08],[nose,height+.02,.29,.027]]);
  hull(dark,[ink,ink,rubber,rubber,rubber],[[1.19,2.27,.34,.185],[1.76,2.254,.49,.226],[1.94,2.23,.424,.171]]);
 }
 for(const d of sides){
  for(const [x,y,z,X,Y,Z] of [[-1.86,1.86,.38,-.19,1,.36],[-1.09,1.89,.39,-.59,.83,.36],[-.64,.88,.36,.92,1.91,.42],[-.63,1.82,.34,-.57,.89,.36],[-.58,.83,.41,.79,.71,.4]]){
   rod(hardware,frameColor,[x,y,z*d],[X,Y,Z*d],.049);
  }
  // Anodised fork tubes, lower wishbones, front calipers.
  hardware.solid(tube,brace,1.077,2.35,.246*d,.097,.092,.097,front);
  rod(hardware,brace,[.21,1.19,.32*d],[1.389,1.455,.27*d],.062);
  hardware.solid(tube,brace,-.46,.975,.28*d,.129,.153,.129,front);
  rod(hardware,ink,[1.266,1.403,.294*d],[1.034,2.168,.296*d],.016);
  if(!boxer){
    hardware.solid(tube,steel,.08,1.04,d*.485,.31,.15,.31,front);
    hardware.solid(tube,ink,.08,1.04,d*.562,.233,.05,.233,front);
    for(let i=0;i<6;i++){
     const a=i*pi/3;
     hardware.solid(tube,silver,.08+.256*cos(a),1.04+.256*sin(a),d*.571,.028,.045,.028,front);
    }
    for(let i=0;i<4;i++)hardware.box(brace,.46,1.25+i*.095,.46*d,.6,.067,.17,.26);
    if(d>0)hull(body,[primary,primary,base,base,ink],[[.13,1.71,.48,.053],[.66,1.72,.61,.39],[1.07,1.85,.53,.27],[1.46,1.95,.4,.09]]);
    for(let i=0;i<3;i++)body.box(ink,.62+i*.112,1.73+i*.041,d*.619,.063,.234,.023,-.42);
  }
  if(model===3){
   const rail=[[-.15,.812,.82*d],[.676,.737,.92*d],[.867,1.277,.87*d],[.655,1.602,.71*d],[-.11,1.454,.68*d],[-.15,.812,.82*d]];
   for(let j=1;j<rail.length;j++)rod(hardware,silver,rail[j-1],rail[j],.041);
  }
  if(!boxer){
   rod(hardware,0xb98964,[.623,1.191,.53*d],[.8,.657,.49*d],.073);
   rod(hardware,0xb98964,[.8,.657,.49*d],[-.68,.733,.44*d],.076);
  }
  // Rearsets, passenger grab rails and compact chain guard.
  rod(hardware,brace,[-1.14,1.76,.39*d],[-1.56,1.08,.56*d],.057);
  rod(hardware,silver,[-1.56,1.08,.48*d],[-1.56,1.08,.78*d],.048);
  rod(hardware,brace,[-.52,.83,.35*d],[-.52,.83,.81*d],.041);
  beam(hardware,silver,[-2.12,1.97,.37*d],[-1.64,1.94,.51*d],.069);
  beam(hardware,silver,[-1.64,1.94,.51*d],[-1.21,1.82,.42*d],.069);
  dark.box(ink,-1.59,1.201,d*.24,1.18,.12,.111,.031);
  if(!boxer){
   body.box(primary,.644,2.103,tank*d,.845,.197,.046,.18);
   body.box(trim,.691,1.961,(tank-.009)*d,.702,.058,.044,.18);
   body.box(trim,.397,2.201,(tank+.025)*d,.192,.113,.027,.18);
   hardware.solid(tube,ink,.89,2.165,(tank+.035)*d,.109,.029,.109,front);
   hardware.solid(tube,white,.89,2.165,(tank+.054)*d,.074,.016,.074,front);
   for(const k of sides)body.box(primary,.89+k*.031,2.165+k*.031,(tank+.066)*d,.061,.061,.008);
   if(model===2){
    if(d>0)hull(dark,[ink,ink,brace,brace,ink],[[1.73,2.23,.41,.39],[1.97,2.173,.292,.44],[2.11,2.176,.173,.34]]);
    lamps.box(white,2.126,2.19,.101*d,.044,.56,.124,0,0,d*.12);
    lamps.box(primary,2.054,2.192,.236*d,.084,.651,.051,0,0,d*.148);
   }else{
    const rally=model===3;
    lamps.box(white,1.97,2.222,d*.221,.077,rally?.134:.069,.362,0,0,-d*.266);
    body.box(primary,1.88,2.339,d*.241,.273,.091,.453,0,0,-d*.264);
    if(rally)lamps.solid(tube,cyan,1.962,2.157,d*.181,.115,.081,.115,along);
    else body.box(ink,1.742,1.961,d*.481,.637,.077,.301,-.072);
   }
  }
  dark.box(rubber,1.589,2.405,.376*d,.185,.132,.101,.27);
  // Compact front turn indicators on short stems.
  beam(hardware,brace,[1.48,2.29,d*.424],[1.521,2.292,d*.589],.057);
  beam(hardware,brace,[-2.08,1.873,d*.32],[-2.11,1.855,d*.491],.04);
  lamps.box(gold,-2.12,1.86,d*.515,.102,.061,.122);
  lamps.box(gold,1.514,2.292,.558*d,.14,.067,.099);
  if(!boxer)rod(hardware,steel,[1.704,2.444,.341*d],[1.399-.44*lift,3.079+lift,.402*d],.023);
 }
 dark.solid(ball,rubber,-.214,1.166,0,.674,.557,.549);
 if(!boxer){
  hardware.box(titanium,.19,.629,0,1.331,.187,.855,-.044);
  // Brushed silencer and retaining straps sit inboard of the passenger pegs.
  const pipe=rot(0,0,1.324);
  rod(hardware,0x986641,[-.68,.733,.44],[-1.23,.827,.426],.091);
  hardware.solid(tube,titanium,-1.581,.916,.426,.152,1.275,.152,pipe);
  for(const x of [-.48,-.31,.31,.58])hardware.solid(tube,x===-.31?brace:silver,-1.581+x,.916-x*.252,.426,.164,.056,.164,pipe);
  hardware.solid(tube,rubber,-2.21,1.075,.426,.114,.056,.114,pipe);
  hardware.solid(tube,silver,-2.245,1.083,.426,.079,.043,.079,pipe);
  hardware.solid(tube,rubber,-2.27,1.089,.426,.061,.017,.061,pipe);

  glass.box(sky,1.568-.22*lift,2.736+.5*lift,0,.042,.821+1.1*lift,.807,.447);
  glass.box(0xc2f8ff,1.389-.44*lift,3.108+lift,0,.053,.044,.802,.447);
  put(suspension,glass,'windshield',screen);
 }
 lamps.box(0xff3834,-2.19,1.912,0,.09,.112,.609);
 put(suspension,hardware,boxer?'telelever':'liquid-cooled-twin',alloy);
 put(suspension,body,'rally-fairing',paint).castShadow=true;
 put(suspension,dark,'saddle',leather);
 put(suspension,lamps,'adaptive-projectors',unlit);
 return high;
}
// Articulate the final drive and upper fork separately. Both assemblies
// connect a point on the sprung chassis to the unsprung wheel carrier.
// Their anchors are evaluated in lean space, so steering, pitch and bank
// do not drag the crown away from the sliders during a heavy stop.
function linkages115({batch,low},bike,body){
 const arm=batch(),tubes=batch();
 for(const d of sides){
  const z=d*.284;
  arm.box(brace,.496,0,z,.91,.182,.162);
  arm.box(steel,.531,.094,z,.724,.028,.148);
  arm.box(ink,.477,.01,z+.084*d,.594,.065,.016);
  arm.box(titanium,.344,.02,z+.096*d,.233,.019,.013);
  for(const j of [0,1])arm.solid(tube,steel,j,0,z,.106,.166,.106,front);
  if(!low){
   beam(arm,silver,[.058,.136,z],[.926,.17,z],.037);
   for(let i=0;i<4;i++)arm.box(ink,.76+.04*i,.004,z,.022,.214,.188);
  }
  const u=d*.25;
  tubes.solid(tube,brass,0,.641,u,.073,.739,.073);
  tubes.solid(tube,ink,0,.324,u,.086,.044,.086);
  tubes.solid(tube,titanium,0,.355,u,.086,.017,.086);
  if(!low)for(let j=0;j<3;j++)tubes.solid(tube,brace,0,.812+.034*j,u,.079,.016,.079);
 }
 const rear=put(bike,arm,'swingarm-link',alloy),fork=put(bike,tubes,'fork-stanchions',alloy);
 // Both arm halves have the same vertex count. The two GS trims
 // carry the wheel from the shaft-drive side only.
 const tip=new T.Vector3(),count=rear.geometry.attributes.position.count;
 return (s,f,model)=>{
  rear.geometry.setDrawRange(0,model<2?count/2:count);
  rear.position.set(-1.61,.745*.96+s.rearRoad,0);
  tip.set(-.46,.975,0).applyQuaternion(body.quaternion).add(body.position).sub(rear.position);
  rear.rotation.z=Math.atan2(tip.y,tip.x);
  rear.scale.x=tip.length();
  fork.position.set(1.61,.745+s.frontRoad,0);
  tip.set(1.077,2.35,0).applyQuaternion(body.quaternion).add(body.position).sub(fork.position);
  const yaw=s.steer+.42*f;
  // Rotate about the kingpin rather than the world vertical.
  fork.rotation.set(0,yaw,Math.atan2(-tip.x,tip.y),'ZYX');
  fork.scale.y=tip.length();
 };
}
export function adventure(ctx){
 const {frame,far,batch,animate,unlit,reduced,low}=ctx;
 const mount=node(frame,'adventure-bike'),bike=node(mount,'lean'),body=node(bike,'suspension');
 const panels=node(body,'bodywork'),seat=node(body,far?'second-seat':'first-seat',-1.72,2.09);
 const brake=batch();
 const rear=runningGear(ctx,bike,-1.61,true),frontWheel=runningGear(ctx,bike,1.61,false);
 const driver=rider85(ctx,body),cargo=cargo85(ctx,body);
 const articulate=linkages115(ctx,bike,body);
 seat.userData=body.userData;
 // Coil-over between the swingarm pivot and the sprung subframe.
 const spring=batch();
 const coils=low?24:60;
 spring.solid(tube,silver,0,.35,0,.047,.733,.047);
 for(let j=0;j<coils;j++){
  const at=k=>[.088*cos(10*pi*k/coils),.073+.549*k/coils,.088*sin(10*pi*k/coils)];
  beam(spring,gold,at(j),at(j+1),.039);
 }
 for(const y of [.062,.642])spring.solid(tube,brace,0,y,0,.113,.046,.113);
 const shock=put(bike,spring,'rear-shock',alloy);
 shock.position.set(-1.08,.897,.212);shock.rotation.z=-.274;
 mount.scale.setScalar(.51);mount.position.y=roadY;
 const patch=contact105(mount),illuminate=roadLights105(mount,low);
 // A swept light pipe wraps the tail so the gunner sees the driver's
 // brake and stabilization signals in the broadside view as well.
 for(const d of sides){
  brake.box(0xffffff,-2.255,1.93,d*.144,.064,.078,.29);
  beam(brake,0xffffff,[-2.249,1.925,.275*d],[-2.085,1.968,.402*d],.071);
  beam(brake,0xffffff,[-2.086,1.966,.399*d],[-1.821,1.984,.472*d],.056);
  for(let i=0;i<3;i++)brake.box(0xffffff,-2.262,1.848,d*(.041+.093*i),.039,.038,.059);
 }
 const stop=put(body,brake,'brake-light',unlit.clone());
 stop.geometry.addEventListener('dispose',()=>stop.material.dispose());
 let last=-1,high;
 const local=new T.Vector3();
 const road=seat.userData;
 const streak=batch();
 for(const d of sides){
  const z=.082*d;
  streak.quad(0x222530,[-7,.036,z-.05],[-7,.036,z+.05],[.07,.036,z+.041],[.07,.036,z-.041]);
 }
 const tyreMark=put(mount,streak,'slide-trail');
 // Short, tapered streamlines peel off the panniers and lower guards.
 // Reconstruct turbulence from distance so rewinding a sprint never
 // leaves long ribbon segments between the current and previous poses.
 const wakeSteps=[];
 const wake=drift({...ctx,animate:wakeSteps},mount,'aero-wake',[0xabc2cc,0xdcecf3,0xaacbe7],18,(mark,i)=>{
  const phase=mod(noise(i+48)+road.dist*(.103+.039*noise(i+9)),1);
  const side=i%2?1:-1,strength=road.gustLoad*(.4+.6*road.tuck)*sin(pi*phase);
  const x=-1.32-phase*(3.91+noise(i+8)*3.42);
  mark(x,.53+1.34*noise(i+68)+.146*sin(phase*4+i),side*(1.09+.461*phase)-road.yaw*x,
   strength*(.29+.64*noise(i+7)),strength*.016,-strength*.14);
 });
 wake.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 wake.geometry.addEventListener('dispose',()=>wake.material.dispose());
 const spray=drift(ctx,mount,'tyre-water',[0xb9ddee,0xe5f3fb,0x7594aa],98,(mark,i,t)=>{
  const a=mod(noise(i+4)+t*(3.1+noise(i)),1),side=i%2?1:-1;
  const x=(i%5? -1.6:1.61)-a*(3.8+4*noise(i+31));
  mark(x,.081+a*(1-a)*(1.1+2.6*noise(i+14)),side*(.108+a*noise(i+7)),.041+.084*a,.009+.011*a,-.027);
 });
 const mist=drift(ctx,mount,'axle-spray',[0xd4e9ee,0x7d929c],18,(mark,i,t)=>{
  const a=mod(noise(i)+t*2.4,1);
  mark(-1.68-a*7,.13+.46*a*noise(i+7),sin(i)*a,.32+1.32*a,.18+a*.54);
 },true);
 const gravel=drift(ctx,mount,'gravel',[silver,0x958673,white,0x574c43],42,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*(2.5+noise(i+3)),1),h=noise(i+7),v=lost(g,far);
  mark(-1.61-a*(5+h*4),.09+a*(1-a)*(h*3+v*2),(h-.5)*a*2,.014+a*.033,.018,.03);
 });
 animate.push((t,g)=>{
  const model=T.MathUtils.clamp((far?g.enemyBike:g.bike)|0,0,4);
  if(model!==last){
   panels.traverse(o=>o.geometry?.dispose());panels.clear();
   high=fairing(ctx,panels,model);last=model;panels.userData.model=model;
  }
  cargo(far?g.enemyLuggage:g.luggage);
  mount.visible=!(far&&garage(g));
  const still=reduced?.matches,hero=!still&&g.showFly&&!g.cine&&!g.victory&&!garage(g);
  const f=lost(g,far),d=far?-1:1;
  const x=hero?(far?-1.54:1.03):(far?g.ex:g.px)??0;
  suspension(road,g,ctx.map,far,t,x,f,hero,still);
  const {wet,tunnel,dist,speed,accel,steer,bank,yaw,brake,drive,slide,bounce,fork,rearDrop,frontRoad,rearRoad,rolling}=road;
  wake.visible=road.gustLoad>.15&&!still&&!f;
  if(wake.visible){
   wake.material.opacity=.1+.18*road.tuck;
   wakeSteps[0](t,g);
  }
  const dark=g.night?1:tunnel;
  const assist=road.assist;
  const braking=brake>.235||f>.04;
  stop.visible=braking||assist>.06;
  stop.material.color.setHex(braking?0xff381f:0x55f8fb);
  stop.material.color.multiplyScalar(braking?1.4+brake:1+assist);
  illuminate(road,dark,f,assist);
  bike.rotation.set(bank,yaw,0,'YXZ');
  const side=abs(sin(bank)),up=cos(bank);
  bike.position.y=.027+Math.max(.159*(1-up),1.04*side-1.01*up,1.033*side-.73*up)+bounce*.065;
  body.position.y=.5*(fork+rearDrop);
  body.rotation.z=Math.atan2(fork-rearDrop,3.22);
  body.position.x=-.071*brake+.032*drive;
  articulate(road,f,model);
  shock.scale.y=1-road.rearTravel/.71;
  shock.position.y=.897+rearRoad;
  frontWheel(model,f,steer,frontRoad,dist,rolling);
  rear(model,f,steer,rearRoad,dist,rolling);
  patch.rotation.y=yaw;
  patch.scale.z=1+.28*side+slide;
  patch.position.z=-.094*sin(bank);
  tyreMark.visible=!still&&(f>.052||brake>.83);
  tyreMark.scale.x=.22+.53*brake+.72*slide;
  tyreMark.rotation.y=.33*yaw;
  tyreMark.position.set(-1.61*cos(yaw),0,1.61*sin(yaw));
  const cue=still||f||g.cine?0:T.MathUtils.clamp((far?g.eGesture:g.pGesture)||0,0,1);
  const jolt=still||f?0:T.MathUtils.clamp((far?g.stun:g.injured)||0,0,.45);
  driver(t,steer,bank,accel,frontRoad,speed,f,won(g,far),cue,jolt,g.night);
  // Preserve the passenger's authoritative X and Z for all sight lines.
  local.copy(seat.position).applyQuaternion(body.quaternion).add(body.position).applyQuaternion(bike.quaternion);
  const z=hero?-9.6*d:road.lane;
  mount.position.set(x-.51*local.x*(1-f)-.42*f,roadY,z-.51*local.z*(1-f)-d*.58*f);
  spray.scale.set(.68+speed*.016+.32*road.tuck,.55+speed*.025+brake*.32+.31*road.chatter,1+abs(bank)+.64*slide+.42*road.gustLoad);
  spray.rotation.y=.58*yaw;
  spray.position.x=-1.61*(1-spray.scale.x);
  if(mist){mist.scale.copy(spray.scale);mist.position.x=spray.position.x;mist.rotation.y=spray.rotation.y}
  if(high){
   high.visible=dark>.38&&f<.38;
   const wear=1-T.MathUtils.clamp(((far?g.them:g.me)??160)/160,0,1);
   high.wear(t,Math.max(wear,f));
  }

  spray.visible=wet&&!still&&tunnel<.86&&rolling>3;
  if(mist)mist.visible=spray.visible;
  gravel.visible=!still&&(!wet||f>.1);
 });
 const sparks=drift(ctx,mount,'skid-sparks',[gold,0xffef96,0xff7838],48,(mark,i,t,g)=>{
  const a=mod(noise(i)+3*t,1),bank=seat.userData.bank;
  const size=smooth(abs(bank),.476,.666)*(1-.75*smooth(lost(g,far),.86,1));
  const z=bank>0?1:-1;
  mark(.159-a*(3+noise(i)*4),.061+a*(1-a)*2.31*noise(i+9),z*(1+.45*a*sin(i)),size*.184,size*.027,-.034*size);
 });
 animate.push(()=>{sparks.visible=!reduced?.matches&&abs(seat.userData.bank)>.476});
}
// An open-ended gallery passes over the whole carriageway. Only the far wall
// is solid so a tracking camera never intersects a pillar on the near lane.
function gallery({batch,world,animate,unlit}){
 const structure=batch(),glow=batch();
 structure.box(0x212639,0,3.82,-28.77,111,8.83,.38);
 structure.box(0x293348,0,8.09,-11,111,.52,36);
 for(let i=-9;i<=9;i++){
  const x=i*5.8;
  structure.box(0x3d4d64,x,3.66,-28.18,.47,8.27,.61);
  structure.box(0x384255,x,7.53,-11,.62,.79,35);
  beam(structure,0x414e67,[x,4.33,-28.01],[x,7.59,-24.2],.77);
  glow.box(0xffbd5c,x,3.9,-27.79,3.67,.155,.242);
  glow.box(0xc8f5ff,x,.62,-27.78,.14,.413,.133);
  for(const z of [-21,-1])glow.box(0xffdfb0,x,7.02,z,3.43,.21,.381);
 }
 for(const y of [1.23,1.59])structure.box(0xb26f32,0,y,-27.78,111,.144,.163);
 const roof=node(world,'pass-gallery');
 put(roof,structure,'vault');put(roof,glow,'sodium-lamps',unlit);
 animate.push(t=>{
  roof.position.x=20*(10-mod(t,22));roof.visible=abs(roof.position.x)<148;
 });
}

export function highway(ctx){
 const {world,map,batch,animate,low}=ctx,motor=motoMap(map),west=map===45,y=west?-4.4:-3.05;
 if(motor){gallery(ctx);mountainRoad(ctx);return}
 const road=batch(),marks=batch(),trees=batch(),terrain=batch(),speed=west?11:25;
 // Paint is a single top face per mark. Subdivide the road to keep
 // perspective-correct haze stable during the long telephoto tracking shot.
 const mark=(c,x,y,z,w,h,d,rz=0,angle=0)=>ctx.stripe(marks,c,x,y+h*.5,z,w,d,angle);
 for(let j=-9;j<=9;j++)for(let k=-2;k<=2;k++)ctx.stripe(road,west?0xbf7945:0x485165,j*10,y-.007,-11+k*7.2,10,7.2);
 for(const z of [-27.6,-16.6,-5.4,5.6])if(!west){
  road.box(white,0,y+.006,z,170,.012,.121);
  for(let j=0;j<=2;j++)road.box(0x343f50,0,y+.006,z+1.7+.13*j,170,.012,.072);
  mark(white,0,y+.007,z+4.76,4,.011,.141);
 }
 for(let i=0;i<(low?33:97);i++)mark(west?0xce955c:0x596374,noise(i)*14-7,y+.013,noise(77+i)*35-17.5,noise(i+34)*1.5+.12,.009,.05);
 // Narrow reflective shoulders, worn wheelpaths and repaired patches.
 for(const side of [-1,1]){
  const edge=-11+side*16.5;
  road.box(west?0xb9643c:0x736d68,0,y+.01,edge,170,.018,2.43);
  if(!west){
   road.box(white,0,y+.03,edge-side*1.4,170,.011,.21);
   for(let j=-4;j<4;j++)mark(j%2?0xdcd5c7:0x9f2b2d,j*1.75,y+.034,side*15.72,1.75,.035,.48,0,.086);
  }
 }
 if(!west){
  for(const z of [-13.4,-9.8,-7.72,-4.22,4.22,7.72,9.8,13.4]){
   mark(0x3e4758,0,y+.011,z,14,.006,.574);
   mark(0x454e62,0,y+.016,z+.104,14,.002,.086);
  }
  for(const side of [-1,1]){
   mark(0xf9c457,0,y+.017,side*.168,14,.009,.127);
   for(let j=-2;j<=2;j++)mark(0xfff3b9,j*2.77,y+.038,side*.354,.14,.045,.094);
  }
  for(const z of [-11,-5.73,5.73,11])mark(white,1,y+.026,z,5.64,.012,.149);
  for(let i=0;i<16;i++){
   const z=sin(i*4.61)*13,x=cos(i*2.38)*5;
   mark(i%3?0x535f73:0x65758a,x,y+.029,z,.489+noise(i)*2,.009,.088+noise(i+2)*.27);
  }
 }else{
  for(let j=-9;j<=9;j++)mark(j%2?0xb66d3a:0xc6814a,0,y+.013,j*1.78,14,.009,.18);
 }
 put(world,road,'asphalt' ,masonry).receiveShadow=true;
 repeat(ctx,marks,'lane-markers',14,6,speed,-11);
 if(west){
  for(let i=0;i<(low?6:8);i++){
   const x=i*(low?3.87:2.9)-10,z=-noise(i)*5,h=2+noise(i+2)*5;
   trees.solid(flint,0xb45831,x,-5,z,3.77,h,3.25);
   const a=-3+h*.4;
   trees.solid(tube,0x566238,x,a,z,.189,3,.185);
   for(const d of sides){
    trees.box(0x566238,x+d*.34,a+sin(i+d),z,.81,.232,.23);
    trees.solid(tube,0x566238,x+d*.67,a+.5+sin(i+d),z,.15,1.2,.15);
   }
  }
  repeat(ctx,trees,'saguaro',23.2,5,speed*.63,-38);
  for(let i=0;i<26;i++){
   const x=i*4.6-58,z=-55-noise(i)*10,h=5+abs(x)*.18;
   terrain.solid(flint,0x9d4c36,x,-6,z,8,h,8);
   terrain.solid(tube,0xb8693b,x,-3,z,4,h,4);
   terrain.solid(tube,0xe4914c,x,-3+h*.48,z,4.17,.73,4.17);
  }
  const brush=batch();
  for(let i=0;i<24;i++){
   const x=noise(i)*23-11,k=noise(i+3),z=k*25-13;
   brush.solid(flint,i%2?0x995333:0xe28f50,x,y+.017,z,1+k,.028,.21);
   brush.solid(flint,i%3?0x784027:0xdca573,x,y+.039,z,.23,.081,.11);
  }
  repeat(ctx,brush,'ruts',23,5,speed,-11);
  const scrub=batch();
  for(let j=0;j<10;j++){
   const x=j*1.99,z=sin(j)*2;
   scrub.solid(flint,0xab603b,x,y+.12,z,1.37,.671,1.11);
   for(let i=0;i<6;i++)scrub.solid(flint,i%2?0x66804a:0xb69738,x,y+.54,z,.19,.91,.16,rot(.8*cos(i),i,.8*sin(i)));
  }
  repeat(ctx,scrub,'sagebrush',19.9,5,speed,-29);
  put(world,terrain,'switchbacks');
 }
 if(!west){
  const guard=batch();
  for(let j=-2;j<=2;j++){
   guard.box(steel,j*3,y+.59,0,.14,1.2,.15);
   guard.box(j%2?red:white,j*3,y+1.15,.15,.22,.28,.24);
   for(const h of [.47,.89])guard.box(silver,j*3,y+h,0,3,.19,.115);
  }

  for(let i=-6;i<7;i++){
   guard.solid(flint,i%2?0x3b7047:0x416240,i*1.11,y+.37,-.86,.92,.72,.94);
   guard.solid(flint,i%2?0xe67276:0xffb180,i*1.11,y+.98,-.44,.48,.24,.351);
  }
  guard.solid(tube,0x71513d,0,y+3.33,0,.18,6.88,.21);
  for(let i=0;i<10;i++){
   const a=i*pi/5;
   guard.solid(flint,i%2?0x214b49:0x428169,1.24*cos(a),y+6.69+.6*sin(i*7),-1.24*sin(a),1.97,.18,.493,rot(0,a,-.31));
  }
  repeat(ctx,guard,'palm-avenue',15,6,speed,-29);
 }
}
