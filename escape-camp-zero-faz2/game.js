'use strict';
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.06,110),canvas=document.createElement('canvas');
document.body.prepend(canvas);
const gl=canvas.getContext('webgl2',{antialias:true});
if(!gl){$('story').textContent='WebGL2 gerekli. Donanım hızlandırmalı Edge veya Chrome ile açın.';$('go').hidden=true;throw Error('WebGL2')}
const renderer=new T.WebGLRenderer({canvas,context:gl});
let seed=441,rand=()=>((seed=seed*16807%2147483647)/2147483647),quality=1;
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1920/innerWidth)*quality);renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize();
scene.background=new T.Color(0x849da4);scene.fog=new T.FogExp2(0x738a92,.044);
scene.add(new T.HemisphereLight(0xd6e7ff,0x94816d,1.65));
const sun=new T.DirectionalLight(0xffd9ad,2);sun.position.set(-9,9,-15);scene.add(sun);
const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,10,8),pine=new T.ConeGeometry(1,1,8),mats=new Map(),batches=new Map();
// Shared packed ORM maps. Height and pigment come from the same seeded strokes.
function surface(base,type,repeat=1){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,512,512);
 let brick=type==='brick',wood=type==='oak',soil=type==='earth',iron=type==='oxide';
 for(let i=0;i<42000;i++){
  g.fillStyle=rand()<.5?'#170e0b23':'#e7d0a919';
  g.fillRect(rand()*512,rand()*512,wood?rand()*76:rand()*6,rand()*3)
 }
 if(wood||brick)for(let y=0;y<512;y+=32){
  g.fillStyle=brick?'#91816a':'#251c17';g.fillRect(0,y,512,brick?3:2);
  for(let x=brick?-(y%64):rand()*500;x<512;x+=brick?128:512){
   g.fillRect(x,y,3,32);g.fillStyle='rgba(20,13,11,'+rand()*.28+')';g.fillRect(x+3,y+3,brick?125:230,29);
   if(wood){g.fillStyle='#382616';g.beginPath();g.ellipse(x+13,y+14,8,2,0,0,7);g.fill()}
   g.fillStyle=brick?'#91816a':'#251c17'
  }
 }
 if(type==='wool'){g.fillStyle='#e9dcc020';for(let i=-512;i<512;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.strokeStyle='#11171a44';g.stroke();g.fillRect(i,0,1,512)}}
 if(iron||soil)for(let i=0;i<1800;i++){
  g.fillStyle=iron?'#b557262a':'#221b1744';g.beginPath();g.ellipse(rand()*512,rand()*512,rand()*14,rand()*7,rand(),0,7);g.fill()
 }
 const pixels=g.getImageData(0,0,512,512).data,pack=new Uint8Array(512*512*4);
 for(let i=0;i<pixels.length;i+=4){let a=pixels[i];pack[i]=Math.min(255,145+a);pack[i+1]=soil?Math.min(245,35+a*1.4):iron?112+a*.6:205+rand()*45;pack[i+2]=iron?Math.max(0,250-a):0;pack[i+3]=255}
 let tex=new T.CanvasTexture(c),orm=new T.DataTexture(pack,512,512);orm.flipY=true;orm.minFilter=T.LinearMipmapLinearFilter;orm.magFilter=T.LinearFilter;orm.generateMipmaps=true;orm.needsUpdate=true;
 for(let t of [tex,orm]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4}
 tex.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({name:type,map:tex,bumpMap:tex,bumpScale:soil?.045:.016,roughnessMap:orm,metalnessMap:orm,aoMap:orm,metalness:iron?1:0})
}
const mud=surface('#615042','earth',64),planks=surface('#765640','oak'),brick=surface('#8c4d38','brick'),rust=surface('#454741','oxide'),coat=surface('#485854','wool'),felt=surface('#893f32','wool'),warm=new T.MeshBasicMaterial({color:0xffd18a}),wet=new T.MeshStandardMaterial({color:0x677575,roughness:.13});
const drum=new T.CylinderGeometry(.5,.5,1,16),rail=new T.CylinderGeometry(.5,.5,1,7),barrel=new T.LatheGeometry([[0,-.5],[.41,-.5],[.45,-.4],[.49,0],[.45,.4],[.41,.5],[0,.5]].map(([x,y])=>new T.Vector2(x,y)),18);
let zoneKey='core',regions=new Map(),blocks=[],rooms=[],tasks=[],detail=1,offset=0,completed=new Set(),nearTask;
function region(name,x,z,range,min=0){
 zoneKey=name;let node=new T.Group();regions.set(name,{x,z,range,min,node});scene.add(node)
}
region('core',0,0,Infinity);
function solid(x,z,w,d,high=true){blocks.push({x,z,w:w/2,h:d/2,high})}
function overlap(x,z,b,r){return Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.h+r}
function travel(dx,dz){
 for(let axis of ['x','z']){
 let prev=pos[axis];pos[axis]=T.MathUtils.clamp(prev+(axis==='x'?dx:dz),-200,200);
 for(let b of blocks)if(overlap(pos.x,pos.z,b,.27)){pos[axis]=prev;break}
 }
}

function photographed(material,key,tint){
 let load=s=>new T.TextureLoader().load(maps[key+'_'+s+'_1k.jpg']);
 material.color.set(tint);material.map=load('diff');material.map.colorSpace=T.SRGBColorSpace;
 material.normalMap=load('nor_gl');material.normalScale.set(.74,.74);material.roughnessMap=load('rough');material.bumpMap=material.aoMap=material.metalnessMap=null;
 for(let t of [material.map,material.normalMap,material.roughnessMap])t.anisotropy=4
}
photographed(planks,'weathered_planks',0xbb9778);photographed(brick,'worn_brick_wall',0xdaa784);


function group(x,y,z,parent=scene){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
function part(x,y,z,w,h,d,col,parent=null,geo=cube,rot=0){
 if(typeof col==='number'){if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col}));col=mats.get(col)}
 let o=parent?new T.Mesh(geo,col):new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rot;
 if(parent)parent.add(o);else{let key=zoneKey+geo.id+'-'+col.id;if(!batches.has(key))batches.set(key,{geo,col,node:regions.get(zoneKey).node,list:[]});o.updateMatrix();batches.get(key).list.push(o.matrix)}
 return o
}
// A folded sheet uses superellipsoid edges and shallow transverse creases.
function sewn(folds){
 const m=new T.SphereGeometry(1,14,9),p=m.attributes.position;
 const power=t=>Math.sign(t)*Math.pow(Math.abs(t),.28);
 for(let i=0;i<p.count;i++){
 let x=power(p.getX(i)),y=power(p.getY(i)),z=power(p.getZ(i));
 p.setXYZ(i,x,y+(folds?.105*Math.sin(x*16+z*2)+.052*Math.cos(z*23+x*3):.02*Math.sin(z*12))-Math.abs(z)**12*(folds?.7:.08),z)
 }
 m.computeVertexNormals();return m
}
const linen=sewn(false),quilt=sewn(true);
function needles(){
 const c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');
 function twig(x,y,len,a,depth){
 let u=x+Math.cos(a)*len,v=y+Math.sin(a)*len;
 g.strokeStyle=depth?'#344132':rand()<.6?'#3e5442':'#1e3933';g.lineWidth=depth?depth*1.7:1.4;
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 if(depth)for(let k=1;k<=11;k++)for(let sign of [-1,1])twig(x+(u-x)*k/12,y+(v-y)*k/12,len*(1.2-k/14)*.48,a+sign*(.75+rand()*.46),depth-1)
 }
 twig(128,255,221,-Math.PI/2,2);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map:t,alphaTest:.41,side:T.DoubleSide,roughness:1})
}
const fir=needles();
function crown(){
 let v=[],uv=[];
 for(let j=0;j<41;j++){
 let h=.23+.74*j/41,w=(1-h)*.31+.022,a=j*2.4,cs=Math.cos(a),sn=Math.sin(a);
 const P=(r,e,y)=>[r*cs-e*sn,y,r*sn+e*cs];
 let a0=P(-.02,-w*.45,h),a1=P(-.02,w*.45,h),a2=P(w,w*.5,h-.09),a3=P(w,-w*.5,h-.09);
 v.push(...a0,...a1,...a2,...a2,...a3,...a0);uv.push(0,0,1,0,1,1,1,1,0,1,0,0)
 }
 let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(v,3));m.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.computeVertexNormals();return m
}
const boughs=crown();
part(0,-.12,0,450,.24,450,mud);
const lit=new T.MeshStandardMaterial({color:0xc88a48,emissive:0xffbc73,emissiveIntensity:.55,transparent:true,opacity:.47});
function sign(x,y,z,word,s){
 let c=document.createElement('canvas');c.width=512;c.height=108;let g=c.getContext('2d');
 g.fillStyle='#273432';g.fillRect(0,0,512,108);g.strokeStyle='#cfb887';g.lineWidth=3;g.strokeRect(6,6,500,96);
 g.fillStyle='#efe1bc';g.font='bold 52px Georgia';g.textAlign='center';g.fillText(word,256,73,460);
 for(let i=0;i<390;i++){g.fillStyle='#16140e66';g.fillRect(rand()*512,rand()*108,rand()*15,1)}
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 let m=new T.Mesh(new T.PlaneGeometry(2.3,.485),new T.MeshStandardMaterial({map:tex}));m.rotation.y=-s*Math.PI/2;m.position.set(x,y,z);regions.get(zoneKey).node.add(m)
}
// Kitchen 1 only. World metres, existing collisions and task retained.
function cookhouse(){
 const node=regions.get('inside1').node;
 const lathe=(pts,n=24)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n);
 const enamel=new T.MeshStandardMaterial({color:0xf0dfb8,roughness:.35}),sea=new T.MeshStandardMaterial({color:0x275352,roughness:.47,metalness:.22}),tin=new T.MeshStandardMaterial({color:0x635748,roughness:.47,metalness:.48}),broth=new T.MeshStandardMaterial({color:0xb85415,roughness:.29});
 const bowl=lathe([[0,0],[.056,0],[.059,.013],[.089,.038],[.118,.092],[.119,.1],[.113,.1],[.083,.043],[.052,.018],[0,.018]]);
 const pot=lathe([[0,0],[.19,0],[.212,.021],[.226,.28],[.231,.296],[.221,.296],[.206,.027],[0,.027]],32);
 const rim=new T.TorusGeometry(1,.035,4,20).rotateX(Math.PI/2);
 const jar=lathe([[0,0],[.087,0],[.095,.027],[.096,.211],[.083,.23],[.063,.237],[.063,.27],[0,.27]],12);
 const sack=lathe([[0,0],[.18,0],[.22,.06],[.218,.29],[.175,.424],[.045,.5],[.082,.56],[0,.56]],14);
 const canvasBag=coat.clone();canvasBag.color.setHex(0xe0c18e);
 const ap=sack.attributes.position;
 for(let i=0;i<ap.count;i++){
  let x=ap.getX(i),y=ap.getY(i),z=ap.getZ(i),theta=Math.atan2(z,x);
  let fold=1+.068*Math.cos(theta*5+y*4)+.041*Math.sin(theta*7-y*8);
  ap.setXYZ(i,x*fold+y*y*.21,y*(1+.041*Math.sin(theta*3)),z*fold)
 }
 sack.computeVertexNormals();
 const shade=lathe([[.04,.21],[.07,.15],[.08,.09],[.19,.032],[.231,.01],[.23,0],[.223,.002],[.18,.028],[.066,.08],[.035,.2]]);
 const loop=new T.TorusGeometry(.061,.009,6,18);
 const box=(x,y,z,w,h,d,m)=>part(x,y,z,w,h,d,m);
 const obj=(x,y,z,g,m,r=1,h=r,d=r)=>part(x,y,z,r,h,d,m,null,g);
 function cups(x,y,z,n){
  for(let j=0;j<n;j++){
   obj(x,y+j*.029,z,bowl,enamel);obj(x,y+.099+j*.029,z,rim,sea,.117)
  }
 }
 function kettle(x,y,z,r){
  obj(x,y,z,pot,sea,r);obj(x,y+.296*r,z,rim,enamel,.229*r);
  obj(x,y+.267*r,z,drum,broth,.438*r,.005,.438*r);
  for(let s of [-1,1])obj(x+.245*r*s,y+.217*r,z,loop,tin,r);
  part(x+.087*r,y+.385*r,z,.023*r,.375*r,.023*r,planks,null,rail,-.46);
 }
 function pantry(x,y,z,j){
  let r=.84+.085*(j%4);
  obj(x,y,z,jar,j%3===1?enamel:sea,r);
  obj(x,y+.28*r,z,drum,tin,.159*r,.035,.159*r);
  obj(x,y+.127*r,z,drum,0xc5aa7c,.195*r,.063,.195*r);
 }
 // Narrow green glazed dado with staggered joints.
 const tile=new T.MeshStandardMaterial({color:0x46726c,roughness:.37});
 for(let j=0;j<8;j++)for(let i=0;i<20;i++){
  box(14.878,.977+j*.122,3.23+i*.203+(j%2)*.101,.045,.118,.199,tile);
  box(8.56+i*.174,.974+j*.122,12.877,.17,.118,.045,tile)
 }
 for(let h of [.91,1.91]){
  box(14.82,h,5.21,.12,.052,4.28,sea);box(10.23,h,12.82,3.59,.052,.12,sea)
 }
 // Facing the brick preparation bay.
 for(let j=0;j<6;j++)box(12.97+j*.272,.964,5,.266,.091,3.4,planks);
 for(let x of [12.96,14.37])for(let z of [3.44,6.56])box(x,.48,z,.11,.91,.11,sea);
 box(12.92,.834,5,.105,.17,3.35,sea);box(13.66,.28,5,1.45,.064,3.19,planks);
 for(let j=0;j<4;j++)obj(13.37,.315,3.98+j*.59,sack,canvasBag,.94,.82+.09*j,.92);
 kettle(13.35,1.011,4.17,1.22);cups(13.04,1.011,5.03,5);cups(13.34,1.011,5.11,3);
 box(13.31,1.032,5.92,.66,.043,.93,planks);
 for(let j=0;j<4;j++)pantry(14.14,1.011,5.4+j*.315,j);
 box(14.56,1.999,5,.61,.068,3.38,planks);
 for(let j=0;j<6;j++)pantry(14.44,2.034,3.62+j*.304,j);
 const pan=drum.clone().rotateZ(Math.PI/2);
 for(let j=0;j<3;j++){
  const z=5.53+j*.392;
  obj(14.34,1.56,z,pan,tin,.077,.314,.314);
  box(14.34,1.79,z,.03,.317,.041,tin)
 }
 // Store on the other side of the centre post.
 for(let z of [7.81,9.42,10.99])for(let x of [13.04,14.65])box(x,1.29,z,.096,2.5,.1,planks);
 for(let y of [.18,.856,1.51,2.17]){
  box(13.86,y,9.4,1.73,.072,3.4,planks);box(12.98,y,9.4,.069,.102,3.4,sea);
  if(y<1)for(let j=0;j<5;j++)obj(13.36,y+.036,8.14+j*.596,sack,canvasBag,1+.06*Math.sin(j*7),.88+.16*Math.cos(j*7+y*4),.96);
  else for(let j=0;j<10;j++)if((j+Math.round(y*10))%5)pantry(13.21,y+.036,8.06+j*.305,j)
 }
 for(let z of [7.21,11.29])box(14.74,1.57,z,.19,3.05,.2,planks);
 // Serving counter shares the old footprint and reach point.
 for(let x of [8.99,11.35])for(let z of [11.69,12.1])box(x,.46,z,.092,.84,.092,planks);
 for(let j=0;j<13;j++)box(9.01+j*.196,.45,11.688,.191,.79,.075,sea);
 for(let y of [.14,.8])box(10.18,y,11.63,2.6,.075,.07,planks);
 box(10.19,.884,11.9,2.75,.088,.611,planks);
 kettle(10.71,.928,11.91,1.16);cups(9.21,.928,11.83,5);cups(9.52,.928,11.97,3);cups(10.21,.928,11.81,1);
 obj(10.21,1.011,11.81,drum,broth,.208,.004,.208);
 box(10.19,1.94,12.65,3.24,.066,.408,planks);
 for(let j=0;j<5;j++)cups(8.91+j*.295,1.974,12.6,3+j%3);
 for(let j=0;j<3;j++)pantry(10.96+j*.29,1.974,12.59,j);
 for(let [x,z,y] of [[10.7,11.7,2.18],[13.3,4.66,2.36]]){
  obj(x,y,z,shade,sea,1.29);obj(x,y-.022,z,oval,warm,.076,.079,.076);
  obj(x,(3.35+y)/2,z,rail,tin,.018,3.35-y,.018)
 }

 const vapor=new T.ShaderMaterial({uniforms:{age:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float age;varying vec2 v;void main(){
 float y=v.y,t=age*1.9;float a=0.;
 for(int i=0;i<4;i++){float k=float(i);float x=v.x-.29-.13*k-.07*sin(7.*y-t+k*3.)-.03*sin(14.*y-t*1.7+k);
 a+=exp(-x*x/(.001+y*.007))*(.6+.4*sin(15.*y-t*2.+k*4.));}
 gl_FragColor=vec4(.99,.88,.72,.19*a*smoothstep(.0,.11,y)*(1.-smoothstep(.2,.95,y)));
 }`});
 for(const [x,z] of [[10.71,11.91],[13.35,4.17]]){
  let plume=new T.Mesh(new T.PlaneGeometry(.67,.79),vapor);
  plume.position.set(x,x<12?1.62:1.73,z);plume.onBeforeRender=()=>vapor.uniforms.age.value=phase;node.add(plume)
 }
 // Painted direction board, no historical or institutional markings.
 function panel(x,y,z,angle,title){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#153435';g.fillRect(0,0,512,128);g.strokeStyle='#e5ce99';g.lineWidth=3;g.strokeRect(9,9,494,110);
  g.fillStyle='#ffeaca';g.textAlign='center';g.font='bold 54px Georgia';g.fillText(title,256,84,456);
  let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  let label=new T.Mesh(new T.PlaneGeometry(1.38,.345),new T.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:0x625645}));
  label.rotation.y=angle;label.position.set(x,y,z);node.add(label)
 }
 panel(14.52,1.55,7.22,-Math.PI/2,'ÇORBA  →');panel(13.01,2.5,9.37,-Math.PI/2,'DEPO');
 panel(10.22,1.622,12.826,Math.PI,'SICAK ÇORBA')
}
function cabin(X,Z,s,kind,id){
 const x=u=>X+s*u,z=v=>Z+v;
 rooms.push({X,Z,kind});region('shell'+id,X,Z,107);
 function B(u,y,v,w,h,d,c,geo=cube,r=0){part(x(u),y,z(v),w,h,d,c,null,geo,r*s)}
 function wall(u,v,w,d){solid(x(u),z(v),w,d)}
 let stone=kind==='ATÖLYE'||kind==='MUTFAK',wood=stone?brick:planks;
 B(0,.022,0,7.8,.044,11.85,planks);
 for(let k of [-1,1]){
  B(0,1.67,k*6,8,3.34,.2,wood);wall(0,k*6,8,.2);
  for(let j=0;j<9;j++)B(0,3.4+j*.15,k*6,7.8-j*.85,.155,.2,wood);
  B(k*2.11,4.03,0,4.62,.16,12.86,rust,cube,-k*.34);
  for(let v=-6;v<=6;v+=1.5)B(k*2,3.83,v,4.3,.19,.14,0x362820,cube,-k*.34);
  B(-4,1.65,k*1.16,.28,3.3,.24,0x342e28);
  for(let v of [1.6,5.55])B(-4,1.67,k*v,.23,3.34,.96,wood);
  B(-4,.61,k*3.58,.23,1.22,3.14,wood);B(-4,2.94,k*3.58,.23,.86,3.14,wood);
  B(-4,1.86,k*3.58,.038,1.31,3.14,lit);
  if(id!==0)for(let j=0;j<=6;j++)B(-4,1.86,k*(2+j*.52),.27,1.34,.05,0x302822);
  if(id!==0)B(-4,1.86,k*3.58,.27,.065,3.19,0x302822);B(-4,1.2,k*3.58,.5,.085,3.35,0x403329);
  B(-4,.2,k*3.56,.32,.39,4.88,brick);wall(-4,k*3.55,.28,4.96);
  B(k*4,1.67,k*5.92,.32,3.4,.32,0x33291e)
 }
 B(4,1.67,0,.2,3.34,12,wood);wall(4,0,.2,12);
 B(-4,id===1?3.07:2.86,0,.24,id===1?.54:.96,2.35,wood);sign(x(id===0?-5.39:-4.14),id===0?2.47:2.83,Z,kind,s);
 if(id>=4||id===2)B(-4.51,2.52,0,1.32,.11,2.79,rust,cube,.16);
 B(2,4.25,-3,.59,2.15,.65,brick);B(2,5.3,-3,.73,.18,.78,rust);
 region('inside'+id,X,Z,23);
 for(let v of [-4.6,4.6]){
  B(-2.92,.48,v,.79,.96,.79,planks,barrel);wall(-2.92,v,.76,.76);
  for(let y of [.2,.74])B(-2.92,y,v,.77,.06,.77,rust,drum);
  B(-2.3,.52,v,.41,.83,.41,rust,drum)
 }
 for(let v of [-3,0,3]){
 B(0,3.26,v,7.99,.18,.21,0x312720);B(0,2.98,v,.039,.57,.039,rust,rail);
 B(0,2.68,v,.31,.18,.31,warm,oval);B(0,2.81,v,.41,.22,.41,rust,pine)
 }
 // Riveted stove, firebox and flue
 if(id>1){B(2.9,.57,-4.75,.9,1.1,.9,rust,drum);B(2.9,1.15,-4.75,1,.1,1,rust,drum);
 B(2.9,2.72,-4.75,.19,3.28,.19,rust,drum);B(2.46,.52,-4.75,.05,.33,.38,warm);
 for(let j=-2;j<=2;j++)B(2.42,.52,-4.75+j*.083,.055,.38,.028,rust);
 }wall(2.9,-4.75,.95,.95);
 if(id===1){
  for(let v of [-2,2.4])wall(2.67,v,1.68,3.4);
  wall(-.9,4.89,2.9,.58);for(let j=0;j<8;j++)rand();
  cookhouse();tasks.push({x:x(-1.25),z:z(4.35),kind,id});return
 }
 if(kind==='KOĞUŞ'||kind==='REVİR'){
 for(let v of [-2.8,-.42,1.96,4.34]){
  if(id===0&&v===-.42){solid(-13.19,7.58,1.06,2.072);continue}
  wall(2.48,v,2.27,1.04);
  for(let a of [-1,1])for(let b of [-1,1])B(2.48+a*1.1,1.01,v+b*.5,.086,2.02,.086,rust,rail);
  for(let y of kind==='REVİR'?[.53]:[.41,1.47]){
   B(2.48,y,v,2.26,.125,1.08,planks);
   B(2.48,y+.12,v,1.08,.092,.499,0xad9c7a,linen);
   B(2.12,y+.235,v,.666+.032*v,.064,.516,v<0?coat:felt,quilt);
   B(3.18,y+.246,v,.292,.079,.35,0xc4b795,linen);
   if(v<0)B(1.77,y+.314,v,.177,.051,.505,0xa38d6d,quilt)
  }
 }
 }else for(let v of [-2,2.4]){
  wall(2.67,v,1.68,3.4);B(2.67,.94,v,1.68,.13,3.4,planks);
  for(let k of [-1,1])for(let j of [-1,1])B(2.67+k*.74,.47,v+j*1.58,.13,.94,.13,rust);
  for(let k=0;k<4;k++){
   let u=2.41+rand()*.5;
   if(kind==='MUTFAK')B(u,1.16,v-1.2+k*.67,.265,.156,.204,0xbb763b,oval);
   else {B(u,1.22,v-1.2+k*.67,.39,.43,.39,rust,drum);B(u,1.45,v-1.2+k*.67,.36,.07,.36,0x918866,drum)}
  }
 }
 B(-.9,.48,4.89,2.9,.1,.58,planks);wall(-.9,4.89,2.9,.58);
 for(let k of [-2.1,.3])B(k,.24,4.89,.17,.48,.51,planks);
 for(let k=0;k<3;k++)B(-1.25,.57+.062*k,4.89,.57,.06,.34,k===2?felt:coat);B(-1.25,.733,4.89,.47,.021,.295,0xe6cd91);B(-1.4,.752,4.89,.03,.021,.335,rust);
 if(id<4)tasks.push({x:x(-1.25),z:z(4.35),kind,id});
}
cabin(-11,8,-1,'KOĞUŞ',0);cabin(11,7,1,'MUTFAK',1);
cabin(-11,-6,-1,'ATÖLYE',2);cabin(11,-7,1,'REVİR',3);

let id=4;
for(let [x,z] of [[-53,42],[64,51],[-80,-55],[71,-74],[-140,85],[134,-112]]){
 for(let s of [-1,1])cabin(x+s*12,z,s,['DEPO','KOĞUŞ','ATÖLYE','REVİR'][id%4],id++)
}
// Forest cells use two independent instance sets, with only one active at a time.
const branch=new T.ConeGeometry(1,1,10,3),vert=branch.attributes.position;
for(let i=0;i<vert.count;i++){let a=.82+rand()*.38;vert.setXYZ(i,vert.getX(i)*a,vert.getY(i)-rand()*.13,vert.getZ(i)*a)}
branch.computeVertexNormals();
// Offset skirts share one silhouette mesh and the source tree transform.
const distantFir=(()=>{
 const v=[];
 for(let j=0;j<8;j++){
 const y=.44-j*.097,r=.18+j*.096;
 for(let i=0;i<8;i++){
 function tip(k){let a=.83*j+k*Math.PI/4,b=r*(.88+.14*Math.cos(3*a+j));return [b*Math.cos(a),y-.164-.068*Math.sin(5*a),b*Math.sin(a)]}
 v.push(.026*Math.sin(j),y+.084,0,...tip(i+1),...tip(i))
 }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g
})();
for(let cx=-5;cx<=5;cx++)for(let cz=-5;cz<=5;cz++){
 let X=cx*40,Z=cz*40,trees=[];
 for(let i=0;i<65;i++){
  let x=X+rand()*40-20,z=Z+rand()*40-20;
  if((Math.abs(x)<19&&Math.abs(z)<30)||Math.abs(x)<2||Math.abs(z-22)<3||rooms.some(a=>Math.abs(x-a.X)<11&&Math.abs(z-a.Z)<11)||Math.abs(x-75*Math.sin(z*.03))<3)continue;
  let h=5+rand()*13;trees.push({x,z,h});solid(x,z,.34,.34)
 }
 for(let lod=0;lod<2;lod++){
 region('pine'+cx+','+cz+','+lod,X,Z,lod?119:54,lod?54:0);
 for(let {x,z,h} of trees){
 part(x,h*.29,z,.37,h*.58,.37,0x3a3027,null,rail);
 if(lod)part(x,h*.59,z,h*.167,h*.87,h*.167,0x253b35,null,distantFir);
 else {part(x,h*.56,z,h*.081,h*.73,h*.081,0x233b34,null,branch);part(x,0,z,h,h,h,fir,null,boughs)}
 }
 }
}
const pool=new T.CircleGeometry(1,38),edge=pool.attributes.position;
for(let i=1;i<edge.count;i++){
 let t=2*Math.PI*(i-1)/38,k=.85+.1*Math.sin(5*t)+.085*Math.sin(9*t);
 edge.setXYZ(i,k*Math.cos(t),k*Math.sin(t),0)
}
pool.rotateX(-Math.PI/2);
// Use continuous moisture on mud while retaining the map seed.
const shale=new T.IcosahedronGeometry(1,0),gravel=new Map();
for(let j=0;j<450;j++){
 let x=rand()*12-6,z=rand()*53-27;
 if(j<53){rand();rand();continue}
 if(j<135)continue;
 const cell=Math.floor(z/9);
 if(!gravel.has(cell))gravel.set(cell,[]);
 gravel.get(cell).push([x,z,.007+rand()*.074,.01+rand()*.091,j])
}
for(const [cell,list] of gravel){
 region('gravel'+cell,0,cell*9+4.5,23);
 for(const [x,z,w,d,j] of list)part(x,-.007,z,w,.019+.009*Math.sin(j*3.1),d,0x403930,null,shale,j*.92)
}
region('path',0,0,65);
for(let s of [-1,1]){
 for(let j=2;j<15;j+=.39)part(j*s,1.45,-24,.36,2.9+rand()*.2,.24,planks);
 part(2*s,2,-24,.48,4,.5,rust);
 part(s,1.56,-24,1.94,3.12,.23,planks);
 for(let y of [.45,2.7])part(s,y,-23.8,2,.16,.16,rust)
}
solid(0,-24,30,.48);
for(let [x,z] of [[-2,6],[4,-4],[-3,-21]])solid(x,z,.15,.15);
region('lights',0,0,80);

region('court',0,0,52);
const shimmer=new T.MeshBasicMaterial({color:0xffbe67,transparent:true,opacity:.19,depthWrite:false});
for(let k=0;k<2;k++){
 let x=k?-1.85:3.9,z=k?6:-4;
 for(let j=0;j<33;j++)part(x+.065*Math.sin(j*2.31),.015,z+.15*j,.09+.3*rand(),1,.075+rand()*.12,shimmer,null,pool)
}
for(let side of [-1,1]){
 let x=side*6.45;
 for(let j=0;j<64;j++){
 let z=-15+j*.49;
 if(Math.abs(z-8)<1.2||Math.abs(z+6)<1.6)continue;
 part(x,.042,z,.79,.07,.455,planks,null,cube,Math.sin(j)*.023)
 }
 for(let j=0;j<33;j++){
 let z=rand()*33-16;
 if(Math.abs(z-8)<1.4||Math.abs(z+6)<1.55)continue;
 part(x-side*.49,.061,z,.065,.155,.097,0x615744,null,cube)
 }
}
// Chamber details and the rain gutter
region('dormDetail',-11,8,24);
for(let j=0;j<18;j++){
 let z=2.6+j*.64;
 part(-14.84,1.7,z,.14,3.26,.05,0x382818)
}
for(let z of [4.05,6.17,8.97,11]){
 part(-13.51,.155,z,.77,.26,.59,planks);
 for(let s of [-1,1])part(-13.51+s*.21,.155,z,.05,.28,.61,rust);
 part(-13.11,.158,z,.045,.063,.21,rust)
}
for(let z of [2.12,13.87]){
 part(-6.66,1.59,z,.119,3.18,.119,rust,null,drum);
 for(let y of [.35,1.8,2.9])part(-6.66,y,z,.149,.116,.149,0x46352b,null,drum)
}
part(-6.7,3.156,8,.256,.124,12.32,rust);
for(let z of [5,11]){
 for(let i=0;i<3;i++){
 let x=-7.21;
 part(x,1.325,z+i*.23,.129,.249,.129,rust,null,drum);
 part(x,1.469,z+i*.23,.061,.083,.061,0x564639,null,drum)
 }
}
// Wet passage is integrated into the continuous oak floor.

// Personal effects and hand-sewn bed rolls
for(let z of [5.2,9.96,12.34]){
 for(let y of [.41,1.47]){
  let v=z<8?-.12:.07;
  for(let k=-1;k<=1;k++)part(-12.67+k*.056,y+.31,z+v*.12,.036,.013,.495,0xb29b72,null,linen);
  part(-12.29,y-.06,z,.021,.143,.215,0x604330);
 }
}
for(let z of [6.17,11.05]){
 for(let k=0;k<3;k++)part(-12.51,.172+k*.081,z,.31,.049,.209,k===2?felt:coat,null,quilt);
 part(-12.41,.439,z,.138,.173,.138,rust,null,drum)
}
part(-12.55,1.36,3.29,.36,.116,1.1,planks);
for(let j=0;j<3;j++){
 part(-12.55,1.52,3.01+j*.251,.137,.208,.137,rust,null,drum);
 part(-12.55,1.649,3.01+j*.251,.086,.048,.086,0xd7b889,null,drum)
}
for(let j=0;j<2;j++)part(-12.55,.696,2.83+j*.91,.084,1.33,.097,0x493726);


const tuftGeo=new T.BufferGeometry();let verts=[];
for(let k=0;k<6;k++){
 let x=Math.cos(k*2.4)*.19,z=Math.sin(k*2.4)*.19;
 verts.push(x,0,z,x+.027,0,z+.013,x*1.59,.14+.095*Math.sin(k),z*1.7)
}
tuftGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));tuftGeo.computeVertexNormals();
const sedge=new T.MeshStandardMaterial({color:0x726d40,side:T.DoubleSide});
for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
 region('groundCover'+a+','+b,a*40,b*40,37);
 for(let j=0;j<100;j++){
 let x=a*40+rand()*40-20,z=b*40+rand()*40-20;
 if(rooms.some(r=>Math.abs(x-r.X)<5&&Math.abs(z-r.Z)<7)||Math.abs(x)<5&&Math.abs(z)<25)continue;
 let sc=.39+rand()*1.4;if(z>24&&z<85&&Math.abs(x)<2.2)sc=.001;
 if(j%4===0)part(x,.02,z,sc*.27,sc*.123,sc*.32,0x504a3c,null,shale);
 else for(let i=0;i<3;i++)part(x+rand(),0,z+rand(),sc,sc,sc,sedge,null,tuftGeo)
 }
}

// South trail: separate seed, immutable collision map, grouped by distance.
{
 let seedF=4051;const rf=()=>((seedF=seedF*16807%2147483647)/2147483647);
 const grass=new T.MeshStandardMaterial({color:0x727345,side:T.DoubleSide,roughness:.91});
 const young=fir.clone();young.color.setHex(0x99ad83);
 for(const m of [grass,young])m.onBeforeCompile=sh=>{
  sh.uniforms.ft=rainTime;
  sh.vertexShader='uniform float ft;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   vec2 base=instanceMatrix[3].xz;
   float wave=sin(ft*1.43+base.x*.53+base.y*.26)+.37*sin(ft*3.1+base.y*.65);
   transformed.x+=wave*max(0.,position.y)*.156;
   #include <project_vertex>`)
 };
 for(let cell=0;cell<5;cell++){
  const z0=24+cell*12;
  region('pineVerge'+cell,0,z0+6,32);
  for(let s of [-1,1])for(let j=0;j<156;j++){
   let z=z0+rf()*12,d=rf()**1.4*7.9,fade=Math.min(1,(z-24)*.125);
   let x=s*(1.52+d+.23*Math.sin(.66*z)+.37*rf())+.38*Math.sin(.24*z);
   let h=(.42+rf()*1.17)*fade*(.61+Math.min(1,d*.53))*(.76+.26*Math.sin(z*1.27+x));
   if(h<.12)continue;
   for(let k=0;k<3;k++)part(x+.18*rf(),0,z+.19*rf(),h*.83,h*(.7+.5*rf()),h,grass,null,tuftGeo);
   if(d>1.1&&j%5===0){let size=h*(.41+.52*rf());part(x,-.065,z,size,size*.86,size,young,null,boughs)}
   if(j%4===0)part(x,.005,z,h*.16,h*.057,h*.24,0x494139,null,shale)
  }
 }
}
region('return',0,0,70);




// Entrance and covered walk details. All non-interactive trim shares static batches.
region('walkTrim',0,0,41);
const cable=new T.MeshStandardMaterial({color:0x232527,roughness:.67});
for(let s of [-1,1]){
 for(let z of [s===1?7:8,s===1?-7:-6]){
 for(let k of [-1,1]){
 for(let y of [.19,1.08,2.61,3.18]){
 part(s*6.82,y,z+k*3.53,.122,.084,4.92,0x352d26)
 }
 for(let j of [1.69,5.21])part(s*6.78,1.64,z+k*j,.16,3.26,.122,0x37302a);
 
 }
 part(6.31*s,3.19,z,.17,.15,12.62,rust);
 if(s===1&&z===7)continue;
 part(6.63*s,2.29,z,1.14,.089,2.67,0x483928);
 for(let q of [-1,1])part(6.41*s,2.145,z+q*1.21,.093,.58,.106,0x47352a,null,cube,-s*.73)
 }
}
for(let [a,b] of [[[-6.6,3.28,13.2],[-2,3.76,6]],[[-2,3.76,6],[4,3.76,-4]],[[4,3.76,-4],[-3,3.76,-21]],[[4,3.76,-4],[6.5,3.14,-11.65]]]){
 let path=[0,.25,.5,.75,1].map(u=>{let v=new T.Vector3(...a).lerp(new T.Vector3(...b),u);v.y-=.53*Math.sin(u*Math.PI);return v});
 const wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),20,.015,5,false),cable);
 regions.get(zoneKey).node.add(wire)
}
for(let [x,z] of [[-2,6],[4,-4],[-3,-21]]){
 let a=x-Math.sign(x)*.38;
 part(x,.18,z,.29,.36,.29,rust,null,drum);
 for(let y of [.4,1.75,3.28])part(x,y,z,.2,.07,.2,rust,null,drum);
 for(let k of [-1,1])for(let h of [-1,1])part(a+.124*k,3.42,z+.12*h,.025,.48,.024,0x291d12);
 part(a,3.18,z,.4,.055,.4,0x302820,null,drum)
}
region('dormTrim',-11,8,20);
for(let z of [2.44,13.56]){
 for(let x=-14.6;x<-7.35;x+=.46)part(x,1.66,z,.029,3.22,.052,0x382e24);
 for(let y of [.16,2.88])part(-11,y,z,7.5,.17,.15,0x493722)
}
for(let z of [5.2,9.96,12.34]){
 for(let h of [.55,1.61]){
 part(-12.35,h,z,.071,.13,.22,0x503622);
 for(let k of [-1,1])part(-12.31,h,z+.081*k,.017,.014,.014,rust,null,oval)
 }
 for(let a of [-1,1])part(-12.48,1.83,z+.52*a,2.19,.056,.052,planks);
 for(let y of [.28,.64,1,1.36])part(-11.38,y,z+.32,.065,.065,.37,planks)
}
for(let z of [5,8,11]){
 for(let k=0;k<8;k++){let t=k*.7854;part(-11+.307*Math.cos(t),2.67,z+.307*Math.sin(t),.022,.31,.022,rust)}
 part(-11,2.5,z,.48,.032,.48,rust,null,drum)
}

// Main street. Depth u is measured from the facade toward the yard.
region('facades',0,0,48);
const streetNode=regions.get(zoneKey).node, frontage=new Map();
const joinery=new T.MeshStandardMaterial({roughness:.82}),moss=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
let streetSeed=18253;function pickStreet(){streetSeed=(Math.imul(streetSeed,1664525)+1013904223)>>>0;return streetSeed/4294967296}
const grass=[],hues=[];
for(let [s,z,id] of [[-1,8,0],[1,7,1],[-1,-6,2],[1,-7,3]]){
 const face=u=>s*(6.8-u), paint=[0x687772,0x9c5940,0x48504c,0xa5b8ab][id];
 function put(u,y,v,w,h,d,tint,mat=joinery,rz=0,rx=0,geo=cube){
  let k=geo.id+'_'+mat.id;
  if(!frontage.has(k))frontage.set(k,{geo,mat,items:[]});
  let m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,-s*rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(face(u),y,z+v);
  frontage.get(k).items.push([m,new T.Color(tint)])
 }
 const timber=0x594434,iron=0x363634;
 // Broad apron of wet flagstones, recessed sill and threshold.
 for(let j=0;j<4;j++)for(let k=-1;k<=1;k++)put(.155+j*.324,.015,k*.697,.317,.038,.686,0x918c7e,brick);
 put(-.13,.043,0,.33,.036,2.06,0xbaa283,planks);
 for(let q of [-1,1]){
  for(let j=0;j<7;j++)put(.05,.172,q*(1.46+j*.702),.29,.33,.696,0x918a78,brick);
  put(.103,.366,q*3.57,.278,.073,4.93,0x584c41);
  put(.07,1.36,q*1.096,.22,2.65,.139,paint);
  put(.083,1.975,q*1.37,.155,1.12,.12,iron);
  // Slatted shutters, lintels, rain channels
  for(let v of [1.6,5.49]){
   for(let j=0;j<5;j++)put(.055,1.835,q*(v+(j-2)*.143),.094,1.4,.135,paint);
   for(let y of [1.29,2.37])put(.119,y,q*v,.048,.092,.728,iron);
   put(.12,1.83,q*v,.05,1.22,.092,iron,joinery,0,q*.52)
  }
  put(.088,2.56,q*3.54,.21,.11,3.42,paint);
  put(.17,1.71,q*5.91,.115,3.07,.115,iron,joinery,0,0,drum);
  for(let y of [.29,1.56,2.94])put(.17,y,q*5.91,.154,.064,.154,0x67584b,joinery,0,0,drum);
  // Flat depth foliage in the verge, tapering and leaning in small clusters.
  for(let j=0;j<41;j++){
   let x=face(.24+pickStreet()*.57),b=z+q*(1.72+pickStreet()*4.3),H=.09+pickStreet()**2*.38;
   for(let i=0;i<11;i++){
    let a=pickStreet()*6.283,h=H*(.4+.6*pickStreet()),r=.018+pickStreet()*.06;
    let X=x+Math.cos(a)*r,Z=b+Math.sin(a)*r,dx=Math.sin(a)*.015,dz=Math.cos(a)*.015;
    grass.push(X-dx,.003,Z-dz,X+dx,.003,Z+dz,X+h*.55*Math.cos(a),h,Z+h*.55*Math.sin(a));
    const c=new T.Color([0x756842,0x505532,0x757546,0x83714c][i%4]);
    hues.push(...c.clone().multiplyScalar(.27).toArray(),...c.clone().multiplyScalar(.45).toArray(),...c.toArray())
   }
  }
 }
 if(id===0){
  // Pitched open truss with two knee braces, posts kept outside the clear doorway.
  for(let q of [-1,1]){
   put(.61,2.908,q*.812,1.85,.105,1.884,0xaab6b2,rust,0,q*.48);
   put(1.51,2.87,q*.812,.118,.16,1.884,0x554537,joinery,0,q*.48);
   put(.853,1.31,q*1.413,.165,2.62,.165,0xab9581,planks);
   put(.853,.21,q*1.413,.267,.42,.27,0xb5ab92,brick);
   put(.85,2.28,q*1.16,.13,.721,.11,timber,joinery,0,-q*.85);
   solid(face(.853),z+q*1.413,.18,.18,false);
   for(let j=0;j<5;j++)put(.014,2.72,q*(.23+j*.208),.094,.22,.196,timber)
  }
  put(.86,2.554,0,.178,.158,3.07,0xba9b79,planks);
  put(1.29,2.907,0,.139,.59,.127,timber);
  put(.59,3.355,0,1.97,.112,.152,iron);
  // Bench and stave pail


  solid(face(.41),z+3.47,.455,1.96,false);



 }else if(id===1){
  put(-1.18,4.73,1.76,.897,2.966,.893,0xdcb9a4,brick);
  for(let y of [5.8,6.164])put(-1.18,y,1.76,1.013,.131,1.012,0xb18c7b,brick);
  for(let q of [-1,1])put(-1.18,6.38,1.76+q*.223,.326,.51,.326,0x673d30,joinery,0,0,drum);
  for(let j=0;j<11;j++)put(.46,2.543,(j-5)*.283,1.465,.082,.284,j%2?0x605948:0x6d6350,joinery,-.215);
  for(let q of [-1,1]){
   put(.43,.455,q*5.11,.648,.911,.648,0xbd9a7c,planks,0,0,barrel);
   for(let y of [.145,.719])put(.43,y,q*5.11,.637,.068,.637,iron,joinery,0,0,drum);
   solid(face(.43),z+q*5.11,.65,.65,false)
  }
 }else if(id===2){
  put(-2.86,4.716,0,2.79,1.16,8.65,0x50483c);
  for(let q of [-1,1]){
   for(let j=-2;j<=2;j++)put(-2.86+j*.477,4.948,q*4.36,.416,.435,.06,0x987e58);
   for(let y of [4.66,5.19])put(-2.86,y,q*4.392,2.82,.065,.073,0x332b20);
  }
  for(let j=-6;j<=6;j++)put(-1.406,4.928,j*.64,.085,.47,.522,0xae9569);
  put(-2.85,5.376,0,3.21,.122,9.14,0x999b92,rust,-.115);
  put(-1.367,4.91,0,.05,.039,8.59,iron);
  put(-1.357,4.671,0,.113,.081,8.71,timber);
  for(let q of [-1,1])put(.07,1.21,q*1.54,.133,2.366,.97,0x948368,planks)
 }else{
  put(.636,2.652,0,1.795,.127,10.8,0x809991,joinery,-.184);
  for(let v of [-5.13,-1.69,1.69,5.13]){
   put(.86,1.29,v,.116,2.55,.123,paint);solid(face(.86),z+v,.12,.12,false)
  }
  for(let q of [-1,1]){put(.88,.89,q*3.38,.104,.078,3.41,paint);solid(face(.88),z+q*3.38,.104,3.41,false)}
 }
}
for(let {geo,mat,items} of frontage.values()){
 const mesh=new T.InstancedMesh(geo,mat,items.length);
 items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
 mesh.receiveShadow=true;mesh.castShadow=mat!==joinery;streetNode.add(mesh)
}
const vergeGeo=new T.BufferGeometry();vergeGeo.setAttribute('position',new T.Float32BufferAttribute(grass,3));vergeGeo.setAttribute('color',new T.Float32BufferAttribute(hues,3));vergeGeo.computeVertexNormals();
const verge=new T.Mesh(vergeGeo,moss);verge.receiveShadow=true;streetNode.add(verge);

region('courtyard',0,0,73);
// One authored bunk replaces the second procedural bed in dormitory 0.
const winterBunk={x:-13.19,z:7.58,floor:.044};
const bunkReady=(async()=>{
 const bytes=Uint8Array.from(atob(bunkBytes),ch=>ch.charCodeAt(0));
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const model=(await new BunkLoader().parseAsync(raw,'')).scene;
 model.rotation.y=Math.PI/2;
 let box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3());
 model.position.set(winterBunk.x-center.x,winterBunk.floor-box.min.y,winterBunk.z-center.z);
 model.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=true}});
 model.name='WinterBunk';regions.get('inside0').node.add(model);
 return model
})().catch(e=>{console.error('WinterBunk',e);$('story').textContent='Ranza yüklenemedi. Güncel Edge veya Chrome ile yeniden açın.';throw e});


part(0,3.7,-24,5,.42,.55,0x242929);
function lamp(x,z){
 part(x,1.86,z,.13,3.72,.13,0x302921);part(x,3.7,z,.93,.1,.15,0x302921);
 let a=x-Math.sign(x)*.38;part(a,3.42,z,.24,.42,.24,warm);part(a,3.7,z,.35,.26,.35,0x242727,null,pine);
 let l=new T.PointLight(0xffa451,44,10);l.position.set(a,3.19,z);scene.add(l);
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),b=g.createRadialGradient(64,64,1,64,64,64);b.addColorStop(0,'#ffbc66dd');b.addColorStop(.22,'#ffa54c44');b.addColorStop(1,'#ff983300');g.fillStyle=b;g.fillRect(0,0,128,128);
 let glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false}));glow.position.copy(l.position);glow.position.y+=.24;glow.scale.setScalar(4);scene.add(glow)
}
lamp(-2,6);lamp(4,-4);lamp(-3,-21);
for(let [x,z] of [[-3,8],[3,2],[0,-22]]){
 part(x,.39,z,1.25,.78,.93,planks);for(let k of [-.46,.46])part(x+k,.4,z,.085,.83,.98,0x2c3030)
}
for(let {geo,col,node,list} of batches.values()){(node.userData.pending??=[]).push(()=>{let mesh=new T.InstancedMesh(geo,col,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=geo!==shale&&geo!==pool&&geo!==tuftGeo&&geo!==boughs&&geo!==oval&&geo!==rail&&col!==warm&&col!==mud&&col!==wet;mesh.receiveShadow=true;node.add(mesh)})}

// Hero only. Preserve the skin UVs while averaging normals across coincident UV seams.
function finishFace(g){
 const a=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
 const groups=new Map(),keys=[];
 for(let i=0;i<a.count;i++){
 const x=a.getX(i),y=a.getY(i),z=a.getZ(i),r=Math.abs(x);
 const key=[x,y,z].map(v=>Math.round(v*100000)).join('/');
 keys.push(key);if(!groups.has(key))groups.set(key,new T.Vector3());
 groups.get(key).add(new T.Vector3().fromBufferAttribute(n,i));
 if(z>-.036)continue;
 const spot=(u,v,s,t)=>Math.exp(-(((r-u)/s)**2+((y-v)/t)**2));
 const cheek=spot(.048,-.037,.022,.019),nose=spot(.008,-.037,.014,.013),chin=spot(.029,-.091,.033,.031);
 const socket=spot(.034,.007,.023,.013),lip=spot(.004,-.072,.022,.002);
 const pit=spot(.011,-.047,.004,.003),side=spot(.017,-.032,.006,.022);
 const lid=spot(.034,.0065,.014,.0017),bag=spot(.034,-.006,.016,.0023);
 const shade=1-.15*socket-.12*side-.23*lid-.095*bag-.32*lip-.39*pit-.09*chin-.32*T.MathUtils.smoothstep(y,.015,.05);
 const heat=cheek*.13+nose*.09;
 c.setXYZ(i,c.getX(i)*shade*(1+.22*heat),c.getY(i)*shade*(1-heat),c.getZ(i)*shade*(1-.47*heat+.085*chin))
 }
 for(let i=0;i<n.count;i++){const v=groups.get(keys[i]).normalize();n.setXYZ(i,v.x,v.y,v.z)}
}
function faceDetails(skull,head,eyes,brows){
 let seed=6619;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),sin=Math.sin,cos=Math.cos,pi=Math.PI;
 const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
 function tex(ctx){const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 const grain=canvas(256,256),pores=grain.createImageData(256,256);
 for(let i=0;i<pores.data.length;i+=4){
 let v=110+rand()*93;pores.data.set([v,v,v,255],i)
 }
 grain.putImageData(pores,0,0);const bump=new T.CanvasTexture(grain.canvas);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(6,6);
 skull.material.bumpMap=bump;skull.material.bumpScale=.00013;skull.material.roughness=.62;
 skull.material.color.setHex(0xefdace);
 const ctx=canvas(384,192);
 const white=ctx.createRadialGradient(192,96,48,192,96,180);white.addColorStop(0,'#b9afa0');white.addColorStop(.65,'#98796b');white.addColorStop(1,'#713f39');
 ctx.fillStyle=white;ctx.fillRect(0,0,384,192);
 ctx.translate(192,84);
 function disc(r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,2*pi);ctx.fill()}
 disc(66,'#262a24');disc(60,'#565541');
 for(let i=0;i<300;i++){
 let t=rand()*pi*2,r=28+10*rand(),e=46+rand()*15;
 ctx.strokeStyle=i%2?'#ad905990':'#22221888';ctx.lineWidth=1+rand()*2;
 ctx.beginPath();ctx.moveTo(cos(t)*r,sin(t)*r);ctx.lineTo(cos(t+.023)*e,sin(t+.023)*e);ctx.stroke()
 }
 disc(33,'#151719');ctx.translate(-21,-19);disc(8,'#deede8');ctx.translate(45,26);disc(3,'#b9ac91');
 const cornea=new T.MeshStandardMaterial({map:tex(ctx),roughness:.31,side:T.DoubleSide});
 const lash=new T.MeshStandardMaterial({color:0x38251e,roughness:.95,side:T.DoubleSide});
 const tuftPos=[],tuftNorm=[],tuftUV=[],tuftIdx=[],tuftColor=[];
 for(let s of [-1,1]){
 // Curved eye surface sits behind the real MakeHuman lid aperture.
 const eye=new T.PlaneGeometry(1,1,28,14),a=eye.attributes.position;
 for(let i=0;i<a.count;i++){
 let x=a.getX(i)*.034,y=a.getY(i)*.017;
 a.setXYZ(i,s*.0337+x,.00052+y,-.1013+.0057*(x/.016)**2+.0037*(y/.008)**2+s*x*.13)
 }
 eye.computeVertexNormals();eyes.add(new T.Mesh(eye,cornea));
 const line=new T.PlaneGeometry(1,1,24,1),p=line.attributes.position;
 for(let k=0;k<25;k++){
 const u=k/24,v=sin(pi*u),x=.0207+.0266*u,y=.0003+.00455*v+.0009*u;
 for(let j=0;j<2;j++)p.setXYZ(k+25*j,s*x,y+j*(.00015+.00118*v),-.1028-.002*v+.0058*u*u*u)
 }
 line.computeVertexNormals();eyes.add(new T.Mesh(line,lash));
 }
 const brow=brows.children[0];
 if(brow){const mat=brow.material.clone();mat.color.setHex(0x493426);mat.transparent=true;mat.opacity=.79;mat.depthWrite=false;brow.material=mat}
 // Alpha-tested overlapping hair cards. Four independent locks share a tapered strand atlas.
 const strands=canvas(512,256);
 for(let j=0;j<4;j++)for(let k=0;k<86;k++){
  let x=rand()-.5,end=188+rand()*66-35*Math.abs(x),start=j*128+64,twist=(rand()-.5)*11;
  strands.beginPath();strands.moveTo(start+x*123,0);
  strands.bezierCurveTo(start+x*109+twist,84,start+x*99+7,167,start+x*65+twist,end);
  strands.strokeStyle=['#241d19','#3d2b22','#563d2c','#38281f','#251d16','#684c37'][Math.floor(rand()*6)];
  strands.lineWidth=.75+rand()*1.85;strands.stroke()
 }
 function lock(path,width,tint){
 const base=tuftPos.length/3,j=Math.floor(4*rand());
 for(let k=0;k<=8;k++){
 const u=k/8,[x,y,z]=path(u),normal=new T.Vector3(x,y*.32,z+.007).normalize();
 const tangent=new T.Vector3(...path(u+.002)).sub(new T.Vector3(...path(u-.002))).normalize();
 const side=new T.Vector3().crossVectors(tangent,normal).normalize();
 for(let m=0;m<=2;m++){
 const pt=new T.Vector3(x,y,z).addScaledVector(side,width*(m-1)*(1-.31*u)).addScaledVector(normal,m===1?.0016:0);
 tuftPos.push(...pt.toArray());tuftNorm.push(...normal.toArray());tuftUV.push((j+.01+.49*m)/4,1-u);
 const brightness=tint*(.57+.37*u);tuftColor.push(brightness,brightness,brightness);
 if(k&&m){let b=base+k*3+m;tuftIdx.push(b-4,b-1,b,b-4,b,b-3)}
 }
 }
 }
 // Cut above the ears, fuller behind them. Angle zero is the centre of the nape.
 function scalp(a,u,puff){
 let side=Math.abs(a),ear=Math.exp(-(((side-1.47)/.31)**2)),temple=Math.exp(-(((side-1.98)/.24)**2));
 let hem=-.048+.068*ear+.022*temple+.075*T.MathUtils.smoothstep(side,1.68,2.48)+.002*sin(8*a);
 let y=.066+(hem-.066)*u;
 let radius=1-.145*T.MathUtils.smoothstep(-y,.001,.058);
 return [sin(a)*(.083*radius+puff),y,cos(a)*(.103*radius+puff)-.003]
 }
 const baseHair=new T.PlaneGeometry(1,1,76,10),hp=baseHair.attributes.position;
 for(let j=0;j<=10;j++)for(let i=0;i<=76;i++)hp.setXYZ(j*77+i,...scalp((i/76-.5)*5.08,.91*j/10,.002));
 baseHair.computeVertexNormals();head.add(new T.Mesh(baseHair,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x2d211b,roughness:.86})));
 for(let layer=0;layer<3;layer++)for(let j=0;j<62;j++){
 const a=(j/61-.5)*5.09+.028*rand(),curl=(.133+rand()*.18)*Math.sign(a),len=1.023-layer*.134+.069*rand(),puff=.004+layer*.0022+.0018*rand();
 lock(u=>scalp(a-curl*u+.043*sin(4*u+a),u*len,puff+.002*sin(pi*u)),.008+rand()*.005,.7+.59*rand())
 }
 for(let s of [-1,1])for(let i=0;i<9;i++){
 const x=.055+rand()*.01,y=.016+rand()*.016;
 lock(u=>[s*(x+.013*u),.055-y*u,-.085+.036*u+.005*sin(4*u)],.007,.8+rand()*.38)
 }
 const hairGeo=new T.BufferGeometry();
 for(const [key,values,count] of [['position',tuftPos,3],['normal',tuftNorm,3],['uv',tuftUV,2],['color',tuftColor,3]])hairGeo.setAttribute(key,new T.Float32BufferAttribute(values,count));
 hairGeo.setIndex(tuftIdx);
 const locks=new T.Mesh(hairGeo,new T.MeshStandardMaterial({map:tex(strands),alphaTest:.39,vertexColors:true,roughness:.76,side:T.DoubleSide}));
 locks.receiveShadow=true;head.add(locks)
}


// Hero only. CC0 MakeHuman craft/base.obj, body group. Longitudinal planes
// realigned to the existing rig. Rest distances in m, section radii and offset in mm.
const trouserSections=[[0.034,100,102,22],[0.11,87,93,29],[0.205,71,84,36],[0.282,62,69,34],[0.334,58,66,31],[0.37,57,67,29],[0.397,59,69,25],[0.417,61,70,21],[0.437,59,70,16],[0.46,60,69,8],[0.504,60,65,-4],[0.545,59,61,-8],[0.586,55,57,-8],[0.63,40,49,-6],[0.682,35,42,-3],[0.724,31,41,2]];
function fitHero(body,legs,arms){
 const smooth=T.MathUtils.smoothstep,cos=Math.cos,sin=Math.sin,pi=Math.PI;
 const cloth=new T.MeshStandardMaterial({color:0x374042,roughness:.91,side:T.DoubleSide});
 const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide});
 const bend=[],v=new T.Vector3(),q=new T.Quaternion(),unit=new T.Quaternion();
 function strip(parent,mat,rows,N,point){
  const g=new T.PlaneGeometry(1,1,N,rows.length-1),p=g.attributes.position;
  for(let j=0;j<rows.length;j++)for(let i=0;i<=N;i++)p.setXYZ(j*(N+1)+i,...point(rows[j],i*2*pi/N,j));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  return g
 }
 // Rotation blending about the true pivot preserves section volume as the knee bends.
 function weighted(g,joint,weight,isSleeve){
  const p=g.attributes.position,rest=p.array.slice(),w=new Float32Array(p.count);
  for(let i=0;i<p.count;i++)w[i]=weight(p.getX(i),p.getY(i));
  bend.push(()=>{
   const pivot=joint.position;
   for(let i=0;i<p.count;i++){
    const t=w[i];if(!t)continue;
    v.fromArray(rest,i*3).sub(pivot);q.slerpQuaternions(unit,joint.quaternion,t);
    if(!isSleeve){
     const press=-joint.rotation.x*Math.sin(pi*t);
     v.z+=press*(v.z>0?.009:-.004);
     v.x*=1+.06*press
    }
    v.applyQuaternion(q).add(pivot);
    p.setXYZ(i,v.x,v.y,v.z)
   }
   p.needsUpdate=true;g.computeVertexNormals()
  })
 }
 for(let i=0;i<2;i++){
 const leg=legs[i],s=i?1:-1,arm=arms[i];
 const rows=trouserSections.concat([[.737,32,41,1],[.751,31,39,1]]);
 const pants=strip(leg,cloth,rows,32,([d,w,h,forward],a,j)=>{
   let taper=smooth(d,.49,.713),fold=[0,0,0,0,1,-2,3,-1,3,-2,0,2,-1,2,0,6,-2,1][j];
   let seam=Math.cos(a*2),wr=fold*(.7+.3*cos(a))+.9*cos(7*a+8*d)+1.7*cos(3*a);
   let r=Math.min(88,w+9+7*taper+wr-10*smooth(d,.64,.72)),depth=h+10+6*taper+wr-10*smooth(d,.64,.72);
   let shift=.006*sin((d-.29)*7)+.006*taper;
   return [.001*r*sin(a)+s*shift,-d+.0015*fold*sin(a+.3*j),
   .001*(depth*cos(a)-forward*.62)+.003*seam]
 });
 weighted(pants,leg.knee,(x,y)=>smooth(-y,.322,.502),false);
 // Continuous cap follows the torso at the neckline and the humerus below the deltoid.
 const cap=strip(body,knit,[
 [91,593,16,78],[126,575,34,94],[151,549,51,101],[168,528,65,101],
 [181,502,76,98],[192,478,82,94],[198,444,81,91],[202,399,78,86],
 [205,355,74,84],[205,326,69,77],[205,301,72,79],[205,272,65,73],
 [205,247,68,73],[205,226,64,68],[205,205,59,65]
 ],32,([mid,y,w,h],a,j)=>{
   const f=1+.021*cos(6*a+j*.67)+.013*sin(3*a-j*.9);
   return [s*(mid+w*sin(a)*f)*.001,y*.001-.013*sin(a)*(1-smooth(j,1,7))+.005*cos(a*2+j*.72),h*.001*cos(a)*f-.005]
 });
 weighted(cap,arm,(x,y)=>smooth(.601-y,.028,.207)*smooth(Math.abs(x),.075,.165),true);
 // The last follows the heel, instep and toe widths of the CC0 foot.
 // A single indexed boot mesh contains the heel, welt, vamp and shaft.
 const verts=[],index=[],colors=[];
 function ring(rows,tint){
  const base=verts.length/3,N=32,c=new T.Color(tint);
  for(let j=0;j<rows.length;j++)for(let k=0;k<N;k++){
   const a=k*2*pi/N,[y,w,front,rear]=rows[j],t=(1-cos(a))*.5;
   const f=.84+.21*smooth(t,.38,.8)+.12*Math.cos(2*pi*t);
   const x=w*f*Math.sign(sin(a))*Math.abs(sin(a))**.76;
   const z=rear+(front-rear)*t,tip=smooth(-z,143,213);
   verts.push(.001*(x+s*(.055*z+4*t*t)),.001*(y+tip*13),.001*z);
   colors.push(...c.toArray());
   if(j){let b=base+(j-1)*N+k,e=base+(j-1)*N+(k+1)%N;index.push(b,e,b+N,e,e+N,b+N)}
  }
 }
 ring([[-96,0,-9,-9],[-96,42,-48,61],[-89,46,-52,64],[-71,46,-54,66]],0x191917);
 ring([[-95,0,-146,-146],[-95,51,-213,-69],[-86,57,-217,-52],[-76,56,-216,12]],0x191917);
 ring([[-81,0,-65,-65],[-79,56,-215,68],[-69,57,-217,68],[-64,53,-212,66]],0x31261f);
 ring([[-65,53,-211,65],[-53,54,-211,62],[-37,52,-202,59],[-26,49,-177,57],[-16,47,-121,55],[2,45,-84,52],[21,44,-61,51],[39,47,-56,54],[65,51,-61,58],[80,55,-63,61],[89,55,-64,63],[97,53,-63,61],[99,0,0,0]],0x34261f);
 ring([[72,56,-64,61],[78,57,-65,63],[83,56,-64,62]],0x31261f);
 const shoe=new T.BufferGeometry();shoe.setAttribute('position',new T.Float32BufferAttribute(verts,3));shoe.setAttribute('color',new T.Float32BufferAttribute(colors,3));shoe.setIndex(index);shoe.computeVertexNormals();
 const boot=new T.Mesh(shoe,leather);boot.castShadow=true;boot.receiveShadow=true;boot.scale.x=1.16;leg.boot.add(boot)
 }
 return ()=>{for(let fn of bend)fn()}
}


const skinMap=new T.TextureLoader().load(complexion);
skinMap.colorSpace=T.SRGBColorSpace;skinMap.anisotropy=4;
const flesh=new T.MeshStandardMaterial({map:skinMap,emissive:0x2b150f,roughness:.69,color:0xf4dac8,side:T.DoubleSide});
let portions={};
for(let s of [0,-1,1]){
 const data=parts[s],mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(data.p.map(a=>a*.0000109),3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(data.u.map(a=>a/65535),2));
 if(!s){
 let attr=mesh.attributes.position,cc=[];
 for(let i=0;i<attr.count;i++){
 let x=Math.abs(attr.getX(i)),y=attr.getY(i),z=attr.getZ(i);
 let shadow=Math.exp(-((x-.036)**2/.00055+(y+.012)**2/.00017))*Math.min(1,Math.max(0,-z*20));
 let stubble=Math.min(1,Math.max(0,(-y-.087+x*.56)*135))*(.19+.1*Math.sin(i*95))*(z<-.035?1:.25);
 if(x<.025&&Math.abs(y+.079)<.011)stubble=0;
 cc.push(1-shadow*.34-stubble,1-shadow*.33-stubble*.77,1-shadow*.19-stubble*.53)
 }
 mesh.setAttribute('color',new T.Float32BufferAttribute(cc,3));
}
mesh.setIndex(data.index);mesh.computeVertexNormals();portions[s]=mesh
}
// Merge rigid surfaces in local space. Articulated pivots stay separate.
const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.81});
function joinRigid(node){
 const by=new Map();
 for(let o of [...node.children]){
 if(!o.isMesh){joinRigid(o);continue}
 let key=o.material.map?o.material:solidMat;
 if(!by.has(key))by.set(key,[]);by.get(key).push(o)
 }
 for(let [mat,items] of by){
 if(items.length<2)continue;
 let xyz=[],norm=[],uv=[],colors=[],indices=[];
 for(let m of items){
 m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix),n=g.attributes.position.count,base=xyz.length/3;
 xyz.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
 for(let j=0;j<n;j++)colors.push(...m.material.color.toArray());
 for(let j=0;j<(g.index?.count||n);j++)indices.push(base+(g.index?g.index.getX(j):j));
 node.remove(m);g.dispose()
 }
 let g=new T.BufferGeometry();g.setIndex(indices);
 for(let [name,arr,len] of [['position',xyz,3],['normal',norm,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,len));
 node.add(new T.Mesh(g,mat))
 }
}
// Spatial LOD for small projected features. Preserve UV seams through separate texture cells.
function simplified(g,cell){
 const {position:p,uv,normal,color}=g.attributes,remap=[],vert=[],tex=[],cc=[],idx=[],pool=new Map();
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let key=[Math.round(x/cell),Math.round(y/cell),Math.round(z/cell),Math.floor(uv.getX(i)*10),Math.floor(uv.getY(i)*10)].join(',');
  if(!pool.has(key)){pool.set(key,vert.length/3);vert.push(x,y,z);tex.push(uv.getX(i),uv.getY(i));if(color)cc.push(color.getX(i),color.getY(i),color.getZ(i))}
  remap.push(pool.get(key))
 }
 for(let i=0;i<g.index.count;i+=3){let a=remap[g.index.getX(i)],b=remap[g.index.getX(i+1)],c=remap[g.index.getX(i+2)];if(a!==b&&b!==c&&a!==c)idx.push(a,b,c)}
 let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(vert,3));m.setAttribute('uv',new T.Float32BufferAttribute(tex,2));if(cc.length)m.setAttribute('color',new T.Float32BufferAttribute(cc,3));m.setIndex(idx);m.computeVertexNormals();return m
}
const simpler=new Map(Object.entries(portions).map(([k,g])=>[g,simplified(g,k==='0'?.012:.008)]));
function rangeActor(actor){
 let d=cam.position.distanceTo(actor.root.position);
 for(let o of actor.details)o.geometry=d>5?simpler.get(o.fine):o.fine
}
// Facial shape keys use the existing head UVs. Distances are in metres.
function portraitMesh(id){
 const g=portions[0].clone(),attr=g.attributes.position,col=g.attributes.color;
 const blink=attr.clone(),talk=attr.clone(),smile=attr.clone(),gauss=n=>Math.exp(-n*n);
 for(let i=0;i<attr.count;i++){
 let x=attr.getX(i),a=Math.abs(x),y=attr.getY(i),z=attr.getZ(i);
 let jaw=gauss((y+.086)/.038),cheek=gauss((y+.033)/.028)*gauss((a-.045)/.033),front=z<-.05?1:0;
 if(id===1){x*=1+.021*cheek-.078*jaw;z+=front*(.008*gauss(a/.023)*gauss((y+.031)/.018)-.003*cheek);y+=.003*jaw}
 if(id===2){x*=1+.105*jaw+.021*cheek;z-=front*.006*gauss(a/.017)*gauss((y+.033)/.016);y-=.003*cheek}
 const eye=front*gauss((a-.034)/.018)*gauss((y+.011)/.011);
 let wrinkles=id===2&&front?.17*gauss((y+.015+.04*a)/.002)*gauss((a-.04)/.027)+.1*gauss((y-.033-.002*Math.sin(x*62))/.0019):0;
 let fold=gauss((a-.019+.44*(y+.04))/.004)*gauss((y+.059)/.025);
 let v=1-eye*(id===2?.46:.16)-wrinkles-(id===2?.23:0)*fold*front;
 if(id===2&&front){let ageLine=.003*Math.cos(95*x);v-=.12*gauss((y-.023-ageLine)/.0024)*gauss(x/.048)}
 col.setXYZ(i,col.getX(i)*v,col.getY(i)*v,col.getZ(i)*v);
 attr.setXYZ(i,x,y,z);
 const lid=front*T.MathUtils.smoothstep(.023-Math.abs(a-.034),0,.012)*(1-T.MathUtils.smoothstep(Math.abs(y),.006,.017));
 blink.setXYZ(i,x,y-lid*(y+.0012)*.996,z-lid*.001);
 const level=portions[0].attributes.position.getY(i);
 const mouth=gauss(a/.029)*front,lower=1-T.MathUtils.smoothstep(level,-.075,-.071);
 talk.setXYZ(i,x,y-.012*lower*(.65*mouth+.35*jaw)+.0017*mouth*gauss((level+.065)/.006),z+.0028*lower*mouth);
 const corner=front*gauss((level+.072)/.017)*gauss((a-.024)/.013);
 smile.setXYZ(i,x+Math.sign(x)*.003*corner,y+.005*corner,z+.002*corner)
 }
 g.morphAttributes.position=[blink,talk,smile];g.computeVertexNormals();if(!id)finishFace(g);return g
}
function perform(actor,id,t,dt){
 const {root,body,head,eyes,brows,skull,arms,forearms}=actor;
 if(!root.visible)return;
 const geo=actor.hem.geometry,rest=geo.userData.rest,vtx=geo.attributes.position;
 if(!id){
 actor.damp??=1;
 actor.damp=T.MathUtils.lerp(actor.damp,drops.visible?1:.42,1-Math.exp(-dt*.21));
 actor.hem.material.roughness=.84-.29*actor.damp;
 actor.drag??=[0,0];
 for(let s=0;s<2;s++)actor.drag[s]=T.MathUtils.lerp(actor.drag[s],-Math.sin(actor.legs[s].rotation.x),1-Math.exp(-dt*(16-8*actor.damp)));
 for(let i=0;i<vtx.count;i++){
 let j=i*3,x=rest[j],y=rest[j+1],z=rest[j+2],d=Math.max(0,.093-y),s=x<0?0:1;
 let swing=(-.69*Math.sin(actor.legs[s].rotation.x)+.31*actor.drag[s])*d*Math.min(1,Math.abs(x)*11);
 vtx.setXYZ(i,x+.025*d*Math.sin(t*2+y*8),y+(.24-.1*actor.damp)*Math.abs(swing)+hero.duck*.28*d,z+swing+.035*d*hero.gait)
 }
 vtx.needsUpdate=true;geo.computeVertexNormals()
 }
 let dist=pos.distanceTo(root.position),looking=id!==0&&dist<3.1;
 let speaking=looking&&timer>0&&(id===1?msg.startsWith('Mira'):msg.startsWith('Lale'));
 let beat=t*[1.72,1.99,1.44][id]+id,breath=Math.sin(beat),age=id===2,weight=1-Math.exp(-10*dt);
 let turn=0;
 if(looking){
 let x=pos.x-root.position.x,z=pos.z-root.position.z;
 turn=Math.atan2(-x,-z)-root.rotation.y;
 turn=Math.atan2(Math.sin(turn),Math.cos(turn))
 }
 let blink=T.MathUtils.smoothstep(.118-Math.abs((t+id*.73)%(3.94+id*.39)-1.95),0,.104);
 let mouth=speaking?(.16+.84*Math.abs(Math.sin(t*10+Math.sin(t*4))))*(.6+.4*Math.cos(t*3.7)):0;
 actor.voice=T.MathUtils.lerp(actor.voice,mouth,1-Math.exp(-25*dt));
 let express=speaking?.45+.28*Math.sin(t*3):looking?.19:0;
 if(skull.geometry===skull.fine){
 skull.morphTargetInfluences[0]=blink;skull.morphTargetInfluences[1]=actor.voice;skull.morphTargetInfluences[2]=express;
 eyes.scale.y=1-.99*blink;eyes.visible=blink<.85
 }else{eyes.visible=true;eyes.scale.y=1}
 brows.position.y=.0035*express+.0008*breath-.0022*blink;
 head.rotation.y=T.MathUtils.lerp(head.rotation.y,looking?T.MathUtils.clamp(turn,-.85,.85):.076*Math.sin(.63*beat),weight);
 head.rotation.x=.06+(age?.074:0)+.015*breath+(speaking?.068*Math.sin(t*5.6):0)-(looking?.082:0);
 head.rotation.z=(looking?.052:.016)*Math.cos(beat*.72);
 if(id){
 body.position.y=.86+.005*breath;body.rotation.x=(age?-.072:-.017)+.012*breath-(speaking?.042:0);
 body.rotation.y=T.MathUtils.lerp(body.rotation.y,looking?T.MathUtils.clamp(turn*.4,-.32,.32):.05*Math.sin(beat*.55),weight);
 }else body.rotation.y=moving?.063*Math.sin(walk):0;
 for(let i=0;i<2;i++){
 const gesture=id?(i===(age?0:1)&&speaking?.77+.19*Math.sin(t*4.4):looking?.19:0):(i===1?Math.max(0,1-Math.abs(t-actor.reach-.34)/.34):0);
 if(id)arms[i].rotation.x=T.MathUtils.lerp(arms[i].rotation.x,.064+.56*gesture+.02*breath,weight);
 else arms[i].rotation.x+=gesture*.81;
 forearms[i].rotation.x=T.MathUtils.lerp(forearms[i].rotation.x,.135+.93*gesture+(moving&&!id?.18:0),weight);
 arms[i].rotation.z=(i?1:-1)*(.12+.21*gesture);
 forearms[i].palm.rotation.set(.09+.16*gesture,(i?1:-1)*(.43+.31*gesture+.09*breath),(i?1:-1)*(-.08+.09*gesture))
 }
 if(!id)actor.deform()
}

// Dye, nap and vertical wale relief from the same periodic fibre coordinates.
// Original local swatches. No photographs or scans.
function periodFabric(base,ribbed,wear){
 const w=512,h=256,rgb=new Uint8Array(w*h*4),nrm=new Uint8Array(w*h*4);
 let seed=8123;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=(y*w+x)*4,u=x*Math.PI*2/w,v=y*Math.PI*2/h;
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  let fuzz=seed/4294967296-.5,theta=u*(ribbed?68:92)+.17*Math.sin(v*2)+.14*Math.sin(13*v);
  let dip=Math.cos(theta),brushed=.06*Math.cos(7*u+v)+.035*Math.cos(19*u-v*2)+.032*Math.sin(31*v+3*u);
  let k=.88+brushed+fuzz*.21+(ribbed?.128:.058)*dip+.044*Math.cos(v*83+Math.sin(theta)*2);
  for(let ch=0;ch<3;ch++)rgb[i+ch]=Math.min(255,k*((base>>(16-ch*8))&255));
  rgb[i+3]=255;
  nrm[i]=128+(ribbed?47:20)*Math.sin(theta)+fuzz*12;
  nrm[i+1]=128+13*Math.cos(v*83+Math.sin(theta)*2);
  nrm[i+2]=247;nrm[i+3]=255
 }
 function tex(a,color){let m=new T.DataTexture(a,w,h);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.anisotropy=4;if(color)m.colorSpace=T.SRGBColorSpace;m.needsUpdate=true;return m}
 return new T.MeshStandardMaterial({map:tex(rgb,true),normalMap:tex(nrm,false),roughness:wear,side:T.DoubleSide})
}
const corduroy=periodFabric(0x79654e,true,.69),knit=periodFabric(0x645d4d,false,.88),blueCotton=periodFabric(0x647888,false,.93);

function person(x,z,npc){
 const id=npc===2?2:npc?1:0,forearms=[];
 const hair=[0x33241c,0x542c1e,0x8b8276][id];
 const root=group(x,0,z),body=group(0,.86,0,root),cloth=id===2?blueCotton:npc?felt:knit,legs=[],arms=[],wool=id===2?0xddd3bb:npc?0x583926:0x42392f;
 root.scale.set(...[[1,1,1],[.94,.96,.96],[.976,.942,1]][id]);
 function shape(p,g,c,x,y,z,w=1,h=1,d=1,r=0){return part(x,y,z,w,h,d,c,p,g,r)}
 function ball(...a){return shape(a.shift(),oval,...a)}
 function cut(p,c,rows,depth=.76){
 const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),20);
 const a=geo.attributes.position;
 for(let i=0;i<a.count;i++){let y=a.getY(i),x=a.getX(i),z=a.getZ(i),r=1+.017*Math.sin(x*65+2*y)+.022*Math.cos(100*y+12*x);a.setXYZ(i,x*r,y,z*r)}
 geo.computeVertexNormals();return shape(p,geo,c,0,0,0,1,1,depth)
 }
 cut(body,cloth,[[.04,0],[.04,.182],[.08,.186],[.14,.17],[.17,.184],[.21,.177],[.24,.187],[.356,.197],[.437,.207],[.481,.223],[.515,.203],[.55,.158],[.596,.09],[.6,0]],.72);
 cut(body,0x392b21,[[.087,.189],[.14,.185]],.755);
 shape(body,cube,0x967447,0,.116,-.14,.074,.038,.009);
 for(let i=0;i<5;i++)ball(body,id===2?0xe9dec2:0x9e8257,.015,.208+i*.079,-.143-i*.005,.009,.009,.006);
 let head=group(0,.766,-.028,body);head.rotation.x=.062;
 let faceMat=flesh.clone();faceMat.vertexColors=true;faceMat.color.setHex([0xf4dac8,0xf9dbd4,0xe6cec1][id]);
 let identity=portraitMesh(id);simpler.set(identity,simplified(identity,.012));
 shape(head,identity,faceMat,0,0,0,[1,1.034,.954][id],[1.035,.98,1.044][id],1);
 let skull=head.children[0],eyes=group(0,0,0,head),brows=group(0,0,0,head);eyes.scale.x=skull.scale.x;brows.scale.copy(skull.scale);skull.updateMatrixWorld(true);let caster=new T.Raycaster();
 for(let s of [-1,1]){
 if(id){ball(eyes,0xd6c7ae,s*.0335,.0004,-.0864,.0132,.0132,.0132);
 ball(eyes,[0x4d5948,0x623d23,0x506368][id],s*.0335,.0005,-.0986,.006,.006,.001);
 ball(eyes,0x1f1716,s*.0335,.0005,-.0995,.0029,.003,.0009);
 ball(eyes,0xffe5c2,s*.0335-.002,.0025,-.1004,.001,.001,.0006)}
 const brow=[],bi=[],bt=[];
 for(let k=0;k<=18;k++){
 let u=k/18,bx=s*(.013+.046*u),by=.014+.004*Math.sin(u*3)-.002*u,thick=(id?.0026:.0031)*(.13+.87*Math.sin(.24+u*2.88)**.6)*(id?1:.95+.13*Math.cos(99*u))*(1-.35*u);
 for(let side of [-1,1]){
 let y=by+thick*side,start=skull.localToWorld(new T.Vector3(bx,y,-.2)),dir=new T.Vector3(0,0,1).transformDirection(skull.matrixWorld);
 caster.set(start,dir);let hit=caster.intersectObject(skull)[0];brow.push(bx,y,hit?skull.worldToLocal(hit.point).z-.0021:-.102);bt.push(u,side===1?1:0)
 }
 let i=k*2;if(k>0)bi.push(i-2,i-1,i,i,i-1,i+1)
 }
 let arch=new T.BufferGeometry();arch.setAttribute('position',new T.Float32BufferAttribute(brow,3));arch.setAttribute('uv',new T.Float32BufferAttribute(bt,2));arch.setIndex(s<0?bi.reverse():bi);arch.computeVertexNormals();shape(brows,arch,hair,0,0,0);
 if(id)ball(head,hair,s*.068,.025,.013,.016,.047,.055);
 if(id)ball(head,hair,s*.071,.006,-.026,.006,.024,.013);
 }
 if(id)ball(head,hair,0,.015,.057,.076,.079,.062);
 if(id===0){
 ball(head,0x292e2a,0,.047,-.086,.082,.008,.064);
 cut(head,0x242b26,[[.044,.102],[.055,.103]],1.31);
 }else{
 const crown=cut(head,hair,[[.041,.089],[.066,.102],[.09,.096],[.121,.074],[.139,.041],[.143,0]],1.21);crown.position.z=.016;
 ball(head,hair,0,.017,.068,.099,.11,.089);
 for(let s of [-1,1]){
 ball(head,hair,s*.077,.037,.008,.027,.077,.077,-s*.09);
 ball(head,hair,s*.048,.062,-.057,.062,.031,.054,-s*.32);
 for(let k=id===2?6:0;k<13;k++){
 let f=k/12;
 const curve=new T.CatmullRomCurve3([
 new T.Vector3(s*.004,.086-.026*f,-.103),
 new T.Vector3(s*.042,.091-.039*f,-.114+.009*f),
 new T.Vector3(s*.077,.069-.037*f,-.088+.009*f),
 new T.Vector3(s*.094,.038-.025*f,-.048)
 ]);
 shape(head,new T.TubeGeometry(curve,9,.0029,4,false),id===2?(k%3===0?0x968a7a:0x897b6a):(k%3===0?0x623727:0x4a291f),0,0,0)
 }
 }
 if(id===1){
 ball(head,0x462219,0,.007,.154,.079,.071,.064);
 ball(head,0x542c1e,.036,.07,-.066,.07,.03,.048,-.36);
 }else{
 let frame=new T.TorusGeometry(.026,.00165,5,26);
 for(let s of [-1,1]){
 shape(head,frame,0x514436,s*.032,-.003,-.118);
 shape(head,cube,0x514436,s*.058,.001,-.063,.003,.003,.116)
 }
 ball(head,0x514436,0,0,-.119,.009,.002,.002);
 }
 }
 cut(body,id===2?0xded4c2:npc?coat:felt,[[.553,.108],[.579,.124],[.607,.104],[.625,.114],[.64,.09],[.65,.041]],.93);
 if(!npc)shape(body,linen,0x744939,.047,.461,-.143,.043,.121,.015,.2);
 for(let s of [-1,1]){

 shape(body,linen,wool,.117*s,.011,-.124,.064,.047,.012,s*.045);
 let arm=group(s*.205,.514,0,body);arms.push(arm);
 let elbow=group(0,-.292,0,arm);forearms.push(elbow);
 cut(elbow,cloth,[[-.277,0],[-.277,.054],[-.234,.054],[-.188,.061],[-.086,.064],[-.043,.059],[-.025,.067],[.021,.061],[.042,0]],1.12);
 if(npc){let sleeve=cut(arm,cloth,[[-.334,0],[-.311,.066],[-.285,.061],[-.261,.071],[-.234,.062],[-.202,.069],[-.149,.079],[-.083,.085],[-.041,.087],[.001,.071],[.031,.052],[.039,0]],1.12);
 const sa=sleeve.geometry.attributes.position;
 for(let j=0;j<sa.count;j++){
 let x=sa.getX(j),y=sa.getY(j),z=sa.getZ(j);
 let drop=T.MathUtils.smoothstep(y,-.178,.019);
 sa.setXYZ(j,x-s*.027*drop,y-drop*(.026+x*s*.55)+.009*Math.sin(x*27+z*22),z)
 }
 sleeve.geometry.computeVertexNormals()}
 cut(elbow,wool,[[-.263,.057],[-.232,.057]],1.13);
 arm.rotation.z=s*.08;
 const palm=group(0,-.264,0,elbow);elbow.palm=palm;palm.name='hand['+s+']';
 shape(palm,portions[s],flesh,0,0,0,1.06,1.025,1.08);
 cut(elbow,0xb19e7e,[[-.289,.043],[-.27,.048],[-.256,.047]],1.07);
 ball(elbow,0x957b57,.056*s,-.251,.014,.006,.007,.007);
 let leg=group(s*.093,.865,0,root);legs.push(leg);
 if(npc)cut(leg,0x343c40,[[-.46,.071],[-.425,.077],[-.39,.086],[-.36,.071],[-.169,.09],[-.067,.086],[0,.08],[.028,.071]],1.11);
 let knee=group(0,-.417,0,leg);leg.knee=knee;
 if(npc)cut(knee,0x374042,[[-.323,.062],[-.263,.075],[-.169,.073],[-.074,.082],[.008,.079],[.03,.067]],1.13);

 const boot=group(0,-.35,0,knee);leg.boot=boot;
 if(npc)shape(boot,linen,0x34261f,0,-.036,-.058,.071,.048,.137);
 if(npc)shape(boot,linen,0x191917,0,-.082,-.058,.073,.014,.14)
 }
 if(!npc){
 shape(body,linen,0x604330,-.12,.048,.18,.143,.12,.047);
 shape(body,linen,0x544133,-.12,.101,.219,.149,.055,.019);
 for(let s of [-1,1])shape(body,linen,0x37281b,-.12+s*.086,.049,.238,.012,.07,.006);
 }
 root.name='root';body.name='body';head.name='head';
 for(let i of [0,1]){
 const s=i?1:-1;
 for(let [joint,name] of [[arms[i],'arms'],[forearms[i],'forearms'],[legs[i],'legs'],[legs[i].knee,'knee'],[legs[i].boot,'boot']])joint.name=name+'['+s+']';
 function seam(p,c,r,pts){const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(s*x,y,z)));shape(p,new T.TubeGeometry(curve,12,r,5,false),c,0,0,0)}



 for(let j=0;j<3;j++)seam(forearms[i],cloth,.006,[[-.049,-.034-j*.017,.033],[.006,-.052-j*.021,.068],[.05,-.047-j*.023,.04]]);
 if(!id){

 ball(body,0xb28853,-.12+s*.086,.033,.247,.006,.006,.003)
 }
 }
 const hem=tailoring(body,head,arms,id,cloth,shape,ball,cut);body.remove(hem);joinRigid(root);body.add(hem);if(!id)faceDetails(skull,head,eyes,brows);root.traverse(o=>{if(o.isMesh)o.castShadow=o.parent===body||o.parent===head||legs.includes(o)});
 let details=[];root.traverse(o=>{if(simpler.has(o.geometry)){o.fine=o.geometry;details.push(o)}});
 const deform=npc?null:fitHero(body,legs,arms);return {deform,hem,root,body,legs,arms,head,details,skull,brows,eyes,forearms,voice:0,reach:-10}
}



function animateStride(dt){
 const blend=1-Math.exp(-dt*13);
 hero.gait=T.MathUtils.lerp(hero.gait||0,moving?1:0,blend);
 hero.duck=T.MathUtils.lerp(hero.duck||0,quiet?1:0,blend);
 const floorLift=rooms.some(r=>Math.abs(pos.x-r.X)<3.91&&Math.abs(pos.z-r.Z)<5.88)?.044:(Math.abs(pos.z-8)<1.04&&pos.x< -5.5&&pos.x> -7.12?.033:0);
 hero.floor=T.MathUtils.lerp(hero.floor||0,floorLift,1-Math.exp(-dt*26));
 let m=hero.gait,q=hero.duck,reach=.226*m,hip=.863-.13*q-m*(.006+.031*Math.sin(walk)**2);
 for(const leg of hero.legs)leg.scale.x=Math.min(1,hero.body.scale.x*1.07);
 hero.body.position.y=hip+hero.floor-.005+Math.sin(phase*2)*.005;
 hero.body.rotation.x=-.046-.28*q-.057*m;
 hero.body.rotation.z=.031*m*Math.cos(walk);
 for(let i=0;i<2;i++){
 const leg=hero.legs[i],p=walk+i*Math.PI,z=Math.sin(p)*reach,lift=.097*m*Math.max(0,Math.cos(p))**2;
 const h=hip-.096-lift,a=.417,b=.35,d=Math.min(a+b,Math.hypot(h,z));
 const flex=Math.acos(T.MathUtils.clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
 leg.position.y=hip+hero.floor;
 leg.position.x=(i?1:-1)*(.081+.013*(1-m)+.005*Math.sin(p));
 leg.rotation.x=Math.atan2(z,h)+Math.atan2(b*Math.sin(flex),a+b*Math.cos(flex));
 leg.knee.rotation.x=-flex;
 leg.boot.rotation.x=flex-leg.rotation.x+lift*(Math.sin(p)*2.8-1.7);
 leg.boot.rotation.y=(i?-1:1)*.084;
 hero.arms[i].rotation.x=.045-.38*m*Math.sin(p)+.125*q;
 }
}

// Tailoring lives on existing game pivots. u runs across a panel, v from neck to hem.
function tailoring(body,head,arms,id,cloth,shape,ball,cut){
 const sin=Math.sin,cos=Math.cos,pi=Math.PI;
 function patch(p,mat,n,m,fn){
  const g=new T.PlaneGeometry(1,1,n,m),a=g.attributes.position;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)a.setXYZ(j*(n+1)+i,...fn(i/n,j/m));
  g.computeVertexNormals();return shape(p,g,mat,0,0,0)
 }
 function cord(p,c,r,pts){
  const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
  shape(p,new T.TubeGeometry(path,16,r,5,false),c,0,0,0)
 }
 function textile(hex){
 const mat=coat.clone();mat.side=T.DoubleSide;mat.roughness=.86;mat.color.setHex(hex);return mat
 }
 const twill=textile([0xacc2c9,0xf7bd86,0xfff3dc][id]);
 const trim=[0x242d2e,0x68422c,0x908369][id];
 // A woven linen swatch for the shawl, scarf and apron
 const fabric=document.createElement('canvas');fabric.width=fabric.height=256;
 const ctx=fabric.getContext('2d');
 ctx.fillStyle=['#623b30','#b68d5a','#dfd8c1'][id];ctx.fillRect(0,0,256,256);
 for(let i=0;i<256;i++){
 ctx.fillStyle=i%3?'#130e1215':'#fff7d627';ctx.fillRect(0,i,256,1);
 ctx.fillStyle=i%5?'#120e0d0b':'#ffedca2c';ctx.fillRect(i,0,1,256);
 if(id===1&&(i%64<9||i%64===14)){ctx.fillStyle='#32161848';ctx.fillRect(i,0,1,256);ctx.fillRect(0,i,256,1)}
 }
 twill.map=new T.CanvasTexture(fabric);twill.map.colorSpace=T.SRGBColorSpace;twill.map.anisotropy=4;twill.color.setHex(0xffffff);

 // Repair stitched around each elbow on the upper-arm side of the articulation.
 if(!id){
  const repair=periodFabric(0x594032,false,.86);
  for(let i=0;i<2;i++){
   let s=i?1:-1,limb=arms[i];
   function place(u,v){
    let a=(u-.5)*1.91+s*.36,r=.076+.003*cos(11*v);
    return [r*sin(a),-.18-.125*v-.009*sin(u*pi)+.029*Math.pow(2*u-1,4)*(2*v-1),r*1.15*cos(a)]
   }
   patch(limb,repair,12,12,place);
   for(let k=0;k<9;k++)for(let side of [.06,.94]){
    let v=.06+.1*k;
    cord(limb,0xba9b72,.00165,[place(side,v),place(side,v+.056)])
   }
  }
  // Front panels diverge from the softer knitted back below the collar.
  for(let s of [-1,1]){
   patch(body,corduroy,18,18,(u,v)=>{
    let a=u*1.34,r=.186+.033*sin(v*pi),w=.009*sin(15*u+v*5)*sin(v*pi);
    return [s*(r*sin(a)+.005),.539-.395*v-.052*u*(1-v),-(r*.746+w)*cos(a)-.011]
   });
   patch(body,knit,12,10,(u,v)=>[s*(.048+.069*u+.037*v),.565-.05*u-.103*v,-.101-.046*v+.067*u+.034*v*u]);
  }
  // An asymmetric back yoke drapes over the dropped sleeve head.
  patch(body,knit,40,14,(u,v)=>{
   let a=u*2-1,x=a*(.092+.11*Math.sin(v*1.75)),y=.584-.137*v-.066*a*a;
   return [x,y,.102+.075*sin(v*1.58)-.088*Math.pow(a,2)+.004*cos(20*a)*v]
  });
  cord(body,0x423828,.003,Array.from({length:22},(_,i)=>{let a=i/10.5-1;return [a*.202,.447-.066*a*a,.178-.088*a**2+.004*cos(20*a)]}));
  const hide=repair.clone();hide.color.setHex(0xb4a594);
 const sling=(u,v)=>[.129-.256*v+.047*(u-.5),.541-.417*v+.016*(u-.5),.092+.094*sin(2.04*v)+.026*sin(6*v)-.013*(u-.5)];
 patch(body,hide,4,40,sling);
 for(let k of [.045,.955])cord(body,0x35251c,.0021,Array.from({length:24},(_,i)=>sling(k,i/23)));
 // Satchel piping and saddle stitching follow a curved, weathered flap.
  patch(body,repair,22,14,(u,v)=>[-.263+.284*u,.158-.115*v-.029*sin(pi*u)*v,.216+.034*sin(v*1.9)-.017*(2*u-1)**4]);
  for(let i=0;i<20;i++){
   const edge=u=>[-.26+.281*u,.048-.029*sin(pi*u),.251-.017*(2*u-1)**4];
   cord(body,0xc5a576,.0015,[edge(i/20),edge((i+.56)/20)])
  }
  for(let s of [-1,1]){
   let x=-.12+s*.088;
   for(let k of [-1,1])cord(body,0xb79655,.003,[[x+k*.017,.004,.253],[x+k*.017,.039,.253],[x,.039,.253]]);
   cord(body,0xb79655,.003,[[x-.017,.005,.253],[x+.017,.005,.253]])
  }
 }
 // Swept comb lines follow the head from temples to nape.
 if(id)for(let s of [-1,1])for(let j=0;j<16;j++){
 const f=j/15,r=.079-.026*f;
 cord(head,[[0x37271e,0x261c16,0x493022],[0x49291f,0x653724,0x7e4630],[0x918372,0x766757,0xb4a591]][id][j%3],.0026,[
 [s*.052,.068-f*.024,-.078],[s*(r+.01),.046-.042*f,-.037],[s*(r+.007),.018-.042*f,.032],[s*(r-.012),-.009-.035*f,.084],[s*(.039-.031*f),-.036-.021*f+.006*sin(4*j),.111-.01*f]])
 }
 if(!id){
 // Low peaked cap with eight raised seams, pulled forward on the left.
 const crown=(u,v)=>{const t=2*pi*u,k=sin(v*pi*.61),r=k*(1-.042*cos(8*t));
 return [.113*r*sin(t)-.014*(1-v),.139-.088*Math.pow(v,1.7)+.006*sin(t)*v,.136*r*cos(t)-.024*sin(pi*v)]};
 let capFabric=cloth.clone();capFabric.side=T.DoubleSide;patch(head,capFabric,64,12,crown);
 for(let i=0;i<8;i++)cord(head,0x34413e,.0017,Array.from({length:9},(_,k)=>crown(i/8,k/8)));
 ball(head,0x302c22,-.014,.141,0,.009,.004,.009);
 // The two tails fall at different lengths over the shoulder and coat.
 for(let k=0;k<2;k++)patch(body,twill,10,18,(u,v)=>[
 .005+.081*u+.059*sin(v*1.95)+k*.012,.601-(k?.192:.292)*v+.015*u,
 .091+.103*sin(v*2.1)-.033*u+.009*cos(u*12+v*2)+k*.012]);
 }else if(id===1){
 const wrap=(u,v)=>{let a=2*pi*u,r=.111+.201*Math.sin(v*1.48)+.009*cos(a*11+v*3);
 return [sin(a)*r,.61-.248*v-.089*v*cos(a+.8)-.114*v*Math.pow(Math.max(0,-cos(a-.4)),4),cos(a)*(.099+.107*sin(v*1.76)+.009*cos(7*a))]};
 patch(body,twill,72,16,wrap);
 for(let j=0;j<52;j++){
 let [x,y,z]=wrap(j/52,1);
 cord(body,trim,.0023,[[x,y,z],[x*1.016,y-.012,z*1.01],[x+.003,y-.026-.006*sin(j),z]])
 }
 ball(body,0xcfa25c,-.09,.465,-.192,.022,.022,.009);
 }else{
 for(let s of [-1,1])patch(body,twill,9,10,(u,v)=>[s*(.012+.069*u+.023*v),.582-.105*v-.011*u,-.124-.06*v+.031*u]);
 // Cloth cap with turned brim and gathered back, tied work apron.
 patch(head,twill,48,10,(u,v)=>{let a=u*2*pi,r=sin(pi*.53*v);return [.113*r*sin(a),.158-.077*v*v-.028*v*cos(a),.148*r*cos(a)+.013]});
 patch(head,twill,44,5,(u,v)=>[.107*sin((u-.5)*2.8),.121-.044*v-.017*cos(u*6.28),-.151+.102*Math.pow(2*u-1,2)+.009*v]);
 patch(body,twill,32,27,(u,v)=>{
 let x=(2*u-1)*(.111+.121*v+.016*sin(5*v)),y=.429-.894*v-.019*sin(pi*u);
 return [x,y,-.168+.059*(2*u-1)**2-.092*v+.012*cos(21*u+v*3)*v+.004*sin(43*v+u*5)]
 });
 for(let s of [-1,1])patch(body,twill,5,12,(u,v)=>[s*(.127-.055*v+.04*(u-.5)),.572-.17*v,-.092-.075*Math.sin(2.34*v)-.029*v]);
 const pocket=twill.clone();pocket.color.setHex(0xdacdb5);patch(body,pocket,16,8,(u,v)=>[.005+.132*u,-.025-.118*v-.009*sin(pi*u),-.246+.025*u*u+.007*sin(7*u)]);
 for(let k of [-1,1])cord(body,trim,.002,[[.005,-.025+k*.003,-.239],[.066,-.034+k*.003,-.236],[.137,-.025+k*.003,-.214]]);
 }
 for(let j=0;j<(id===2?1:3);j++)patch(body,twill,52,6,(u,v)=>{
 let a=2*pi*u,r=.093+.012*sin(pi*v)+.007*(2-j);
 return [r*sin(a),.637-.027*j-.033*v+.006*sin(a+j*.6)-.031*Math.max(0,-cos(a)),r*cos(a)]});
 // Independently moving, pleated skirt. Double-sided, below belt, no added skeleton.
 const tails=(id?cloth:corduroy).clone();tails.side=T.DoubleSide;tails.vertexColors=true;
 const panel=patch(body,tails,64,14,(u,v)=>{
 let a=(u-.5)*pi*1.997,r=.187+(id?.099:.078)*Math.sin(v*1.55)+(id?0:.019*Math.sin(Math.PI*Math.min(1,v*2.36)))+v*(.018*sin(a*9+v)+.009*cos(a*14-v*2));
 return [sin(a)*r,.092-v*[.496,.577,.628][id]+v*v*(.008*cos(6*a)+.016*sin(a)),cos(a)*r*.767]
 });
 const col=[];
 for(let j=0;j<=14;j++)for(let k=0;k<=64;k++){
 let f=j/14,a=k*pi/32,stain=.63+.34*sin(f*2.9)+.056*cos(9*a+f)-.19*T.MathUtils.smoothstep(f+.04*cos(8*a),.81,1);
 col.push(stain,stain,stain*.97)
 }
 panel.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
 panel.geometry.userData.rest=panel.geometry.attributes.position.array.slice();
 return panel
}

let hero=person(0,12),mira=person(3,2.83,true);mira.root.rotation.y=Math.PI-.28;
let thread=group(-3,.96,8),flask=group(3,1,2);

const winding=new T.CylinderGeometry(1,1,1,32);
part(0,0,0,.113,.276,.113,0xb75e2e,thread,winding);
for(let k=0;k<24;k++){
 const r=.114+.004*Math.cos(k*.77);
 part(0,k*.011-.127,0,r,.009,r,k%3?0xdd8546:0xc06e37,thread,winding,.025*Math.sin(k*.4))
}
for(let s of [-1,1])part(0,.15*s,0,.149,.028,.149,0xe4c695,thread,winding);
part(0,.165,0,.03,.002,.03,0x33251c,thread,winding);
part(0,0,0,.11,.39,.15,0x759491,flask);part(0,.23,0,.08,.08,.09,warm,flask);
let rain=new Float32Array(1520*6),rg=new T.BufferGeometry();
for(let i=0;i<rain.length;i+=6){rain[i]=rand()*28-14;rain[i+1]=rand()*13;rain[i+2]=rand()*28-14}
rg.setAttribute('position',new T.BufferAttribute(rain,3));let drops=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xd3e9ec,transparent:true,opacity:.23,depthWrite:false}));drops.frustumCulled=false;scene.add(drops);
let band=group(0,0,-10);
for(let k=0;k<4;k++)part(0,.023,-k*3.4,13,.03,.065,warm,band);
// Local synthesis, activated only by a player gesture.
let audio;
function ring(n){
 if(!audio)return;
 for(let ratio of [1,2.01,3.96]){
 let osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.frequency.value=[0,293.66,369.99,440][n]*ratio;
 gain.gain.setValueAtTime(.062/ratio,t);gain.gain.exponentialRampToValueAtTime(.0001,t+1.8/ratio);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+2)
 }
}
const bell=group(0,1.34,-22);
part(0,0,0,.55,.48,.55,0xb58b4e,bell,new T.CylinderGeometry(.3,.61,1,16));
part(0,-.24,0,.76,.09,.76,0xd9a254,bell,new T.CylinderGeometry(.5,.5,1,16));
part(0,-.32,0,.084,.12,.084,0x493727,bell,oval);
for(let s of [-1,1])part(s*.51,1.29,-22,.08,1.1,.1,0x392f27,scene);
part(0,1.81,-22,1.16,.12,.12,0x392f27,scene);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=96;
const ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,2,48,48,48);
grad.addColorStop(0,'#070b0ede');grad.addColorStop(1,'#070b0e00');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
for(let [p,x,z,size] of [[hero.root,0,0,1.45],[mira.root,0,0,1.45],[scene,-3,8,2.9],[scene,3,2,2.9],[scene,0,-22,2.9]]){
 let blob=new T.Mesh(new T.PlaneGeometry(size,size*.83),shade);blob.rotation.x=-Math.PI/2;blob.position.set(x,.016,z);p.add(blob)
}
let keys={},mode,stage,food,water,energy,risk,bag,msg,timer,yaw,pitch,walk,phase,step,carry,quiet,moving;
const pos=hero.root.position,targets=[[-3,8,'İPLİK'],[3,2.83,'MİRA'],[3,2.83,'MİRA'],[0,-22,'ÇAN'],[0,-22,'ÇAN']],goals=['Makarayı al','Mira ile konuş','İpliği ezgiyle takas et','Sessizce çana ulaş','Üç sesi sırayla çal'];
function say(s,t=4){msg=s;timer=t}
function start(){
 if(mode&&window.AudioContext){audio??=new AudioContext();audio.resume()}
 completed.clear();$('map').hidden=true;mode='play';stage=step=risk=yaw=walk=phase=timer=0;hero.reach=-10;hero.gait=hero.duck=0;hero.root.rotation.y=0;pitch=.13;food=52;water=50;energy=100;bag=quiet=moving=false;carry=0;
 pos.set(0,0,12);thread.visible=flask.visible=true;keys={};$('panel').hidden=true;$('hud').hidden=false;camera()
}
function finish(win){
 mode=win?'won':'lost';$('panel').hidden=false;$('hud').hidden=true;
 $('label').textContent=win?'SON　 /　 VADİ':'YANKI　 /　 GECE';
 $('title').textContent=win?'Geçit açıldı':'Sesin duyuldu';
 $('story').textContent=win?'Çanın üçüncü sesi sisin içinde kayboldu. Mira ile vadiye ulaştınız. Cebinde hâlâ onun diktiği küçük bir mendil var.':'Avludaki yankı ezgiyi bastırdı. Altın çizgiler arasında C ile sessiz yürü.';
 $('go').textContent='R　 /　 YENİDEN BAŞLA';$('note').textContent='ESCAPE　 /　 CAMP ZERO'
}
$('go').onclick=start;
function near(){let [x,z]=targets[stage];return Math.hypot(x-pos.x,z-pos.z)<2.22}
function act(){
 if(!near())return say('Elmas işaretine yaklaş.',1.5);
 if(stage===0){thread.visible=false;carry=1;say('Yün iplik  +1　 ·　 I ile çantana bak.')}
 else if(stage===1)say('Mira — “İkimizin de paltosunu onarabilirim. İpliği verirsen çanın ezgisini öğretirim.”　[E] Takas',30);
 else if(stage===2){carry=2;flask.visible=false;say('Mira — “Biraz ekmek ve su al. Ezgi üç ses. Altın çizgilerde C tuşunu basılı tut.”',7)}
 else if(stage===3){timer=0;step=0}
 else return;
 stage++
}
const song=[2,1,3];
onkeydown=e=>{
 keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyR'||(mode==='intro'&&e.code==='Enter')){start();return}
 if(mode!=='play')return;
 if(e.code==='KeyG'){detail=(detail+1)%3;settings()}
 if(e.code==='KeyN')offset+=Math.PI;
 if(e.code==='KeyM'){$('map').hidden=!$('map').hidden;diagram()}
 if(e.code==='KeyI'){bag=!bag;timer=0}
 if(e.code==='KeyE'){if(near()||nearTask)hero.reach=phase;bag=false;nearTask?visit():act()}
 if(carry===2&&e.code==='KeyF'){food=water=100;energy=100;carry=0;bag=false;say('Azık paylaşıldı. Kondisyon yenilendi.')}
 if(stage===4&&near()&&/^Digit[123]$/.test(e.code)){
 ring(+e.key);if(+e.key===song[step]){if(++step===3)finish(true);else say('Doğru ses',.5)}
 else{step=0;risk+=35;say('Uyumsuz ses. Diziyi baştan çal.',1.4);if(risk>=100)finish(false)}
 }
};
onkeyup=e=>delete keys[e.code];onblur=()=>keys={};
canvas.onmousemove=e=>{if(mode==='play'&&e.buttons===1){yaw-=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.004,-.07,.5)}};
function camera(){
 let c=Math.cos(yaw),s=Math.sin(yaw),d=3.18;

 for(let b of blocks){
 if(!b.high||!overlap(pos.x,pos.z,b,4))continue;
 for(let l=.15;l<d;l+=.09)if(overlap(pos.x+s*l+c*.47*Math.min(l,1),pos.z+c*l-s*.47*Math.min(l,1),b,.12)){d=Math.max(.13,l-.11);break}
 }
 hero.root.visible=d>.85;

 cam.position.set(pos.x+s*d+c*.47*Math.min(d,1),1.52+d*Math.sin(pitch)+.29-(quiet?.22:0),pos.z+c*d-s*.47*Math.min(d,1));
 cam.rotation.set(-pitch-.07,yaw,0,'YXZ');cam.updateMatrixWorld()
}
function update(dt){
 timer-=dt;let key=k=>Number(!!keys[k]);
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*2;
 let f=key('KeyW')-key('KeyS'),r=key('KeyD')-key('KeyA'),len=Math.hypot(f,r);
 quiet=!!keys.KeyC;moving=len>0;
 let run=moving&&!quiet&&keys.ShiftLeft&&energy>3,spd=quiet?1.95:run?5.3:3.32;
 energy=T.MathUtils.clamp(energy+dt*(run?-21:9),0,100);
 if(moving){
 let dx=(r*Math.cos(yaw)-f*Math.sin(yaw))/len,dz=(-f*Math.cos(yaw)-r*Math.sin(yaw))/len;
 travel(dx*spd*dt,dz*spd*dt);
 for(let [x,z] of [[-3,8],[3,2],[3,2.83],[0,-22]]){
 let a=pos.x-x,b=pos.z-z;if(Math.abs(a)<.94&&Math.abs(b)<.78){if(.94-Math.abs(a)<.78-Math.abs(b))pos.x=x+(Math.sign(a)||1)*.94;else pos.z=z+(Math.sign(b)||1)*.78}}
 turnBody(Math.atan2(-dx,-dz),dt);walk+=dt*spd*3.36;food=Math.max(0,food-dt*.43);water=Math.max(0,water-dt*(run?1.38:.67))
 }else turnBody(yaw,dt);
 nearTask=tasks.find(a=>Math.hypot(a.x-pos.x,a.z-pos.z)<1.86);if(!$("map").hidden)diagram();let zone=Math.abs(pos.x)<7&&pos.z<-10&&pos.z>-20.2;
 risk=T.MathUtils.clamp(risk+dt*(zone&&moving&&!quiet?(run?72:43):stage===4?0:-14),0,100);
 if(risk>=100)return finish(false);
 camera();
 let [x,z,label]=targets[stage],v=new T.Vector3(x,stage===1||stage===2?2.21:1.62,z).project(cam);
 let m=$('mark'),away=v.z>1||Math.abs(v.x)>.94;
 m.style.left=away?'50%':(50+v.x*50)+'%';m.style.top=away?'29%':Math.max(22,Math.min(78,50-v.y*50))+'%';m.textContent=away?'DÖN · '+label:label;
 $('chapter').textContent='ÇAN SESİ　 /　 0'+(stage+1)+' — 05';
 $('goal').textContent=goals[stage];
 let cap=food+water>=85?3:2;
 $('stats').innerHTML='Besin '+Math.ceil(food)+'　 Su '+Math.ceil(water)+'　 Güç '+Math.ceil(energy)+'<br><b>Yankı '+Math.round(risk)+'%　'+(quiet?'Sessiz':'')+'</b><br>Çanta '+carry+'/'+cap+(carry===2?'　 F · Azık':'');
 $('cue').textContent=bag?'Çanta　 /　 '+['Boş','Yün iplik','Ekmek ve su · F ile kullan'][carry]+(stage>=3?'　 /　 Ezgi 2 · 1 · 3':''):
 nearTask&&timer<=0?'E  /  '+(completed.has(nearTask.id)?'Tamamlandı':actions[nearTask.id]):timer>0&&(!near()||stage===2||stage===4)?msg:near()?stage===4?'2 ♢　1 △　3 ○　 /　 Rakam tuşları　 '+step+' / 3':'E　 /　 '+goals[stage]:zone?'C basılı tut　 ·　 Yankı %100 olursa geçit kapanır':stage===3?'C　 /　 Altın çizgiler arasında sessiz yürü':''
}
// Weather and light in world coordinates. No reflection camera or extra scene pass.
const rainTime={value:0},skyLum={value:1},floorFocus={value:new T.Vector3()};
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
warm.color.setRGB(4.2,2.39,.87);
lit.emissive.setRGB(1.58,.76,.26);lit.opacity=.61;
mud.bumpScale=.015;mud.color.setHex(0xb5bab9);
const fieldCode=`
uniform float weatherT;
uniform float sunlight;
uniform vec3 feet;
varying vec3 place;
float hash21(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float n2(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);}
float lampPath(vec3 ray,vec3 lamp){
 vec3 v=normalize(lamp-place);float dy=abs(v.y-ray.y);
 return exp(-85.*length(v.xz-ray.xz)-6.*dy)*1.7 + .21*exp(-30.*length(v.xz-ray.xz));
}
float impact(vec2 p){
 vec2 q=floor(p);float f=hash21(q);
 float age=fract(weatherT*1.25+f*98.);float radius=length(fract(p)-vec2(.29+.42*f,.32+.36*hash21(q+8.)));
 return (1.-smoothstep(.005,.026,abs(radius-.31*age)))*(1.-age)*step(.48,f);
}`;
for(let mat of [mud]){
 mat.customProgramCacheKey=()=>mat===mud?'earth-v3':'pools-v3';
 mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{weatherT:rainTime,sunlight:skyLum,feet:floorFocus});
 shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 vec4 localPos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 localPos=instanceMatrix*localPos;
 #endif
 place=(modelMatrix*localPos).xyz;
 #include <project_vertex>`);
 shader.fragmentShader=fieldCode+'\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 vec2 pathUV=place.xz;
 float grainWet=n2(pathUV*1.67)+.45*n2(pathUV*5.3)+.16*n2(pathUV*16.);
 float track=1.-smoothstep(.071,.32,abs(abs(place.x+.16*sin(place.z*.33))-1.26));
 float fringe=smoothstep(21.,32.,pathUV.y)*(1.-smoothstep(74.,89.,pathUV.y))*(1.-smoothstep(11.,19.,abs(pathUV.x)));
 float lane=abs(pathUV.x-.38*sin(.24*pathUV.y))+.32*(grainWet-.8);
 float shoulder=fringe*smoothstep(1.,2.35,lane);
 float pathWet=fringe*(1.-smoothstep(.05,.46,abs(lane-.83)));
 float hollow=n2(pathUV*.78+vec2(3.,-2.));
 float grit=n2(pathUV*34.);
 float basin=.52*grainWet+.62*hollow+.14*track+.04*grit+.17*pathWet-.34*shoulder;
 float saturated=smoothstep(.55,1.03,basin);
 float film=smoothstep(.84,1.02,basin);
 roughnessFactor=mix(.94,.49,saturated)-.19*film;
 diffuseColor.rgb*=mix(1.17,.55,saturated)*(1.-.22*track)*(.79+.34*grit);
  `).replace('#include <opaque_fragment>',`
 diffuseColor.rgb*=mix(vec3(1.),vec3(.33,.53,.26),shoulder);
 vec3 viewRay=normalize(place-cameraPosition);
 float rings=impact(place.xz*2.5);
 vec3 R=reflect(viewRay,normalize(vec3(.075*(n2(place.xz*18.)-.5)+.034*rings,1.,.077*(n2(place.zx*22.)-.5))));
 float grazing=pow(clamp(1.-R.y,0.,1.),2.);
 vec3 sky=vec3(.26,.355,.42)*(.18+sunlight*.9);
 float wallDist=(sign(R.x)*7.-place.x)/(abs(R.x)<.001?.001:R.x);
 vec3 hit=place+R*wallDist;
 float win=0.;
 if(wallDist>0.&&wallDist<50.&&abs(place.x)<7.&&hit.y<3.54){
 float roomZ=hit.x>0.?7.0:8.0;
 float gap=min(abs(hit.z-roomZ),abs(hit.z-roomZ+14.));
 if(gap<6.){
 sky*=.11;
 float door=(1.-smoothstep(.79,1.19,gap))*(1.-smoothstep(1.92,2.54,hit.y));
 sky+=vec3(.56,.245,.085)*door;
 win=smoothstep(1.98,2.18,gap)*(1.-smoothstep(4.9,5.24,gap))*smoothstep(1.07,1.36,hit.y)*(1.-smoothstep(2.31,2.69,hit.y));
 win*=.79+.21*sin(gap*12.);
 }}
 vec3 amber=vec3(1.,.46,.137);
 float shine=lampPath(R,vec3(-1.62,3.39,6.))+lampPath(R,vec3(3.62,3.39,-4.))+lampPath(R,vec3(-2.62,3.39,-21.));
 float sheen=(.024+.16*saturated+.42*film)*(.15+.86*grazing)*(.75+.27*n2(place.xz*4.6));
 vec3 glint=sheen*(sky+amber*(win*.71+shine*1.8)+rings*.08*film);
 outgoingLight+=glint/(1.+glint*.77);
 float opening=exp(-.09*pow(abs(pathUV.x+.86*sin(pathUV.y*.39)),2.));
 outgoingLight*=1.-.52*shoulder;
 outgoingLight+=fringe*opening*vec3(.19,.117,.053)*sunlight*(.18+.82*saturated)*(.39+.61*n2(pathUV*.59));
 float contact=1.-.66*exp(-5.*dot(place.xz-feet.xz,place.xz-feet.xz));
 outgoingLight*=contact*(.65+.35*smoothstep(0.,1.4,abs(abs(place.x)-7.)));
 #include <opaque_fragment>`)
 }
}
// A procedural overcast vault, tinted by the same daylight value as the fog.
const vault=new T.Mesh(new T.SphereGeometry(98,32,16),new T.ShaderMaterial({
 uniforms:{weatherT:rainTime,sunlight:skyLum},side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 place;void main(){place=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:fieldCode+`
 void main(){
 vec3 r=normalize(place);vec2 uv=r.xz/(.11+max(0.,r.y));uv.x+=weatherT*.003;
 float cloud=n2(uv)*.57+n2(uv*2.7)*.28+n2(uv*8.)*.15;
 vec3 base=mix(vec3(.24,.34,.39),vec3(.032,.066,.098),smoothstep(0.,.55,r.y));
 float dawn=pow(max(dot(r,normalize(vec3(-.38,.14,-1.))),0.),24.);
 float gap=pow(max(0.,dot(r,normalize(vec3(.095,.115,1.)))),68.);
 vec3 c=base*(.68+.64*cloud)*(.11+sunlight)+vec3(.59,.33,.16)*dawn*sunlight+vec3(1.,.66,.33)*gap*sunlight*smoothstep(16.,29.,cameraPosition.z);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
vault.renderOrder=-1;vault.frustumCulled=false;scene.add(vault);
const coldDoor=new T.SpotLight(0xb2d4e6,55,11,.96,.82,2);
coldDoor.position.set(-6.15,2.07,8.35);coldDoor.target.position.set(-9.24,.12,7.38);coldDoor.angle=.54;coldDoor.penumbra=.72;
scene.add(coldDoor,coldDoor.target);
// Soft contact follows each boot across the raised floor.
shade.color.setHex(0x000000);shade.opacity=.71;shade.toneMapped=false;
const soleGeo=new T.PlaneGeometry(.357,.526);
const bootShadows=new Map();
const blueBounce=new T.SpotLight(0x9bcaff,0,9,.86,.85,2);
blueBounce.position.set(-3.74,3.04,6.46);blueBounce.target.position.set(-7.76,1.1,8.02);
scene.add(blueBounce,blueBounce.target);
function groundContact(actor,floorY){
 if(!actor.root.visible)return;
 let state=bootShadows.get(actor);
 if(!state){
 state=actor.legs.map(leg=>{
 let mark=new T.Mesh(soleGeo,shade.clone());mark.rotation.x=-Math.PI/2;actor.root.add(mark);
 return {mark,leg,at:new T.Vector3()}
 });
 bootShadows.set(actor,state)
 }
 let base=actor.root.children.find(m=>m.material===shade);
 if(base)base.position.y=floorY/actor.root.scale.y;
 for(const {leg,mark,at} of state){
 actor.root.worldToLocal(leg.boot.localToWorld(at.set(0,-.091,-.05)));
 mark.position.set(at.x,floorY/actor.root.scale.y+.002,at.z);
 mark.material.opacity=T.MathUtils.clamp(.92-6*(at.y-floorY),.13,.89)
 }
}
// Soft daylight footprint clipped to the width of the dorm doorway.
const sillMap=document.createElement('canvas');sillMap.width=256;sillMap.height=128;
const sillCtx=sillMap.getContext('2d'),sillPixels=sillCtx.createImageData(256,128);
for(let i=0;i<256;i++)for(let j=0;j<128;j++){
 const t=i/255,k=Math.abs(j/127-.49-.105*(1-t));
 const edge=1-T.MathUtils.smoothstep(k,.174+.05*(1-t),.19+.205*(1-t));
 sillPixels.data.set([146,185,215,Math.round(255*edge*t*t)],(j*256+i)*4)
}
sillCtx.putImageData(sillPixels,0,0);
const sillGlow=new T.MeshBasicMaterial({map:new T.CanvasTexture(sillMap),transparent:true,blending:T.AdditiveBlending,depthWrite:false});
const footprint=new T.Mesh(new T.PlaneGeometry(4.38,5.15),sillGlow);
footprint.rotation.x=-Math.PI/2;footprint.position.set(-9.31,.066,8);scene.add(footprint);
const contactShade=shade.clone();contactShade.opacity=.78;
const anchors=new T.InstancedMesh(new T.PlaneGeometry(1,1),contactShade,7);
for(let [i,z] of [3.1,5.25,8,10.04,12.37].entries()){
 let tr=new T.Matrix4().makeRotationX(-Math.PI/2);tr.scale(new T.Vector3(4.4,2.34,1));tr.setPosition(-12.97,.049,z);anchors.setMatrixAt(i,tr)
}
for(let i=0;i<2;i++){
 let tr=new T.Matrix4().makeRotationX(-Math.PI/2);tr.scale(new T.Vector3(.95,.97,1));tr.setPosition(-5.94,.013,8+(i?1:-1)*1.413);anchors.setMatrixAt(5+i,tr)
}
scene.add(anchors);
function weatherFrame(light,indoors){
 const valley=T.MathUtils.smoothstep(pos.z,19,32)*(1-T.MathUtils.smoothstep(pos.z,70,86))*(1-T.MathUtils.smoothstep(Math.abs(pos.x),7,17));
 scene.fog.density+=valley*(.009+.004*Math.sin(phase*.52+pos.z*.12));
 scene.fog.color.lerp(new T.Color(0xb0ada0),valley*light*.38);
 rainTime.value=phase;skyLum.value=light;vault.position.copy(cam.position);
 floorFocus.value.copy(pos);
 let portal=(1-T.MathUtils.smoothstep(Math.abs(pos.z-8),1.38,4.1))*(1-T.MathUtils.smoothstep(Math.abs(pos.x+7),3,6));
 blueBounce.intensity=portal*(6+10*light);
 coldDoor.intensity=portal*(16*light+3);sillGlow.opacity=.056+.111*light;
 groundContact(hero,indoors?(portal&&Math.abs(pos.z-8)<.62?.069:.052):portal&&pos.x< -5.53?.039:.016);
 groundContact(mira,.015);groundContact(lale,.052);
 lit.emissiveIntensity=.74-.33*light;
 let passage=T.MathUtils.smoothstep(-pos.x,5.7,9.6);
 renderer.toneMappingExposure=1.13+.15*(portal*passage+(1-portal)*(indoors?1:0));
 const walkGain=moving?(quiet?.46:1):0;
 if(mode==='play'){
 cam.position.y+=walkGain*(.012*Math.sin(2*walk-.4)+.004*Math.cos(walk));
 cam.rotation.z=.0035*walkGain*Math.cos(walk);
 cam.updateMatrixWorld()
 }
}

function turnBody(target,dt){
 let a=target-hero.root.rotation.y;
 hero.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-14*dt))
}



const batchLOD=[];
const lale=person(10.95,-3.02,2);lale.root.rotation.y=1.05;

solid(10.95,-3.02,.44,.43,false);
const roomLamp=new T.PointLight(0xffb16b,0,9),fire=new T.PointLight(0xff6b29,0,5);
scene.add(roomLamp,fire,sun.target);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:.1,far:80});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.032;
const hemi=scene.children.find(x=>x.isHemisphereLight),night=new T.Color(0x132237),day=new T.Color(0x657981);
for(const [label,r] of regions){
 r.tag=label;r.low=label.startsWith('pine')?.6:label.startsWith('inside')?.445:label.startsWith('shell')?.61:label==='dormDetail'||label==='dormTrim'?.454:.79
}
function settings(){
 for(let mat of [planks,brick,mud])for(let tex of [mat.map,mat.normalMap,mat.roughnessMap]){
 if(tex){tex.anisotropy=detail===0?2:4;tex.needsUpdate=true}}
 rg.setDrawRange(0,detail===0?1260:Infinity);
 
 renderer.shadowMap.enabled=detail>0;sun.castShadow=detail>0;
 const d=[10,18,26][detail];Object.assign(sun.shadow.camera,{left:-d,right:d,bottom:-d,top:d});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.setScalar(detail===2?2048:1024);
 if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
 quality=[.72,.94,1][detail];resize()
}
function atmosphere(){
 rangeActor(mira);rangeActor(lale);hero.head.scale.x=1/hero.body.scale.x;let light=.5+.5*Math.cos(phase*.013+offset+.93);
 hemi.color.setHex(0xc3dafa);hemi.groundColor.setHex(0x76513e);hemi.intensity=.52+light*.98;sun.color.setHex(0xffe4c5);sun.intensity=.24+light*2.05;
 sun.position.set(pos.x-16,10+15*light,pos.z-14);sun.target.position.copy(pos);
 scene.background.copy(night).lerp(day,light);scene.fog.color.copy(scene.background);scene.fog.density=.032+(1-light)*.011;
 let closest,dist=Infinity;
 for(let a of rooms){let d=Math.hypot(a.X-pos.x,a.Z-pos.z);if(d<dist){closest=a;dist=d}}
 lale.root.visible=Math.hypot(pos.x-10.95,pos.z+3.02)<10;
 
 let indoors=Math.abs(closest.X-pos.x)<4&&Math.abs(closest.Z-pos.z)<6;
 weatherFrame(light,indoors);drops.visible=!indoors;const entry=closest.X===-11&&closest.Z===8;
 roomLamp.intensity=dist<12?(entry?31:32):0;
 if(entry){
 const inward=T.MathUtils.smoothstep(-pos.x,5,9);
 hemi.groundColor.lerp(new T.Color(0xb47c55),inward*.61);
 }
 roomLamp.position.set(closest.X+(entry?.58:0),entry?2.74:2.48,closest.Z+(entry?-1.07:0));
 if(closest.X===11&&closest.Z===7){
  roomLamp.position.set(10.66,2.08,11.59);roomLamp.intensity=dist<12?10:0;
  fire.position.set(12.5,2.12,5.3);fire.intensity=dist<12?27:0;fire.color.setHex(0xffca8a)
 }else{
 fire.color.setHex(0xff6b29);fire.position.set(closest.X-Math.sign(closest.X)*2.25,.69,closest.Z-4.75);fire.intensity=dist<12?9+Math.sin(phase*7)*.7:0;
 }
 for(const m of batchLOD)m.visible=detail>0&&(m.name!=='02Sedge'||pos.x>-8)&&(m.name!=='02Floorboards'||((pos.x+11)**2+(pos.z-8)**2)<320);
 for(let {node,x,z,range,min,low,tag} of regions.values()){
 let d=Math.hypot(pos.x-x,pos.z-z);let show=d<range*(detail===0?low:1)&&d>=min*(detail===0?low:1);
 if(detail===1&&tag.startsWith('inside')&&d>16)show=false;
 if(show&&node.userData.pending){node.userData.pending.forEach(f=>f());node.userData.pending=null}
 if(show){
 const active=detail>0&&d<(tag.startsWith('pine')?0:detail===1?25:34);
 if(active!==node.userData.lit){
 node.userData.lit=active;
 for(let part of node.children)if(part.isInstancedMesh){part.userData.casts??=part.castShadow;part.castShadow=active&&part.userData.casts}
 }
 }
 if(show&&!node.parent)scene.add(node);else if(!show&&node.parent)scene.remove(node)
 }
 if(mode==='play')$('place').textContent=(indoors?closest.kind:Math.max(Math.abs(pos.x),Math.abs(pos.z))>30?'ORMAN':'AVLU')+'   /   '+['DÜŞÜK','DENGELİ','YÜKSEK'][detail]+'   ·   G grafik   N ışık   M kroki';
}
const actions=['Defteri al','Çorbayı paylaş','Defterin cildini onar','Defteri teslim et'];
function visit(){
 let i=nearTask.id;if(completed.has(i))return say('Bu işi tamamladın.');
 if(i===2&&!completed.has(0))return say('Önce koğuştaki defteri bul.');
 if(i===3&&!completed.has(2))return say('Revirdeki Lale, atölyede onarılmış defteri bekliyor.');
 completed.add(i);
 if(i===1){food=water=100}
 if(i===3){energy=100;food=water=100}
 say(['İlk sayfada yarım kalmış bir şarkı var. Cildi atölyede onar.','Sıcak çorba paylaştınız. Besin ve su yenilendi.','Sayfaları birleştirdin. Defteri revire götür.','Lale — “Bu şarkı annemindi. Kalan dizeleri ben yazacağım.” Kondisyon yenilendi.'][i],6)
}
function diagram(){
 const c=$('map'),g=c.getContext('2d');g.fillStyle='#102029';g.fillRect(0,0,480,400);g.fillStyle='#eac892';g.font='bold 16px Georgia';g.fillText('VADİ   /   400 m                    M   ·   Kapat',28,33);
 for(let a of rooms){g.fillStyle='#978878';g.fillRect(237+a.X*.8,196+a.Z*.8,7,10)}
 g.strokeStyle='#788077';g.strokeRect(80,48,320,320);
 g.fillStyle='#ffe9bd';g.font='14px Georgia';
 for(let [t,x,y] of [['Atölye',143,183],['Revir',268,183],['Koğuş',146,235],['Mutfak',268,235],['Çan',222,165],['Orman',107,80]])g.fillText(t,x,y);
 g.fillStyle='#ff792e';g.beginPath();g.arc(240+pos.x*.8,201+pos.z*.8,4,0,7);g.fill();g.fillStyle='#eee1c0';g.fillText('Koğuş → Atölye → Revir     /     Hatıra defteri',82,390)
}


// Batch 02: retain game rig and all world-space movement.

const batchReady=(async()=>{
 const bytes=Uint8Array.from(atob(batchBytes),ch=>ch.charCodeAt(0));
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const {scene:library,parser}=await new BunkLoader().parseAsync(raw,'');
 const cloths=await Promise.all(['Loden','Umber','Indigo'].map(n=>parser.getDependency('material',parser.json.materials.findIndex(m=>m.name===n))));
 const get=n=>library.getObjectByName(n);
 for(const [i,a] of [hero,mira,lale].entries()){
  const wool=cloths[i];if(i===1)wool.color.setRGB(1.2,.64,.59);
  if(!i)wool.color.setRGB(1.22,.94,.81);
  wool.side=T.DoubleSide;wool.normalScale.setScalar(.58);
  const old=[knit,felt,blueCotton][i];
  a.body.traverse(o=>{if(o.material===old&&o.geometry.attributes.uv)o.material=wool});
  if(i){let m=a.hem.material;m.color.copy(wool.color);m.map=wool.map;m.normalMap=wool.normalMap;m.roughnessMap=wool.roughnessMap;m.needsUpdate=true}
  for(const [j,l] of a.legs.entries()){
   const shoe=get('Boot'+j).clone();shoe.position.y=.35;shoe.scale.x=1.09;
   shoe.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
   l.boot.clear();l.boot.add(shoe)
  }
 }
 const room=regions.get('inside0').node,side=-Math.PI/2;
 function place(parent,name,poses,shadow=false){
  get(name).traverse(o=>{
   if(!o.isMesh)return;
   const m=new T.InstancedMesh(o.geometry,o.material,poses.length);
   if(name==='Floorboards'){m.material=o.material.clone();m.material.color.multiplyScalar(.37);m.material.roughness=1;
    // Only the upward faces of the laid boards can be seen from the room.
    const g=o.geometry,p=g.attributes.position,ix=g.index,top=[];
    for(let i=0;i<ix.count;i+=3){
     let a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
     let y=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a));
     if(y>0&&Math.max(p.getY(a),p.getY(b),p.getY(c))>.047)top.push(a,b,c)
    }
    if(top.length)m.geometry=g.clone().setIndex(top);
    m.material.onBeforeCompile=sh=>{
     Object.assign(sh.uniforms,{feet:floorFocus});
     sh.vertexShader='varying vec3 place;\n'+sh.vertexShader.replace('#include <project_vertex>',`
      place=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
     sh.fragmentShader=fieldCode+'\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 oak=place.xz;
      float tread=(1.-smoothstep(.22,.9,abs(oak.y-8.)+.34*n2(oak*3.)))*smoothstep(-11.7,-7.1,oak.x);
      float damp=tread*(.33+.67*n2(oak*vec2(3.,11.)));
      roughnessFactor=mix(.85,.31,damp);
      diffuseColor.rgb*=1.-.43*damp;
     `).replace('#include <opaque_fragment>',`
      float edge=min(3.84-abs(oak.x+11.),5.86-abs(oak.y-8.));
      float ao=.43+.57*smoothstep(0.,.94,edge);
      float support=length(max(abs(oak-vec2(-13.96,8.))-vec2(.43,1.05),0.));
      ao*=.34+.66*smoothstep(.0,.63,support);
      float footShade=1.-.65*exp(-6.*dot(oak-feet.xz,oak-feet.xz));
      outgoingLight=(outgoingLight+vec3(.073,.098,.12)*damp)*ao*footShade;
      #include <opaque_fragment>`)
    }}
   if(name==='Window'&&o.material.name==='Ash'){m.material=o.material.clone();m.material.color.multiplyScalar(.68)}
   if(name==='Floorboards'||name==='Sedge'||name==='Window'&&/Kiln/.test(o.material.name))batchLOD.push(m);
   m.name='02'+name;m.receiveShadow=true;m.castShadow=shadow;
   poses.forEach(([x,y,z,r=0,w=1,h=w,d=w],j)=>{
    const tr=new T.Object3D();tr.position.set(x,y,z);tr.rotation.y=r;tr.scale.set(w,h,d);tr.updateMatrix();m.setMatrixAt(j,tr.matrix)
   });parent.add(m)
  })
 }
 place(streetNode,'Bench',[[-6.39,.005,11.47,side,1.25,1,1]],true);
 place(streetNode,'Pail',[[-6.39,.461,11.98,.6]],true);
 const kitchen=regions.get('inside1').node;
 place(kitchen,'Stove',[[13.9,.05,2.25,Math.PI/2,1.64,1.23,1.64]],true);
 place(kitchen,'Pail',[[13.4,.324,6.24,1.3],[13.4,.324,6.62,2.1]]);
 place(room,'Stove',[[-13.9,.05,3.25,side,1.55,1.23,1.55]],true);
 let floor=[];
 for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++)floor.push([-11+i*2.52,-.003,8+j*2.35,(i+j)%2*Math.PI,1.05,1,.979]);
 place(room,'Floorboards',floor);
 place(room,'Window',[[-14.71,.05,6.51,side,1.24,1.14,1],[-14.71,.05,9.49,side,1.24,1.14,1]]);
 for(let z of [6.51,9.49]){
  const pane=new T.Mesh(new T.PlaneGeometry(2.38,1.85),lit);
  pane.rotation.y=-side;pane.position.set(-14.81,1.81,z);room.add(pane)
 }
 place(streetNode,'Window',[[-6.75,.01,4.42,side,1.29,1.14,1],[-6.75,.01,11.58,side,1.29,1.14,1]]);
 const tufts=[];
 for(let s of [-1,1])for(let j=0;j<8;j++)if(j%4!==2)tufts.push([s*(5.73+.26*Math.cos(j*3)),0,(s<0?8:7)+(j<4?-1:1)*(2.12+(j%4)*1.12),j*2.4,1.24+.32*Math.cos(j*4)]);
 place(streetNode,'Sedge',tufts);
})();


const heroReady=(async()=>{
 const bytes=Uint8Array.from(atob(heroBytes),ch=>ch.charCodeAt(0));
 const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const {scene:asset}=await new BunkLoader().parseAsync(data,'');
 const get=n=>asset.getObjectByName(n);
 const head=get('head'),face=get('face'),hair=get('sweptHair'),eyes=[get('eye1'),get('eye-1')],brows=[get('brow1'),get('brow-1')];
 const cornea=hero.eyes.children.find(o=>o.material?.map).material;
 for(let o of eyes){
  const white=o;
  white.geometry=new T.SphereGeometry(.01525,36,22);
  const {uv,position:p}=white.geometry.attributes;
  for(let j=0;j<p.count;j++)uv.setXY(j,.5+p.getX(j)/.034,.5+p.getY(j)/.017);
  white.material=cornea;white.position.z-=.0007;
 }
 const back=new T.Mesh(simplified(face.geometry,.006),face.material);back.castShadow=true;
 face.morphTargetInfluences.fill(0);
 const cap=hero.head.children.filter(o=>{
  if(!o.isMesh||o===hero.skull)return false;
  o.geometry.computeBoundingBox();
  return o.geometry.boundingBox.min.y*o.scale.y+o.position.y>.024
 });
 hero.head.clear();hero.head.add(...cap,...head.children.slice(),back);
 face.material.color.setRGB(1.12,1.15,1.16);
 // Hero03 mesh coordinates retain the exported wrist offset. Register the
 // section at y=0 and align the first 30 mm of the wrist with the sleeve.
 const wrists=hero.forearms.map(arm=>{
  const pivot=arm.palm,sign=pivot.name==='hand[1]'?1:-1;
  const mesh=get('hand'+sign),fine=mesh.geometry;
  fine.translate(-sign*.0421,0,.06255);
  fine.rotateZ(sign*.218);
  mesh.position.set(0,-.006,0);
  const low=simplified(fine,.004);
  pivot.clear().add(mesh);
  return {mesh,fine,low}
 });
 const local=new T.Vector3();
 hero.h03={face,sync(){
  hero.head.worldToLocal(local.copy(cam.position));
  const near=local.length()<1.55;
  const rear=!near&&local.z>1.48;
  this.hi=near;
  for(const {mesh,fine,low} of wrists)mesh.geometry=near?fine:low;
  face.visible=!rear;back.visible=rear;
  hair.children.forEach((o,i)=>o.visible=near||i%2===0);
  const [blink,talk,smile]=hero.skull.morphTargetInfluences;
  const reach=Math.max(0,1-Math.abs(phase-hero.reach-.34)/.34);
  face.morphTargetInfluences.splice(0,3,blink,talk,Math.max(smile,.41*Math.sqrt(reach)));
  for(const o of eyes){o.visible=!rear&&blink<.88;o.scale.y=1-.96*blink}
  for(const o of brows){o.visible=!rear;o.position.y=.0015*reach-.002*blink}
 }};
})();

let last=performance.now(),avg=16,count=0;
function frame(now){
 let dt=Math.min(.066,Math.max(0,(now-last)/1000));last=now;phase+=dt;
 avg=.96*avg+.04*dt*1000;
 if(++count%120===0&&detail===1){let q=T.MathUtils.clamp(quality+(avg>25?-.08:avg<17?.04:0),.72,1);if(q!==quality){quality=q;resize()}}
 if(mode==='play')update(dt);
 bell.rotation.z=stage===4&&timer>0?Math.sin(phase*16)*.2:0;

 hero.body.scale.x=.79+.0011*(food+water);

 mira.root.visible=pos.distanceToSquared(mira.root.position)<400;mira.body.rotation.x=Math.sin(phase*1.8)*.035;
 animateStride(dt);
 drops.position.set(pos.x,0,pos.z);
 for(let i=0;i<rain.length;i+=6){rain[i]-=dt*1.35;if(rain[i]<-14)rain[i]+=28;rain[i+1]-=dt*14;if(rain[i+1]<0)rain[i+1]+=13;rain[i+3]=rain[i]+.036;rain[i+4]=rain[i+1]+.32;rain[i+5]=rain[i+2]}
 rg.attributes.position.needsUpdate=true;
 atmosphere();perform(hero,0,phase,dt);hero.h03?.sync();perform(mira,1,phase,dt);perform(lale,2,phase,dt);renderer.render(scene,cam);requestAnimationFrame(frame)
}
start();mode='intro';$('panel').hidden=false;$('hud').hidden=true;cam.position.set(-.78,1.44,12.99);cam.lookAt(-3.71,1.44,7.6);requestAnimationFrame(frame);

