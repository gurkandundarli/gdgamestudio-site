// The cosmetic camera stays local. The host's chase selection is authoritative.
export function rideOptions(){
 let o;try{o=JSON.parse(localStorage.getItem('sr.touring85'))}catch{}
 return {camera:[1,2,3].includes(o?.camera)?o.camera:0,chase:o?.chase!==0?1:0};
}
export function saveRide(o){
 try{localStorage.setItem('sr.touring85',JSON.stringify({camera:o.camera,chase:o.chase}))}catch{}
}
// Distance is the integral of speed. Both screens derive it from the start
// epoch, including when joining a race in progress or seeking a replay.
export function roadClock(g,now){
 const dt=g.chase&&Number.isFinite(g.sprintAt)?Math.max(0,now-g.sprintAt):0;
 const u=Math.min(1,dt/3),a=u*u*(3-2*u);
 const extra=3*(u**3-.5*u**4)+Math.max(0,dt-3);
 return {time:now+.57*extra,speed:20+11.4*a,boost:a};
}
export function runLine(t,side=1){
 return side*(2.24*Math.sin(t*.98)+.64*Math.sin(t*1.59+.35));
}
export function autoPass(g,t,limit,manual){
 if(!g.chase||g.phase==='end'){g.roadSample=undefined;return}
 // Yield to the player's steering; never move the reticle or a remote avatar.
 const phase=roadClock(g,t).time,next=runLine(phase,g.seat85===1?-1:1);
 if(!manual&&g.roadSample!=null&&Math.abs(phase-g.roadFrame)<.24)
  g.targetX=Math.max(-limit,Math.min(limit,g.targetX+next-g.roadSample));
 g.roadSample=next;g.roadFrame=phase;
}
export function cameraLabel(mode,tr){
 return [tr('Serbest','Orbit'),tr('Kask','Helmet'),tr('Takip','Chase'),tr('Omuz','Shoulder')][mode]||'360°';
}
export function rideDisplay(document,tr){
 const clock=document.querySelector('#rideReadout'),button=document.querySelector('#rideView');
 let last;
 function view(g){
  const shown=!!g?.chase&&!g.showIntro&&!g.cine&&!g.victory&&g.phase!=='end';
  if(clock.hidden===shown)clock.hidden=!shown;
  const drive=shown&&['incoming','return','recover','hide'].includes(g.phase);
  if(button.hidden===drive)button.hidden=!drive;
  if(!shown)return;
  const value=Math.round((g.rideSpeed+Math.max(-1,Math.min(1,g.ps||0))*3.7)*3.6);
  const key=[value,g.view85,drive,g.boost85>.05].join('/');
  if(last===key)return;last=key;
  clock.textContent=(g.boost85>.05?tr('FİNAL','FINAL')+'  ·  ':'')+value+' km/h';
  clock.classList.toggle('boost',g.boost85>.05);
  if(drive)button.textContent=tr('Kamera','Camera')+'  ·  '+(g.view85?cameraLabel(g.view85,tr):tr('Düello','Duel'));
 }
 return {view,button};
}
