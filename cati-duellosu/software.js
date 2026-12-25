import {floorPass} from './contact65.js';
import * as T from './three.module.js';

// CPU path for browsers without WebGL 2. Draws the same scene graph and
// cameras. Lit batches use a flat fast path, while indexed characters use Gouraud shading.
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
    this.eye=new T.Vector3();
    this.key=new T.Vector3();this.half=new T.Vector3();
    this.ambient=new T.Color();this.sun=new T.Color();this.rim=new T.Color();
    this.back=new T.Vector3();this.fog=new T.Color();
    this.neon=new T.Color();this.flash=new T.Color();
    this.flares=new T.Vector3();this.lightPos=new T.Vector3();
    this.falloff=0;
    this.fogLut=new Uint8ClampedArray(768);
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
  lighting(scene,camera){
    const key=scene.children.find(c=>c.isDirectionalLight);
    const bounce=scene.children.find(c=>c.isDirectionalLight&&c!==key);
    const sky=scene.children.find(c=>c.isHemisphereLight);
    const flash=scene.children.find(c=>c.isPointLight&&c.name==='flash');
    const neon=scene.children.find(c=>c.isPointLight&&c.name==='edge');
    const light=(out,src,tint,power)=>src?out.copy(src.color).multiplyScalar(power*src.intensity):out.setHex(tint);
    light(this.sun,key,0xffcf9e,.419);
    light(this.ambient,sky,0xf0f8ff,.52);
    light(this.rim,bounce,0x90bbfd,.49);
    light(this.flash,flash,0,.113);light(this.neon,neon,0,.118);
    if(flash)this.flares.copy(flash.position);
    if(neon)this.lightPos.copy(neon.position);
    this.falloff=flash?.intensity||neon?.intensity||0;
    if(key)this.key.subVectors(key.position,key.target.position).normalize();
    else this.key.set(-.55,.74,.38);
    if(bounce)this.back.subVectors(bounce.position,bounce.target.position).normalize();
    else this.back.set(.61,.24,-.76);
    this.fog.setHex(0x94c4ed).lerp(this.ambient,.36).multiplyScalar(.51+.35*this.ambient.g);
    camera.getWorldDirection(this.eye).negate();
    this.half.addVectors(this.eye,this.key).normalize();
  }
  render(scene,camera){
    this.lighting(scene,camera);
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
    if(this.quality>0)this.occlusion(camera);
    floorPass(this,camera);
    if(this.quality>=2)this.edgeResolve();
    this.ctx.putImageData(this.image,0,0);
  }
  // A one-pixel diagonal needs coverage on both sides. Horizontal and
  // vertical edges stay sharp. Resolve against a stable source, never the HUD.
  edgeResolve(){
    const {w,h,pixels}=this;
    if(!littleEndian)return;
    if(this.edgeSource?.length!==pixels.length)this.edgeSource=new Uint32Array(pixels.length);
    const src=this.edgeSource;src.set(pixels);
    // Perceived brightness includes red paint, copper and deep blue textiles.
    const light=c=>((c&255)*3+((c>>>8)&255)*6+((c>>>16)&255))*.1;
    for(let i=w+1,n=w*(h-1)-1;i<n;i++){
      const c=src[i];if(!c)continue;
      const l=src[i-1],r=src[i+1];
      if(c===l&&c===r)continue;
      const y=light(c);
      const dx=Math.abs(y-light(l))>39?l:Math.abs(y-light(r))>39?r:c;
      if(dx===c||!dx)continue;
      const t=src[i-w],b=src[i+w];
      const dy=Math.abs(y-light(t))>39?t:Math.abs(y-light(b))>39?b:c;
      if(dy===c||!dy||Math.abs(light(dx)-light(dy))>42)continue;
      const rb=(((c&0xff00ff)*6+(dx&0xff00ff)+(dy&0xff00ff))>>>3)&0xff00ff;
      const g=(((c&0xff00)*6+(dx&0xff00)+(dy&0xff00))>>>3)&0xff00;
      pixels[i]=(c&0xff000000)|rb|g;
    }
  }
  // A depth ridge with a nearer neighbour on both sides marks a crevice.
  // Test opposite samples in pairs to reject planar slopes and sky edges.
  occlusion(camera){
    const {depth:z,w,h}=this,a=this.image.data,r=Math.max(2,h>>7),b=r*w;
    const projection=camera.projectionMatrix.elements;
    const offset=1+projection[10],scale=-projection[14];
    const fogStart=offset+scale/13,fogSolid=offset+scale/60;
    const fr=channel(this.fog.r),fg=channel(this.fog.g),fb=channel(this.fog.b);
    // Beyond 60 world units the fog weight is always .39. Build the exact
    // byte conversion once for distant backgrounds instead of per RGB sample.
    const lut=this.fogLut;
    for(let i=0;i<256;i++){
      lut[i]=i+(fr-i)*.39;lut[256+i]=i+(fg-i)*.39;lut[512+i]=i+(fb-i)*.39;
    }
    for(let i=0;i<z.length;i++){
      const d=z[i];if(!d)continue;
      // Evaluate the aerial perspective from final depth. Even a single
      // huge clipped road triangle therefore fades evenly into the sky.
      if(d<fogSolid&&d>offset){
        const p=i*4;
        a[p]=lut[a[p]];a[p+1]=lut[256+a[p+1]];a[p+2]=lut[512+a[p+2]];
      }else if(d<fogStart){
        const t=Math.min(.39,(scale/(d-offset)-13)*.0085),p=i*4;
        a[p]+=(fr-a[p])*t;a[p+1]+=(fg-a[p+1])*t;a[p+2]+=(fb-a[p+2])*t;
      }
      if(d<.006||i<b||i>=z.length-b)continue;
      const e=d*.009,f=d*.17;
      const l=z[i-r]-d,u=z[i+r]-d,v=z[i+b]-d,t=z[i-b]-d;
      const n=(l>e&&l<f&&u>-e?1:0)+(u>e&&u<f&&l>-e?1:0)+
        (v>e&&v<f&&t>-e?1:0)+(t>e&&t<f&&v>-e?1:0);
      if(n){const p=i*4,k=1-.092*n;a[p]*=k;a[p+1]*=k;a[p+2]*=k+.017*n}
    }
  }
  reserve(n){
    if(n<=this.capacity)return;
    // Grow all scratch buffers together, avoiding a burst of progressively
    // larger allocations as detail meshes first enter the camera frustum.
    this.capacity=Math.max(n,this.capacity*2,512);
    for(const prop of ['x','y','z','cx','cy','cw','near'])this[prop]=new Float64Array(this.capacity);
    this.clip=new Uint8Array(this.capacity);
    this.red=new Float32Array(this.capacity);this.green=new Float32Array(this.capacity);this.blue=new Float32Array(this.capacity);
    this.valid=new Uint8Array(this.capacity);
  }
  mesh(obj){
    const geo=obj.geometry,attr=geo.attributes.position;
    if(!attr)return;
    const n=geo.index?attr.count:Math.min(attr.count,geo.drawRange.start+geo.drawRange.count);
    this.matrix=obj.matrixWorld.elements;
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
  // Diffuse hemispheric fill, wrapped key, Fresnel edge and a compact
  // Blinn lobe. Reuse the exact world lights that drive WebGL materials.
  light(nx,ny,nz,r,g,b,a){
    const k=this.key,e=this.eye,h=this.half,l=this.back;
    const sun=Math.max(0,nx*k.x+ny*k.y+nz*k.z);
    const sky=.33+.26*ny;
    const edge=1-Math.min(1,Math.abs(nx*e.x+ny*e.y+nz*e.z));
    const rim=Math.max(0,nx*l.x+ny*l.y+nz*l.z)*(.49+edge*edge);
    const m=this.shine;
    let spec=Math.max(0,nx*h.x+ny*h.y+nz*h.z);
    spec*=spec;spec*=spec;spec*=spec;spec*=spec;
    spec*=.022+m*spec;
    const s=this.sun,amb=this.ambient,back=this.rim;
    const glint=edge*edge*(.037+m*.38);
    let f=0,p=0;
    if(this.falloff&&this.cw[a]<28){
      const pos=this.point,w=this.matrix,x=pos.getX(a),y=pos.getY(a),z=pos.getZ(a);
      const X=x*w[0]+y*w[4]+z*w[8]+w[12],Y=x*w[1]+y*w[5]+z*w[9]+w[13],Z=x*w[2]+y*w[6]+z*w[10]+w[14];
      const o=this.flares,q=this.lightPos;
      f=1/(1.2+(X-o.x)**2+(Y-o.y)**2+(Z-o.z)**2);
      p=1/(1+(X-q.x)**2+(Y-q.y)**2+(Z-q.z)**2);
    }
    const flash=this.flash,neon=this.neon;
    this.r=channel(r*(.061+amb.r*sky+s.r*sun+back.r*rim+flash.r*f+neon.r*p)+spec*s.r+glint*back.r+f*flash.r*.054+this.er);
    this.g=channel(g*(.09+amb.g*sky+s.g*sun+back.g*rim+flash.g*f+neon.g*p)+spec*s.g+glint*back.g+f*flash.g*.054+this.eg);
    this.b=channel(b*(.147+amb.b*sky+s.b*sun+back.b*rim+flash.b*f+neon.b*p)+spec*s.b+glint*back.b+f*flash.b*.054+this.eb);
  }
  vertex(i,front){
    const n=this.norms,m=this.normal.elements;
    if(this.valid[i]===(front?1:2))return;
    this.valid[i]=front?1:2;
    const x=n.getX(i),y=n.getY(i),z=n.getZ(i);
    const dx=x*m[0]+y*m[3]+z*m[6],dy=x*m[1]+y*m[4]+z*m[7],dz=x*m[2]+y*m[5]+z*m[8];
    const scale=(front?1:-1)/Math.sqrt(dx*dx+dy*dy+dz*dz+1e-30);
    const c=this.tint,v=this.vc;
    this.light(dx*scale,dy*scale,dz*scale,c.r*(v?v.getX(i):1),c.g*(v?v.getY(i):1),c.b*(v?v.getZ(i):1),i);
    this.red[i]=this.r;this.green[i]=this.g;this.blue[i]=this.b;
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
    this.point=p;this.norms=geo.attributes.normal;
    const smooth=idx&&this.norms&&!mat.flatShading&&!mat.isMeshBasicMaterial&&color;
    if(smooth)this.valid.fill(0,0,p.count);
    this.vc=vc;this.tint=color;this.er=er;this.eg=eg;this.eb=eb;
    this.shine=(1-(mat.roughness??.87))*(.17+.96*(mat.metalness||0));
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
      // Most subpixel trim on a distant chassis covers no sample at all.
      if(size===3&&Math.abs(area)<1&&(
       Math.ceil(Math.min(y[a],y[b],y[c]))>=Math.max(y[a],y[b],y[c])||
       Math.ceil(Math.min(x[a],x[b],x[c]))>=Math.max(x[a],x[b],x[c])))continue;
      if(smooth&&size===3&&a===A&&b===B&&c===C){
        this.vertex(a,front);this.vertex(b,front);this.vertex(c,front);
        this.triangle(a,b,c,null);continue;
      }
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
        // Large unindexed triangles need interpolated irradiance to avoid
        // a diagonal discontinuity across the two halves of a flat panel.
        if(this.falloff&&Math.abs(area)>580&&this.norms&&size===3&&a===A&&b===B&&c===C&&!idx&&color){
          this.valid[a]=this.valid[b]=this.valid[c]=0;
          this.vertex(a,front);this.vertex(b,front);this.vertex(c,front);
          this.triangle(a,b,c,null);continue;
        }
        this.light(nx*s,ny*s,nz*s,r,g,bl,A);
      }else{
        this.r=channel(r+er);this.g=channel(g+eg);this.b=channel(bl+eb);
      }
      const packed=rgba(this.r,this.g,this.b);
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
    let rx,ry,gx,gy,bxStep,byStep;
    const {red:R,green:G,blue:B}=this;
    // Large triangles often share one shade after sRGB conversion. Their
    // barycentric colour gradients would be exactly zero on every scanline.
    if(packed===null&&R[a]===R[b]&&R[a]===R[c]&&G[a]===G[b]&&G[a]===G[c]&&B[a]===B[b]&&B[a]===B[c])
      packed=rgba(R[a],G[a],B[a]);
    if(packed===null){
      rx=((R[b]-R[a])*by-(R[c]-R[a])*ay)*inv;ry=(ax*(R[c]-R[a])-bx*(R[b]-R[a]))*inv;
      gx=((G[b]-G[a])*by-(G[c]-G[a])*ay)*inv;gy=(ax*(G[c]-G[a])-bx*(G[b]-G[a]))*inv;
      bxStep=((B[b]-B[a])*by-(B[c]-B[a])*ay)*inv;byStep=(ax*(B[c]-B[a])-bx*(B[b]-B[a]))*inv;
    }
    for(let row=top;row<bottom;row++){
      const px=x0+(row-y0)*ac;
      const qx=row<y1?x0+(row-y0)*ab:x1+(row-y1)*bc;
      const l=Math.max(0,Math.ceil(Math.min(px,qx)));
      const right=Math.min(w,Math.ceil(Math.max(px,qx)));
      if(l>=right)continue;
      const end=row*w+right;
      let d=z0+(row-y0)*dzdy+(l-x0)*dzdx;
      if(packed===null){
        let r=R[a]+(row-y0)*ry+(l-x0)*rx,g=G[a]+(row-y0)*gy+(l-x0)*gx,b=B[a]+(row-y0)*byStep+(l-x0)*bxStep;
        for(let i=row*w+l;i<end;i++,d+=dzdx,r+=rx,g+=gx,b+=bxStep){
          if(d>depth[i]){depth[i]=d;pixels[i]=rgba(r|0,g|0,b|0)}
        }
      }else for(let i=row*w+l;i<end;i++,d+=dzdx){
        if(d>depth[i]){depth[i]=d;pixels[i]=packed;}
      }
    }
  }
}
