import {weather} from './weather85.js';
import {vehicleDamage65} from './locations65.js';
import * as T from './three.module.js';
import {movingArena,vehicleThemes} from './vehicles.js';
const V=T.Vector3, pi=Math.PI;
const lit=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
export const unlit=new T.MeshBasicMaterial({vertexColors:true});
const crate=new T.BoxGeometry(1,1,1),axis=new V(0,1,0);
const dark=0x253e5d,mid=0x516e8a,steel=0x97adbe,edge=0xd7e1e8,white=0xfff6da,amber=0xffac0c;
const col=new T.Color(), temp=new V();
export function batch(){
 let pos=[],clr=[];
 function solid(geometry,c,x,y,z,w,h,d,q=null){
  col.setHex(c);
  let p=geometry.attributes.position,idx=geometry.index;
  for(let k=0;k<(idx?idx.count:p.count);k++){
   temp.fromBufferAttribute(p,idx?idx.getX(k):k);
   temp.x*=w;temp.y*=h;temp.z*=d;
   if(q)temp.applyQuaternion(q);
   pos.push(temp.x+x,temp.y+y,temp.z+z);
   clr.push(col.r,col.g,col.b);
  }
 }
 function tri(c,a,b,d){
  col.setHex(c);
  pos.push(...a,...b,...d);
  for(let n=0;n<3;n++)clr.push(col.r,col.g,col.b);
 }
 function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
 function box(c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  solid(crate,c,x,y,z,w,h,d,(rz||ry||rx)?new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)):null);
 }
 function beam(c,a,b,r){
  let dir=new V().subVectors(b,a),len=dir.length(),m=b.clone().lerp(a,.5);
  solid(crate,c,m.x,m.y,m.z,r,len,r,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()));
 }
 function mesh(m=lit){
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.computeVertexNormals();
  const part=new T.Mesh(g,m);part.receiveShadow=m===lit;return part;
 }
 return {box,beam,mesh,solid,tri,quad};
}
function tower(scene,x,z,h,flip){
 const {box,beam,mesh}=batch();
 const y=h-.6;
 for(let i of [-1,1])for(let j of [-1,1])box(amber,x+i*.46,y-10,z+j*.46,.12,20,.12);
 for(let i=0;i<18;i++){
  let a=x+.46*(i%2?1:-1),b=2*x-a;
  beam(0xe78a18,new V(a,y-i,z+.45),new V(b,y-i-1,z+.45),.098);
  box(amber,x,y-i,z,.98,.1,.98);
 }
 for(let i=0;i<2;i++)box(amber,x+3.5*flip,y+.65*i,z,19,.145,.65);
 for(let i=0;i<20;i++){
  let a=x+flip*(-6+.95*i);
  beam(0xf69412,new V(a,y+.65*(i%2),z+.26),new V(a+.95*flip,y+.65*(1-i%2),z+.26),.095);
 }
 box(amber,x,y+1.46,z,.24,2.7,.32);
 for(let k of [-5,6,12])beam(dark,new V(x,y+2.8,z),new V(x+k*flip,y+.65,z),.052);
 box(steel,x-flip*4.8,y-.3,z,2.25,1.05,1.1);
 box(amber,x+flip*.95,y-.4,z,1.15,1.4,1.25);
 box(0x294c67,x+flip*.95,y-.25,z+.62,.9,.8,.05);
 box(dark,x+flip*8,y-1.68,z,.04,3.35,.04);box(amber,x+flip*8,y-3.45,z,.3,.34,.3);
 scene.add(mesh());
}

// The same roof extents and obstacle positions are used for every match.
// Stone, inlays and cladding are location-specific, along with the light rig.
export const themes=[
 {deck:0x7795b5, line:0x496886, trim:0xffb31c, fill:0xd0d4d5, frame:0x526983, wall:0x2e6590, glass:[0x4084a8,0x539abd,0x387096],sky:0xfffaff,sun:0xffebc5,rim:0x95e2ff},
 {deck:0x243259, line:0x101832, trim:0xff409a, fill:0x6782a5, frame:0x292b54, wall:0x2f3262, glass:[0x151b3b,0x362955,0x162847],sky:0x9eacff,sun:0xbcd5ff,rim:0xff3ca1},
 {deck:0xd49a64, line:0x955848, trim:0xffbd43, fill:0xffddac, frame:0x984d31, wall:0xc08759, glass:[0x855875,0xf99265,0x774572],sky:0xffc2a9,sun:0xffdd8d,rim:0xff6670},
 {deck:0xba6650, line:0x85362a, trim:0xffcf88, fill:0xf8dab0, frame:0x58565b, wall:0xf2a66a, glass:[0x4b6c7b,0x2c5e64,0x356476],sky:0xfffcff,sun:0xffe4ae,rim:0x68deff},
 {deck:0xc4e6ff, line:0x94bcd8, trim:0xff6435, fill:0xdfeef1, frame:0x3c5c84, wall:0x573d39, glass:[0x475673,0xffb033,0x416084],sky:0xc4e7ff,sun:0xfffaff,rim:0x8bccff},
 ...vehicleThemes
];
const sides=[-1,1],rod=new T.CylinderGeometry(1,1,1,10),tip=new T.ConeGeometry(1,1,10),stone=new T.IcosahedronGeometry(1,0);
const quarter=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi*.5);
function skyline(scene,map,p,animate) {
 const {box,beam,mesh,solid}=batch(),light=batch();
 for(const [x,z,y,w,d] of [[-13,-24,2.6,5,5],[14,-24,4,6,7],[10,-11,-3,6,8],[-10,-12,-2,5,6],[-21,-41,7,7,8],[28,-44,9,8,6],[-8,-42,-1.4,6,7],[9,-44,-2,7,6]]){
  const top=map===3||map===4?y-2:y, facade=z+d/2;
  const wall=map===3?[0xd87353,0xffcc83,0xffe3bd][Math.abs(x)%3]:p.wall;
  box(wall,x,top-11,z,w,22,d);
  if(map<3){
   for(let i=0;i<8;i++)box(p.glass[(i+Math.abs(x))%3],x,top-1.2-2.25*i,z,w+.045,1.64,d+.045);
   for(let j=-2;j<=2;j++)box(map===0?0x8cabc1:p.frame,x+j*w*.21,top-9,z,.2,18,d+.12);
   box(p.frame,x,top,z,w+.25,.3,d+.25);
   if(map===0){
    box(steel,x+.4,top+.5,z,2.2,1.1,2);box(mid,x-.4,top+1.75,z,.065,3.2,.065);
    light.box(0xff673e,x-.4,top+3.42,z,.13,.13,.13);
   } else if(map===1){
    const neon=x<0?0xf350b6:0x19dafd;
    for(let j=0;j<8;j++)light.box(j%3?neon:0xffdc6f,x+w*.27,top-j*1.82,facade+.08,1.31,.17,.11);
    box(0x100d2e,x-w*.21,top-2,facade+.18,1.21,7.5,.23);
    for(let j=0;j<5;j++){
     const a=top+1-j*1.35;
     light.box(neon,x-w*.21,a,facade+.32,.85,.153,.05,-.3*j);
     light.box(neon,x-w*.21,a,facade+.32,.153,.85,.05,-.67*j);
    }
    light.box(neon,x,top+.24,z,w+.16,.081,d+.15);
   } else {
    for(let k=0;k<3;k++){
     box(wall,x,top+.41+k*.77,z,w*(.83-.19*k),.79,d*(.83-.19*k));
     light.box(0xffda81,x,top+.78+k*.77,z,w*(.86-.19*k),.078,d*(.86-.19*k));
    }
    solid(tip,0xe69e5a,x,top+4,z,.22,4,.22);
   }
  } else {
   const snowy=map===4;
   for(const side of sides){
    box(snowy?edge:0xc7452a,x+side*w*.25,top+.49,z,w*.62,.41,d+.64,-side*.38);
    box(snowy?0x51363b:0xf5894a,x+side*w*.25,top+.27,z,w*.62,.18,d+.6,-side*.38);
   }
   box(p.frame,x-w*.29,top+.89,z+.51,.55,2.15,.62);
   box(p.fill,x-w*.29,top+1.94,z+.51,.82,.28,.86);
   for(let row=0;row<5;row++)for(let col=-1;col<=1;col++){
    const u=x+col*w*.31,v=top-1.5-row*2.6;
    box(p.glass[(row+col+1)%3],u,v,facade,1.06,1.64,.08);
    box(snowy?edge:0xffdcbd,u,v-.8,facade+.12,1.35,.12,.32);
    if(!snowy)for(let side of sides)box(0x276c60,u+.664*side,v,facade+.03,.25,1.63,.094);
   }
  }
 }
 scene.add(mesh());if(map<3)scene.add(light.mesh(unlit));
 if(!map){tower(scene,-12,-35,7.7,1);tower(scene,17,-41,8.9,-1)}
 if(map===4){
  const cable=batch();
  for(const s of sides)cable.beam(dark,new V(-22,8,-32+s*.36),new V(22,1,-32+s*.36),.049);
  const tram=batch();
  tram.box(0xcd3928,0,-.95,0,1.65,1.32,1.01);
  tram.box(0x314d6b,0,-.801,0,1.686,.771,1.041);
  tram.box(0xfffcf9,0,-.265,0,1.76,.14,1.13);
  tram.box(dark,0,-.071,0,.162,.29,.12);
  tram.box(dark,0,-.81,0,.095,.92,1.06);
  const car=tram.mesh();
  scene.add(cable.mesh(),car);
  animate.push(t=>{const x=19*Math.sin(t*.074+.38);car.position.set(x,4.5-7*x/44,-32);car.rotation.z=.034*Math.sin(2.2*t)});
 }
}
function roof(scene,map,p,far,dist,animate) {
 const {box,beam,mesh,solid}=batch(), glow=batch(),z=far?-dist:0,side=far?1:-1;
 const base=z-side*1.54,lip=z+side*1.83,back=z-side*3.5;
 box(p.deck,0,-.21,base,14,.42,6.8);
 box(p.frame,0,-.42,base,14.03,.21,6.85);
 box(p.wall,0,-10.5,base,13.87,20,6.59);
 if(far){
  const period=map>=3?2.28:1.73;
  for(let row=0;row<5;row++){
   for(let col=0;col<(map>=3?6:8);col++){
    const x=(col-(map>=3?2.5:3.5))*period;
    const y=-1.53-row*2.12;
    box(p.glass[(row+col+row*col)%3],x,y,lip-.077,map>=3?1.23:1.64,1.65,.08);
    if(map===3){
     for(let s of sides)box(0x29705e,x+s*.818,y,lip,.346,1.68,.095);
     box(p.fill,x,y+.8,lip,1.51,.19,.21);
     box(p.fill,x,y,lip,.059,1.62,.081);
    }
    if(map===4)box(p.frame,x,y,lip,.079,1.65,.092);
   }
   box(p.frame,0,-2.43-row*2.12,lip,14,.21,.24);
  }
  if(map<3)for(let i=-4;i<=4;i++)box(i%2?p.frame:p.fill,i*1.73,-5.64,lip,.155,10.5,.27);
  box(p.fill,0,-.206,lip,14,.32,.21);
  glow.box(p.trim,0,-.235,lip+.117,13.94,.073,.043);
  if(map===4)for(let k=0;k<41;k++){
   const scale=.1+.3*(.5+.5*Math.cos(k*17));
   solid(tip,0xd0f6ff,k*.34-6.8,-.356-scale/2,lip+.16,.053,scale,.067,new T.Quaternion(0,0,1,0));
  }
 }
 // Grouted paving, service strip and high-contrast parapet edging.
 for(let n=-6;n<=6;n+=map===3?1:2)box(p.line,n,.002,base,.014,.004,6.8);
 for(let i=0;i<(map===3?9:4);i++)box(p.line,0,.002,lip-side*(.34+i*(map===3?.78:1.87)),14,.005,.018);
 glow.box(p.trim,0,.008,lip-side*.25,13.95,.01,.12);
 box(p.frame,0,.008,lip-side*.34,13.95,.01,.03);
 box(map===4?p.frame:p.fill,0,.008,z-side*1.1,13.5,.012,.06);
 for(let i=-11;i<=11;i++)glow.box(p.trim,i*.54,.009,z-side*1.37,.32,.01,.11,0,.45);
 if(map===1){
  for(let k=0;k<32;k++){
   const x=6.4*Math.cos(k*3.41);
   box(x>0?0x2a4966:0x522f67,x,.006,base+2.9*Math.sin(k*13),.55+.47*Math.sin(k*11),.005,.086);
  }
 }
 for(const s of sides){
  const x=s*6.25;
  box(p.fill,x,.46,z,.96,.89,1.53);
  box(p.frame,x,.49,z+.762,.78,.62,.025);
  for(let k=0;k<5;k++)box(p.line,x,.24+k*.12,z+.79,.78,.043,.04);
  box(map===4?white:p.fill,x,.94,z,1.05,.09,1.57);
  box(p.frame,s*6.8,.4,base,.08,.8,6.5);
  glow.box(p.trim,s*6.8,.83,base,.12,.08,6.5);
  if(!far)continue;
  for(let i=0;i<5;i++)box(p.frame,s*(3.4+i*.8),.455,back,.066,.9,.08);
  box(p.frame,s*5,.45,back,3.27,.071,.08);
  glow.box(p.trim,s*5,.91,back,3.32,.072,.096);
  if(map===0){
   if(s>0){
    box(steel,5.3,.84,back,1.42,1.68,1);
    for(let k=0;k<5;k++)box(dark,5.3,1.05+k*.11,back+.5,1.04,.061,.02);
    box(mid,5.3,1.73,back,1.51,.12,1.09);box(mid,5.65,2.4,back,.06,1.4,.06);
    glow.box(amber,5.65,3.11,back,.098,.13,.098);
   }else{
    box(mid,-4.7,1.25,back,.1,2.5,.12);
    glow.box(0xff5d39,-4.7,2.54,back,.17,.15,.15);
    const b=batch();
    b.box(0xe52722,-.52,0,0,1.04,.661,.027);
    b.solid(rod,white,-.413,0,.022,.206,.011,.206,quarter);
    b.solid(rod,0xe52722,-.47,0,.033,.166,.012,.166,quarter);
    for(let a=0;a<5;a++)b.box(white,-.719+.041*Math.sin(2*pi*a/5),.041*Math.cos(2*pi*a/5),.041,.049,.095,.013,-2*pi*a/5);
    const flag=b.mesh();scene.add(flag);flag.position.set(-4.708,2.05,back);
    animate.push(t=>{flag.rotation.y=.218+.16*Math.sin(3.61*t);flag.rotation.z=.051*Math.sin(2.55*t)});
   }
  } else if(map===1){
   const accent=s<0?0xff368b:0x17eeff;
   box(p.frame,x,1.69,back,1.34,3.38,.37);
   box(0x161129,x,1.98,back+.206,1.246,2.628,.14);
   for(const dir of sides){
    glow.box(accent,x+dir*.542,1.95,back+.3,.051,2.42,.031);
    glow.box(accent,x,1.95+dir*1.21,back+.3,1.13,.051,.031);
    for(let j=0;j<3;j++)glow.box(accent,x+dir*.194,1.12+j*.716,back+.312,.511,.122,.032,-dir*.654);
   }
   for(let k=0;k<4;k++){
    const u=s*(3.65+k*.501);
    glow.solid(rod,k%2?0xff3071:0xff9e46,u,1.293,back,.157,.389,.157);
    box(p.frame,u,1.49,back,.27,.081,.271);
   }
  } else if(map===2){
   const u=s*4.64;
   solid(rod,p.frame,u,.355,back,.47,.311,.71);
   solid(rod,p.trim,u,.711,back,.49,.49,.1);
   for(let i=0;i<5;i++)solid(rod,0x924f35,u+.11*i,.92+.323*i,back,.097,.135,.34);
   for(let j=0;j<10;j++){
    const a=pi*j/5,r=.744+.134*Math.sin(j*7);
    solid(stone,j%2?0x46806c:0x396857,u+.52+r*Math.cos(a),2.3+.21*Math.sin(a*3),back+r*Math.sin(a),1.23,.116,.356,new T.Quaternion().setFromEuler(new T.Euler(0,-a,-.44+.17*Math.cos(a))));
   }
   box(p.frame,s*3.52,.91,back,.141,1.82,.153);
   glow.solid(rod,0xffeb95,s*3.52,1.883,back,.13,.157,.326);
   solid(tip,p.trim,s*3.52,2.205,back,.196,.35,.196);
  } else if(map===3){
   const u=4.619*s;
   box(0xb94e33,u,1.1,back,.77,2.2,.79);
   for(let i=0;i<4;i++)box(p.fill,u,.481*i+.25,back,.814,.081,.827);
   box(p.fill,u,2.21,back,1.05,.226,1.04);
   solid(rod,p.wall,u,2.49,back,.265,.34,.44);
   solid(rod,p.frame,u,2.748,back,.33,.33,.122);
   box(0xb34324,s*3.56,.51,back+.15,1.39,.6,.59);
   for(let k=0;k<7;k++){
    const a=s*(2.96+k*.204);
    solid(stone,0x438e42,a,.932,back+.17,.259,.261,.219);
    solid(stone,k%2?0xf7294d:0xffb923,a,1.116+.065*Math.cos(k*4),back+.29,.139,.156,.12);
   }
  } else {
   for(let k=0;k<3;k++){
    const u=s*(3.75+k*.993);
    const scale=[.63,1,.75][k];
    box(0x69392c,u,.635,back,.206,1.27,.21);
    for(let i=0;i<3;i++){
     const r=scale*(1.06-.232*i),y=.341+scale*(1.07+.68*i);
     solid(tip,0x29594c,u,y,back,r,scale*1.966,r);
     solid(tip,0xf5fdff,u,y+.218,back,r*.909,scale*1.721,r*.909);
    }
    solid(stone,0xf0fcff,u,.086,back,.966,.274,.776);
   }
  }
 }
 const architecture=mesh();architecture.castShadow=true;architecture.name='roof-tiles';
 scene.add(architecture,glow.mesh(unlit));
}
export function buildSet(map,dist,low=false){
 const group=new T.Group(),p=themes[map],animate=[];
 const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 if(map>=5)movingArena(group,map,dist,p,animate,batch,unlit,low);
 else{
  skyline(group,map,p,animate);
  roof(group,map,p,false,dist,animate);
  roof(group,map,p,true,dist,animate);
 }
 vehicleDamage65({group,map,animate,low,batch,unlit});
 weather({group,dist,map,animate,low,batch,unlit});
 return {group,update(t,state){for(const f of animate)f(still?.matches?0:t,state)},dispose(){group.traverse(part=>part.geometry?.dispose())}};
}
