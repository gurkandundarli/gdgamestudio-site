import {landmarks} from './landmarks85.js';
import * as T from './three.module.js';
import {mod,pi,noise,smooth,drift,put,white,gold,cyan,silver} from './landscape65.js';
import {motoMap,roadY} from './moto75.js';
const {sin,cos,abs,max,min}=Math;

// Small airborne objects are coloured by their source, including the
// particles lifted off a deck by a shot. Keep the horizon layer beyond
// the collision planes even when the entire moving set rolls.
const colors={
 spray:[0x79cced,white,0xbee7ff], snow:[white,0xe4f6ff,0xcaddeb],
 ember:[0xff5c21,0xffc332,0xffeeb6], sand:[0xe3b272,0xffdca5,0xba7c42],
 spark:[gold,white,0xff7832],leaf:[0x84a841,0xd0bf44,0x548046],
 metal:[0x6f8796,0xd8e7eb,0xf5cb82],rose:[0xffb6ba,0xffddcc,0xf67f8f],
 storm:[0x749cb9,0x9bbcd1,0x9cc7cf],neon:[0xff84bf,0x5cdbff,0x898be0],
 frost:[cyan,silver,0xa5e9ed],chalk:[0xb9a596,0xfbe0b3,0x857065],
 straw:[0xffca73,0xb87944,0xecc079],ice:[0x9cf4fc,white,0xbab5ff],
 glow:[0x77d9ff,0xfe6395,0xffc86e], soot:[0xcda383,0xac8585,0x795956],
 lime:[white,0xdeddd1,0xa9a998]
};
const profiles=[
 ['sea-breeze','lime',3],['shibuya-rain','neon',4],['sand-squall','sand',14],
 ['plane-tree-seeds','leaf',3],['powder-drift','snow',4],['catenary-flash','spark',15],
 ['rotor-mist','storm',12],['wake-spindrift','spray',9],['crosswind-grit','sand',13],
 ['glacier-flurries','snow',6],['cement-dust','chalk',6],['ice-trail','frost',25],
 ['oilfield-rain','storm',9],['road-spray','storm',19],['whitecaps','spray',8],
 ['slipstream','frost',4],['tuff-dust','straw',3],['plaster-fall','chalk',2],
 ['strait-spray','spray',7],['rubber-flecks','metal',33],['storm-front','storm',13],
 ['cinders','ember',6],['jungle-fall','leaf',5],['orbital-dust','ice',4],
 ['prop-wash','frost',23],['dune-grit','sand',16],['tailwind','lime',17],
 ['ski-drift','snow',7],['cyclone-chaff','straw',12],['salt-spray','spray',6],
 ['construction-dust','chalk',4],['ejecta','metal',2],['ion-rain','neon',16],
 ['vapour-cone','frost',32],['breaker-mist','spray',13],['siege-embers','ember',6],
 ['coastal-flowers','rose',18],['sirocco','sand',10],['sakura-gust','rose',4],
 ['waterfall-spray','spray',6],['ice-crystals','snow',9],['magma-spatter','ember',8],
 ['regolith','soot',9],['fair-confetti','glow',5],['marquee-rain','neon',5],
 ['straw-drift','straw',12],['cedar-needles','leaf',20],['dawn-dust','straw',3],
 ['ferry-spray','spray',11],['meadow-seeds','leaf',14],['summit-drift','snow',19],
 ['coastal-foliage','leaf',4],['skywalk-rain','neon',6],['polar-spray','spray',12],
 ['outback-sand','sand',21],['firebrands','ember',17],['larch-needles','straw',20]
];
const sample=Array.from({length:256},(_,j)=>[noise(j),noise(j+731),noise(j+41),noise(j+103)]);
function air(ctx,name,type,v){
 const {map,world}=ctx;
 const rain=type==='storm'||type==='neon',sea=type==='spray',cold=type==='snow',orbit=map===23||map===31;
 const fire=type==='ember'||type==='spark',jet=type==='frost',dust=type==='sand'||type==='soot';
 const count=rain?250:cold?155:sea||dust?132:fire?83:jet?46:38;
 const motes=drift(ctx,world,name,colors[type],count,(mark,i,t,g)=>{
  const [a,b,c,d]=sample[i],s=sin(t*2+i),h=abs(sin(i+1.7*t));
  const shock=g.shock85;
  const u=mod(b+t*(orbit?.027:sea?.63:fire?.456:rain?1.15:jet?.21:.124),1);
  const scale=(.017+.042*d)*(.38+.62*h)*(1+shock*.93);
  const z=-26-18*c;
  const x=mod(71*a-t*v*(.8+.33*c)+s*.67+shock*(a-.5)*11,71)-35;
  const y=-4+(rain?1-u:fire?u:sea?u*(1-u)*2.33:cold||jet?1-u:mod(1-u+.07*s,1))*(dust?8:16);
  if(rain)mark(x,y,z,.008+.006*d,.15+.21*b,.032+v*.007);
  else if(sea)mark(x,y-2,z,scale*2.26,scale,.035*s);
  else if(orbit)mark(x,y,z,scale*.76,scale);
  else if(jet)mark(x,map===15?u*24-10:y,z,map===15?.012:scale*7,map===15?.57:.011,.048);
  else if(fire)mark(x,y,z,scale*1.44,scale,.046*s);
  else if(dust)mark(x,y,z,scale*2.26,scale*.43);
  else mark(x,y,z,scale,scale*.61,s*scale);
 });
 motes.userData.airborne=true;
 if(dust||cold||fire||sea){
  const cloud=dust?[0xf1ae67,0xc69362]:fire?[0x604848,0x443c44]:[0xc5e5f6,0xa2ceda];
  drift(ctx,world,name+'-haze',cloud,22,(mark,i,t)=>{
   const [a,b,c,d]=sample[i],r=4+5*c;
   mark(mod(a*88-t*v*.63,88)-44,(fire?4:-3)+b*(dust?11:6)+.8*sin(t+i),-31-c*21,r*1.56,r*(.42+d*.35),r*.23);
  },true);
 }
}

// Quantize spatial frequencies only. Updating a short table keeps the
// cloud penumbra smooth without per-vertex trig or an extra texture pass.
// Color buffers are rebuilt from their original values on every seek.
function movingShade(ctx){
 const {group,map,animate}=ctx,used=new Set(),targets=[];
 const motor=motoMap(map),night=[1,23,31,32,43,44,52,53].includes(map);
 const field=new Float32Array(256);
 group.traverse(o=>{
  if(!o.isMesh||!o.material.vertexColors||used.has(o.geometry))return;
  const take=['structure','roof-tiles','asphalt','limestone-buttresses','alpine-village','yayla',
   'passo-sella','switchbacks','ridgeline','trail','fairy-chimneys','sugarloaf','fjord-cliffs','lunar-craters',
   'parachute','solar-wing','floor-0','floor-1','floor--1','floor-2','floor--2','passenger-car'].includes(o.name);
  if(!take)return;
  const {color:c,position:p}=o.geometry.attributes;
  if(!c||!p)return;
  used.add(o.geometry);
  const idx=new Uint8Array(c.count),source=c.array.slice(),origin=o.parent?.position.z||0;
  for(let i=0;i<c.count;i++)idx[i]=Math.round(p.getX(i)*4.1+(p.getZ(i)+origin)*2.25+p.getY(i)*1.1)&255;
  c.setUsage(T.DynamicDrawUsage);
  targets.push({c,source,idx});
 });
 const amp=night?.115:motor?.35:.235;
 animate.push((t,g)=>{
  const travel=t*(motor?7:1.7);
  for(let j=0;j<256;j++){
   const a=j*pi/128-travel;
   const mask=sin(a)+.51*sin(a*3-.5*t)+.2*cos(a*7+t);
   field[j]=1-amp*smooth(mask,-.67,.82)*(1-.6*g.shock85);
  }
  for(const {c,source,idx} of targets){
   const dst=c.array;
   for(let i=0,k=0;i<idx.length;i++,k+=3){
    const f=field[idx[i]];
    dst[k]=source[k]*f;
    dst[k+1]=source[k+1]*(f*.9+.1);
    dst[k+2]=source[k+2]*(f*.68+.32);
   }
   c.needsUpdate=true;
  }
 });
}

// Start a surface-specific ballistic fan at the actual struck side. The
// secondary bounce uses the same replay clock as the primary impact.
function reaction(ctx,type){
 const {map,group,dist}=ctx,motor=motoMap(map),sea=type==='spray',free=map===15;
 const particles=drift(ctx,group,'surface-response',colors[type],58,(mark,i,t,g)=>{
  const [x,y,z,w]=sample[i],a=g.impact85;
  const d=g.far85?1:-1,phase=max(0,a-.17*w),r=.014+.046*x;
  const life=.37+y*.46;
  const u=phase/life,bounce=u<1?u:min(1,(u-1)*1.82);
  const lift=4*bounce*(1-bounce)*(.24+.83*w)*(u<1?1:.22);
  const spread=phase*(1.68+w*3.7);
  const offset=motor?-5*phase:0;
  const dx=offset+spread*cos(i*2.41),dz=spread*.54*sin(i*2.41)+d*.87;
  const size=r*(1-smooth(phase,.54,1.06))*smooth(phase,0,.07);
  mark(g.strike85+dx,(motor?roadY:0)+.055+lift+(free?phase*5:0),dz-(g.far85?dist:0),size*(sea?.69:1.28),size*(sea?1.8:.68),size*(z-.5));
 });
 ctx.animate.push((t,g)=>particles.visible=g.impact85>0&&g.impact85<1.26);
}

export function weather(ctx){
 const {map,group}=ctx;
 const world=group.getObjectByName('moving-background')||group;
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const env={...ctx,world,animate:[]},[name,type,v]=profiles[map];
 landmarks(env);
 air(env,name,type,v);
 movingShade(env);
 reaction(env,type);
 const state={};
 ctx.animate.push((time,g={})=>{
  const still=reduced?.matches;
  const fall=max(g.eFall||0,g.pFall||0),hit=g.cine||g.lastImpact;
  const far=hit?hit.mine!==false:fall?(g.eFall||0)>0:(g.recoil||0)>=(g.eRecoil||0);
  const kick=max(g.eRecoil||0,g.recoil||0);
  const age=g.cine?((g.cine.p??0)-.46)*2.72:fall?fall*1.47:kick?.04+.42*(1-min(1,kick)):0;
  state.impact85=still?0:age;
  state.far85=far;
  const point=hit?.x??(far?g.lock?.x??g.ex:g.tracePoint?.x??g.px);
  state.strike85=Number.isFinite(point)?point:0;
  state.shock85=still||age<=0?0:sin(pi*min(1,age/.91));
  for(const fn of env.animate)fn(still?0:time,state);
 });
}
