import * as T from './three.module.js';

// All motion uses the shared moving frame of the two decks. Ballistics, cover
// and camera projection stay in metres, even when the scenery rushes past.
export const vehicleThemes=[
 {deck:0x9dacae,line:0x485767,trim:0xffb126,fill:0xf3ddd0,frame:0x354258,sky:0xffe4c5,sun:0xffda8d,rim:0xc2edff},
 {deck:0x485377,line:0x192344,trim:0x74fff5,fill:0x93a2c5,frame:0x272c52,sky:0xc9caff,sun:0xffceea,rim:0xff56be},
 {deck:0xd59a67,line:0x894933,trim:0xffcc47,fill:0xfdf9e5,frame:0x1d5c82,sky:0xdafaff,sun:0xfff6c8,rim:0x43faff},
 {deck:0x7f96ab,line:0x455978,trim:0xffbf18,fill:0xdbe3e8,frame:0x33415c,sky:0xfffeec,sun:0xffe4b6,rim:0x78d4ff}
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
function wheels(group,batch,animate,xs,z,y,r,rate,train=false){
 const b=batch();
 b.solid(drum,train?steel:black,0,0,0,r,.32,r,across);
 b.solid(drum,silver,0,0,.165,r*.62,.05,r*.62,across);
 b.solid(drum,ink,0,0,.202,r*.35,.049,r*.35,across);
 for(let n=0;n<3;n++)b.box(white,0,0,.23,r*.125,r*.94,.02,n*pi/3);
 const template=b.mesh();
 for(const x of xs){
  const wheel=template.clone();group.add(wheel);wheel.position.set(x,y,z);
  animate.push(t=>{wheel.rotation.z=-rate*t/r});
 }
}
function express(group,b,accent,far,batch,animate){
 hull(b,[silver,white,white,ink,steel],[
  [-8,-1.61,1.84,1.31],[6.6,-1.61,2.03,1.51],[8,-1.68,1.96,1.39],
  [9.84,-2.06,1.41,.87],[11,-2.38,.75,.495],[11.44,-2.48,.19,.26]]);
 b.box(ink,-8.4,-1.61,0,.83,2.48,3.22);
 b.box(silver,-17,-1.57,0,16.6,3.12,4);
 b.box(glass,-17,-1.51,0,16.62,1.31,4.04);
 for(let n=0;n<10;n++)b.box(white,-9.29-1.62*n,-1.53,2.04,.223,1.46,.08);
 b.box(accent,-17,-2.59,0,16.64,.37,4.05);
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
function sea(world,batch,animate,unlit){
 const b=batch();
 for(let j=0;j<20;j++){
  const z=8-j*5;
  stripe(b,[0x16bfd2,0x15afc8,0x109fc0,0x168bb2][Math.floor(j/5)],0,-1.65,z,185,5.01);
 }
 world.add(b.mesh(unlit));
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
function highway(b,world,batch,animate,dist){
 b.box(0xb78e69,0,-5.098,-dist,188,.787,135);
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
  repeat(world,car.mesh(),animate,41,3,i?33:6,z,i*16);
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
export function movingArena(group,map,dist,p,animate,batch,unlit){
 const world=new T.Group(),land=batch();
 group.add(world);
 if(map===5)railBridge(land,world,batch,animate,dist);
 if(map===6)airspace(world,batch,animate,unlit);
 if(map===7)sea(world,batch,animate,unlit);
 if(map===8)highway(land,world,batch,animate,dist);
 if(map===5||map===8)world.add(land.mesh());
 for(const far of [false,true]){
  const vehicle=new T.Group(),b=batch(),accent=far?0xe84728:0x0988a3;
  vehicle.position.z=far?-dist:0;
  group.add(vehicle);
  deck(b,map,p,accent);
  [express,helicopter,launch,hauler][map-5](vehicle,b,accent,far,batch,animate,unlit);
  vehicle.add(b.mesh());
 }
}
