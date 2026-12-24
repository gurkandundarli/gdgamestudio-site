// A swept lock or narrow cord. Use a transported frame, so curls don't
// flip where the path passes through a vertical or a horizontal tangent.
import {Vector3 as V} from './three.module.js';
const {sin,cos,PI}=Math;
export function blend(a,b,t){
 t=Math.min(1,Math.max(0,t));
 const m=d=>Math.round(((a>>d)&255)*(1-t)+((b>>d)&255)*t);
 return m(16)*65536+m(8)*256+m(0);
}
export function sculpt(patch){
 return (node,base,highlight,path,depth=.75,steps=7,n=8)=>{
   const [a,b,c,d]=path;
   const at=(u,k)=>a[k]*(1-u)**3+3*b[k]*u*(1-u)**2+3*c[k]*u*u*(1-u)+d[k]*u**3;
   const origin=new V(),tangent=new V(),wide=new V(1,0,0),out=new V();
   let width;
   patch(node,n,steps,(u,t,i,j)=>{
     if(!i){
       origin.set(at(t,0),at(t,1),at(t,2));
       tangent.set(...[0,1,2].map(k=>at(t+.001,k)-at(t-.001,k))).normalize();
       if(!j&&Math.abs(tangent.x)>.93)wide.set(0,1,0);
       wide.addScaledVector(tangent,-tangent.dot(wide)).normalize();
       out.crossVectors(tangent,wide);
       width=at(t,3);
     }
     const x=width*sin(2*PI*u),z=width*depth*cos(2*PI*u);
     const k=highlight===base?base:blend(base,highlight,(.12+.81*(i===0||i===n/2)+.16*sin(4*PI*u))*sin(PI*t));
     return [origin.x+x*wide.x+z*out.x,origin.y+x*wide.y+z*out.y,origin.z+x*wide.z+z*out.z,k];
   },false,true);
 };
}
