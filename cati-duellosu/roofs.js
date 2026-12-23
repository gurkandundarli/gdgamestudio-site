import * as T from './three.module.js';
import {batch,buildSet,themes,unlit} from './scenery.js';
import {motorSound,sound} from './audio.js';
import {makeFighter} from './fighter.js';
import {SoftwareRenderer} from './software.js';
const V=T.Vector3, mix=T.MathUtils.lerp, pi=Math.PI, clamp=T.MathUtils.clamp;
export const DIST=22, STEP=.47, PITCH=.6, WALL=1.20;
const dark=0x253e5d,steel=0x97adbe,amber=0xffac0c;
function barricades(scene,theme){
 const blocks=[],templates=new Map();
 for(const far of [false,true])for(let panel=-2;panel<=2;panel++){
  const x=panel*2.32, z=far?-DIST+WALL:-WALL;
  const rows=panel%2===0?3:2;
  for(let i=-1;i<=1;i++)for(let j=0;j<rows;j++){
   const cap=j===rows-1, foot=j===0,key=[cap,foot,i,far].join();
   let mesh=templates.get(key);
   if(!mesh){
    const b=batch(),box=b.box,c=far?0xf46a39:0x1398a8;
    const light=new T.Color(theme.fill).multiplyScalar([.99,.89,1][i+1]).getHex();
    box(light,0,0,0,.594,.465,.34);
    box(theme.frame,0,-.211,.172,.588,.04,.024);
    if(foot){
     box(theme.frame,0,-.135,0,.597,.2,.52);box(steel,0,-.028,0,.597,.06,.433);
    }
    if(i!==0)box(0x9babb6,i*.262,0,0,.063,.46,.369);
    if(cap){
     box(dark,0,.181,0,.596,.109,.405);
     box(theme.trim,0,.224,0,.599,.036,.424);
     for(let k=-1;k<=1;k++)box(theme.trim,k*.17,.164,.207,.087,.086,.016,-.52);
     box(c,0,-.055,.174,.59,.10,.015);
     if(i!==0)box(0x596f81,i*.26,-.044,.19,.072,.348,.03);
    }
    if(!foot){
     for(let k of [-1,1])box(0x596e7b,k*.205,.037,.175,.025,.025,.015,pi*.25);
    }
    if(foot)box(theme.line,.01,-.218,-.076,.599,.016,.79);
    box(theme.frame,0,-.21,-.17,.591,.042,.031);
    mesh=b.mesh();mesh.castShadow=true;templates.set(key,mesh);
   }
   let obj=mesh.clone();obj.position.set(x+i*PITCH,(j+.5)*STEP,z);
   blocks.push({far,panel,i,j,obj,x:obj.position.x,y:obj.position.y,z});scene.add(obj);
  }
 }
 return blocks;
}
function shade(scene,p){
 const b=batch();
 b.solid(new T.CylinderGeometry(1,1,.005,14),new T.Color(p.deck).multiplyScalar(.48).getHex(),.18,.015,-.053,.65,1,.345);
 b.solid(new T.CylinderGeometry(1,1,.005,14),new T.Color(p.deck).multiplyScalar(.29).getHex(),.03,.019,.02,.438,1,.263);
 let obj=b.mesh(unlit);scene.add(obj);return obj;
}
// All replay transforms depend on playback progress, independent of frame rate.
// The projectile uses local +Z, with the camera orbiting its actual flight path.
function finishingShot(scene){
 const stage=new T.Group(),projectile=new T.Group(),spin=new T.Group(),flash=new T.Group();
 stage.add(projectile,flash);projectile.add(spin);scene.add(stage);stage.visible=false;
 const skin=batch(),glint=batch(),turn=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2);
 function band(c,z,length,front,rear=front,b=skin){
  const shape=new T.CylinderGeometry(front,rear,length,16);
  b.solid(shape,c,0,0,z,1,1,1,turn);shape.dispose();
 }
 band(0xf99034,-.016,.079,.022);
 band(0xffbe54,.031,.017,.018,.022);
 band(0xfb7523,.05,.021,.009,.018);
 band(0xffd473,.064,.008,.002,.009);
 band(0xa8441a,-.059,.007,.022,.019);
 band(0xfdd58c,-.065,.007,.022);
 band(0xffd475,-.015,.008,.0224);
 band(0xffeb92,-.069,.003,.017,.017,glint);
 band(0xfff6dd,-.072,.004,.009,.009,glint);
 for(let i=0;i<8;i++){
  const a=i*pi/4;
  skin.box(i%2?0xffe7a0:0xdc691f,.0216*Math.cos(a),.0216*Math.sin(a),.002,.0014,.004,.041,a);
  glint.beam(i%2?0xff9e27:0xffd947,new V(.017*Math.cos(a),.017*Math.sin(a),-.065),
   new V(.026*Math.cos(a),.026*Math.sin(a),-.22-i*.022),i%2?.00088:.0016);
 }
 band(0xffe18c,-.315,.49,.007,.0001,glint);
 band(0xffffe0,-.184,.226,.013,.001,glint);
 spin.add(skin.mesh(),glint.mesh(unlit));
 const stars=batch();
 for(let k=0;k<24;k++){
  const a=pi*k/12,r=.12+.18*(.5+.5*Math.cos(k*37)),dx=Math.cos(a),dy=Math.sin(a),dz=.36*Math.sin(k*2.7);
  stars.beam(k%2?0xffbf41:0xfff3b9,new V(dx*r*.56,dy*r*.56,dz*r*.56),new V(dx*r,dy*r,dz*r),k%2?.009:.005);
 }
 const sparks=stars.mesh(unlit);
 const ring=new T.Mesh(new T.TorusGeometry(.229,.0056,4,40),new T.MeshBasicMaterial({color:0xffdd7e}));
 flash.add(sparks,ring);
 const origin=new V(),end=new V(),point=new V(),look=new V(),direction=new V(),side=new V(),forward=new V(0,0,1);
 const smooth=(x,min,max)=>T.MathUtils.smoothstep(x,min,max);
 function move(camera,g){
  const shot=g.cine;
  stage.visible=!!shot&&shot.z<-10&&Number.isFinite(shot.p);
  if(!stage.visible)return false;
  const p=clamp(shot.p,0,1),u=Math.min(1,p/.72),post=clamp((p-.72)/.28,0,1);
  const k=u+.22*u*(1-u),portrait=camera.aspect<1;
  origin.set((g.px||0)*.27,1.98,-1.61);end.set(shot.x,shot.y,shot.z);
  direction.subVectors(end,origin).normalize();
  side.set(-direction.z,0,direction.x).normalize();
  point.lerpVectors(origin,end,k);point.y+=.29*k*(1-k);
  projectile.visible=p<.72;
  projectile.position.copy(point);
  projectile.quaternion.setFromUnitVectors(forward,direction);
  spin.rotation.z=38*u;
  // Tight side track, then a sweep behind the bullet. Lift over the parapet
  // before turning parallel to the roof to keep the target in shot on impact.
  const turn=smooth(u,.07,.83),pull=smooth(u,.66,1),reveal=smooth(u,.925,1);
  const sign=g.ex>0?-1:1,angle=mix(1.26,.21,turn);
  const radius=(.487+.111*Math.cos(2*pi*u))*(portrait?Math.min(2.5,1/camera.aspect):1);
  camera.position.copy(point).addScaledVector(side,sign*radius*Math.sin(angle)).addScaledVector(direction,-radius*Math.cos(angle));
  camera.position.y+=radius*(.17+.24*Math.cos(pi*(u+.06)));
  look.copy(point).addScaledVector(direction,.033+.185*smooth(u,.51,.96));
  const fall=g.eFall||0,focusY=mix(shot.y,1-.44*(g.ec||0),.47);
  camera.position.x=mix(camera.position.x,(g.ex||0)+sign*(2.15+(portrait?2.12:.56)*post),pull);
  camera.position.y=mix(camera.position.y,Math.max(2.16,shot.y+.69),pull);
  camera.position.z=mix(camera.position.z,point.z+.591-.679*smooth(u,.84,1)-.249*post,pull);
  camera.position.y=mix(camera.position.y,focusY+.423+.54*post,reveal);
  look.x=mix(look.x,g.ex||0,pull);
  look.z=mix(look.z,point.z-Math.min(.434,(point.z-shot.z)*.43)-.871*fall,pull);
  look.y=mix(look.y,mix(focusY,.337,fall),pull);
  camera.fov=mix(34,portrait?59:49,pull)+Math.sin(post*pi)*4;
  camera.lookAt(look);
  camera.rotateZ(sign*(.114*Math.cos(pi*1.92*u)*(1-pull)+Math.sin(post*17)*.047*Math.exp(-4*post)));
  flash.visible=p>=.72&&post<.8;
  if(flash.visible){
   flash.position.copy(end);flash.position.z+=.143;
   flash.quaternion.copy(camera.quaternion);
   const q=post/.8;
   sparks.scale.setScalar(.56+3.2*Math.sqrt(q));
   sparks.scale.z*=.74;
   sparks.rotation.z=q*.14;
   sparks.visible=q<.89;
   ring.scale.setScalar(.782+2.95*Math.sqrt(q));ring.visible=q<.52;
  }
  return true;
 }
 return {move};
}
// Eight adjoining wedges exactly fill one slab before separation. Different
// fracture centres on the top, middle and bottom layers break up the silhouette.
function fractures(){
 const layers=[];
 for(let j=0;j<3;j++){
  const centre=[.071*Math.sin(j*6.7+1),.049*Math.cos(j*2.3)];
  const edges=[[-.296,-.232],[-.118+j*.073,-.232],[.296,-.232],[.296,.074-j*.056],
    [.296,.232],[.085-j*.091,.232],[-.296,.232],[-.296,-.071+j*.043]];
  layers[j]=edges.map(([x,y],i)=>{
   const [nx,ny]=edges[(i+1)%8],cx=(centre[0]+x+nx)/3,cy=(centre[1]+y+ny)/3;
   const outline=new T.Shape();
   outline.moveTo(centre[0]-cx,centre[1]-cy);
   outline.lineTo(x-cx,y-cy);outline.lineTo(nx-cx,ny-cy);outline.closePath();
   const geometry=new T.ExtrudeGeometry(outline,{depth:.298,bevelEnabled:false});
   geometry.translate(0,0,-.149);
   return {geometry,cx,cy};
  });
 }
 return layers;
}
function breakage(scene){
 const layers=fractures(),chip=new T.TetrahedronGeometry(1,0),pieces=[];
 const paints=[0xacb3b7,0xcac8c1,0x8295ab,0x4e657d,amber].map(color=>new T.MeshLambertMaterial({color}));
 const cracks=[-1,1,0].map(dir=>{
  const b=batch(),ink=0x30394c;
  const point=(x,y)=>new V(dir?x*dir:y,dir?y:x*.78,.192);
  for(const points of [
   [[.295,.044],[.212,.017],[.172,.067],[.125,.038],[.019,.104]],
   [[.212,.017],[.134,-.091],[.083,-.093],[.041,-.146]],
   [[.296,-.012],[.221,-.067],[.156,-.126]]
  ])for(let k=1;k<points.length;k++)b.beam(ink,point(...points[k-1]),point(...points[k]),.018-k*.002);
  return b.mesh();
 });
 function crack(blocks,b){
  for(const n of blocks){
   if(!n.obj.visible||n.far!==b.far||n.panel!==b.panel)continue;
   if(n.j===b.j&&Math.abs(n.i-b.i)===1||n.i===b.i&&n.j===b.j-1){
    const index=n.i===b.i?2:n.i>b.i?0:1;
    if(!n.obj.children.some(m=>m.geometry===cracks[index].geometry))n.obj.add(cracks[index].clone());
   }
  }
 }
 function clear(far){
  for(let i=pieces.length-1;i>=0;i--){
   if(far!==undefined&&pieces[i].far!==far)continue;
   scene.remove(pieces[i].obj);pieces.splice(i,1);
  }
 }
 function fling(b,geometry,index,x,y,size,above){
  const obj=new T.Mesh(geometry,paints[index]);
  obj.position.set(b.x+x,b.y+y,b.z);obj.scale.setScalar(size);
  const small=geometry===chip;
  obj.castShadow=!small;
  const speed=(above?.49:1)*(small?1.72:1);
  const velocity=new V((x*4+Math.random()*1.54-.77)*speed,
   (above?.095:1.15)+(.22+Math.random()*2.1+y*3)*speed,
   (.551+Math.random()*1.46)*(Math.random()<.77?1:-1)*(b.far?-1:1)*speed);
  const spin=new V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(14*speed);
  const life=(small?.87:1.76)+Math.random()*.423;
  pieces.push({obj,velocity,spin,life,size,asleep:false,small,far:b.far});
  scene.add(obj);
 }
 function hit(blocks,b,animate=true){
  if(!b)return;
  for(const slab of blocks){
   if(!slab.obj.visible||slab.far!==b.far||slab.panel!==b.panel||slab.i!==b.i||slab.j<b.j)continue;
   slab.obj.visible=false;
   crack(blocks,slab);
   if(!animate)continue;
   for(const [i,{geometry,cx,cy}] of layers[slab.j].entries()){
    const cap=slab.j===(slab.panel%2===0?2:1);
    const index=cap&&cy>.14?4:slab.j===0&&cy<0?3:i%3;
    fling(slab,geometry,index,cx,cy,.947,slab.j>b.j);
   }
   for(let i=0;i<7;i++)fling(slab,chip,i%5,Math.random()*.45-.225,Math.random()*.351-.176,.027+Math.random()*.046,slab.j>b.j);
  }
 }
 const vertex=new V();
 function update(dt,moving){
  for(let i=pieces.length-1;i>=0;i--){
   const s=pieces[i],{obj,velocity:v,spin}=s,p=obj.position;
   s.life-=dt;
   if(s.life<=0||p.y<-8){scene.remove(obj);pieces.splice(i,1);continue}
   if(s.life<.364)obj.scale.setScalar(s.size*T.MathUtils.smoothstep(s.life,0,.364));
   if(s.asleep)continue;
   // Semi-implicit integration with short substeps prevents tunnelling at 15fps.
   const steps=Math.max(1,Math.ceil(dt*95)),h=dt/steps;
   for(let n=0;n<steps;n++){
    v.y-=h*11.8;p.addScaledVector(v,h);
    obj.rotation.x+=h*spin.x;obj.rotation.y+=h*spin.y;obj.rotation.z+=h*spin.z;
    const local=s.far?-DIST-p.z:p.z;
    const inside=moving?Math.abs(local)<=2.08:local>=-1.86&&local<=4.94;
    if(!inside||Math.abs(p.x)>(moving?6.5:7)||p.y>.452||p.y<-.51)continue;
    // Find the current support point, so shards land on a corner or an edge.
    let floor=.01;
    const a=obj.geometry.attributes.position;
    for(let k=0;k<a.count;k++)floor=Math.max(floor,.01-vertex.fromBufferAttribute(a,k).applyQuaternion(obj.quaternion).y*obj.scale.y);
    if(p.y>floor)continue;
    p.y=floor;
    if(v.y>0)continue;
    v.y*=-.348;v.x*=.68;v.z*=.68;spin.multiplyScalar(.52);
    if(v.y<.25&&v.lengthSq()<.295){s.asleep=true;break}
   }
  }
 }
 function tint(p){
  paints[0].color.setHex(p.fill).multiplyScalar(.74);
  paints[1].color.setHex(p.fill);
  paints[3].color.setHex(p.frame);
  paints[4].color.setHex(p.trim);
 }
 return {hit,clear,crack,update,tint};
}
// The four fuses are independent of the rebuildable wall. Replaying a
// reconnect snapshot silently starts with the same fuses already missing.
function powerBoxes(scene){
 const cabinet=batch(),mark=batch(),post=batch(),blast=batch(),core=batch();
 post.box(0x273451,0,.151,0,.124,.302,.109);
 post.box(steel,0,.048,0,.367,.096,.281);
 cabinet.box(0x222839,0,0,0,.439,.679,.298);
 cabinet.box(0xeb3621,0,0,.127,.423,.641,.059);
 for(const s of [-1,1]){
  cabinet.box(0xffbd25,0,s*.289,.146,.414,.059,.036);
  cabinet.box(0x303452,0,s*.241,.157,.411,.039,.017);
  cabinet.box(0x842225,s*.186,0,.158,.034,.455,.024);
  for(const d of [-1,1])cabinet.box(steel,s*.166,d*.294,.173,.035,.034,.019);
 }
 mark.tri(0xfff663,[-.127,-.034,.171],[.051,-.012,.171],[.052,.207,.171]);
 mark.tri(0xfff663,[-.061,-.202,.171],[.131,.045,.171],[-.057,.037,.171]);
 for(let j=0;j<29;j++){
  const a=pi*2*j/29,r=.35+.51*(1+Math.cos(7.102*j));
  const point=new V(Math.cos(a)*r,Math.sin(a)*r,.6*Math.sin(3.51*j));
  blast.beam(j%3?0xffcb2a:0xfff3c9,point,point.clone().multiplyScalar(.53+.31*Math.sin(5*j)),.019+.009*Math.sin(3*j));
 }
 const gem=new T.IcosahedronGeometry(1,0);
 core.solid(gem,0xfffcac,0,0,0,.457,.436,.426);
 for(let n=0;n<7;n++)core.solid(gem,0xff7928,.348*Math.cos(4*n),.364*Math.sin(4*n),-.05,.258,.249,.274);
 gem.dispose();
 const box=cabinet.mesh();box.add(mark.mesh(unlit));box.castShadow=true;
 const stem=post.mesh(),rays=blast.mesh(unlit),fire=core.mesh(unlit);
 const boxes=[];
 for(const far of [false,true])for(const sign of [-1,1]){
  const x=sign*3.48,z=far?-DIST+WALL:-WALL;
  const unit=box.clone(),base=stem.clone(),sparks=rays.clone(),flash=fire.clone();
  base.position.set(x,0,z);
  unit.position.set(x,.64,z);
  sparks.position.set(x,.64,z+.188);flash.position.copy(sparks.position);
  scene.add(base,unit,sparks,flash);
  boxes.push({far,bit:sign<0?1:2,unit,sparks,flash});
 }
 function reset(g){
  for(const b of boxes){
   b.missing=((b.far?g?.enemyCrates:g?.crates)||0)&b.bit;
   b.unit.visible=!b.missing;
   b.sparks.visible=b.flash.visible=false;b.age=1;
  }
 }
 function update(g,dt){
  for(const b of boxes){
   const absent=(b.far?g.enemyCrates:g.crates)&b.bit;
   if(absent&&!b.missing){
    b.age=0;b.unit.visible=false;b.missing=absent;
    sound('crate');
   }
   if(b.age>=.51)continue;
   const p=b.age/.51;
   b.sparks.visible=p<.89;
   b.sparks.scale.setScalar(.239+1.42*Math.sqrt(p));
   b.sparks.position.y=.64+p*.638-p*p*1.16;
   b.sparks.rotation.z=p*.24;
   b.flash.visible=p<.57;
   b.flash.scale.setScalar(Math.max(.02,(1-p/.57)*(.919+1.53*Math.sin(p*4))));
   b.flash.rotation.z=p*.91;
   b.age+=Math.max(0,dt);
   if(b.age>=.51)b.flash.visible=b.sparks.visible=false;
  }
 }
 reset();
 return {reset,update};
}
export function createArena(target){
 const can=document.createElement('canvas');
 const gl=can.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false});
 let renderer;
 if(gl)try{renderer=new T.WebGLRenderer({canvas:can,context:gl,alpha:true,antialias:true});}catch{}
 const fallback=!renderer;
 if(fallback) renderer=new SoftwareRenderer();
 target.replaceChildren(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.08,108);
 const movie=finishingShot(scene),debris=breakage(scene),fuses=powerBoxes(scene);
 const ambient=new T.HemisphereLight(0xfffaff,0x92add0,1.77);
 const sunlight=new T.DirectionalLight(0xffebc5,2.1);
 const rim=new T.DirectionalLight(0x95e2ff,.71);
 rim.position.set(2,3,-6);
 sunlight.position.set(-14,20,-3);sunlight.target.position.set(0,0,-11);
 scene.add(ambient,sunlight,sunlight.target,rim);
 if(!fallback){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
  Object.assign(sunlight.shadow.camera,{left:-20,right:20,bottom:-18,top:18,near:1,far:58});
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.bias=-.00038;sunlight.shadow.normalBias=.025;
 }
 let currentMap,location,blocks=[],me,foe,decoy,meShadow,foeShadow,fakeShadow;
 function loadMap(map=0){
  if(!Number.isInteger(map)||!themes[map])map=0;
  if(currentMap===map)return;
  if(location){
   location.dispose();scene.remove(location.group);
  }
  currentMap=map;
  const theme=themes[map];
  ambient.color.setHex(theme.sky);sunlight.color.setHex(theme.sun);
  rim.color.setHex(theme.rim);rim.intensity=map===1?1.65:.71;
  location=buildSet(map,DIST);
  const old=blocks;
  blocks=barricades(location.group,theme);
  // An online reconnect may reapply the damage history before the first render.
  old.forEach((b,i)=>{blocks[i].obj.visible=b.obj.visible});
  debris.tint(theme);
  for(const b of old)if(!b.obj.visible)debris.crack(blocks,b);
  meShadow=shade(location.group,theme);foeShadow=shade(location.group,theme);
  fakeShadow=shade(location.group,theme);fakeShadow.visible=false;
  scene.add(location.group);
 }
 function dress(actor,enemy,skin=0,weapon=0,paint=0){
  if(actor&&actor.skin===skin&&actor.weapon===weapon&&actor.paint===paint)return actor;
  if(actor){scene.remove(actor.root);actor.dispose()}
  const next=makeFighter(enemy,skin,weapon,paint);
  scene.add(next.root);
  return Object.assign(next,{skin,weapon,paint});
 }
 loadMap();me=dress(null,false);foe=dress(null,true);
 let w,h,small,light=false,slow=0;
 function resize(width,height){
  w=width;h=height;small=Math.min(w,h);
  const ratio=light?Math.min(1,Math.sqrt(510000/(w*h))):fallback?Math.min(1.5,Math.sqrt(780000/(w*h))):Math.min(devicePixelRatio||1,2,Math.sqrt(2600000/(w*h)));
  renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false);
  renderer.domElement.style.cssText='display:block;width:100%;height:100%';
  camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 function reset(g){
  if(g){
   loadMap(g.map);
   me=dress(me,false,g.skin,g.weapon,g.paint);
   foe=dress(foe,true,g.enemySkin,g.enemyWeapon,g.enemyPaint);
  }
  rebuild();fuses.reset(g);
  if(decoy)decoy.root.visible=false;
  fakeShadow.visible=false;
 }
 function rebuild(far){
  for(const b of blocks){
   if(far!==undefined&&far!==b.far)continue;
   b.obj.visible=true;b.obj.clear();
  }
  debris.clear(far);
 }
 function impact(b,animate=true){
  debris.hit(blocks,b,animate);
 }
 function render(g,dt=0){
  const {px=0,ex=0,t=0,pc=0,ec=0,es=0,ps=0,zoom=0,shake=0,recoil=0}=g;
  // Keep aim responsive on software WebGL and thermally throttled phones.
  if(!light&&dt>0){
   slow=dt>.045?slow+1:Math.max(0,slow-2);
   if(slow>=10){
    light=true;
    if(!fallback){renderer.shadowMap.enabled=false;sunlight.castShadow=false}
    resize(w,h);
   }
  }
  loadMap(g.map);location.update(t);
  if(currentMap>=5&&dt>0&&g.phase!=='end')motorSound(currentMap,zoom);
  me=dress(me,false,g.skin,g.weapon,g.paint);
  foe=dress(foe,true,g.enemySkin,g.enemyWeapon,g.enemyPaint);
  me.root.position.set(px,0,0);foe.root.position.set(ex,0,-DIST);
  me.root.rotation.y=Math.atan2(px-ex,DIST);
  foe.root.rotation.y=pi+Math.atan2(px-ex,DIST);
  const flinch=Math.sin(pi*Math.min(1,(g.stun||0)/.32));
  foe.root.rotation.x=.13*flinch;foe.root.rotation.z=.055*flinch;
  me.root.visible=zoom<.43;
  const wound=clamp((g.injured||0)/.48,0,1);
  me.root.rotation.x=.113*Math.sin(pi*wound);
  me.root.rotation.z=-.062*Math.sin(pi*wound);
  if(me.root.visible)me.update(t,g.shelter?1:pc,ps,g.recoil,g.pFall,g.pAim,wound);
  foe.update(t+.7,ec,-es,g.eRecoil,g.eFall,g.eAim,clamp((g.stun||0)/.32,0,1));
  fakeShadow.visible=Number.isFinite(g.decoy)&&!g.cine;
  if(fakeShadow.visible){
   decoy=dress(decoy,true,g.enemySkin,g.enemyWeapon,g.enemyPaint);
   decoy.root.position.set(g.decoy,0,-DIST);
   decoy.root.rotation.y=pi+Math.atan2(px-g.decoy,DIST);
   decoy.update(t+.12,ec,0,0,0,g.eAim);
   fakeShadow.position.set(g.decoy,0,-DIST);
  }
  if(decoy)decoy.root.visible=fakeShadow.visible;
  const pf=g.pFall||0,ef=g.eFall||0;
  meShadow.position.set(px,0,.87*pf);foeShadow.position.set(ex,0,-DIST-.87*ef);
  meShadow.scale.set(1-pf*.32,1,1+pf*2);foeShadow.scale.set(1-ef*.32,1,1+ef*2);
  if(!movie.move(camera,g)){
   const portrait=w<h;
   const x=mix(portrait?px*1.13+.27:px*.91+.69,px*.27,zoom),y=mix(2.68,1.98,zoom);
   camera.position.set(x,y,mix(portrait?5.17:4.78,-1.61,zoom));
   const span=g.online?Math.max(6.55,11.85*small/w):Math.max(6.36,8.4*small/w);
   const fovScoped=2*Math.atan((span*h/small)/((DIST-1.61)*2))*180/pi;
   camera.fov=mix(portrait?54:48,fovScoped,zoom)-recoil*.16;
   const aim=new V(mix(px*.79,0,zoom)+shake*(Math.random()-.5),mix(1.04,1.1,zoom)+recoil*.24+shake*(Math.random()-.5),mix(-3.18,-DIST,zoom));
   camera.lookAt(aim);
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  debris.update(dt,currentMap>=5);fuses.update(g,dt);
  renderer.render(scene,camera);
 }
 const tmp=new V();
 function screen(x,y,z){
  const p=tmp.set(x,y,z).project(camera);
  return {x:(p.x+1)*w*.5,y:(1-p.y)*h*.5};
 }
 function toPlane(x,y,z){
  const ray=tmp.set(x/w*2-1,1-y/h*2,.5).unproject(camera).sub(camera.position);
  const k=(z-camera.position.z)/ray.z;
  return {x:camera.position.x+ray.x*k,y:camera.position.y+ray.y*k,z};
 }
 function blockAt(far,x,y){
  return blocks.find(b=>b.far===far&&b.obj.visible&&Math.abs(x-b.x)<=PITCH*.5&&Math.abs(y-b.y)<=STEP*.5);
 }
 return {resize,render,reset,rebuild,impact,screen,toPlane,blockAt,get me(){return me},get foe(){return foe},camera,fallback,canvas:renderer.domElement};
}
