import * as T from './three.module.js';
import {noise,sides,pi,ink,rubber,steel,silver,white,red,blue,cyan,tube,rot,front,along,put,beam,alloy,paint,screen} from './landscape65.js';
const {cos,sin}=Math;
const graphite=0x252e39,titanium=0x8e9ca8,bronze=0xc89351,carbon=0x12171f;
const bolt=new T.CylinderGeometry(1,1,1,6);
const lacquer=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.53,roughness:.245,clearcoat:.78,clearcoatRoughness:.19,flatShading:true});
const raincoat=lacquer.clone();
raincoat.roughness=.135;raincoat.clearcoat=1;raincoat.clearcoatRoughness=.068;
const wetGlass=screen.clone();
wetGlass.roughness=.073;wetGlass.metalness=.47;
const grit=new T.MeshStandardMaterial({vertexColors:true,metalness:.07,roughness:.91,flatShading:true,side:T.DoubleSide});
// Seed marks in panel coordinates. The droplet facets follow the slant
// of each windscreen, and bare-metal scuffs follow the cylinder casting.
function roadWear({batch,low},parent,gs,w,wet){
 const dust=batch(),scratch=batch(),rain=batch();
 for(let i=0;i<(low?22:54);i++)for(const d of sides){
   const x=.28+.061*d,y=gs?1.076:1.123;
   const a=noise(i+8*d),b=noise(i+43*d),r=.008+.039*(noise(i+128)**3);
   const u=x+(a-.5)*.443,v=y-.154+b**2*.264,z=1.049*d;
   const c=wet?(i%2?0x85644e:0x574438):(i%2?0x997757:0x715437);
   dust.tri(c,[u-r,v,z],[u+.48*r,v-r,z],[u+r,v+.61*r,z]);
   if(i%3===0)dust.tri(c,[u+.047,.699,1.081*d],[u+.047-r,.701+r,1.081*d],[u+.077,.715,1.081*d]);
  }
 for(let i=0;i<9;i++)for(const d of sides){
   const x=.28+.061*d,y=gs?1.076:1.123;
   const u=.515+noise(i+37*d)*.43,v=1.98+noise(i+70)*.052,l=.043+.157*noise(i+41);
   const z=(w+.019)*d;
   scratch.tri(i%3?silver:ink,[u,v,z],[u-l,v+.046,z],[u,v+.008,z]);
   scratch.tri(titanium,[x-.18,y-.111+i*.005,1.052*d],[x+.105-i*.031,y-.076+i*.008,1.052*d],[x-.084,y-.105+i*.005,1.052*d]);
  }
 if(wet)for(const d of sides){
  const top=gs?2.938:3.17,tip=gs?1.446:1.366;
  for(let i=0;i<(low?28:64);i++){
   const a=noise(87*d+i)*.91,b=.04+noise(i+48*d)*.91;
   const k=a<.48?a/.48:(a-.48)/.52;
   const X=a<.48?1.764-.116*k:1.648+(tip+.04-1.648)*k;
   const Y=a<.48?2.41+.318*k:2.728+(top-.073-2.728)*k;
   const Z=(a<.48?.277+.159*k:.436-.005*k)*b*d;
   const r=.004+.01*noise(i+21)**3,U=X+.118*(1-b)-.005;
   rain.tri(0xbbe9ff,[U,Y,Z-r],[U,Y,Z+r],[U-r*.83,Y+r*1.91,Z]);
   rain.tri(0x6291a6,[U,Y,Z+r],[U,Y,Z-r],[U+r*.41,Y-r,Z]);
  }
 }
 const dirt=put(parent,dust,'boxer-mud',grit);
 const marks=put(parent,scratch,'alloy-scuffs',grit);
 if(wet)put(parent,rain,'windscreen-beads',screen);
 return (t,damage)=>{
  const coating=.32+.68*T.MathUtils.smoothstep(t,0,18);
  dirt.geometry.setDrawRange(0,3*Math.floor(dirt.geometry.attributes.position.count*coating/3));
  marks.geometry.setDrawRange(0,3*Math.floor(12*damage));
  marks.visible=damage>.066;
 };
}
function bend(b,color,points,r,low){
 const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
 const tube=new T.TubeGeometry(curve,(points.length-1)*(low?2:4),r,low?6:9);
 b.solid(tube,color,0,0,0,1,1,1);
 tube.dispose();
}
// Rings perpendicular to the cylinder bore, with chamfered corners. The
// stepped cover sits proud of the casting and overlaps the cooling stack.
function cover(b,c,x,y,d,profile){
 let last;
 for(const [z,w,h] of profile){
  const ring=[[-1,.51],[-.74,1],[.62,1],[1,.49],[1,-.45],[.67,-1],[-.71,-1],[-1,-.61]]
   .map(([a,q])=>[x+w*a,y+h*q+.029*a,z*d]);
  if(d>0)ring.reverse();
  for(let i=0;i<8;i++){
   const k=(i+1)%8;
   if(last)b.quad(c,last[i],last[k],ring[k],ring[i]);
  }
  last=ring;
 }
 for(let i=1;i<7;i++)b.tri(c,last[0],last[i],last[i+1]);
}
// Crown the projector cover above the emitters. The 1300 shares one
// swept lens across its X while the Adventure uses two different bores.
// Keep all the glazed surfaces in the windscreen pass.
function optics(glass,metal,light,gs,low){
 const count=low?12:20;
 for(const d of gs?[0]:sides){
  const cy=gs?2.23:2.248,cz=d*.209;
  const h=gs?.224:d<0?.205:.161,w=gs?.423:h;
  const pt=(a,k,lip=0)=>{
   const y=cos(a),z=sin(a);
   const x=2.173-(gs?.109+.052*z*z:.055)*k*k+lip;
   return [x,cy+y*k*h*(gs?.78+.56*z*z:1),cz+z*k*w];
  };
  for(let i=0;i<count;i++){
   const a=2*Math.PI*i/count,b=2*Math.PI*(i+1)/count;
   const u=pt(a,1),v=pt(b,1),m=pt(a,.73),n=pt(b,.73);
   const top=cos((a+b)/2);
   glass.tri(top>.32?0xe3f7ff:0xb6dcee,pt(a,0),m,n);
   glass.quad(top>.55?0xc8efff:0x5983a2,m,u,v,n);
   metal.quad(top>.33?silver:steel,u,pt(a,1.09),pt(b,1.09),v);
   metal.quad(graphite,pt(a,1.09),pt(a,1.09,-.096),pt(b,1.09,-.096),pt(b,1.09));
   if(top>.58&&sin(a)<.4)light.quad(0xddfaff,pt(a,.86,.002),pt(a,.927,.002),pt(b,.927,.002),pt(b,.86,.002));
  }
 }
}

// Work in coordinates along the upswept silencer, preserving the same
// slope for bevels, fasteners, heat shield and the recessed twin outlets.
function muffler(metal,guard,low){
 const pt=(u,v,z)=>[-1.8-.943*u+.333*v,1.12+.333*u+.943*v,.465+z];
 const n=low?8:12;
 function rings(profile,offset=0){
  let previous;
  for(const [u,h,w,color] of profile){
   const ring=[];
   for(let i=0;i<n;i++){
    const a=(i+.5)*2*Math.PI/n;
    ring.push(pt(u,offset+h*cos(a),w*sin(a)));
   }
   if(previous)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    metal.quad(color,previous[i],ring[i],ring[j],previous[j]);
   }
   previous=ring;
  }
 }
 rings([[-.75,.1,.1],[-.59,.205,.169,0xb39171],[-.542,.222,.184,silver],
  [-.49,.222,.184,graphite],[.47,.242,.199,titanium],[.493,.247,.204,silver],
  [.553,.247,.204,graphite],[.638,.215,.187,steel],[.672,.208,.162,carbon]]);
 for(const d of sides){
  rings([[.647,.098,.102],[.709,.092,.096,0x73647e],[.763,.097,.099,0xb29674],
   [.781,.081,.083,silver],[.781,.069,.071,titanium],[.682,.064,.066,0x181923]],d*.097);
 }
 metal.solid(tube,carbon,...pt(.66,0,0),.207,.018,.16,rot(0,0,1.231));
 const a=pt(-.505,.04,.17),b=pt(-.418,.139,.161),c=pt(.416,.153,.192),
  e=pt(.471,.043,.205),f=pt(.334,-.121,.201),g=pt(-.369,-.102,.178);
 const i=pt(-.466,.016,.203),j=pt(.45,.019,.241);
 guard.quad(silver,b,c,j,i);
 guard.quad(titanium,i,j,f,g);
 guard.tri(steel,b,i,a);guard.tri(steel,c,e,j);
 for(const k of sides)guard.solid(bolt,graphite,...pt(.318*k,.032,.224+.013*k),.029,.034,.029,front);
 if(!low)for(let r=0;r<4;r++){
  const u=-.24+r*.117;
  beam(guard,graphite,pt(u,-.061,.213+.023*u),pt(u+.067,.018,.234+.04*u),.029);
 }
}

export function boxer85(ctx,parent,model,colors){
 const {batch,low,hull,unlit}=ctx,wet=ctx.map===46;
 const [primary,trim,base]=colors,gs=model===1;
 const b=batch(),guard=batch(),body=batch(),face=batch(),lamp=batch(),night=batch(),shield=batch();
 const w=gs?.597:.694;
 // Narrow knee cut-outs, raised tank shoulders, two-level beak and radiator cheeks.
 hull(body,[base,primary,primary,graphite,ink],gs?
  [[-.42,1.861,.29,.05],[.14,1.98,.49,.267],[.64,2.013,w,.343],[1.29,2.12,.421,.202],[1.6,2.1,.26,.08]]:
  [[-.42,1.866,.29,.04],[.03,1.937,.491,.268],[.46,2.036,w,.392],[.882,2.061,w,.381],[1.205,2.085,.55,.248],[1.58,2.11,.346,.094]]);
 hull(body,[primary,primary,base,trim,ink],gs?
  [[1.16,2.01,.371,.16],[1.68,1.953,.45,.108],[2.13,1.929,.351,.079],[2.37,1.995,.18,.023]]:
  [[1.062,1.969,.39,.164],[1.58,1.963,.53,.147],[2.03,1.887,.409,.117],[2.43,1.862,.371,.07],[2.58,1.916,.293,.019]]);
 hull(face,[graphite,graphite,carbon,carbon,rubber],[[1.24,2.269,.341,.162],[1.752,2.256,gs?.416:.514,.236],[1.977,2.229,gs?.319:.445,.204]]);
 b.solid(tube,graphite,.618,gs?2.361:2.44,0,.174,.038,.174);
 b.solid(tube,titanium,.618,gs?2.38:2.46,0,.139,.025,.139);
 b.box(ink,.638,gs?2.395:2.476,0,.101,.012,.066);
 for(const d of sides){
  const x=.28+.061*d,y=gs?1.076:1.123;
  cover(b,graphite,x,y,d,[[.301,.281,.241],[.836,.336,.283]]);
  for(let i=0;i<(gs?4:6);i++){
   const z=.448+i*(gs?.079:.055);
   cover(b,i%2?titanium:steel,x,y,d,[[z,.34,.268],[z+.021,.352,.275]]);
  }
  cover(b,gs?titanium:silver,x,y,d,[[.752,.369,.311],[.881,.386,.321],[.967,.339,.29]]);
  cover(b,gs?graphite:ink,x,y,d,[[.957,.318,.272],[1.026,.289,.237],[1.045,.254,.19]]);
  for(const k of sides){
   b.box(titanium,x,y+.064*k,1.049*d,.449,.022,.022,.083);
   for(const j of sides)b.solid(bolt,bronze,x+.251*j,y+.196*k+.018*j,.983*d,.031,.047,.031,front);
  }
  b.box(steel,x-.016,y,1.055*d,.254,.042,.022,.082);
  // Exhaust changes colour near the flanges and merges below the sump.
  bend(b,0x9a6a48,[[x+.291,y+.06,.656*d],[.74,1.113,.673*d],[.826,.917,.684*d],[.733,.659,.622*d],[.39,.571,.349*d],[-.34,.591,.279*d]],.073,low);
  b.solid(tube,0x726083,x+.363,y+.057,.656*d,.097,.074,.097,along);
  bend(guard,gs?titanium:silver,[[-.207,1.423,.621*d],[-.188,.891,.979*d],[.008,.733,1.029*d],[.687,.733,1.012*d],[.9,1.128,.931*d],[.734,1.487,.765*d],[.361,1.579,.697*d],[-.207,1.423,.621*d]],gs?.032:.042,low);
  if(!gs){
   bend(guard,silver,[[.185,1.478,.702*d],[.54,1.952,.773*d],[1.067,2.009,.686*d],[1.283,1.751,.497*d],[.857,1.188,.864*d]],.036,low);
   guard.solid(tube,graphite,1.235,1.745,.622*d,.134,.19,.134,along);
   guard.solid(tube,silver,1.325,1.745,.622*d,.124,.051,.124,along);
   night.solid(tube,0xffe6a8,1.36,1.745,.622*d,.101,.037,.101,along);
  }
  // A folded bash plate wraps the lower guard with a sacrificial slider.
  const plate=(color,...points)=>{
   if(d<0)points.reverse();
   guard.quad(color,...points);
  };
  const p=(x,y,z)=>[x,y,z*d];
  plate(titanium,p(-.083,.698,1.047),p(.638,.697,1.05),p(.744,.858,1.04),p(-.132,.89,1.038));
  plate(silver,p(-.132,.89,1.038),p(.744,.858,1.04),p(.646,.895,.953),p(-.121,.923,.944));
  plate(steel,p(-.045,.619,.718),p(.594,.619,.717),p(.638,.697,1.05),p(-.083,.698,1.047));
  guard.box(graphite,.247,.708,1.063*d,.395,.094,.075);
  for(const k of sides)guard.solid(bolt,graphite,.286+.313*k,.803,1.048*d,.032,.031,.032,front);
  for(let j=0;j<3;j++)guard.box(ink,.162+.126*j,.801,1.046*d,.081,.043,.014,-.13);
  // Trim along the tank ridge catches the sky above the knee cutout.
  beam(body,gs?trim:silver,[.425,2.203,(w+.022)*d],[.878,2.281,(w+.022)*d],.021);
  beam(body,gs?trim:silver,[.878,2.281,(w+.022)*d],[1.235,2.204,(w+.022)*d],.021);
  // Fin slots under the side scoops and folded tank graphics.
  face.box(carbon,1.019,1.746,.491*d,.453,.492,.127,-.26);
  for(let i=0;i<(low?5:9);i++)b.box(steel,.881+i*.029,1.625+i*(low?.063:.036),.562*d,.344,.016,.023,-.14);
  const panel=(c,z,...pts)=>{
   const p=pts.map(([u,v])=>[u,v,z*d]);if(d<0)p.reverse();
   for(let j=1;j<p.length-1;j++)body.tri(c,p[0],p[j],p[j+1]);
  };
  panel(primary,w+.004,[.234,1.964],[.864,1.821],[1.232,2.212],[.881,2.289],[.44,2.213]);
  panel(base,w+.009,[.284,2.054],[.849,1.937],[1.149,2.235],[.612,2.227]);
  panel(trim,w+.015,[.352,2.014],[.87,1.89],[1.21,2.226],[1.142,2.231],[.844,1.96]);
  // Stencilled GS lettering, slanted with the tank seam.
  for(const [u,path] of [[.503,[[1,1],[0,1],[0,0],[1,0],[1,.44],[.53,.44]]],[.671,[[1,1],[0,1],[0,.54],[1,.54],[1,0],[0,0]]]]){
   const p=path.map(([a,q])=>[d>0?u+a*.102+q*.045:1.346-u-a*.102-q*.045,2.077+q*.122,(w+.022)*d]);
   for(let i=1;i<p.length;i++)beam(body,gs?trim:0x13366a,p[i-1],p[i],.024);
  }
  b.solid(tube,carbon,.968,2.168,(w+.021)*d,.104,.026,.104,front);
  b.solid(tube,white,.968,2.168,(w+.039)*d,.076,.012,.076,front);
  for(const k of sides)body.box(blue,.968+.032*k,2.168+.032*k,(w+.049)*d,.062,.062,.008);
  if(gs){
   // Single compact projector and the four swept daytime blades.
   for(const k of sides){
    beam(lamp,0xdffaff,[2.038,2.23+.041*k,.059*d],[2.003,2.232+.173*k,.312*d],.049);
    beam(lamp,cyan,[2.012,2.23+.167*k,.311*d],[1.967,2.23+.153*k,.401*d],.033);
   }
   if(d>0){
    b.solid(tube,steel,1.99,2.23,0,.139,.127,.139,along);
    lamp.solid(tube,white,2.064,2.23,0,.098,.035,.098,along);
    night.solid(tube,0xdafcff,2.087,2.23,0,.124,.034,.124,along);
   }
  }else{
   const r=d<0?.211:.166;
   for(const [dx,rad,color] of [[1.966,r+.026,carbon],[2.021,r,titanium],[2.04,r-.025,graphite],[2.054,r-.05,0x507093]])b.solid(tube,color,dx,2.248,d*.209,rad,.039,rad,along);
   lamp.solid(tube,d<0?0xe1faff:0xffebb4,2.079,2.248,d*.209,r*.58,.029,r*.58,along);
   lamp.box(white,2.106,2.212,.209*d,.016,.027,r*1.45);
   lamp.box(cyan,2.035,2.047,.217*d,.049,.038,.362);
   night.solid(tube,white,2.111,2.248,.209*d,r*.817,.009,r*.817,along);
  }
  const top=gs?2.938:3.17,tip=gs?1.446:1.366;
  const poly=[[1.764,2.41,.277*d],[1.648,2.728,.436*d],[tip+.04,top-.073,.431*d],[tip,top,.314*d]];
  for(let i=1;i<poly.length;i++){
   const a=poly[i-1],q=poly[i];
   const verts=[a,q,[q[0]+.118,q[1],0],[a[0]+.118,a[1],0]];
   shield.quad(0x99d3ea,...verts);
   beam(b,i===3?silver:steel,a,q,.021);
  }
  beam(b,silver,poly[3],[tip+.118,top,0],.017);
  for(const k of [0,1])b.solid(bolt,titanium,...poly[k],.039,.042,.039,along);
 }
 b.box(titanium,.148,.629,0,1.141,.162,.771,-.044);
 for(let j=0;j<6;j++)b.box(ink,.689,.639,.104*(j-2.5),.104,.094,.052,.22);
 // High brushed can with a heat shield and twin recessed outlets.
 bend(b,bronze,[[-.232,.584,.207],[-.641,.596,.384],[-1.044,.746,.468],[-1.247,.891,.489]],.09,low);
 muffler(b,guard,low);
 optics(shield,b,lamp,gs,low);
 put(parent,b,'boxer-engine',alloy);
 put(parent,guard,'tubular-guards',alloy);
 put(parent,body,gs?'gs-1300-tank':'adventure-1250-tank',low?paint:wet?raincoat:lacquer).castShadow=true;
 put(parent,face,'radiator',paint);
 put(parent,shield,'windshield',wet?wetGlass:screen);
 put(parent,lamp,'daylight-signature',unlit);
 const high=put(parent,night,'high-beam',unlit);
 high.wear=roadWear(ctx,parent,gs,w,wet);
 return high;
}

export function cargo85({batch},body){
 const side=batch(),top=batch();
 function hardCase(b,x,y,z,w,h,d){
  b.box(graphite,x,y,z,w,h,d);
  b.box(titanium,x,y-.013,z,w+.012,h-.154,d+.017);
  b.box(silver,x,y+h/2+.018,z,w+.037,.067,d+.038);
  b.box(graphite,x,y+h/2+.061,z,w*.76,.045,d*.69);
  for(const j of sides){
   const v=z+j*d*.5;
   for(const k of sides)b.box(ink,x+k*(w*.5-.039),y,v,.102,h+.027,.059);
   b.box(ink,x,y+.12,v,.144,.167,.065);
   b.box(silver,x,y+.109,v,.073,.09,.072);
   for(const k of sides)b.box(steel,x+k*w*.281,y-.053,v,.043,h*.42,.053);
   b.box(red,x-w*.5-.016,y+.088,z+d*.291*j,.032,.083,d*.324);
  }
 }
 for(const k of sides){
  beam(side,steel,[-1.781,1.754,k*.43],[-2.451,1.624,k*.844],.094);
  hardCase(side,-2.32,1.534,k*.86,.817,.6,.417);
  beam(top,steel,[-1.907,1.891,k*.317],[-2.798,2.006,k*.364],.079);
 }
 hardCase(top,-2.635,2.271,0,.684,.543,1.051);
 const a=put(body,side,'panniers',alloy),b=put(body,top,'top-case',alloy);
 return n=>{a.visible=!!(n&1);b.visible=!!(n&2)};
}
