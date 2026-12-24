import * as T from './three.module.js';
import {batch,unlit} from './scenery.js';
import {noise,flint,tip,rot} from './landscape65.js';
const {sin,cos,PI,max,min}=Math;
const palette={
 sandbag:[0xd6a767,0xefca8a,0xc98a42,0x9d632f],
 ice:[0xb9faff,0x73d7ff,0xf3ffff,0x78b5e3],
 metal:[0xffe192,0xff9611,0xfffaf0,0x98cfff],
 wood:[0xad6738,0x683823,0xf1be77,0xcc8741],
 concrete:[0x949697,0x6b6b69,0xdaddd4,0xc8ba9f],
 glass:[0x90ecfa,0xffffff,0x53acda,0xbeeeff]
};
export function collapsePile(key){
 const b=batch();
 if(key==='sandbag'){
  for(let j=0;j<3;j++)b.solid(flint,palette.sandbag[j],.147*(j-1),.02,.094*cos(9*j),.288,.108,.215);
  for(let j=0;j<28;j++)b.solid(flint,palette.sandbag[j%4],.318*cos(j*4.6),.019,.302*sin(j*3),.033,.019,.03);
  b.box(0x7a5c36,.086,.08,0,.286,.068,.279,.166);
 }else{
  for(let j=0;j<13;j++){
   const r=.032+.054*noise(j);
   b.solid(tip,palette.ice[j%4],.29*sin(j*4),.049,.213*cos(j*5),r,.159+noise(j+69)*.229,r*.63,rot(j*.38,0,j*.73));
  }
  b.solid(flint,0x5998bc,0,.033,0,.327,.066,.223);
 }
 return b.mesh();
}
// One strip of dynamic triangles per active impact. Recycle whole strips
// on chain reactions, keeping draw count independent of grain count.
export function chips75(parent){
 const n=96,pool=[];
 const add=()=>{
  const geo=new T.BufferGeometry();
  for(const kind of ['position','color'])geo.setAttribute(kind,new T.BufferAttribute(new Float32Array(n*9),3).setUsage(T.DynamicDrawUsage));
  const o=new T.Mesh(geo,unlit);o.visible=false;o.frustumCulled=false;
  parent.add(o);pool.push(o);return o;
 };
 let oldest=0;
 function launch(cell,type){
  const o=pool.find(m=>!m.visible)??(pool.length<6?add():pool[oldest++%6]);
  const c=o.geometry.attributes.color,col=new T.Color();
  for(let j=0;j<n;j++){
   col.setHex(palette[type][j%4]);
   for(let k=0;k<3;k++)c.setXYZ(j*3+k,col.r,col.g,col.b);
  }
  c.needsUpdate=true;
  o.name=type==='sandbag'?'sand-stream':type+'-spray';
  o.position.set(cell.x,0,cell.z+(cell.far?.2:-.2));
  o.visible=true;o.userData={far:cell.far,type,h:cell.y+.139,age:0};
 }
 function clear(far){
  for(const o of pool)if(far==null||far===o.userData.far)o.visible=false;
 }
 function step(dt,quiet,light){
  for(const o of pool)if(o.visible){
   const m=o.userData,a=o.geometry.attributes.position,age=m.age+=dt;
   const sand=m.type==='sandbag',wood=m.type==='wood',metal=m.type==='metal',ice=m.type==='ice';
   const life=sand?2.9:metal?.57:1.041,dir=m.far?1:-1;
   if(quiet||age>life){o.visible=false;continue}
   const count=light?n/2:n;
   o.geometry.setDrawRange(0,count*3);
   for(let j=0;j<count;j++){
    const side=j%2?1:-1,k=j*3;
    const lag=sand?.057:.029;
    const t=sand?(age+noise(j)*.85)%.85:age-lag*noise(j);
    const speed=noise(j+129);
    const y=m.h+(sand?.47:1.65+speed*2)*t-5.7*t*t;
    if(y<.022||t<0||sand&&t>age){
     for(let u=0;u<3;u++)a.setXYZ(k+u,0,0,0);
     continue;
    }
    const x=sand?side*(.252-t*(.191+.721*speed)):side*(.141+(.52+speed*2.05)*t);
    const z=dir*t*(.43+noise(j+61)*(sand?.47:2.19));
    const r=(sand?.013:metal?.008:wood?.015:ice?.038:.021)*(.6+noise(j+13))*min(1,(life-age)*5);
    const angle=metal?side*.7:j+16*t,L=(wood?6.7:metal?9.4:ice?2.81:1.312)*r;
    const c=cos(angle),s=sin(angle);
    a.setXYZ(k,x-r*c,y-r*s,z);
    a.setXYZ(k+1,x+r*c,y+r*s,z);
    a.setXYZ(k+2,x-s*L,y+c*L,z+r);
   }
   a.needsUpdate=true;
  }
 }
 return {launch,step,clear};
}
export function blast75(parent,fallback){
 const b=batch();
 for(let i=0;i<41;i++){
  const a=i*2.39996,r=.36+noise(i)*.68;
  const x=cos(a)*r,z=sin(a)*r,y=.26+noise(i+81)*.54;
  b.solid(tip,i%3?0xff6f16:0xffdd65,x,y,z,.19,.643+noise(i)*.822,.174,rot(.79*sin(a),0,-.79*cos(a)));
  b.solid(flint,0xffdf71,x*.77,y*.84,z*.77,.219,.382,.227);
 }
 b.solid(flint,0xfffaca,0,.583,0,.849,.973,.883);
 const bloom=b.mesh(unlit);
 bloom.name='fuel-flash';parent.add(bloom);
 const fire=new T.PointLight(0xff7b2c,0,5.7,1.73);
 if(!fallback){parent.add(fire);fire.position.y=1.29}
 return (age,active,light,fuel)=>{
  const u=age/.46;
  bloom.visible=active&&u<1;
  if(bloom.visible){
   const scale=Math.sqrt(max(0,u))*(1-u*u)*(fuel?2.67:1.95);
   bloom.scale.set(scale,scale*(1+.46*u),scale);
   bloom.rotation.y=.77*u;bloom.position.y=.83*u;
  }
  fire.intensity=active&&!light?max(0,1-u)*16+(fuel?1.31:0)*(.8+.2*cos(age*33)):0;
 };
}
