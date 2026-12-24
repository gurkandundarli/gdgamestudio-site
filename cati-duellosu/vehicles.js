import {themes75,motion75,location75} from './locations75.js';
import {themes65,motion65,location65} from './locations65.js';
import * as T from './three.module.js';
import {themes55,motion55,location55} from './locations55.js';
import {locationThemes,locationMotion,location45,seaImpact} from './locations45.js';

// All motion uses the shared moving frame of the two decks. Ballistics, cover
// and camera projection stay in metres, even when the scenery rushes past.
export const vehicleThemes=[
 {deck:0x9dacae,line:0x485767,trim:0xffb126,fill:0xf3ddd0,frame:0x354258,sky:0xffe4c5,sun:0xffda8d,rim:0xc2edff},
 {deck:0x485377,line:0x192344,trim:0x74fff5,fill:0x93a2c5,frame:0x272c52,sky:0xc9caff,sun:0xffceea,rim:0xff56be},
 {deck:0xd59a67,line:0x894933,trim:0xffcc47,fill:0xfdf9e5,frame:0x1d5c82,sky:0xdafaff,sun:0xfff6c8,rim:0x43faff},
 {deck:0x7f96ab,line:0x455978,trim:0xffbf18,fill:0xdbe3e8,frame:0x33415c,sky:0xfffeec,sun:0xffe4b6,rim:0x78d4ff},
 {deck:0xbad2e4,line:0x2e4f75,trim:0xff6640,fill:0xd7e4eb,frame:0x253d60,sky:0xe1faff,sun:0xfff4d6,rim:0x97f9ff},
 {deck:0x77778b,line:0x3f3752,trim:0xffb013,fill:0xc9bad5,frame:0x302848,sky:0xffddd7,sun:0xffbf82,rim:0xf785d4},
 {deck:0x9aafc6,line:0x34455c,trim:0xe63643,fill:0xffece0,frame:0x26355d,sky:0xd7fcff,sun:0xffdfa9,rim:0xff9372},
 {deck:0x446277,line:0x193349,trim:0xffad0e,fill:0xa3b9bb,frame:0x1c2a3a,sky:0xbce8f8,sun:0xffd295,rim:0xfc7331},
 {deck:0x344458,line:0x12192a,trim:0xffb515,fill:0xd6dde6,frame:0x273552,sky:0xffebcd,sun:0xffdc98,rim:0x52faff},
 {deck:0x607a8f,line:0x233651,trim:0xf5c537,fill:0xc3d7e6,frame:0x233647,sky:0xc4e5ff,sun:0xffdcaa,rim:0x7aefff},
 {deck:0x98cfea,line:0x4087c6,trim:0xf55130,fill:0xf5fcff,frame:0x273552,sky:0xf2fdff,sun:0xffefc1,rim:0x6cd8ff},
 {deck:0xca914d,line:0x824f2a,trim:0xffe399,fill:0xffce85,frame:0x503333,sky:0xffe2d6,sun:0xffd49b,rim:0xff9176},
 {deck:0x888d9b,line:0x373443,trim:0xff9d19,fill:0xd2c5bc,frame:0x373147,sky:0xf5d7cc,sun:0xffbb78,rim:0xff6545},
 ...locationThemes,...themes55,...themes65,...themes75
];
const pi=Math.PI,V=T.Vector3,signs=[-1,1],white=0xf8f5de,ink=0x19263c,black=0x121a2a,
 silver=0xb6cada,steel=0x566a88,orange=0xff751a,glass=0x1e4564,ice=0x58bedb;
const drum=new T.CylinderGeometry(1,1,1,12),cone=new T.CylinderGeometry(.45,1,1,8);
const across=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2);
function stripe(b,c,x,y,z,w,d,angle=0){
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const point=(u,v)=>[x+u*cos+v*sin,y,z-u*sin+v*cos];
 b.quad(c,point(-w/2,-d/2),point(-w/2,d/2),point(w/2,d/2),point(w/2,-d/2));
}
function panel(b,c,x,y,z,w,h){
 b.quad(c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
}
// Successive transverse sections define the nose, beltline and keel.
function hull(b,colors,sections){
 let prev;
 for(const [x,y,r,h] of sections){
  const ring=[[-.88,1],[.88,1],[1,.66],[1,-.46],[.66,-1],[-.66,-1],[-1,-.46],[-1,.66]].map(([u,v])=>[x,y+h*v,r*u]);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   if(prev)b.quad(colors[Math.min(i,8-i)],prev[i],prev[j],ring[j],ring[i]);
   else b.tri(colors[2],[x,y,0],ring[i],ring[j]);
  }
  prev=ring;
 }
 for(let i=1;i<7;i++)b.tri(colors[2],prev[0],prev[i+1],prev[i]);
}
function deck(b,map,p,accent){
 b.box(p.deck,0,-.086,0,13,.172,4.16);
 const boat=map===7;
 for(let i=-6;i<=6;i++){
  if(!boat)stripe(b,p.line,i,.002,0,.017,4.1);
  else stripe(b,p.line,0,.002,i*.31,13,.017);
 }
 for(const side of signs){
  const x=side*5.72;
  b.box(p.frame,0,-.078,side*2.054,13.04,.19,.094);
  stripe(b,p.trim,0,.009,side*1.825,13,.064);
  stripe(b,p.line,0,.007,side*1.71,13,.082);
  stripe(b,white,0,.006,side*.88,11.28,.039);
  for(let k=-10;k<=10;k++)stripe(b,k%2?p.trim:p.frame,k*.58,.009,side*1.49,.30,.134,.46);
  stripe(b,accent,x,.01,0,.12,3.5);
  for(let j=0;j<3;j++)for(const d of signs)stripe(b,white,x-side*(.48+.31*j),.012,d*.18,.123,.47,side*d*.71);
  if(map===6)for(let i=-3;i<=3;i++)stripe(b,p.frame,i*1.5,.004,side*.61,.4,.072);
  // Recessed service covers, with the player lane free of raised geometry.
  for(const s of signs){
   const u=side*3.693,v=s*1.22;
   stripe(b,p.frame,u,.008,v,1.481,.482);
   stripe(b,boat?white:silver,u,.009,v,1.379,.427);
   if(boat){
    stripe(b,p.deck,u,.011,v,1.312,.359);
    stripe(b,p.line,u,.012,v,.328,.097);
   }else{
    for(let n=-4;n<=4;n++)stripe(b,p.frame,u+n*.125,.011,v,.073,.293,.173);
   }
  }
 }
}
function wheels(group,batch,animate,xs,z,y,r,rate,train=false,twoSided=false){
 const b=batch();
 b.solid(drum,train?steel:black,0,0,0,r,.32,r,across);
 b.solid(drum,silver,0,0,.165,r*.62,.05,r*.62,across);
 b.solid(drum,ink,0,0,.202,r*.35,.049,r*.35,across);
 for(let n=0;n<3;n++)b.box(white,0,0,.23,r*.125,r*.94,.02,n*pi/3);
 // The victory camera also sees the reverse side of the bike.
 if(twoSided){
  b.solid(drum,silver,0,0,-.165,r*.62,.05,r*.62,across);
  b.solid(drum,ink,0,0,-.202,r*.35,.049,r*.35,across);
  for(let n=0;n<3;n++)b.box(white,0,0,-.23,r*.125,r*.94,.02,n*pi/3);
 }
 const template=b.mesh();
 for(const x of xs){
  const wheel=template.clone();wheel.name=train?"steel-wheel":"pneumatic";group.add(wheel);wheel.position.set(x,y,z);
  animate.push(t=>{wheel.rotation.z=-rate*t/r});
 }
}
function express(group,b,accent,far,batch,animate){
 hull(b,[silver,white,white,ink,steel],[
  [-8,-1.61,1.84,1.31],[6.6,-1.61,2.03,1.51],[8,-1.68,1.96,1.39],
  [9.84,-2.06,1.41,.87],[11,-2.38,.75,.495],[11.44,-2.48,.19,.26]]);
 b.box(ink,-8.4,-1.61,0,.83,2.48,3.22);
 const wagon=batch();
 wagon.box(silver,-17,-1.57,0,16.6,3.12,4);
 wagon.box(glass,-17,-1.51,0,16.62,1.31,4.04);
 for(let n=0;n<10;n++)wagon.box(white,-9.29-1.62*n,-1.53,2.04,.223,1.46,.08);
 wagon.box(accent,-17,-2.59,0,16.64,.37,4.05);
 const trailing=wagon.mesh();trailing.name='passenger-car';group.add(trailing);
 for(const s of signs){
  b.box(ink,-.46,-1.51,2.016*s,14.81,1.38,.061);
  b.box(accent,-.42,-2.49,2.038*s,14.98,.37,.055);
  b.box(accent,7.72,-2.62,s*1.937,1.73,.36,.11,-.133,s*.076);
  b.box(ink,8.13,-1.56,1.821*s,2.34,1.04,.165,-.237,s*.236);
  b.box(ice,8.25,-1.34,1.937*s,1.93,.13,.054,-.237,s*.236);
  b.box(white,9.39,-2.39,1.603*s,.67,.16,.178,-.13,s*.39);
 }
 for(let i=-3;i<=3;i++){
  const x=i*1.49-.48;
  if(Math.abs(i)===3){
   b.box(accent,x,-1.71,2.09,1.34,2.48,.048);
   for(const s of signs)b.box(glass,x+s*.313,-1.35,2.132,.465,1.12,.033);
   b.box(ink,x,-1.71,2.143,.046,2.48,.026);
  }else{
   panel(b,glass,x,-1.52,2.06,1.338,1.075);
   panel(b,0x6cacb7,x,-1.21,2.07,1.338,.26);
   b.box(0xb2ebf6,x+.17,-1.45,2.08,.069,.901,.016,-.557);
  }
 }
 b.box(ink,0,-3.075,0,15.03,.415,3.4);
 if(far)wheels(group,batch,animate,[-6,-4.7,4.7,6],1.58,-3.495,.476,15,true);
}
function railBridge(b,world,batch,animate,dist){
 b.box(0x705465,0,-4.29,-dist/2,160,.53,32);
 for(const z of [0,-dist,-dist/2]){
  b.box(0x423848,0,-4.057,z,160,.106,4.36);
  for(const s of signs)b.box(silver,0,-4,z+s*1.58,160,.145,.103);
 }
 const sleepers=batch();
 for(let i=-28;i<=28;i++)stripe(sleepers,0x87665f,i*1.21,-3.991,-dist/2,.254,4.19);
 const ties=sleepers.mesh();world.add(ties);
 animate.push(t=>{ties.position.x=-(15*t%1.21)});
 for(const z of [-4.2,-17.8])b.box(0xa63c2a,0,-3.47,z,160,.18,.23);
 b.box(0x893732,0,-2.14,-27,160,.37,.31);
 b.box(ink,0,3.81,-28,160,.041,.045);
 const arch=batch();
 arch.box(0xcd5031,0,.32,0,.62,8.53,.56);
 arch.box(0xffb352,0,4.4,0,1.43,.39,.81);
 for(const s of signs){
  arch.beam(0xab4233,new V(0,4.21,0),new V(s*7,-3.97,0),.359);
  arch.box(0xf6b642,s*.306,.382,.302,.074,8.42,.052);
 }
 arch.box(ink,1.42,-.687,2.53,.135,6.64,.125);
 arch.box(ink,1.42,1.97,2.53,.621,1.34,.376);
 arch.box(0x47ffbd,1.42,2.23,2.75,.365,.365,.077);
 repeat(world,arch.mesh(),animate,14,11,15,-28);
}
function repeat(group,mesh,animate,spacing,count,speed,z,offset=0){
 for(let i=0;i<count;i++){
  const part=mesh.clone();group.add(part);
  animate.push(t=>{
   const span=spacing*count;
   part.position.set(((i*spacing+offset-speed*t)%span+span)%span-span/2,0,z);
  });
 }
}
function helicopter(group,b,accent,far,batch,animate,unlit){
 hull(b,[steel,0x596c96,0x394c72,0x263753,ink],[
  [-10,-.81,.36,.84],[-8,-1.06,1.583,1.72],[-6.4,-1.665,2.02,1.636],
  [6.3,-1.665,2.02,1.636],[7.73,-1.753,1.8,1.389],[9.18,-2.128,1.12,.806],[9.63,-2.21,.32,.429]]);
 b.box(ink,0,-2.945,0,13.44,.685,3.718);
 for(const s of signs){
  const x=7.616*s;
  b.box(steel,x,-.133,0,2.114,1.372,2.97);
  b.box(ink,x,.527,0,1.847,.32,2.76);
  b.solid(drum,steel,x,1.338,0,.699,1.467,.699);
  b.solid(cone,0x334264,x,2.309,0,.789,.915,.789);
  b.solid(drum,silver,x,3.037,0,.148,1.077,.148);
  for(let i=0;i<3;i++)b.solid(drum,i===1?accent:ink,x,.816+i*.44,0,.75,.197,.75);
  for(const d of signs){
   const z=1.32*d;
   b.box(0x273553,x,.086,z,2.036,.788,.759);
   for(let n=0;n<6;n++)b.box(steel,x-.707+n*.286,.097,1.714*d,.084,.571,.069,-.25);
   b.beam(ink,new V(x,-.441,d*1.892),new V(.8*x,.254,d*1.33),.166);
   b.beam(steel,new V(s*3.94,-2.42,d*1.607),new V(s*4.77,-3.74,d*2.184),.192);
   b.box(ink,0,-3.745,2.187*d,10.786,.208,.229);
   b.box(silver,s*5.64,-3.608,d*2.179,.642,.177,.214,s*.472);
  }
  const y=3.537+s*.116;
  const r=batch();
  for(let i=0;i<4;i++){
   const a=i*pi/2,dx=Math.cos(a),dz=-Math.sin(a);
   r.box(ink,3.361*dx,0,3.361*dz,6.664,.085,.403,0,a);
   r.box(steel,dx,.024,dz,1.765,.133,.227,0,a);
   r.box(orange,6.543*dx,.024,6.543*dz,.377,.111,.418,0,a);
   r.box(white,6.17*dx,.024,6.17*dz,.121,.111,.417,0,a);
  }
  r.solid(drum,black,0,.031,0,.446,.286,.446);
  const rotor=r.mesh();rotor.position.set(x,y,0);group.add(rotor);
  const lamp=batch();lamp.solid(drum,s>0?0x6affdf:0xff3e72,0,.191,0,.192,.181,.192);
  const beacon=lamp.mesh(unlit);rotor.add(beacon);
  animate.push(t=>{rotor.rotation.y=s*t*14.12;beacon.visible=(t+(.5+.5*s)*.57)%1.14<.41});
 }
 for(let i=-3;i<=3;i++){
  const x=i*1.66;
  b.box(ink,x,-1.364,2.034,1.344,1.049,.073);
  panel(b,glass,x,-1.364,2.077,1.151,.827);
  panel(b,ice,x,-1.125,2.081,1.151,.149);
  if(i%2)panel(b,accent,x,-2.243,2.044,1.574,.2);
 }
 b.box(ink,7.385,-1.405,1.844,2.21,1.2,.291,-.18,.173);
 b.box(ice,7.441,-1.115,2.001,1.978,.313,.105,-.18,.173);
 b.box(silver,7.41,-1.464,2.006,.102,1.284,.134,-.301);
 for(const s of signs){
  const x=s*1.681;
  b.box(ink,x,-1.578,2.09,2.46,2.652,.09);
  const door=batch();
  door.box(steel,0,0,0,2.29,2.549,.086);
  door.box(accent,0,-.73,.052,2.265,.374,.039);
  door.solid(drum,ink,0,.325,.05,.528,.076,.528,across);
  door.solid(drum,ice,0,.325,.093,.385,.025,.385,across);
  door.box(black,-s*.811,-.232,.08,.091,.4,.095);
  const slide=door.mesh();group.add(slide);
  animate.push(t=>{slide.position.set(x+s*1.37*T.MathUtils.smoothstep(Math.sin(.853*t+s),.4,.91),-1.578,2.174)});
 }
}
function airspace(world,batch,animate,unlit){
 // Towers are always below the combat plane in the gap. Two more distant
 // rows rise into the sunset, moving at the same world speed.
 for(const [i,z] of [-12,-35,-57].entries()){
  const b=batch();
  for(let j=0;j<4;j++){
   const x=(j-1.5)*10,y=(i?[-3,1,-5,4][j]:[-12,-10,-9,-14][j])-i;
   const w=[6,4.5,7,4.7][j];
   b.box([0x493f70,0x302e56,0x886798][(i+j)%3],x,y-14,0,w,28,5);
   b.box(0x242848,x,y,0,w+.24,.21,5.05);
   b.box(0x505183,x,y+.485,0,w*.66,1,2.91);
   for(let k=0;k<7;k++)panel(b,k%3?0x8073c5:j%2?0xff94b9:0x58dded,x,y-1.624*k-.71,2.508,w*.84,.279);
   if(j%2){
    b.box(steel,x,y+2,0,.101,4,.102);
    b.box(0xff4267,x,y+4.1,0,.261,.27,.26);
   }
  }
  repeat(world,b.mesh(unlit),animate,40,5,8,z,i*13.7);
 }
 const lights=batch();
 for(let i=0;i<12;i++)lights.box(i%2?0x8bf5ff:0xff7cab,i*3.61-20,-4.8-1.76*Math.sin(i*4.33),i%3,1.26,.045,.069);
 repeat(world,lights.mesh(unlit),animate,44,3,22,-16);
}
function launch(group,b,accent,far,batch,animate,unlit){
 hull(b,[white,silver,accent,glass,ink],[
  [-7.31,-1.041,1.83,.908],[-6.116,-1.111,2.15,1.064],[6.45,-1.114,2.144,1.102],
  [8.74,-.712,1.599,.814],[10.499,-.253,.672,.531],[11.212,.038,.057,.361]]);
 for(const s of signs){
  b.box(white,-.27,-.523,2.106*s,13.582,.18,.135);
  b.box(ink,-.27,-1.35,2.106*s,13.582,.094,.127);
  b.box(ink,7.48,-1.154,1.907*s,2.23,.115,.107,.158,s*.209);
  b.box(white,8.416,-.217,1.553*s,3.61,.186,.142,.174,s*.285);
  b.beam(white,new V(6.031,.584,s*1.878),new V(10.99,.923,s*.153),.057);
  for(let i=0;i<4;i++)b.box(silver,6.19+i*1.419,.309+i*.096,s*(1.855-i*.462),.062,.627,.062);
  b.box(glass,7.437,.381,s*.744,.124,.914,1.57,-.574,s*.215);
  b.box(ice,7.249,.705,s*.793,.125,.091,1.62,-.574,s*.215);
  b.box(ink,-7.679,-.895,s*.94,.965,1.577,1.021);
  b.box(white,-7.679,-.139,s*.94,1.02,.411,1.098);
  for(let i=0;i<4;i++)b.box(steel,-7.697,-.53+i*.12,s*1.484,.62,.055,.049);
  b.solid(drum,orange,-6.244,.509,1.647*s,.488,.202,.488,across);
  b.solid(drum,ink,-6.244,.509,1.647*s,.283,.224,.283,across);
  b.box(white,-6.244,.509,1.647*s,.187,.975,.215);
  b.solid(drum,ink,-6.244,.509,1.647*s,.283,.242,.283,across);
 }
 for(let i=-3;i<=3;i++){
  b.solid(drum,silver,i*1.454,-.922,2.153,.316,.079,.316,across);
  b.solid(drum,glass,i*1.454,-.922,2.205,.243,.042,.243,across);
 }
 b.box(steel,-6.423,.701,0,.088,1.4,.088);
 b.box(white,-6.423,1.43,0,1.003,.291,.427);
 const wake=batch();
 for(const s of signs){
  for(let k=0;k<39;k++){
   const u=k/39,x=8.21-u*28,z=s*(1.78+4.98*u+.405*Math.cos(177*u));
   stripe(wake,k%3?0xe7ffff:0x80f9ff,x,.056*Math.sin(k),z,2+1.073*Math.sin(71*u),.32+.52*u,.22*s);
   wake.tri(0xb7f9ff,[x-1,-.077,z],[x+.848,-.077,z],[x-.604,.258+.194*Math.sin(13*k),z+s*.256]);
  }
 }
 const foam=wake.mesh();group.add(foam);
 // Each droplet leaves the bow, rises and falls under gravity. Recycle
 // vertices below the waves, with one draw call for the entire spray.
 const spray=batch();
 for(let j=0;j<68;j++)spray.tri(j%3?0xf3ffff:0x92eaff,[0,0,0],[0,0,0],[0,0,0]);
 const drops=spray.mesh(unlit),points=drops.geometry.attributes.position;
 drops.frustumCulled=false;points.setUsage(T.DynamicDrawUsage);group.add(drops);
 animate.push(t=>{
  for(let j=0;j<68;j++){
   const s=j%2?1:-1,u=(t+j*.25273)%.74;
   const x=8.34-11*u+1.36*Math.cos(1.122*j),y=-1.603+(2.1+.98*Math.cos(2.191*j))*u-4.9*u*u;
   const z=s*(1.72+u*(2.85+1.76*Math.sin(2.341*j))),r=.038+.017*Math.sin(j);
   points.setXYZ(3*j,x-r*3,y-r,z);
   points.setXYZ(3*j+1,x+r,y-r,z);
   points.setXYZ(3*j+2,x+r,y+r,z+s*r);
  }
  points.needsUpdate=true;
 });
 animate.push(t=>{foam.position.set(.226*Math.sin(7*t),-1.478+.066*Math.cos(t*8.5),.099*Math.sin(9*t));foam.scale.z=1+.025*Math.sin(8.78*t)});
}
function sea(world,batch,animate,unlit,low,navy=false){
 const b=batch();
 const m=low?34:60,n=low?29:51;
 const palette=navy?[0x0f395a,0x0f5473,0x307797,0x598294]:[0x146993,0x1286ab,0x119fbc,0x32bfc8];
 // Concentrate the wave grid in the space visible between the boats.
 const at=(j,k)=>{
  const u=2*j/m-1,v=2*k/n-1;
  return [u*(24+68.5*u*u),-1.65,-11-v*(34+(v<0?7:31)*v*v)];
 };
 for(let j=0;j<m;j++)for(let k=0;k<n;k++){
  const a=at(j,k),c=at(j+1,k+1);
  b.tri(palette[(j+5*k)%3],a,at(j+1,k),c);
  b.tri(palette[1+(7*j+k)%3],a,c,at(j,k+1));
 }
 const water=b.mesh(unlit);water.name='swell';world.add(water);
 const p=water.geometry.attributes.position,level=navy?.33:.195;
 p.setUsage(T.DynamicDrawUsage);
 animate.push(t=>{
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   p.setY(i,-1.65+level*(Math.sin(x*.73+z*.34+t*3.71)+.42*Math.cos(x*.22-z*1.34+t*2.87)));
  }
  p.needsUpdate=true;
 });
 const surf=batch();
 for(let i=0;i<142;i++){
  const z=-Math.abs(Math.sin(i*13.261))*38;
  stripe(surf,[0x67e1e7,0x43d9e4,0x0c9fc2,0x95f1ee][i%4],Math.cos(i*5.319)*25,0,z,.96+.68*Math.sin(i),.099+.058*Math.cos(i),.08*Math.sin(i));
 }
 const waves=new T.Group();
 world.add(waves);
 repeat(waves,surf.mesh(unlit),animate,50,4,11,0);
 animate.push(t=>{waves.position.y=-1.573+.047*Math.sin(t*4.1)});
 const bobs=batch();
 bobs.solid(cone,orange,0,.296,0,.517,.811,.517);
 bobs.solid(drum,white,0,.25,0,.425,.147,.425);
 bobs.box(ink,0,.893,0,.077,.769,.077);
 bobs.box(0xffc12d,0,1.325,0,.206,.272,.206);
 const markers=new T.Group();world.add(markers);
 repeat(markers,bobs.mesh(),animate,19,5,10,-12);
 animate.push(t=>{markers.position.y=-1.624+.153*Math.sin(t*2.91);for(const o of markers.children)o.rotation.z=.234*Math.cos(3*t+o.position.x*.2)});
}
function hauler(group,b,accent,far,batch,animate){
 b.box(accent,0,-1.689,0,12.97,3.134,4.053);
 b.box(ink,1.594,-3.428,0,16.81,.42,3.511);
 b.box(silver,0,-3.192,0,13.07,.204,4.132);
 b.box(accent,8.561,-1.901,0,3.718,2.75,3.881);
 b.box(accent,7.668,-.53,0,1.914,.984,3.894);
 b.box(ink,8.93,-1.4,0,2.97,1.187,3.956);
 b.box(glass,9.371,-1.391,0,1.928,.944,4.018);
 b.box(ice,9.422,-1.174,0,1.803,.239,4.023);
 b.box(white,8.641,-.702,0,3.86,.205,4.076);
 b.box(accent,11.21,-2.623,0,1.836,1.275,3.335);
 b.box(ink,12.147,-2.659,0,.097,1.112,2.374);
 b.box(silver,11.973,-3.58,0,.644,.419,3.974);
 for(const s of signs){
  b.box(steel,10.19,-1.398,s*2.195,.13,.108,.648);
  b.box(black,10.19,-1.315,s*2.565,.34,.595,.142);
  b.box(white,11.592,-2.293,s*1.719,.83,.301,.199);
  b.solid(drum,silver,7.035,-1.341,s*2.086,.166,3.775,.166);
  b.solid(drum,ink,7.035,.548,s*2.086,.131,.032,.131);
  b.box(ink,8.676,-2.239,s*1.97,.428,.134,.085);
  b.box(steel,8.903,-3.736,s*1.812,1.926,.542,.458);
  b.box(white,8.903,-3.614,s*2.063,1.951,.087,.094);
  b.box(ink,5.926*s,-1.637,2.053,.124,2.973,.072);
  for(let i=0;i<5;i++)b.box(silver,5.926*s,-.439-i*.576,2.12,.289,.151,.093);
 }
 for(let n=-13;n<=13;n++){
  b.box(0x323f53,n*.427,-1.605,2.013,.05,2.936,.064);
  panel(b,n%2?white:0xf74f2c,n*.427,-3.187,2.073,.403,.13);
 }
 for(let i=-1;i<=1;i++)for(const s of signs)b.box(white,i*.933,-1.611+s*.461,2.095,.504,1.314,.07,.804*s);
 for(const s of signs)for(let i=0;i<3;i++)panel(b,white,s*3.578,-1.762+i*.28,2.091,3.3-.455*i,.123);
 if(far)wheels(group,batch,animate,[-5.228,-3.821,4.328,5.734,11.09],1.815,-3.95,.684,18);
}
function highway(b,world,batch,animate,dist,racing=false){
 if(!racing)b.box(0xb78e69,0,-5.098,-dist,188,.787,135);
 else{
  // Elevated viaduct above a wooded canyon. A repeating stand of pines
  // hides the bottom edge of the panorama without covering the sunset.
  const forest=batch(),fir=new T.ConeGeometry(1,1,6);
  for(let j=0;j<11;j++){
   const x=j*3.37-17,z=-1.5*Math.cos(j*4.4),y=-3.69+1.77*Math.sin(j*4.25);
   for(let k=0;k<3;k++){
    const r=1.46+.438*k;
    forest.solid(fir,[0x588257,0x396354,0x264450][k],x,y-k*1.49,z,r,4.27,r);
   }
   forest.box(0x543e44,x,y-5.6,z,.6,4,.6);
  }
  fir.dispose();
  repeat(world,forest.mesh(),animate,37,5,18,-37);
  b.box(ink,0,-5.15,-dist/2,169,.43,31);
  for(const z of [-26.38,4.37])b.box(orange,0,-4.638,z,169,.17,.18);
 }
 b.box(0x4e5665,0,-4.779,-dist/2,177,.29,31);
 for(const z of [3.53,-dist-3.53])stripe(b,0xf0cb72,0,-4.617,z,160,.153);
 const paint=batch();
 for(const z of [-3.07,-8.344,-13.63,-18.924])stripe(paint,white,0,-4.61,z,3.74,.176);
 repeat(world,paint.mesh(),animate,7.3,14,18,0);
 for(const z of [-dist-4.17,-11]){
  b.box(silver,0,-3.914,z,163,.369,.208);
  b.box(steel,0,-4.03,z,163,.088,.23);
  const fence=batch();
  for(let n=-11;n<=11;n++){
   fence.box(steel,n*4.43,-4.173,0,.1,.973,.105);
   fence.box(orange,n*4.43,-3.79,.124,.183,.164,.063);
  }
  const railing=fence.mesh();world.add(railing);
  animate.push(t=>{railing.position.set(-(18*t%4.43),0,z)});
 }
 for(const [i,z] of [-5.8,-16.17].entries()){
  const car=batch(),c=i?0xff9d00:0x26b0ce;
  car.box(c,0,-3.973,0,4.816,.804,2.058);
  car.box(glass,-.184,-3.34,0,2.783,.645,1.825);
  car.box(c,-.188,-2.948,0,2.861,.153,1.918);
  car.box(ink,0,-3.32,.914,.125,.625,.071);
  for(const s of signs){
   car.solid(drum,black,1.566*s,-4.246,1.017,.394,.21,.394,across);
   car.solid(drum,silver,1.566*s,-4.246,1.137,.223,.047,.223,across);
   car.box((i?-s:s)>0?white:0xe22726,s*2.276,-3.817,1.01,.288,.276,.141);
  }
  if(!racing)repeat(world,car.mesh(),animate,41,3,i?33:6,z,i*16);
  else{
   const traffic=car.mesh();
   for(let j=0;j<3;j++){
    const auto=traffic.clone();world.add(auto);
    animate.push(t=>{
     const x=T.MathUtils.euclideanModulo(41*j+i*16-(i?33:6)*t,123)-61.5;
     const curve=.0021*Math.sin(.93*t);
     auto.position.set(x,0,z+curve*x*x);
     auto.rotation.y=-Math.atan(2*curve*x);
    });
   }
  }
 }
 const side=batch();
 side.box(steel,0,-1.182,0,.17,6.84,.171);
 side.box(0x227c61,0,1.354,0,4.887,2.117,.17);
 for(let i=-1;i<=1;i++)for(const s of signs)side.box(white,1.185*i,1.351+s*.313,.093,.271,1.032,.024,.82*s);
 for(let j=0;j<6;j++){
  const x=6*j-16,z=-3.65-Math.abs(Math.cos(j*2.212))*7;
  side.solid(cone,0x74824b,x,-4.334,z,1.426,1.316,1.534);
  side.solid(cone,0x90a054,x-.906,-4.315,z+1.182,1.119,.842,1.011);
 }
 repeat(world,side.mesh(),animate,36,5,18,-30);
}
// Keep both fighting platforms in the same local frame. Pitch and altitude
// displace the horizon, waves and surrounding skyline, never the hit tests.
export function worldMotion(map,t){
 if(map>=47)return motion75(map,t);
 if(map>=36)return motion65(map,t);
 if(map>=26)return motion55(map,t);
 if(map>=18)return locationMotion(map,t);
 let rise=0,bank=0,tunnel=0;
 if(map===5){
  const phase=((t%20)+20)%20;
  tunnel=T.MathUtils.smoothstep(phase,4,5)-T.MathUtils.smoothstep(phase,11,12);
 }else if(map===6){
  rise=3.04*Math.sin(t*.68)+.84*Math.sin(t*1.59);
  bank=.016*Math.sin(.68*t+1.1);
 }else if(map===7){
  rise=.32*Math.sin(t*2.14)+.11*Math.sin(t*4.89+.83);
  bank=.029*Math.sin(t*2.14+1.42)+.009*Math.cos(t*4.89);
 }else if(map===9){
  rise=1.73*Math.sin(t*.32);
  bank=.012*Math.sin(t*1.34);
 }else if(map===10){
  rise=1.1*Math.sin(t*.38);
  bank=.006*Math.sin(t*.76);
 }else if(map===11){
  rise=3.55*Math.sin(t*.48);
  bank=.018*Math.sin(t*.48+1.57);
 }else if(map===13){
  const phase=T.MathUtils.euclideanModulo(t,20);
  tunnel=T.MathUtils.smoothstep(phase,4,5)-T.MathUtils.smoothstep(phase,11,12);
  bank=.046*Math.sin(t*.93)+.011*Math.sin(t*1.86);
  rise=.083*Math.sin(3*t);
 }else if(map===14){
  rise=.38*Math.sin(t*1.27)+.13*Math.sin(t*2.65);
  bank=.025*Math.cos(t*1.27);
 }else if(map===15){
  rise=1.7*Math.cos(t*.83);bank=.031*Math.sin(.7*t);
 }else if(map===16){
  rise=1.36*Math.sin(t*.58);bank=.021*Math.sin(t*.8);
 }else if(map===17){
  bank=.003*Math.sin(11*t);rise=.029*Math.sin(17*t);
 }
 return {rise,bank,tunnel};
}
function railTunnel(world,batch,animate,unlit){
 const lining=batch(),lamps=batch();
 // At 15 m/s, the 105 m tunnel covers the centre of the view for 7 s.
 lining.box(0x10192f,0,1.3,-25.1,105,12,.25);
 lining.box(0x0b1125,0,6.68,-10,105,.37,30);
 for(const y of [-2.7,-2.3,2.84,3.2])lining.box(0x49536e,0,y,-24.86,105,.118,.14);
 for(let i=-7;i<=7;i++){
  const x=i*7;
  lining.box(0x1c2945,x,.19,-24.94,6.85,5.21,.065);
  lining.box(0x384660,x-3.44,.77,-24.78,.31,10.34,.29);
  lining.box(0x253452,x-3.44,6.38,-10,.38,.36,30);
  lining.beam(0x3b4b6c,new V(x-3.44,3.61,-24.78),new V(x-3.44,6.4,-21.4),.31);
  lining.box(0x121d33,x,4.13,-24.62,4.85,.62,.18);
  lamps.box(i%3?0x89eeff:0xffb639,x,4.13,-24.48,4.48,.21,.16);
  lamps.box(0xff9129,x,-1.35,-24.72,6.84,.068,.13);
  for(const z of [-7,-15])lamps.box(0xd5efff,x,6.3,z,4.2,.1,.54);
  for(const s of signs)lamps.box(0x52c7cb,x-.4,.71+.22*s,-24.67,.17,.71,.09,-s*.86);
 }
 const passage=new T.Group();
 passage.name='rail-tunnel';
 passage.add(lining.mesh(unlit),lamps.mesh(unlit));world.add(passage);
 animate.push(t=>{
  passage.position.x=(8-((t%20)+20)%20)*15;
  passage.visible=Math.abs(passage.position.x)<118;
 });
}
function flyover(world,batch,animate,unlit){
 const arch=batch(),lights=batch();
 arch.box(0x585360,0,6.95,0,7.4,.84,38);
 arch.box(0xb1b2bb,0,7.58,0,7.51,.65,38);
 for(const s of signs){
  arch.box(0x988d84,s*2.71,.92,-16.34,.95,11.2,1.35);
  arch.box(0xb0a697,s*2.71,6.34,0,.84,1.53,38);
  arch.beam(0xb0a697,new V(s*2.71,3.2,-16.34),new V(s*2.71,6.34,-12),.79);
  for(let i=0;i<5;i++){
   lights.box(0xff9626,s*2.71,5.55,-13.8+6.56*i,.32,.12,3.2);
   arch.box(0xffb516,s*2.71,3.1-i*1.44,-15.64,1,.52,.1,-.46);
  }
 }
 // Outside the lanes, passing wind farms at two different depths.
 repeat(world,arch.mesh(),animate,118,2,18,-11);
 repeat(world,lights.mesh(unlit),animate,118,2,18,-11);
 const pole=batch(),rotor=batch();
 pole.solid(cone,0xf8efd7,0,.45,0,.41,11,.41);
 pole.box(white,0,6,0,.82,.72,1.1);
 for(let j=0;j<3;j++){
  const a=2*pi*j/3;
  rotor.box(white,-Math.sin(a)*2.44,Math.cos(a)*2.44,0,.42,4.88,.14,a);
  rotor.box(orange,-Math.sin(a)*4.53,Math.cos(a)*4.53,.078,.424,.64,.03,a);
 }
 rotor.solid(drum,white,0,0,0,.42,.58,.42,across);
 const mast=pole.mesh(),fan=rotor.mesh();
 for(let i=0;i<5;i++){
  const turbine=mast.clone(),blades=fan.clone();turbine.add(blades);world.add(turbine);blades.position.set(0,6,.67);
  animate.push(t=>{turbine.position.set(((i*32-18*t)%160+160)%160-80,0,-47-i%2*10);blades.rotation.z=i+.74*t});
 }
}
const yellow=0xffaf17,ochre=0xc26712;
function gondola(group,b,accent,far,batch,animate,unlit){
 const c=far?0xd92834:0x117dc8;
 hull(b,[silver,white,c,c,ink],[[-6.66,-1.74,1.33,.93],[-6.09,-1.78,2,1.58],[6.09,-1.78,2,1.58],[6.66,-1.74,1.33,.93]]);
 b.box(c,0,-.28,0,12.41,.36,4.07);
 b.box(c,0,-2.74,0,12.09,.81,3.72);
 for(const s of signs){
  b.box(0x22384e,0,-1.38,s*2.008,12,1.86,.06);
  b.box(white,0,-2.39,s*1.928,12.12,.15,.156);
  for(let j=-3;j<=3;j++){
   const x=1.69*j,z=s*2.049;
   b.box(0x347095,x,-1.37,z,1.55,1.57,.055);
   b.box(0x80c8dd,x,-.95,z+s*.034,1.55,.71,.022);
   b.box(0xc2f5ff,x-.23,-.949,z+s*.052,.207,.794,.02,-.47);
  }
 }
 b.box(black,0,-1.78,2.089,2.66,2.97,.088);
 for(const s of signs){
  b.box(c,s*.649,-1.786,2.14,1.242,2.874,.07);
  b.box(0x29608a,s*.652,-1.22,2.193,1.06,1.444,.051);
  b.box(white,s*.179,-2.271,2.217,.071,.46,.092);
  for(const a of [0,pi/3,2*pi/3])b.box(white,s*4.31,-2.849,1.886,.099,.67,.036,a);
 }
 for(const s of signs){
  // A-frame hanger remains outside the playable strip until above head level.
  const x=6.39*s,base=far?1.62:3.02;
  for(const z of [-1.68,1.68]){
   b.box(ink,x,base/2,z,.201,base+.1,.204);
   b.beam(steel,new V(x,base,z),new V(1.76*s,5.12,0),.18);
  }
  b.box(c,x,.17,0,.33,.4,3.59);
  b.box(steel,1.67*s,5.235,0,.97,.42,.84);
  for(const z of [-.28,.28])b.box(ink,0,5.418,z,146,.073,.067);
 }
 b.box(ink,0,5.037,0,4.8,.17,.63);
 b.box(c,0,4.853,0,4.55,.21,.74);
 wheels(group,batch,animate,[-2.04,-1.32,1.32,2.04],.25,5.703,.299,5);
}
function alpine(world,batch,animate,unlit){
 const pine=batch(),tree=new T.ConeGeometry(1,1,6);
 for(let j=0;j<13;j++){
  const x=2.353*j-14.11,h=Math.sin(j*3.77)*2.21-3.5,z=-j%3*1.31;
  for(let k=0;k<3;k++){
   const y=h-k*1.37,r=1.4+k*.225;
   pine.solid(tree,k?0x164760:0x256872,x,y,z,r,4.031,r);
   pine.solid(tree,0xeefaff,x,y+.37,z,r*.86,3.68,r*.86);
  }
 }
 tree.dispose();repeat(world,pine.mesh(),animate,30.6,5,5,-30);
 const post=batch(),wire=batch(),car=batch();
 post.solid(cone,steel,0,-3.23,0,1.07,18,1.07);
 post.box(ink,0,5.88,0,.59,.61,11.56);
 for(const s of signs){
  post.beam(steel,new V(0,2,0),new V(0,5.8,s*5.2),.3);
  post.box(orange,0,6.09,s*5.21,2.98,.63,.71);
  for(let j=-1;j<=1;j++)post.solid(drum,ink,j,6.429,s*5.22,.428,.322,.428,across);
  wire.box(steel,0,6.91,-42+5.22*s,175,.091,.087);
 }
 world.add(wire.mesh());repeat(world,post.mesh(),animate,51,4,5,-42);
 car.box(ink,0,5.42,0,.127,2.92,.116);
 car.box(0x25619e,0,2.52,0,4,3.35,2.6);
 car.box(0x212f55,0,2.964,0,4.09,1.719,2.682);
 car.box(0x77badd,0,3.52,0,4.114,.517,2.725);
 car.box(white,0,4.155,0,4.11,.286,2.75);
 for(const s of signs)car.box(white,s*.71,3,1.413,.09,2.119,.12);
 repeat(world,car.mesh(),animate,47,4,10,-36.77);
}
function lattice(b,x,y,z,length,height,count){
 for(const h of [y,y+height])b.box(yellow,x,h,z,length,.163,.177);
 const w=length/count;
 for(let i=0;i<count;i++){
  const u=x-length/2+i*w;
  b.beam(i%2?ochre:yellow,new V(u,y+(i%2)*height,z),new V(u+w,y+(1-i%2)*height,z),.138);
 }
}
function crane(group,b,accent,far,batch,animate,unlit){
 const mast=-8.31,top=far?7.852:10.45;
 for(const s of signs){
  const z=s*1.78;
  lattice(b,.49,-1.49,z,27.14,1.222,22);
  for(const d of signs)b.box(yellow,mast+1.27*d,-8,z,.26,24,.265);
  for(let k=0;k<10;k++){
   const y=3.9-k*2.34;
   b.box(ochre,mast,y,z,2.62,.166,.161);
   b.beam(yellow,new V(mast-1.25,y,z),new V(mast+1.25,y-2.34,z),.148);
  }
  const apex=new V(mast,top,0);
  b.beam(yellow,new V(mast+s*1.29,3.96,z),apex,.251);
  for(const x of [-12.78,12.47,13.9])b.beam(ink,apex,new V(x,-.12,z),.071);
 }
 b.box(ink,-8.34,.45,0,2.28,2.48,3.79);
 b.box(0x3375a8,-8.34,.573,1.93,1.83,1.461,.091);
 b.box(0xffb300,-8.34,-.358,2.03,2.29,.52,.187);
 b.box(yellow,-8.34,1.561,0,2.5,.286,4.22);
 for(let j=0;j<4;j++)b.box(steel,-12.54+j*.816,-1.77,0,.778,2.662,3.83);
 for(let j=-3;j<=3;j++)b.box(ink,1.769*j,-.313,0,.187,.252,3.66);
 const craneLamp=batch();
 craneLamp.box(0xff4811,mast,top+.12,0,.317,.418,.32);
 const beacon=craneLamp.mesh(unlit);group.add(beacon);
 const load=batch(),lines=batch();
 for(const s of signs){
  lines.box(black,s*.48,.5,0,.062,1,.075);
  load.beam(ink,new V(0,-.23,0),new V(s*2.51,-1.81,0),.066);
  load.box(yellow,0,-1.83,s*.84,5.6,.122,.089);
 }
 load.box(yellow,0,0,0,1.26,.51,.72);
 for(let i=0;i<3;i++)load.box(black,(i-1)*.36,0,.376,.172,.496,.026,-.45);
 load.box(accent,0,-2.51,0,5.4,1.31,1.81);
 for(let i=-6;i<=6;i++)load.box(ink,.396*i,-2.51,.916,.071,1.22,.045);
 const cargo=load.mesh(),hoist=lines.mesh();group.add(cargo,hoist);
 animate.push(t=>{
  cargo.position.set(6.94+1.87*Math.sin(t*.4),-4.84+1.04*Math.cos(.73*t),0);
  cargo.rotation.z=.044*Math.sin(t*1.19);
  hoist.position.copy(cargo.position);
  hoist.scale.y=-1.44-cargo.position.y;
  beacon.visible=Math.sin(3*t)>.06;
 });
}
function highrise(world,batch,animate,unlit){
 const city=batch(),lift=batch(),flash=batch();
 for(let i=-4;i<=4;i++){
  const x=i*8.63,y=[-6,2,-4,7,-1][Math.abs(i)],z=-41+5.9*Math.sin(i*5.3);
  city.box(i%2?0x473b65:0x332e58,x,y-13,z,7.8,26,5.66);
  city.box(0x926085,x,y,z,8.17,.367,5.86);
  for(let j=0;j<12;j++){
   const w=1.41+1.28*Math.sin(j*3.49+i);
   panel(city,j%4===0?0xffc660:0x9167a6,x,y-1.321*j-1,z+2.84,6.911,.357);
   panel(city,0x302850,x+.711*Math.sin(i+j*3.35),y-1.321*j-1,z+2.85,w,.37);
  }
  if(i%2){
   city.box(steel,x,y+1.568,z,.109,3.12,.108);
   flash.box(0xff6427,x,y+3.12,z,.219,.292,.228);
  }
 }
 city.box(0x64446d,8.63,2.32,-33.76,4.4,.44,4.98);
 for(const s of signs)city.box(ink,8.63+s*1.56,-5.18,-32,.077,15,.091);
 lift.box(0x6f3f53,0,0,0,3.85,2.16,2.43);
 for(const s of signs)lift.box(0xdf7921,s*1.813,0,0,.182,2.43,2.6);
 for(let i=-2;i<=2;i++)lift.box(0xffd38f,i*.616,.17,1.24,.414,1.36,.069);
 const elevator=lift.mesh(unlit),lights=flash.mesh(unlit);world.add(city.mesh(unlit),elevator,lights);
 animate.push(t=>{elevator.position.set(8.63,-3.7+4.61*Math.sin(.71*t),-32);lights.visible=Math.cos(3*t)>.12});
}
// Swept wings and tailplanes share the fuselage axis. The turbines hang
// below both lanes, clear of the scope even at the tips of the wings.
function airliner(group,b,accent,far,batch,animate,unlit){
 const livery=far?0xe53231:0x058eb6,alongX=new T.Quaternion().setFromAxisAngle(new V(0,0,1),pi/2);
 hull(b,[white,white,white,0xabc8da,0x7091b0],[
  [-13.73,-1.37,.23,.31],[-9.56,-1.6,1.33,1.26],[-6.32,-1.99,2.12,1.83],
  [7.11,-1.99,2.12,1.83],[8.74,-2.16,1.96,1.635],[10.26,-2.45,1.55,1.17],[11.62,-2.71,.89,.698],[12.1,-2.71,.21,.194]]);
 b.box(livery,-.02,-2.52,0,13.65,.361,4.261);
 b.box(ink,8.898,-1.697,0,1.707,.739,4.04,-.19);
 b.box(ice,8.961,-1.561,0,1.39,.211,4.06,-.19);
 b.box(white,9.13,-1.791,0,.13,.734,4.089,-.19);
 for(let i=-9;i<=9;i++)b.box(0x1b3750,i*.663,-1.492,0,.368,.469,4.271);
 for(const s of signs){
  b.box(0x7f91a5,s*5.18,-1.582,0,.882,1.97,4.29);
  b.box(white,s*5.18,-1.582,0,.771,1.854,4.31);
  b.box(glass,s*5.18,-1.266,0,.383,.418,4.339);
  const z=s*9.29;
  b.box(livery,-11.64,.94,s*.11,2.57,5.271,.23,.464);
  b.box(0xffcf29,-12.43,2.56,s*.239,2.64,.37,.022,.27);
  b.box(white,-12.25,2.04,s*.239,2.541,.251,.023,.27);
  b.box(0xd7e7ea,-11.81,-.835,2.61*s,1.962,.266,5.52,0,-.364*s);
  const wing=[[-2.89,-2.48,s*1.95],[-5.01,-2.07,z],[-3.07,-2.07,z],[3.33,-2.48,s*1.95]];
  if(s<0)wing.reverse();
  b.quad(0xe4f4ff,...wing);
  const lower=wing.map(([x,y,d])=>[x,y-.258,d]);
  for(let k=0;k<4;k++)b.quad(silver,wing[k],lower[k],lower[(k+1)%4],wing[(k+1)%4]);
  b.quad(0x7795a4,...lower.reverse());
  b.box(livery,-4.08,-1.685,z,1.858,.915,.105,.164);
  b.box(white,-4.024,-1.457,z,1.817,.161,.134,.164);
  const engineZ=4.584*s;
  b.box(steel,1.5,-2.865,engineZ,1.32,1,.284);
  b.solid(drum,steel,1.64,-3.581,engineZ,.658,3.69,.658,alongX);
  b.solid(drum,livery,2.14,-3.581,engineZ,.877,3.11,.877,alongX);
  b.solid(drum,silver,3.754,-3.581,engineZ,.911,.2,.911,alongX);
  b.solid(drum,black,3.873,-3.581,engineZ,.732,.038,.732,alongX);
 }
 const strobe=batch(),mist=batch();
 for(const s of signs){
  strobe.box(s<0?0xff3629:0x69ffad,-4.76,-1.258,s*9.29,.347,.202,.187);
  for(let i=0;i<4;i++)mist.box(i%2?0xf9e9e0:0xf3f6ff,-13.9-i*6.94,-3.55,4.584*s,6.96,.071+i*.104,.23+i*.24);
 }
 const light=strobe.mesh(unlit),vapour=mist.mesh(unlit);group.add(light,vapour);
 animate.push(t=>{light.visible=Math.sin(5*t)>.31;vapour.position.y=.131*Math.sin(2.17*t)});
}
function cloudbanks(world,batch,animate,unlit){
 const puff=new T.IcosahedronGeometry(1,1);
 for(const [j,z] of [-13,-38,-58].entries()){
  const clouds=batch();
  for(let i=0;i<3;i++){
   const x=19.21*i-20,y=(j?[-8,-5,1][i]-j:-13.6)+Math.sin(i+j*1.87)*2.044;
   for(let k=-1;k<=1;k++){
    const dy=y-k*k*1.52+1.49*Math.sin(i+k),r=1+.16*Math.sin(i+k*2.13);
    clouds.solid(puff,white,x+k*4.98,dy,0,5.51*r,3.22*r,3.87*r);
   }
  }
  // Bake a sky-to-shadow gradient once. No alpha sorting or extra lights.
  const cloud=clouds.mesh(unlit),colors=cloud.geometry.attributes.color;
  const top=new T.Color(j===2?0xffecda:0xfff9e8),base=new T.Color(0x8baacf),tone=new T.Color();
  for(let i=0;i<colors.count;i++){
   const y=puff.attributes.position.getY(i%puff.attributes.position.count);
   tone.lerpColors(base,top,T.MathUtils.smoothstep(y,-.78,.69));
   colors.setXYZ(i,tone.r,tone.g,tone.b);
  }
  repeat(world,cloud,animate,61,4,12,z,j*7.81);
 }
 puff.dispose();
}
function rig(group,b,accent,far,batch,animate,unlit){
 const tower=8.9;
 for(const s of signs){
  const z=1.63*s;
  lattice(b,0,-1.44,z,13.16,1.083,12);
  for(const d of signs){
   const x=d*5.31;
   b.solid(drum,0xc56919,x,-5.68,z,.67,9.413,.67);
   b.solid(drum,ink,x,-6.64,z,.716,2.12,.716);
   for(let j=0;j<3;j++)b.solid(drum,yellow,x,-6.029-.627*j,z,.733,.211,.733);
   b.beam(ochre,new V(x,-2.32,z),new V(0,-7.475,z),.314);
   b.beam(yellow,new V(tower+d*1.874,-1.12,z),new V(tower+d*.462,8.82,z*.48),.192);
  }
  for(let k=0;k<8;k++){
   const y=k*1.21-.826,w=1.804-.171*k;
   b.box(ochre,tower,y,z*(1-k*.065),w*2,.134,.147);
   b.beam(yellow,new V(tower-w,y,z*(1-k*.065)),new V(tower+w-.171,y+1.21,z*(.935-k*.065)),.145);
  }
  b.box(yellow,1.511,-1.016,z,19.08,.21,.114);
  b.box(ink,1.58,-1.57,z,19.43,.473,.273);
  b.solid(drum,steel,-7.91,1.25,z*.65,.984,4.872,.984);
  for(const y of [3.381,-.317])b.solid(drum,accent,-7.91,y,z*.65,1.018,.417,1.018);
  for(let i=0;i<6;i++)b.box(steel,-5+i*1.986,-1.09,z*1.29,.11,1.274,.13);
  b.box(orange,0,-.55,z*1.29,11,.095,.098);
 }
 b.box(0xf4c651,tower,8.944,0,2.296,.355,2.87);
 b.box(ink,tower,-.064,0,4.561,.355,3.41);
 b.box(yellow,-7.99,-1.044,0,3.61,.354,4.27);
 b.box(0x1a4556,-3.19,-2.643,0,3.98,1.84,3.594);
 for(let i=-2;i<=2;i++)b.box(0xffc752,-3.19+i*.696,-2.385,1.809,.542,.509,.085);
 b.solid(drum,steel,-8.63,4.973,0,.282,4.271,.282);
 b.solid(drum,ink,-8.63,7.113,0,.348,.394,.348);
 const flare=batch();
 flare.solid(cone,0xff7924,0,1.33,0,.666,2.6,.689);
 flare.solid(cone,0xffcd41,0,.863,.216,.598,1.673,.577);
 flare.solid(cone,0xfff5ae,0,.564,.421,.361,1.099,.472);
 const flame=flare.mesh(unlit);flame.position.set(-8.63,7.267,0);group.add(flame);
 animate.push(t=>{flame.scale.y=.878+.18*Math.sin(8*t)+.107*Math.cos(18*t);flame.rotation.z=.31+.136*Math.sin(6.33*t)});
}
function offshore(world,batch,animate,unlit){
 const water=batch(),ship=batch();
 stripe(water,0x104d62,0,-7.746,-35,194,139);
 const surface=water.mesh(unlit);surface.name='offshore-water';world.add(surface);
 for(let j=0;j<3;j++){
  const foam=batch();
  for(let i=0;i<78;i++){
   const x=62*Math.sin(i*1.347),z=i*-1.07+5;
   const r=1.755+.74*Math.sin(7.33*i);
   foam.tri(j===1?0x3c8794:0x236378,[x-r,0,z],[x+r,0,z],[x+r*.54,.557,z-.42]);
   stripe(foam,j===1?0x93c8c4:0x409ca6,x,.535,z-.396,r*.414,.202);
  }
  const waves=foam.mesh(unlit);world.add(waves);
  animate.push(t=>{waves.position.set(-4.21*j+2.37*Math.sin(t*1.21+j),-7.664+.25*Math.sin(t*1.64-j),j*.631)});
 }
 ship.box(0x1a3245,0,-5.67,0,31,4.25,7.5);
 ship.box(0xaf4830,0,-7.49,0,31.17,1.25,7.62);
 ship.box(white,-11.27,-1.362,0,5.67,4.27,6.24);
 ship.box(ink,-11.27,.437,0,6.19,.87,6.46);
 ship.box(orange,-11.2,1.94,0,1.24,2.41,1.81);
 ship.box(ink,-11.2,3.14,0,1.25,.37,1.82);
 for(let j=-3;j<=3;j++)ship.box(0xffd773,-11.27+j*.796,.42,3.24,.582,.34,.035);
 for(const x of [-13.4,13.4]){
  ship.box(steel,x,-1.1,0,.106,7,.12);
  ship.box(orange,x,2.47,0,.19,.21,.195);
 }
 for(let k=0;k<6;k++){
  const x=k*3.716-6.21;
  ship.box(k%2?0xbe5532:0x40667b,x,-2.45,0,3.61,2.35,6.45);
  for(let j=-1;j<=1;j++)ship.box(0x34444c,x+j*.96,-2.45,3.235,.138,2.16,.056);
 }
 const tanker=ship.mesh();world.add(tanker);
 animate.push(t=>{tanker.position.set(Math.sin(.112*t)*41,-.47+.47*Math.sin(1.551*t),-53);tanker.rotation.z=.036*Math.sin(1.175*t)});
}
export function movingArena(group,map,dist,p,animate,batch,unlit,low=false){
 const world=new T.Group(),land=batch();
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 world.name='moving-background';group.add(world);
 if(map>=18){
  const build=map>=47?location75:map>=36?location65:map>=26?location55:location45;
  build({group,world,map,dist,p,animate,batch,unlit,reduced,low,hull,panel,stripe,deck,cloudbanks});
  return;
 }
 if(map===5){railBridge(land,world,batch,animate,dist);railTunnel(world,batch,animate,unlit)}
 if(map===6)airspace(world,batch,animate,unlit);
 if(map===7)sea(world,batch,animate,unlit,low);
 if(map===8){highway(land,world,batch,animate,dist);flyover(world,batch,animate,unlit)}
 if(map===9)alpine(world,batch,animate,unlit);
 if(map===10)highrise(world,batch,animate,unlit);
 if(map===11)cloudbanks(world,batch,animate,unlit);
 if(map===12)offshore(world,batch,animate,unlit);
 if(map===13){
  highway(land,world,batch,animate,dist,true);railTunnel(world,batch,animate,unlit);
  const road=land.mesh();world.add(road);
  animate.push(t=>{world.rotation.y=reduced?.matches?0:.13*Math.sin(t*.93)});
 }
 if(map===14){
  const ocean=new T.Group();ocean.position.y=-1.3;world.add(ocean);
  sea(ocean,batch,animate,unlit,low,true);
 }
 if(map===15)freefall(world,batch,animate,unlit,reduced);
 if(map===16)festival(world,batch,animate,unlit);
 if(map===17)highrise(world,batch,animate,unlit);
 if(map===5||map===8)world.add(land.mesh());
 animate.push(t=>{
  // Use the live system preference, matching the panorama in the HUD.
  const {rise,bank}=worldMotion(map,t);
  world.position.y=reduced?.matches?0:-rise;
  world.rotation.z=reduced?.matches?0:bank;
 });
 for(const far of [false,true]){
  const vehicle=new T.Group(),b=batch(),accent=far?0xe84728:0x0988a3;
  vehicle.position.z=far?-dist:0;vehicle.name=far?'far-deck':'near-deck';
  group.add(vehicle);
  if(map===15){parachute(vehicle,far,batch,animate);continue}
  if(map===17){collapse(vehicle,batch,animate,p,accent,reduced);continue}
  if(map===7||map===14)seaImpact(vehicle,far,batch,animate,unlit,map===7?1.6:2.7);
  deck(b,map,p,accent);
  [express,helicopter,launch,hauler,gondola,crane,airliner,rig,motorcycle,destroyer,undefined,balloon][map-5](vehicle,b,accent,far,batch,animate,unlit);
  const shell=b.mesh();shell.name='structure';vehicle.add(shell);
 }
}

// Two independently steered racing bikes support each reinforced cargo bed.
function motorcycle(group,b,accent,far,batch,animate,unlit){
 const fairing=far?0xe42326:0x00a4be,helmet=new T.SphereGeometry(1,10,7);
 for(const s of signs){
  b.box(ink,0,-.34,s*1.83,13,.36,.17);
  b.box(fairing,0,-.32,s*1.93,12.9,.19,.08);
  for(let i=-5;i<=5;i++)b.box(silver,i,-.33,1.995*s,.21,.14,.05,.6);
  const frame=new T.Group(),bike=batch(),rider=batch(),lamps=batch();
  group.add(frame);frame.position.set(3.4*s,-4.63,1.14);frame.name='racing-bike';
  for(const d of signs){
   b.beam(steel,new V(3.4*s+d*1.26,-.3,1.1),new V(3.4*s+d*.87,-2.85,.57),.18);
   b.beam(ink,new V(3.4*s+d*.82,-.3,-1.6),new V(3.4*s+d*.87,-2.85,.57),.15);
   bike.beam(steel,new V(d*1.87,.77,0),new V(.94*d,2.05,0),.24);
   bike.box(orange,d*1.51,1.17,.26,.128,.651,.133,-d*.6);
  }
  bike.box(black,-.31,1.24,0,2.96,.91,.91);
  bike.box(fairing,.69,1.63,0,1.75,.96,1.11,.24);
  bike.box(fairing,-1.58,1.84,0,1.95,.39,.88,-.29);
  bike.box(ink,-.8,1.87,0,1.44,.23,.86);
  bike.box(ice,1.39,2.17,0,.87,.166,.85,-.69);
  bike.box(steel,-1.47,.97,.57,1.69,.29,.31,-.31);
  bike.box(steel,-1.47,.97,-.57,1.69,.29,.31,-.31);
  for(const d of signs){
   bike.box(white,.73,1.56,.562*d,1.09,.14,.044,.24);
   bike.box(white,-1.53,1.85,.446*d,1.17,.091,.044,-.29);
   bike.solid(drum,black,-.12,1.17,.55*d,.42,.102,.42,across);
   bike.solid(drum,steel,-.12,1.17,.613*d,.26,.054,.26,across);
  }
  bike.box(black,1,2.15,0,.15,.12,1.3);
  lamps.box(0xe2ffff,1.515,1.849,.036,.3,.183,1.12,.44);
  lamps.box(0xff3630,-2.52,2.127,0,.126,.18,.88);
  for(let n=0;n<5;n++)bike.box(silver,.65-.18*n,1.39,.585,.062,.5,.034,-.27);
  wheels(frame,batch,animate,[-1.87,1.87],.25,.78,.78,18,false,true);
  rider.box(ink,-.401,2.395,0,.79,1.31,.91,-.59);
  rider.box(fairing,-.414,2.43,0,.81,.74,.94,-.59);
  rider.solid(helmet,white,.17,3.096,0,.57,.538,.529);
  rider.solid(helmet,ink,.334,3.106,0,.49,.311,.557);
  rider.box(ice,.47,3.17,.53,.296,.063,.054,-.09);
  rider.box(fairing,.11,3.53,0,.43,.18,.43);
  for(const d of signs){
   rider.beam(ink,new V(-.63,1.97,.42*d),new V(.068,1.58,.71*d),.36);
   rider.beam(steel,new V(.068,1.58,.71*d),new V(-.46,1.023,.69*d),.27);
   rider.box(black,-.32,1,.7*d,.61,.28,.34);
   rider.beam(fairing,new V(-.1,2.75,.43*d),new V(.33,2.32,.61*d),.32);
   rider.beam(black,new V(.33,2.32,.61*d),new V(1,2.15,.61*d),.203);
  }
  const pilot=rider.mesh();pilot.name='autopilot';frame.add(bike.mesh(),pilot,lamps.mesh(unlit));
  animate.push((t,g={})=>{
   const bend=Math.sin(.93*t+.12*s);
   // Hold the contact patch at the back wheel as the winning rider lifts.
   const victory=(far?g.pFall:g.eFall)?g.victory??(far?g.pFall:g.eFall):0;
   const lift=.39*T.MathUtils.smoothstep(victory,.03,.81);
   frame.rotation.z=lift;
   frame.position.y=-4.63+1.87*Math.sin(lift)+.78*(1-Math.cos(lift));
   frame.position.x=3.4*s+1.87*(Math.cos(lift)-1)+.78*Math.sin(lift);
   pilot.rotation.z=-.42*lift;
   frame.rotation.x=-.14*bend;frame.rotation.y=.049*bend;
   pilot.position.y=.041*Math.sin(12*t+s)-.42*lift;
   pilot.rotation.x=-.069*bend;
  });
 }
 helmet.dispose();
}
function destroyer(group,b,accent,far,batch,animate,unlit){
 hull(b,[silver,steel,0x4a6177,0xa43233,ink],[[-15,-1.94,1.57,1.69],[-12,-1.86,2.61,1.78],[8,-1.86,2.6,1.79],[13,-1.61,1.74,1.87],[17,-1.48,.12,2.02]]);
 b.box(steel,-9.96,1.184,0,5.26,2.79,3.89);
 b.box(silver,-9.32,2.87,0,4.41,1.43,3.64);
 b.box(ink,-9.32,3.09,0,4.49,.517,3.76);
 for(let j=-3;j<=3;j++)panel(b,ice,-9.32+.605*j,3.115,1.89,.49,.341);
 for(const s of signs){
  b.beam(steel,new V(-9.37+s*1.57,3.56,0),new V(-9.37,7.48,0),.164);
  b.box(ink,-9.37,5.26,.68*s,4.131,.134,.157);
  b.box(steel,-13.45,1.01,s*.99,1.68,2.44,1.43,-.14);
  b.box(ink,-13.63,2.16,s*.99,1.72,.49,1.5,-.14);
  b.box(accent,-2,-1.81,2.58*s,19.78,.207,.134);
 }
 for(let i=-9;i<=6;i++)panel(b,ink,i*1.21,-1,2.612,.587,.32);
 for(const x of [-11.41,-8.75]){
  b.box(ink,x,1.15,1.986,2.43,1.15,.094);
  b.box(orange,x,1.09,2.072,2.21,.73,.34);
  b.box(white,x,1.32,2.258,2.22,.14,.076);
  for(const s of signs)b.box(steel,x+s*.76,1.12,2.305,.112,1.05,.091);
 }
 for(let i=-10;i<=10;i++){
  const x=i*1.08;
  b.box(steel,x,-.29,2.37,.055,.61,.072);
  b.box(silver,x,-.078,2.37,1.08,.046,.048);
  b.box(0x283d55,x,-2.05,2.527,1.061,.169,.18);
 }
 for(let i=0;i<3;i++){
  b.box(silver,-10.98,2.13+.272*i,1.974,2.59,.088,.083);
  b.box(ink,10.12+.29*i,1.53,.93,.064,.39,.079);
 }
 const radar=batch(),cannon=batch(),foam=batch();
 radar.box(ink,0,0,0,3.67,.934,.24);
 for(let j=-4;j<=4;j++)radar.box(silver,j*.39,0,0,.067,1,.33);
 radar.box(orange,0,.623,0,.24,.264,.21);
 cannon.solid(cone,steel,0,.91,0,1.755,1.78,1.71);
 cannon.solid(drum,ink,0,.41,0,1.69,.274,1.69);
 for(const s of signs){
  cannon.box(ink,2.71,1.65,.52*s,4.83,.334,.38,.19);
  cannon.box(silver,4.61,2.017,.52*s,.216,.378,.429,.19);
  for(let j=0;j<30;j++)stripe(foam,j%2?white:0x82e5f1,12-j,0,s*(2.53+j*.121),2.5,.37+.28*Math.sin(j),s*.18);
 }
 const gun=cannon.mesh(),antenna=radar.mesh(),wake=foam.mesh(unlit);
 antenna.position.set(-9.37,7.61,0);gun.position.set(10.49,0,0);group.add(gun,antenna,wake);
 animate.push(t=>{antenna.rotation.y=t*1.97;gun.rotation.y=.48*Math.sin(t*.77);wake.position.set(.74*Math.sin(5*t),-2.75-worldMotion(14,t).rise,0)});
}

function freefall(world,batch,animate,unlit,reduced){
 const fluff=new T.IcosahedronGeometry(1,0);
 for(let i=0;i<6;i++){
  const bank=batch();
  for(let j=-3;j<=3;j++){
   const x=j*3.87;
   bank.solid(fluff,j%2?0xffead5:0xfffee9,x,-.22*j*j,0,5.1,3+Math.cos(j*4.3+i),4.5);
   bank.solid(fluff,0xb1cbe7,x,-.22*j*j-1.84,0,5,2.38,4.4);
  }
  const cloud=bank.mesh(unlit),colors=cloud.geometry.attributes.color;
  const top=new T.Color(0xfff9e8),base=new T.Color(0x91b5d5),shade=new T.Color();
  for(let j=0;j<colors.count;j++){
   const y=fluff.attributes.position.getY(j%fluff.attributes.position.count);
   const high=Math.floor(j/fluff.attributes.position.count)%2===0;
   shade.lerpColors(base,top,(.5+.46*y)*(high?1:.54));
   colors.setXYZ(j,shade.r,shade.g,shade.b);
  }
  world.add(cloud);
  animate.push(t=>{
   const u=reduced?.matches?0:t;
   cloud.position.set(21*Math.sin(4*i+u*.13),T.MathUtils.euclideanModulo(i*14+u*8,84)-42,-40-i%3*9);
  });
 }
 fluff.dispose();
 const trails=batch();
 for(let j=0;j<72;j++)trails.box(j%2?white:0xb9e8ff,21*Math.sin(7.432*j),j-36,-27-j%6,.024,1.94+.73*Math.cos(j),.025,.075);
 const streaks=trails.mesh(unlit);world.add(streaks);
 animate.push(t=>{streaks.visible=!reduced?.matches;streaks.position.y=T.MathUtils.euclideanModulo(t*21,17)-8});
}
function parachute(group,far,batch,animate){
 const fabric=batch(),cords=batch(),c=far?0xf94127:0x007db8;
 for(let i=-5;i<=5;i++){
  const x=i*.508,y=3.88-.117*i*i*.43;
  fabric.box(i===0||Math.abs(i)===4?white:c,x,y,0,.534,.445,2.161,-i*.176);
  fabric.box(ink,x,y,1.091,.411,.267,.054,-i*.176);
  fabric.box(orange,x,y+.114,1.128,.36,.046,.029,-i*.176);
  if(i&&far)for(const d of signs)cords.beam(ink,new V(.27*Math.sign(i),0,0),new V(x,y,.88*d),.018);
  if(i&&!far)cords.beam(ink,new V(.27*Math.sign(i),2.26,0),new V(x,y,0),.018);
 }
 if(!far)for(const s of signs)cords.box(ink,s*.27,1.13,0,.021,2.26,.021);
 const chute=new T.Group();chute.name='parachute';chute.add(fabric.mesh(),cords.mesh());group.add(chute);
 animate.push((t,g={})=>{
  const open=(far?g.eChute:g.pChute)??1,fall=(far?g.eFall:g.pFall)||0;
  chute.visible=open>.01&&fall<.98&&(far||g.zoom<.43||g.zoom===undefined);
  chute.position.set((far?g.ex:g.px)||0,1.313-.66*((far?g.ec:g.pc)||0)+fall*6,far?-.18:.18);
  const vent=T.MathUtils.smoothstep(fall,.08,.98);
  chute.position.x+=(far?-1:1)*3.8*vent;
  chute.rotation.z=.064*Math.sin(t*2.28+(far?1:0))+(far?1:-1)*1.2*vent;
  chute.scale.set(open*(1-.86*vent),.27+.73*open,open*(1-.55*vent));
 });
}
function envelope(b,c,a){
 // Pear profile with scalloped vertical fabric gores and two woven bands.
 const rings=[[0,.87],[.55,1.04],[1.47,2.25],[3.94,4.68],[6.4,5.52],[8.66,5.13],[9.03,4.96],[10.48,3.77],[11.47,2.11],[11.77,.02]];
 for(let i=0;i<24;i++){
  const point=(k,j)=>{
   const [y,r]=rings[j],u=k*pi/12,d=r*(k%2?1:.96);
   return [d*Math.cos(u),y,d*Math.sin(u)];
  };
  for(let j=1;j<rings.length;j++){
   const color=j===1?ink:j===6||j===2?a:i%6<2?white:c;
   b.quad(color,point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1));
  }
 }
}
function balloon(group,b,accent,far,batch,animate,unlit){
 const fabric=batch(),burn=batch();
 envelope(fabric,far?0xee462c:0x0876a8,0xffb627);
 const canopy=fabric.mesh();canopy.position.y=4.32;group.add(canopy);
 b.box(0x9f552a,0,-1.159,0,12.94,2.03,4.09);
 for(let j=0;j<9;j++)b.box(j%2?0xc7803d:0xdb9c54,0,-.321-.211*j,2.05,12.99,.18,.094);
 for(let i=-6;i<=6;i++)b.box(0x6a3e24,i,-1.13,2.12,.084,2.13,.114);
 for(const s of signs){
  b.box(ink,0,-2.08,s*2.08,13,.254,.23);
  for(const d of signs){
   const z=d*1.81,x=s*6.32;
   b.box(ink,x,1.36,z,.121,2.77,.127);
   b.beam(ink,new V(x,2.71,z),new V(s*2.54,7.63,z),.093);
   b.beam(0xa25c26,new V(x,2.71,z),new V(s*.69,4.36,.51*d),.063);
   b.solid(cone,0xe2ae69,s*5.32,-1.25,d*2.31,.394,1.06,.43);
  }
 }
 b.solid(drum,ink,0,4.17,0,.656,.38,.65);
 burn.solid(cone,0xff7417,0,0,0,.736,1.34,.735);
 burn.solid(cone,0xffee8c,0,-.14,.29,.597,1.08,.55);
 const fire=burn.mesh(unlit);group.add(fire);fire.position.y=4.69;
 animate.push(t=>{fire.scale.y=.83+.16*Math.cos(15*t);canopy.rotation.z=.029*Math.sin(t*1.21)});
}
function festival(world,batch,animate,unlit){
 for(let j=0;j<6;j++){
  const b=batch();
  envelope(b,[0xcb4331,0x37a9ae,0xea922a,0xb64479][j%4],white);
  b.box(0x663f32,0,-1.44,0,1.83,1.38,1.74);
  for(const s of signs)b.box(ink,.674*s,-.41,0,.087,.98,.094);
  const orb=b.mesh(unlit);orb.name='festival-flight';orb.scale.setScalar(.57+j%3*.22);world.add(orb);
  animate.push(t=>{orb.position.set(13*j-32+3*Math.sin(t*.17+j),-9+11*Math.cos(t*.29+6.98*j),-41-j%2*22)});
 }
}
function collapse(group,batch,animate,p,accent,reduced){
 for(let i=-6;i<=6;i++){
  const b=batch(),braces=batch(),step=7-Math.abs(i),side=Math.sign(i);
  b.box(p.deck,0,-.18,0,.999,.36,4.16);
  for(const d of signs){
   stripe(b,p.trim,0,.006,d*1.84,1,.081);
   stripe(b,p.line,0,.006,d*.78,.99,.034);
   stripe(b,accent,d*.244,.008,1.56,.247,.18,.49);
  }
  b.box(p.frame,0,-9.18,0,.986,17.65,3.93);
  b.box(steel,-.44,-9,2,.087,17.93,.128);
  for(let j=0;j<9;j++){
   const y=-1.21-j*1.91;
   panel(b,(j+i)%4?0x355475:0xffad48,0,y,1.981,.83,1.427);
   panel(b,(j+i)%4?0x6f8eb2:0xffd679,0,y+.43,1.993,.83,.56);
   b.box(ink,0,y-.849,2,.982,.185,.157);
  }
  const slab=b.mesh();slab.position.x=i;slab.name='floor-'+i;group.add(slab);
  if(step>4)continue;
  for(let j=0;j<9;j++){
   const x=.42*Math.sin(j*3.45),z=1.91*Math.sin(j*7.12);
   braces.box(j%2?steel:0xc5b7ae,x,-.21,z,.19,.19,.201,j);
   braces.box(0xa45d33,x,-.308,z,.063,.731,.077,j*.481);
  }
  const debris=braces.mesh();group.add(debris);
  animate.push((t,g={})=>{
   const stage=g.collapse??Math.floor(T.MathUtils.euclideanModulo(t,25)/5);
   const age=stage<step?0:stage>step||reduced?.matches?3:Math.max(0,g.collapseAge??(g.collapse===undefined?t%5:3));
   const u=Math.min(3,age);
   slab.visible=u<2.34;debris.visible=u>0&&u<1.83;
   slab.position.set(i+side*.77*u,u?-5.55*u*u:0,.39*u);
   slab.rotation.z=-side*.22*u;slab.rotation.x=.066*u;
   debris.position.set(i+side*1.39*u,2.43*u-5.41*u*u,2.15*u);
   debris.rotation.set(u*2.15,u*3.33,-side*4*u);debris.scale.setScalar(1+u);
  });
 }
}
