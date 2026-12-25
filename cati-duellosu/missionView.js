import {drawAgent,drawTruck,drawHeli} from './missionCast.js';
import {skyConditions} from './ballistics.js';
import {skyline} from './rules.js';

import {missionPoint as target,missionWalker as walker,missionLight,missionLit,missionThermal,missionCover} from './missionMotion.js';
import {mission3d} from './mission3d.js';
export {walker};
export function missionView(canvas,s){
 let stage=mission3d(s);
 const c=canvas.getContext('2d'),bg=new Image();
 bg.decoding='async';bg.src=skyline(s.map);
 const mint='#51ffe5',gold='#ffd754',red='#ff503f',navy='#071c35';
 let w,h,W,H,X,Y,scale,ratio,pixelRatio,resizePending=true,frozen;
 const observer=globalThis.ResizeObserver&&new ResizeObserver(()=>{resizePending=true});
 observer?.observe(canvas);
 function box(x,y,u,v,color){c.fillStyle=color;c.fillRect(x,y,u,v)}
 function grad(x,y,u,v,a,b){
  const g=c.createLinearGradient(x,y,u,v);g.addColorStop(0,a);g.addColorStop(1,b);return g;
 }
 function line(x,y,u,v,d,color){
  c.strokeStyle=color;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function poly(fill,...pts){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
  c.closePath();c.fillStyle=fill;c.fill();
 }
 function disc(x,y,r,color,ry=r){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
 }
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');disc(x,y,r,g);
 }
 function lock(x,y,u,v,col,d=5){
  c.save();c.translate(x,y);
  for(const a of [-1,1])for(const b of [-1,1]){
   c.save();c.scale(a,b);
   line(u,v,u-18,v,d,navy);line(u,v,u,v-18,d,navy);
   line(u,v,u-18,v,d-1,col);line(u,v,u,v-18,d-1,col);
   c.restore();
  }
  c.restore();
 }
 function spark(x,y,r){
  glow(x,y,r*2,'#ff451c');glow(x,y,r,'#ffb429');
  poly('#fffbd3',x-r,y,x-5,y-4,x,y-r,x+5,y-4,x+r,y,x+4,y+4,x,y+r,x-5,y+4);
  disc(x,y,9,'white');
 }
 // The foreground is composed in referee coordinates. Art, wind, recoil,
 // trails and lens magnification never translate the server hit planes.
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const mod=(x,n)=>(x%n+n)%n,clamp=x=>Math.max(0,Math.min(1,x)),tau=Math.PI*2;
 let wind=0,clock=0,seat=0;
 const glint=(x,y,r,col)=>{
  glow(x,y,r,col);
  poly('white',x-r*.58,y,x-3,y-3,x,y-r*.64,x+3,y-3,x+r*.58,y,x+3,y+3,x,y+r*.64,x-3,y+3);
 };
 function ring(x,y,r,value,col,d=4){
  c.beginPath();c.strokeStyle=col;c.lineWidth=d;c.arc(x,y,r,-Math.PI/2,Math.min(1,value)*tau-Math.PI/2);c.stroke();
 }
 function rope(x1,y1,x2,y2,sag,d,color){
  c.beginPath();c.strokeStyle=color;c.lineWidth=d;c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,(y1+y2)/2+sag,x2,y2);c.stroke();
 }
 function figure(x,y,dx,dy,role,j,dir,opts){
  c.save();c.translate(x,y);c.scale(dx*dir,dy);
  drawAgent(c,{role,j,ms:clock,dir,wind,night:s.night,...opts});c.restore();
 }
 function windows(s,ms){
  if(!stage){
   box(0,0,1000,600,grad(0,0,140,590,'#344f75','#0a1f34'));
   // Warm workrooms sit between exterior glass panels reflecting the actual city.
   for(let i=0;i<50;i++){
    const x=i%10*100,y=Math.floor(i/10)*120,lit=(i*19+7)%29<8;
    const self=i===s.self,enemy=i===s.glint;
    const hue=lit?'#ffa655':i%9===7?'#a559ab':'#6e9ece';
    box(x+5,y+6,91,104,'#051324');
    box(x+10,y+11,81,92,grad(x,y,x+16,y+100,hue,lit?'#723736':'#0c2340'));
    if(!lit&&bg.naturalWidth){
     c.globalAlpha=.32;c.drawImage(bg,x*bg.naturalWidth/1000,y*bg.naturalHeight/600,
      bg.naturalWidth*.091,bg.naturalHeight*.174,x+10,y+11,81,92);c.globalAlpha=1;
    }
    poly('#fcfeff24',x+10,y+11,x+61,y+11,x+10,y+75);
    if(lit){
     box(x+21,y+17,48,3,'#fff3ba');box(x+26,y+25,27,25,'#6b393c75');
     box(x+17,y+64,55,6,'#421e36');box(x+27,y+69,4,30,navy);
     box(x+46,y+49,18,14,'#152944');box(x+47,y+50,16,10,'#bddee4');
    }
    if(i%3===0)for(let j=0;j<2+i%5;j++)box(x+10,y+12+j*5,81,3,'#09223cc6');
    if(i%4===1){
     const f=wind*1.38+4*Math.sin(clock*.005+i);
     poly(lit?'#f6bd8cb5':'#2a456eda',x+10,y+11,x+32,y+11,x+22+f*.48,y+66,x+35+f,y+99,x+10,y+98);
    }
    box(x+49,y+11,4,92,'#071c30');box(x+10,y+45,81,3,'#15334d');
    box(x+94,y,7,118,'#07172d');box(x+94,y,1.8,113,'#79a8c4');
    box(x+7,y+104,90,8,'#112941');
    if(self||enemy){
     box(x+10,y+11,81,91,enemy?'#26192ee6':'#061f2fe6');
     figure(x+50,y+65,Math.min(1.42,ratio)*1.05,Math.min(1.03,1.34/ratio),enemy?'sniper':'self',i,1,{alert:enemy});
    }
    box(x,y+106,100,10,'#071830');box(x,y+106,100,3,'#80a6c2');box(x,y+116,100,4,'#20385b');
    if(i%10===1||i%10===8)box(x+70,y+111,26,2,i%2?'#4adbea':'#fa5b91');
    if(self)lock(x+50,y+56,44,51,mint,6);
   }
  }else{
   // City reflections move across the panes without hiding an active room.
   for(let j=0;j<50;j++){
    if(j===s.self||j===s.glint)continue;
    const x=j%10*100,y=Math.floor(j/10)*120,lit=(j*19+7)%29<10;
    if(lit){
     glow(x+50,y+30,53,'#ffb42c59');
     box(x+10,y+12,80,86,grad(x,y+12,x,y+98,'#ffb73a10','#330d4a44'));
    }else if(bg.naturalWidth){
     c.globalAlpha=.19;
     const u=(x+5+4*Math.sin(clock*.0005))/1000;
     c.drawImage(bg,u*bg.naturalWidth,y*bg.naturalHeight/600,bg.naturalWidth*.08,bg.naturalHeight*.14,x+10,y+12,80,86);
     c.globalAlpha=1;
    }
    poly('#d6f9ff19',x+10,y+11,x+56,y+11,x+10,y+74);
   }
   if(s.self!=null)lock(s.self%10*100+50,Math.floor(s.self/10)*120+56,44,51,mint,6);
  }
  // Only decorate the broad sector indicated by the referee, never infer a hidden window.
  if(s.motion){
   const x=s.motion.side*500,y=s.motion.row*120;
   box(x,y,500,110,'#ff94372b');box(x+clock*.43%460,y,37,110,'#ffbb3859');
   line(x,y+109,x+500,y+109,4,gold);
  }
  if(s.glint!=null){
   const x=s.glint%10*100+58,y=Math.floor(s.glint/10)*120+54;
   glint(x,y,45+6*Math.sin(clock*.011),'#ff491c');disc(x,y,5,'#fff8af');
  }
  for(let i=0;i<2;i++){
   const x=i?780:9;rope(x,-7,x+220,-3,37,4,navy);
   for(let j=0;j<6;j++){const k=(j+1)/7;disc(x+220*k,74*k*(1-k)-4,3,j%2?mint:'#ffd692')}
  }
 }
 function hunt(s,ms){
  if(!stage){
   // Staggered sunlit paving and canopies form a waterfront arcade.
   box(0,42,1000,558,grad(0,40,320,620,s.night?'#203c5de8':'#d39b71cb',s.night?'#071829ea':'#344b64e6'));
   for(let i=0;i<5;i++){
    const y=105+i*105;
    for(let row=0;row<3;row++){
     const base=y+row*34-55;
     box(0,base,1000,2,'#0617294d');
     for(let k=0;k<13;k++){
      const x=k*87-(row%2)*42;
      box(x,base+1,2,33,'#16274450');
      if((i+k*7+row)%6===1)box(x+3,base+3,81,29,'#ffe3ac20');
     }
    }
    poly('#13283b40',100+i*180,y-52,164+i*180,y-52,18+i*180,y+44,-48+i*180,y+44);
    box(0,y+45,1000,5,'#13253ca1');box(0,y+43,1000,2,'#fbd0948f');
    for(let k=0;k<3;k++){const x=67+342*k+(i%2?71:0);box(x,y+39,27,7,'#0e273a');for(let n=0;n<5;n++)box(x+4+n*5,y+40,2,5,'#72858e')}
   }
   for(let j=0;j<25;j++){
    const x=j*40,b=35+Math.sin(clock*.003+j*.43)*2;
    box(x,4,40,24,j%2?'#205e62':'#e1dabc');disc(x+20,27,20,j%2?'#163941':'#b8b298',b-24);
   }
  }
  rope(0,-21,1000,2,80,3,navy);
  for(let j=0;j<20;j++){
   const x=25+j*50,f=x/1000,y=-21+23*f+160*f*(1-f);
   line(x,y,x+wind*.6,y+7,2,navy);
   disc(x+wind*.6,y+8,4,'#fff7ba');glow(x+wind*.6,y+8,17,'#ff9f39');
  }
  for(let j=0;j<30;j++){
   const a=walker(j,ms),marked=j===s.glint&&!s.smoked;
   if(a.x<-54||a.x>1054)continue;
   const sx=Math.min(1.62,ratio)*1.08,sy=Math.min(1.08,1.52/ratio);
   if(!stage)poly('#00152445',a.x-10,a.y+38*sy,a.x+18,a.y+38*sy,a.x+54,a.y+17,a.x+32,a.y+13);
   if(marked)glow(a.x,a.y-11,54,'#fa3117');
   if(!stage)figure(a.x,a.y,sx,sy,'walker',j,a.dir,{marked});
   if(j===s.self)lock(a.x,a.y,41,47,mint,6);
   if(marked)glint(a.x+17*a.dir,a.y-16,24,'#ff2a22');
  }
 }
 function gantry(x,y,j){
  const a=y+68;
  for(const end of [-1,1]){
   const p=x+end*96;
   line(p,a+14,p,a+95,12,'#10253b');line(p-3,a+16,p-3,a+95,3,'#7590a1');
   line(p,a+60,x+end*25,a+16,9,'#19334f');
   line(p,a+57,x+end*25,a+13,3,'#47607a');
   line(p,a-50,p,a,5,navy);
   disc(p,a-51,5,'#fdb05d');glow(p,a-51,16,'#ffa122');
  }
  rope(x-96,a-42,x+96,a-42,17,3,'#122434');
  box(x-107,a,214,24,'#0c2239');box(x-108,a-3,216,8,'#ccddea');
  box(x-107,a+6,214,4,'#526476');
  for(let k=-100;k<93;k+=23)line(x+k,a+13,x+k+9,a+22,7,'#f1a851');
  box(x-15,a+7,30,19,'#152942');box(x-11,a+12,22,3,mint);
  const d=j%2?1:-1,b=x+96*d,flow=wind*4.5;
  line(b,a-85,b,a-48,3,'#193852');poly('#ef7844',b,a-84,b+flow,a-80+Math.sin(clock*.007+j)*5,b,a-65);
 }
 function highway(s){
  const top=s.targets[0].y-68,deck=s.targets.at(-1).y+71;
  // The trestle sits above the canyon. Near rails cross the camera faster
  // than the supports, and both overtake the slowest vehicle.
  for(let j=0;j<6;j++){
   const x=mod(j*258-clock*.105,1548)-255;
   line(x,deck+20,x+258,deck+167,14,'#182d43');line(x,deck+164,x+258,deck+20,15,'#384957');
   line(x+2,deck+23,x+260,deck+170,3,'#c1845a');
   box(x-17,deck+14,32,286,'#273748');box(x-17,deck+14,6,286,'#9d644c');
   box(x-28,deck+17,55,26,'#122339');
  }
  box(0,deck,1000,23,'#0b2036');box(0,deck+8,1000,4,'#55606a');
  box(0,top-12,1000,13,'#192838');box(0,top-12,1000,3,'#d2ac82');
  for(let j=0;j<8;j++){
   const x=mod(j*161-clock*.39,1288)-165;
   box(x,top-35,5,30,'#12253a');box(x,top-35,2,30,'#ecbd8b');
   box(x-5,top-40,14,8,'#f59936');glow(x+2,top-36,14,'#ff9e38');
   box(x,deck+2,29,4,'#f4aa48');
  }
  for(const t of s.targets){
   const y=t.y;
   box(0,y-68,1000,139,grad(0,y-66,0,y+71,'#4a4a53ea','#253241ed'));
   for(let j=0;j<9;j++){
    const x=mod(131*j-clock*.406,1179)-112;
    box(x,y+53,68,4,'#ffedd6ca');
    box(x+22,y+13,97,2,'#91878265');
   }
   for(let j=0;j<3;j++){
    const x=mod(470*j-clock*.406,1410)-260;
    poly('#0b152d50',x,y-68,x+66,y-68,x+188,y+63,x+125,y+63);
    poly('#09162b42',x+72,y-68,x+82,y-68,x+204,y+63,x+194,y+63);
    for(const off of [0,18])poly('#f0e8c264',x+off+210,y+8,x+off+226,y-5,x+off+210,y-18,x+off+216,y-18,x+off+233,y-5,x+off+216,y+8);
   }
   box(0,y+64,1000,7,'#19232e');box(0,y+64,1000,3,'#ffaf45');
   for(let j=0;j<18;j++)box(mod(65*j-clock*.33,1150)-64,y+67,27,4,'#f4ce95');
   for(let j=0;j<3;j++)box(0,y+33+j*4,1000,2,'#0a121a5f');
  }
 }
 function infiltration(s,ms,at){
  const hot=missionThermal(ms)||s.players[seat].boost>at;
  if(hot){
   box(0,0,1000,600,'#33145955');
   for(let k=0;k<60;k++)box(0,k*10,1000,1,'#73dfff32');
  }
  for(let j=0;j<2;j++){
   const start=missionLight(s,j,ms,0),end=missionLight(s,j,ms,600);
   const a=start.x,b=end.x;
   poly(grad(0,0,0,600,'#fff09a9c','#ff963334'),a-start.r,0,a+start.r,0,b+end.r,600,b-end.r,600);
   for(const d of [-1,1])line(a+start.r*d,0,b+end.r*d,600,2,'#ffdb72a8');
   glow(a,28,67,'#ffbd44');disc(a,28,10,'#fffbc0');
  }
  for(const [j,t] of s.targets.entries()){
   const {x,y}=t,lit=missionLit(s,t,ms),col=lit?red:hot?gold:'#81b0cb';
   if(!stage){
    gantry(x,y,j);box(x-44,y-54,88,114,'#385678');
    box(x-36,y-46,72,88,navy);
    for(let k=0;k<6;k++)box(x-28,y-34+12*k,56,6,t.hp?col:'#45637e');
    for(const d of [-1,1]){line(x+d*40,y-36,x+d*40,y-87,3,'#c8e7f8');disc(x+d*40,y-87,5,col)}
   }
   if(!t.hp){ring(x,y,22,1,mint);line(x-11,y,x-2,y+9,4,mint);line(x-2,y+9,x+12,y-9,4,mint);continue}
   lock(x,y,62,71,col,6);
   if(hot&&!lit){glow(x,y,75,'#ff6124');glint(x,y,38,gold)}
   else{
    disc(x,y,23,navy);
    if(lit){for(const d of [-1,1])line(x-12,y-12*d,x+12,y+12*d,5,red)}
    else{ring(x,y-5,8,1,col);box(x-12,y-4,24,15,col)}
   }
   if(j===s.threat)ring(x,y,49,clamp((s.nextAttack-at)/7300),red,5);
  }
 }
 function operations(s,ms,at){
  const defense=s.mode==='coop'||s.mode==='siege',pilot=s.mode==='convoy'&&s.round===3;
  if(!stage&&defense){
   s.targets.forEach((t,j)=>gantry(t.x,t.y,j));
  }else if(!stage&&!pilot)highway(s);
  const hits=[],players=s.players||[],boosted=players[seat]?.ability==='pierce'&&players[seat]?.boost>at;
  for(let j=0;j<s.targets.length;j++){
   const t=s.targets[j],a=target(t,ms),marked=t.mark>at,threat=j===s.threat,weak=j===s.weak;
   const death=!t.hp?s.events.find(e=>e.dst===j&&['kill','head'].includes(e.kind)):null;
   if(!t.hp&&!death)continue;
   const f=death?clamp((at-death.time)/680):0;
   if(f>=1)continue;
   // Vehicles travel with the camera. Side-to-side screen motion is
   // relative speed, so an overtake never flips a truck in one frame.
   const dir=defense?a.dir:pilot?-1:1,eta=s.nextAttack-at;
   const warning=threat&&eta<2300;
   const actor={dir,wind,ms:clock,hp:t.hp,max:t.max,alert:warning,night:s.night};
   const covered=missionCover(s,j,ms);
   if(!stage){
    c.save();
    if(death){c.globalAlpha=1-f*f;c.translate(a.x+dir*46*f,a.y+f*f*117);c.rotate(dir*f*1.9)}
    else c.translate(a.x,a.y);
    if(defense){
     const k=t.phase+t.speed*ms/1000;
     const stride=still?0:Math.abs(Math.cos(k))*.77;
     const sy=Math.min(1.75,2.4/ratio)*(covered?.65:1);
     const face=warning?clamp(1-eta/2200):0;
     figure(0,67-sy*38,1.74*Math.min(1.27,ratio),sy,'guard',j,dir,{alert:warning,marked,stride:stride*(1-face)});
    }else{
     const sy=Math.min(1,1.22/(ratio*ratio));
     c.scale(dir,sy);
     if(pilot)drawHeli(c,actor);else drawTruck(c,actor);
    }
    c.restore();
   }
   if(death)continue;
   if(stage&&pilot){
    const v=Math.min(1,1.28/(ratio*ratio));
    glow(a.x-81,a.y+15*v,26,'#ffb33292');
    glow(a.x+126,a.y-57*v,13,'#ff23118a');
    if(!still)for(let k=0;k<3;k++){
     c.beginPath();c.ellipse(a.x,a.y-59*v,132-k*10,24*v,0,0,tau);
     c.lineWidth=3;c.strokeStyle='#afecff46';c.stroke();
    }
   }else if(stage&&!defense){
    const v=Math.min(1,1.28/(ratio*ratio));
    const x=a.x+101,y=a.y+11*v;
    poly(grad(x,y,x+124,y,'#ffdc81a8','#fff19000'),x,y-3,x+124,y-10*v,x+124,y+25*v,x,y+4);
    glow(x,y,22,'#ffd944c3');
   }
   const u=defense?46:pilot?147:121,v=defense?76:pilot?77:61;
   const col=marked?mint:boosted?gold:covered?'#90a7bf':defense||warning?red:'#ffbd76';
   if(warning){
    const delay=clamp(eta/2300);
    c.save();c.globalAlpha=.2+.22*(1-delay);
    poly('#ff492d',a.x,a.y,500-155*delay,600,500+155*delay,600);
    line(a.x,a.y,500,600,3,'#ff6045');c.restore();
   }
   hits.push({a,u,v,col,marked,weak,warning,eta,t,covered});
  }
  for(const {a,u,v,col,marked,weak,warning,eta,t,covered} of hits){
   const x=a.x,y=a.y;
   lock(x,y,u,v,col,5);
   if(t.role==='medic'||t.role==='heavy'){
    const u0=x-u+10,v0=y-v+12;
    disc(u0,v0,15,navy);
    if(t.role==='medic'){box(u0-10,v0-3,20,6,mint);box(u0-3,v0-10,6,20,mint)}
    else for(const d of [-5,4]){line(u0-8,v0+d+4,u0,v0+d-2,4,gold);line(u0,v0+d-2,u0+8,v0+d+4,4,gold)}
   }
   if(covered){
    box(x-41,y+8,82,51,'#132a42cb');
    poly('#a8c4dd',x,y+16,x-15,y+21,x-13,y+39,x,y+51,x+13,y+39,x+15,y+21);
    line(x,y+20,x,y+42,3,navy);
   }
   if(marked||t.max>1){
    const bar=marked?clamp((t.mark-at)/4300):t.hp/t.max;
    box(x-u,y-v-12,2*u,8,navy);box(x-u+1,y-v-11,(2*u-2)*bar,6,marked?mint:gold);
   }
   if(!defense||weak){
    c.save();c.translate(x,y);c.scale(1,.784);
    ring(0,0,36,1,'#030e227f',6);ring(0,0,36,1,weak?mint:'#ffe691d7',2);
    disc(0,0,4,weak?mint:'#fffac5');c.restore();
   }
   if(warning){
    c.save();c.translate(x+u-10,y-v+10);c.scale(ratio,1/ratio);
    disc(0,0,23,navy);ring(0,0,19,clamp(eta/2300),eta<1000?red:gold,5);
    box(-2,-11,5,13,'white');disc(.5,8,2.8,'white');c.restore();
   }
  }
 }
 function weather(s,ms){
  if(still)return;
  const rain=s.mode==='windows',snow=s.mode==='coop',dust=s.mode==='convoy';
  c.save();
  const count=rain?88:snow?72:dust?42:20;
  c.beginPath();
  for(let j=0;j<count;j++){
   const z=.46+(j%7)*.154;
   const x=mod((j*144.26)+clock*wind*.015*z+11*Math.sin(j*.33+ms*.0018),1050)-25;
   const y=mod(j*259.88+clock*(rain?.68:snow?.07:dust?-.035:.064)*z,660)-30;
   if(rain||dust){
    c.moveTo(x,y);
    if(rain)c.lineTo(x+wind*1.5,y+30*z);
    else c.lineTo(x+wind*1.9*z,y+z);
   }else{
    const r=snow?z*2.1:4*z;
    c.moveTo(x+r,y);c.ellipse(x,y,r,snow?r:.6+Math.abs(2*Math.sin(ms*.006+j)),0,0,tau);
   }
  }
  if(rain||dust){
   c.lineWidth=rain?1.25:2;c.strokeStyle=rain?'#ccedff62':'#ffddaf7d';c.stroke();
  }else{c.fillStyle=snow?'#edffffb9':'#ffd4a4c7';c.fill()}
  c.restore();
 }
 function signal(s,at){
  const a=s.players?.[seat],scan=a?.ability==='scan'&&at<a.boost;
  if(scan||s.alert){
   const col=s.alert?'#ff784e':'#42ffec',v=still?0:mod(at-s.start,1070)/1070;
   const x=-190+v*1310,g=c.createLinearGradient(x-186,0,x,0);
   g.addColorStop(0,col+'00');g.addColorStop(1,col+'4c');box(x-186,0,186,600,g);
   line(x,0,x,600,3,col);
   for(let k=0;k<24;k++)line(0,k*26,1000,k*26,1,col+'33');
   c.strokeStyle=col;c.lineWidth=7;c.strokeRect(1,1,998,598);
  }
  if(s.smoked){
   const fade=clamp((s.smokeUntil-at)/430);
   c.save();c.globalAlpha=fade*(a?.role==='runner'?.37:.92);
   box(0,0,1000,600,'#536271a0');
   for(let j=0;j<29;j++){
    const x=mod(j*215+wind*.03*clock,1350)-175,y=(j*341)%653-25+Math.sin(clock*.003+j)*37;
    glow(x,y,165+48*Math.sin(j+clock*.002),['#adc7d2','#64819a','#4b5a74'][j%3]);
   }
   c.restore();
  }
  if(s.weak>=0){
   const t=s.targets[s.weak];
   if(t?.hp){
    const a=target(t,Math.max(0,at-s.start));
    ring(a.x,a.y,85+14*Math.cos(clock*.008),1,'#66f8ffbb',3);
    for(let k=0;k<9;k++){
     const k1=k*tau/9+clock*.003,k2=k1+.34;
     line(a.x+62*Math.cos(k1),a.y+65*Math.sin(k1),a.x+86*Math.cos(k2),a.y+87*Math.sin(k2),2,'#b9ffffd5');
    }
   }
  }
 }
 function debris(s,at){
  for(const e of s.events){
   const dt=(at-e.time)/920;
   if(dt<0||dt>=1||e.x==null)continue;
   const {x,y}=e;
   const incoming=e.kind==='attack'||((s.mode==='windows'||s.mode==='hunt')&&e.src!==seat);
   const kill=e.kind==='kill'||e.kind==='head';
   const vehicle=kill&&s.mode==='convoy';
   const color=e.kind==='locked'?'#6ee5ff':e.kind==='miss'?'#c7ddff':incoming?red:gold;
   c.save();c.globalAlpha=1-dt;
   if(e.kind==='heal'){
    const v=y-50*dt;box(x-16,v-4,32,8,mint);box(x-4,v-16,8,32,mint);
   }else if(e.kind==='mark'||e.kind==='tagged'){
    ring(x,y,62*dt+.5,1,mint,4);
   }else{
    if(dt<.28&&!still&&e.kind!=='heal'){
     const fromX=seat===e.src?500:255,fromY=614,dx=(fromX-x)*dt,dy=(fromY-y)*dt;
     line(x,y,x+dx*3.3,y+dy*3.3,7,color+'95');line(x,y,x+dx*3.3,y+dy*3.3,1.6,'#fff7c9');
    }
    if(incoming&&e.kind!=='miss'&&!still){
     const hurt=c.createRadialGradient(500,300,165,500,300,590);hurt.addColorStop(0,'#e4210900');hurt.addColorStop(1,'#ff291d6a');
     box(0,0,1000,600,hurt);
    }
    if(vehicle){
     for(let i=0;i<12;i++){
      const u=x+Math.cos(i*3.51)*dt*132,v=y+Math.sin(i*14)*dt*92-dt*dt*99;
      disc(u,v,11+43*dt,i%2?'#0b1d31bb':'#122941ab');
      glow(u,v,14+52*(1-dt),i%3?'#ff451c':'#ffb322');
     }
    }
    if(dt<.38)spark(x,y,(kill?48:23)*(1-dt));
    const n=kill?26:10;
    for(let j=0;j<n;j++){
     const angle=j*3.883,d=still?9:dt*(kill?207:102)*(.4+j%6*.12);
     const u=x+d*Math.cos(angle),v=y+d*Math.sin(angle)+dt*dt*146;
     line(u,v,u+Math.cos(angle)*d*.145,v+Math.sin(angle)*d*.145+dt*9,2+j%4,j%3===1?navy:color);
    }
    if(e.damage>0){
     c.font='900 28px "Barlow Condensed", sans-serif';c.textAlign='center';
     c.strokeStyle=navy;c.lineWidth=5;c.strokeText('−'+e.damage,x+24,y-20-dt*52);
     c.fillStyle='#ffe889';c.fillText('−'+e.damage,x+24,y-20-dt*52);
    }
   }
   c.restore();
  }
 }
 let sky,tint,vignette;
 function resize(){
  const dpr=devicePixelRatio||1;
  if(observer&&!resizePending&&dpr===pixelRatio)return;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height){w=h=0;return}
  resizePending=false;
  if(w===width&&h===height&&dpr===pixelRatio)return;
  w=width;h=height;pixelRatio=dpr;frozen=null;
  scale=Math.min(2,dpr,Math.sqrt(2360000/(w*h)));
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  W=Math.min(w*.978,h*2.32);H=Math.min(h*.952,W*1.24);X=(w-W)/2;Y=(h-H)/2;
  ratio=Math.sqrt(H*1000/(W*600));
  sky=grad(0,0,0,h,'#337daa','#0a203c');
  tint=grad(0,0,0,h,s.night?'#04163684':'#08244517',s.night?'#030c24cb':'#07163185');
  vignette=c.createRadialGradient(w*.5,h*.49,.25*Math.min(w,h),w*.5,h*.5,.58*Math.max(w,h));
  vignette.addColorStop(0,'#06112200');vignette.addColorStop(1,'#04122a75');
 }
 function draw(s,at,aim,holding=false,player=0){
  seat=player;
  resize();
  if(!w||!h)return;
  // The gameplay clock is frozen during prep. Preserve the last composite
  // until the cursor, the loaded art or the referee's start time changes.
  if(at===s.start&&s.status==='playing'){
   if(frozen?.start===s.start&&frozen.aim===aim&&frozen.holding===holding&&frozen.sky===bg.naturalWidth&&frozen.seat===seat){
    stage?.warm(s,seat);return;
   }
   frozen={start:s.start,aim,holding,sky:bg.naturalWidth,seat};
  }else frozen=null;
  c.setTransform(scale,0,0,scale,0,0);
  box(0,0,w,h,sky);
  if(bg.naturalWidth){
   const k=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
   c.drawImage(bg,(w-bg.naturalWidth*k)/2,(h-bg.naturalHeight*k)/2,bg.naturalWidth*k,bg.naturalHeight*k);
  }
  box(0,0,w,h,tint);
  const ms=Math.max(0,at-s.start);
  clock=still?0:ms;
  const air=skyConditions(s.map,s.round).wind||-3.5;
  // Exposed walkways and plazas catch stronger gusts than the streets.
  wind=Math.sign(air)*Math.max(Math.abs(air),s.mode==='coop'?7.5:5.2)*
    (1+.14*Math.sin(clock*.002)+.17*Math.cos(clock*.0044));
  c.save();c.translate(X,Y);c.scale(W/1000,H/600);
  c.beginPath();c.rect(0,0,1000,600);c.clip();
  if(stage){
   try{
    const image=stage.draw(s,{ms,clock,wind,seat,at,still,ratio},W*scale,H*scale);
    c.drawImage(image,0,0,1000,600);
   }catch{stage.dispose();stage=null}
  }
  if(s.mode==='windows')windows(s,ms);
  else if(s.mode==='hunt')hunt(s,ms);
  else if(s.mode==='stealth')infiltration(s,ms,at);
  else operations(s,ms,at);
  weather(s,ms);signal(s,at);debris(s,at);
  c.restore();
  c.save();
  box(0,0,w,h,vignette);c.restore();
  if(aim){
   const px=X+aim.x*W/1000,py=Y+aim.y*H/600;
   // Draw a live inset away from the finger without shifting the hit point.
   if(holding){
    const r=Math.min(116,w*.201,h*.244),cx=px<w/2?w-r-13:r+13,cy=r+13;
    c.save();c.translate(cx,cy);
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    disc(0,0,r,navy);c.drawImage(canvas,(px-r/2)*scale,(py-r/2)*scale,r*scale,r*scale,-r,-r,r*2,r*2);
    for(let j=0;j<4;j++){
     line(7,0,r,0,1.5,navy);
     for(let k=12;k<r-5;k+=8)line(k,-3,k,3,1,navy);
     c.rotate(Math.PI/2);
    }
    disc(0,0,2.5,red);c.restore();
    for(const [size,col] of [[7,navy],[2,mint]]){
     c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.lineWidth=size;c.strokeStyle=col;c.stroke();
    }
   }
   c.save();c.translate(px,py);
   c.strokeStyle='#ffffffdc';c.lineWidth=2;c.beginPath();c.arc(0,0,18,0,2*Math.PI);c.stroke();
   for(let j=0;j<4;j++){line(8,0,28,0,4,navy);line(8,0,28,0,2,'#fff');c.rotate(Math.PI/2)}
   disc(0,0,2,red);c.restore();
  }
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  const x=1000*(e.clientX-r.left-X)/W,y=600*(e.clientY-r.top-Y)/H;
  return x>=0&&x<1000&&y>=0&&y<600?{x,y}:null;
 }
 return {draw,point,get frameInterval(){return 1000/(Math.min(w,h)<520?30:60)},dispose(){observer?.disconnect();stage?.dispose();stage=null;bg.src=''}};
}
