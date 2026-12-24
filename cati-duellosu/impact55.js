import * as T from './three.module.js';
import {batch,unlit} from './scenery.js';
import {waterLevel} from './cinelight55.js';

const V=T.Vector3,{sin,cos,PI,abs}=Math;
const fleets=[5,6,7,8,9,11,13,14,19,20,24,25,26,27,29,32,33];
function plate(){
 const b=batch(),n=13;
 for(let j=0;j<n;j++){
  const pt=(k,r,z)=>{
   const a=k*PI*2/n,v=r*(1+.21*cos(5*a));
   return [cos(a)*v,sin(a)*v*.56,z];
  };
  const a=pt(j,.122,.068),c=pt(j+1,.122,.068);
  b.tri(0x0b1018,[0,0,.056],a,c);
  b.quad(j%2?0x272739:0x3e3840,a,pt(j,.248,.022),pt(j+1,.248,.022),c);
  b.quad(j%3?0x543f38:0x9c7255,pt(j,.248,.022),pt(j,.34,.008),pt(j+1,.34,.008),pt(j+1,.248,.022));
  if(j%3===0)b.tri(0xc5d2d9,a,pt(j,.176,.167),c);
 }
 const mesh=b.mesh();mesh.name='torn-hull';return mesh;
}
// Sparse undo buffer. Never mutate shared templates or gameplay geometry.
// Even a chain reaction only moves hull vertices below the walking surface.
export function hullDamage(parent){
 const panels=[],dents=new Map(),source=plate(),ray=new T.Raycaster();
 const pending=[];
 function scar(far,x,blast=false){pending.push({far,x,blast})}
 function clear(far){
  const same=f=>far==null||f===far;
  for(const p of panels)if(same(p.userData.far))p.visible=false;
  for(let i=pending.length-1;i>=0;i--)if(same(pending[i].far))pending.splice(i,1);
  for(const [geo,item] of dents)if(same(item.far)){
   const {position:p,color:c}=geo.attributes;
   for(const [i,[x,y,z,r,g,b]] of item.before){
    p.setXYZ(i,x,y,z);c.setXYZ(i,r,g,b);
   }
   p.needsUpdate=c.needsUpdate=true;dents.delete(geo);
  }
 }
 function deform(geo,far,x,y,z,blast){
  const {position:p,color:c}=geo.attributes;
  if(!p||!c)return;
  if(!dents.has(geo))dents.set(geo,{far,before:new Map()});
  const {before}=dents.get(geo);
  const radius=blast?1.37:.75,dir=far?1:-1;
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
   if(v>-.057||abs(u-x)>radius)continue;
   const dist=Math.hypot(u-x,v-y,w-z)/radius;
   if(dist>=1)continue;
   const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
   if(!before.has(i))before.set(i,[u,v,w,r,g,b]);
   const f=1-dist*dist,d=f*(blast?.31:.136);
   p.setXYZ(i,u+d*.14*sin(v*13),v-d*.22,w-dir*d);
   const soot=1-f*(blast?.88:.58);
   c.setXYZ(i,r*soot,g*soot,b*soot);
  }
  p.needsUpdate=c.needsUpdate=true;
 }
 function update(group,map){
  if(!pending.length)return;
  if(!fleets.includes(map)){pending.length=0;return}
  group.updateMatrixWorld(true);
  for(const {far,x,blast} of pending.splice(0)){
   const deck=group.getObjectByName(far?'far-deck':'near-deck');
   const body=deck?.getObjectByName('structure')||deck?.children.at(-1);
   if(!body?.isMesh)continue;
   const dir=far?1:-1,base=far?-22:0;
   ray.set(new V(x,-.27,base+dir*5),new V(0,0,-dir));
   let hit=ray.intersectObject(body,false)[0];
   if(!hit){ray.ray.origin.y=-.134;hit=ray.intersectObject(body,false)[0]}
   if(!hit)continue;
   const {y,z}=hit.point;
   deform(body.geometry,far,x,y,z-base,blast);
   let panel=panels.find(m=>!m.visible);
   if(!panel&&panels.length<22){panel=source.clone();panels.push(panel);parent.add(panel)}
   if(!panel){panel=panels.shift();panels.push(panel)}
   panel.visible=true;panel.userData.far=far;
   panel.position.copy(hit.point);panel.position.z+=.009*dir;
   panel.scale.setScalar(blast?1.64:.88);
   panel.rotation.set(0,far?0:PI,x*.07);
  }
 }
 return {scar,clear,update};
}
export function seaSplash(parent){
 const crown=batch(),mist=batch(),wave=batch(),count=40;
 for(let i=0;i<count;i++){
  const a=i*2*PI/count,b=(i+1)*2*PI/count,h=.37+.56*(.5+.5*sin(i*17));
  const pt=(a,r,y)=>[r*cos(a),y,r*sin(a)];
  crown.tri(i%3?0xc7f6ff:0x66b7dc,pt(a,.43,0),pt(b,.43,0),pt(a,.91,h));
  crown.tri(0xd7ffff,pt(b,.43,0),pt(a,.43,0),pt(a,.91,h));
  const r=.77+.27*cos(2.36*i);
  const tip=new V(...pt(a,r,h+.42));
  mist.beam(0xe7ffff,tip,tip.clone().add(new V(.06*cos(a),.091,.06*sin(a))),.033);
  if(i%7)wave.quad(0xe1fcff,pt(a,1,0),pt(b,1,0),pt(b,1.07,0),pt(a,1.07,0));
 }
 const water=new T.Group(),rim=crown.mesh(unlit),drops=mist.mesh(unlit),ring=wave.mesh(unlit);
 water.name='entry-splash';water.add(rim,drops,ring);parent.add(water);
 return (g,who,quiet)=>{
  const t=g.worldTime??g.t??0,level=waterLevel(g.map,t),fall=Math.max(g.eFall||0,g.pFall||0);
  water.visible=!quiet&&level!=null&&fall>.86&&!g.victory;
  if(!water.visible)return;
  const u=(fall-.86)/.14,at=who.root.position;
  water.position.set(at.x,level+.12,at.z);
  const radius=.18+1.42*Math.sqrt(u),height=.08+1.24*sin(u*2.84);
  rim.scale.set(radius,height,radius);drops.scale.set(radius*1.2,height*1.14,radius*1.2);
  ring.scale.setScalar(.41+u*2.42);
 };
}
