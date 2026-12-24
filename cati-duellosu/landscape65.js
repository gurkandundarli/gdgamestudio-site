import * as T from './three.module.js';
import {weaveMaterial} from './surface55.js';
export const sides=[-1,1],V=T.Vector3,pi=Math.PI;
export const {euclideanModulo:mod,smoothstep:smooth}=T.MathUtils;
export const ink=0x202a3b,rubber=0x10131b,steel=0x61718a,silver=0xc6d7e4,
 white=0xfaf7e9,red=0xe62a32,blue=0x1367bd,cyan=0x58f3ff,gold=0xffad38;
export const flint=new T.IcosahedronGeometry(1),ball=new T.IcosahedronGeometry(1,1),
 tube=new T.CylinderGeometry(1,1,1,12),tip=new T.ConeGeometry(1,1,9);
export const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
export const front=rot(pi/2,0,0),along=rot(0,0,pi/2);
export const noise=i=>mod(Math.sin(72.68*i+1.31)*25318.629,1);
export const lost=(g,far)=>smooth((far?g.eFall:g.pFall)||0,.04,.98);
export const won=(g,far)=>lost(g,!far)*smooth(g.victory||0,.05,.92);
export const broken=(g,far)=>(far?g.enemyCrates:g.crates)&(g.boxes??3);
export function node(parent,name,x=0,y=0,z=0){
 const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
}
export function put(parent,b,name,m){
 const o=b.mesh(m);o.name=name;parent.add(o);return o;
}
export function beam(b,c,a,d,r){b.beam(c,new V(...a),new V(...d),r)}
export function rod(b,c,a,d,r,geometry=tube){
 const v=new V(...d).sub(new V(...a)),n=v.length();
 b.solid(geometry,c,(a[0]+d[0])/2,(a[1]+d[1])/2,(a[2]+d[2])/2,r,n,r,new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
}
function surface(metalness,roughness,tile){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness,flatShading:true});
 if(tile)weaveMaterial(m,tile);
 return m;
}
export const alloy=surface(.65,.27,'alloy'),paint=surface(.32,.23),leather=surface(.06,.59,'leather'),
 visor=surface(.69,.11),masonry=surface(.03,.87,'concrete');
export const screen=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide,metalness:.34,roughness:.14});

// A soft opacity falloff sampled by all dust, mist and spray batches.
let haze;
function mistMaterial(){
 if(haze)return haze;
 const n=32,pixels=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
  pixels.set([255,255,255,Math.round(145*Math.max(0,1-x*x-y*y)**2)],i*4);
 }
 const tex=new T.DataTexture(pixels,n,n);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return haze=new T.MeshBasicMaterial({map:tex,vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide});
}
// One draw per effect. Particle state is a pure function of replay time.
export function drift({batch,low,animate,unlit},parent,name,colors,n,fn,soft=false){
 if(soft&&low)return;
 const b=batch(),uv=[];
 n=low?Math.ceil(n*.46):n;
 for(let i=0;i<n;i++){
  const zero=[0,0,0];
  b.quad(colors[i%colors.length],zero,zero,zero,zero);
  if(soft)uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
 }
 const o=put(parent,b,name,soft?mistMaterial():unlit);
 if(soft)o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 o.frustumCulled=false;
 const attr=o.geometry.attributes.position;attr.setUsage(T.DynamicDrawUsage);
 let k;
 function mark(x,y,z,w,h,skew=0){
  attr.setXYZ(k++,x-w-skew,y-h,z);attr.setXYZ(k++,x+w-skew,y-h,z);
  attr.setXYZ(k++,x+w+skew,y+h,z);attr.setXYZ(k++,x-w-skew,y-h,z);
  attr.setXYZ(k++,x+w+skew,y+h,z);attr.setXYZ(k++,x-w+skew,y+h,z);
 }
 animate.push((t,g)=>{
  k=0;
  for(let i=0;i<n;i++)fn(mark,i,t,g);
  attr.needsUpdate=true;
 });
 return o;
}
export function repeat({world,animate},b,name,spacing,n,speed,z,m){
 const src=b.mesh(m);src.name=name;
 for(let i=0;i<n;i++){
  const o=src.clone();world.add(o);
  animate.push(t=>o.position.set(mod(i*spacing-speed*t,n*spacing)-n*spacing*.5,0,z));
 }
}
