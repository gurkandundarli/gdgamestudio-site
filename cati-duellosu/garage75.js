import {rideOptions,cameraLabel,saveRide} from './race85.js';
import {t} from './i18n.js';
import {deviceVideo} from './video.js';
import {skyline} from './rules.js';
export const bikes75=[
 ['BMW','R 1250 GS Adventure','#80b4ff'],
 ['BMW','R 1300 GS','#dceef1'],
 ['KTM','1290 Super Adventure','#ff863f'],
 ['Honda','Africa Twin','#75deea'],
 ['Ducati','Multistrada V4','#ff5757']
];
// Use the actual duel scene, not a second slightly different simulation.
// The same canvas is returned to the arena before the room connects.
export function openGarage75(body,hub,acquire,map,night){
 const prefs=rideOptions();
 const worn=hub.loadout(),selected=worn.bike||0;
 const svg='<svg viewBox="0 0 32 22" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="6" cy="16" r="4.2"/><circle cx="26" cy="16" r="4.2"/><path d="M26 16 20 3h-3M7 16l6-8h8M3 7l8 2 5 7H7m9 0 6-8"/></g></svg>';
 const link=(id,label)=>'<button type="button" data-x="ride-'+id+'" aria-pressed="'+(id===map)+'">'+label+'</button>';
 const g={...worn,map,night,luggage:worn.luggage||0,view85:prefs.camera,chase:prefs.chase,rideSpeed:20,bike:selected,enemyBike:0,skin:worn.skin||0,enemySkin:3,enemyWeapon:0,enemyPaint:0,phase:'garage',garage75:2.52,worldTime:0,t:0,
  px:0,ex:1,me:160,them:160,turn:1,ammo:3,crates:3,enemyCrates:3,pc:0,ec:0,pAim:.77,eAim:0,ps:0,es:0,recoil:0,eRecoil:0,pFall:0,eFall:0,zoom:0};
 const choose=(n,selected)=>'<button type="button" data-model="'+n+'" aria-pressed="'+(n===selected)+'" style="--paint:'+bikes75[n][2]+'"><small>'+bikes75[n][0]+'</small><b>'+bikes75[n][1]+'</b></button>';
 const opts=(name,txt,choices,selected)=>'<label><span>'+txt+'</span><select name="'+name+'" aria-label="'+txt+'">'+choices.map((s,i)=>'<option value="'+i+'"'+(i===selected?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const accessory=opts('luggage',t('Çanta','Luggage'),[t('Yok','None'),t('Yan çantalar','Panniers'),t('Arka çanta','Top case'),t('Tam set','Full set')],g.luggage);
 const cam=opts('view',t('Kamera','Camera'),['360°',...[1,2,3].map(m=>cameraLabel(m,t))],prefs.camera);
 const mode=opts('style',t('Mod','Mode'),[t('Düello','Duel'),t('Kovalamaca','Pursuit')],prefs.chase);
 body.innerHTML='<div class="garage75"><div class="route75"><div>'+link(46,t('Toroslar','Taurus'))+link(56,t('Dolomitler','Dolomites'))+'</div><button type="button" data-x="tour">'+t('Tüm arenalar','All arenas')+'</button></div>'+
 '<div class="track75"><button type="button" class="crewGate95" data-x="crew95"><b>2v2</b><span>'+t('Sürücü + Artçı','Driver + Gunner')+'</span><i>›</i></button><div class="rideCanvas75" role="img" aria-label="'+t('Motosiklet önizlemesi. Döndürmek için sürükle.','Motorcycle preview. Drag to rotate.')+'" tabindex="0"></div>'+
 '<div class="name75">'+svg+'<span><small></small><strong></strong></span></div><div class="drag75">360°　'+t('Sürükle','Drag')+'</div></div>'+
 '<div class="setup85">'+mode+cam+accessory+'</div>'+
 '<div class="bikes75">'+bikes75.map((b,n)=>choose(n,selected)).join('')+'</div>'+
 '<div class="tourActions65"><button type="button" data-x="night75" class="xp-cta" aria-pressed="'+!!night+'">'+(night?t('☾ Gece','☾ Night'):t('☀ Gündüz','☀ Day'))+'</button><button type="button" data-x="train" class="xp-cta">'+t('Bota karşı','Vs bot')+'</button><button type="button" data-x="friend" class="xp-cta">'+t('Arkadaşınla oyna','Play with a friend')+'</button><button type="button" data-x="quick" class="xp-cta gold">'+t('Hızlı eşleşme','Quick match')+'</button></div></div>';
 const q=s=>body.querySelector(s),target=q('.rideCanvas75'),track=q('.track75');
 const {arena,release}=acquire(target);
 let alive=true,frame=0,last=-Infinity,dirty=true,paused=false,angle=2.52,drag=null;
 const still=matchMedia('(prefers-reduced-motion: reduce)'),start=performance.now();
 arena.setQuality(Math.min(deviceVideo().quality,2));
 function label(){
  q('.drag75').textContent=g.view85?cameraLabel(g.view85,t):'360°　'+t('Sürükle','Drag');
  track.classList.toggle('onboard85',g.view85!==0);
  q('.name75 small').textContent=bikes75[g.bike][0]+'   /   0'+(g.bike+1);
  q('.name75 strong').textContent=bikes75[g.bike][1];
  for(const el of body.querySelectorAll('[data-model]')){
   const active=Number(el.dataset.model)===g.bike;
   el.setAttribute('aria-pressed',String(active));
   if(active){
    const parent=el.parentElement;
    parent.scrollLeft=el.offsetLeft-parent.offsetLeft-(parent.clientWidth-el.offsetWidth)/2;
   }
  }
  track.style.backgroundImage='url('+skyline(g.map)+')';
  track.classList.toggle('afterdark',!!g.night);
  dirty=true;
 }
 q('.setup85').onchange=e=>{
  const name=e.target.name,n=Number(e.target.value);
  if(name==='luggage'){g.luggage=n;hub.configureLuggage(n)}
  if(name==='style')g.chase=prefs.chase=n;
  if(name==='view')g.view85=prefs.camera=n;
  saveRide(prefs);label();
 };
 function orbit(){
  if(!g.view85)return;
  q('[name=view]').value=0;g.view85=prefs.camera=0;saveRide(prefs);label();
 }
 q('.bikes75').onclick=e=>{
  const b=e.target.closest('[data-model]');if(!b)return;
  g.bike=Number(b.dataset.model);hub.configureBike(g.bike);label();
 };
 function size(){
  if(!alive||!target.clientWidth||!target.clientHeight)return;
  arena.resize(target.clientWidth,target.clientHeight);dirty=true;
 }
 const observer=new ResizeObserver(size);observer.observe(target);
 target.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  orbit();drag={x:e.clientX,id:e.pointerId,a:g.garage75};paused=true;
  target.setPointerCapture(e.pointerId);
 };
 target.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  angle=drag.a+(drag.x-e.clientX)*5/target.clientWidth;dirty=true;
 };
 target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
 target.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();orbit();paused=true;angle=g.garage75+(e.key==='ArrowRight'?1:-1)*.29;dirty=true;
 };
 function paint(now){
  if(!alive)return;
  frame=requestAnimationFrame(paint);
  if(document.hidden||!target.clientWidth||(!dirty&&(still.matches||now-last<(arena.fallback?67:33))))return;
  last=now;dirty=false;
  const time=still.matches?0:(now-start)/1000;
  g.t=time;g.worldTime=1.36+time*(g.view85?1:.68);g.roadTime=g.worldTime;
  g.garage75=angle+(paused||still.matches?0:.32*Math.sin(time*.65));
  arena.render(g,0);
 }
 label();size();arena.reset(g);paint(start);
 return ()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();release()};
}
