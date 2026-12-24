import {t,lang} from './i18n.js';
import {skillFlags,ridesBike} from './rules.js';

const skills=[
 ['focus','Odak','Focus','M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M12 8v8m-4-4h8'],
 ['dash','Atıl','Dash','m5 5 7 7-7 7m8-14 7 7-7 7'],
 ['decoy','Sahte hedef','Decoy','M9 12a4 4 0 1 1 .1 0M2 20a7 6 0 0 1 14 0M16 5a4 4 0 0 1 0 7m2 2q4 1 4 6'],
 ['smoke','Sis','Smoke','M3 10h13a3 3 0 1 0-3-3M2 14h17a3 3 0 1 1-3 3M5 6h2m-3 12h6'],
 ['repair','Onarım','Repair','M4 5l8-3 8 3v7q0 6-8 10-8-4-8-10zM12 8v8m-4-4h8']
];
export function powerBar(use){
 const bar=document.querySelector('#special');
 const controls=skills.map(([name,tr,en,path])=>{
  const b=document.createElement('button');
  b.id='power-'+name;
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+t(tr,en).toLocaleUpperCase(lang);
  b.onclick=()=>use(name);bar.append(b);
  return [b,name];
 });
 let last='';
 return function show(g,defense,watching,now,ready,broken){
  const active=defense?g.phase==='incoming':g.phase==='aim';
  const shown=!watching&&active&&g.ammo>0;
  const p=g.powers;
  const delay=now<p.ready||!ready;
  const flags=skills.map(([name])=>p[name]>now&&p.turn===g.turn?1:0).join('');
  const key=[g.map,shown,defense,delay,broken,p.mask,flags,g.role,p.repairs].join('/');
  if(last===key)return;
  last=key;
  bar.hidden=!shown;
  bar.classList.toggle('guard',defense);
  document.querySelector('#pierce').hidden=document.querySelector('#blast').hidden=defense;
  controls.forEach(([b,name],i)=>{
   if(name==='repair')b.setAttribute('data-charges',g.role===1?'×'+(2-(p.repairs||0)):'');
   b.hidden=(defense===(name==='focus'))||(ridesBike(g.map)&&(name==='repair'||name==='decoy'));
   b.disabled=delay||!!(skillFlags[name]&p.mask)||(name==='repair'&&!broken);
   b.classList.toggle('active',flags[i]==='1');
  });
 };
}
export function mist(ctx,w,h,age,remaining,light){
 const size=Math.min(w,h),y=h*.5;
 ctx.save();
 ctx.globalAlpha=Math.min(1,Math.max(0,age*4),Math.max(0,remaining*2.8))*(light?.26:.93);
 for(let i=0;i<14;i++){
  const radius=size*(.29+.061*Math.sin(2.3*i+age)),cx=w/2+size*(i/13-.5)*1.64+Math.sin(2*i+age)*.08*size,
   cy=y+size*(.15*Math.cos(4*i+age)-age*.032),cloud=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
  cloud.addColorStop(0,i%2?'#b8cbd5':'#718a9c');cloud.addColorStop(1,'#7995a400');
  ctx.fillStyle=cloud;ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);
 }
 ctx.restore();
}
