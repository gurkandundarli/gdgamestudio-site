import * as T from './three.module.js';
import {sides,pi,mod,smooth,ink,steel,silver,white,red,gold,flint,tip,noise,put,beam,masonry,drift,repeat} from './landscape65.js';
import {roadY as y} from './moto75.js';
import {blend} from './sculpt65.js';
import {weaveMaterial} from './surface55.js';
const {sin,cos,abs,max}=Math;
const grade=x=>{const d=max(0,abs(x)-11);return .018*d*d/(1+.018*d)};
const bend=t=>(.35+.65*cos(.72*t))*(1-smooth(mod(t,22),5,7)+smooth(mod(t,22),13,15));
export const roadOffset=(x,t)=>grade(x)*bend(t);

// Transverse sections share the same curvature as traffic. The middle is
// level and straight through both seats and all legal target coordinates.
function follow(ctx,b,name,spacing,n,material){
 const {animate,world}=ctx,template=b.mesh(material);
 // Use a single shared mesh for heavy roadside sections. The chord
 // through both endpoints joins consecutive sections without a seam.
 // Asphalt, lane paint and the inner reflector rails retain the exact arc.
 const chord=name==='rock-cut'||name==='pass-shoulders';
 const source=chord?null:template.geometry.attributes.position.array.slice();
 template.geometry.computeBoundingSphere();
 const {radius}=template.geometry.boundingSphere,baseZ=template.geometry.boundingSphere.center.z;
 const objects=[];
 for(let i=0;i<n;i++){
  const o=i?new T.Mesh(chord?template.geometry:template.geometry.clone(),template.material):template;
  o.name=name;o.receiveShadow=true;world.add(o);
  if(chord)o.matrixAutoUpdate=false;
  else{
   o.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
   // The entire asphalt sheet moves only along Z. Account for curvature
   // in the culling test while keeping unrelated sections off the GPU.
   if(!spacing)o.geometry.boundingSphere.radius=radius+30;
   else o.geometry.boundingSphere.radius=radius+8;
  }
  objects.push(o);
 }
 let last;
 animate.push(t=>{
  if(t===last)return;
  last=t;
  const f=bend(t);
  for(let i=0;i<n;i++){
   const o=objects[i];
   const dx=spacing?mod(i*spacing-20*t+n*spacing*.5,n*spacing)-n*spacing*.5:0;
   if(chord){
    const a=grade(dx-spacing*.5)*f,b=grade(dx+spacing*.5)*f;
    o.matrix.makeTranslation(dx,0,(a+b)*.5);
    o.matrix.elements[2]=(b-a)/spacing;
    o.matrixWorldNeedsUpdate=true;
    continue;
   }
   o.position.x=dx;
   if(spacing)o.geometry.boundingSphere.center.z=baseZ+grade(dx)*f;
   // Gallery straights and the inner section are already flat.
   const flat=!f||spacing&&abs(dx)+spacing*.5<=11;
   if(flat&&o.userData.flat)continue;
   o.userData.flat=!!flat;
   const pos=o.geometry.attributes.position;
   if(flat)pos.array.set(source);
   else for(let k=0;k<source.length;k+=3)pos.array[k+2]=source[k+2]+grade(source[k]+dx)*f;
   pos.needsUpdate=true;
  }
 });
 return template;
}

function surface(ctx,road,warm){
 // Keep metres across the deck fixed to their unbent locations as
 // follow() shifts vertices laterally. Never mutate the shared masonry.
 const geo=road.geometry,pos=geo.attributes.position;
 const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i),pos.getZ(i));
 geo.setAttribute('uv',uv);
 const phase=new T.Vector4(0,200,+warm,1),mat=masonry.clone();
 mat.name='mountain-asphalt';mat.roughness=warm?.86:.78;
 weaveMaterial(mat,'concrete',phase);
 road.material=mat;
 geo.addEventListener('dispose',()=>mat.dispose());
 const gallery=ctx.world.getObjectByName('pass-gallery');
 ctx.animate.push((t,g)=>{
  phase.x=mod(20*t,144);
  phase.y=gallery.position.x;
  phase.w=g?.night?0:1;
 });
}
function pavement(ctx){
 const {batch,stripe,low,map}=ctx,warm=map===56;
 const base=batch(),b=batch(),edge=batch(),asphalt=warm?0x4d4956:0x424d60;
 for(let i=-21;i<21;i++){
  const x=i*3+1.5;
  for(const side of sides){
   stripe(base,warm?0x866351:0x546549,x,y-.042,-11+side*21.85,3,9.16);
  }
  for(let k=-3;k<=3;k++)stripe(base,blend(asphalt,ink,.02*noise(i+k)),x,y,-11+k*5,3,5);
  for(const s of sides){
   const z=-11+s*15.4;
   stripe(base,warm?0x937861:0x7c807e,x,y+.003,z+s*1.04,3,2.04);
   stripe(base,white,x,y+.008,z,3,.17);
   stripe(base,0xe8af4e,x,y+.007,-11+s*.146,3,.117);
   stripe(base,0x2d3340,x,y+.009,z-s*.314,3,.12);
  }
 }
 const road=follow(ctx,base,'asphalt',0,1,masonry);
 const detailed=!low&&typeof Image!=='undefined'&&globalThis.document?.createElementNS;
 if(detailed)surface(ctx,road,warm);
 // Three staggered pavement mixes, repair tar, hairline fractures, rubber
 // deposits and regularly spaced raised dots move together at 20 m/s.
 for(const d of sides){
  for(const k of [3.68,7.41,11.28]){
   const z=-11+d*k;
   if(!detailed)for(const off of [-1.04,1.04]){
    const a=z+off;
    for(let j=-3;j<3;j++)stripe(b,blend(asphalt,0x161a28,.15+noise(j+k)*.08),j*3+1.5,y+.002,a,3,.46);
    if(!low)stripe(b,asphalt,0,y+.003,a,16,.087);
   }
   for(const x of [-4.5,4.5])stripe(b,0xefe7d1,x,y+.014,z+1.88*d,3.26,.116);
  }
  for(let i=0;i<6;i++){
   const x=i*3-7.5;
   stripe(b,0x292f39,x,y+.012,-11+d*.318,.26,.151);
   stripe(b,0xffdf8d,x,y+.019,-11+d*.318,.153,.081);
   stripe(b,i%2===0?0xb6372d:0xded8b8,x,y+.011,-11+d*15.89,3,.52);
  }
 }
 for(let i=0;i<(low?90:230);i++){
  const x=noise(i+338)*17-8.5,z=noise(i+47)*29-25.5;
  const c=blend(asphalt,i%3===1?0x152033:0x8896a4,.22+noise(i)*.15);
  stripe(b,c,x,y+.004+noise(i)*.002,z,.07+.84*noise(i+81),.025+.067*noise(i+991),.07*sin(i));
 }
 for(let i=0;i<7;i++){
  let x=noise(i+18)*13-8.8,z=noise(i+87)*29-25;
  for(let j=0;j<7;j++){
   const angle=.59*sin(i*5+j*8.2),w=.26+.41*noise(i+j);
   stripe(b,0x293142,x+w*.5*cos(angle),y+.008,z-w*.5*sin(angle),w+.023,.038,angle);
   x+=w*cos(angle);z-=w*sin(angle);
  }
 }
 follow(ctx,b,'lane-markers',18,8);
 for(const s of sides){
  const z=-11+s*17;
  for(let j=-3;j<3;j++){
   const x=j*3+1.5;
   edge.box(steel,x,y+.52,z,.139,1.08,.167);
   edge.box(j%2?white:red,x,y+1.116,z,.173,.209,.198);
   edge.box(silver,x,y+.721,z,.001+3,.307,.122);
   edge.box(0x4c5668,x,y+.68,z-s*.066,3,.062,.041);
   edge.box(0xb2aa96,x,y+.116,z,3,.27,.62);
  }
  edge.box(ink,0,y+1.72,z,1.014,1.04,.14);
  for(const d of sides)edge.box(gold,0,y+1.72+d*.247,z-s*.08,.83,.176,.056,d*.55);
  edge.box(steel,0,y+1.012,z,.116,1.51,.089);
 }
 follow(ctx,edge,'reflector-rail',18,8);
}

// Angular ribs in the limestone continue up across the ledges. The clock
// drives only parallax, leaving the summit silhouettes steady.
function crags(ctx){
 const {batch,world,map,low,animate}=ctx,b=batch(),warm=map===56;
 const rock=warm?[0x574456,0x856068,0xc47b68,0xfbb18b]:[0x354950,0x566974,0x7e898c,0xc0c9bf];
 for(let p=-8;p<=8;p++){
  const X=p*6.6,Z=-67+noise(p+132)*6,H=4.2+noise(p+51)*9.6+4.9*sin(p*.87);
  const n=low?7:14;
  const at=(j,k)=>{
   const t=j/n,v=noise(p*11+j),u=noise(j+27*p+41);
   const h=H+(u-.5)*4-abs(2*t-1)*5;
   return [X+(2*t-1)*[10,6.5,5.6,3.7,2.9][k]+.37*k,
    [-7,-1,h*.59,h*.91,h][k]+.49*v,Z+v*3.7+[6,3.3,1,0,-.81][k]];
  };
  for(let j=0;j<n;j++)for(let k=0;k<4;k++){
   const c=k===0?warm?0x405141:0x274a46:rock[k-1+(noise(j+p)>.5?1:0)];
   const a=at(j,k),d=at(j+1,k+1);
   b.tri(c,a,at(j+1,k),d);
   b.tri(k===3&&d[1]>11?(warm?0xffe0cc:0xe0f1ed):blend(c,rock[3],.11),a,d,at(j,k+1));

  }
 }
 const cliffs=put(world,b,'limestone-buttresses');
 animate.push(t=>cliffs.position.x=3*sin(.22*t));
}

function pine(b,x,h,z,s,dry,close=false){
 const colors=dry?[0x463729,0x825328,0xbf7c32,0xe1a84d]:[0x10382f,0x17503b,0x376b42,0x799148];
 const seed=noise(x*5+z),lean=s*.038*(2*seed-1);
 b.box(0x4e382e,x,h+s*.215,z,s*.055,s*.52,s*.055);
 const tiers=close?4:3,n=close?10:5;
 for(let k=0;k<tiers;k++){
  const v=k/(tiers-1),r=s*(.226-.104*v)*(.85+.31*seed);
  const tip=[x+lean*(.7+v),h+s*(.63+.39*v),z];
  const pt=i=>{
   const a=i*2*pi/n+k*1.4+seed*5;
   const f=close?(i%2?.64:1):.92;
   const radius=r*f*(1+.127*sin(5*i+seed));
   return [x+lean*v+cos(a)*radius,h+(.17+v*.51+.156*(1-f)+.028*sin(i*13+seed))*s,z+sin(a)*radius];
  };
  let prev=pt(0);
  for(let j=1;j<=n;j++){
   const next=pt(j%n);
   const c=blend(colors[k],dry?0xffb041:0x9ea359,.05*seed+.065*max(0,cos(j*2*pi/n+k+seed)));
   b.tri(c,next,prev,tip);prev=next;
  }
 }
}

function village(ctx){
 const {batch,world,map,low,animate,unlit}=ctx,warm=map===56,b=batch(),lights=batch();
 for(let i=-8;i<=8;i++){
  const x=i*4.9+noise(i),z=-53-4*noise(i+98),y=1+abs(i)*.3+1.5*sin(i*.81)+noise(i)*2;
  if(!warm&&(i<1||i>3)){
   for(let j=0;j<(low?5:10);j++){
    const h=noise(i+j)*6.66;
    b.solid(flint,j%2?0x58676b:0x48564e,x+j*.74,y-6,z+2,3.6,3.62+h*.65,4.2);
    pine(b,x+3*sin(j),y-3,z+2.12*cos(j),4.1+h,false);
   }
   continue;
  }
  const wall=warm?[0xe8b486,0xf8d69f,0xc99670]:[0xe2d0ab,0xe7c39b,0xf5ebcc];
  b.solid(flint,warm?0x56633b:0x44603c,x,y-6.7,z,7.7,7.24,6);
  for(let j=0;j<(low?2:5);j++)pine(b,x+2.05+j*.55,y-1.42,z+1.3-j*1.32,2.23+noise(i+j)*3.1,warm&&j%2);
  b.box(wall[abs(i)%3],x,y+.72,z,3.51,3.33,2.64);
  b.box(0x754438,x,y+1.6,z,3.57,1.4,2.73);
  b.box(0x50342b,x,y+.903,z+1.51,3.69,.18,.6);
  b.box(0x5f3a34,x-.94,y+2.34,z,.36,1.56,.48);
  for(const d of sides){
   const tilt=warm?.51:.36;
   b.box(warm?0x693734:0xc0522e,x+d,y+2.53,z,2.411,.265,3.19,-d*tilt);
   b.box(warm?0xb76140:0xe48c46,x+d,y+2.67,z,2.413,.095,3.2,-d*tilt);
  }
  b.tri(0x754438,[x-1.78,y+2.19,z+1.365],[x+1.78,y+2.19,z+1.365],[x,y+3.012,z+1.365]);
  for(let j=-1;j<=1;j++){
   b.box(0x273740,x+j,y+.216,z+1.33,.53,.762,.1);
   lights.box(i*j%3?0xffcc77:0x753c32,x+j,y+1.61,z+1.38,.59,.688,.08);
  }
  if(warm&&i===3){
   b.box(0xf4d6ae,x+2.47,y+2.1,z,1.38,6,1.38);
   b.box(0x57373a,x+2.47,y+4.27,z,1,1.15,1.39);
   b.solid(tip,0x445451,x+2.47,y+6.75,z,1.29,3.45,1.29);
   b.box(0xffcf96,x+2.47,y+8.67,z,.1,.6,.1);
  }
 }
 const homes=put(world,b,warm?'alpine-village':'yayla'),lit=put(world,lights,'window-lanterns',unlit);
 animate.push(t=>homes.position.x=lit.position.x=5*sin(.37*t));
}

function viaduct(ctx){
 const {batch,low,map,world,animate}=ctx,b=batch(),warm=map===56;
 // Two climbing straights connect via reverse semicircles. Integrating the
 // grade over arc length also aligns the first and last supporting piers.
 const L=32,R=5.5,S=L+pi*R,Y=warm?1.78:1.34,step=warm?.068:.093;
 for(let j=0;j<2;j++){
  const d=j? -1:1,z=-43+R*d;
  const at=(u,r,dy=0)=>[d*(u-L/2),Y+(j*S+u)*step+dy,z+d*r];
  const arc=(a,r,dy=0)=>[d*(L/2+(R+r)*sin(a)),Y+(j*S+L+R*a)*step+dy,-43+d*(R+r)*cos(a)];
  function pavement(fn,t,v,i){
   b.quad(0x414658,fn(t,-1.55),fn(t,1.55),fn(v,1.55),fn(v,-1.55));
   for(const s of sides){
    const r=s*1.55;
    const a=s>0?v:t,c=s>0?t:v;
    b.quad(0x766862,fn(a,r),fn(c,r),fn(c,r,-.53),fn(a,r,-.53));
    if(!low||s===d)beam(b,i%3?0xe3dcc6:0xd35434,fn(t,r,.144),fn(v,r,.144),.178);
   }
   if(!(i%2))beam(b,white,fn(t,0,.03),fn(v,0,.03),.084);
  }
  const n=low?14:24;
  for(let i=0;i<(j?n/2:n);i++){
   pavement(arc,i*pi/n,(i+1)*pi/n,i);
   if(i%4===0){const [x,y,z]=arc(i*pi/n,0);b.box(0x847364,x,y-5,z,.96,9.47,1.89)}
  }
  for(let i=0;i<16;i++)pavement(at,2*i,2*i+2,i);
  for(let i=0;i<5;i++){
   const [x,y]=at(8*i,0);
   b.box(0x988675,x,y-5,z,1.22,9.7,2.772);
   b.box(0xb29d88,x,y-1.03,z,2.08,.83,3.04);
   if(!i)continue;
   const p=(a,r)=>at(8*i-4+d*r*cos(a),d*1.33,-4.01+r*sin(a));
   for(let k=0;k<10;k++){
    const a=pi*k/10,c=pi*(k+1)/10;
    const top=a=>at(8*i-4+d*3.98*cos(a),d*1.335,-.49);
    b.quad(warm?0xc79973:0x9f9a8b,p(a,3.41),top(a),top(c),p(c,3.41));
    if(!low)beam(b,0xc1ae95,p(a,3.46),p(c,3.46),.145);
   }
  }
 }
 // The end of each climbing ramp disappears into a wooded shoulder.
 const high=Y+step*(2*L+pi*R*1.5);
 for(let j=-4;j<5;j++){
  const x=-L/2-R+j*1.25,z=-40-noise(j+32)*2.2,h=1.7+noise(j)*4;
  b.solid(flint,warm?0x825d61:0x52606a,x,high-7.2,z,2.73,6.41+h*.66,3.51);
  b.solid(flint,warm?0x85574c:0x3d5649,x-.17,high-8.9,z+2,2.66,5.42+h*.62,3.26);
  if(j%2)pine(b,x,high-1.15,z+.68,2.33+noise(j+31)*3.17,warm);
 }
 for(let i=0;i<8;i++){
  const x=-L/2-1.36+i*.64,h=noise(i+11);
  b.solid(flint,warm?0x865f4e:0x45594e,x,Y-2,-37.1,1.8,2.36+1.61*h,1.82);
  if(i%2)pine(b,x,Y+.17,-36.3,2.31+h*2,warm);
 }
 const road=put(world,b,warm?'passo-sella':'switchbacks');
 animate.push(t=>road.position.x=6*sin(.52*t));
}

export function mountainRoad(ctx){
 const {batch,world,low,map,unlit}=ctx,warm=map===56;
 pavement(ctx);crags(ctx);village(ctx);viaduct(ctx);shoulder(ctx);
 const scrub=batch(),larch=batch();
 for(let i=0;i<(low?14:30);i++){
  const x=24*noise(i)-12,z=-30-noise(i+334)*2.12;
  scrub.solid(flint,i%3?0x506234:0x354826,x,y+.23,z,.8,.33+.47*noise(i+17),.73);
  scrub.solid(flint,i%3?0x85984b:0x82903a,x-.09,y+.495,z+.087,.54,.32,.53);
  if(i%2)scrub.solid(flint,warm?0x937059:0x898e83,x+.68,y-.012,z+1.13,.51,.49,.45);
  if(i%(warm?6:3)===0)pine(larch,x,-.89,z+30,2.67+(warm?3.36:6.5)*noise(i+11),warm&&i%12===0,!low);
 }
 for(let i=-3;i<=3;i++){
  const x=i*3.4,z=-noise(i+3)*1.11;
  larch.solid(flint,warm?0x77564c:0x556456,x,-1.8,z,3.62,1.8+noise(i)*1.65,3.14);
 }
 follow(ctx,scrub,'rock-cut',24,6);
 repeat(ctx,larch,warm?'larch':'taurus-pines',24,5,13,-33);
 const gal=world.getObjectByName('pass-gallery'),light=batch(),supports=batch();
 // Rounded concrete haunches at both ends of the roof continue into
 // the walls, leaving the centre of the gallery open to all traffic.
 for(const d of sides)for(const s of sides){
  const x=d*55.23;
  const pt=a=>[x,3.82+3.82*sin(a),-11+s*(13.28+3.86*cos(a))];
  const corner=[x,7.92,-11+s*17.41];
  for(let k=0;k<7;k++){
   const a=pt(k*pi/14),c=pt((k+1)*pi/14);
   supports.tri(0x757f88,a,c,corner);supports.tri(0x757f88,c,a,corner);
   beam(supports,0xb7c0c5,a,c,.44);
  }
  supports.box(0x747985,x,1.68,-11+s*17.16,.59,4.28,.86);
  for(let k=0;k<4;k++)light.box(k%2?0xffce54:ink,x-d*.31,1.87+k*.29,-11+s*17.16,.091,.272,.76);
 }

 for(let j=-9;j<=9;j++){
  const x=j*5.8;
  for(const d of sides){
   supports.box(0x3b4659,x,3.531,-11+d*17.21,.531,7.95,.71);
   beam(supports,steel,[x,4.975,-11+d*17],[x,7.76,-11+d*13.4],.51);
   light.box(0xffdba5,x,6.92,-11+d*11.51,3.12,.06,.28);
   for(let k=0;k<5;k++)supports.box(k%2?ink:gold,x,.45+k*.25,-11+d*17.21,.55,.242,.74);
  }
 }
 gantry(supports,light,warm,low);
 put(gal,supports,'cross-bracing');put(gal,light,'tunnel-strips',unlit);
 if(!warm)drift(ctx,world,'rain-streaks',[0xb6cde1,0xcad6df],114,(mark,i,t)=>{
  mark(mod(13.1*i-t*24,57)-28,mod(i*9.32-t*21,15)-5,-29-i%7,.009,.167,.156);
 });
 drift(ctx,world,'valley-mist',warm?[0xffd5b1,0xfca8b7]:[0xcfe1e3,0xadc7ce],27,(mark,i,t)=>mark(mod(6*i-t*4,80)-40,-2+noise(i)*4,-34-i%9,9,1.63),true);
}

// Compress the receding bores into the space behind the headwall. The
// arches and all their lights are batched with the existing portal meshes.
// From the rider's view the receding lane markings converge at road level.
function portal(face,caps,z,warm,low){
 const n=low?12:20;
 const stone=warm?[0xdcb39a,0xcca387,0xae7e67]:[0xc3ccd1,0xa2afb4,0x778a96];
 const lamps=warm?0xffcd79:0xccf7ff,accent=warm?0xd44524:0x0b6b74;
 const at=(t,u,h)=>[-.57+9.02*t,y+.97*t+(1-.79*t)*h,z+(1-.79*t)*u];
 const arch=(i,t)=>at(t,7.53*cos(pi*i/n),4.44+4.48*sin(pi*i/n));
 const trim=(i,r,x)=>[x,y+4.44+(4.48+r)*sin(pi*i/n),z+(7.53+r)*cos(pi*i/n)];
 const top=i=>[0,y+10.18,z+8.59*cos(pi*i/n)];
 const depth=low?3:6;
 for(let i=0;i<n;i++){
  // Fill the spandrel around the arch and give each voussoir a front,
  // a bevel, an inner edge and alternating stone colours.
  const a=i+.034,b=i+.966;
  face.quad(warm?0x7d6362:0x52606d,trim(i,0,0),top(i),top(i+1),trim(i+1,0,0));
  face.quad(stone[(i+1)%2],trim(a,.12,-.83),trim(a,.75,-.83),trim(b,.75,-.83),trim(b,.12,-.83));
  face.quad(stone[2],trim(a,0,-.57),trim(a,.12,-.83),trim(b,.12,-.83),trim(b,0,-.57));
  face.quad(0x4c505b,trim(i,.75,-.83),trim(i,.75,0),trim(i+1,.75,0),trim(i+1,.75,-.83));
  face.tri(0x0b1423,at(1,0,4.44),arch(i,1),arch(i+1,1));
  for(let k=0;k<depth;k++){
   const v=k/depth,w=(k+1)/depth;
   const c=blend(k%2?0x495268:0x333e54,0x091323,.32+.61*v);
   face.quad(c,arch(i,v),arch(i+1,v),arch(i+1,w),arch(i,w));
  }
 }
 face.box(0x0b1423,8.47,y+1.45,z,.035,1.07,3.2);
 for(const s of sides){
  const quad=(b,c,...points)=>b.quad(c,...(s>0?points:points.reverse()));
  const jamb=z+8.06*s;
  face.box(0x554f54,.129,y+2.15,jamb,.256,4.57,1.07);
  for(let i=0;i<5;i++){
   face.box(stone[i%2],-.389,y+.438+.887*i,jamb,.843,.86,1.041);
   quad(caps,i%2?0xffc343:0x212838,...[[.03,.31],[.71,.31],[.84,-.31],[.16,-.31]].map(([v,u])=>[-.846,y+i*.68+v,jamb+s*u]));
  }
  face.box(stone[2],-.45,y+4.41,jamb,1.03,.315,1.26);
  quad(face,0x263142,at(0,s*7.53,0),at(0,s*7.53,4.44),at(1,s*7.53,4.44),at(1,s*7.53,0));
  for(const h of [.7,1.14])quad(face,h<1?accent:stone[0],
   at(0,s*7.48,h),at(0,s*7.48,h+.21),at(1,s*7.48,h+.21),at(1,s*7.48,h));
  quad(face,0x212b3d,at(0,0,.018),at(0,s*7.53,.018),at(1,s*7.53,.018),at(1,0,.018));
  for(let k=0;k<depth;k++){
   const v=(k+.081)/depth,w=(k+.69)/depth;
   // Short guide lights in the crown and reflective edge studs below.
   for(const [u,h,r] of [[5.54,7.12,.29],[7.37,1.87,.121]])
    quad(caps,k>depth*.58?0xf19e55:lamps,at(v,s*(u+r),h),at(v,s*(u+r),h+.27),
     at(v,s*(u-r),h+.27),at(v,s*(u-r),h));
   quad(face,0xc6bfab,at(v,3.61*s,.055),at(v,3.79*s,.055),at(w,3.79*s,.055),at(w,3.61*s,.055));
  }
 }
}
// Gold framing on the alpine gallery, blue enamel on the coastal pass.
// The driver sees the signs from below the roof, on either approach.
function gantry(supports,light,warm,low){
 const enamel=warm?0x984325:0x126177,edge=warm?0xf0bc75:0x8ae3ec;
 for(const end of sides){
  const x=end*55.68;
  supports.box(0x263449,x,7.98,-11,.53,.84,35.75);
  supports.box(enamel,x+end*.22,8.21,-11,.17,.52,35.7);
  light.box(edge,x+end*.276,7.77,-11,.067,.072,35.72);
  for(const side of sides){
   const z=-11+side*10.2;
   supports.box(0x142535,x,6.62,z,.37,1.61,2.34);
   for(const j of sides){
    supports.box(silver,x,7.47,z+j*.91,.216,.43,.114);
    beam(light,0x5bffc3,[x+.2*end,6.26,z],[x+.2*end,6.745,z+.546*j],.131);
   }
   light.box(0x5bffc3,x+.2*end,6.79,z,.132,.846,.138);
   if(!low){
    supports.box(enamel,x,7.96,z,.624,.71,2.72);
    for(const e of sides)light.box(edge,x+.327*end,7.932,z+e*.97,.06,.13,.565);
    for(let i=-1;i<=1;i++)light.box(edge,x+.327*end,7.96,z+i*.368,.06,.37,.127,0,0,.47);
   }
  }
 }
}

// A broken limestone shelf next to the outer parapet. Its repeating
// sections are aligned with the moving road to prevent sliding at speed.
function shoulder(ctx){
 const {batch,world,map,low,animate,unlit}=ctx,warm=map===56;
 const bank=batch(),caps=batch(),face=batch();
 for(let j=0;j<12;j++){
  const x=2*j-11,h=.7+noise(j+64)*4.33,z=9+noise(j+74)*1.8;
  const rock=warm?[0x634443,0x82645b,0x986d66]:[0x475556,0x67716e,0x8f928a];
  bank.solid(flint,rock[j%3],x,-.62,z,2.01,h,2.22);
  bank.solid(flint,warm?0x866049:0x385034,x,h*.52-.79,z-.71,1.72,h*.42,1.19);
  bank.solid(flint,j%3?0x496039:0x78923a,x,.032,z-1.8,1.38,.67,.91);
  if(j%2===1)pine(bank,x,h*.57-.62,z,3+noise(j)*5,warm&&j%3,!low);
  if(!low)for(let i=0;i<5;i++){
   const X=x+.54*cos(i),Y=noise(i*j+27)*.43+.42,Z=z-2.49+.33*sin(i);
   bank.solid(flint,i%2?0x75873c:0x3d5431,X,Y-.23,Z,.379,.32,.393);
   bank.solid(flint,i%2?0xe3b456:0xf9dbd2,X,Y,Z,.092,.084,.131);
  }
 }
 for(const d of sides){
  const z=-11+d*17.03;
  bank.box(steel,3,y+1.26,z,.111,2.46,.11);
  bank.box(ink,3,y+2.11,z,.116,1.37,1.37);
  for(const e of sides)bank.box(warm?white:gold,2.921,y+2.11+e*.262,z,.076,.264,1.087,0,0,d*e*.55);
  bank.box(red,9,y+1.21,z,.13,.826,.144);
  bank.box(white,9,y+1.57,z,.142,.121,.161);
 }
 follow(ctx,bank,'pass-shoulders',24,6);
 // Preserve the outer ridge, leaving the recessed passages clear.
 for(const d of sides)portal(face,caps,-11+d*8.59,warm,low);
 face.box(warm?0xe1baa1:0xb6c2c6,-.29,y+10.24,-11,1.18,.58,37.58);
 face.box(warm?0x6f4848:0x465667,-.32,y+9.95,-11,1.22,.218,37.41);
 for(const d of sides)face.box(warm?0x875a44:0x626e78,.21,y+5.02,-11+d*18.11,2.23,10.28,1.86);
 for(let i=0;i<22;i++){
  const h=4+noise(i)*9,z=-35+2.42*i;
  face.solid(flint,warm?0x886860:0x707d7d,9.51,11.94,z,5.44,h*.68,5.23);
  if(i%2===0)pine(face,9.51,h*.54+10.93,z,5+noise(i+61)*4,warm);
 }
 const mouth=put(world,face,'tunnel-mouth'),lights=put(world,caps,'tunnel-guides',unlit);
 animate.push(t=>{
  mouth.position.set(62,0,roadOffset(62,t));
  lights.position.copy(mouth.position);
 });
}
