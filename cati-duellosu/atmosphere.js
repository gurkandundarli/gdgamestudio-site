import * as T from './three.module.js';
import {skyConditions} from './ballistics.js';
import {weaveMaterial} from './surface55.js';
import {skyline} from './rules.js';
const {sin,cos,PI,abs}=Math;
let studio,city;
// Bounce colour comes from the terrain below the fighters. Reuse the sky
// hemisphere and the two local lights across all conditions and replays.
const waterMaps=new Set([3,7,12,14,18,20,29,34,36,39,48,51,53]);
const frozen=new Set([4,9,27,40,50]);
const hot=new Set([21,41,55]);
const dunes=new Set([2,8,16,25,37,42,45,47,54]);
const forest=new Set([22,38,46,49,56]);
const glow=new T.Color(0xff5e1f),flare=new T.Color(0xffedbf);
const moon=new T.Color(0x8898de),cloud=new T.Color(0xb5ceec);
const skylight=new T.Color(0xc6eeff),sandlight=new T.Color(0xffce8d),porcelain=new T.Color(0xffead2);
function ground(map){
 return frozen.has(map)?0xc0dffa:waterMaps.has(map)?0x649eb5:hot.has(map)?0xdc825d:
  dunes.has(map)?0xe0a77e:forest.has(map)?0x78a28c:[23,31].includes(map)?0x715b98:0x859abe;
}
// The same small HDR sky lights the wardrobe and the scene until a panorama
// arrives. Bright strips simulate the softboxes reflected across curved lenses.
export function reflections(scene){
 if(!studio){
  const n=256,a=new Float32Array(n*n*2);
  for(let y=0;y<n/2;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y*2/n,i=(y*n+x)*4;
   const key=v>.55&&v<.8&&abs(u-.32)<.038?3.8:0;
   const edge=v>.49&&v<.91&&abs(u-.89)<.017?3:0;
   const strip=.68*Math.exp(-((v-.49)**2)*290);
   a[i]=.035+v*.4+key+strip+edge*.36;
   a[i+1]=.055+v*.52+key*.72+strip+edge*.79;
   a[i+2]=.12+v*.67+key*.41+strip+edge;
   a[i+3]=1;
  }
  studio=new T.DataTexture(a,n,n/2,T.RGBAFormat,T.FloatType);
  studio.mapping=T.EquirectangularReflectionMapping;studio.needsUpdate=true;
 }
 // GURPC Cycles / OptiX panorama. Reuse across preview renderer lifetimes.
 if(typeof Image!=='undefined'&&!city){
  city=new T.TextureLoader().load('sr45-reflection.webp');
  city.colorSpace=T.SRGBColorSpace;city.mapping=T.EquirectangularReflectionMapping;
 }
 scene.environment=city||studio;scene.environmentIntensity=1.34;
}
const surfaces={};
export function finishSurface(m,key){
 const [metalness,roughness]=({concrete:[.015,.84],wood:[.025,.73],paint:[.38,.31],paving:[.13,.54],glass:[.32,.086],metal:[.68,.285],brass:[.74,.24],leather:[.03,.54]})[key]||[];
 if(roughness===undefined)return;
 m.material=surfaces[key]??=new T.MeshStandardMaterial({metalness,roughness,vertexColors:true,flatShading:true});
 weaveMaterial(m.material,['metal','brass','paint'].includes(key)?'alloy':key==='paving'?'concrete':key);
}
export const rainOn=g=>['rain','storm'].includes(skyConditions(g.map,g.turn).kind);
const dawn=new T.Color(0xff9648),skyPink=new T.Color(0xe6b0cc),nightRim=new T.Color(0x43e6ff);
export const nightSky=g=>!!g.night||[1,20,23,31,32,43,44,52,53].includes(g.map);
export function solarTime(map,t){
 const hour=.072*t+map*.77-.95;
 return {west:sin(hour*.5),gold:1-Math.max(0,cos(hour)),altitude:.5+.5*cos(hour)};
}
export function lightRig(scene,sun,sky,rim,fallback){
 const flash=new T.PointLight(0xff872a,0,7.2,1.7),fill=new T.PointLight(0x8c4bff,0,10,1.6);
 const water=new T.MeshStandardMaterial({roughness:.09,metalness:.59,color:0x99c8d6,transparent:true,opacity:.43,depthWrite:false});
 const puddles=new T.Group();
 flash.name='flash';fill.name='edge';scene.add(flash,fill);
 if(!fallback){
  reflections(scene);scene.add(puddles);
  const disk=new T.CircleGeometry(1,20);
  for(let i=0;i<12;i++){
   const p=new T.Mesh(disk,water);
   p.rotation.order='YXZ';p.rotation.x=-PI/2;p.rotation.y=.16*sin(4*i);
   p.scale.set(.42+.41*abs(sin(i*2.5)),.07+.17*abs(cos(i)),1);
   p.position.set((i%6-2.5)*1.91,.011,(i<6?1:-1)*(.92+.54*sin(i*2.6))-(i<6?0:22));
   puddles.add(p);
  }
 }
 let current,texture,theme,bounce;
 function load(map,p){
  current=map;theme=p;bounce=ground(map);
  if(fallback||typeof Image==='undefined')return;
  // Mirror the two halves at their seam. Arena switching may race decoding.
  if([0,1,10,18].includes(map)){scene.environment=city||studio;texture?.dispose();texture=null;return}
  const image=new Image();
  image.onload=()=>{
   if(map!==current)return;
   const c=document.createElement('canvas');c.width=512;c.height=256;
   const ctx=c.getContext('2d');
   ctx.drawImage(image,0,0,256,256);ctx.translate(512,0);ctx.scale(-1,1);ctx.drawImage(image,0,0,256,256);
   if(city?.image?.complete){
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=.6;
    ctx.globalCompositeOperation='screen';ctx.drawImage(city.image,0,0,512,256);
   }
   const next=new T.CanvasTexture(c);
   next.mapping=T.EquirectangularReflectionMapping;next.colorSpace=T.SRGBColorSpace;
   scene.environment=next;texture?.dispose();texture=next;
  };
  image.src=skyline(map);
 }
 function step(g,t,light,quality,me,foe){
  const {kind}=skyConditions(current,g.turn);
  const night=nightSky(g),wet=kind==='storm'||kind==='rain',pulse=.5+.5*sin(.46*t);
  const humid=kind==='storm'?1:wet?.81:kind==='fog'?.54:0;
  const shelter=T.MathUtils.clamp(g.tunnel||0,0,1);
  scene.userData.wet95=wet?(1-.47*shelter):0;
  scene.userData.relief95=light?0:quality>=2?1:.46;
  const {west,altitude,gold}=solarTime(current,t),warm=night?0:gold*(wet?.38:.73);
  const flashAge=g.t-(g.detonated?.time??-100),force=flashAge>=0?Math.max(0,1-flashAge*1.95):0;
  const glare=wet&&current!==22?Math.pow(Math.max(0,sin(t*1.38)*cos(t*.76)),46):0;
  sun.position.set(-15+16*west,11+12*altitude,-7+6*cos(.099*t));
  sun.color.setHex(theme.sun).lerp(dawn,warm).lerp(cloud,.22*humid);
  sun.intensity=(night?1.04:1.95+.36*pulse+.44*warm)+glare*2.3;
  sky.color.setHex(theme.sky).lerp(skyPink,.47*warm).lerp(cloud,.26*humid);
  sky.groundColor.setHex(bounce).lerp(moon,night?.43:0).lerp(dawn,.23*warm);
  sky.intensity=(night?1.19:1.61)+.15*pulse+.15*humid;
  sun.intensity*=1-.19*humid;
  const thermal=hot.has(current)?(.5+.33*sin(3.34*t)+.17*sin(8.7*t+current)):0;
  if(thermal)sky.groundColor.lerp(glow,.14+.25*thermal);
  sun.shadow.radius=quality>=3?2.45:1.83;
  const shadowSize=quality>=3?2048:1280;
  if(!light&&quality>=2&&sun.shadow.mapSize.x!==shadowSize){
   sun.shadow.map?.dispose();sun.shadow.map=null;
   sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.needsUpdate=true;
  }
  rim.color.setHex(theme.rim).lerp(nightRim,night?.19+.25*pulse:0);
  rim.position.set(4*cos(.4*t),2.28+altitude,-6.7+sin(t*.27));
  rim.intensity=(night?1.84+.38*pulse:.78+glare)+.18*humid+.26*thermal;
  scene.environmentIntensity=scene.environment===city?1.8:night?.68:1;
  puddles.visible=!light&&wet&&quality<2&&current!==46&&current!==56;water.opacity=.35+.09*pulse;
  if(puddles.visible)puddles.scale.x=1+.003*sin(t*6);
  fill.position.set(((g.zoom>.5?g.ex:g.px)??0)+2.2,2.4,g.zoom>.5?-23.3:1.4);
  fill.color.setHex(hot.has(current)?0xff6527:night?0xfc4b9f:theme.rim);
  fill.intensity=light?0:hot.has(current)?7+4*thermal:night?9+2*pulse:2;
  if(!light&&quality>=2){
   // Let the ground and actors cross the same moving cloud bank.
   const shadow=night?0:.5+.5*sin(t*.28+.13*current);
   sun.intensity*=1-.115*shadow;
   sky.intensity+=.05*shadow;
   // Cool reflected sky outlines the silhouette on wet and snow stages.
   // Sand and lava reflect a warm low fill. The existing light follows
   // the visible fighter so that the scope never loses the face in shade.
   const cool=wet||frozen.has(current)||waterMaps.has(current);
   const tint=cool?skylight:hot.has(current)||dunes.has(current)?sandlight:porcelain;
   rim.color.lerp(cool?skylight:porcelain,night?.09:.17+.14*humid);
   rim.intensity+=.14+.16*humid;
   if(!night&&!hot.has(current)){
    fill.color.lerp(tint,.44);
    fill.intensity+=.65+.57*humid+.39*shadow;
   }
   const reveal=g.showIntro||g.victory||Number.isFinite(g.garage75);
   if(reveal){
    const far=g.showIntro?(g.intro||0)>.5:!!g.pFall;
    fill.position.set(((far?g.ex:g.px)??0)+1.16,2.19,far?-20.34:-1.66);
    fill.color.setHex(night?0xa5dfff:0xffe5ca);
    fill.intensity=night?5.4:3.08;
    rim.intensity+=.43;
   }
  }
  if(shelter){
   const k=shelter;
   sun.intensity*=1-.82*k;sky.intensity*=1-.49*k;rim.intensity+=k*.16;
   // Track the actual row of lamps overhead, even under acceleration.
   // Blend across the portals instead of switching the fill abruptly.
   const road=t===0?0:(g.roadTime??t);
   const along=(g.zoom>.5?g.ex:g.px)??0;
   const d=along+20*(T.MathUtils.euclideanModulo(road,22)-10);
   const pool=.5+.5*cos(2*PI*d/5.8);
   fill.color.lerp(sandlight,k);
   if(!light)fill.intensity+=(9.2+1.65*pool-fill.intensity)*k;
   sky.groundColor.lerp(sandlight,.24*k);
   rim.color.lerp(skylight,.39*k);
   scene.environmentIntensity*=1-.54*k;
  }
  const enemy=g.eRecoil>g.recoil;
  const explosion=g.cine?.kind==='blast'?(g.cine.p-.46)*4:-1;
  const shock=explosion>=0&&explosion<.47?1-explosion/.47:force;
  // A hot core decays first. The lower hemisphere catches reflected
  // orange light from the deck, then cools over the secondary pulse.
  flash.color.setHex(0xffa257);
  flash.distance=7.2;
  if(shock>0){
   flash.color.copy(glow).lerp(flare,shock**4);
   flash.distance=7.2+shock*4.7;
   sky.groundColor.lerp(glow,.61*shock);
   sky.intensity+=.25*shock;
   rim.color.lerp(dawn,.49*shock);
   rim.intensity+=.46*shock;
  }
  if(explosion>=0&&explosion<.47){
   flash.position.set(g.cine.x??0,(g.cine.y??1)+.4,g.cine.mine===false?-1.17:-20.83);
   flash.intensity=72*(1-explosion/.47)**2;
  }else if(force>0){
   const {x=0,y=1,z=0}=g.detonated;
   flash.position.set(x,y+.6,z+.27);flash.intensity=72*force*force;
  }else{
   flash.position.set((enemy?g.ex:g.px)??0,1.43,enemy?-20.88:-1.12);
   const kick=Math.max(g.eRecoil||0,g.recoil||0);
   if(kick>0)(enemy?foe:me)?.muzzle?.getWorldPosition(flash.position);
   flash.intensity=(night?16:21)*kick**2.35;
   if(g.cine&&g.cine.p<.041){
    const fromThem=g.cine.mine===false;
    (fromThem?foe:me)?.muzzle?.getWorldPosition(flash.position);
    flash.intensity=24*(1-g.cine.p/.041)**2;
   }
  }
 }
 return {load,step};
}
// All moving sky layers stay behind geometry. Neither camera projection nor
// pointer coordinates are modified by platform movement.
export function skyLayer(g,bg,quiet){
 const wet=rainOn(g),night=nightSky(g);
 const t=quiet?0:Math.floor((g.worldTime??g.t??0)*6)/6;
 const {gold,west,altitude}=solarTime(g.map,t);
 const focus=!quiet&&((g.showIntro&&!g.showFly)||g.cine||g.victory)?'near':'far';
 if(bg.dataset.focus!==focus)bg.dataset.focus=focus;
 if(!night&&bg.dataset.sun!==g.map+'-'+t){
  bg.dataset.sun=g.map+'-'+t;
  bg.style.setProperty('--sun-x',(36+24*west)+'%');
  bg.style.setProperty('--sun-y',(42-24*altitude)+'%');
  bg.style.setProperty('--gold',(.18+.81*gold)*(wet?.45:1));
 }
 const kind=[23,31].includes(g.map)?'orbit':night?'dark':wet?'wet':g.map===21?'hot':'day';
 if(bg.dataset.sky!==kind)bg.dataset.sky=kind;
 const motion=quiet?'paused':'running';
 if(bg.style.animationPlayState!==motion)bg.style.animationPlayState=motion;
}
