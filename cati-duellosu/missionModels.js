import {missionPoint,missionWalker,missionCover,missionLit,missionThermal} from './missionMotion.js';
const dark=0x0e1931,ink=0x142745,slate=0x385678,blue=0x507899,steel=0x92acbe,
 ice=0xd6edf5,amber=0xff9933,lemon=0xffdc73,cyan=0x45ffff,red=0xff3324;
const half=Math.PI/2,sin=Math.sin,cos=Math.cos;
const suits=[0x28867e,0xd39b50,0x404978,0x427ab2,0x97517a,0x447859,0xcd7140,0x744a8c];
const skin=[0xe39568,0x844c36,0xffbc89,0xb76843];
const sides=[-1,1];

export function missionModels({push,pop,box,light,round,drum,taper,shade}){
 function apartment(j,animate,clock=0,wind=0,open=false){
  const x=j%10*100,y=Math.floor(j/10)*120,lit=(j*19+7)%29<10;
  const wall=lit?0xbd6641:j%5===1?0x63578a:0x315587;
  push(x+50,-y-56,0);
  if(!animate){
   box(wall,0,0,-63,102,120,5);
   box(lit?0xf59a42:slate,0,43,-27,100,6,72);
   box(lit?0xb25e45:ink,0,-41,-24,96,17,77);
   light(lit?0xffe397:0x77bcf4,0,37,-55,49,3,10);
   // Recessed rooms with a desk, screen, framed pictures and shelf books.
   const d=(j*13+7)%23<12?1:-1;
   if(j%4!==2){
    box(dark,22*d,-12,-45,47,4,29);
    box(dark,31*d,-26,-45,5,31,20);
    box(ink,23*d,0,-44,24,17,4);
    light(lit?0x99eeff:0x4373a4,23*d,1,-41,21,13,1);
   }else{
    box(ink,23*d,-27,-48,34,27,16);
    for(let k=0;k<3;k++)box(slate,23*d,-36+k*10,-39,32,8,3);
    taper(amber,23*d,-7,-48,12,13,12);
    for(let k=-2;k<=2;k++)round(k%2?0x168477:0x4dba71,23*d+k*5,5-Math.abs(k)*2,-48+k,7,22,9,.18,0,-k*.6);
   }
   box(ink,-20*d,10,-59,28,28,4);
   box(lit?0xffbc62:blue,-20*d,10,-56,24,24,2);
   for(let n=0;n<4;n++)box([ink,slate,steel,dark][n],(-34+n*6)*d,-26,-52,5,19-n*2,12);
   if(j%5===0){
    drum(dark,12,25,-22,1.5,28,2);
    taper(ink,12,14,-22,19,14,19);
    light(lemon,12,7,-22,15,3,15);
   }
   for(const sign of sides){
    box(ink,sign*45,0,4,9,120,34);
    box(blue,sign*43,0,22,2,114,3);
   }
   box(dark,0,-55,3,100,18,66);
   box(steel,0,-47,25,100,4,35);
   box(slate,0,-52,34,100,7,8);
   if(j%4===1)light(j%3?cyan:amber,26,-52,39,31,2,2);
  }else{
   if(!open&&j%3===0)for(let n=0;n<3+j%5;n++)box(slate,0,42-n*5,11,86,3,5,.34);
   const swing=wind*.012+.046*sin(clock*.004+j),side=j%2?-1:1;
   for(let n=0;n<(open?2:5);n++){
    push(side*(39-4*n),38,5+n*.4,0,0,swing+.03*sin(n+clock*.003));
    box(n%2?(lit?0xed9567:blue):(lit?0xbb5c42:slate),0,-38,0,5,78+n,3);
    pop();
   }
   if(!open&&j%3!==0){
    box(ink,side*-30,0,16,4,90,4);
    box(ink,0,25,16,86,3,4);
   }
  }
  pop();
 }
 function city(night){
  for(let j=0;j<16;j++){
   const h=84+((j*163)%245),w=72+j%4*9;
   push(j*74-32,-615,-950+j*17,.11,j%2?.27:-.15);
   box(night?ink:[slate,0x466575,0x315579,0x43506c][j%4],0,h/2,0,w,h,85);
   box(blue,-w/2,h/2,45,5,h,6);
   if(j%3===1)for(let k=0;k<4;k++)box(ink,3,h-k*44-24,46,w+5,9,8);
   box(dark,-8,h+8,0,w*.48,16,35);
   drum(steel,8,h+19,5,3,40,3);
   light(red,8,h+39,5,4,4,4);
   for(let k=0;k<h/25;k++){
    box(dark,0,h-k*25-14,44,w-7,15,4);
    for(let i=0;i<3;i++)if((j*k+i*7)%4!==0)light((j+k)%4?0x559bcc:lemon,(i-1)*w*.26,h-k*25-14,47,w*.17,9,2);
   }
   pop();
  }
 }
 function plaza(){
  for(let j=0;j<5;j++){
   push(500,-145-j*105,j*300,.38);
   box(j%2?0x8a807c:0x98887d,0,-4,0,1100,8,269);
   for(let n=0;n<4;n++)box(0x726c69,0,0,n*68-129,1100,1,3);
   for(let n=0;n<12;n++){
    const x=n*92-505;
    for(let k=0;k<4;k++)box(0x776e66,x+k%2*46,0,k*68-95,2,1,66);
    box(0xcbb69e,x,2,96,90,6,31);
    if((n*7+j)%4===1)box(0xaf997f,x,1,12,89,2,55);
   }
   for(let n=0;n<3;n++){
    const x=n*350-380+j%2*132;
    box(ink,x,1,59,40,2,23);
    for(let k=0;k<7;k++)box(steel,x-16+k*5,2,59,2,1,20);
   }
   pop();
  }
  for(let n=0;n<8;n++){
   const x=60+n*126;
   push(x,-20,-212,.23);
   box(ink,0,0,0,125,90,70);
   light(n%2?0xceb191:0x94dfec,0,-16,38,108,52,4);
   box(ink,0,-17,42,6,53,5);
   for(let k=0;k<8;k++){
    const col=k%2?0xffdfb4:n%3?0x007d7b:0xc44230;
    box(col,k*16-56,12,65,16,4,72,.32);
    drum(col,k*16-56,0,98,14,16,14,0,0,half);
   }
   pop();
  }
  box(dark,500,-608,1580,1100,50,180,.17);
  for(let n=0;n<14;n++)box(ice,n*80,-580,1683,38,3,1);
 }
 function platform(t,j,s){
  const relay=t.kind==='relay',fort=s.mode==='siege';
  push(t.x,-t.y-68,550+t.y,.19,.11*sin(j));
  const edge=102;
  box(slate,0,-15,-11,215,30,110);
  box(ink,0,-28,44,219,14,14);
  box(steel,0,-1,0,219,7,118);
  for(let k=-92;k<104;k+=23)box(amber,k,-13,47,10,16,4,0,0,-.51);
  for(const sign of sides){
   const x=edge*sign;
   box(ink,x,-185,-15,16,309,20);
   box(blue,x-3,-185,-3,4,309,4);
   box(slate,x*.55,-72,-15,12,141,18,0,0,.69*sign);
   box(slate,x,29,-47,5,63,6);
   light(amber,x,64,-47,6,8,7);
   box(slate,x*.5,48,-47,102,3,3);
   box(ink,x*.5,27,-47,102,3,3);
  }
  if(relay){
   box(ink,0,58,-40,99,110,30);
   for(const d of sides){
    drum(steel,d*35,133,-34,3,70,3);
    light(red,d*35,169,-34,5,5,5);
   }
   for(let k=0;k<9;k++)box(blue,0,13+k*11,-24,88,4,4);
  }else{
   // Pelican cases and side barricades. A raised shield protects a ducking guard.
   for(const sign of sides){
    const x=sign*86;
    box(sign===1&&fort?steel:blue,x,16,44,42,32,21);
    box(ink,x,32,44,44,6,23);
    box(amber,x,24,56,29,4,2);
    for(let k=-1;k<2;k++)box(slate,x+k*11,12,56,4,13,2);
   }
  }
  pop();
 }
 function road(s){
  for(const t of s.targets){
   push(500,-t.y-34,2*t.y,.36);
   box(0x3a4051,0,-13,0,1100,26,371);
   for(let i=-1;i<=1;i+=2){
    box(0x242d3d,0,0,94*i,1100,1,6);
    box(0x33384a,0,0,119*i,1100,1,25);
    box(amber,0,1,161*i,1100,2,6);
    box(slate,0,4,182*i,1100,12,7);
   }
   pop();
  }
  const bottom=s.targets.at(-1).y+108;
  for(let j=0;j<6;j++){
   const x=200*j;
   box(slate,x,-bottom-136,4,29,256,52);
   box(ink,x+98,-bottom-98,4,19,309,44,0,0,-.89);
   box(blue,x+98,-bottom-98,4,15,309,25,0,0,.89);
  }
 }
 function build(s){
  if(s.mode==='windows'){for(let j=0;j<50;j++)apartment(j,false);return}
  if(s.mode==='hunt'){plaza();return}
  city(s.night);
  if(s.mode==='convoy'){if(s.round!==3)road(s);return}
  s.targets.forEach((t,j)=>platform(t,j,s));
  if(s.mode==='stealth')for(const x of [165,835]){
   box(ink,x,-8,510,190,16,54);
   box(blue,x,-14,531,152,9,14);
  }
  if(s.mode==='siege'){
   box(ink,500,-596,1390,1020,52,90,.16);
   for(let j=0;j<21;j++)box(steel,50*j,-568,1390,46,18,78,.16);
  }
 }
 function person(j,time,wind,dir,alert,guard,marked,role,duck=false){
  const walk=sin(time*.007+j*2)*(alert||duck?0:Math.abs(dir)),bob=Math.abs(walk)*2;
  const suit=guard?role==='heavy'?0x755340:role==='medic'?0x4f8277:0x506171:suits[j%8];
  const trim=guard?marked?cyan:role==='medic'?ice:role==='heavy'?amber:red:0xcfdfe3;
  const face=skin[(j*7+(j%3))%4],hair=j%4?0x341f24:0xa76136;
  const pants=guard?0x273749:[0x324464,0x644947,0x1d2939][j%3];
  push(0,0,0,0,alert?.18*dir:dir*(guard?.56:1.19));
  for(const side of sides){
   push(side*7,35+bob,0,walk*side*.42-(duck?.71:0));
   taper(pants,0,-9,0,11,20,13);
   push(0,-17,0,Math.max(0,-walk*side)*.47+(duck?.94:0));
   taper(pants,0,-9,0,9,18,11);
   box(dark,0,-17,2,10,7,16);
   if(guard)box(steel,0,-2,6,8,7,5);
   pop();pop();
  }
  push(0,36+bob,0,(duck?.48:guard?.15:.05)+walk*.03,walk*.14);
  taper(suit,0,10,0,28,27,19);
  round(suit,0,22,0,33,16,21);
  box(pants,0,0,0,23,5,16);
  box(steel,0,0,9,6,4,2);
  if(guard){
   box(ink,0,15,8,24,21,7);
   box(slate,0,15,12,19,14,3);
   light(trim,0,20,14,13,4,1);
   if(role==='medic')light(trim,0,20,15,4,11,1);
   for(let k=-1;k<=1;k++)box(0x65737b,k*7,8,14,6,9,4);
  }else if(j%2){
   box(ink,0,15,-11,19,19,8);
   box(slate,0,15,-15,14,11,4);
  }
  drum(face,0,27,1,9,10,9);
  push(0,36,2,0,-walk*.18);
  round(face,0,1,0,21,26,21);
  round(face,0,-2,9,5,6,6);
  for(const side of sides){
   round(face,10*side,0,0,4,7,5);
   box(dark,4*side,0,9,3,2,2);
  }
  if(guard){
   round(dark,0,-5,5,21,13,16);
   round(suit,0,8,0,27,19,27);
   box(ink,0,4,4,25,4,23);
   box(dark,0,1,10,22,7,8);
   light(trim,0,2,14,16,3,2);
   box(steel,0,9,12,5,8,4);
  }else{
   round(hair,0,9,-2,24,16,24);
   round(hair,0,3,-8,21,19,11);
   if(j%3===0)round(hair,0,11,-10,12,12,14);
   if(j%3===1)box(suit,0,7,6,22,4,19);
   if(j%4===0)box(ink,0,1,10,21,5,4);
  }
  pop();
  for(const side of sides){
   push(side*15,21,0,guard?-.63:-.45*walk*side,0,side*.13);
   round(suit,0,-4,0,13,18,15);
   if(guard)box(trim,0,-6,0,13,5,13);
   push(0,-12,0,guard?-1.16:-.21,0,guard?-side*.75:0);
   taper(guard?ink:suit,0,-7,0,9,16,10);
   round(guard?dark:face,0,-16,0,10,10,10);
   pop();pop();
  }
  if(guard){
   push(4,16,14,alert?-.07:.29,-.28);
   box(dark,0,0,4,6,7,34);
   box(blue,0,2,8,7,3,18);
   box(ink,0,-6,6,5,10,6,.25);
   drum(ink,0,6,2,6,11,6,half);
   drum(steel,0,0,29,3,18,3,half);
   drum(dark,0,0,39,5,8,5,half);
   if(alert)light(red,0,6,8,4,4,2);
   pop();
  }
  if(guard||marked){
   const accent=guard?trim:0xff0a13;
   light(accent,0,27,1,24,7,21);
   // Fold a strip from the shoulders. Each seam starts at the preceding hem.
   let x=0,y=26,z=-8;
   for(let n=0;n<7;n++){
    const a=.47+.34*sin(time*.006+j-n*.86)+Math.abs(wind)*.031;
    const dy=-cos(a)*6,dz=-sin(a)*6,dx=wind*.44;
    push(x+dx/2,y+dy/2,z+dz/2,a,0,dx*.11);
    if(guard)box(n%2?0x733948:0x95404a,0,0,0,22+n,8,2);
    else light(accent,0,0,0,9,8,3);
    pop();x+=dx;y+=dy;z+=dz;
   }
  }
  pop();pop();
 }
 function wheel(x,z,time,r){
  push(x,r,z,0,0,-time*.024);
  drum(dark,0,0,0,r*2,13,r*2,half);
  const outer=Math.sign(z);
  drum(steel,0,0,outer*7,r*1.32,3,r*1.32,half);
  drum(ink,0,0,outer*9,r*.91,3,r*.91,half);
  for(let k=0;k<4;k++)box(steel,cos(k*half)*.27*r,sin(k*half)*.27*r,outer*11,3,3,2);
  pop();
 }
 function truck(j,time,t){
  const damage=t.hp<t.max,suit=[0x926244,0x47617a,0x7a4a40][j%3];
  const paint=damage?0x66433e:suit;
  box(ink,0,24,0,218,18,59);
  box(steel,0,33,0,224,7,67);
  box(paint,-33,59,0,144,51,65);
  box(slate,-33,85,0,148,6,68);
  for(let k=0;k<10;k++){
   const x=k*15-101;
   box(dark,x,61,33,5,46,4);
   box(steel,x-1,61,36,2,46,2);
   box(blue,x,89,0,4,3,67);
  }
  for(const d of sides){
   box(amber,-32,43,d*35,144,6,3);
   box(ink,59,70,d*30,30,26,5);
   drum(ink,41,65,d*36,7,63,7);
   drum(steel,41,93,d*36,8,12,8);
   box(ink,85,60,d*37,5,7,12);
   box(steel,85,67,d*43,4,14,5);
   for(const x of [-84,-49,2,83])wheel(x,d*31,time,17);
   light(lemon,111,44,d*23,4,9,14);
   light(red,-109,32,d*27,5,7,11);
   light(amber,64,89,d*22,9,6,9);
  }
  box(paint,67,49,0,42,44,63);
  box(dark,68,71,0,39,25,64);
  box(0x4f9fae,68,72,0,29,17,66);
  box(0x97d9eb,65,72,34,3,18,2,0,0,-.59);
  box(0x4092a2,87,71,0,4,18,58,0,0,.13);
  box(ink,89,72,0,4,19,4,0,0,.13);
  box(paint,66,85,0,49,6,70);
  box(paint,97,43,0,26,25,61);
  box(ink,110,44,0,3,22,32);
  for(let k=0;k<4;k++)box(steel,112,38+k*5,0,3,2,30);
  box(blue,110,27,0,9,9,72);
  box(ink,69,50,33,12,4,4);
  light(amber,-2,52,37,34,25,5);
  box(dark,-2,52,41,25,15,3);
  light(red,-2,52,43,17,9,2);
 }
 function helicopter(time,t){
  const base=t.hp<t.max*.5?0x634a41:0x46636b;
  push(0,0,0,0,0,.035*sin(time*.004));
  round(base,-8,0,0,186,89,79);
  round(ink,-27,-12,0,146,66,72);
  round(0x4091a8,-58,6,0,83,61,68);
  for(const d of sides){
   drum(base,3,31,d*21,26,73,26,0,0,half);
   drum(dark,41,31,d*21,21,8,21,0,0,half);
   box(ink,-48,7,d*29,6,51,8,0,0,-.31);
   box(base,-2,0,d*35,46,56,6);
   box(dark,-4,13,d*39,34,20,4);
   box(amber,0,-6,d*39,45,6,4);
   box(slate,0,-5,d*57,37,6,59);
   drum(dark,0,-12,d*72,18,48,18,0,0,half);
   drum(red,-26,-12,d*72,13,4,13,0,0,half);
   for(const x of [-36,23])drum(steel,x,-38,d*23,4,29,4,d*-.23);
   drum(ink,-6,-52,d*26,6,98,6,0,0,half);
   light(d===1?red:cyan,6,-4,d*87,7,6,7);
  }
  for(let k=0;k<3;k++)box(amber,91+9*k,13+1.5*k,15,4,22,3,0,0,-.33);
  box(ink,-49,-22,14,14,14,14);
  drum(dark,-65,-26,15,7,39,7,0,0,half);
  drum(steel,-84,-26,15,9,12,9,0,0,half);
  box(amber,-43,-16,28,31,5,6);
  box(ice,-56,13,29,5,16,3,0,0,-.53);
  for(let k=0;k<5;k++)box(ink,27+k*4,10,33-k,2,12,4,0,0,-.35);
  light(lemon,-86,-15,3,12,12,14);
  taper(base,83,12,0,32,111,33,0,0,-1.4);
  box(base,131,35,0,20,53,9,0,0,-.34);
  light(red,140,61,0,7,7,9);
  drum(steel,0,50,0,8,26,8);
  push(0,61,0,0,time*.022);
  for(let k=0;k<2;k++)box(ink,0,0,0,283,3,10,0,k*half);
  for(const d of sides)for(const k of [0,1])light(amber,k*d*133,0,(1-k)*d*133,k?16:10,4,k?10:16);
  pop();
  for(let k=0;k<2;k++)box(ink,131,29,8,51,4,3,0,0,k*half+time*.029);
  drum(steel,131,29,11,9,6,9,half);
  pop();
 }
 function animate(s,{ms,clock,seat,wind,ratio,at,still}){
  if(s.mode==='windows'){
   for(let j=0;j<50;j++)apartment(j,true,clock,wind,j===s.self||j===s.glint);
   return;
  }
  if(s.mode==='hunt'){
   for(let j=0;j<30;j++){
    const a=missionWalker(j,ms);
    const scale=Math.min(1,1.42/ratio);
    push(a.x,-a.y-39*scale,300*Math.floor(j/6)+12,.23,0,0,Math.min(1.65,ratio),scale,scale);
    shade(0x0b1222,4,1,-6,49,2,46);
    person(j,clock,wind,a.dir,false,false,j===s.glint&&!s.smoked);
    pop();
   }
   for(let j=0;j<4;j++){
    push((j*371+clock*.146)%1484-200,-597,1750,.45,-.22,0,.88,.62,.78);
    box([blue,amber,ice,slate][j],0,21,0,117,25,39);
    box(ink,-7,43,0,70,20,37);
    box(0x55a6bd,-7,43,0,62,15,39);
    box(ink,-8,43,0,4,18,42);
    box(j%2?amber:ice,-7,54,0,72,5,40);
    for(const d of sides)wheel(d*36,20,clock,11);
    light(lemon,58,25,16,5,9,9);
    pop();
   }
   return;
  }
  if(s.mode==='stealth'){
   for(const x of [165,835]){
    drum(steel,x,-18,551,18,33,18);
    drum(ink,x,-30,556,39,23,39,half);
    drum(lemon,x,-30,569,27,4,27,half);
   }
  }
  if(s.mode==='siege'){
   for(let k=0;k<20;k++)light(k*5<s.hp?cyan:red,k*50+25,-587,1440,37,6,3);
  }
  s.targets.forEach((t,j)=>{
   const a=missionPoint(t,ms),alert=s.threat===j&&s.nextAttack-at<2300;
   const end=t.hp?null:s.events.find(e=>e.dst===j&&['kill','head'].includes(e.kind));
   const fall=end&&!still?Math.max(0,(at-end.time)/680):1;
   const gone=!t.hp&&fall>=1;
   if(t.kind==='truck'){
    push(500,-t.y-34,t.y*2,.36);
    for(let k=0;k<12;k++){
     const x=(k*103-clock*.406%1236+1236)%1236-618;
     box(ice,x,2,-146,50,3,8);
     box(slate,x,23,-173,4,42,5);
     light(amber,x,44,-173,11,7,11);
     box(ice,x,12,174,45,4,5);
    }
    pop();
   }
   if(t.kind==='guard'){
    const duck=missionCover(s,j,ms),flag=sin(j+clock*.007);
    const base=550+t.y;
    push(t.x,-t.y-68,base,.19,.11*sin(j));
    drum(steel,-95,74,-43,3,75,3);
    box(amber,-95+wind*2,100,-43,31,16,4,0,flag*.55,flag*.13);
    if(duck)box(slate,77,41,52,58,78,7);
    pop();
    if(gone)return;
    const scale=Math.min(1.61,2.12/ratio);
    push(a.x,-a.y-65-(t.hp?0:fall*fall*80),base+13,.13,0,t.hp?0:fall*1.46,
     1.63*Math.min(1.36,ratio),scale*(duck?.64:1),1.31);
    shade(0x0a1725,0,1,-4,52,2,59);
    const turn=alert?.18:cos(t.phase+t.speed*ms/1000)*Math.sign(t.speed);
    push(0,0,0,0,turn*.63);
    person(j,clock,wind,turn,alert,true,t.mark>at,t.role,duck);
    pop();pop();
   }else if(t.kind==='relay'){
    const hot=missionThermal(ms)||s.players[seat].boost>at;
    const color=!t.hp?slate:missionLit(s,t,ms)?red:hot?lemon:blue;
    push(t.x,-t.y,560+t.y,.16,sin(clock*.002+j)*.22);
    drum(slate,0,-32,0,32,58,32);
    box(blue,0,0,0,61,67,42);
    box(dark,0,0,22,53,55,4);
    for(let n=0;n<4;n++)light(color,0,n*10-14,26,37,5,4);
    for(const sign of sides){
     drum(ink,sign*33,9,0,6,78,6);
     light(color,sign*33,48,0,6,10,6);
    }
    pop();
   }else if(!gone){
    const truckMode=t.kind==='truck';
    const z=truckMode?t.y*2:200;
    const height=Math.min(1,1.28/(ratio*ratio));
    push(a.x,-a.y-(truckMode?42*height:0)-(t.hp?0:fall*fall*124),z,truckMode?.26:.18,
      truckMode?-.24:.22*sin(ms*.001),t.hp?0:-fall*.92,.95,height,.93*height);
    if(truckMode){
     shade(0x091425,0,5,-8,243,4,112);truck(j,clock,t);
    }else helicopter(clock,t);
    if(t.hp<t.max)for(let i=0;i<7;i++){
     const p=(i/7+clock*.0013)%1;
     const r=9+p*29;
     round(i%2?ink:slate,(truckMode?-57:24)+wind*p*8,(truckMode?80:30)+p*67,0,r,r,r);
     if(p<.32)light(i%2?red:lemon,truckMode?-53:24,(truckMode?82:32)+p*49,15,12,18,12,0,0,p*4);
    }
    pop();
   }
  });
 }
 return {build,animate};
}
