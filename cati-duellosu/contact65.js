import * as T from './three.module.js';
// A small world-space occlusion field for each deck. Rebuild using surviving
// columns only. Works without a GPU shadow map and follows moving fighters.
const W=256,H=112,S=16;
export function contactField(scene,fallback){
 const bytes=new Uint8Array(W*H*2),sheets=[];
 let deck=true;
 const texture=new T.DataTexture(bytes,W,H*2,T.RedFormat);
 texture.minFilter=texture.magFilter=T.LinearFilter;
 if(!fallback){
  const ink=new T.ShaderMaterial({uniforms:{field:{value:texture}},transparent:true,depthWrite:false,
   vertexShader:`varying vec2 uvField; void main(){
    vec4 pos=modelMatrix*vec4(position,1.);
    uvField=vec2(.5+pos.x/16.,pos.z< -11.?.75+(pos.z+22.)/14.:.25+pos.z/14.);
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
   fragmentShader:`uniform sampler2D field; varying vec2 uvField;
    void main(){gl_FragColor=vec4(.012,.018,.049,texture2D(field,uvField).r);}`
  });
  for(const z of [0,-22]){
   const sheet=new T.Mesh(new T.PlaneGeometry(13.3,4),ink);
   sheet.name='contact-field';sheet.position.set(0,.022,z);sheet.rotation.x=-Math.PI*.5;
   sheet.renderOrder=1;scene.add(sheet);sheets.push(sheet);
  }
 }
 // Free fall and motorbikes have no deck. Their empty contact map used to
 // upload 57,344 zeroes and draw two transparent planes every frame.
 function setDeck(enabled){
  deck=enabled;
  for(const sheet of sheets)sheet.visible=deck;
 }
 function stamp(x,z,rx,rz,alpha){
  const far=z< -11;
  const u=W*.5+x*S,v=H*.5+(far?z+22:z)*S,offset=far?W*H:0;
  const l=Math.max(0,Math.floor(u-rx*S)),r=Math.min(W,u+rx*S);
  const t=Math.max(0,Math.floor(v-rz*S)),b=Math.min(H,v+rz*S);
  const a=1/(rx*rx*S*S),c=1/(rz*rz*S*S);
  for(let y=t;y<b;y++){
   const h=1-(y-v)*(y-v)*c,base=offset+y*W;
   for(let i=l;i<r;i++){
    const f=h-(i-u)*(i-u)*a;
    if(f>0)bytes[base+i]=Math.max(bytes[base+i],f*alpha);
   }
  }
 }
 // Project separate heel and forefoot contacts from the posed boots.
 // Foot lift softens their umbra independently, even in a running stride.
 const soles=new WeakMap(),point=new T.Vector3();
 function feet(root){
  let boots=soles.get(root);
  if(!boots){
   boots=root.getObjectsByProperty('name','boot');
   soles.set(root,boots);
  }
  for(const boot of boots){
   boot.updateWorldMatrix(true,false);
   for(let i=0;i<3;i++){
    point.set(0,-.101,.078-i*.12).applyMatrix4(boot.matrixWorld);
    if(point.y>.31||point.y<-.24)continue;
    const lift=Math.max(0,point.y);
    stamp(point.x,point.z,.163+.21*lift,.187+.24*lift,227*(1-lift/.31)**2);
   }
  }
 }
 function update(sun,blocks,actors,directional,fighters){
  if(!deck)return;
  bytes.fill(0);
  const dx=-sun.position.x/sun.position.y,dz=-(sun.position.z+11)/sun.position.y;
  for(const b of blocks){
   if(!b.obj.visible)continue;
   if(!b.j)stamp(b.x,b.z,.67,.48,158);
   if(directional)stamp(b.x+dx*b.y,b.z+dz*b.y,.65,.44,98);
  }
  for(let j=0;j<actors.length;j++){
   const m=actors[j];
   if(!m.visible)continue;
   const {x,z}=m.position,h=m.scale.z;
   const root=fighters?.[j]?.root;
   if(root?.visible&&h<1.35){
    stamp(x,z,.78,.49*h,94);
    feet(root);
   }else{
    stamp(x,z,.76,.44*h,143);stamp(x,z,.46,.24*h,197);
   }
   if(directional&&h<1.2)for(let i=1;i<6;i++)stamp(x+dx*.31*i,z+dz*.31*i,.48,.34,105-i*4);
  }
  if(!fallback)texture.needsUpdate=true;
 }
 return {bytes,update,setDeck};
}
// Reconstruct only the floor scanlines, then reject pixels that don't lie
// on the plane. World-anchored film and stone grain remain stable on pans.
export function floorPass(renderer,camera){
 const {w,h,depth,field,wet}=renderer,a=renderer.image.data;
 if(!field||camera.position.y<=.02)return;
 const {x,y,z}=camera.position,m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
 const sx=2/(p[0]*w),sy=2/(p[5]*h);
 for(let j=0;j<h;j++){
  const ny=(h*.5-j-.5)*sy;
  let dx=-m[8]+ny*m[4]-(w-1)*.5*sx*m[0];
  let dy=-m[9]+ny*m[5]-(w-1)*.5*sx*m[1];
  let dz=-m[10]+ny*m[6]-(w-1)*.5*sx*m[2];
  if(dy>0&&dy+w*sx*m[1]>0)continue;
  for(let i=j*w,end=i+w;i<end;i++,dx+=sx*m[0],dy+=sx*m[1],dz+=sx*m[2]){
   if(dy>=0||!depth[i])continue;
   const d=(depth[i]-1-p[10])/p[14];
   if(Math.abs(d*y-dy)>.025*-d)continue;
   const X=x-dx/d,Z=z-dz/d,far=Z< -11,offset=far?Z+22:Z;
   if(Math.abs(X)>7||Math.abs(offset)>3.1)continue;
   const id=(128+X*S|0)+W*((far?168:56)+offset*S|0);
   const n=((Math.imul(X*137|0,153739)^Math.imul(Z*147|0,47377))&31)/31-.5;
   const lum=1-field[id]*.0031+.075*n;
   let red=0,blue=0;
   if(wet){
    const k=Math.cos(2.49*X+.37*Math.sin(8*Z)+.21*n);
    const gloss=(wet===2?66:25)*lum*(.8+n*.38);
    red=gloss*Math.max(0,k*k*k);blue=gloss*Math.max(0,-k*k*k);
   }
   const l=i*4;
   a[l]=a[l]*lum+red;a[l+1]=a[l+1]*lum+blue*.78;a[l+2]=a[l+2]*lum+blue+red*.52;
  }
 }
}
