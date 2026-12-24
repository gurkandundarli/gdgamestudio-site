import {skyline} from './rules.js';

export function walker(j,ms){
 const r=Math.floor(j/6),dir=r%2?-1:1;
 return {x:((j%6*180+95+r*73+dir*ms*(.042+.006*r)+5400)%1080)-40,y:105+r*105,dir};
}
function target(t,ms){
 const a=t.phase+t.speed*ms/1000;
 return {x:t.x+t.amp*Math.sin(a),y:t.y+(t.kind==='heli'?Math.sin(a*2)*83:0),dir:Math.sign(t.speed*Math.cos(a))};
}
export function missionView(canvas,s){
 const c=canvas.getContext('2d'),bg=new Image();
 bg.src=skyline(s.map);
 const mint='#51ffe5',gold='#ffd754',red='#ff503f',navy='#071c35';
 let w,h,W,H,X,Y,scale,ratio;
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
 function windows(s,ms){
  box(0,0,1000,600,grad(0,0,140,590,'#5780a4','#152e51'));
  for(let i=0;i<50;i++){
   const x=i%10*100,y=Math.floor(i/10)*120,lit=i*19%29<7;
   box(x+6,y+8,88,103,'#89abc7');box(x+5,y+7,88,102,'#06162e');
   box(x+11,y+14,76,88,grad(0,y,0,y+97,lit?'#ffb35e':'#4789b8',lit?'#804641':'#0b2247'));
   poly('#ffffff20',x+11,y+14,x+62,y+14,x+11,y+86);
   if(i%3===0){
    for(let j=0;j<3+i%4;j++)box(x+11,y+14+j*6,76,4,'#11253cbd');
   }
   if(i%4===1)box(x+11,y+14,17,88,'#0b1b33ad');
   box(x+47,y+14,5,88,'#0a213b');box(x+11,y+74,76,5,'#10243b');
   box(x,y+111,100,9,'#0a213a');box(x,y+111,100,3,'#94b7ca');
   if(i===s.self){
    disc(x+51,y+58,12,navy);disc(x+51,y+82,22,navy,15);
    box(x+43,y+54,17,5,mint);lock(x+50,y+59,41,49,mint,7);
   }
  }
  if(s.motion){
   const x=s.motion.side*500,y=s.motion.row*120;
   box(x,y,500,110,'#ff94372b');
   box(x+ms*.43%460,y,37,110,'#ffbb3859');line(x,y+109,x+500,y+109,5,gold);
  }
  if(s.glint!=null)spark(s.glint%10*100+50,Math.floor(s.glint/10)*120+58,40+8*Math.sin(ms*.016));
 }
 function person(j,ms,guard=false){
  const coat=guard?'#2c4662':['#bd493b','#206381','#f5a63e','#4453a1','#53937b','#8a4987','#dee7eb'][j*3%7];
  const face=['#d58e58','#8b513c','#f6c49c'][j%3];
  const step=guard?0:Math.sin(ms*.009+j)*13;
  disc(0,38,27,'#04192a65',5);
  c.lineCap='round';
  for(const d of [-1,1]){
   line(3*d,7,d*step,32,10,'#142b45');
   line(d*step,34,d*step+6,34,7,'#091629');
   line(-3,-9,-d*step,8,10,'#14263a');
  }
  poly(navy,-15,12,-14,-12,-7,-20,8,-20,16,-11,17,12);
  poly(coat,-12,8,-11,-11,-5,-17,6,-17,12,-10,14,8);
  line(-6,-12,-step,4,8,guard?'#375b75':coat);
  disc(0,-28,13,'#112335');disc(2,-27,10,face);
  disc(0,-33,13,guard?'#142838':'#281e28',8);
  if(guard){
   box(-12,-31,24,12,navy);box(-8,-29,16,5,'#ff7145');
   line(-17,3,21,-8,6,'#08172a');box(-12,3,22,4,'#8cabb5');
   line(-10,-13,-15,2,7,'#526c82');
  }else{
   if(j%3===1)box(-9,-35,25,4,coat);
   box(6,-29,4,3,navy);
  }
  c.lineCap='butt';
 }
 function hunt(s,ms){
  box(0,45,1000,555,grad(0,45,0,600,'#426482cb','#183752f0'));
  for(let i=0;i<5;i++){
   const y=105+i*105;
   box(0,y+44,1000,6,'#102541');box(0,y+49,1000,2,'#7791a2');
   for(let j=0;j<10;j++)box(j*100+20,y+44,50,4,'#fbe0a5ab');
   for(let j=i*6;j<i*6+6;j++){
    const a=walker(j,ms);
    c.save();c.translate(a.x,a.y);c.scale(a.dir*Math.min(1.58,ratio),Math.min(1,1.4/ratio));
    person(j,ms);
    c.restore();
    if(j===s.self)lock(a.x,a.y,41,47,mint,6);
    if(j===s.glint){
     glow(a.x,a.y-14,53,'#ff2f15c5');
     poly(red,a.x-25,a.y-21,a.x+22,a.y-21,a.x+18,a.y-10,a.x-25,a.y-14);
     spark(a.x+17,a.y-15,23);
    }
   }
  }
 }
 function wheel(x,y){
  disc(x,y,20,'#060f1f');disc(x,y,13,'#778593');disc(x,y,8,'#26364e');disc(x,y,4,'#97b2be');
 }
 function truck(ms){
  disc(0,46,125,'#0a132960',12);
  box(-111,12,220,21,navy);
  box(-118,-53,146,72,navy);
  box(-114,-49,138,63,grad(0,-50,0,15,'#94ada6','#405c66'));
  for(let j=-110;j<20;j+=15){box(j,-47,5,57,'#334653');box(j+5,-47,2,57,'#bdd4bc')}
  box(-115,-20,139,11,'#f57f32');
  poly('#14253d',32,24,32,-48,84,-48,115,-7,115,25);
  poly('#ed722e',36,17,36,-43,81,-43,109,-5,109,17);
  poly('#112b48',48,-38,78,-38,100,-10,48,-10);
  poly('#5493a9',51,-35,77,-35,90,-16,51,-16);
  box(44,-3,13,5,navy);box(106,6,9,8,'#fff09c');
  box(38,-54,18,7,ms%600<300?red:gold);
  wheel(-87,32);wheel(-43,32);wheel(77,32);
  glow(116,10,28,'#ffe888ab');
 }
 function heli(ms){
  const r=Math.sin(ms*.039)*175;
  line(-r,-72,r,-72,7,navy);disc(0,-72,174,'#ceeeff6b',6);
  box(-7,-72,14,27,navy);
  poly(navy,-33,-25,-151,-36,-175,-67,-190,-66,-180,-10,-50,14);
  poly('#4d7489',-46,-21,-175,-32,-171,-15,-49,1);
  c.save();c.translate(-171,-30);c.rotate(ms*.034);line(-27,0,27,0,5,navy);line(0,-27,0,27,5,navy);c.restore();
  line(-40,35,-52,61,7,navy);line(57,34,72,61,7,navy);line(-77,61,104,61,8,navy);
  disc(22,0,105,navy,53);
  disc(23,0,98,grad(0,-48,0,52,'#7599aa','#263e52'),47);
  poly('#081d36',10,-42,54,-42,89,-27,114,2,10,2);
  poly('#85cee1',14,-37,48,-36,59,-5,14,-5);
  poly('#4e92af',56,-35,85,-24,102,-5,66,-5);
  box(-45,-26,46,52,navy);box(-40,-20,36,19,'#6491a0');
  box(-62,8,152,8,'#ee632e');box(-36,31,127,9,'#071b33');
  if(ms%730<365)spark(-175,-59,12);
  glow(105,19,27,'#ffdb7f');disc(105,19,7,'#ffefb9');
 }
 function operations(s,ms,at){
  if(s.mode==='convoy'&&s.round<3){
   for(let i=0;i<s.targets.length;i++){
    const y=s.targets[i].y;
    box(0,y-66,1000,139,grad(0,y-64,0,y+65,'#202d42d9','#475266f8'));
    for(let j=0;j<11;j++)box(100*j-ms*.2%100,y+56,54,5,'#ebf2fa8a');
    box(0,y+68,1000,5,'#ffb53f');
   }
  }
  s.targets.forEach((t,j)=>{
   const a=target(t,ms),marked=t.mark>at;
   if(t.kind==='guard'){
    box(t.x-115,t.y+66,230,36,'#13253c');
    box(t.x-115,t.y+66,230,9,'#abc4d9');
    for(let k=-100;k<100;k+=30)line(t.x+k,t.y+81,t.x+k+12,t.y+99,9,'#eab341');
   }
   if(!t.hp)return;
   c.save();c.translate(a.x,a.y);c.scale(a.dir,1);
   if(t.kind==='guard'){
    c.scale(1.74*Math.min(1.22,ratio),1.74*Math.min(1,1.25/ratio));person(j,ms,true);
   }else{
    c.scale(1,Math.min(1,1.22/(ratio*ratio)));
    if(t.kind==='truck')truck(ms);else heli(ms);
   }
   c.restore();
   const u=t.kind==='guard'?46:t.kind==='truck'?122:147,v=t.kind==='truck'?62:81;
   lock(a.x,a.y,u,v,marked?mint:red,6);
   if(t.max>1||marked){
    const fraction=marked?(t.mark-at)/4900:t.hp/t.max;
    box(a.x-u,a.y-v-12,2*u,9,navy);
    box(a.x-u,a.y-v-12,2*u*fraction,9,marked?mint:gold);
   }
  });
 }
 function draw(s,at,aim,holding=false){
  w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  scale=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  c.setTransform(scale,0,0,scale,0,0);
  box(0,0,w,h,grad(0,0,0,h,'#337daa','#0a203c'));
  if(bg.naturalWidth){
   const k=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
   c.drawImage(bg,(w-bg.naturalWidth*k)/2,(h-bg.naturalHeight*k)/2,bg.naturalWidth*k,bg.naturalHeight*k);
  }
  box(0,0,w,h,grad(0,0,0,h,s.night?'#04163684':'#08244517',s.night?'#030c24cb':'#07163185'));
  W=Math.min(w*.95,h*2.42);H=Math.min(h*.93,W*1.34);X=(w-W)/2;Y=(h-H)/2;
  ratio=Math.sqrt(H*1000/(W*600));
  const ms=Math.max(0,at-s.start);
  c.save();c.translate(X,Y);c.scale(W/1000,H/600);
  c.beginPath();c.rect(0,0,1000,600);c.clip();
  if(s.mode==='windows')windows(s,ms);
  else if(s.mode==='hunt')hunt(s,ms);
  else operations(s,ms,at);
  for(const e of s.events){
   const dt=(at-e.time)/630;
   if(dt<0||dt>=1||e.x==null)continue;
   c.globalAlpha=1-dt;
   if(e.kind==='attack'){
    line(e.x,e.y,500,600,9,red);box(0,0,1000,600,'#ff382c4a');
   }else if(e.kind!=='mark'){
    line(500,600,e.x,e.y,4,gold);spark(e.x,e.y,18+dt*34);
    if(e.kind==='kill'){
     for(let i=0;i<14;i++)disc(e.x+Math.sin(i*11)*dt*120,e.y+Math.cos(i*11)*dt*110+dt*dt*93,10*(1-dt),i%2?gold:navy);
    }
   }
   c.globalAlpha=1;
  }
  c.restore();
  if(aim){
   const px=X+aim.x*W/1000,py=Y+aim.y*H/600;
   // Draw a live inset away from the finger without shifting the hit point.
   if(holding){
    const r=Math.min(78,w*.145,h*.226),cx=px<w/2?w-r-13:r+13,cy=r+13;
    c.save();c.translate(cx,cy);
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    c.drawImage(canvas,(px-r/2)*scale,(py-r/2)*scale,r*scale,r*scale,-r,-r,r*2,r*2);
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
 return {draw,point};
}
