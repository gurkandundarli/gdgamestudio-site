import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,rubber,steel,silver,white,red,blue,cyan,gold,flint,ball,tube,tip,rot,front,along,noise,lost,won,broken,node,put,beam,rod,alloy,paint,leather,visor,screen,masonry,drift,repeat} from './landscape65.js';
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
  b.solid(tube,silver,0,0,.208*d,.077,.064,.077,front);
  for(let i=0;i<(low?10:20);i++){
   const a=i*pi/(low?5:10),u=a+d*.46;
   beam(b,silver,[.089*cos(a),.089*sin(a),d*.1],[.52*cos(u),.52*sin(u),-.041*d],.014);
   if(i%2===0)beam(b,brace,[0,0,d*.144],[.253*cos(a),.253*sin(a),d*.144],.047);
   if(!low)b.box(0x2b2d34,.726*cos(a),.726*sin(a),d*.066*s,.032,.117,.1*s,a,0,d*.45);
  }
 }
 const wheel=node(frame,rear?'paralever-rear':'telelever-front',x,.745*r),spin=put(wheel,b,'cross-spoke-rim',alloy);
 animate.push((t,g)=>{
  const flat=!!(broken(g,far)&(rear?1:2)),wreck=lost(g,far);
  wheel.scale.set(r,r*(flat?.84:1),1);wheel.position.y=.745*wheel.scale.y;
  spin.rotation.z=-t*20/r;
  wheel.rotation.y=(rear?0:.065*sin(1.6*t))+.42*wreck;
 });
}
function fairing(ctx,suspension){
 const {batch,far,hull,unlit,animate}=ctx;
 const body=batch(),hardware=batch(),glass=batch(),lamps=batch(),dark=batch(),primary=far?red:blue;
 const trim=far?0x173f83:0xf12b2b;
 // The rear subframe, stepped two-part saddle, hollow tank recess and beak.
 hull(body,[white,white,primary,ink,ink],[[-1.94,1.86,.33,.045],[-1.44,1.8,.47,.16],[-.39,1.63,.31,.21],[.24,1.51,.38,.11]]);
 hull(dark,[rubber,ink,rubber,rubber,rubber],[[-1.92,1.99,.34,.055],[-1.31,2.01,.46,.096],[-1.03,1.91,.46,.12],[-.39,1.87,.39,.094],[-.01,1.99,.31,.069]]);
 hull(body,[primary,white,white,primary,ink],[[-.42,1.87,.29,.034],[.14,2,.58,.31],[.69,2.06,.635,.377],[1.13,2.1,.48,.286],[1.5,2.13,.32,.139]]);
 hull(body,[white,primary,primary,trim,ink],[[1,2.02,.38,.2],[1.6,2.01,.524,.17],[2.38,1.87,.383,.08],[2.5,1.89,.29,.027]]);
 hull(dark,[ink,ink,rubber,rubber,rubber],[[1.19,2.27,.34,.185],[1.76,2.254,.49,.226],[1.94,2.23,.424,.171]]);
 for(const d of sides){
  for(const [x,y,z,X,Y,Z] of [[-1.86,1.86,.38,-.19,1,.36],[-1.09,1.89,.39,-.59,.83,.36],[-.64,.88,.36,.92,1.91,.42],[-.63,1.82,.34,-.57,.89,.36],[-.58,.83,.41,.79,.71,.4]]){
   rod(hardware,primary,[x,y,z*d],[X,Y,Z*d],.049);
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
  // Twin air-cooled heads and fins, brushed engine guards and exhaust headers.
  hardware.solid(tube,brace,.305,1.125,.564*d,.342,.57,.35,front);
  for(let i=0;i<6;i++)hardware.solid(tube,i===5?silver:titanium,.31,1.122,(.49+i*.075)*d,.36,.026,.36,front);
  hardware.solid(ball,ink,.32,1.11,.907*d,.362,.289,.132);
  for(let j=-1;j<=1;j++)hardware.box(titanium,.306,1.114+j*.088,1.039*d,.402,.023,.021,.13);
  const rail=[[-.15,.812,.82*d],[.676,.737,.92*d],[.867,1.277,.87*d],[.655,1.602,.71*d],[-.11,1.454,.68*d],[-.15,.812,.82*d]];
  for(let j=1;j<rail.length;j++)rod(hardware,silver,rail[j-1],rail[j],.041);
  rod(hardware,0xb98964,[.623,1.191,.53*d],[.8,.657,.49*d],.073);
  rod(hardware,0xb98964,[.8,.657,.49*d],[-.68,.733,.44*d],.076);
  // Luggage with bevels, lid gasket, tie-downs, latches and reflectors.
  const z=.766*d;
  hardware.box(ink,-1.57,1.573,z,1.211,.806,.604);
  hardware.box(titanium,-1.57,1.568,z,1.164,.727,.63);
  hardware.box(silver,-1.57,1.874,z,1.216,.134,.655);
  hardware.box(ink,-1.57,1.787,z,1.219,.043,.657);
  for(const e of sides){
   const x=-1.57+e*.459;
   hardware.box(brace,x,1.77,d*1.102,.144,.219,.051);
   hardware.box(silver,x,1.763,d*1.133,.084,.099,.021);
   hardware.box(ink,x,1.966,z,.054,.05,.47);
   hardware.box(ink,-1.57+e*.543,1.241,d*1.076,.145,.141,.058);
  }
  hardware.box(ink,-1.57,1.536,d*1.085,.845,.035,.046);
  lamps.box(red,-2.18,1.54,z,.052,.09,.382);
  // Leading edge graphics and split projector lamp assembly.
  body.box(primary,.644,2.103,.635*d,.845,.197,.046,.18);
  body.box(trim,.691,1.961,.626*d,.702,.058,.044,.18);
  hardware.solid(tube,ink,1.937,2.257,.201*d,d<0?.212:.168,.128,d<0?.212:.168,along);
  lamps.solid(tube,d<0?0xe3fcff:0xfff2c2,2.012,2.257,.201*d,d<0?.166:.118,.045,d<0?.166:.118,along);
  lamps.box(cyan,1.939,2.066,d*.236,.079,.044,.334);
  rod(hardware,brace,[.927,2.329,0],[.722,2.509,.941*d],.044);
  body.box(white,.85,2.516,.874*d,.123,.175,.45,.29);
  rod(hardware,ink,[.762,2.526,.702*d],[.911,2.904,.9*d],.022);
  dark.solid(ball,ink,.916,2.913,.913*d,.074,.113,.167);
  hardware.solid(ball,sky,.886,2.913,.913*d,.062,.084,.142);
  lamps.box(gold,1.514,2.292,.558*d,.14,.067,.099);
  rod(hardware,steel,[1.704,2.444,.341*d],[1.399,3.079,.402*d],.023);
 }
 dark.solid(ball,rubber,-.214,1.166,0,.674,.557,.549);
 hardware.box(titanium,.19,.629,0,1.331,.187,.855,-.044);
 hardware.solid(tube,titanium,-1.581,1.066,.604,.166,1.275,.166,rot(0,0,1.324));
 hardware.solid(tube,rubber,-2.21,1.227,.604,.114,.056,.114,rot(0,0,1.324));
 lamps.box(0xff3834,-1.942,1.89,0,.09,.112,.65);
 glass.box(sky,1.568,2.736,0,.042,.821,.807,.447);
 glass.box(0xc2f8ff,1.389,3.108,0,.053,.044,.802,.447);
 put(suspension,hardware,'boxer-engine',alloy);
 put(suspension,body,'rally-fairing',paint).castShadow=true;
 put(suspension,dark,'saddle',leather);
 put(suspension,glass,'windshield',screen);
 const running=put(suspension,lamps,'adaptive-projectors',unlit);
 animate.push((t,g)=>running.visible=lost(g,far)<.91||sin(t*27)>.21);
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
  pilot.rotation.x=-.071*sin(1.51*t)+slide*.23;
  pilot.rotation.z=.12*salute+.43*slide;
  pilot.position.set(.287*salute+.72*slide,.043*sin(10*t)-.45*slide,0);
  glint.position.z=.146*sin(3*t);glint.visible=cos(t*2.6)>.04;
 });
}
export function adventure(ctx){
 const {frame,far,batch,b,animate,light,accent,reduced}=ctx;
 // Keep the foot surface narrow and open on its sides. In tracking shots
 // the cameras follow the riders directly, with the combat rail out of frame.
 b.box(ink,0,-.107,0,12.8,.21,2.91);
 for(let i=-15;i<=15;i++)b.box(i%3?steel:0x778694,i*.408,-.035,0,.389,.069,2.83);
 for(const d of sides){
  b.box(ink,0,-.081,d*1.781,12.8,.176,.733);
  b.box(accent,0,-.082,d*2.152,12.8,.136,.051);
  light.box(cyan,0,.009,1.537*d,12.81,.014,.034);
  for(let i=-11;i<=11;i++){
   b.box(steel,.548*i,.007,d*1.833,.384,.013,.405,0,.36);
   b.box(white,.548*i,.016,d*1.833,.084,.009,.401,0,.36);
  }
 }
 // The combat rig runs as an outrigger. A sliding rail on the far
 // edge lets the bike move fore and aft while the fighting surface stays
 // in exactly the same frame as cover and shot projection.
 const hitch=batch(),dir=far?1:-1,reach=far?4.08:11.96;
 for(const d of sides){
  // The two independent sprung axles take the load of the sidecar.
  const x=d*5.08,z=-dir*.72;
  b.solid(tube,rubber,x,-2.92,z,.721,.52,.721,front);
  for(const side of sides){
   b.solid(tube,steel,x,-2.92,z+side*.269,.494,.055,.494,front);
   b.solid(tube,ink,x,-2.92,z+side*.318,.398,.05,.398,front);
   b.solid(tube,silver,x,-2.92,z+side*.356,.152,.09,.152,front);
   beam(b,steel,[x,-2.92,z+side*.37],[x,-.23,z+side*.37],.143);
   beam(b,ink,[x,-2.38,z+side*.37],[x-d*1.39,-.21,z+side*.37],.141);
   rod(b,accent,[x,-1.7,z+side*.37],[x,-.43,z+side*.37],.136);
  }
  b.box(ink,x,-2.13,z,1.69,.152,1.11);
  b.box(accent,x,-2.086,z,1.67,.081,1.14);
  beam(hitch,steel,[d*1.13,-2.44,(reach-.32)*dir],[d*1.71,-2.78,1.47*dir],.129);
  beam(hitch,silver,[d*1.32,-2.59,3.41*dir],[d*1.64,-.21,1.73*dir],.119);
  beam(hitch,ink,[d*1.64,-.21,1.73*dir],[d*1.71,-2.78,1.47*dir],.174);
  hitch.box(accent,d*1.64,-.32,1.73*dir,.54,.294,.48);
  hitch.box(steel,d*1.67,-2.7,1.47*dir,.34,.37,.36);
 }
 hitch.box(ink,0,-2.7,1.47*dir,3.55,.149,.21);
 hitch.box(steel,0,-2.44,(reach-.6)*dir,2.31,.139,.213);
 const coupler=put(frame,hitch,'outrigger',alloy);
 coupler.matrixAutoUpdate=false;
 const mount=node(frame,'adventure-bike'),bike=node(mount,'lean'),body=node(bike,'suspension');
 runningGear(ctx,bike,-1.61,true);runningGear(ctx,bike,1.61,false);
 fairing(ctx,body);pilot(ctx,body);
 const contact=batch();contact.solid(tube,0x1c2028,0,.012,0,2.31,.017,.64);
 put(mount,contact,'contact-patch');
 drift(ctx,mount,'gravel',[silver,0x958673,white,0x574c43],66,(mark,i,t,g)=>{
  const a=mod(noise(i)+t*(1.5+noise(i+3)),1),h=noise(i+7),v=lost(g,far);
  mark(-1.61-a*(5+h*4),.09+a*(1-a)*(h*3+v*2),(h-.5)*a*2,.024+a*.074,.027,.03);
 });
 drift(ctx,mount,'axle-spray',[0xd4e9ee,0x7d929c],22,(mark,i,t)=>{
  const a=mod(noise(i)+t*1.4,1);
  mark(-1.68-a*7,.13+.46*a*noise(i+7),sin(i)*a,.32+1.32*a,.18+a*.54);
 },true);
 drift(ctx,mount,'skid-sparks',[gold,0xffef96,0xff7838],42,(mark,i,t,g)=>{
  const a=mod(noise(i)+3*t,1),size=lost(g,far);
  mark(.4-5*a,.07+a*(1-a)*3*noise(i+9),sin(i)+.8,size*.131,size*.022,-.045*size);
 });
 animate.push((t,g)=>{
  const hero=!reduced?.matches&&((g.showFly&&!g.cine&&!g.victory)||g.victory>.25);
  const crash=!reduced?.matches&&g.cine?.p>.68&&!g.cine.nonLethal;
  const f=lost(g,far),slide=crash?smooth(g.cine.p,.68,.97):0;
  frame.getObjectByName('structure').visible=frame.getObjectByName('running-lights').visible=!(hero||crash);
  const x=(far?g.ex:g.px)??0,d=far?-1:1;
  const combat=!(hero||crash),offset=far?3.42+x*.24:-6.84+.59*x;
  // Shear only the towing struts, leaving both attachment points anchored
  // even when the combatant runs to the outside edge of the carrier.
  const anchor=T.MathUtils.clamp(offset,-4.34,4.34);
  const skew=(offset-anchor)/(dir*(reach-.32-1.73));
  coupler.visible=combat;
  coupler.matrix.set(1,0,skew,anchor-skew*dir*1.73, 0,1,0,0, 0,0,1,0, 0,0,0,1);
  coupler.matrixWorldNeedsUpdate=true;
  mount.scale.setScalar(combat?(far?1.027:1.158):1);
  mount.position.set(hero?2*d:combat?offset:x,-3.65,hero?-8*d:combat?dir*reach:3*d*slide*(f>0?1:0));
  const turn=sin(1.51*t+.16*d),lean=.245*turn;
  bike.rotation.x=lean*(1-f)-1.29*f;
  bike.rotation.y=.052*turn+.63*f;
  bike.rotation.z=.292*won(g,far);
  bike.position.set(-1.66*f,.44*f+1.64*sin(bike.rotation.z),.59*f);
  body.position.y=.032*sin(14*t)+.018*sin(21*t)-.085*(broken(g,far)?1:0);
 });
}

export function highway(ctx){
 const {world,map,batch,animate,low}=ctx,alpine=map===46,west=map===45,y=alpine?-3.65:west?-4.4:-3.05;
 const road=batch(),marks=batch(),trees=batch(),terrain=batch(),speed=west?11:alpine?20:25;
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
 if(alpine||west){
  for(let i=0;i<(low?6:8);i++){
   const x=i*(low?3.87:2.9)-10,z=-noise(i)*5,h=2+noise(i+2)*5;
   trees.solid(flint,west?0xb45831:0x78787b,x,-5,z,3.77,h,3.25);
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
     ridge.solid(flint,[0x546062,0x737577,0x837e74][i%3],x,-4.69,z,2.72,h,2.39);
     ridge.solid(flint,i%2?0x607736:0x36573d,x,-4.31+h*.73,z*.55,1.75,.89,.94);
     if(i%3===0){
      const height=h*1.23+1.61;
      ridge.box(0x48372d,x,-3+height*.37,z,.17,height,.17);
      for(let j=0;j<4;j++){
       const r=(1-.19*j)*height*.255;
       ridge.solid(tip,[0x153d38,0x185144,0x2b6951,0x477c4f][j],x,-2+height*j*.21,z,r,height*.59,r);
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
