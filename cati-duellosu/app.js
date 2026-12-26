import {framePacer,frameStats} from './pacing87.js';
import {roadClock,rideOptions,runLine,autoPass,rideDisplay,saveRide} from './race85.js';
import {skyLayer} from './atmosphere.js';
import {salute55,faces,lines} from './studio55.js';
import {hitRegion} from './action45.js';
import {tuneGun,windShift} from './ballistics.js';
import {deviceVideo} from './video.js';
import {createOptics} from './optics.js';
import {createReplay,recordHighlight} from './replay.js';
import {worldMotion} from './vehicles.js';
import {floodlights,nightScope} from './night.js';
import {createOps} from './operations.js';
import {createImpacts} from './impacts.js';
import {createHub} from './hub.js';
import {arenas,weapons,kit,skyline,hitResult,skillFlags,nextDash,supplyBox,hazardX,hazardHeight,fracture,detonation,arenaEvent,arenaMissing,ridesBike,headCenter} from './rules.js';
import {createArena, DIST,WALL} from './roofs.js';
import {enableSound,sound} from './audio.js';
import {Duel, savedSeat} from './duel.js';
import {remember125,findMatch,ping89} from './match86.js';
import {makeLobby} from './lobby.js';
import {Vector3} from './three.module.js';

import {t as tr} from './i18n.js';
import {createSocial} from './social.js';
import {powerBar,mist} from './powers.js';

const $=s=>document.querySelector(s), clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const lerp=(a,b,t)=>a+(b-a)*t, tau=Math.PI*2;
const stage=$('#stage'),overlay=$('#overlay'),home=$('#home'),tools=$('#tools'),pad=$('#view');
const fx=$('#events'),ctx=fx.getContext('2d'),bg=$('#bg'),result=$('#result'),callout=$('#callout');
let sequence75=0,stagedMap=null,video=deviceVideo(),hq,workshop,opening=false;
const optsBeep=()=>{enableSound(audible);sound('button')};
async function showWorkshop(back){
 if(opening)return;
 opening=true;
 try{
  if(!workshop){
   const {createWorkshop}=await import('./workshop.js');
   workshop=createWorkshop({loadout:()=>hub.loadout(),save:gear=>hub.configureGear(gear),beep:optsBeep});
  }
  workshop.open(back);
 }catch(e){console.error(e);loadFailed()}finally{opening=false}
}
function loadFailed(){
 const el=$('#upgradeError');el.hidden=false;el.textContent=tr('Yüklenemedi. Yenileyip tekrar dene.','Could not load. Refresh and try again.');
 setTimeout(()=>el.hidden=true,4000);
}
function acquire105(target){
 if(!arena)arena=createArena(pad);
 target.replaceChildren(arena.canvas);
 return {arena,release(){pad.replaceChildren(arena.canvas)}};
}
async function showHQ(section,code){
 if(opening)return;
 opening=true;
 try{
  if(section==='crew'){
   const {openCrew95}=await import('./crew95.js');
   const map=params35.get('gs')==='dolomites'?56:46;
   openCrew95({hub,map,night:hub.loadout().night||0,invite:code,acquire:acquire105,beep:optsBeep,back:()=>showHQ('garage',map)});
   return;
  }
  if(!hq){
   const {createExpedition}=await import('./expedition.js');
   hq=createExpedition({hub,beep:optsBeep,workshop:showWorkshop,acquire:acquire105,classic:(map,friend,searchBack)=>{
    if(searchBack)return quickDuel({map,back:searchBack});
    stagedMap=map;
    if(friend)openOnline();else start();
   }});
  }
  hq.open(section,code);
 }catch(e){console.error(e);loadFailed()}finally{opening=false}
}
$('#gs65 strong').textContent=tr('TOROSLAR · BMW GS','TAURUS · BMW GS');
$('#gs65').onclick=()=>{optsBeep();showHQ('garage',46)};
$('#expedition').onclick=()=>{optsBeep();showHQ()};
const keys=new Set(),impacts=createImpacts();
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
const coverKind=round=>round===2?'blast':round===1?'pierce':'block';
function coverFx(point,kind,far){
 impacts.hit(point,kind,far);
 if(kind==='blast'||kind==='crate')g.detonated={...point,kind,time:g.t};
 if(kind!=='crate')sound(kind==='blast'?'blast':'break',point.x/6);
 if(!lowMotion.matches&&(kind==='blast'||kind==='crate'))
  g.shake=Math.max(g.shake,(far?.062:.14)*(kind==='crate'?1.13:1));
}
const boxPoint=(far,sign)=>({x:far?-hazardX(-sign,g.mounts):hazardX(sign,g.mounts),y:hazardHeight(g.map),z:(far?-DIST+WALL:-WALL)+.17});
let net=null, mag=1;
const clock=$('#clock'),connection=$('#connection'), note=$('#onlineNote'), panorama=$('#panorama');
const runback=document.createElement('button');
runback.type='button';runback.id='runback107';runback.hidden=true;
$('#resume').insertAdjacentElement?.('beforebegin',runback);
const redraw135=document.createElement('button');
redraw135.type='button';redraw135.id='redraw135';redraw135.hidden=true;
$('#resume').insertAdjacentElement?.('beforebegin',redraw135);
redraw135.onclick=()=>{
 if(redraw135.hidden||!net?.state?.shuffle||net.state.status!=='finished')return;
 optsBeep();net.again(true);onlineResult();
};
runback.onclick=()=>{
 if(runback.hidden||runback.disabled||!net||net.state.status!=='finished')return;
 optsBeep();net.again(!!net.state.redraw);onlineResult();
};
const lobby=makeLobby({create:createRoom,join:joinRoom,cancel:closeLobby,back:closeLobby,begin:()=>{enableSound(audible);sound('button')}});
const hub=createHub({workshop:showWorkshop,
 enter:({code,token,found})=>enterRoom('sync',code,token,!!found),
 beep:()=>{enableSound(audible);sound('button')}
});
const social=createSocial({quick:({mode,party})=>quickDuel({mode,party,back:()=>social.open('team')}),enter:({code,token})=>enterRoom('sync',code,token),
 account:()=>hub.account(),loadout:()=>hub.loadout(),beep:()=>{enableSound(audible);sound('button')}});
$('#social').onclick=()=>{clearControls();enableSound(audible);sound('button');social.open()};
const raceHUD=rideDisplay(document,tr);
raceHUD.button.onclick=()=>{
 if(!g?.chase||!isDefense()||modal||watching())return;
 g.view85=((g.view85||0)+1)%4;
 saveRide({...rideOptions(),camera:g.view85});
 raceHUD.view(g);
};
const replay=createReplay(),optics=createOptics(),optic=$('#optic');
function updateOptic(){
 optic.hidden=!g?.night;
 if(!optic.hidden){
  optic.textContent=g.thermal?tr('TERMAL','THERMAL'):tr('GECE GÖRÜŞÜ','NIGHT VISION');
  optic.setAttribute('aria-pressed',String(!!g.thermal));
 }
}
optic.onclick=()=>{if(g?.night){g.thermal=!g.thermal;updateOptic();sound('button')}};
createOps({hub,quick:quickDuel,bot:()=>start(),online:()=>openOnline(),beep:()=>{enableSound(audible);sound('button')}});
const watching=()=>!!(net?.spectator||net?.bench);
const showPowers=powerBar(useSkill);
const mirror=bits=>((bits&1)<<1)|((bits&2)>>1);
const gameTime=()=>net?net.now():g.t*1000;
function useSkill(name){
 if(ridesBike(g?.map)&&(name==='decoy'||name==='repair'))return;
 if(!g||modal||watching()||net?.pending||g.ammo<=0)return;
 const now=gameTime(),p=g.powers;
 if(g.phase!==(name==='focus'?'aim':'incoming')||p.ready>now||(p.mask&skillFlags[name]))return;
 buffered=null;
 if(net){net.skill(name);return}
 if(name==='repair'){
  if(!g.broken)return;
  impacts.clearSide(false);arena.rebuild(false);g.broken=false;sound('rebuild');
 }else if(name==='dash'){g.px=g.targetX=nextDash(g.px);g.rolledAt=gameTime();clearControls();sound('scope')}
 else if(name==='decoy'){p.fake=nextDash(g.px);p.decoy=now+4900;sound('decoy')}
 else if(name==='smoke'){p.smoke=now+2700;sound('decoy')}
 else {p.focus=now+5300;sound('scope')}
 if(name==='repair')p.repairs=(p.repairs||0)+1;
 if(name!=='repair'||g.role!==1||p.repairs>=2)p.mask|=skillFlags[name];
 p.ready=now+600;p.turn=g.turn;
 if(g.lock&&['smoke','decoy'].includes(name))g.lock.x=botTarget();
}
function botTarget(){
 const p=g.powers,now=gameTime();
 return (p.decoy>now?p.fake:p.smoke>now?nextDash(g.px):g.px)+g.offset;
}
function powersFrame(dt){
 const now=gameTime(),def=isDefense(),p=g.powers,enemy=g.enemyPowers;
 showPowers(g,def,watching(),now,!net?.pending&&!net?.state.next,net?!!net.state.broken[net.seat].length:g.broken);
 const focused=p.focus>now&&p.turn===g.turn&&!def;
 mag=lerp(mag,g.baseMag*(focused?(g.role?1.47:1.78):1),1-Math.exp(-12*dt));
 g.decoy=enemy.turn===g.turn&&enemy.decoy>now?-enemy.fake:null;
 g.fog=(def?p:enemy).turn===g.turn?((def?p:enemy).smoke||0)-now:0;
}
function hazardText(){
 return g.map===10?tr('YÜK DÜŞTÜ','CARGO DROPPED'):[7,8,11,12,13,14,19,20,24,25].includes(g.map)?tr('YAKIT PATLADI','FUEL BLAST'):tr('SANDIK PATLADI','CRATE BLAST');
}
function blastBox(far,bit){
 g.outage=gameTime()+4800;
 if(far)g.enemyCrates|=bit;else{g.crates|=bit;g.broken=true}
 for(const x of ((far?mirror(g.mounts):g.mounts)&bit?[.60,1.72]:[2.92,4.04])){
  const b=arena.blockAt(far,(bit===1?-1:1)*x,.235);
  if(b)arena.impact(b,true,'crate');
 }
 const origin=boxPoint(far,bit===1?-1:1);
 if(!far)g.tracePoint=origin;
 coverFx(origin,'crate',far);
 fxText(hazardText(),'#ffda36');
}
// Matchmaking is useful prep time. Construct one resource per idle period,
// and let reset() complete anything not reached before a fast human match.
let preflight=0;
function warmDuel(gear,valid,solo=false){
 const token=++preflight;
 const style=gear.map>=18?6+(gear.map-18)%6:gear.map%12;
 const other=solo?kit({skin:gear.skin===style&&style?(style+1)%12:style,weapon:0,paint:2}):
   kit({...gear,tag:undefined,weapon:1,skin:(gear.skin+4)%12,bike:((gear.bike||0)+3)%5,role:1});
 const opts=deviceVideo();
 const schedule=fn=>window.requestIdleCallback?window.requestIdleCallback(fn,{timeout:250}):requestAnimationFrame(fn);
 const art=skyline(gear.map);
 if(panorama.getAttribute('src')!==art)panorama.src=art;
 panorama.decode?.().catch(()=>{});
 const steps=[
  ()=>{if(!arena)arena=createArena(pad);arena.setQuality?.(opts.quality,opts.fps)},
  ()=>arena.prepareMap?.(gear.map),
  ()=>arena.prepareRide?.({...gear,enemyBike:solo?((gear.bike||0)+2)%5:other.bike}),
  ()=>arena.preparePlayer?.({...gear,name:gear.tag||faces[gear.skin]}),
  ()=>arena.warmOpponent?.({...other,name:faces[other.skin]}),
  ()=>arena.warmShaders?.()
 ];
 function prepare(){
  if(g||document.hidden||!valid()||preflight!==token)return;
  steps.shift()();
  if(steps.length)schedule(prepare);
 }
 schedule(prepare);
}
function quickDuel({mode='classic',map,back,party,again,shuffle}={}){
 if(net||g)return;
 clearControls();stagedMap=null;optsBeep();
 const current=hub.loadout();
 // Only explicit editor layouts stay fixed. The home button always
 // uses the world pool, even when the player's saved ride is a GS.
 if(shuffle===undefined)shuffle=map?.layout?null:mode==='classic'&&ridesBike(map?.map)?'gs':'world';
 const gear=kit({...current,...map,chase:shuffle==='gs'?map?.chase:0});
 if(shuffle){delete gear.layout;delete gear.boxes;delete gear.mounts}
 const label=mode==='pair'?tr('Ekip · 2v2','Party · 2v2'):mode==='team'?tr('Takım 2v2','Team 2v2'):gear.chase?tr('Kovalamaca','Pursuit'):tr('Düello','Duel');
 let searching=true;
 findMatch({mode,shuffle,key:hub.identity?.(),party,again,name:hub.player(),loadout:gear,title:shuffle?label:label+' · '+tr(arenas[gear.map]),
  onPreview:map=>warmDuel({...gear,map},()=>searching||!!net&&!g),
  onCancel:()=>{searching=false;back?.()},onMatch:({code,token})=>{
   searching=false;enterRoom('sync',code,token,true);
  }});
 if(!shuffle)warmDuel(gear,()=>searching);
}
function openOnline(code=''){
 enableSound(audible);sound('button');clearControls();lobby.open(code);
}
function closeLobby(){stagedMap=null;net?.stop();net=null;lobby.close();sound('button')}
function createRoom(){return enterRoom('create')}
function joinRoom(code){return enterRoom('join',code)}
function enterRoom(op,code,token,quick=false){
 if(quick)lobby.busy(tr('Maç başlıyor…','Match starting…'),true);
 else lobby.busy(op==='create'?'Oda kuruluyor…':op==='join'?'Odaya katılıyorsun…':'Odaya dönüyorsun…');
 net=new Duel(sendView,receiveRoom,message=>{
  net=null;homeMenu();lobby.error(message);
 });
 // The queue has already allocated this seat. Closing the connecting
 // dialog must release it even if our first state reply has not arrived.
 if(quick){net.code=code;net.token=token}
 return net.connect(op,code,token,op==='create'&&stagedMap?kit({...hub.loadout(),...stagedMap}):hub.loadout());
}
function homeMenu(){
 stagedMap=null;arena?.primeTeam?.();
 cancelAnimationFrame(raf);net?.stop();net=null;g=null;stage.hidden=true;home.hidden=false;
 dialog('');$('#quick86').focus({preventScroll:true});
}
$('#quick86').onclick=()=>quickDuel();
$('#online').onclick=()=>openOnline();

let arena,g=null,drag=null,buffered=null,modal='',w=0,h=0,size,radius,mx=0,my=0,raf,frameTime=0;
let touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0, audible=true;
try {audible=localStorage.getItem('duel_audio')!=='off'}catch{}
const heroHead=new Vector3(), maxHealth=160, headDamage=weapons[0].head, bodyDamage=weapons[0].body;
const setIcon=(id,icon,label)=>{ $(id+' use').setAttribute('href','#ico-'+icon);$(id).setAttribute('aria-label',label); };
function soundIcon(){ setIcon('#sound',audible?'sound':'mute',audible?'Sesi kapat':'Sesi aç'); }
soundIcon();
$('#sound').onclick=()=>{
 audible=!audible;enableSound(audible);soundIcon();sound('button');
 try{localStorage.setItem('duel_audio',audible?'on':'off')}catch{}
};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
 enableSound(audible);sound('button');
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('#full').hidden=true}
};
document.addEventListener('fullscreenchange',()=>setIcon('#full',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Tam ekrandan çık':'Tam ekran'));
function clearControls(){
 keys.clear();buffered=null;
 if(drag&&pad.hasPointerCapture?.(drag.id))pad.releasePointerCapture(drag.id);
 drag=null;
}
function dialog(kind){
 if(!kind&&modal==='pause'&&g&&!net)g.readyAt=performance.now()+g.cool*1000;
 if(!kind&&modal==='pause'&&g?.showIntro&&!net)g.introClock=performance.now()-1000*g.age;
 modal=kind;overlay.hidden=!kind;clearControls();
 const paused=kind==='pause', help=kind==='help', won=kind==='win', finished=won||kind==='lose';
 replay.offer(finished?g:null,arena,panorama,won);
 tools.hidden=!!g&&!paused||help;$('#how').hidden=!!g;
 home.inert=!!kind;stage.inert=!!kind;
 runback.hidden=redraw135.hidden=true;note.hidden=true;$('#resume').disabled=false;$('#resume').hidden=false;
 if(!kind){if(g)run();return}
 cancelAnimationFrame(raf);
 $('#exit span').textContent='ANA MENÜ';$('#help').hidden=!help;$('#stats').hidden=!finished;
 $('#exit').hidden=help;$('#close').hidden=finished;
 $('#title').textContent=help?'NASIL OYNANIR?':paused?'DURAKLATILDI':won?'KAZANDIN!':'KAYBETTİN';
 $('#resume span').textContent=help?'ANLADIM':paused?'DEVAM ET':'TEKRAR OYNA';
 $('#aimtext').textContent=touch?tr('Nişan almak için sürükle, ateş etmek için bırak. Her atıştan sonra hemen tekrar sürükleyebilirsin. Dürbünün altındaki yay dolunca silah hazır.','Drag to aim and release to fire. Start aiming again right after each shot. The arc at the bottom of the scope fills when your weapon is ready.'):'Fareyle nişan alıp tıkla. Klavyede yön tuşlarıyla nişan al, boşluk tuşuyla ateş et.';
 $('#movetext').textContent=(touch?'Sağa veya sola sürükle. ':'A / D veya yön tuşlarını kullan. ')+'Kırmızı lazeri takip et ve atıştan önce kaç.';
 if(finished){
  const reward=net?.spectator?0:hub.earn(won,net?net.code+'-'+g.match:null,g.shots,g.heads);
  $('#stats').innerHTML='<b>'+g.round+'. tur</b> &nbsp; · &nbsp; '+g.hits+' / '+g.shots+' isabet &nbsp; · &nbsp; '+g.heads+' kafa vuruşu'+(reward?'<div class="prize">+'+reward+' altın · +'+hub.xp()+' XP</div>':'')+optics.summary(g);
 }
 if(net){
  note.hidden=false;
  if(paused){
   $('#title').textContent='ÇEVRİM İÇİ MAÇ';
   $('#exit span').textContent='MAÇTAN AYRIL';
   const place=net.state.shuffle?tr(arenas[g.map])+' · ':'';
   note.textContent=place+(net.spectator?tr('Maçı izliyorsun.','Watching the match.'):tr('Maç devam ediyor. Ayrılırsan rakibin kazanır.'));
   run();
  }else if(finished)onlineResult();
 }
 if(!$('#resume').hidden)$('#resume').focus({preventScroll:true});else $('#exit').focus({preventScroll:true});
}
function pause(){if(!g||modal||g.phase==='end')return;sound('button');dialog('pause')}
$('#pause').onclick=pause;
$('#how').onclick=()=>{enableSound(audible);sound('button');dialog('help')};
$('#close').onclick=()=>{sound('button');dialog('')};
$('#resume').onclick=()=>{
 enableSound(audible);sound('button');
 if(modal==='pause'||modal==='help')dialog('');
 else if(net&&['ranked','cup'].includes(net.state.mode)){
  const page=net.state.mode==='cup'?'cup':'ranked';
  homeMenu();if(page==='cup')hub.afterCup();else hub.open(page);
 }
 else if(net?.state?.party&&net.partner){
  const party=net.partner;
  homeMenu();quickDuel({mode:'pair',party,again:true,back:()=>social.open('team')});
 }
 else if(net?.state?.quick){
  const {mode,map,night,chase,layout,boxes,mounts,shuffle}=net.state;
  homeMenu();quickDuel({mode,shuffle,map:{map,night,chase,layout,boxes,mounts}});
 }
 else if(net){net.again();onlineResult()}
 else start();
};
$('#exit').onclick=()=>{sound('button');homeMenu()};
$('#play').onclick=start;
function resize(){
 if(!arena)return;
 w=stage.clientWidth||innerWidth;h=stage.clientHeight||innerHeight;size=Math.min(w,h);radius=size*(w<h?.368:.351);mag=(g?.online&&w<h)?1.96:(w<h?1.50:1.32);mag*=tuneGun(weapons[g?.weapon||0],g?.gear).zoom;if(g){g.baseMag=mag;g.ratio=devicePixelRatio}
 const r=Math.min(devicePixelRatio||1.0,[1,1.35,2,2.5,2.5][video.quality]);
 const fw=Math.round(w*r),fh=Math.round(h*r);
 if(fx.width!==fw)fx.width=fw;
 if(fx.height!==fh)fx.height=fh;
 ctx.setTransform(r,0,0,r,0,0);
 mx=w/2;my=h/2;clearControls();arena.resize(w,h);
 if(g&&modal)draw(0);
}
// Browser toolbars may deliver a burst of intermediate viewport sizes.
let resizeFrame=0;
window.addEventListener('resize',()=>{
 if(!arena||resizeFrame)return;
 resizeFrame=requestAnimationFrame(()=>{
  resizeFrame=0;
  if(g&&(w!==(stage.clientWidth||innerWidth)||h!==(stage.clientHeight||innerHeight)||g.ratio!==devicePixelRatio))resize();
 });
});
document.addEventListener('visibilitychange',()=>{
 if(!net){if(document.hidden)pause();return}
 clearControls();if(!document.hidden)enableSound(audible);
});
window.addEventListener('blur',()=>{clearControls();if(!net)pause()});
function start(){
 ++preflight;
 watchCam95.hidden=!net?.spectator;watchCam95.textContent=tr('Kamera','Camera');
 wave65.hidden=quip65.hidden=true;
 replay.close();
 cancelAnimationFrame(raf);enableSound(audible);sound('button');
 if(!arena)arena=createArena(pad);
 video=deviceVideo();arena.setQuality?.(video.quality,video.fps);
 const s=net?.state, ours=net?kit(s.loadouts?.[net.seat]):kit({...hub.loadout(),...stagedMap}), rival=s?.loadouts?.[1-net?.seat];
 const botStyle=ours.map>=18?6+(ours.map-18)%6:ours.map%12;
 const theirs=kit(rival||{skin:ours.skin===botStyle&&botStyle?(botStyle+1)%12:botStyle,weapon:0,paint:2});
 const map=s?.map??ours.map, art=skyline(map);
 if(s?.shuffle&&s.match>1&&!net.spectator)remember125(map);
 stage.classList.remove('enter55');$('#intro55').hidden=true;
 stage.classList.remove('directed');$('#sequence').hidden=true;
 if(panorama.getAttribute('src')!==art)panorama.src=art;
 bg.style.backgroundImage='url('+art+')';
 home.hidden=true;stage.hidden=false;tools.hidden=true;overlay.hidden=true;modal='';stage.inert=false;clearControls();
 const layout=s?s.layout:ours.layout,boxes=s?s.boxes:ours.boxes;
 const missing=arenaMissing(map,boxes);
 g={...ours,map,bike:ours.bike||0,luggage:ours.luggage||0,enemyLuggage:net?theirs.luggage||0:1,
   chase:ridesBike(map)&&(s?s.chase:ours.chase)?1:0,seat85:net?.seat||0,view85:rideOptions().camera,enemyBike:net?theirs.bike||0:((ours.bike||0)+2)%5,
   variant:s?Math.floor(s.began/1000)%3:sequence75++%3,showIntro:false,intro:0,pMood:0,eMood:0,
   look:ours.look||0,enemyLook:theirs.look||0,name:ours.tag||faces[ours.skin],enemyName:theirs.tag||faces[theirs.skin],layout,boxes,mounts:(s?s.mounts:ours.mounts)||0,collapse:s?.collapse||0,collapseAge:0,pRoll:0,eRoll:0,pChute:0,eChute:0,enemyGear:theirs.gear||0,role:ours.role||0,night:s?(s.night??s.loadouts?.[0]?.night??0):ours.night,thermal:false,outage:s?.outage||0,powers:{mask:0},enemyPowers:{mask:0},broken:false,crates:s?.crates?.[net?.seat]??missing,
   enemyCrates:mirror(s?.crates?.[1-net?.seat]??missing),decoy:null,turn:0,enemyWeapon:theirs.weapon,enemySkin:theirs.skin,enemyPaint:theirs.paint,used:0,special:0,online:!!net,px:0,ex:1.04,pc:0,ec:0,ps:0,es:0,pAim:0,eAim:0,pFall:0,eFall:0,t:0,zoom:0,
   recoil:0,eRecoil:0,shake:0,me:maxHealth,them:maxHealth,shots:0,hits:0,heads:0,round:1,ammo:3,phase:'intro',age:0,
   cool:0,readyAt:0,feedback:0,flash:0,injured:0,marker:0,enemyClock:0,burst:null,targetX:0,sweep:0,lock:null,trace:0};
 $('#videoRate').hidden=!video.show;$('#arenaEvent').hidden=true;
 g.began=s?.began||0;raceHUD.view(null);g.chutes=[0,0];g.gun=tuneGun(weapons[g.weapon],g.gear);
 updateOptic();impacts.reset();arena.reset(g);resize();result.textContent='';callout.textContent='';
 clock.hidden=!net;connection.hidden=true;
 let badge=$('#latency');
 if(!badge){badge=document.createElement('span');badge.id='latency';$('#hud').append(badge)}
 badge.hidden=!net;
 $('#you .teamtext b').textContent=tr('SEN','YOU');
 $('#rival .teamtext b').textContent=net?(rival?.name||tr('RAKİP','RIVAL')):faces[theirs.skin];
 setIcon('#pause',net?'settings':'pause',net?'Maç menüsü':'Duraklat');
 $('#turn').hidden=false;$('#foot').hidden=false;
 if(!net){setPhase('intro');g.introClock=performance.now();run()}
}
const isDefense=()=>['hide','incoming','recover','return'].includes(g.phase);
// A bolt or an outstanding request locks firing, never the start of a drag.
const canAim=()=>g&&!watching()&&!modal&&g.phase==='aim'&&g.ammo>0&&(!net||
 (net.state.status==='playing'&&net.state.shooter===net.seat&&!net.state.next&&net.now()<net.state.deadline));
function recovery(){
 // The rendering timestep is clamped, but physical time between taps isn't.
 g.cool=Math.max(0,g.readyAt-performance.now())/1000;
 return g.cool;
}
function cycleBolt(ms){
 g.readyAt=Math.max(g.readyAt,performance.now()+ms);
 recovery();
}
const canShoot=()=>canAim()&&recovery()===0&&(!net||(!net.pending&&!net.stale));
const lateWindow=120;
function releaseAim(isTouch){
 if(canShoot()){shoot();return}
 // Keep one deliberate release just before ready. Never replay a tap from
 // the recoil or from an old turn, even when a late reply unblocks input.
 if(!isTouch||!canAim()||recovery()*1000>lateWindow)return;
 if(net&&(net.pending?.op==='fire'&&g.ammo===1||net.stale))return;
 buffered={x:mx,y:my,turn:g.turn,until:performance.now()+lateWindow+40};
}
function flushInput(){
 recovery();
 if(!buffered)return;
 const q=buffered;
 if(!canAim()||drag||q.turn!==g.turn||performance.now()>q.until){buffered=null;return}
 if(canShoot()){
  buffered=null;snapAim(q.x,q.y);shoot();
 }
}
function chooseRound(round){
 if(!g||watching()||g.phase!=='aim'||(g.used&round)||!g.ammo||net?.pending)return;
 buffered=null;g.special=round===g.special?0:round;sound('button');refresh();
}
$('#pierce').onclick=()=>chooseRound(1);
$('#blast').onclick=()=>chooseRound(2);
// A skipped flyover or a new turn can leave the scope closed for a frame.
// Draw the green cue from the same firing gate as pointer-up and keyboard.
function aimCue(){
 if(!g||g.phase==='end'||isDefense()||watching())return;
 const done=!g.ammo||g.phase==='out'||(net&&net.state.next);
 const status=done?'done':g.phase!=='aim'?'prep':canShoot()?'active':g.cool>0?'reload':'wait';
 const id=status+(touch?'T':'M');
 if(g.cueId===id)return;
 g.cueId=id;
 const mode=$('#mode'),hint=$('#hint'),active=status==='active';
 mode.style.color=active?'#6ffbe7':'#ffda81';
 mode.textContent=active?tr('ATIŞ SIRASI SENDE'):status==='prep'?tr('HAZIRLAN'):status==='reload'?tr('DOLDURULUYOR','RELOADING'):done?tr('TUR DEĞİŞİYOR','SWITCHING TURNS'):tr('BEKLE','WAIT');
 hint.textContent=active?(touch?tr('Nişan alıp bırak veya hedefe dokun'):tr('Nişan al ve tıkla')):
  status==='prep'?tr('Dürbün açılıyor','Opening scope'):status==='reload'?tr('Nişan almaya devam et','Keep aiming'):
  done?tr('Atışlar tamamlandı','Shots complete'):tr('Sunucu yanıtı bekleniyor','Waiting for server');
}
function refresh(){
 const d=isDefense();
 powersFrame(0);
 for(const [id,b] of [['#pierce',1],['#blast',2]]){
  $(id).disabled=!!(g.used&b);
  $(id).setAttribute('aria-pressed',String(g.special===b));
 }
 $('#round').textContent=g.round+'. TUR';
 g.cueId=null;
 $('#myhp').textContent=g.me;$('#theirhp').textContent=g.them;
 $('#you .hp i').style.width=100*g.me/maxHealth+'%';$('#rival .hp i').style.width=100*g.them/maxHealth+'%';
 $('#ammo').classList.toggle('hostile',d);
 $('#ammo').querySelectorAll('i').forEach((i,j)=>i.classList.toggle('spent',j>=g.ammo));
 if(watching()){
  $('#mode').textContent=net.spectator?tr('İZLEYİCİ','SPECTATOR'):tr('YEDEK','ON BENCH');
  $('#hint').textContent=net.spectator?tr('Maçı canlı izliyorsun','Watching live'):tr('Hedefi işaretlemek için dokun','Tap to mark a target');
  pad.style.cursor='default';return;
 }
 pad.style.cursor=d?'ew-resize':'none';
 if(!d)return aimCue();
 $('#mode').textContent=g.phase==='hide'?(ridesBike(g.map)?tr('YÖN DEĞİŞTİR'):'SİPERE GEÇ'):'RAKİP ATIŞTA';
 $('#mode').style.color='#ff9177';
 $('#hint').textContent=ridesBike(g.map)?(touch?tr('Yön değiştirmek için yana sürükle','Drag sideways to change lanes'):tr('A / D ile şerit değiştir','Change lanes with A / D')):(touch?'Lazerden kaçmak için yana sürükle':'A / D veya ← → ile siper değiştir');
}
function setPhase(p){
 const defending=isDefense();g.phase=p;g.age=0;if(!defending||!isDefense())clearControls();callout.textContent='';g.lock=null;
 if(p==='intro'){g.turn++;g.ammo=3;g.ex=1.08*(g.round%2?1:-1);g.ec=0;g.enemyClock=0;mx=w*.5;my=h*.5;g.zoom=0;sound('reload')}
 if(p==='aim'){g.zoom=1;sound('scope')}
 if(p==='hide'){g.turn++;g.ammo=3;g.lastTick=0;g.targetX=g.px;g.sweep=0}
 if(p==='incoming'){
  g.sweepX=g.px+(Math.random()>.5?-1:1)*1.46;
  g.sweepY=1.48;g.offset=(Math.random()-.5)*.30;
  g.targetY=headCenter(g.map)-(g.ammo===2?.35:0);
 }
 if(p==='end'){
  intro55(-1);
  if(!lowMotion.matches&&g.lastImpact&&(!net||net.state.reason==='hp')){
   g.cine={...g.lastImpact,p:0};
   g.zoom=g.marker=g.injured=g.stun=g.trace=g.shake=g.feedback=g.flash=0;g.burst=null;
   g.celebration=salute55(g.cine.mine?g.skin:g.enemySkin,g.map);
   g.victory=0;
   $('#sequence').hidden=false;$('#victor45').textContent='';$('#skip45').textContent=tr('Atla »','Skip »');
   stage.classList.add('directed');
  }
  optic.hidden=true;$('#special').hidden=true;$('#foot').hidden=true;$('#turn').hidden=true}
 else{$('#foot').hidden=false;$('#turn').hidden=false;refresh()}
}
function fxText(message,color){
 g.feedback=.79;result.textContent=message;result.style.color=color;
}
function spark(point,kind){
 g.burst={point,kind,time:0,particles:Array.from({length:14},()=>({a:Math.random()*tau,v:Math.random()*1.55+.4,l:Math.random()*.38+.1}))};
}
function snapAim(x,y){
 // The optical axis, the lens and the shot always share a screen coordinate.
 mx=clamp(x,13,w-13);my=clamp(y,15,h-15);
}
function shoot(){
 if(!canShoot())return;
 buffered=null;
 if(net){
  const point=arena.toPlane(mx,my,-DIST);
  if(net.fire({x:point.x,y:point.y},g.seenVersion,g.special,g.frame)){
   cycleBolt(g.gun.bolt+50);aimCue();g.flash=.085;g.recoil=g.gun.recoil;g.shake=.044;g.marker=0;sound('shot');
  }
  return;
 }
 const shot=arena.toPlane(mx,my,-DIST+.02),hitCover=arena.toPlane(mx,my,-DIST+WALL+.17);
 const shift=windShift(g.map,g.turn,g.gear);shot.x+=shift;hitCover.x+=shift*.933;
 const box=supplyBox(hitCover.x,hitCover.y,g.enemyCrates,g.map,mirror(g.mounts)),b=box?null:arena.blockAt(true,hitCover.x,hitCover.y);
 const head=arena.foe.root.getObjectByName('head').getWorldPosition(heroHead);
 const headShot=((shot.x-head.x)/.263)**2+((shot.y-head.y)/.291)**2<1.08;
 const body=Math.abs(shot.x-g.ex)<(shot.y>.48?.355:.335)&&shot.y>.035&&shot.y<=head.y-.155;
 const round=g.special,blast=detonation(box,b,round,g.role,g.enemyCrates,g.ex,mirror(g.mounts));
 const hit=box?{kind:'crate',damage:0}:hitResult(g.weapon,round,b,headShot,body,g.gear);
 const damage=hit.damage||blast.damage,kind=hit.damage||!damage?hit.kind:'blast';
 optics.shot(g,kind,damage,shot.x);
 g.used|=round;g.special=0;
 g.recoil=g.gun.recoil;g.shake=.044;g.ammo--;g.shots++;cycleBolt(g.gun.bolt+10);g.flash=.085;g.marker=0;
 sound('shot');
 if(b){
  for(const part of fracture(b,round,g.map,g.role)){
   const side=arena.blockAt(true,2.32*part.panel+.6*part.i,.47*(part.j+.5));
   if(side)arena.impact(side,true,coverKind(round));
  }
  coverFx(hitCover,coverKind(round),true);
 }
 for(const bit of [1,2])if(blast.mask&bit)blastBox(true,bit);
 g.pMood=damage?1:-1;if(kind==='miss'){
  g.eSmile=1;
  if(Math.abs(shot.x-g.ex)<.96)g.otherWhiz={d:Math.sign(g.ex-shot.x)||1,at:g.t};
 }
 if(kind==='blast'){shot.x=g.ex;shot.y=1.05}
 if(damage){
  g.them=Math.max(0,g.them-damage);g.hits++;
  if(kind==='head')g.heads++;
  g.eHitSide=shot.x>g.ex?-1:1;g.eRegion=hitRegion(g,shot,true,kind);
  recordHighlight(g,{x:shot.x,y:shot.y,z:-DIST,kind,damage,mine:true,region:g.eRegion,glass:b?.material==='glass'});
  if(!g.them)cinema(shot,kind,damage,b?.material==='glass');
  else {g.marker=.42;g.stun=.32;hitEffect(shot,kind,damage)}
  }else if(blast.mask){if(blast.mask===3)fxText(tr('ZİNCİRLEME PATLAMA','CHAIN BLAST'),'#ffda36')}else if(b){
  fxText(round===2?'SİPER DAĞILDI':'SİPER KIRILDI','#ffdd52');
 }else{
  sound('miss');spark(shot,'miss');fxText('ISKA','#fff');
 }
 refresh();
 if(!g.them)setPhase('end');
 else if(g.ammo===0){g.pLoad=g.t;setPhase('out')}
}
function hitEffect(point,kind,damage){
 spark(point,'hit');sound(kind==='head'?'head':'hit');
 fxText((kind==='head'?'KAFA VURUŞU':kind==='blast'?tr('PATLAMA','BLAST'):'GÖVDE')+'  −'+damage,kind==='head'?'#ffcb21':'#fff');
}
function cinema(point,kind,damage,glass=false){
 g.lastImpact={x:point.x,y:point.y,z:-DIST,kind,damage,mine:true,glass,region:g.eRegion};
 if(lowMotion.matches)hitEffect(point,kind,damage);
}
function showScore(won){
 if(!g||g.phase!=='end'||g.scored)return;
 g.scored=true;
 $('#sequence').hidden=true;stage.classList.remove('directed');
 const outcome=won?'win':'lose';sound(outcome);dialog(outcome);
}
function skipFilm(){
 if(g?.cine&&g.phase==='end'&&!modal){
  g.cine.p=1;g[g.cine.mine?'eFall':'pFall']=1;
  showScore(net?g.won:g.me>0);
 }
}
$('#skip45').onclick=skipFilm;
function finishFrame(won,fall=true){
 const c=g.cine;
 if(c){
  c.p=clamp(g.age/2.72,0,1);
  if(c.p>=.46&&!c.hit){
   c.hit=true;
   if(c.mine)hitEffect(c,c.kind,c.damage);else sound('hit');
   g.shake=.08;
   if(c.kind==='blast')g.detonated={...c,time:g.t};
  }
  g[c.mine?'eFall':'pFall']=clamp((c.p-.46)/.54,0,1);
  g.victory=clamp((g.age-2.76)/1.94,0,1);
  if(g.victory){
   const label=$('#victor45');
   if(!label.textContent){
    const side=won?tr('Zafer','Victory'):tr('Rakip kazandı','Rival wins');
    label.textContent=watching()?tr('Maç sonu','Match over'):side;
   }
   if(won)g.pc=g.pAim=0;else g.ec=g.eAim=0;
  }
 }else if(fall){
  if(won)g.eFall=clamp(g.age/1.34,0,1);else g.pFall=clamp(g.age/1.34,0,1);
 }
 if(!g.landed&&Math.max(g.eFall,g.pFall)>.54-.11*(won?g.ec:g.pc)){
  g.landed=true;sound('drop',(won?g.ex:g.px)/6);
 }
 if(g.age>(c?4.76:1.52))showScore(won);
}
function enemyShot(){
 const {x,y}=g.lock;
 const z=-WALL-.175;
 const bx=lerp(x,g.ex,-z/DIST),by=lerp(y,1.39,-z/DIST);
 const box=supplyBox(bx,by,g.crates,g.map,g.mounts),b=arena.blockAt(false,bx,by);
 g.ammo--;if(!g.ammo)g.eLoad=g.t;g.eRecoil=1;g.shake=.12;g.trace=.22;
 g.eMood=-1;g.tracePoint={x,y,z:0};
 sound('enemy');
 if(box){
  const {damage}=detonation(box,null,0,0,g.crates,g.px,g.mounts);
  blastBox(false,box);
  if(damage){g.me=Math.max(0,g.me-damage);g.injured=.48;const hit={x:g.px,y:1,z:0,kind:'blast',damage,mine:false};recordHighlight(g,hit);if(!g.me)g.lastImpact=hit}
 }else if(b){
  g.broken=true;
  for(const part of fracture(b,0,g.map,0)){
   const side=arena.blockAt(false,2.32*part.panel+.6*part.i,.47*(part.j+.5));
   if(side)arena.impact(side);
  }
  g.tracePoint={x:bx,y:by,z:-WALL+.17};
  coverFx(g.tracePoint,'block',false);fxText('SİPER KIRILDI','#ffda36');
 }else if(Math.abs(x-g.px)<.375){
  const head=y>headCenter(g.map)-.16&&Math.abs(x-g.px)<.27,damage=head?headDamage:bodyDamage;
  g.me=Math.max(0,g.me-damage);g.injured=.48;
  g.pHitSide=g.tracePoint.x>g.px?1:-1;g.pRegion=hitRegion(g,g.tracePoint,false,head?'head':'body');
  const hit={region:g.pRegion,x:g.tracePoint.x,y:g.tracePoint.y,z:0,kind:head?'head':'body',damage,mine:false};
  recordHighlight(g,hit);if(!g.me)g.lastImpact=hit;
  spark(g.tracePoint,'hit');fxText('İSABET  −'+damage,'#ff664f');sound('hit');
 }else{
  g.pSmile=1;
  if(Math.abs(x-g.px)<.96)g.whiz={d:Math.sign(x-g.px)||1,at:g.t};
  g.tracePoint={x,y:.03,z:.44};
  spark(g.tracePoint,'miss');fxText('RAKİP ISKALADI','#66ffde');sound('miss');
 }
 refresh();setPhase(!g.me?'end':g.ammo?'recover':'return');
}
const eventButton=$('#arenaEvent');
eventButton.onclick=()=>{
 if(!g||g.map!==15||watching()||modal||g.phase==='end'||gameTime()<g.began)return;
 if(net){net.skill('chute');return}
 if(!g.chutes[0]){g.chutes[0]=gameTime()||1;sound('scope')}
};
function updateArena(){
 const now=gameTime(),elapsed=Math.max(0,now-g.began);
 const events=arenaEvent(g.map,elapsed);
 const anim=stamp=>stamp?clamp((now-stamp)/560,0,1):0;
 g.pRoll=anim(net?g.powers.dashAt:g.rolledAt);
 g.eRoll=anim(g.enemyPowers.dashAt);
 if(g.phase==='end'){eventButton.hidden=true;return}
 if(g.map===17){
  const prev=g.collapse;
  g.collapse=net?net.state.collapse||0:events.collapse;
  g.collapseAge=events.collapseAge;
  if(prev!==g.collapse){
   sound('blast');if(!lowMotion.matches)g.shake=.115;
   if(g.collapse===4)g.crates=g.enemyCrates=3;
  }
  eventButton.hidden=g.collapse===4;eventButton.disabled=true;
  const left=Math.max(0,Math.ceil((10000*(g.collapse+1)-elapsed)/1000));
  if(g.eventCount!==left){g.eventCount=left;eventButton.textContent=tr('ÇÖKÜŞ','COLLAPSE')+' · '+left+' s'}
  g.px=clamp(g.px,-events.limit,events.limit);
  g.targetX=clamp(g.targetX,-events.limit,events.limit);
  g.ex=clamp(g.ex,-events.limit,events.limit);
 }else if(g.map===15){
  const seats=net?net.state.chutes:g.chutes,me=net?.seat??0;
  if(!net){
   if(elapsed>10800&&!seats[1])seats[1]=now;
   if(elapsed>=16000&&!seats[0]){
    seats[0]=now;g.me=Math.max(1,g.me-45);g.injured=.48;
    sound('hit');refresh();
   }
  }
  g.pChute=anim(seats?.[me]);g.eChute=anim(seats?.[1-me]);
  eventButton.hidden=!!seats?.[me]||watching();eventButton.disabled=now<g.began||!!net?.pending;
  const left=Math.ceil(Math.max(0,16000-elapsed)/1000);
  if(g.eventCount!==left){g.eventCount=left;eventButton.textContent=tr('PARAŞÜTÜ AÇ','DEPLOY CHUTE')+' · '+left+' s'}
 }
}
// The first camera pass, then two portraits, all inside server prep time.
// Local playback can be longer without giving an online player extra aim time.
function intro55(progress){
 const active=video.intro&&!lowMotion.matches&&g.turn===1&&!g.skipped&&progress>=0&&progress<1&&g.phase!=='end';
 const split=net?.state?.status==='playing'?.305:.366;
 const local=clamp((progress-split)/(1-split),0,1);
 const side=progress<split?-1:local<.5?0:1;
 if(active&&(!g.showIntro||g.introSide!==side)){
  g.introSide=side;
  const skin=side?g.enemySkin:g.skin,location=side===-1;
  $('#intro55 strong').textContent=location?tr(arenas[g.map]):faces[skin];
  $('#intro55 em').textContent=location?'':('“'+lines[skin]+'”');
  $('#intro55 small').textContent=location?(net?.state?.shuffle?tr('RASTGELE','RANDOM'):'SCOPE RIVALS')+'   /   '+String(g.map+1).padStart(2,'0'):side?tr('RAKİP','RIVAL'):tr('SEN','YOU');
  $('#intro55 aside').classList.toggle('fly65',location);
  $('#skipIntro55').textContent=tr('Atla »','Skip »');
 }
 g.showFly=active&&side===-1;
 g.fly=g.showFly?clamp(progress/split,0,1):0;
 g.intro=active?local:0;
 if(active!==g.showIntro){
  g.showIntro=active;stage.classList.toggle('enter55',active);
  $('#intro55').hidden=!active;
 }
}
const wave65=$('#gesture65'),quip65=$('#quip65'),watchCam95=$('#watchCam95');
watchCam95.onclick=()=>{
 if(!g||!net?.spectator)return;
 const choices=[0,5,3,4,6],next=choices[(choices.indexOf(g.director95||0)+1)%choices.length];
 g.director95=next;
 watchCam95.textContent=['TV',null,null,tr('Atıcı','Shooter'),tr('Rakip','Rival'),'TV • LIVE',tr('Kask','Helmet')][next];
};
wave65.title=tr('Karakter hareketi gönder','Send signature move');
wave65.setAttribute('aria-label',wave65.title);
function signal65(mine,at){
 const slot=mine?'pWave':'eWave';
 if((g[slot]||0)>=at)return;
 g[slot]=at;
 const skin=mine?g.skin:g.enemySkin;
 $('#quip65 strong').textContent=faces[skin];
 $('#quip65 span').textContent=lines[skin];
 quip65.hidden=false;g.sayUntil=at+2050;
}
wave65.onclick=()=>{
 if(watching()||!g||g.showIntro||modal||g.phase==='end'||wave65.disabled)return;
 if(net){
  // Ride on the next ordinary input packet. Don't occupy the pending shot slot.
  g.waveRequest=net.now()+1000;net.wake();
 }else{
  signal65(true,gameTime());g.answerAt=gameTime()+2410;
 }
};
function gestureFrame(){
 const now=gameTime();
 if(g.phase==='end'){watchCam95.hidden=true;wave65.hidden=quip65.hidden=true;g.pGesture=g.eGesture=0;return}
 const hide=g.showIntro||watching()||g.phase==='intro';
 const disabled=now<(g.waveRequest||0)||!!g.pWave&&now<g.pWave+7500;
 if(wave65.hidden!==hide)wave65.hidden=hide;
 if(wave65.disabled!==disabled)wave65.disabled=disabled;
 if(!net&&g.answerAt&&now>=g.answerAt){
  g.answerAt=0;signal65(false,now);
 }
 if(!quip65.hidden&&g.sayUntil<=now)quip65.hidden=true;
 const progress=t=>!t||lowMotion.matches||now-t>1720?0:clamp((now-t)/1720,0,1);
 g.pGesture=progress(g.pWave);g.eGesture=progress(g.eWave);
}
function skipIntro(){
 if(!g?.showIntro||modal)return;
 g.skipped=true;intro55(-1);
 if(!net){g.age=1.48;g.introClock=null}
}
$('#skipIntro55').onclick=skipIntro;
function drive(dt){
 g.pSmile=Math.max(0,(g.pSmile||0)-dt);g.eSmile=Math.max(0,(g.eSmile||0)-dt);
 g.pMood*=Math.exp(-2.36*dt);g.eMood*=Math.exp(-2.36*dt);
 g.t+=dt;g.age+=dt;impacts.step(dt);updateArena();
 for(let k of ['feedback','marker','trace','flash','injured','stun'])g[k]=Math.max(0,(g[k]||0)-dt);
 if(g.burst&&(g.burst.time+=dt)>.6)g.burst=null;
 g.shake*=Math.exp(-11*dt);g.recoil*=Math.exp(-10*dt);g.eRecoil*=Math.exp(-9*dt);
 if(!g.feedback&&result.textContent)result.textContent='';
 const horizontal=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 const vertical=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
 const oldX=g.px,oldE=g.ex,limit=g.map===17?arenaEvent(17,gameTime()-g.began).limit:net?4.85:5.1;
 if(g.chase&&!watching()){
  const t=Math.max(0,gameTime()-g.began)*.001;
  if(isDefense())autoPass(g,t,limit,!!horizontal||!!drag||gameTime()<(g.manual85||0));
  else g.roadSample=undefined;
  if(!net&&g.sprintAt==null&&(g.turn>=3||Math.min(g.me,g.them)<=80))g.sprintAt=t;
 }
 if(isDefense()&&!watching()){
  if(horizontal){g.targetX=clamp(g.px+horizontal*dt*(g.role===3?5.55:4.5),-limit,limit)}
  g.targetX=clamp(g.targetX,-limit,limit);g.px+=clamp(g.targetX-g.px,-dt*(g.role===3?7.2:5.9),dt*(g.role===3?7.2:5.9));
 }
 const sway=1-Math.exp(-10*dt);
 if(g.phase!=='end'){
 g.pc=lerp(g.pc,isDefense()?1:0,sway);
 g.pAim=lerp(g.pAim,isDefense()?0:1,sway);
 g.eAim=lerp(g.eAim,isDefense()?1:0,sway);
 }
 if(net)liveFrame(dt,horizontal,vertical,sway);
 else switch(g.phase){
 case 'intro':{
  const opening=g.turn===1&&!g.skipped&&video.intro&&!lowMotion.matches?4.6:0;
  // Avoid stretching the introduction on devices using software rasterization.
  if(g.turn===1&&g.introClock!=null&&!modal)g.age=Math.max(g.age,Math.min(opening+1.48,(performance.now()-g.introClock)*.001));
  intro55(opening?g.age/opening:-1);
  g.zoom=ease((g.age-opening-.68)/.78);
  if(g.age>=opening+1.48)setPhase('aim');
  break;
 }
 case 'aim':{
  g.enemyClock+=dt;
  if(horizontal||vertical)snapAim(mx+horizontal*dt*size*.48,my+vertical*dt*size*.48);
  const t=g.enemyClock;
  // The rival alternates between an exposed firing lane and a short crouch.
  const dir=g.round%2?1:-1;
  const goal=g.chase?runLine(roadClock(g,g.t).time,-1):clamp(dir*(1.94*Math.cos(t*.94-.9)+.36*Math.sin(t*2.47)),-limit,limit);
  if(!g.stun){
   g.ex+=clamp(goal-g.ex,-dt*2.34,dt*2.34);
   g.ec=lerp(g.ec,(t%4.55>2.82&&t%4.55<4.15)?1:0,sway);
  }
  break}
 case 'out':
  g.zoom=1-ease((g.age-.52)/.62);
  if(g.age>=1.15)setPhase('hide');
  break;
 case 'hide':{
  g.zoom=0;
  g.ec=lerp(g.ec,0,sway);
  const remaining=Math.max(1,3-Math.floor(g.age));
  if(remaining!==g.lastTick){g.lastTick=remaining;sound('tick');callout.textContent=(ridesBike(g.map)?tr('YÖN DEĞİŞTİR'):'SİPER AL')+'  ·  '+remaining;}
  if(g.age>=3)setPhase('incoming');
  break}
 case 'incoming':{
  const timing=Math.max(.72,1.15-g.round*.055),delay=Math.max(.44,.68-g.round*.03);
  if(!g.lock){
   let k=ease(g.age/timing);
   g.sweepX=lerp(g.sweepX,botTarget(),(1-Math.exp(-(2+8*k)*dt)));
   g.sweepY=lerp(1.42,g.targetY,k);
   if(g.age>=timing){
    g.lock={x:botTarget(),y:g.targetY};
    sound('danger');
    $('#hint').textContent=touch?'Hemen yana kay!':'Kaç!   A / D   veya   ← →';
   }
  }
  if(g.age>=timing+delay)enemyShot();
  break}
 case 'recover':
  if(g.age>.61)setPhase('incoming');break;
 case 'return':
  if(g.age>1.03){g.round++;setPhase('intro')}
  break;
 case 'end':
  finishFrame(g.me>0);
  break;
 }
 gestureFrame();powersFrame(dt);aimCue();
 const prevP=g.ps,prevE=g.es;
 g.ps=lerp(g.ps,clamp((g.px-oldX)/dt/4,-1,1),sway);
 g.es=lerp(g.es,clamp((g.ex-oldE)/dt/2,-1,1),sway);
 const stop=(a,b,v)=>clamp((v||0)*Math.exp(-7*dt)+(Math.abs(b)<Math.abs(a)?a-b:0)*1.65,-1,1);
 g.pStop=stop(prevP,g.ps,g.pStop);g.eStop=stop(-prevE,-g.es,g.eStop);
}
function draw(dt){
 if(net?.spectator&&g.director95)g.zoom=0;
 const drift=optics.step(g,dt,size,canAim());
 if(drift.x||drift.y)snapAim(mx+drift.x,my+drift.y);
 g.worldTime=(g.map===34||g.map>=36?Math.max(0,gameTime()-g.began):gameTime())/1000;
 if(ridesBike(g.map)){
  const road=roadClock(g,g.worldTime);
  g.rideSpeed=road.speed;g.boost85=road.boost;g.roadTime=road.time;
  const accel=(v,k)=>clamp((v||0)*1.16-Math.abs(k||0)*.8,-1,1);
  g.pAccel=accel(g.ps,g.pStop);g.eAccel=accel(g.es,g.eStop);
 }
 raceHUD.view(g);
 const motion=worldMotion(g.map,g.roadTime??g.worldTime);
 g.bank=lowMotion.matches?0:motion.bank;
 g.sway=lowMotion.matches?0:motion.sway||0;
 g.quake=lowMotion.matches?0:motion.quake||0;
 skyLayer(g,bg,lowMotion.matches);
 g.skyY=clamp(-.13+.04*g.zoom+(lowMotion.matches?0:motion.rise*.038),-.132,.135);
 g.tunnel=motion.tunnel;
 arena.render(g,dt);
 bg.style.transform='rotate('+(-g.bank)+'rad) scale('+(1.42+.2*g.zoom)+') translate('+(-1.1*g.px-1.7*g.sway)+'%,'+g.skyY*100+'%)';
 bg.style.filter=motion.tunnel?'brightness('+(1-.81*motion.tunnel)+')':'';
 ctx.clearRect(0,0,w,h);
 if(g.night)floodlights(ctx,w,h,g,gameTime(),lowMotion.matches);
 if(!g.cine)impacts.draw(ctx,arena,size);
 if(g.zoom>.7&&!g.cine)scope(ease((g.zoom-.7)/.30));
 if(g.fog>0&&!g.cine)mist(ctx,w,h,(2700-g.fog)/1000,g.fog/1000,isDefense());
 if(!g.cine)optics.weather(ctx,g,w,h,mx,my);
 atmospherePass();
 if((g.phase==='incoming'&&(!net||net.state.aim))||g.trace)laser();
 if(g.burst)burst(g.burst);
 const flag=net?.state?.marker;
 if(flag&&flag.turn===g.turn&&net.now()-flag.at<2300&&!g.cine){
  const p=arena.screen(flag.x,flag.y,-DIST);
  if(g.zoom>.9&&Math.hypot(p.x-mx,p.y-my)<radius/mag){p.x=mx+(p.x-mx)*mag;p.y=my+(p.y-my)*mag}
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.PI/4);ctx.strokeStyle='#5fffe5';ctx.lineWidth=3;
  ctx.strokeRect(-10,-10,20,20);ctx.restore();
 }
 if(g.marker){
  ctx.save();ctx.translate(mx,my);ctx.globalAlpha=clamp(g.marker*6,0,1);
  for(let k=0;k<4;k++){
   line(7,7,16,16,'#67251d',5);line(7,7,16,16,'#ffea50',3);ctx.rotate(Math.PI/2);
  }
  ctx.restore();
 }
 if(g.flash){ctx.fillStyle='rgba(255,229,148,'+(g.flash*4)+')';ctx.fillRect(0,0,w,h)}
 if(g.injured){
  const v=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.58);
  v.addColorStop(0,'#ff3a1100');v.addColorStop(1,'rgba(255,36,8,'+g.injured*1.8+')');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
 }
 result.style.opacity=Math.min(1,g.feedback*6);
 result.style.translate='0 '+((g.feedback-.79)*24)+'px';
}
function atmospherePass(){
 if(lowMotion.matches)return;
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 const glow=(x,y,r,color,p)=>{
  ctx.globalAlpha=clamp(p,0,1);
  const l=ctx.createRadialGradient(x,y,.03*r,x,y,r);
  l.addColorStop(0,color);l.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=l;ctx.fillRect(x-r,y-r,2*r,2*r);
 };
 const age=g.t-g.detonated?.time;
 if(age>=0&&age<.71&&!g.cine){
  const d=g.detonated,at=arena.screen(d.x,d.y,d.z);
  glow(at.x,at.y,size*(.17+.17*age),'#ff7c1a',.76-age);
 }
 if(!g.cine&&g.phase==='incoming'&&g.eAim>.45){
  const at=arena.foe.muzzle.getWorldPosition(heroHead);
  const {x,y}=arena.screen(at.x,at.y,at.z);
  const v=g.trace?1:Math.pow(.5+.5*Math.sin(g.t*7.92),6)*.75;
  glow(x,y,21,'#ffca6a',v);
  line(x-22,y,x+22,y,'#fff7c2',1.1);
 }
 const u=(g.t-g.whiz?.at)/.22;
 if(u>=0&&u<1&&!g.cine){
  const d=g.whiz.d,x=w*(.5+d*(.13+u*.58));
  glow(x,h*.52,size*.098,'#ffcc77',1-u);
  line(x,h*.52,x-d*.18*w,h*.495,'#ffda99',2);
 }
 if(g.cine){
  const p=g.cine.p;
  if(p<.455)glow(.5*w,.52*h,size*.14,'#ff7549',.16);
  else if(p<.5)glow(w*.5,h*.5,size*.64,'#ffe5bd',(.5-p)*8);
  if(g.age>2.61&&g.age<2.93){
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.sin(Math.PI*(g.age-2.61)/.32);
   ctx.fillStyle='#030915';ctx.fillRect(0,0,w,h);
  }
 }
 ctx.restore();
}
function line(x,y,a,b,c,width){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();
}
function circle(x,y,r,c,b=1,fill=false){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.lineWidth=b;ctx.strokeStyle=c;ctx.fillStyle=c;if(fill)ctx.fill();else ctx.stroke();
}
// Batch the 96 fixed graduation marks into two strokes. The dynamic
// reticle, moving outer ring and magnified image keep the same centre.
let tickRadius=-1,scaleLines;
function drawScale(r){
 if(tickRadius!==r){
  tickRadius=r;
  scaleLines=[[],[]];
  for(let i=0;i<96;i++){
   const a=i*tau/96,x=Math.sin(a)*r,y=-Math.cos(a)*r;
   const inner=.972-(i%8===0?.048:i%4===0?.027:.014);
   scaleLines[i%8?0:1].push(.972*x,.972*y,inner*x,inner*y);
  }
 }
 for(let i=0;i<2;i++){
  const pts=scaleLines[i];
  ctx.strokeStyle=i?'#f3faffc7':'#071c339e';ctx.lineWidth=i?2.6:1;
  ctx.beginPath();
  for(let k=0;k<pts.length;k+=4){ctx.moveTo(pts[k],pts[k+1]);ctx.lineTo(pts[k+2],pts[k+3])}
  ctx.stroke();
 }
}
function scope(alpha){
 const x=mx,y=my,r=radius;
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);
 // Keep both the optical mask and the HUD markings concentric with the reticle.
 const top=arena.screen(g.ex,2.14-.67*g.ec,-DIST);
 const dx=top.x-x,dy=top.y-y-5,inside=Math.hypot(dx,dy)*mag<r*.94;
 function mark(a,b){
  if(!g.them||g.phase==='end'||g.decoy!=null||g.fog>0)return;
  b+=Math.sin(g.t*4)*2;
  for(let [c,l] of [['#482d30',6],['#ff6341',3.6]]){
   line(a-9,b-5,a,b+1,c,l);line(a,b+1,a+9,b-5,c,l)
  }
 }
 const tint=ctx.createRadialGradient(0,0,r*.96,0,0,r*2.3);
 tint.addColorStop(0,'#0615265c');tint.addColorStop(1,'#06132cba');
 ctx.fillStyle=tint;ctx.fillRect(-x,-y,w,h);
 ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.clip();
 // Reuse the 3D render with a magnified view. No second geometry pass.
 ctx.fillStyle='#72caff';ctx.fillRect(-r,-r,r*2,r*2);
 if(panorama.complete&&panorama.naturalWidth){
  const sc=Math.max(w/panorama.naturalWidth,h/panorama.naturalHeight),k=1.42+.2*g.zoom;
  const bw=panorama.naturalWidth*sc*k,bh=panorama.naturalHeight*sc*k;
  ctx.save();ctx.translate((w*.5-x)*mag,(h*.5-y)*mag);ctx.rotate(-g.bank);
  ctx.drawImage(panorama,(-bw*.5-.011*g.px*w*k)*mag,(-bh*.5+g.skyY*h*k)*mag,bw*mag,bh*mag);
  ctx.restore();
  if(g.tunnel){ctx.fillStyle='rgba(6,11,37,'+g.tunnel*.78+')';ctx.fillRect(-r,-r,r*2,r*2)}
 }
 // Copy only the visible lens rectangle, in render-buffer coordinates.
 const raw=arena.canvas,rx=raw.width/w,ry=raw.height/h,span=r/mag;
 ctx.drawImage(raw,(x-span)*rx,(y-span)*ry,span*2*rx,span*2*ry,-r,-r,2*r,2*r);
 if(g.night)nightScope(ctx,g,r,arena,x,y,mag);
 impacts.draw(ctx,arena,size,x,y,mag);
 optics.lens(ctx,g,r,x,y,w,h);
 const rim=ctx.createRadialGradient(0,0,r*.6,0,0,r);
 rim.addColorStop(0,'#09263f00');rim.addColorStop(.88,'#0a203d26');rim.addColorStop(1,'#061528a1');
 ctx.fillStyle=rim;ctx.fillRect(-r,-r,r*2,r*2);
 if(inside)mark(dx*mag,dy*mag);
 if(!optics.reticle(ctx,g,r))for(let j=0;j<4;j++){
  line(0,6,0,r*2,'#f2fbff97',2.6);line(0,6,0,r*2,'#081a28',1.3);
  line(0,r*.57,0,r*2,'#071927',4);
  for(let k=1;k<7;k++){let v=k*r*.082,l=k%2?3:5;line(-l,v,l,v,'#0e1c25',1.4)}
  ctx.rotate(Math.PI/2);
 }
 drawScale(r);
 circle(0,0,3.7,'#fff',1,true);circle(0,0,2.5,'#fb3025',1,true);ctx.restore();
 circle(0,0,r,'#041226',Math.max(7,r*.028));circle(0,0,r*.98,'#bdecffac',1.8);circle(0,0,r*1.023,'#4b6b80cc',2);
 if(canAim()&&(g.cool>0||net?.pending||buffered)){
  // A thin arc along the scope rim keeps the aim point clear during cycling.
  const wait=Math.min(1,g.cool*1000/(g.gun.bolt+(net?50:10)));
  const sweep=Math.PI*.49,begin=Math.PI/2+sweep/2;
  ctx.lineCap='round';
  for(const [progress,color,width] of [[1,'#04162fe0',8],[Math.max(.02,1-wait),buffered?'#fff5be':wait>.15?'#ffca3b':'#73ffe1',4]]){
   ctx.beginPath();ctx.arc(0,0,r*.936,begin,begin-sweep*progress,true);
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
 }
 if(!inside){
  const k=Math.max(1,(r+13)/(Math.hypot(dx,dy)||1));
  mark(clamp(dx*k,13-x,w-13-x),clamp(dy*k,15-y,h-15-y));
 }
 ctx.restore();
}
function laser(){
 let a=arena.foe.muzzle.getWorldPosition(heroHead),p=arena.screen(a.x,a.y,a.z);
 let goal=g.trace?g.tracePoint:g.lock||{x:g.sweepX,y:g.sweepY};
 let dest=arena.screen(goal.x,goal.y,goal.z||0);
 const {x,y}=dest;
 ctx.save();
 if(g.trace)ctx.globalAlpha=g.trace/.22;
 const c=g.trace?'#ffda52':'#ff2626',q=g.lock?1.6:1;
 line(p.x,p.y,x,y,g.trace?'#ff88398a':'#fa18184a',7*q);line(p.x,p.y,x,y,c,1.7*q);
 circle(p.x,p.y,3.6,c,1,true);
 const r=size*.041+Math.sin(g.t*16)*2;
 ctx.translate(x,y);
 circle(0,0,r,c,2.5);circle(0,0,r+2,'#fff8',1);
 for(let i=0;i<4;i++){line(0,r-5,0,r+6,c,3);ctx.rotate(tau/4)}
 circle(0,0,4,'white',1,true);circle(0,0,2.5,c,1,true);
 ctx.restore();
}
function burst(b){
 const p=arena.screen(b.point.x,b.point.y,b.point.z),t=b.time;
 if(g.zoom>.9&&Math.hypot(p.x-mx,p.y-my)<radius/mag){p.x=mx+(p.x-mx)*mag;p.y=my+(p.y-my)*mag}
 ctx.save();ctx.translate(p.x,p.y);
 ctx.globalCompositeOperation='lighter';
 for(let s of b.particles){
  if(t>s.l)continue;
  ctx.globalAlpha=(1-t/s.l)*.89;
  let v=size*.205*t*s.v;let dx=Math.cos(s.a)*v,dy=Math.sin(s.a)*v;
  line(dx,dy+100*t*t,dx*1.56,dy*1.56+100*t*t,b.kind==='miss'?'#cceaff':'#ffbb27',2.8);
 }
 ctx.restore();
}
function run(){
 cancelAnimationFrame(raf);frameTime=performance.now();
 let lastCount=frameTime,frames=0;
 const ready=framePacer(video.fps), meter=frameStats(video.fps);
 function frame(now){
  if(!g||(modal&&!(net&&modal==='pause')))return;
  if(!ready(now)){raf=requestAnimationFrame(frame);return}
  if(video.show&&!document.hidden)meter.tick(now-frameTime);
  if(video.show&&++frames&&now-lastCount>=650){
    const {p95,hitches}=meter.sample(),lost=net&&net.sent?Math.round(100*net.missed/net.sent):0;
    $('#videoRate').textContent=Math.round(frames*1000/(now-lastCount))+' FPS · P95 '+p95+' ms · '+tr('Takılma ','Hitches ')+hitches+
     (net?' · '+tr('Yanıtsız ','Missed ')+lost+'%'+(net.link.timeouts?' · '+tr('Tekrar ','Retries ')+net.link.timeouts:''):'');lastCount=now;frames=0;
  }
  const dt=clamp((now-frameTime)*.001,.001,.065);frameTime=now;
  flushInput();drive(dt);draw(dt);
  if(!modal||(net&&modal==='pause'))raf=requestAnimationFrame(frame);
 }
 raf=requestAnimationFrame(frame);
}
pad.oncontextmenu=e=>e.preventDefault();
pad.addEventListener('pointerdown',e=>{
 if(g&&net?.bench&&!net.spectator&&!modal&&g.phase!=='end'){
  const mark=arena.toPlane(e.clientX,e.clientY,-DIST);
  g.signal={x:mark.x,y:mark.y};g.signalUntil=net.now()+580;
  net.wake();return;
 }
 if(!g||modal||watching()||drag||e.button!==0)return;
 if(!canAim()&&!isDefense())return;
 buffered=null;touch=e.pointerType==='touch';
 if(e.cancelable)e.preventDefault();
 try{pad.setPointerCapture(e.pointerId)}catch{return}
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,ax:mx,ay:my,px:g.px,def:isDefense(),touch,moved:false};
 if(!touch&&!drag.def)snapAim(e.clientX,e.clientY);
 if(drag.def)g.targetX=g.px;
});
function movePointer(d,e){
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(Math.hypot(dx,dy)>4)d.moved=true;
 if(d.def){g.manual85=gameTime()+640;g.targetX=clamp(d.px+dx*9.6/size,-5.1,5.1);return}
 if(d.touch){if(d.moved)snapAim(d.ax+dx*1.07*optics.sensitivity(),d.ay+dy*1.07*optics.sensitivity())}
 else snapAim(e.clientX,e.clientY);
}
pad.addEventListener('pointermove',e=>{
 if(!g||modal||watching())return;
 if(!drag){
  if(e.pointerType==='mouse'&&g.phase==='aim'&&!buffered)snapAim(e.clientX,e.clientY);
  return;
 }
 if(drag.id===e.pointerId)movePointer(drag,e);
});
pad.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(!g||modal||watching())return;
 // Mobile browsers can coalesce the final move into pointerup.
 movePointer(d,e);
 if(!d.def&&canAim()){
  if(d.touch&&!d.moved){
   const dx=e.clientX-mx,dy=e.clientY-my;
   if(Math.hypot(dx,dy)<radius*.975)snapAim(mx+dx/mag,my+dy/mag);
   else if(Math.abs(e.clientY-h/2)<size*.45)snapAim(e.clientX,e.clientY);
  }
  releaseAim(d.touch);
 }else if(d.def&&isDefense()&&!d.moved)g.targetX=clamp(g.px+(e.clientX>w*.5?1:-1)*1.5,-5.1,5.1);
});
function abortPointer(e){if(drag?.id===e.pointerId)drag=null}
pad.addEventListener('pointercancel',abortPointer);
pad.addEventListener('lostpointercapture',abortPointer);
document.addEventListener('keydown',e=>{
 if(g?.showIntro&&!modal&&!e.repeat&&['Escape','Space'].includes(e.code)){e.preventDefault();skipIntro();return}
 if(g?.cine&&!modal&&!e.repeat&&['Escape','Space'].includes(e.code)){e.preventDefault();skipFilm();return}
 if(e.code==='Escape'||e.code==='KeyP'){
  if(modal==='pause'||modal==='help')dialog('');
  else pause();return;
 }
 if(!g||modal||watching())return;
 if(e.code==='KeyC'&&g.chase&&!e.repeat&&isDefense()){raceHUD.button.onclick();return}
 if(e.code==='Digit1'||e.code==='Digit2'){if(!e.repeat)chooseRound(e.code==='Digit1'?1:2);return}
 if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
  e.preventDefault();buffered=null;keys.add(e.code);if(e.code==='Space'&&!e.repeat)shoot();
 }
});
document.addEventListener('keyup',e=>keys.delete(e.code));

// Online states are expressed from the player's own roof. The opposite roof is
// mirrored around the centre of the arena, including its destructible columns.
function sendView(s){
 if(!g||!net||net.spectator||g.match!==s.match||s.next||g.turn!==s.turn||g.phase==='end'||modal)return {};
 if(net.bench)return g.signalUntil>net.now()?{mark:g.signal}:{};
 const gesture=g.waveRequest>net.now()?{gesture:1}:{};
 if(s.shooter!==net.seat)return {...gesture,x:Math.round(g.px*1000)/1000};
 if(g.phase!=='aim'||(g.cool>.45&&!drag))return gesture;
 const point=arena.toPlane(mx,my,-DIST);
 return {...gesture,aim:{x:Math.round(point.x*1000)/1000,y:Math.round(point.y*1000)/1000}};
}
function onlineResult(){
 const s=net.state;
 if(!s)return;
 if(net.spectator){
  $('#title').textContent=tr('MAÇ BİTTİ','MATCH OVER');
  $('#resume').hidden=true;$('#stats').hidden=true;
  note.textContent=(s.loadouts?.[s.winner]?.name||(['A','B'][s.winner]))+tr(' kazandı.',' wins.');
  return;
 }
 if(s.mode==='ranked'||s.mode==='cup'){
  const cup=s.mode==='cup';
  $('#resume').hidden=false;$('#resume').disabled=false;
  $('#resume span').textContent=cup?'TURNUVAYA DÖN':'YENİ RAKİP';
  note.textContent=cup?'Sonuç turnuva tablosuna işlendi.':s.practice?tr('Bot maçı lig puanını etkilemedi.','Bot match · Rating unchanged.'):'Lig puanın güncellendi.';
  return;
 }
 const score=s.series?tr('Seri','Series')+' '+s.series[net.seat]+' – '+s.series[1-net.seat]+' · ':'';
 if(s.quick){
  $('#resume').hidden=false;$('#resume').disabled=false;
  $('#resume span').textContent=s.party?tr('EKİPLE DEVAM','STAY TOGETHER'):tr('YENİ RAKİP','NEW OPPONENT');
  const present=s.status==='finished'&&s.reason==='hp';
  runback.hidden=s.mode!=='classic'||!present;
  redraw135.hidden=true;
  if(!runback.hidden){
   const waiting=s.again[net.seat]||net.pending?.op==='again',offered=s.again[1-net.seat];
   const time=s.offerUntil?' · '+Math.max(0,Math.ceil((s.offerUntil-net.now())/1000))+tr(' sn',' s'):'';
   const newArena=s.redraw||net.pending?.redraw;
   redraw135.hidden=!s.shuffle||!!waiting||offered;
   if(!redraw135.hidden)redraw135.textContent=tr('YENİ HARİTADA RÖVANŞ','REMATCH ON A NEW MAP');
   runback.disabled=!!waiting;
   runback.textContent=(waiting?tr('RAKİP BEKLENİYOR','WAITING FOR RIVAL'):offered?
    tr('RÖVANŞI KABUL ET','ACCEPT REMATCH'):tr('RÖVANŞ','REMATCH'))+time;
   const next=(s.shooter^((s.turn-1)&1))!==net.seat;
   const hint=newArena?(offered?tr('Rakibin yeni haritada rövanş istiyor.','Your rival wants a rematch on a new map.'):
    tr('Yeni harita için rakip bekleniyor.','Waiting for agreement on a new map.')):offered?tr('Rakibin rövanş istiyor.','Your rival wants a rematch.'):next?
    tr('Rövanşta ilk atış senin.','You open the rematch.'):tr('Rövanşta ilk atış rakibin.','Your rival opens the rematch.');
   if(note.textContent!==score+hint)note.textContent=score+hint;
  }else{
   note.textContent=score+(s.reason==='timeout'?tr('Bağlantı süresi doldu.','Connection timed out.'):
    s.reason==='left'||s.status==='closed'?tr('Rakibin maçtan ayrıldı.','Opponent left the match.'):'');
  }
  return;
 }
 const closed=s.status==='closed'||s.reason==='left'||s.reason==='timeout';
 const asked=s.again[net.seat]||net.pending?.op==='again';
 $('#resume').hidden=closed;
 $('#resume').disabled=!!asked;
 $('#resume span').textContent=asked?'RAKİP BEKLENİYOR…':'RÖVANŞ';
 if(s.mode==='team'&&!closed){
  note.textContent=tr('Rövanş için oylar','Rematch votes')+' · '+s.votes.filter(Boolean).length+' / 4';
  return;
 }
 note.textContent=score+tr(closed?(s.reason==='timeout'?'Bağlantı süresi doldu.':'Rakibin odadan ayrıldı.'):
  s.again[1-net.seat]?'Rakibin rövanş istiyor.':asked?'Rakibinin de rövanşı kabul etmesi gerekiyor.':'İkiniz de rövanş isterseniz yeni maç başlar.');
}
function restoreBlock(seat,block,animate,kind='block'){
 const far=seat!==net.seat,sign=far?-1:1;
 const b=arena.blockAt(far,sign*(2.32*block.panel+.6*block.i),.47*(block.j+.5));
 if(b)arena.impact(b,animate,kind);
 return b;
}
function shotEvent(event,animate){
 const mine=event.by===net.seat;
 if(mine&&!net.spectator&&(event.slot==null||event.slot===net.slot)){g.shots++;if(event.damage){g.hits++;if(event.kind==='head')g.heads++}}
 let block;
 const material=event.kind==='crate'?'crate':coverKind(event.round);
 if((event.block||event.blocks)&&event.n>(net.state.powers?.[1-event.by]?.repaired||0)){
  for(const part of event.blocks||[event.block]){
   const b=restoreBlock(1-event.by,part,animate,material);
   if(part.i===event.block?.i)block=b;
  }
 }
 if(!animate)return;
 if(mine)optics.shot(g,event.blast&&event.damage?'blast':event.kind,event.damage,event.x);
 const onTarget={x:mine||g.chase?event.x:-event.x,y:event.y,z:mine?-DIST:0};
 const explosive=event.blast&&event.damage;
 if(explosive){onTarget.x=mine?g.ex:g.px;onTarget.y=1.05}
 if(g.ammo===0)g[mine?'pLoad':'eLoad']=g.t;
 if(event.damage)g[mine?'eHitSide':'pHitSide']=mine?(onTarget.x>g.ex?-1:1):(onTarget.x>g.px?1:-1);
 if(event.damage)g[mine?'eRegion':'pRegion']=hitRegion(g,onTarget,mine,explosive?'blast':event.kind);
 g[mine?'pMood':'eMood']=event.damage?1:-1;
 if(event.damage)recordHighlight(g,{...onTarget,mine,region:mine?g.eRegion:g.pRegion,glass:block?.material==='glass',kind:explosive?'blast':event.kind,damage:event.damage});
 if(mine&&event.kind==='miss'&&Math.abs(onTarget.x-g.ex)<.96)g.otherWhiz={d:Math.sign(g.ex-onTarget.x)||1,at:g.t};
 if(!mine&&event.kind==='miss'&&Math.abs(onTarget.x-g.px)<.96)g.whiz={d:Math.sign(onTarget.x-g.px)||1,at:g.t};
 if(!mine&&event.damage&&!g.me&&net.state.reason==='hp')
  g.lastImpact={...onTarget,region:g.pRegion,glass:block?.material==='glass',kind:explosive?'blast':event.kind,damage:event.damage,mine:false};
 if(event.blast){
  for(const sign of [-1,1])if(event.blast&(sign<0?1:2))
   coverFx(boxPoint(mine,mine?-sign:sign),'crate',mine);
 }
 let surface;
 if(material==='crate'){
  // The server reports the missing columns from the defender's point of view.
  const side=-Math.sign(event.x);
  surface=boxPoint(mine,mine?-side:side);
 }else if(block){
  const ratio=(WALL+.17)/(DIST-1.61);
  const x=lerp(event.x,net.state.pos[event.by]*.27,ratio);
  surface={x:mine?x:-x,y:lerp(event.y,1.98,ratio),z:block.z+.17};
 }
 if(surface&&!(material==='crate'&&event.blast))coverFx(surface,material,mine);
 const point=surface&&!event.damage?surface:onTarget;
 if(mine){
  cycleBolt(event.at+g.gun.bolt+40-net.now());
  if(event.damage&&!g.them&&net.state.reason==='hp'&&net.state.shots.at(-1).n===event.n){
   cinema(point,explosive?'blast':event.kind,event.damage,block?.material==='glass');return;
  }
  if(event.damage){g.marker=.38;g.stun=.32}
 }else{
  g.eRecoil=1;g.trace=.21;g.tracePoint=point;g.shake=.105;
  if(event.damage)g.injured=.45;
  sound('enemy');
 }
 if(event.blast===3){fxText(tr('ZİNCİRLEME PATLAMA','CHAIN BLAST'),'#ffda36')}else if(event.kind==='crate'){fxText(hazardText(),'#ffda36')}else if(event.kind==='block'){
  fxText(event.round===2?'SİPER DAĞILDI':'SİPER KIRILDI','#ffdd52');
 }else if(event.damage){
  spark(point,'hit');sound(event.kind==='head'?'head':'hit');
  fxText((mine?(event.kind==='head'?'KAFA VURUŞU':'GÖVDE'):'İSABET')+'  −'+event.damage,mine?'#ffdc3f':'#ff664f');
 }else{
  g[mine?'eSmile':'pSmile']=1;sound('miss');fxText(mine?'ISKA':'RAKİP ISKALADI',mine?'#fff':'#66ffde');
 }
}
function receiveRoom(s,restored=false){
 if(s.status==='waiting'){
  if(!net.warming&&s.loadouts?.[net.seat]){
   const waiting=net;waiting.warming=true;
   warmDuel(kit({...s.loadouts[net.seat],map:s.map}),()=>net===waiting&&net.state.status==='waiting');
  }
  lobby.wait(net.code,net.watchCode,s.roster,net.slot);return;
 }
 const seat=net.seat,other=1-seat;
 const first=!g||!g.online||g.match!==s.match;
 if(first){
  lobby.close();start();
  arena.primeTeam?.(s,seat,net.now());
  g.match=s.match;g.lastShot=0;g.turn=-1;g.seenVersion=net.version;
  g.px=g.targetX=s.pos[seat];g.ex=(g.chase?1:-1)*s.pos[other];
  g.won=false;
 }
 if(restored&&!first&&s.status==='playing'){
  clearControls();g.signalUntil=g.waveRequest=g.manual85=0;
  g.px=g.targetX=s.pos[seat];g.ex=(g.chase?1:-1)*s.pos[other];
  g.frame=g.snap=g.blend=null;g.seenVersion=net.version;g.aimTurn=-1;
  g.nextPing=0;g.backOnline=net.now()+1600;
 }
 g.outage=s.outage||0;
 if(s.waves){
  if(s.waves[seat]&&s.waves[seat]!==g.pWave){
   g.waveRequest=0;
   if(net.now()-s.waves[seat]<1850)signal65(true,s.waves[seat]);
   else g.pWave=s.waves[seat];
  }
  if(s.waves[other]&&net.now()-s.waves[other]<1850)signal65(false,s.waves[other]);
 }
 const before=[g.powers,g.enemyPowers];
 g.powers=s.powers?.[seat]||{mask:0};g.enemyPowers=s.powers?.[other]||{mask:0};
 g.crates=s.crates?.[seat]||0;g.enemyCrates=mirror(s.crates?.[other]);
 const turnChange=g.turn!==s.turn;
 if(!first&&g.powers.dashAt&&before[0].dashAt!==g.powers.dashAt){
  g.px=g.targetX=g.powers.dashX??s.pos[seat];clearControls();sound('scope');
 }
 if(g.chase&&s.sprintAt)g.sprintAt=(s.sprintAt-s.began)/1000;
 if(!first&&g.powers.focus&&before[0].focus!==g.powers.focus)sound('scope');
 if(!first&&(g.powers.decoy!==before[0].decoy||g.powers.smoke!==before[0].smoke))sound('decoy');
 const repair=before.some((p,i)=>{
  const now=s.powers?.[i?other:seat];
  return !first&&now?.repaired&&now.repaired!==p.repaired;
 });
 if(repair){
  before.forEach((p,i)=>{if(s.powers[i?other:seat].repaired!==p.repaired){impacts.clearSide(!!i);arena.rebuild(!!i)}});
  sound('rebuild');
 }
 if(turnChange){
  if(s.mode==='team'||net.spectator){
   const a=s.loadouts[seat],b=s.loadouts[other],old=g.weapon;
   Object.assign(g,{bike:a.bike||0,enemyBike:b.bike||0,luggage:a.luggage||0,enemyLuggage:b.luggage||0,look:a.look||0,enemyLook:b.look||0,name:a.tag||faces[a.skin],enemyName:b.tag||faces[b.skin],gear:a.gear||0,enemyGear:b.gear||0,role:a.role||0,skin:a.skin,weapon:a.weapon,paint:a.paint,enemySkin:b.skin,enemyWeapon:b.weapon,enemyPaint:b.paint});
   const prevZoom=g.gun.zoom;g.gun=tuneGun(weapons[g.weapon],g.gear);
   if(old!==g.weapon||prevZoom!==g.gun.zoom){
    // Optical zoom changes independently of the display resolution.
    mag=g.baseMag=(w<h?1.96:1.32)*g.gun.zoom;updateOptic();
   }
   $('#you .teamtext b').textContent=watching()?a.name||'A':tr('SEN','YOU');
   $('#rival .teamtext b').textContent=b.name||'B';
  }
  clearControls();g.turn=s.turn;g.round=Math.ceil(s.turn/2);
  g.px=g.targetX=s.pos[seat];g.ex=(g.chase?1:-1)*s.pos[other];g.seenVersion=net.version;
  g.special=0;g.frame=null;g.snap=null;g.blend=null;g.cool=0;g.readyAt=0;g.lastTick=0;g.stun=0;g.trace=0;g.aiming=s.shooter===seat;
  g.phase=g.aiming?'intro':'hide';g.age=0;g.zoom=0;
  g.netZoom=false;mx=w/2;my=h/2;callout.textContent='';
  if(g.aiming)sound('reload');
  if(first){g.pc=g.aiming?0:1;g.ec=1-g.pc}
 }
 const hud=first||repair||turnChange||g.ammo!==s.ammo||g.me!==s.hp[seat]||g.them!==s.hp[other];
 g.used=s.used?.[seat]||0;if(g.used&g.special)g.special=0;
 g.ammo=s.ammo;g.me=s.hp[seat];g.them=s.hp[other];
 for(const event of s.shots){
  if(event.n<=g.lastShot)continue;
  shotEvent(event,!first&&event.turn===s.turn&&net.now()-event.at<1700);
  g.lastShot=event.n;
 }
 if(hud||first){
  for(let j=0;j<2;j++)for(const b of s.broken[j])restoreBlock(j,b,false);
  refresh();
 }
 if(s.status==='finished'||s.status==='closed'){
  if(g.phase!=='end'){
   if(modal==='pause')dialog('');
   g.won=s.winner===seat;
   setPhase('end');connection.hidden=true;
  }
  if(modal==='win'||modal==='lose')onlineResult();
 }
 if(first)run();
}
function liveFrame(dt,horizontal,vertical,sway){
 const s=net.state,now=net.now(),other=1-net.seat;
 if(g.phase==='end'){
  finishFrame(g.won,s.reason==='hp');
  return;
 }
 if(watching()){
  g.px=g.targetX=s.pos[net.seat];
  if(g.aiming&&s.aim){
   const pos=arena.screen(s.aim.x,s.aim.y,-DIST);snapAim(pos.x,pos.y);
  }
 }
 const until=s.start-now,prep=until>0;
 intro55(prep?(4000-until)/3100:-1);
 const phase=g.aiming?(prep?'intro':'aim'):(prep?'hide':'incoming');
 if(g.phase!==phase){
  g.age=0;g.phase=phase;callout.textContent='';refresh();
  if(g.aiming)sound('scope');
 }
 if(prep){
  const secs=Math.ceil(until/1000);
  if(secs!==g.lastTick){
   g.lastTick=secs;sound('tick');
   const reveal=s.shuffle&&s.turn===1&&secs>=3;
   callout.textContent=(reveal?tr(arenas[g.map]):g.aiming?tr('HAZIRLAN'):ridesBike(g.map)?tr('YÖN DEĞİŞTİR'):tr('SİPER AL'))+'  ·  '+secs;
  }
 }
 if(s.next&&callout.textContent)callout.textContent='';
 const left=Math.max(0,Math.ceil((s.deadline-now)/1000));
 const label=tr((prep?25:s.next?0:left)+' sn');
 if(clock.textContent!==label)clock.textContent=label;
 clock.classList.toggle('low',!prep&&left<=5);
 const lost=net.stale,away=now-s.seenAt[other]>7500;
 const assisted=s.relief?.some(Boolean);
 const message=lost?tr('Yeniden bağlanılıyor…'):g.backOnline>now?tr('Bağlantı geri geldi','Back online'):assisted?tr('Bağlantı kesildi · Geçici bot','Disconnected · Bot covering'):away?tr('Rakibin bağlantısı bekleniyor…'):'';
 if(connection.textContent!==message)connection.textContent=message;
 if(connection.hidden===!!message)connection.hidden=!message;
 // Draw a bounded interpolation between two recorded defender positions.
 // The server reconstructs the exact fraction shown when the pointer was released.
 const target=(g.chase?1:-1)*s.pos[other], ver=net.version;
 if(!g.snap)g.snap={x:target,ver};
 if(g.snap.ver!==ver){
  const prev=g.snap;
  if(prev.x!==target)g.blend={x:prev.x,ver:prev.ver,age:0,start:g.ex};
  g.snap={x:target,ver};
 }
 let from=g.blend;
 if(from&&from.x!==target){
  from.age+=dt;
  // Smooth only the visual catch-up during jitter. The released
  // pointer still records the exact two snapshots and blend fraction.
  const k=32/(1+Math.min(.54,(net.jitter||0)*.006));
  const r=clamp(1-Math.exp(-k*from.age),0,1);
  const u=clamp((lerp(from.start,target,r)-from.x)/(target-from.x),0,1);
  const part=Math.round(u*1024);
  g.ex=lerp(from.x,target,part/1024);
  g.seenVersion=from.ver;g.frame={to:ver,part};
  if(from.age>=3.84/k||Math.abs(g.ex-target)<.009)g.blend=null;
 }else{
  g.ex=target;g.seenVersion=ver;g.frame=null;
 }
 const ping=$('#latency');
 if(ping&&(!g.nextPing||now>=g.nextPing)){
  g.nextPing=now+350;
  const peer=s.links?.[s.active?.[other]??other];
  const ms=Math.round(net.rtt),value=(net.link.live?'WS ':'HTTP ')+(ms?ms+' ms':'…')+
   (peer?tr('  ·  Rakip ','  ·  Rival ')+peer+' ms':'')+(net.link.recovering?tr(' · Yedek bağlantı',' · Backup link'):'');
  if(ping.textContent!==value)ping.textContent=value;
  ping.style.color=ms>240?'#ff9c79':ms>130?'#ffdf78':'#80fce1';
 }
 if(g.aiming){
  // Ease out during the referee's 900 ms handover. Previously the scope
  // held its last pose until the next packet snapped it straight to zero.
  g.zoom=s.next?ease((s.next-now)/630):ease(1-until/900);
  if(!watching()&&!prep&&(horizontal||vertical))snapAim(mx+horizontal*dt*size*.47,my+vertical*dt*size*.47);
  g.ec=lerp(g.ec,1,sway);
 }else{
  g.zoom=0;g.ec=lerp(g.ec,0,sway);
  if(s.aim){
   if(g.aimTurn!==s.turn){g.sweepX=(g.chase?1:-1)*s.aim.x;g.sweepY=s.aim.y;g.aimTurn=s.turn}
   g.sweepX=lerp(g.sweepX,(g.chase?1:-1)*s.aim.x,sway);g.sweepY=lerp(g.sweepY,s.aim.y,sway);
  }
 }
}
const params35=new URL(location.href).searchParams,invited=params35.get('oda');
if(params35.has('crew')){
 const invite=params35.get('crew').toUpperCase();
 showHQ('crew',/^[A-Z0-9]{6}$/.test(invite)?invite:'');
}else if(invited&&/^[A-Za-z0-9]{6}$/.test(invited)){
 history.replaceState(null,'',location.pathname);
 lobby.open(invited.toUpperCase());
}else{
 const saved=savedSeat();
 if(saved)enterRoom('sync',saved.code,saved.token);
 else if(params35.has('harita'))showHQ('editor',params35.get('harita'));
 else if(params35.has('ghost'))showHQ('ghost',params35.get('ghost'));
 else if(params35.has('gs'))showHQ('garage',params35.get('gs')==='dolomites'?56:46);
 else if(params35.has('tour'))showHQ('tour',46);
 else if(params35.has('ops'))showHQ('missions');
 else if(params35.has('shop'))hub.open('shop');
 else if(params35.has('arenas'))hub.open('gear');
}

// Warm the selected map on an idle menu, including the solo opponent.
// The moment a dialog, the garage or a search takes over, the ticket expires.
if(window.requestIdleCallback&&!g&&!net&&!location.search){
 window.requestIdleCallback(()=>{
  const idle=()=>!net&&!g&&!opening&&!document.querySelector('dialog[open]')&&!home.hidden;
  if(idle())ping89();
  if(!preflight&&idle())warmDuel(kit(hub.loadout()),idle,true);
 },{timeout:1200});
}
