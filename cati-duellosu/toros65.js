import {motoMap,roadY,motoTunnel,garage} from './moto75.js';
import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,flint,ball,tube,tip,rot,front,along,noise,lost,won,node,put,beam,rod,alloy,paint,leather,visor,screen,masonry,drift,repeat} from './landscape65.js';
const {sin,cos,abs}=Math;
const rim=new T.TorusGeometry(.514,.038,5,32),tread=new T.TorusGeometry(.602,.141,8,32),
 rotor=new T.TorusGeometry(.27,.055,4,24),tyreBlack=0x191c24,brace=0x384356,
 titanium=0x969fa6,brass=0xd89b40,sky=0x9adcf3;
const shell=new T.SphereGeometry(1,16,10);
function runningGear(ctx,frame,x,rear){
 const {batch,animate,far,low}=ctx,b=batch(),r=rear?.96:1,s=rear?1.32:1;
 b.solid(tread,tyreBlack,0,0,0,1,1,s);
 b.solid(rim,brass,0,0,0,1,1,2.6);
 b.solid(tube,steel,0,0,0,.134,.36,.134,front);
 for(const d of sides){
  b.solid(rotor,titanium,0,0,.144*d,1,1,.5);
  // Cross-drilled rotors and staggered chevron blocks share the hub draw.
  const n=low?16:32;
  for(let i=0;i<n;i++){
   const a=2*pi*i/n;
   if(!low||!(i%2))b.box(ink,.27*cos(a),.27*sin(a),.171*d,.034,.026,.009,a);
   const v=a+d*.033;
   beam(b,i%2?0x252933:0x2b313c,[.739*cos(v),.739*sin(v),.002*d],
    [.705*cos(v+d*.075),.705*sin(v+d*.075),d*.106*s],low?.044:.054);
  }
  b.solid(tube,silver,0,0,.208*d,.077,.064,.077,front);
  for(let i=0;i<(low?10:20);i++){
   const a=i*pi/(low?5:10),u=a+d*.46;
   beam(b,silver,[.089*cos(a),.089*sin(a),d*.1],[.52*cos(u),.52*sin(u),-.041*d],.014);
   if(i%2===0)beam(b,brace,[0,0,d*.144],[.253*cos(a),.253*sin(a),d*.144],.047);
   if(!low&&i%4===0)b.box(brass,.194*cos(a),.194*sin(a),d*.154,.041,.041,.035,a);
  }
 }
 const wheel=node(frame,rear?'paralever-rear':'telelever-front',x,.745*r),spin=put(wheel,b,'cross-spoke-rim',alloy);
 animate.push((t,g)=>{
  const wreck=lost(g,far);
  wheel.scale.set(r,r,1);wheel.position.y=.745*wheel.scale.y;
  spin.rotation.z=-t*20/(.51*.745*r);
  wheel.rotation.y=(rear?0:.065*sin(1.6*t))+.42*wreck;
 });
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
 hull(body,[primary,base,base,primary,ink],[[-.42,1.87,.29,.034],[.14,2,.58,.31],[.69,2.06,tank,model===4?.438:.377],[1.13,2.1,.48,.286],[1.5,2.13,.32,.139]]);
 hull(body,[base,primary,primary,trim,ink],[[1,2.02,.38,.2],[1.6,2.01,.524,.17],[nose-.17,height,.383,.08],[nose,height+.02,.29,.027]]);
 hull(dark,[ink,ink,rubber,rubber,rubber],[[1.19,2.27,.34,.185],[1.76,2.254,.49,.226],[1.94,2.23,.424,.171]]);
 for(const d of sides){
  for(const [x,y,z,X,Y,Z] of [[-1.86,1.86,.38,-.19,1,.36],[-1.09,1.89,.39,-.59,.83,.36],[-.64,.88,.36,.92,1.91,.42],[-.63,1.82,.34,-.57,.89,.36],[-.58,.83,.41,.79,.71,.4]]){
   rod(hardware,frameColor,[x,y,z*d],[X,Y,Z*d],.049);
  }
  // Anodised fork tubes, lower wishbones, front calipers.
  rod(hardware,brass,[1.58,.85,.245*d],[1.077,2.35,.245*d],.077);
  rod(hardware,silver,[1.62,.74,.245*d],[1.43,1.28,.245*d],.094);
  rod(hardware,brace,[.21,1.19,.32*d],[1.389,1.455,.27*d],.062);
  rod(hardware,brace,[-1.606,.712,.292*d],[-.46,.975,.28*d],.112);
  hardware.box(brass,1.35,.85,.216*d,.179,.283,.086,-.27);
  if(d>0)for(let j=0;j<6;j++){
   const a=.86+j*.334;
   dark.box(ink,1.61+.831*cos(a),.747+.831*sin(a),0,.062,.291,.381,a);
  }
  hardware.box(brace,1.34,.846,.27*d,.116,.182,.039,-.27);
  rod(hardware,ink,[1.35,.953,.276*d],[1.284,1.608,.297*d],.016);
  rod(hardware,ink,[1.284,1.608,.297*d],[1.034,2.168,.296*d],.016);
  hardware.solid(tube,silver,1.61,.745,.344*d,.069,.049,.069,front);
  // Twin air-cooled heads and fins, brushed engine guards and exhaust headers.
  if(boxer){
   hardware.solid(tube,brace,.305,1.125,.564*d,.342,.57,.35,front);
   for(let i=0;i<6;i++)hardware.solid(tube,i===5?silver:titanium,.31,1.122,(.49+i*.075)*d,.36,.026,.36,front);
   hardware.solid(ball,ink,.32,1.11,.907*d,.362,.289,.132);
   for(let j=-1;j<=1;j++)hardware.box(titanium,.306,1.114+j*.088,1.039*d,.402,.023,.021,.13);
  }else{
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
  if(model===0||model===3){
   const rail=[[-.15,.812,.82*d],[.676,.737,.92*d],[.867,1.277,.87*d],[.655,1.602,.71*d],[-.11,1.454,.68*d],[-.15,.812,.82*d]];
   for(let j=1;j<rail.length;j++)rod(hardware,silver,rail[j-1],rail[j],.041);
  }
  rod(hardware,0xb98964,[.623,1.191,.53*d],[.8,.657,.49*d],.073);
  rod(hardware,0xb98964,[.8,.657,.49*d],[-.68,.733,.44*d],.076);
  // Rearsets, passenger grab rails and compact chain guard.
  rod(hardware,brace,[-1.14,1.76,.39*d],[-1.56,1.08,.56*d],.057);
  rod(hardware,silver,[-1.56,1.08,.48*d],[-1.56,1.08,.78*d],.048);
  rod(hardware,brace,[-.52,.83,.35*d],[-.52,.83,.81*d],.041);
  beam(hardware,silver,[-2.12,1.97,.37*d],[-1.64,1.94,.51*d],.069);
  beam(hardware,silver,[-1.64,1.94,.51*d],[-1.21,1.82,.42*d],.069);
  dark.box(ink,-1.59,1.201,d*.24,1.18,.12,.111,.031);
  body.box(primary,.644,2.103,tank*d,.845,.197,.046,.18);
  body.box(trim,.691,1.961,(tank-.009)*d,.702,.058,.044,.18);
  body.box(trim,.397,2.201,(tank+.025)*d,.192,.113,.027,.18);
  hardware.solid(tube,ink,.89,2.165,(tank+.035)*d,.109,.029,.109,front);
  hardware.solid(tube,white,.89,2.165,(tank+.054)*d,.074,.016,.074,front);
  for(const k of sides)body.box(primary,.89+k*.031,2.165+k*.031,(tank+.066)*d,.061,.061,.008);
  if(model===0){
   hardware.solid(tube,ink,1.937,2.257,.201*d,d<0?.212:.168,.128,d<0?.212:.168,along);
   lamps.solid(tube,d<0?0xe3fcff:0xfff2c2,2.012,2.257,.201*d,d<0?.166:.118,.045,d<0?.166:.118,along);
   lamps.box(cyan,1.939,2.066,d*.236,.079,.044,.334);
  }else if(model===1){
   for(const k of sides)lamps.box(white,1.96,2.23+.099*k,.19*d,.049,.055,.404,0,0,-d*k*.52);
   lamps.solid(tube,cyan,1.961,2.24,.06*d,.095,.072,.094,along);
  }else if(model===2){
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
  rod(hardware,brace,[.927,2.329,0],[.722,2.509,.941*d],.044);
  body.box(model?primary:white,.85,2.516,.874*d,.123,.175,.45,.29);
  body.box(trim,.915,2.533,.874*d,.028,.043,.37,.29);
  dark.box(rubber,1.589,2.405,.376*d,.185,.132,.101,.27);
  // Compact front turn indicators on short stems.
  beam(hardware,brace,[1.48,2.29,d*.424],[1.521,2.292,d*.589],.057);
  beam(hardware,brace,[-2.08,1.873,d*.32],[-2.11,1.855,d*.491],.04);
  lamps.box(gold,-2.12,1.86,d*.515,.102,.061,.122);
  rod(hardware,ink,[.762,2.526,.702*d],[.911,2.904,.9*d],.022);
  dark.solid(ball,ink,.916,2.913,.913*d,.074,.113,.167);
  hardware.solid(ball,sky,.886,2.913,.913*d,.062,.084,.142);
  lamps.box(gold,1.514,2.292,.558*d,.14,.067,.099);
  rod(hardware,steel,[1.704,2.444,.341*d],[1.399-.44*lift,3.079+lift,.402*d],.023);
 }
 dark.solid(ball,rubber,-.214,1.166,0,.674,.557,.549);
 hardware.box(titanium,.19,.629,0,1.331,.187,.855,-.044);
 // Brushed silencer and retaining straps sit inboard of the passenger pegs.
 const pipe=rot(0,0,1.324);
 rod(hardware,0x986641,[-.68,.733,.44],[-1.23,.827,.426],.091);
 hardware.solid(tube,titanium,-1.581,.916,.426,.152,1.275,.152,pipe);
 for(const x of [-.48,-.31,.31,.58])hardware.solid(tube,x===-.31?brace:silver,-1.581+x,.916-x*.252,.426,.164,.056,.164,pipe);
 hardware.solid(tube,rubber,-2.21,1.075,.426,.114,.056,.114,pipe);
 hardware.solid(tube,silver,-2.245,1.083,.426,.079,.043,.079,pipe);
 hardware.solid(tube,rubber,-2.27,1.089,.426,.061,.017,.061,pipe);
 lamps.box(0xff3834,-2.19,1.912,0,.09,.112,.609);
 glass.box(sky,1.568-.22*lift,2.736+.5*lift,0,.042,.821+1.1*lift,.807,.447);
 glass.box(0xc2f8ff,1.389-.44*lift,3.108+lift,0,.053,.044,.802,.447);
 put(suspension,hardware,boxer?'boxer-engine':'liquid-cooled-twin',alloy);
 put(suspension,body,'rally-fairing',paint).castShadow=true;
 put(suspension,dark,'saddle',leather);
 put(suspension,glass,'windshield',screen);
 put(suspension,lamps,'adaptive-projectors',unlit);
}
function pilot({batch,far,unlit,animate},frame){
 const body=batch(),helmet=batch(),lens=batch(),light=batch(),c=far?red:blue;
 body.solid(ball,ink,-.483,2.383,0,.42,.673,.517,rot(0,0,-.38));
 body.solid(ball,c,-.4,2.618,0,.437,.511,.553,rot(0,0,-.38));
 body.solid(ball,ink,-.081,3.014,0,.232,.279,.26);
 body.solid(ball,rubber,-.82,2.633,0,.261,.457,.43,rot(0,0,-.41));
 for(const d of sides){
  for(const [x,y,X,Y,r,color,z,Z] of [[-.641,2.021,.089,1.665,.204,ink,.32,.68],[.09,1.68,-.459,.979,.165,rubber,.68,.67],[-.283,2.821,.014,2.313,.166,white,.434,.712],[.014,2.313,.711,2.494,.137,c,.712,.879]]){
   rod(body,color,[x,y,z*d],[X,Y,Z*d],r);
   body.solid(ball,ink,X,Y,Z*d,r*1.13,r*1.09,r*1.12);
  }
  body.solid(ball,c,-.304,2.824,.457*d,.253,.246,.214);
  body.solid(ball,steel,.134,1.669,.755*d,.197,.166,.113);
  body.box(rubber,-.344,.927,.664*d,.573,.199,.31,-.1);
  body.box(steel,-.338,.843,.664*d,.56,.043,.319,-.09);
  body.box(white,-.51,2.491,.483*d,.482,.079,.04,.41);
  helmet.solid(shell,brace,.029,3.339,d*.413,.12,.117,.037);
  helmet.box(c,.008,3.555,.378*d,.367,.073,.038,-.14);
 }
 helmet.solid(shell,white,.022,3.354,0,.486,.471,.45,rot(0,0,-.123));
 helmet.solid(shell,c,.02,3.646,0,.394,.191,.188);
 helmet.solid(ball,white,.33,3.17,0,.253,.168,.377);
 helmet.box(ink,.515,3.158,0,.129,.061,.338);
 helmet.box(c,.38,3.654,0,.616,.062,.725,-.142);
 lens.solid(shell,0x164464,.177,3.393,0,.409,.22,.451);
 light.box(white,.561,3.439,0,.037,.045,.271,-.32);
 const pilot=node(frame,'adventure-rider');
 put(pilot,body,'riding-suit',leather);put(pilot,helmet,'enduro-helmet',paint);
 put(pilot,lens,'iridium-visor',visor);
 const glint=put(pilot,light,'visor-glint',unlit);
 animate.push((t,g)=>{
  const slide=lost(g,far),salute=won(g,far);
  pilot.rotation.x=-.031*sin(1.51*t);
  pilot.rotation.z=.025*salute+.13*slide;
  pilot.position.set(.055*salute+.41*slide,.012*sin(10*t),0);
  glint.position.z=.146*sin(3*t);glint.visible=cos(t*2.6)>.04;
 });
}
export function adventure(ctx){
 const {frame,far,batch,animate,unlit,reduced,low}=ctx;
 const mount=node(frame,'adventure-bike'),bike=node(mount,'lean'),body=node(bike,'suspension');
 const panels=node(body,'bodywork'),seat=node(body,far?'second-seat':'first-seat',-1.72,2.09);
 const brake=batch(),contact=batch(),beamPool=batch();
 runningGear(ctx,bike,-1.61,true);runningGear(ctx,bike,1.61,false);
 pilot(ctx,body);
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
 mount.scale.setScalar(.51);
 contact.solid(tube,0x202630,0,.029,0,2.31,.02,.57);
 put(mount,contact,'contact-patch');
 brake.box(0xffdb84,-2.244,1.913,0,.031,.086,.463);
 const stop=put(body,brake,'brake-light',unlit);
 // Combined running beam and road reflection, tapered toward the projector.
 const light=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 beamPool.quad(0x617787,[2,.095,-.32],[2,.095,.32],[12,.095,1.92],[12,.095,-1.92]);
 beamPool.quad(0x879190,[2,.099,-.18],[2,.099,.18],[9,.099,1.21],[9,.099,-1.21]);
 const beamLight=put(mount,beamPool,'running-beam',light);
 const beamColors=beamLight.geometry.attributes.color;
 for(let j=0;j<beamColors.count;j++)if(beamLight.geometry.attributes.position.getX(j)>8)beamColors.setXYZ(j,0,0,0);
 drift(ctx,mount,'gravel',[silver,0x958673,white,0x574c43],54,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*(2.5+noise(i+3)),1),h=noise(i+7),v=lost(g,far);
  mark(-1.61-a*(5+h*4),.09+a*(1-a)*(h*3+v*2),(h-.5)*a*2,.024+a*.053,.027,.03);
 });
 drift(ctx,mount,'axle-spray',[0xd4e9ee,0x7d929c],18,(mark,i,t)=>{
  const a=mod(noise(i)+t*2.4,1);
  mark(-1.68-a*7,.13+.46*a*noise(i+7),sin(i)*a,.32+1.32*a,.18+a*.54);
 },true);
 drift(ctx,mount,'skid-sparks',[gold,0xffef96,0xff7838],54,(mark,i,t,g)=>{
  const a=mod(noise(i)+3*t,1),size=lost(g,far);
  mark(.4-6*a,.07+a*(1-a)*3*noise(i+9),sin(i)+.8,size*.194,size*.034,-.045*size);
 });
 let last=-1;
 const local=new T.Vector3();
 animate.push((t,g)=>{
  const model=T.MathUtils.clamp((far?g.enemyBike:g.bike)|0,0,4);
  if(model!==last){
   panels.traverse(o=>o.geometry?.dispose());panels.clear();
   fairing(ctx,panels,model);last=model;panels.userData.model=model;
  }
  mount.visible=!(far&&garage(g));
  const hero=!reduced?.matches&&g.showFly&&!g.cine&&!g.victory&&!garage(g);
  const f=lost(g,far),d=far?-1:1;
  const x=hero?(far?-1.54:1.03):(far?g.ex:g.px)??0;
  const turn=sin(1.51*t+.16*d),lean=(hero||garage(g)?.235:.153)*turn;
  const braking=reduced?.matches?0:abs((far?g.eStop:g.pStop)||0);
  const slow=Math.max(braking,Math.max(0,-sin(2.18*t+.3*d))**6);
  stop.visible=slow>.23||f>.04;
  bike.rotation.set(lean*(1-f)-1.405*f,.032*turn+.71*f,0,'YXZ');
  // Outer cylinder, engine rail and tyre progressively take the load.
  const side=abs(sin(bike.rotation.x)),up=cos(bike.rotation.x);
  bike.position.y=.027+Math.max(.159*(1-up),1.04*side-1.01*up,.91*side-.73*up);
  body.position.y=.027*sin(14*t)+.016*sin(21*t)-.031*slow;
  body.rotation.z=-.022*slow;
  shock.scale.y=1+(body.position.y-.91*body.rotation.z)/.71;
  // Preserve both contact patches and let the chassis bank around the seat.
  local.copy(seat.position).applyQuaternion(body.quaternion).add(body.position).applyQuaternion(bike.quaternion);
  const z=hero?-9.6*d:0;
  mount.position.set(x-.51*local.x*(1-f)-.14*f,roadY,z-.51*local.z*(1-f)-d*.34*f);
  beamLight.visible=f<.2&&(!low||motoTunnel(t)>.12);
  beamLight.rotation.y=.062*turn;
  light.opacity=.105+.39*motoTunnel(t);
 });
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
 const {world,map,batch,animate,low}=ctx,alpine=map===46,motor=motoMap(map),west=map===45,y=motor?roadY:west?-4.4:-3.05;
 const road=batch(),marks=batch(),trees=batch(),terrain=batch(),speed=west?11:motor?20:25;
 if(motor)gallery(ctx);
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
 if(map===56)return;
 if(alpine||west){
  for(let i=0;i<(low?6:8);i++){
   const x=i*(low?3.87:2.9)-10,z=-noise(i)*5,h=2+noise(i+2)*5;
   trees.solid(flint,west?0xb45831:0x78787b,x,west?-5:-2,z,3.77,h,3.25);
   if(west){
    const a=-3+h*.4;
    trees.solid(tube,0x566238,x,a,z,.189,3,.185);
    for(const d of sides){
     trees.box(0x566238,x+d*.34,a+sin(i+d),z,.81,.232,.23);
     trees.solid(tube,0x566238,x+d*.67,a+.5+sin(i+d),z,.15,1.2,.15);
    }
   }else{
    trees.solid(tube,0x3a3130,x,-2,z,.17,5,.17);
    for(let j=0;j<5;j++){
     const r=(1-.15*j)*h*.275;
     trees.solid(tip,[0x173b36,0x205247,0x256352,0x377558,0x548d65][j],x,-2+h*j*.18,z,r,.73*h,r);
    }
   }
  }
  repeat(ctx,trees,west?'saguaro':'taurus-pines',23.2,5,speed*.63,-38);
  for(let i=0;i<26;i++){
   const x=i*4.6-58,z=-55-noise(i)*10,h=5+abs(x)*.18;
   terrain.solid(flint,west?0x9d4c36:0x596e7a,x,-6,z,8,h,8);
   if(west){
    terrain.solid(tube,0xb8693b,x,-3,z,4,h,4);
    terrain.solid(tube,0xe4914c,x,-3+h*.48,z,4.17,.73,4.17);
   }
  }
  if(alpine){
   // A road cut rises out of the forest and doubles back on the cliffs.
   for(const side of sides){
    const ridge=batch();
    for(let i=0;i<(low?12:24);i++){
     const x=i*(low?2.36:1.18)-14,z=side*(1.3+noise(i)*2.21),h=.87+3.57*noise(i+11);
     ridge.solid(flint,[0x546062,0x737577,0x837e74][i%3],x,-1.02,z,2.72,h,2.39);
     ridge.solid(flint,i%2?0x607736:0x36573d,x,-.56+h*.73,z*.55,1.75,.89,.94);
     if(i%3===0){
      const height=h*1.23+1.61;
      ridge.box(0x48372d,x,-.61+height*.37,z,.17,height,.17);
      for(let j=0;j<4;j++){
       const r=(1-.19*j)*height*.255;
       ridge.solid(tip,[0x153d38,0x185144,0x2b6951,0x477c4f][j],x,-.29+height*j*.21,z,r,height*.59,r);
      }
     }
    }
    repeat(ctx,ridge,'rock-cut',28.32,4,speed*.88,-11+side*22.21);
    for(let j=0;j<15;j++){
     const x=side*(62+noise(j+18)*14),z=-39+noise(j)*54;
     terrain.solid(flint,j%2?0x4d625c:0x6c7b74,x,-5,z,8,6+noise(j+3)*14,9);
     terrain.solid(flint,0x838f8e,x,-1,z,8,6+noise(j+3)*12,9);
    }
   }
   // The limestone massif beyond the road cut stays visible above the pines.
   for(let j=-12;j<=12;j++){
    const x=6.3*j,h=7+noise(j+83)*8+5*cos(j*.63),z=-59-9*noise(j+28);
    terrain.solid(flint,j%2?0x627d91:0x536781,x,-2,z,9,h,10);
    terrain.solid(flint,j%2?0x83909d:0x879da8,x-.7,h*.45-1,z,6.8,h*.57,8);
    if(h>13)terrain.solid(flint,0xe1eced,x-1.2,h*.81-1,z,4.32,h*.245,6.36);
   }
   let last;
   for(let i=0;i<=64;i++){
    const u=i*.138,x=24*sin(u),z=-45-4*cos(u),h=i*.083-3.9;
    if(last){
     const [a,b,c]=last;
     terrain.box(0x455361,x,h-3,z,3.69,5.83,3.25);
     beam(terrain,0xdee2dc,[a,b,c+1.6],[x,h,z+1.6],.21);
     if(i%2===0)terrain.box(0xd68437,x,h+.23,z+1.61,.108,.71,.134);
    }
    last=[x,h,z];
   }
   // Twin vaulted bores at the limit of the straight.
   for(const end of sides){
    const x=end*53;
    for(const z of [-19.5,-2.5]){
     terrain.box(0x121920,x,1,z,1,9.3,16.96);
     for(let i=0;i<15;i++){
      const a=pi*i/14,b=pi*(i+1)/14;
      const point=(a,r)=>[x-end*.62,y+r*sin(a),z+r*cos(a)];
      if(i<14){
       const tri=[point(a,7.96),point(b,7.96),point(0,0)];
       terrain.tri(0x101724,...tri);terrain.tri(0x101724,...tri.reverse());
       beam(terrain,0xbcbbb4,point(a,8.16),point(b,8.16),.781);
      }
      if(i===3||i===11)terrain.box(0xffbb3c,x-end*1.12,y+8.16*sin(a),z+8.16*cos(a),.34,.69,.64);
     }
    }
    terrain.box(0x5c6469,x+.3*end,7.16,-11,1.71,5.2,37);
    terrain.box(0x92989a,x-end*.64,6.44,-11,.21,.369,37);
    terrain.box(0x57615b,x-end*.59,2.7,-11,.77,12,1.062);
    for(let i=0;i<22;i++)terrain.solid(flint,i%2?0x506461:0x687268,x+end*.72,9,-31+i*1.83,3.16,2+noise(i)*5,4.37);
   }
   const rails=batch();
   for(let i=-5;i<=5;i++){
    rails.box(steel,i*1.5,y+.51,0,.154,1.035,.15);
    rails.box(i%2?white:red,i*1.5,y+1.113,0,.192,.144,.194);
   }
   for(const h of [.45,.81])rails.box(silver,0,y+h,0,16.5,.202,.16);
   repeat(ctx,rails,'reflector-rail',16.5,5,speed,6.51);
   drift(ctx,world,'rain-streaks',[0xb6cde1,0xcad6df],114,(mark,i,t)=>{
    mark(mod(13.1*i-t*24,57)-28,mod(i*9.32-t*21,15)-5,-29-i%7,.009,.167,.156);
   });
   drift(ctx,world,'valley-mist',[0xcfe1e3,0xadc7ce],28,(mark,i,t)=>mark(mod(6*i-t*4,80)-40,-2+noise(i)*5,-34-i%9,9,1.63),true);
  }
  if(west){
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
  }
  put(world,terrain,'switchbacks');
 }
 if(!west){
  const guard=batch();
  for(let j=-2;j<=2;j++){
   guard.box(steel,j*3,y+.59,0,.14,1.2,.15);
   guard.box(j%2?red:white,j*3,y+1.15,.15,.22,.28,.24);
   for(const h of [.47,.89])guard.box(silver,j*3,y+h,0,3,.19,.115);
  }
  if(alpine){
   guard.box(ink,0,y+2.15,0,1.412,1.46,.17);
   for(let j=-4;j<=4;j++)guard.box(j%2?white:0xc82d35,j*1.66,y+.277,0,1.66,.419,.453);
   for(const d of sides)guard.box(gold,.03,y+2.15+d*.29,.106,1.14,.32,.087,d*.58);
  }else{
   for(let i=-6;i<7;i++){
    guard.solid(flint,i%2?0x3b7047:0x416240,i*1.11,y+.37,-.86,.92,.72,.94);
    guard.solid(flint,i%2?0xe67276:0xffb180,i*1.11,y+.98,-.44,.48,.24,.351);
   }
   guard.solid(tube,0x71513d,0,y+3.33,0,.18,6.88,.21);
   for(let i=0;i<10;i++){
    const a=i*pi/5;
    guard.solid(flint,i%2?0x214b49:0x428169,1.24*cos(a),y+6.69+.6*sin(i*7),-1.24*sin(a),1.97,.18,.493,rot(0,a,-.31));
   }
  }
  repeat(ctx,guard,alpine?'bend-sign':'palm-avenue',15,6,speed,-29);
 }
}
