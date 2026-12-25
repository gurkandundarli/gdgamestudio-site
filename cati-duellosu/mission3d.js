import * as T from './three.module.js';
import {makeFighter} from './fighter.js';
import {missionModels} from './missionModels.js';

// The lens looks down -Z. Each local set has its own pitch and yaw about the
// referee's exact screen anchor. No inverse camera math is needed for taps.
export function missionStage(s){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1000,0,-600,.1,6000);
 camera.position.z=3000;
 scene.fog=new T.Fog(s.night?0x19234f:0x6d90b3,3290,4610);
 const key=new T.DirectionalLight(s.night?0xaccfff:0xffedd4,s.night?1.8:2.35);
 key.position.set(-5,8,4);
 const rim=new T.DirectionalLight(s.night?0xff8349:0x86dfff,2.2);
 rim.position.set(4,3,-6);
 scene.add(key,rim,new T.HemisphereLight(s.night?0x96baff:0xd4eeff,0x8a6386,s.night?1.2:1.74));
 const solid=new T.MeshLambertMaterial({flatShading:true});
 const unlit=new T.MeshBasicMaterial(),shadow=new T.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false});
 const shapes={
  box:new T.BoxGeometry(),round:new T.IcosahedronGeometry(.56,0),
  drum:new T.CylinderGeometry(.5,.5,1,12),taper:new T.CylinderGeometry(.39,.5,1,8),
  light:new T.BoxGeometry(),shade:new T.CylinderGeometry(.5,.5,1,16)
 };
 const pools=[],colors=new Map();
 const local=new T.Object3D(),world=new T.Matrix4(),stack=Array.from({length:12},()=>new T.Matrix4());
 let level=0;
 function transform(x,y,z,w,h,d,rx,ry,rz){
  // Most batched parts are axis-aligned inside a rotating parent. Skip
  // Euler/quaternion conversion and compose their exact scale and offset.
  if(!rx&&!ry&&!rz)local.matrix.makeScale(w,h,d).setPosition(x,y,z);
  else{
   local.position.set(x,y,z);local.scale.set(w,h,d);
   local.rotation.set(rx,ry,rz,'XYZ');local.updateMatrix();
  }
  return world.multiplyMatrices(stack[level],local.matrix);
 }
 function push(x,y,z,rx=0,ry=0,rz=0,w=1,h=1,d=1){
  transform(x,y,z,w,h,d,rx,ry,rz);stack[++level].copy(world);
 }
 function pop(){level--}
 function pool(kind,size){
  const mesh=new T.InstancedMesh(shapes[kind],kind==='light'?unlit:kind==='shade'?shadow:solid,size);
  scene.add(mesh);mesh.frustumCulled=false;mesh.count=0;
  pools.push(mesh);
  const palette=new Uint32Array(size).fill(0xffffffff);
  return (color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   if(palette[mesh.count]!==color){
    palette[mesh.count]=color;mesh.userData.recolor=true;
    if(!colors.has(color))colors.set(color,new T.Color(color));
    mesh.setColorAt(mesh.count,colors.get(color));
   }
   mesh.setMatrixAt(mesh.count++,transform(x,y,z,w,h,d,rx,ry,rz));
  };
 }
 const parts={push,pop};
 // Static architecture is uploaded once. Only animated batches are rewritten.
 function batch(dynamic){
  const start=pools.length;
  for(const [name,n] of Object.entries(dynamic?{box:720,light:200,round:410,drum:140,taper:250,shade:40}:
   {box:1260,light:450,round:80,drum:96,taper:40,shade:8}))parts[name]=pool(name,n);
  const meshes=pools.slice(start);
  if(dynamic)for(const m of meshes)m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return meshes;
 }
 let round=-1;
 const scenery=batch(false),fixed={...parts},actors=batch(true);
 const models=missionModels(parts),sets=missionModels(fixed);
 const heroes=[];
 function buildHero(p,i,seat){
  const hero=makeFighter(i!==seat,p.skin||0,p.weapon||0,p.paint||0,{...p,name:p.tag||p.name});
  hero.root.visible=false;heroes[i]=hero;scene.add(hero.root);
 }
 function warm(s,seat){
  // Prepare the hidden opponent on the next countdown frame so that
  // neither the first frame nor a live glint has to build two full rigs.
  if(s.mode==='windows'&&heroes[seat]&&!heroes[1-seat])buildHero(s.players[1-seat],1-seat,seat);
 }
 function snipers(s,seat,time,wind,still,ratio){
  for(let i=0;i<2;i++){
   const cell=i===seat?s.self:s.glint;
   if(!heroes[i]){
    if(cell==null)continue;
    buildHero(s.players[i],i,seat);
   }
   const a=heroes[i];a.root.visible=cell!=null;
   if(cell==null)continue;
   a.root.position.set(cell%10*100+50,-Math.floor(cell/10)*120-108,0);
   a.root.scale.set(46*Math.min(1.18,ratio),48,45);
   a.root.rotation.y=Math.PI+(i===seat?-.36:.38);
   a.update(time*.001,.28,0,0,0,0,0,'body',1,{wind,reduced:still});
  }
 }
 function update(s,params){
  if(round!==s.round){
   round=s.round;scenery.forEach(m=>m.count=0);
   sets.build(s);upload(scenery);
  }
  actors.forEach(m=>m.count=0);
  models.animate(s,params);upload(actors);
  if(s.mode==='windows')snipers(s,params.seat,params.clock,params.wind,params.still,params.ratio);
 }
 function upload(list){
  for(const m of list){
   m.visible=m.count>0;
   if(!m.count)continue;
   if(m.count>m.instanceMatrix.count)throw Error('Mission scene capacity exceeded');
   updateRange(m.instanceMatrix,m.count*16);
   // Positions move continuously. Colors only change on an actual
   // wardrobe/target change, not on every clock tick.
   if(m.userData.recolor){
    updateRange(m.instanceColor,m.count*3);m.userData.recolor=false;
   }
  }
 }
 function updateRange(attr,n){
  attr.clearUpdateRanges();attr.addUpdateRange(0,n);attr.needsUpdate=true;
 }
 function dispose(){
  heroes.forEach(a=>a.dispose());pools.forEach(p=>p.dispose());
  Object.values(shapes).forEach(g=>g.dispose());solid.dispose();unlit.dispose();shadow.dispose();scene.clear();
 }
 return {scene,camera,update,warm,dispose};
}
export function mission3d(s){
 if(!globalThis.WebGL2RenderingContext||globalThis.navigator?.deviceMemory<=1)return;
 const canvas=document.createElement('canvas');
 let renderer,stage;
 function dispose(){
  stage?.dispose();stage=null;
  renderer?.dispose();renderer?.forceContextLoss();renderer=null;
 }
 try{
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return;
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  stage=missionStage(s);
  return {dispose,warm:stage.warm,draw(state,p,w,h){
   if(gl.isContextLost())throw Error('Mission context lost');
   const resolution=Math.min(1,Math.sqrt(1450000/(w*h)));
   const width=Math.ceil(w*resolution),height=Math.ceil(h*resolution);
   if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
   stage.update(state,p);renderer.render(stage.scene,stage.camera);
   return canvas;
  }};
 }catch{dispose()}
}
