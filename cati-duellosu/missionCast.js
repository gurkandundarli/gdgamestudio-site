// Local coordinates face right. Reflect the wind into the actor's coordinates
// exactly once. All poses and particle phases can be sampled at replay time.
const ink='#061428',shadow='#112541',steel='#416281',ice='#9ccee2',gold='#ffca51';
const pi=Math.PI,tau=pi*2,{sin,cos,abs,sqrt}=Math;
const coats=[
 ['#245f94','#42b6ce','#b0ffff','#fab740'],
 ['#62418a','#a076d8','#e3c6ff','#ffdd7c'],
 ['#9e5529','#ed9e30','#ffe583','#4fe0da'],
 ['#1b665f','#40b093','#a1ffe2','#ffe1ac'],
 ['#3b4d72','#7893b3','#ceeaf5','#e5a0ff'],
 ['#52608d','#546fe0','#8ab7ff','#6bffe9'],
 ['#80436f','#c576ab','#ffc8f3','#96fafa'],
 ['#53747e','#e0ede5','#fff8e6','#ffa840']
];
const guards=[
 ['#19334e','#335774','#89b8cf','#ff743e'],
 ['#283654','#4a5c7c','#98c5e5','#ffc347'],
 ['#294138','#547066','#bdd3a8','#ff9562'],
 ['#452f46','#6c4d67','#dca580','#ffa736']
];
const hairColors=[['#291d2a','#674139'],['#5d3021','#c26336'],['#221d38','#494779'],['#8a4b29','#f4b955'],['#162733','#3d6475']];
const skins=[['#c97b51','#ffbf82'],['#88503e','#ce8961'],['#d7906d','#ffdcac'],['#633836','#ad654e']];
function poly(c,color,x,y,...pts){
 c.beginPath();c.moveTo(x,y);
 for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 c.closePath();c.fillStyle=color;c.fill();
}
function dot(c,color,x,y,w,h=w){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
}
function bar(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,color,d,x,y,a,b){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=d;c.stroke();
}
function fade(c,y,h,high,mid,low){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,high);g.addColorStop(.49,mid);g.addColorStop(1,low);return g;
}
function lamp(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'c0');g.addColorStop(1,col+'00');dot(c,g,x,y,r);
}
// Two trailing control points lag the root of each strip. Long pieces move
// more slowly and the weight of the free end pulls it down between gusts.
function ribbon(c,x,y,flow,phase,length,width,drop,base,edge,fork=false){
 const f=abs(flow),d=flow<0?-1:1;
 const h=length*(.49+.48*f),rise=drop*(1-.58*f);
 const wave=(.24+.76*f)*Math.min(9,length*.26);
 const m=sin(phase-1)*wave*.66,b=sin(phase-2.45)*wave;
 const ex=x+d*h,ey=y+rise+b;
 const a=x+d*h*.33,z=x+d*h*.68;
 c.beginPath();c.moveTo(x,y);
 c.bezierCurveTo(a,y+rise*.23+m,z,y+rise*.62+m,ex,ey);
 if(fork)c.lineTo(ex-d*width*.54,ey+width*.38);
 c.lineTo(ex+d*width*.16,ey+width*.72);
 c.bezierCurveTo(z,y+rise*.67+m+width,a,y+rise*.34+m+width,x,y+width*.85);
 c.closePath();c.fillStyle=base;c.fill();
 c.beginPath();c.moveTo(x,y);
 c.bezierCurveTo(a,y+rise*.23+m,z,y+rise*.62+m,ex,ey);
 c.bezierCurveTo(z,y+rise*.59+m+width*.38,a,y+rise*.29+m+width*.24,x,y+width*.53);
 c.closePath();c.fillStyle=edge;c.fill();
}
const capeColors=['#147b94','#654397','#247564','#a15837'];
const coatedCape=n=>capeColors[n%4];
function mantle(c,flow,t,front,base,edge){
 const d=flow<0?-1:1,force=abs(flow),x=d*(16+force*(front?23:35)),y=(front?26:22)-force*18;
 const a=sin(t-1.3)*5,b=sin(t-2.71)*7;
 c.beginPath();c.moveTo(-d*6,-16);c.lineTo(d*8,-17);
 c.bezierCurveTo(d*19,-13+a,x*.72,y-13+a,x,y-9+b);
 c.lineTo(x*.85,y+2+b*.62);c.lineTo(x*.69,y-2+b*.42);
 c.lineTo(x*.55,y+4+b*.35);c.lineTo(-d*7,22);c.closePath();
 c.fillStyle=ink;c.fill();
 c.beginPath();c.moveTo(d*5,-15);
 c.bezierCurveTo(d*16,-13+a,x*.76,y-11+a,x-d*2.5,y-8+b);
 c.lineTo(x*.84,y-1+b*.66);c.lineTo(x*.68,y-4+b*.42);c.lineTo(x*.54,y+1+b*.4);
 c.lineTo(-d*4,18);c.fillStyle=base;c.fill();
 poly(c,edge,d*8,-13,x*.64,y-10+a,x-d*3,y-8+b,x*.62,y-6+a);
 poly(c,'#030d274d',d*4,-9,x*.69,y-4+b*.42,x*.54,y+1+b*.4,d*7,16);
}
function leg(c,side,phase,lift,step,bob,armored,near){
 // Hip and planted ankle constrain the knee, leaving the shin free to swing.
 const hx=side*3.8,hy=8+bob,ax=hx+phase*step,ay=34-lift;
 const x=ax-hx,y=ay-hy,len=Math.max(1,Math.hypot(x,y));
 const fold=sqrt(Math.max(1,14.6**2-len*len*.25));
 const kx=hx+x*.5+y*fold/len,ky=hy+y*.5-x*fold/len;
 const cloth=near?(armored?'#334b66':'#334563'):'#172f48';
 line(c,ink,11,hx,hy,kx,ky);line(c,ink,9,kx,ky,ax,ay);
 line(c,cloth,8,hx,hy,kx,ky);line(c,near?'#23384f':shadow,6.5,kx,ky,ax,ay);
 if(near){
  line(c,armored?'#5e849c':'#58718a',1.8,hx+3,hy,kx+3,ky-2);
  poly(c,armored?steel:shadow,kx-3,ky-4,kx+4,ky-4,kx+5,ky,kx+2,ky+4,kx-3,ky+2);
  if(armored)line(c,ice,1.4,kx+1,ky-3,kx+4,ky-2);
 }
 poly(c,ink,ax-4,ay-5,ax+3,ay-4,ax+5,ay-1,ax+10,ay+1,ax+10,ay+4,ax-4.5,ay+4.5);
 line(c,near?'#7890aa':steel,1.4,ax-3.5,ay+3.7,ax+9,ay+3.3);
}
function arm(c,x,y,kx,ky,hx,hy,base,edge,glove){
 line(c,ink,10,x,y,kx,ky);line(c,ink,9,kx,ky,hx,hy);
 line(c,base,7.4,x,y,kx,ky);line(c,base,6.2,kx,ky,hx,hy);
 line(c,edge,2.1,x-2,y-1,kx-2,ky-1.7);
 line(c,edge,1.7,kx,ky-2,hx,hy-2);
 dot(c,ink,hx,hy,4.3);dot(c,glove,hx+.6,hy-.6,3.1);
}
function commuter(c,n,palette,flow,t,face,locks){
 const [base,coat,light,accent]=palette,[shade,skin]=face,[hair,shine]=locks;
 const cap=n%5===0,hood=n%5===1,tail=n%5===2||n%5===3;
 if(tail){
  dot(c,hair,-9,-31,5,6);dot(c,accent,-10,-30,2.9);
  ribbon(c,-9,-32,flow,t+1,22,8,17,hair,shine);
  ribbon(c,-8,-30,flow,t+.45,26,4.6,16,hair,shine,true);
 }
 dot(c,ink,1,-27,11,11.6);
 poly(c,shade,-6,-33,8,-34,10,-28,12,-25,10,-24,9,-20,6,-18,-2,-20,-8,-26);
 poly(c,skin,0,-33,8,-33,10,-27,12,-25,9,-24,8,-21,4,-20,1,-22);
 dot(c,shade,-2,-25,2.8,3.1);dot(c,skin,-1,-25,2,2.4);
 if(hood){
  poly(c,ink,9,-33,4,-39,-6,-39,-12,-33,-13,-22,-7,-16,1,-19,-3,-25,-2,-31);
  poly(c,base,8,-34,2,-38,-6,-37,-10,-31,-11,-23,-6,-18,-2,-20,-6,-27,-3,-32);
  line(c,light,2,-8,-34,0,-37);
 }else{
  const sway=flow*(5+2.7*sin(t));
  poly(c,hair,-8,-19,-11,-29,-8,-36,-3,-39,5,-38,10,-35,12,-31,6,-32,4,-28,1,-31,-3,-25,-6,-26);
  poly(c,shine,-9,-31,-5,-37,2,-37,8,-34,-2,-35);
  poly(c,hair,-6,-32,-7+sway,-37+2*sin(t),0,-35,4+sway,-40+sin(t+1),6,-33);
  if(cap){
   poly(c,coat,-10,-30,-8,-37,-2,-40,6,-39,10,-33,16,-31,15,-29,6,-30);
   line(c,light,1.85,-8,-35,-1,-38);line(c,ink,1.8,5,-30,15,-29);
  }
 }
 line(c,ink,1.7,4,-28.8,8,-28);dot(c,ink,7.4,-26.4,1.2,1.55);
 if(n%3===0)poly(c,shadow,1,-23,11,-25,9,-19,3,-18);
 if(n%4===1){dot(c,ink,-3,-26,4.4);dot(c,accent,-3,-26,2.8)}
}
function helmet(c,n,front,palette,flow,t,alert,self,night){
 const [base,coat,light,accent]=palette;
 const visor=self?'#53ffe6':alert?'#ff4c26':accent;
 const x=front?0:2;
 if(n%3!==0||front){
  ribbon(c,-6,-34,flow,t,18,5,7,ink,base,true);
  ribbon(c,-5,-35,flow,t+.84,16,3,3,base,light,true);
 }
 dot(c,ink,0,-28,12,12.5);dot(c,coat,0,-30,10.7,9.4);
 poly(c,base,-10,-32,-5,-38,4,-38,9,-34,11,-29,-7,-27);
 poly(c,light,-10,-32,-6,-38,1,-39,7,-36,-3,-36);
 poly(c,ink,-11,-30,-7,-34,1,-35,11,-33,13,-29,11,-24,7,-18,2,-16,-6,-19);
 poly(c,shadow,x-8,-31,x+9,-31,x+10,-26,x+4,-24,x-6,-25);
 poly(c,visor,x-8,-30,x+9,-30.8,x+8,-27,x+3,-26,x-6,-27);
 line(c,'#fff6ca',1.1,x-5,-29,x+7,-29.5);
 if(night||alert)lamp(c,x+3,-28,9,visor);
 poly(c,coat,x-5,-24,x+2,-26,x+8,-23,x+5,-18,x,-17,x-4,-19);
 poly(c,base,x+2,-25,x+7,-23,x+4,-19,x+2,-18);
 line(c,ink,1.5,x-2,-22,x+5,-22);line(c,ink,1.4,x,-20,x+4,-20);
 dot(c,ink,-10,-27,3.6,5.5);bar(c,steel,-12,-30,3.5,6);bar(c,accent,-12,-29,2,3);
 if(n%2)bar(c,light,-3,-37,5,3);
}
function rifle(c,angle,accent){
 c.save();c.translate(1,-6);c.rotate(angle);
 poly(c,ink,-16,-3,-4,-2,0,-4,19,-4,19,2,8,3,10,9,5,9,3,3,-4,3,-6,8,-10,7,-8,1,-15,4);
 bar(c,steel,-5,-3,21,3);bar(c,ice,5,-3,10,1.2);
 bar(c,ink,16,-2.8,13,3.7);bar(c,steel,18,-2.4,8,1);
 bar(c,ink,25,-4,7,6);bar(c,accent,26,-4,1.6,5);
 bar(c,ink,1,-6,6,4);bar(c,ink,-3,-8,13,4);bar(c,steel,-2,-7,10,1.2);bar(c,accent,8,-8,2,4);
 for(let i=0;i<3;i++)bar(c,ink,6+i*3,-2,1.4,2.6);
 c.restore();
}
function atWindow(c,n,ms,flow,alert,self,night){
 const t=ms*.007+n,lean=sin(t*.53)*2.6;
 const p=self?['#163952','#297582','#9afcf1','#5afbe6']:guards[n%4];
 const [base,coat,light,accent]=p;
 c.translate(lean,13+sin(t*.74)*1.7);
 mantle(c,flow,t,true,base,coat);
 poly(c,ink,-26,16,-22,-6,-9,-17,8,-17,23,-7,26,18,16,24,-18,24);
 poly(c,coat,-21,11,-19,-5,-10,-14,7,-15,19,-6,22,12,13,22,-15,22);
 poly(c,base,-13,-11,7,-15,14,-8,12,16,-12,22);
 ribbon(c,-4,-15,flow,t+1,30,7,16,base,accent,true);
 line(c,ink,6,-12,-9,-5,13);line(c,ink,6,12,-10,4,12);
 c.save();c.translate(-4,-1);c.rotate(-.14);c.scale(1.29,1.21);c.translate(0,9);
 helmet(c,n,true,p,flow,t,alert,self,night);c.restore();
 line(c,accent,4,-11,-12,-3,-9);
 arm(c,-17,-4,-22,9,-3,10,coat,light,shadow);
 arm(c,16,-5,20,11,11,7,coat,light,shadow);
 poly(c,ink,-12,3,-4,-6,10,-6,16,10,10,14,-4,10);
 poly(c,steel,-8,2,-3,-4,10,-4,7,5,-3,7);
 dot(c,ink,7,-10,8.8);dot(c,steel,7,-10,7.1);dot(c,ink,7,-10,5.8);
 dot(c,self?'#047987':'#a03a28',7,-10,4.7);dot(c,accent,8,-11,2);
 dot(c,ink,10,3,7.8);dot(c,steel,10,3,6.3);dot(c,ink,10,3,4.4);dot(c,'#000611',10,3,2.5);
}
export function drawAgent(c,{j=0,ms=0,role='walker',wind=0,dir=1,alert=false,marked=false,stride,style,night=false}={}){
 c.save();c.lineCap='round';c.lineJoin='round';
 const n=Math.abs(Math.trunc(Number.isFinite(style)?style:j));
 const flow=Math.max(-1,Math.min(1,wind*(dir<0?-1:1)*.104));
 if(role==='sniper'||role==='self'){
  atWindow(c,n,ms,flow,alert,role==='self',night);c.restore();return;
 }
 const guard=role==='guard',p=guard?guards[n%4]:coats[n*3%8];
 const [base,coat,light,accent]=p,face=skins[(n+Math.floor(n/5))%4];
 const walk=Math.min(1.55,Math.max(0,stride??(guard?.65:n%6===4?1.34:1)));
 const run=walk>1.2,phase=ms*(run?.0108:.0068+.00042*(n%4))+j*2.51;
 const step=sin(phase),air=cos(phase);
 const t=ms*(.0065+abs(flow)*.003)+n*1.95;
 const bob=walk*(1.6-2.8*abs(step))+.55*sin(ms*.004+n);
 const gust=Math.max(-1,flow-(guard?.05:.15)*walk);
 dot(c,'#06122462',0,38,20+3*abs(step),4);
 leg(c,1,-step,Math.max(0,-air)*walk*(run?8:5),10*walk,bob,guard,false);
 leg(c,-1,step,Math.max(0,air)*walk*(run?8:5),10*walk,bob,guard,true);
 c.translate(0,bob);c.rotate((run?.16:guard?.09:.035)+air*walk*.028);
 const reach=step*walk*11;
 if(!guard)arm(c,4,-11,6+reach*.63,1,10+reach,run?-4:6,base,coat,face[0]);
 if(guard||n%5===1)mantle(c,gust,t,false,guard?coatedCape(n):base,guard?accent:coat);
 if(!guard&&n%3===0){
  poly(c,ink,-8,-16,-16,-13,-19,4,-11,9,-6,7);
  poly(c,base,-10,-14,-15,-11,-17,3,-11,6,-7,5);
  bar(c,accent,-16,-6,5,2);
 }
 const hem=guard?11:run?10:14+n%4;
 const sweep=gust*6+sin(t)*2;
 poly(c,ink,-13+sweep,hem,-10,-10,-6,-18,6,-18,12,-11,11,5,14,hem-3,4,hem-1,0,hem-4,-1,hem);
 poly(c,base,-10+sweep,hem-2,-8,-10,-5,-16,5,-16,10,-10,9,4,11,hem-5,3,hem-4,-3,hem-2);
 poly(c,coat,-3,-14,6,-15,10,-10,8,3,10,hem-5,3,hem-4,1,hem-7,-4,1);
 line(c,light,1.9,6,-13,8,-9);
 if(guard){
  poly(c,shadow,-9,-10,8,-11,11,4,8,8,-8,7);
  bar(c,ink,-10,4,21,4);bar(c,steel,-9,3,6,7);bar(c,base,-8,4,4,5);
  line(c,steel,2.7,-5,-12,5,4);
  arm(c,5,-9,10,1,16,-3,base,light,shadow);
  helmet(c,n,false,p,gust,t,alert,false,night);
 }else{
  line(c,base,2,4,-12,6,8);
  if(n%2===1){line(c,ink,3.4,-5,-11,7,5);bar(c,shadow,1,2,10,7);bar(c,accent,2,3,8,1.6)}
  commuter(c,n,p,gust,t,face,hairColors[(n*3)%5]);
 }
 const scarf=!guard&&marked;
 const fabric=scarf?'#e8182a':guard?base:accent;
 const piping=scarf?'#ff7e54':guard?light:'#fff4b7';
 ribbon(c,-5,-18,gust,t+1.1,scarf?38:guard?28:17,scarf?8:5,12,fabric,piping,true);
 poly(c,ink,-11,-20,0,-18,10,-19,11,-14,4,-10,-9,-13);
 poly(c,fabric,-10,-19,0,-17,9,-18,10,-15,4,-12,-8,-14);
 line(c,piping,1.5,-8,-18,2,-16);
 if(guard){
  const a=(alert?-.11:.14)+sin(t*.5)*.056;
  rifle(c,a,accent);dot(c,shadow,13,-3+a*11,3.6);dot(c,steel,13,-4+a*11,2.3);
  arm(c,-8,-10,-13,2,-3,-3,coat,light,steel);
  poly(c,base,-13,-12,-8,-15,-4,-12,-6,-6,-15,-6);
  line(c,light,2,-12,-12,-8,-13);bar(c,accent,-13,-10,6,1.8);
 }else{
  arm(c,-6,-10,-7-reach*.68,1,-2-reach,run?-3:8-abs(reach)*.29,coat,light,face[1]);
 }
 c.restore();
}

// Short, deterministic wakes with no frame-to-frame particle allocations.
// Ash rises as the hull takes damage. Surface dust stays at the wheel plane.
function wake(c,ms,x,y,wind,damage,dust=false){
 const count=dust?8:damage?10:4;
 for(let k=0;k<count;k++){
  const age=(ms*(dust?.00157:.00118)+k*.3747)%1;
  const px=x-age*(dust?62:44)+age*(wind*2+sin(13*k)*9);
  const py=y-age*(dust?9:damage?48:16)+age*sin(k*7)*12;
  const r=(dust?3:4)+age*(dust?10:damage?17:7);
  c.save();c.globalAlpha*=(1-age)*(dust?.38:damage?.86:.37);
  dot(c,dust?'#d2b188':damage?k%2?'#142239':'#374656':'#a8c4d7',px,py,r*1.25,r);
  if(damage&&!dust)dot(c,k%2?'#ffae31':'#ffe076',px+sin(k*9)*7,py-3,1.8);
  c.restore();
 }
}
function flame(c,ms,x,y,h){
 const f=sin(ms*.025)*4;
 lamp(c,x,y,h*1.5,'#ff621c');
 poly(c,'#f04718',x+10,y+3,x-8,y+1,x-h*.81,y-h+f,x-5,y-h*.46,x-7+f,y-h*1.35,x+3,y-h*.54,x+8,y-h*.75);
 poly(c,'#ffda46',x+7,y+3,x-4,y+2,x-6+f,y-h*.65,x+2,y-h*.28,x+3,y-h*.57);
 dot(c,'#fff3b0',x+1,y,4.6,4);
}
function scar(c,x,y){
 poly(c,'#020d21',x-11,y-9,x-3,y-3,x+3,y-6,x+5,y-2,x+11,y-4,x+5,y+1,x+4,y+5,x-1,y+3,x-7,y+7,x-4,y,x-8,y+2);
 line(c,'#ffb53d',1.8,x-4,y+3,x+1,y+4);
}
function wheel(c,x,y,ms){
 c.save();c.translate(x,y);
 dot(c,'#020b1b',4,0,21,21);dot(c,ink,0,0,21);
 dot(c,'#263648',0,0,18.6);dot(c,'#0d192a',0,0,16);
 dot(c,fade(c,-12,24,ice,steel,'#273341'),0,0,12);
 dot(c,ink,0,0,9.8);dot(c,'#51667a',0,0,5.2);dot(c,'#24374a',0,0,3.1);
 c.rotate(ms*.0058);
 for(let k=0;k<6;k++){
  bar(c,'#41505c',15,-1.3,4,2.6);bar(c,'#41505c',-1.4,15,2.8,4);
  dot(c,ice,7.2,0,1.25);c.rotate(pi/3);
 }
 bar(c,gold,15,-2,4,4);c.restore();
}
export function drawTruck(c,{ms=0,hp=2,max=2,wind=0,dir=1,night=false,alert=false}={}){
 const t=ms*.012,bounce=sin(t)*1.12+sin(t*1.75)*.48,damage=hp<max;
 const breeze=wind*(dir<0?-1:1),paint=damage?'#bd482d':'#eb7029';
 c.save();c.lineCap='round';
 dot(c,'#05132669',0,48,125,9);dot(c,'#05132667',0,43,106,8);
 wake(c,ms,-101,44,breeze,0,true);
 wake(c,ms,27,-48,breeze,damage);
 for(let k=0;k<3;k++){
  const u=(ms*.0024+k*.32)%1;
  line(c,'#ffead87c',1.7,-113-u*40,40-k*14,-120-u*66,40-k*14);
 }
 bar(c,ink,-114,13,221,20);bar(c,'#1e384d',-102,24,191,8);
 wheel(c,-87,31,ms);wheel(c,-42,31,ms);wheel(c,74,31,ms);
 c.translate(0,bounce);
 // Rear cargo shell and three deep-set, ribbed ballistic panels.
 poly(c,ink,-120,-47,-105,-55,18,-55,27,-45,27,18,-120,18);
 poly(c,'#b7cac6',-116,-46,-105,-52,16,-52,23,-46);
 bar(c,fade(c,-47,60,'#728f95','#455f67','#203b4f'),-117,-46,140,60);
 poly(c,'#14283573',-117,-10,21,-42,21,13,-117,13);
 for(let j=0;j<3;j++){
  const x=-114+j*45;
  bar(c,'#253e4b',x,-43,41,54);bar(c,'#708887',x+1,-42,39,50);
  poly(c,'#435d64',x+3,-39,x+38,-39,x+38,6,x+3,6);
  poly(c,'#7a939066',x+3,-39,x+34,-39,x+3,-9);
  for(let i=0;i<3;i++){
   const a=x+7+i*11;
   bar(c,'#304b54',a,-36,6,39);bar(c,'#779695',a+1,-36,2,39);
  }
  bar(c,'#223846',x+41,-44,4,56);
  for(const y of [-41,8])dot(c,'#b2c5c2',x+42,y,1.3);
 }
 bar(c,ink,-117,-22,140,11);bar(c,paint,-117,-20,140,6);
 bar(c,'#f8b552',-117,-20,139,1.6);
 for(let j=0;j<4;j++)poly(c,'#fce4a2',-114+j*9,-14,-109+j*9,-20,-105+j*9,-20,-110+j*9,-14);
 bar(c,ink,-118,11,142,6);bar(c,'#9bb6bd',-114,12,135,1.6);
 bar(c,'#891d25',-119,1,6,9);bar(c,'#ff5e30',-119,1,3,7);
 bar(c,ink,25,-49,9,65);bar(c,'#6f8a98',26,-44,3,54);bar(c,ink,22,-51,11,6);
 bar(c,ink,-19,15,60,19);bar(c,fade(c,16,17,ice,steel,shadow),-16,17,54,14);
 for(let i=0;i<2;i++)bar(c,ink,-9+i*36,17,4,14);
 // Split windshield and raked front armor, seen over the right fender.
 poly(c,ink,31,23,31,-40,37,-48,80,-48,104,-15,117,-8,120,22,106,31,99,31,90,12,61,12,52,23);
 poly(c,paint,35,18,35,-40,40,-44,78,-44,100,-14,113,-5,113,20,103,24,91,7,59,7,49,18);
 poly(c,'#ffc16c',35,-40,40,-45,78,-45,81,-41,51,-39);
 poly(c,'#9e361e',76,-43,81,-42,102,-13,115,-7,115,19,107,24,93,7,80,5);
 poly(c,ink,41,-39,78,-39,99,-12,41,-12);
 const glass=fade(c,-37,24,night?'#437c9d':'#93dcf0','#376d8b','#15354e');
 poly(c,glass,45,-36,61,-36,68,-15,45,-15);
 poly(c,glass,66,-36,76,-36,92,-15,73,-15);
 poly(c,'#dbf6ff88',45,-36,54,-36,45,-25);
 poly(c,'#b8eaff66',68,-36,76,-36,83,-25,72,-25);
 line(c,ink,2,96,-8,101,-28);bar(c,ink,98,-31,6,12);bar(c,steel,99,-29,2,8);
 line(c,'#882c19',1.8,40,-8,40,13);bar(c,ink,43,-7,9,3);
 poly(c,ink,83,-9,114,-7,115,9,86,6);
 for(let i=0;i<3;i++)line(c,'#536579',1.7,88,-6+i*4,112,-5+i*4);
 poly(c,ink,44,24,55,5,90,5,103,23,97,28,86,12,61,12,51,28);
 line(c,'#657680',2,56,8,88,8);
 poly(c,ink,96,14,120,14,120,25,103,29);
 line(c,'#778995',2,103,18,118,17);
 bar(c,'#ffb83d',105,7,11,6);bar(c,'#ffffcc',109,7,7,4);
 if(night)poly(c,'#ffdf8059',114,8,205,4,208,39,114,12);
 lamp(c,114,10,night?27:16,'#ffe685');
 bar(c,ink,41,-53,22,6);
 const beacon=sin(t*1.4)>.1?'#ff4f23':'#ffb732';
 bar(c,beacon,43,-55,16,6);bar(c,'#ffe597',45,-55,10,1.5);
 if(alert||night)lamp(c,49,-53,12,beacon);
 if(damage){
  scar(c,-51,-24);scar(c,-12,-2);scar(c,54,-32);
  flame(c,ms,21,-33,14);
 }
 c.restore();
}

function turbine(c,x,y){
 poly(c,ink,x-24,y-6,x-16,y-11,x+21,y-11,x+27,y,x+17,y+8,x-22,y+7);
 bar(c,steel,x-16,y-8,32,13);
 bar(c,'#a6bdc1',x-14,y-7,29,2);
 dot(c,ink,x+16,y,8,10);dot(c,'#5e8090',x+16,y,6,8);dot(c,'#101d28',x+17,y,4,6);
 for(let i=0;i<4;i++)line(c,shadow,2,x-11+i*5,y-3,x-13+i*5,y+3);
}
export function drawHeli(c,{ms=0,hp=5,max=5,wind=0,night=false,dir=1,alert=false}={}){
 const t=ms*.004,damage=1-hp/Math.max(1,max),bad=damage>=.48;
 const paint=night?'#466886':'#698687',accent=bad?'#e54e2f':'#ff933b';
 c.save();c.lineCap='round';c.rotate(.019*sin(t)+.014+damage*.021*cos(t*3.2));
 const breeze=wind*(dir<0?-1:1);
 wake(c,ms,-58,-34,breeze,damage>.1);
 for(let k=0;k<4;k++){
  const u=(ms*.0013+k*.245)%1,sign=k%2?1:-1;
  c.beginPath();c.moveTo(sign*105,-57+u*65);
  c.quadraticCurveTo(sign*(98+u*30),-24+u*65,sign*(141+u*42),-17+u*72);
  c.strokeStyle='#cbfaff38';c.lineWidth=1.8;c.stroke();
 }
 // Elliptical projection of the blade disk, with alternating tips and a
 // translucent sweep to keep the rotor readable on a low-refresh display.
 dot(c,'#cceaff42',0,-71,178,8.5);
 for(let i=0;i<4;i++){
  const a=ms*.021+i*pi*.5,x=cos(a)*176,y=-71+sin(a)*7;
  line(c,'#c0d2db6e',5,0,-71,cos(a-.28)*171,-71+sin(a-.28)*7);
  line(c,ink,4.5,0,-71,x,y);line(c,i%2?ice:gold,3,x*.92,y,x,y);
 }
 bar(c,ink,-6,-72,12,26);bar(c,steel,-3,-70,6,24);
 bar(c,ink,-15,-72,30,6);bar(c,ice,-10,-72,20,2);
 for(const s of [-1,1])line(c,ink,4,4*s,-66,15*s,-45);
 // Tail boom, stabilizer fin and rotating anti-torque rotor.
 poly(c,ink,-36,-22,-149,-38,-171,-65,-190,-63,-181,-5,-164,-4,-157,-14,-46,14);
 poly(c,paint,-38,-18,-152,-34,-174,-61,-185,-60,-177,-9,-167,-9,-158,-18,-45,7);
 poly(c,'#223c52',-42,-4,-162,-24,-157,-18,-46,8);
 line(c,ice,2,-153,-34,-54,-21);
 poly(c,accent,-184,-57,-171,-57,-164,-48,-182,-48);
 poly(c,ink,-137,-26,-105,-29,-93,-25,-107,-19,-136,-19);
 line(c,accent,3,-125,-29,-116,-12);
 dot(c,'#a8d8f22e',-170,-29,29);
 c.save();c.translate(-170,-29);c.rotate(ms*.029);
 for(let k=0;k<4;k++){
  poly(c,ink,0,-2,28,-4,28,1,0,3);bar(c,'#ffe28f',23,-3,4,4);c.rotate(pi/2);
 }
 dot(c,steel,0,0,6);dot(c,ink,0,0,3);c.restore();
 if((ms%980)<420)bar(c,'#ff7552',-187,-66,9,4);
 // Double landing skids, angled aft and front struts.
 for(let k=0;k<2;k++){
  c.save();c.translate(12-k*14,k*9);
  line(c,ink,6,-33,31,-46,53);line(c,ink,6,51,31,65,53);
  line(c,ink,7,-73,53,90,53);line(c,ink,7,90,53,102,46);
  line(c,steel,2,-67,51.5,89,51.5);line(c,ice,1.8,91,51,100,46);c.restore();
 }
 // Tapered gunship shell. Light rim separates it from the glazed cockpit.
 poly(c,ink,-83,-14,-68,-32,-34,-45,13,-52,59,-46,86,-32,116,-3,127,15,119,29,84,43,-23,44,-66,25,-84,4);
 poly(c,fade(c,-49,90,'#b2d2d7',paint,'#28485a'),-79,-13,-65,-29,-31,-41,14,-48,58,-42,83,-28,111,0,122,15,116,25,83,39,-22,40,-63,21,-79,3);
 poly(c,'#112b41af',-77,1,-43,12,89,18,116,11,105,29,82,39,-22,40,-63,21);
 poly(c,accent,-74,4,92,10,114,6,110,14,91,18,-65,12);
 poly(c,'#f7d290',-68,4,86,10,54,12,-68,7);
 turbine(c,-27,-44);
 poly(c,ink,10,-42,54,-42,85,-28,117,4,92,9,11,4);
 const glass=fade(c,-41,50,night?'#5189a7':'#b2ecf4','#3981a4','#123d59');
 poly(c,glass,15,-37,47,-37,58,0,16,-1);
 poly(c,glass,53,-36,81,-23,105,1,89,4,64,0);
 poly(c,'#e9fcff75',16,-37,37,-37,16,-13);
 poly(c,'#a8f1ff85',56,-33,81,-22,90,-13,60,-23);
 dot(c,ink,38,-17,8,9);bar(c,accent,38,-19,9,3);
 poly(c,shadow,23,-1,30,-11,43,-12,48,-5,54,-4,54,0);
 line(c,'#deffff6b',2,24,-9,47,-35);
 poly(c,ink,-47,-29,0,-32,2,29,-45,28);
 poly(c,paint,-43,-26,-4,-28,-3,25,-42,24);
 bar(c,shadow,-40,-23,33,22);bar(c,glass,-37,-20,27,15);
 poly(c,'#e5fbff91',-37,-20,-26,-20,-37,-9);
 bar(c,shadow,-17,3,11,3);bar(c,steel,-40,14,33,6);
 for(let j=0;j<4;j++)line(c,shadow,2.6,-68+j*5,-12,-64+j*5,-20);
 // Stub wing and rocket pod with individual ports.
 poly(c,ink,-32,8,23,8,58,24,54,31,-12,30,-45,19);
 poly(c,steel,-31,11,22,11,45,21,-10,23);
 bar(c,ink,-18,21,70,21);bar(c,fade(c,22,18,'#7590a4','#375368',shadow),-16,23,65,16);
 bar(c,accent,-9,23,6,16);dot(c,ink,51,31,11,13);dot(c,steel,51,31,9,10);
 for(let i=0;i<5;i++)dot(c,ink,51+5*cos(i*tau/5),31+6*sin(i*tau/5),2.3);
 dot(c,ink,51,31,2.2);
 dot(c,ink,100,30,11,10);dot(c,steel,101,30,8);dot(c,'#fff4ae',104,30,5);
 if(night||alert){
  poly(c,'#ffec8744',103,28,111,30,171,108,93,108);lamp(c,104,30,18,'#ffe571');
 }
 if(damage>.1){scar(c,-25,-15);scar(c,74,16)}
 if(bad){flame(c,ms,-40,-44,17);scar(c,62,-20)}
 c.restore();
}
