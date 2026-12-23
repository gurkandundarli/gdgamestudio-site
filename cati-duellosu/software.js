import * as T from './three.module.js';

// CPU path for browsers without WebGL 2. Draws the same scene graph and
// cameras. Only opaque, flat-shaded triangles are needed for this arena.
const srgb=new Uint8Array(4096);
for(let i=0;i<srgb.length;i++){
  const c=i/4095;
  srgb[i]=Math.round(255*(c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055));
}
function channel(c){return srgb[Math.min(4095,Math.max(0,(4095*c+.5)|0))];}
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
function rgba(r,g,b) {
  return littleEndian?(255<<24)|(b<<16)|(g<<8)|r:(r<<24)|(g<<16)|(b<<8)|255;
}

export class SoftwareRenderer {
  constructor(){
    this.domElement=document.createElement('canvas');
    this.ctx=this.domElement.getContext('2d',{alpha:true});
    this.vp=new T.Matrix4();
    this.mvp=new T.Matrix4();
    this.normal=new T.Matrix3();
    this.frustum=new T.Frustum();
    this.capacity=0;
    this.ratio=1;
    this.poly=new Int32Array(4);
    this.setSize(1,1);
  }
  setPixelRatio(value){this.ratio=value||1;}
  setSize(width,height,updateStyle=false){
    const w=Math.max(1,Math.round(width*this.ratio)),h=Math.max(1,Math.round(height*this.ratio));
    if(updateStyle&&this.domElement.style){
      this.domElement.style.width=width+'px';
      this.domElement.style.height=height+'px';
    }
    if(this.w===w&&this.h===h)return;
    this.domElement.width=this.w=w;
    this.domElement.height=this.h=h;
    this.image=this.ctx.createImageData(w,h);
    this.pixels=new Uint32Array(this.image.data.buffer);
    this.depth=new Float32Array(w*h);
  }
  render(scene,camera){
    if(scene.matrixWorldAutoUpdate!==false)scene.updateMatrixWorld();
    if(!camera.parent&&camera.matrixWorldAutoUpdate!==false)camera.updateMatrixWorld();
    this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.vp);
    this.depth.fill(0);
    this.pixels.fill(0);
    scene.traverseVisible(obj=>{
      if(!obj.isMesh || !obj.layers.test(camera.layers))return;
      if(obj.frustumCulled&&!this.frustum.intersectsObject(obj))return;
      this.mesh(obj);
    });
    this.ctx.putImageData(this.image,0,0);
  }
  reserve(n){
    if(n<=this.capacity)return;
    this.capacity=Math.max(n,512);
    for(const prop of ['x','y','z','cx','cy','cw','near'])this[prop]=new Float64Array(this.capacity);
    this.clip=new Uint8Array(this.capacity);
  }
  mesh(obj){
    const geo=obj.geometry,attr=geo.attributes.position;
    if(!attr)return;
    const n=attr.count;
    this.reserve(n+2);
    const {x,y,z,cx,cy,cw,near,clip}=this;
    const hw=this.w*.5,hh=this.h*.5;
    const m=this.mvp.multiplyMatrices(this.vp,obj.matrixWorld).elements;
    const world=obj.matrixWorld;
    this.normal.getNormalMatrix(world);
    this.flip=world.determinant()<0?-1:1;
    for(let i=0;i<n;i++){
      const a=attr.getX(i),b=attr.getY(i),c=attr.getZ(i);
      const X=cx[i]=a*m[0]+b*m[4]+c*m[8]+m[12];
      const Y=cy[i]=a*m[1]+b*m[5]+c*m[9]+m[13];
      const Z=a*m[2]+b*m[6]+c*m[10]+m[14];
      const W=cw[i]=a*m[3]+b*m[7]+c*m[11]+m[15];
      near[i]=W+Z;
      clip[i]=(X<-W?1:0)|(X>W?2:0)|(Y<-W?4:0)|(Y>W?8:0)|(Z< -W?16:0)|(Z>W?32:0);
      if(Z< -W||W<=0)continue;
      const inv=1/W;
      x[i]=hw*(1+X*inv)-.5;
      y[i]=hh*(1-Y*inv)-.5;
      // Reversed NDC depth retains precision for faraway roofs and trim.
      z[i]=(W-Z)*inv;
    }
    const start=geo.drawRange.start;
    const end=Math.min(start+geo.drawRange.count,geo.index?geo.index.count:n);
    if(Array.isArray(obj.material)){
      for(const range of geo.groups) {
        this.faces(geo,obj.material[range.materialIndex],Math.max(start,range.start),Math.min(end,range.start+range.count));
      }
    }else this.faces(geo,obj.material,start,end);
  }
  // A large rooftop can extend behind the camera. Clip its triangles against
  // the near plane before perspective division rather than losing the floor.
  cut(a,b,i) {
    const {near,cx,cy,cw}=this;
    const t=near[a]/(near[a]-near[b]);
    const inv=1/(cw[a]+t*(cw[b]-cw[a]));
    this.x[i]=.5*this.w*(1+(cx[a]+t*(cx[b]-cx[a]))*inv)-.5;
    this.y[i]=.5*this.h*(1-(cy[a]+t*(cy[b]-cy[a]))*inv)-.5;
    this.z[i]=2;
    return i;
  }
  clipNear(a,b,c,n){
    const {near,poly}=this;
    let size=0,prev=c;
    for(let j=0;j<3;j++){
      const idx=j===0?a:(j===1?b:c);
      if((near[prev]<0)!==(near[idx]<0))poly[size++]=this.cut(prev,idx,n++);
      if(near[idx]>=0)poly[size++]=idx;
      prev=idx;
    }
    return size;
  }
  faces(geo,mat,start,end){
    if(!mat||!mat.visible||mat.opacity===0)return;
    const {x,y,clip,poly}=this;
    const p=geo.attributes.position, idx=geo.index&&geo.index.array;
    const vc=mat.vertexColors&&geo.attributes.color;
    const m=this.normal.elements, color=mat.color;
    const er=mat.emissive?mat.emissive.r*mat.emissiveIntensity:0;
    const eg=mat.emissive?mat.emissive.g*mat.emissiveIntensity:0;
    const eb=mat.emissive?mat.emissive.b*mat.emissiveIntensity:0;
    for(let k=start;k+2<end;k+=3){
      const A=idx?idx[k]:k,B=idx?idx[k+1]:k+1,C=idx?idx[k+2]:k+2;
      if(clip[A]&clip[B]&clip[C])continue;
      let a=A,b=B,c=C,size=3;
      if((clip[a]|clip[b]|clip[c])&16){
        size=this.clipNear(a,b,c,p.count);
        a=poly[0];b=poly[1];c=poly[2];
      }
      const area=(x[b]-x[a])*(y[c]-y[a])-(y[b]-y[a])*(x[c]-x[a]);
      if(Math.abs(area)<1e-7)continue;
      const front=area*this.flip<0;
      if(front?mat.side===T.BackSide:mat.side===T.FrontSide)continue;
      let r=color?color.r:1,g=color?color.g:1,bl=color?color.b:1;
      if(vc){
        r*=(vc.getX(A)+vc.getX(B)+vc.getX(C))/3;
        g*=(vc.getY(A)+vc.getY(B)+vc.getY(C))/3;
        bl*=(vc.getZ(A)+vc.getZ(B)+vc.getZ(C))/3;
      }
      if(!mat.isMeshBasicMaterial){
        const ax=p.getX(A),ay=p.getY(A),az=p.getZ(A);
        const ux=p.getX(B)-ax,uy=p.getY(B)-ay,uz=p.getZ(B)-az;
        const vx=p.getX(C)-ax,vy=p.getY(C)-ay,vz=p.getZ(C)-az;
        const dx=uy*vz-uz*vy,dy=uz*vx-ux*vz,dz=ux*vy-uy*vx;
        const nx=m[0]*dx+m[3]*dy+m[6]*dz,ny=m[1]*dx+m[4]*dy+m[7]*dz,nz=m[2]*dx+m[5]*dy+m[8]*dz;
        const s=(front?1:-1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-40);
        const up=ny*s,sun=Math.max(0,(-7*nx+10*ny+4*nz)*s*.0778499);
        // Cool hemisphere fill, warm directional key and a little bounce.
        r*=.51+.229*up+.675*sun;
        g*=.552+.177*up+.582*sun;
        bl*=.626+.117*up+.427*sun;
      }
      const packed=rgba(channel(r+er),channel(g+eg),channel(bl+eb));
      this.triangle(a,b,c,packed);
      if(size===4)this.triangle(a,c,poly[3],packed);
    }
  }
  // Scan-converted barycentric interpolation. dz/dx and dz/dy are constant
  // over a projected triangle, so the inner loop needs only an addition.
  triangle(a,b,c,packed){
    const {x,y,z,w,h,depth,pixels}=this;
    let tmp;
    if(y[a]>y[b]){tmp=a;a=b;b=tmp;}
    if(y[b]>y[c]){tmp=b;b=c;c=tmp;}
    if(y[a]>y[b]){tmp=a;a=b;b=tmp;}
    const top=Math.max(0,Math.ceil(y[a])),bottom=Math.min(h,Math.ceil(y[c]));
    if(top>=bottom)return;
    const x0=x[a],y0=y[a],z0=z[a],x1=x[b],y1=y[b];
    const ax=x1-x0,ay=y1-y0,az=z[b]-z0,bx=x[c]-x0,by=y[c]-y0,bz=z[c]-z0;
    const inv=1/(ax*by-bx*ay);
    if(!Number.isFinite(inv))return;
    const dzdx=(az*by-bz*ay)*inv,dzdy=(ax*bz-bx*az)*inv;
    const ab=ay?ax/ay:0,ac=bx/by,bc=by!==ay?(bx-ax)/(by-ay):0;
    for(let row=top;row<bottom;row++){
      const px=x0+(row-y0)*ac;
      const qx=row<y1?x0+(row-y0)*ab:x1+(row-y1)*bc;
      const l=Math.max(0,Math.ceil(Math.min(px,qx)));
      const end=row*w+Math.min(w,Math.ceil(Math.max(px,qx)));
      let d=z0+(row-y0)*dzdy+(l-x0)*dzdx;
      for(let i=row*w+l;i<end;i++,d+=dzdx){
        if(d>depth[i]){depth[i]=d;pixels[i]=packed;}
      }
    }
  }
}
