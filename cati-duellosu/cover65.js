import * as T from './three.module.js';
import {batch} from './scenery.js';

const {sin,cos}=Math;
const tint=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
const gun=0x202834,rivet=0xb5bbc0,black=0x101521;
// All trim is part of the owning cell. A column can shear off without
// leaving an unsupported rail, a floating strap or an invisible blocker.
function cut(b,c,x,y,w,h,z,r,bevel=.012){
 const l=x-w*.5,d=y-h*.5,u=x+w*.5,t=y+h*.5;
 const loop=(k,a)=>[[l+r,d+k,a],[u-r,d+k,a],[u-k,d+r,a],[u-k,t-r,a],
  [u-r,t-k,a],[l+r,t-k,a],[l+k,t-r,a],[l+k,d+r,a]];
 const face=loop(bevel,z),edge=loop(0,z-bevel),rear=loop(0,-z);
 const shades=[.58,.68,.89,1.14,1.28,1.15,.9,.7].map(k=>tint(c,k));
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  if(i>0&&j!==0){
   b.tri(c,face[0],face[i],face[j]);
   b.tri(c,rear[0],rear[j],rear[i]);
  }
  b.quad(shades[i],face[i],edge[i],edge[j],face[j]);
  b.quad(shades[i],edge[i],rear[i],rear[j],edge[j]);
 }
}
function stone(b,map,i,j,cap,seed){
 const sand=[2,16,37,42].includes(map),brick=[0,3,22,38,39,45].includes(map);
 const colors=sand?[0xce9451,0xe6b974,0xf5cd93,0xe3ad69]:
  brick?[0xaf5740,0xc8744b,0x97443a,0xcc8768]:[0x968f85,0x8a8076,0xcfc4a7,0xb3ae9d];
 b.box(sand?0x825536:brick?0x694940:0x524942,0,0,0,.597,.469,.268);
 const rows=brick?3:2;
 for(let n=0;n<rows;n++){
  const y=-.235+(n+.5)*.47/rows;
  const split=(i+j+n)%2===0?.27:brick?.17:0;
  const seam=split&&((i+n)%2?.3-split:split-.3);
  const bands=!split?[[-.3,.3]]:[[-.3,seam],[seam,.3]];
  for(const [l,r] of bands){
   const k=seed+17*n+7*l;
   const c=colors[Math.floor(2+1.99*sin(k*16.21))];
   const z=.159+.013*sin(8*k);
   cut(b,c,(l+r)/2,y,r-l-.008,.47/rows-.01,z,brick?.018:.032,brick?.009:.014);
   for(let p=0;p<4;p++){
    const x=l+.05+(r-l-.1)*(.5+.5*cos(k+p*11)),v=y+.041*sin(k*4+p*8);
    b.tri(tint(c,p%2?.49:1.26),[x,v,z+.001],[x+.025,v-.003,z+.001],[x+.009,v+.011,z+.001]);
   }
  }
 }
 if(cap){
  cut(b,sand?0xf6d7a4:brick?0xe1c6a8:0xabada1,0,.184,.598,.097,.207,.019);
  b.box(sand?0x823919:0x403538,0,.14,.185,.595,.024,.023);
  if(sand){
   b.box(0x166b7c,0,.179,.209,.59,.033,.005);
   for(let s=-3;s<=3;s++)b.box(0xf7b557,s*.078,.179,.213,.023,.023,.004,.785);
  }
 }
}
function timber(b,i,j,seed){
 b.box(0x422318,0,0,0,.597,.467,.26);
 for(let a=-1;a<=1;a++){
  const x=a*.198,k=a+seed;
  const c=tint(0xc78248,.85+.24*sin(k*23));
  b.box(c,x,0,0,.191,.459,.289);
  for(let n=0;n<5;n++){
   const l=x+.064*cos(k+n*8.2),y=sin(k*4+n*7)*.137;
   b.tri(tint(c,n%2?.58:1.32),[l-.007,y-.064,.146],[l+.004,y,.146],[l+.009,y+.142,.146]);
  }
 }
 const sign=j?1:-1;
 b.box(0xe6a45c,0,sign*.192,0,.597,.082,.338);
 b.box(0x6d3920,0,sign*.145,.164,.597,.013,.013);
 if(i){
  b.box(0xd59254,.248*i,0,0,.092,.464,.342);
  b.box(gun,.222*i,sign*.18,.175,.151,.101,.019);
  b.box(gun,.25*i,sign*.118,.177,.094,.073,.018);
  for(const u of [.18,.25])b.box(rivet,u*i,sign*.17,.19,.024,.024,.013,.785);
  b.box(rivet,.25*i,sign*.106,.191,.023,.023,.013,.785);
 }
 // Matching halves of a diagonal shipping brace on opposite sides.
 const a=i||1;
 for(const s of i?[a]:[-1,1]){
  const w=i?.477:.261;
  const x=i?-.061*i:s*.154;
  const y=sign*(i?.039:-.091);
  for(const [d,c] of [[.16,0x683f25],[.172,0xdda161]])
   b.box(c,x,y+(d-.17),d,w,.083,.023,s*sign*.329);
 }
 if(!i){
  if(!j)b.box(0x44332a,0,.037,.18,.153,.088,.013);
  else{
   b.box(0x5e4637,0,.188,.176,.178,.083,.021);
   b.box(0xbc9357,0,.17,.19,.071,.105,.022);
   b.box(0x493528,0,.149,.205,.035,.021,.012);
  }
 }
}
function alloy(b,i,j,trim,c,future){
 cut(b,0x171d2b,0,0,.597,.467,.147,.045);
 cut(b,c,0,0,.561,.421,.169,.061,.018);
 const y=(j-1)*.018;
 b.box(gun,0,y,.173,.385,.199,.012);
 if(future){
  for(const d of [-1,1]){
   b.box(trim,.108*d,y,.182,.105,.021,.009);
   b.box(0x6d86a5,.177*d,y,.182,.016,.168,.014);
  }
  b.box(trim,0,y,.183,.07,.07,.011,.785);
  b.box(gun,0,y,.191,.042,.042,.008,.785);
 }else{
  for(let h=-1;h<=1;h++){
   b.box(black,0,h*.061+y,.181,.361,.041,.012);
   b.box(tint(c,.9),0,h*.061+y+.013,.187,.36,.024,.012);
  }
 }
 for(const d of [-1,1]){
  b.box(black,d*.234,0,.173,.038,.298,.013);
  for(const h of [-1,1])b.box(rivet,d*.234,h*.127,.183,.022,.022,.014,.785);
 }
 if(j===2||j===0){
  const side=j===2?1:-1;
  b.box(gun,0,side*.201,0,.594,.06,.383);
  b.box(i===0?trim:0x74818b,0,side*.206,.195,i===0?.324:.169,.024,.012);
 }
}
function barrier(b,map,p,i,j,seed){
 const suit=[1,23,31,32,40,41,43,44].includes(map);
 const jersey=[5,8,13,18,19,25,26,30,36,46].includes(map);
 if(suit){
  alloy(b,i,j,map===41?0xff6937:map===44?0xff3791:0x4cf4ff,i===0?0x30415f:0x57627d,true);
  return;
 }
 if(!jersey){stone(b,map,i,j,j===2,seed);return}
 const z=[.238,.181,.142][j],c=[0x8c9295,0xb1b8b5,0xddddd6][j];
 cut(b,c,0,0,.597,.468,z,.027,.019);
 if(!j)b.box(0x465666,0,-.166,.239,.18,.081,.007);
 if(j===2){
  const enamel=map===46?0x194581:map===36?0x148d86:0xc53e28;
  b.box(enamel,0,.147,0,.596,.163,.313);
  b.box(0xf3ede0,0,.146,.16,.305,.164,.013);
  for(const d of [-1,1])b.box(0x56595a,.19*d,-.087,.145,.033,.033,.01,.785);
 }else for(let n=0;n<12;n++){
  const x=.24*cos(seed+n*9.1),y=.18*sin(n*4.2+seed);
  b.tri(tint(c,n%3?.56:1.3),[x,y,z+.001],[x+.036,y-.006,z+.001],[x+.017,y+.014,z+.001]);
 }
}
function pane(b,i,j,p){
 cut(b,0x41899e,0,0,.596,.465,.047,.019,.009);
 const color=0x92dfea;
 for(let n=0;n<2;n++){
  const x=(j*2-i*1.5+n*.53)*.082-.068,w=n?.019:.062;
  b.quad(color,[x-.114,-.207,.049],[x+w-.114,-.207,.049],[x+w+.108,.207,.049],[x+.108,.207,.049]);
 }
 for(const d of [-1,1]){
  b.box(0x294255,d*.284,0,0,.028,.468,.128);
  b.box(0xa3d7de,0,d*.221,0,.569,.022,.136);
  b.box(0x233346,.232*d,j?.185:-.185,0,.091,.074,.153);
  b.box(p.trim,.232*d,j?.185:-.185,.079,.021,.022,.009,.785);
 }
}
export function cover65(material,map,p,i,j){
 const b=batch(),seed=i*39+j*17+map;
 const future=[1,23,31,32,41,42,44].includes(map);
 if(material==='concrete')barrier(b,map,p,i,j,seed);
 if(material==='wood')timber(b,i,j,seed);
 if(material==='metal'){
  const paint=future?0x435474:[0x6c8077,0x805f4b,0x42576a,0x5d646a,0x64715a][map%5];
  alloy(b,i,j,p.trim,tint(paint,.92+.14*sin(seed)),future);
 }
 if(material==='glass')pane(b,i,j,p);
 const mesh=b.mesh(),{position:a,color:c}=mesh.geometry.attributes;
 // Bake crevice occlusion into each independent fragment. A small base
 // gradient keeps the feet grounded under overcast light and on the CPU.
 for(let n=0;n<a.count;n++){
  const x=a.getX(n),y=a.getY(n),z=a.getZ(n);
  const k=(j===0?.69+.29*(y+.235)/.47:.96+.16*y)*(1-.09*Math.abs(x)*3)*(z<0?.9:1);
  c.setXYZ(n,k*c.getX(n),k*c.getY(n),k*c.getZ(n));
 }
 mesh.name='cover-'+material;mesh.castShadow=true;
 return mesh;
}
