import {tuneGun} from './ballistics.js';
import {apiURL} from './endpoint.js';
import {findMatch} from './match86.js';
import {t} from './i18n.js';
import {weapons} from './rules.js';
import {sound} from './audio.js';
import {rushView,rushPosition,safeWidth} from './rushView.js';

const modes={
 duel:['1v1',t('Çifte tetik','Crossfire'),t('İkiniz de aynı anda ateş edin. İki tur kazanan maçı alır.','Both players can fire at once. Win two rounds to take the match.')],
 team:['2v2',t('Ekip düellosu','Team duel'),t('Takım arkadaşının siperini de onarabilirsin. İki turu alan ekip kazanır.','Repair your teammate’s cover or your own. First team to two rounds wins.')],
 survival:['1–8',t('Son kalan','Survival'),t('Alan daralırken merkezde kal. Kırmızı bölgede her saniye 12 can kaybedersin.','Stay near the center as the arena shrinks. The red zone costs 12 HP per second.')],
 last:['1v1',t('Son mermi','Last bullet'),t('Siperler yıkılınca tek mermin var. İlk isabet kazanır.','One bullet each once the shields collapse. First hit wins.')]
};
const roles=[t('Keskin nişancı · 2× optik','Sniper · 2× optic'),t('Mühendis · +1 onarım','Engineer · +1 repair'),t('Sabotajcı · İlk siper darbesi 2×','Saboteur · First cover hit 2×'),t('Keşifçi · Hızlı kaçış','Scout · Fast dodge')];
const messages={
 full:t('Oda dolu veya maç başladı.','Room full or match started.'),
 missing:t('Oda bulunamadı. Kodu kontrol et.','Room unavailable. Check the code.'),
 unauthorized:t('Oturumun sona erdi.','Your session expired.'),
 host:t('Sadece kurucu başlatabilir.','Only the host can start.'),
 failed:t('Bağlantı kurulamadı. Tekrar dene.','Could not connect. Try again.')
};
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const key=()=>crypto.randomUUID();
export function openRush({mode='duel',loadout={},name='',onClose,onResult}={}){
 if(!Object.hasOwn(modes,mode))mode='duel';
 if(document.querySelector('dialog.rush'))return;
 const ui=document.createElement('dialog');
 ui.className='rush';document.body.append(ui);
 const $=sel=>ui.querySelector(sel),aim={x:0,y:0};
 let closed=false,epoch=0,info=null,view=null,offset=0,accuracy=Infinity,delay=0,version=-1;
 let preparing=false,bolt=0,lastX,lastWidth;
 let poll,frame,drag,buffered,cancelMatch,moveKey=null,moveTouch=null,shotAt=0,moveAt=0,nextFire=0,pending=false;
 let event=0,finish=0,countdown=0,queueing=false,first=true,menuMode=mode,connected=0;
 const now=()=>Date.now()+offset;
 const mine=()=>info.state.players[info.seat];
 const self=()=>({code:info.code,token:info.token});
 // Keep the seat in this tab only, so an accidental reload can recover it
 // during the server's disconnect grace period without sharing credentials.
 const savedSeat='catiduello.rush.seat';
 let resume;
 try{
  const stored=JSON.parse(sessionStorage.getItem(savedSeat));
  if(stored?.token&&stored.code&&Date.now()-stored.saved<30000)resume=stored;
 }catch{}
 function remember(){
  try{
   if(info.state.status==='finished'){sessionStorage.removeItem(savedSeat);return}
   sessionStorage.setItem(savedSeat,JSON.stringify({...self(),saved:Date.now()}));
  }catch{}
 }
 ui.innerHTML=`
 <button type="button" class="ru-exit" aria-label="${t('Çık','Exit')}">×</button>
 <div class="ru-body"><div class="ru-panel">
 <div class="ru-brand"><i></i>${t('CANLI ARENA','LIVE ARENA')}</div>
 <div class="ru-setup">
 <div class="ru-tabs">${Object.entries(modes).map(([k,v])=>`<button data-ru-mode="${k}" title="${v[1]}">${k==='last'?t('SON MERMİ','LAST BULLET'):k==='survival'?t('SON KALAN','SURVIVAL'):v[0]}</button>`).join('')}</div>
 <h2></h2><p class="ru-description"></p>
 <div class="ru-loadout"></div>
 <div class="ru-actions">
 <button class="ru-home ru-resume" hidden></button>
 <button class="ru-primary ru-quick">${t('HIZLI EŞLEŞME','QUICK MATCH')}</button>
 <p class="ru-auto">${t('5 saniye sonra boş yerlere botlar katılır.','Bots fill open seats after 5 seconds.')}</p>
 <div class="ru-secondary"><button class="ru-home ru-solo">${t('BOTA KARŞI','VS BOT')}</button>
 <button class="ru-home ru-create">${t('ÖZEL ODA KUR','CREATE PRIVATE ROOM')}</button></div>
 <div class="ru-joinrow"><input maxlength="6" type="text" placeholder="${t('ODA KODU','ROOM CODE')}" aria-label="${t('Oda kodu','Room code')}" autocomplete="off" spellcheck="false" autocapitalize="characters">
 <button class="ru-join">${t('KATIL','JOIN')}</button></div></div>
 </div>
 <div class="ru-wait" hidden>
 <h2></h2>
 <button class="ru-copy"><strong></strong><span></span></button>
 <div class="ru-players"></div>
 <p class="ru-hint"></p>
 <button class="ru-home ru-partial" hidden>${t('SADECE ARKADAŞLAR','FRIENDS ONLY')}</button>
 <button class="ru-primary ru-fill">${t('BOTLARLA TAMAMLA','FILL WITH BOTS')}</button>
 </div>
 <p class="ru-guide">${t('Sürükle ve bırak. Oklarla kaç, kalkanla siperini onar.','Drag to aim and release to shoot. Dodge with arrows and repair with the shield.')}</p>
 <div class="ru-error" role="status"></div>
 </div></div>
 <div class="ru-game" hidden>
 <canvas></canvas>
 <div class="ru-head"><div class="ru-status"><strong></strong><span></span></div><div class="ru-score"><strong></strong><span></span></div></div>
 <div class="ru-count"></div><div class="ru-info"></div>
 <div class="ru-controls">
 <div class="ru-motion"><button data-direction="-1" aria-label="${t('Sol','Left')}">‹</button><button data-direction="1" aria-label="${t('Sağ','Right')}">›</button></div>
 <div class="ru-tracker"><b></b><div><span></span><i></i></div></div>
 <div class="ru-patch"><button class="ru-buddy"></button><button class="ru-repair"></button></div>
 </div></div>
 <div class="ru-finish" hidden><div class="ru-panel">
 <div class="ru-brand"><i></i><span></span></div>
 <h2></h2><div class="ru-stats"></div>
 <button class="ru-primary ru-again">${t('YENİ ODA','NEW ROOM')}</button>
 <button class="ru-home">${t('ANA MENÜ','MAIN MENU')}</button>
 </div></div>`;
 const body=$('.ru-body'),game=$('.ru-game'),status=$('.ru-status'),score=$('.ru-score'),canvas=$('canvas');
 const end=$('.ru-finish'),repair=$('.ru-repair'),buddy=$('.ru-buddy'),tracker=$('.ru-tracker');
 const partial=$('.ru-partial'),resumeButton=$('.ru-resume');
 const zone=tracker.querySelector('span'),position=tracker.querySelector('i'),countLabel=$('.ru-count'),infoLabel=$('.ru-info');
 if(resume){
  resumeButton.hidden=false;
  resumeButton.textContent=t('ODAYA DÖN · ','REJOIN · ')+resume.code;
  resumeButton.onclick=()=>enter('sync');
 }
 const textbox=$('input'),message=$('.ru-error'),fill=$('.ru-fill'),wait=$('.ru-wait'),setup=$('.ru-setup');
 function select(k){
  menuMode=k;
  ui.querySelectorAll('[data-ru-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.ruMode===k)));
  $('.ru-setup h2').textContent=modes[k][1];$('.ru-description').textContent=modes[k][2];
  $('.ru-loadout').textContent=(weapons[loadout.weapon]||weapons[0]).name+'  /  '+(roles[loadout.role]||roles[0]);
 }
 select(mode);
 ui.querySelectorAll('[data-ru-mode]').forEach(el=>el.onclick=()=>select(el.dataset.ruMode));
 function reset(){
  epoch++;clearTimeout(poll);cancelAnimationFrame(frame);
  cancelMatch?.();cancelMatch=null;
  if(info&&info.state.status!=='finished'){
   post({op:'leave',...self()},true).catch(()=>{});
  }
  if(info||resume){
   try{sessionStorage.removeItem(savedSeat)}catch{}
   resume=null;resumeButton.hidden=true;
  }
  view?.dispose();info=view=null;version=-1;first=true;preparing=false;lastWidth=lastX=undefined;
  queueing=pending=false;drag=moveKey=moveTouch=buffered=null;shotAt=moveAt=nextFire=finish=countdown=event=0;
  game.hidden=end.hidden=wait.hidden=true;body.hidden=setup.hidden=false;
  message.textContent='';connected=0;offset=0;accuracy=Infinity;setBusy(false);
 }
 function close(){
  if(closed)return;closed=true;reset();ui.close();ui.remove();onClose?.();
 }
 ui.oncancel=e=>{e.preventDefault();close()};
 $('.ru-exit').onclick=$('.ru-finish .ru-home').onclick=close;
 $('.ru-again').onclick=()=>{
  const {mode,quick}=info.state;
  select(mode);reset();
  if(quick)search();
 };
 function setBusy(busy){
  for(const b of [...setup.querySelectorAll('button,input'),fill,partial])b.disabled=busy||preparing;
 }
 async function post(payload,keepalive=false){
  const start=Date.now();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
  try{
   const response=await fetch(apiURL('/api/rush'),{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify(payload),cache:'no-store',keepalive,signal:controller.signal});
   const out=await response.json();
   if(!response.ok)throw Object.assign(new Error(out.error),{status:response.status});
   return {...out,rtt:Date.now()-start};
  }finally{clearTimeout(timer)}
 }
 function problem(e){
  if(e.status===403||e.status===404)reset();
  message.textContent=messages[e.message]||messages.failed;
 }
 function lobby(){
  const {code,seat,state:s}=info;
  wait.hidden=false;setup.hidden=true;fill.hidden=seat!==0;
  partial.hidden=seat!==0||s.mode!=='survival'||s.players.length<2;
  $('.ru-wait h2').textContent=modes[s.mode][1]+' · '+s.players.length+'/'+s.cap;
  $('.ru-copy strong').textContent=code;
  if(!$('.ru-copy span').textContent)$('.ru-copy span').textContent=t('KOPYALA','COPY');
  const list=$('.ru-players');list.replaceChildren();
  s.players.forEach((p,j)=>{
   const row=document.createElement('span');row.dataset.side=s.mode==='team'?p.team:'';
   row.textContent=(s.mode==='team'?(p.team?'B · ':'A · '):'')+p.name+(j===seat?t(' (sen)',' (you)'):'');list.append(row);
  });
  $('.ru-hint').textContent=t('Kodu arkadaşlarına gönder. Oda dolduğunda maç başlayacak.','Share this code with friends. The match starts when all seats are taken.');
 }
 $('.ru-copy').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(info.code);$('.ru-copy span').textContent=t('KOPYALANDI','COPIED');
  }catch{$('.ru-copy span').textContent=t('ODA KODU','ROOM CODE')}
 };
 function schedule(){
  if(!info||info.state.status==='finished'||closed)return;
  clearTimeout(poll);
  poll=setTimeout(sync,info.state.status==='waiting'?750:document.hidden?1300:info.state.status==='break'?380:130);
 }
 async function sync(){
  const stamp=epoch;
  try{
   const data=await post({op:'sync',...self()});
   if(stamp===epoch)apply(data);
  }catch(e){if(stamp===epoch)problem(e)}
  if(stamp===epoch)schedule();
 }
 function apply(data){
  if(closed||data.version<version)return;
  connected=Date.now();delay=data.rtt??0;
  if(delay<=accuracy*1.18){
   const skew=data.now+delay/2-Date.now();
   offset=first?skew:.72*offset+.28*skew;
   if(data.rtt!=null)accuracy=delay+1;
  }
  first=false;
  if(data.version===version)return;
  version=data.version;
  const phase=info?.state.start;
  info={...data,token:data.token||info?.token||resume?.token};remember();if(!preparing&&message.textContent)message.textContent='';
  const {state:s,seat}=info;
  if(s.status==='waiting'){lobby();return}
  if(!view){
   const {kit}=s.players[seat];
   bolt=tuneGun(weapons[kit.weapon],kit.gear).bolt;
   view=rushView(canvas,s,seat);
   preparing=true;setBusy(true);
   message.textContent=t('Arena hazırlanıyor…','Preparing arena…');
   frame=requestAnimationFrame(draw);
  }
  if(s.start!==phase){nextFire=moveAt=countdown=shotAt=0;buffered=null;drag=null}
  for(const e of s.events)if(e.id>event){
   event=e.id;
   if(e.kind==='repair')sound('rebuild');
   else{
    if(e.src!==seat&&e.src!==-1)sound('enemy');
    if(e.kind==='break'||e.kind==='block')sound('break');
    else if(e.src===seat)sound(e.kind==='head'?'head':e.kind==='body'?'hit':'miss');
   }
  }
  if(s.status==='finished'&&!finish)finish=now()+1710;
 }
 function search(){
  if(queueing||info||closed)return;
  const stamp=epoch;
  queueing=true;setBusy(true);message.textContent='';sound('button');
  function done(){
   if(stamp!==epoch)return false;
   cancelMatch=null;queueing=false;setBusy(false);
   return true;
  }
  cancelMatch=findMatch({mode:'rush:'+menuMode,loadout,name,title:modes[menuMode][1],
   onCancel(){if(done())$('.ru-quick').focus({preventScroll:true})},
   onMatch(data){
    if(!done()){
     post({op:'leave',code:data.code,token:data.token},true).catch(()=>{});
     return;
    }
    apply(data);schedule();
   }
  });
 }
 async function enter(op,bots=true){
  if(queueing)return;
  const code=textbox.value.toUpperCase().trim();
  if(op==='join'&&!/^[A-Z0-9]{6}$/.test(code)){message.textContent=t('6 karakterli oda kodunu yaz.','Enter a 6-character room code.');textbox.focus();return}
  queueing=true;setBusy(true);message.textContent='';
  sound('button');const stamp=epoch;
  try{
   const payload=op==='start'?{op,...self(),fill:bots}:op==='sync'?{op,code:resume.code,token:resume.token}:
    op==='solo'?{op:'create',mode:menuMode,loadout,name,solo:true}:{op,mode:menuMode,loadout,name,code};
   const data=await post(payload);
   if(stamp!==epoch){
    if(data.token)post({op:'leave',code:data.code,token:data.token},true).catch(()=>{});
    return;
   }
   $('.ru-copy span').textContent=t('KOPYALA','COPY');
   apply(data);schedule();
  }catch(e){if(stamp===epoch)problem(e)}
  finally{if(stamp===epoch){queueing=false;setBusy(false)}}
 }
 $('.ru-quick').onclick=search;$('.ru-solo').onclick=()=>enter('solo');
 $('.ru-create').onclick=()=>enter('create');$('.ru-join').onclick=()=>enter('join');fill.onclick=()=>enter('start');partial.onclick=()=>enter('start',false);
 textbox.oninput=()=>{textbox.value=textbox.value.toUpperCase().replace(/[^A-Z0-9]/g,'')};
 async function command(op,params){
  const stamp=epoch;
  const payload={...self(),op,id:key(),round:info.state.round,phase:info.state.start,...params};
  for(let attempt=0;attempt<2;attempt++){
   try{
    const data=await post(payload);if(stamp===epoch)apply(data);break;
   }catch(e){
    if(stamp!==epoch)return;
    if(e.status&&e.status<500){problem(e);break}
    if(attempt||op!=='fire'||now()-payload.at>390)break;
   }
  }
  if(stamp===epoch&&op==='fire')pending=false;
 }
 function ready(){
  return !!(view&&info.state.status==='playing'&&mine().hp&&now()>=info.state.start);
 }
 function attemptShot(shot){
  if(!ready()||mine().ammo===0)return;
  const wait=Math.max(nextFire,mine().ready)-now();
  if(pending||wait>0){if(wait<230)buffered=shot;return}
  buffered=null;pending=true;sound('shot');
  shotAt=now();nextFire=shotAt+bolt+14;
  command('fire',{aim:shot.aim,at:shot.at});
 }
 function release(){
  if(!view||preparing)return;
  attemptShot({aim:view.coordinate(aim),at:view.rendered||now(),expires:now()+235});
 }
 function move(d,ev){
  const dx=ev.clientX-d.x,dy=ev.clientY-d.y;
  if(Math.hypot(dx,dy)>4)d.moved=true;
  if(!d.touch)view.snap(aim,ev.clientX,ev.clientY);
  else if(d.moved)view.snap(aim,d.ax+dx*1.07,d.ay+dy*1.07);
 }
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  if(!view||drag||e.button!==0||!mine().hp)return;
  e.preventDefault();buffered=null;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,ax:aim.x,ay:aim.y,touch:e.pointerType==='touch'};
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  move(drag,e);
 };
 canvas.onpointermove=e=>{
  if(!view)return;
  if(drag?.id===e.pointerId)move(drag,e);
  else if(!drag&&e.pointerType==='mouse')view.snap(aim,e.clientX,e.clientY);
 };
 canvas.onpointerup=e=>{
  if(!view||drag?.id!==e.pointerId)return;
  const d=drag;drag=null;move(d,e);
  if(d.touch&&!d.moved)view.snap(aim,e.clientX,e.clientY,true);
  release();
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 function dodge(){
  const dir=moveTouch?.dir||moveKey;
  if(dir&&ready()&&now()>=Math.max(mine().dodge,moveAt)){
   moveAt=now()+(mine().role===3?490:740);
   command('move',{dir});
  }
 }
 ui.querySelectorAll('[data-direction]').forEach(button=>{
  button.onpointerdown=e=>{
   e.preventDefault();moveTouch={dir:+button.dataset.direction,id:e.pointerId};
   try{button.setPointerCapture(e.pointerId)}catch{}
   dodge();
  };
  button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{if(moveTouch?.id===e.pointerId)moveTouch=null};
 });
 function assist(dst){if(ready()&&dst>=0)command('repair',{dst})}
 repair.onclick=()=>assist(info.seat);
 buddy.onclick=()=>assist(info.state.players.findIndex((p,j)=>j!==info.seat&&p.team===mine().team));
 const directions={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
 ui.onkeydown=e=>{
  e.stopPropagation();if(e.code==='Escape')return;
  if(!view){if(e.target===textbox&&e.code==='Enter')enter('join');return}
  if(!end.hidden)return;
  if(directions[e.code]){e.preventDefault();moveKey=directions[e.code];dodge()}
  else if(e.code==='Space'){e.preventDefault();if(!e.repeat)release()}
  else if(e.code==='KeyR'&&!e.repeat)assist(info.seat);
 };
 ui.onkeyup=e=>{e.stopPropagation();if(directions[e.code]===moveKey)moveKey=null};
 ui.addEventListener('focusout',()=>{moveKey=null});
 function finishMatch(){
  const {state:s,code}=info,p=mine(),won=s.winner===p.team;
  sound(won?'win':'lose');
  $('.ru-finish .ru-brand span').textContent=modes[s.mode][1];
  $('.ru-again').textContent=s.quick?t('YENİ EŞLEŞME','FIND NEW MATCH'):t('YENİ ODA','NEW ROOM');
  $('.ru-finish h2').textContent=s.winner===null?t('Berabere','Draw'):won?t('Zafer','Victory'):t('Yenilgi','Defeat');
  const stats=$('.ru-stats');stats.replaceChildren();
  const ranked=s.players.map((p,i)=>({...p,i})).sort((a,b)=>Number(b.team===s.winner)-Number(a.team===s.winner)||b.kills-a.kills||b.hp-a.hp);
  for(const person of ranked){
   const row=document.createElement('div'),name=document.createElement('b'),details=document.createElement('span');
   name.textContent=(person.team===s.winner?'★ ':'')+(person.bot?'BOT · ':'')+person.name+(person.i===info.seat?t(' (sen)',' (you)'):'');
   details.textContent=person.kills+' '+t('eleme','KO')+'  ·  '+person.hits+'/'+person.shots+' '+t('isabet','hits');
   row.append(name,details);stats.append(row);
  }
  end.hidden=false;
  onResult?.({won,shots:p.shots,heads:p.heads,kills:p.kills,id:'rush-'+code+'-'+s.start});
 }
 function text(node,value){if(node.textContent!==value)node.textContent=value}
 function draw(){
  if(!info||!view||closed)return;
  const time=now(),{state:s,seat}=info,p=mine(),live=s.status==='playing',prep=live&&time<s.start;
  if(preparing){
   // A throttled tab or a reconnect may have less than a frame to spare.
   // Never delay the start clock or spend a playable turn staging the scene.
   if(!view.prepare(!prep||s.start-time<600)){frame=requestAnimationFrame(draw);return}
   preparing=false;message.textContent='';game.hidden=false;body.hidden=true;
  }
  if(finish&&time>=finish){finishMatch();return}
  if(buffered){
   if(time>buffered.expires||!live)buffered=null;
   else attemptShot(buffered);
  }
  dodge();
  let other,alive=0,bots=0;
  for(let i=0;i<s.players.length;i++){
   const q=s.players[i];
   if(q.hp)alive++;
   if(q.bot||q.covering)bots++;
   if(q.team===p.team&&i!==seat)other=q;
  }
  const charge=p.ammo?clamp(1-(Math.max(p.ready,nextFire)-time)/bolt,0,1):0;
  view.draw(s,time,aim,charge,clamp(1-(time-shotAt)/110,0,1));
  const x=rushPosition(p,time),width=safeWidth(s,time),danger=Math.abs(x)>width;
  text(status.firstElementChild,'♥ '+p.hp+'   ◈ '+p.wall+'/2');
  text(status.lastElementChild,s.mode==='survival'?alive+' '+t('kaldı','alive'):s.wins[p.team]+' – '+s.wins[1-p.team]+'  ·  '+t('Tur ','Round ')+s.round);
  text(score.firstElementChild,s.last?t('SON MERMİ','LAST BULLET'):modes[s.mode][0]);
  const remaining=Math.max(0,Math.ceil(((live?s.deadline:s.next)-time)/1000));
  text(score.lastElementChild,(s.status==='finished'?t('BİTTİ','FINAL'):remaining+' s')+'  ·  '+delay+' ms');
  const count=prep?Math.ceil((s.start-time)/1000):0;
  if(count&&count!==countdown){sound('tick');countdown=count}
  text(countLabel,count?String(count):'');
  const roundWin=s.winner===null?t('BERABERE','DRAW'):s.winner===p.team?t('TUR SENİN','ROUND WON'):t('TURU KAYBETTİN','ROUND LOST');
  text(infoLabel,live&&Date.now()-connected>2700?t('YENİDEN BAĞLANIYOR','RECONNECTING'):!live?roundWin:!p.hp?t('ELENDİN · İZLİYORSUN','OUT · SPECTATING'):
   prep&&s.quick&&s.round===1&&bots?(s.players.length-bots)+t(' OYUNCU · ',s.players.length-bots===1?' HUMAN · ':' HUMANS · ')+bots+t(' BOT',bots===1?' BOT':' BOTS'):
   prep?(s.last?t('TEK MERMİ · TEK ŞANS','ONE BULLET · ONE CHANCE'):t('SÜRÜKLE VE BIRAK','DRAG & RELEASE')):
   danger?t('MERKEZE DÖN','RETURN TO CENTER'):!p.ammo?t('MERMİ BİTTİ','OUT OF AMMO'):'');
  if(width!==lastWidth){
   const pct=width/10.6*100;
   zone.style.left=(50-pct)+'%';zone.style.width=(pct*2)+'%';lastWidth=width;
  }
  if(x!==lastX){position.style.left=(50+x/10.6*100)+'%';lastX=x}
  text(tracker.firstElementChild,charge===1?t('HAZIR','READY'):!p.ammo?'—':t('DOLDUR','RELOAD'));
  const cannotRepair=!p.repairs||p.wall===2||!p.hp||!live||prep;
  if(repair.disabled!==cannotRepair)repair.disabled=cannotRepair;
  text(repair,'◈ '+t('ONAR ','FIX ')+p.repairs);
  if(buddy.hidden!==!other)buddy.hidden=!other;
  if(other){
   const cannotAssist=!p.repairs||!other.hp||!p.hp||other.wall===2||!live||prep;
   if(buddy.disabled!==cannotAssist)buddy.disabled=cannotAssist;
   text(buddy,'+ '+other.name+' ♥'+other.hp+' ◈'+other.wall);
  }
  frame=requestAnimationFrame(draw);
 }
 ui.showModal();
}
