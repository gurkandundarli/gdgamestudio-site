import {missionThermal} from './missionMotion.js';
import {apiURL} from './endpoint.js';
import {findMatch} from './match86.js';
import {t} from './i18n.js';
import {missionView,walker} from './missionView.js';

const ops={
 windows:[t('Gizli nişancı','Hidden sniper'),
  t('50 pencerede parıltıyı bul ve iki kez vur. Turkuaz pencere senin. Her atış seni ele verir.','Find the glint among 50 windows and hit it twice. The teal window is yours. Firing gives you away.'),
  t('İki tarama hakkın var. Tarandığında yer değiştir. Art arda üç hızlı atış silahı ısıtır.','Scan twice per match. Relocate to break an enemy scan. Three rapid shots overheat your rifle.')],
 hunt:[t('Avcı ve kaçak','Hunter & fugitive'),
  t('Kırmızı atkıyı bul. Üç ıska turu bitirir. Roller değiştiğinde başka birine dokunarak kılık değiştir.','Find the red scarf. Three misses end the round. After the swap, tap another walker to change disguise.'),
  t('Tarama kaçağı gösterir. Sis 2,8 saniye korur. Hızlı yakala, her ıska 15 puan götürür.','Scan to reveal the fugitive. Smoke protects for 2.8 seconds. Faster captures score more. Each miss costs 15 points.')],
 coop:[t('İkili operasyon','Joint operation'),
  t('Keşifçi işaretler. Nişancı turkuaz hedefleri vurur. Üç dalga boyunca rolleri değiştirerek kalkanı koruyun.','The scout tags targets. The sniper shoots teal marks. Switch roles and defend your shared shield for three waves.'),
  t('EMP saldırıyı 4,5 sn geciktirir. Delici mermiler 3 sn işaretsiz hedefleri de vurur. Önce saldırganı indir.','EMP delays fire by 4.5s. Pierce hits unmarked targets for 3s. Eliminate the next attacker first.')],
 convoy:[t('Konvoy baskını','Convoy assault'),
  t('Kamyonları durdurun. Son dalgada helikopteri düşürün. Merkezdeki zayıf noktayı vurmak iki kat hasar verir.','Stop the trucks, then down the helicopter. Hit the central weak spot for double damage.'),
  t('Son saniyede kritik isabet saldırıyı keser. Her dalgada bir delici seri, maç başına bir onarım hakkın var.','A critical hit in the final second interrupts a volley. Use one piercing burst per wave and one repair per match.')],
 stealth:[t('Gece sızması','Night infiltration'),
  t('Termal görüşle üç bölgedeki güvenlik rölelerini vur. Sarı hedefler açık. Projektör altındaki kırmızı hedefe ateş etmek alarmı tetikler.','Disable security relays in three sectors using thermal vision. Shoot yellow targets. Firing into a searchlight triggers an alarm.'),
  t('Termal görüş 8 saniyede bir açılır. Beklemek yerine dalga başına iki kez elle açabilirsin. Kırmızı halka tükenmeden hedefi indir.','Thermal vision pulses every 8 seconds. Activate it twice per wave on demand. Disable the relay before its red ring runs out.')],
 siege:[t('Kuşatma','Siege'),
  t('Binayı üç dalga boyunca savun. Çift şeritli ağır birlikler daha fazla hasar verir. Artı işaretli sıhhiyeciler yaralıları iyileştirir.','Defend the building for three waves. Heavy troops with double chevrons deal more damage. Medics with a cross heal wounded enemies.'),
  t('Kalkan simgesi siper demek. Düşmanın çıkmasını bekle veya delici mermi kullan. Son saniyede kafadan vurarak saldırıyı kes.','A shield means cover. Wait for enemies to emerge or use Pierce. A last-second headshot interrupts their attack.')]
};
const abilities={thermal:t('TERMAL','THERMAL'),scan:t('TARA','SCAN'),smoke:t('SİS','SMOKE'),emp:'EMP',pierce:t('DELİCİ','PIERCE')};
const skillTips={
 thermal:t('Röleleri 5,1 sn açığa çıkar','Expose relays for 5.1s'),
 scan:t('0,7 sn sonra konumu 2,2 sn gör','Reveal the target for 2.2s after a 0.7s lock'),
 smoke:t('2,8 sn görünmez ve korumalı kal','Hide and block shots for 2.8s'),
 emp:t('Saldırıyı 4,5 sn ertele ve saldırganı işaretle','Delay enemy fire by 4.5s and tag the attacker'),
 pierce:t('3 sn iki kat hasar ver ve işaretsiz hedefleri vur','Deal double damage and bypass tags for 3s')
};
const levels=[t('Çaylak','Rookie'),t('Deneyimli','Veteran'),t('Uzman','Expert'),t('Elit','Elite')];
const roles={hunter:t('AVCI','HUNTER'),runner:t('KAÇAK','FUGITIVE'),scout:t('KEŞİFÇİ','SCOUT'),sniper:t('NİŞANCI','SNIPER')};
const events={thermal:t('Termal görüş açık','Thermal vision on'),cold:t('Termal görüşü aç','Activate thermal'),disabled:t('Röle kapatıldı','Relay offline'),
 cover:t('Siperde · Delici kullan','In cover · Use Pierce'),detected:t('Alarm tetiklendi','Alarm triggered'),heal:t('Düşman iyileşti','Enemy healed'),scan:t('Tarama başladı','Scanning'),smoke:t('Sis perdesi','Smoke screen'),pierce:t('Delici seri · ×2','Piercing burst · ×2'),
 emp:t('EMP · +4,5 sn','EMP · +4.5s'),interrupt:t('Saldırı kesildi','Volley interrupted'),heat:t('Aşırı ısınma','Overheated'),
 evade:t('Takip kırıldı','Lock broken'),critical:t('Kritik isabet','Critical hit'),tagged:t('Zaten işaretli','Already marked'),miss:t('Iska','Miss'),mark:t('İşaretlendi','Marked'),locked:t('Önce işaretle','Mark first'),hit:t('İsabet','Hit'),head:t('Kafa vuruşu','Headshot'),kill:t('Hedef düştü','Target down'),repair:t('Kalkan onarıldı','Shield repaired'),attack:t('Kalkan hasarı','Shield damage')};
const errors={full:t('Oda dolu.','Room full.'),missing:t('Oda bulunamadı.','Room not found.'),mode:t('Kod başka bir moda ait.','Code belongs to a different mode.'),unauthorized:t('Oturum sona erdi.','Session expired.')};
const fmt=ms=>(Math.ceil(Math.max(ms,0)/100)/10).toFixed(1)+' s';
const team=mode=>['coop','convoy','stealth','siege'].includes(mode);

export function openMission({mode='windows',loadout={},name='',onClose,onResult,solo=false,difficulty=0,quick=false}={}){
 if(document.querySelector('dialog.msn')||!Object.hasOwn(ops,mode))return;
 const dark=mode==='stealth',siege=mode==='siege';
 const health=dark?t('Gizlilik','Stealth'):siege?t('Bina','Building'):t('Kalkan','Shield');
 const hpLabel=dark?t('GİZLİLİK','STEALTH'):siege?t('BİNA','BUILDING'):t('KALKAN','SHIELD');
 const ui=document.createElement('dialog'),$=s=>ui.querySelector(s);
 ui.className='msn ms-'+mode;
 const artwork='<div class="ms-art"><span>'+t('OPERASYON','OPERATION')+' 0'+(Object.keys(ops).indexOf(mode)+1)+'</span></div>';
 ui.innerHTML=`
 <button class="ms-exit" aria-label="${t('Çık','Exit')}">×</button>
 <div class="ms-lobby"><div class="ms-panel">${artwork}<div class="ms-content">
 <small>${team(mode)?t('ORTAK GÖREV','COOPERATIVE'):t('CANLI DÜELLO','LIVE DUEL')} · ${team(mode)?t('3 DALGA','3 WAVES'):mode==='windows'?'1 v 1':t('2 TUR','2 ROUNDS')}</small>
 <h2>${ops[mode][0]}</h2><p>${ops[mode][1]}</p>
 <p class="ms-tactics">${ops[mode][2]}</p>
 <div class="ms-setup">
 <label class="ms-level">${t('Bot zorluğu','AI difficulty')} <select>${levels.map((v,i)=>'<option value="'+i+'"'+(difficulty===i?' selected':'')+'>'+v+'</option>').join('')}</select></label>
 <button class="ms-quick ms-primary" aria-describedby="ms-search-tip">${t('HIZLI EŞLEŞME','QUICK MATCH')}</button>
 <p id="ms-search-tip">${team(mode)?t('5 saniyede takım arkadaşı bulunamazsa bir bot katılır.','If no teammate joins in 5 seconds, a bot joins your team.'):t('5 saniyede rakip bulunamazsa botla oynarsın.','If no opponent joins in 5 seconds, you play a bot.')}</p>
 <button class="ms-create">${t('ÖZEL ODA KUR','CREATE PRIVATE ROOM')}</button>
 <div class="ms-joinline"><input maxlength="6" placeholder="${t('ODA KODU','ROOM CODE')}" aria-label="${t('Oda kodu','Room code')}" autocomplete="off" autocapitalize="characters">
 <button class="ms-join">${t('KATIL','JOIN')}</button></div></div>
 <div class="ms-wait" hidden><button class="ms-code"></button><p>${t('Kodu arkadaşına gönder. Katılınca maç başlar.','Share the code with a friend. Play starts when they join.')}</p></div>
 <button class="ms-bot">${team(mode)?t('BOTLA TAKIM OL','TEAM UP WITH A BOT'):t('BOTA KARŞI','VS BOT')}</button>
 <p class="ms-error" role="status"></p></div>
 </div></div>
 <div class="ms-game" hidden>
 <div class="ms-top"><div><small></small><b></b></div><strong></strong><div><small></small><b></b></div></div>
 <div class="ms-radar"><span></span><b></b><i></i></div>
 <canvas tabindex="0" aria-label="${ops[mode][0]}"></canvas>
 <div class="ms-footer"><div><b></b><p></p></div><button class="ms-tool"></button><button class="ms-power"></button></div>
 <div class="ms-banner"></div><div class="ms-note" role="status"></div>
 </div>
 <div class="ms-finish" hidden><div class="ms-panel">${artwork}<div class="ms-content"><small>${ops[mode][0]}</small><h2></h2><p></p>
 <div class="ms-results"></div>
 <p class="ms-lessons"></p>
 <button class="ms-again ms-primary" hidden>${t('TEKRAR OYNA','PLAY AGAIN')}</button>
 <button class="ms-back ms-primary">${t('DEVAM ET','CONTINUE')}</button></div></div></div>`;
 document.body.append(ui);ui.showModal();
 const canvas=$('canvas'),action=$('.ms-tool'),power=$('.ms-power'),radar=$('.ms-radar'),banner=$('.ms-banner'),note=$('.ms-note'),error=$('.ms-error');
 let cancelSearch,matched=false;
 let session,view,frame,poll,done=false,closed=false,offset=0,best=Infinity,aim,drag,relocate=false,pending=false;
 let rendered=0,lastSuccess=0,lastPhase=0,loading=false,polling=false,stopped=false,lastHUD=0;
 $('.ms-level select').onchange=e=>{difficulty=Number(e.target.value)};
 const now=()=>Date.now()+offset;
 const seat=()=>session.seat;
 const mine=()=>session.state.players[seat()];
 const credentials=()=>({token:session.token,code:session.code});
 function dispose(){
  closed=true;cancelSearch?.();view?.dispose();clearTimeout(poll);cancelAnimationFrame(frame);
  if(session&&!done)leave(credentials());
  ui.close();ui.remove();
 }
 function close(){
  if(closed)return;
  dispose();onClose?.();
 }
 function leave(creds){
  fetch(apiURL('/api/mission'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'leave',...creds}),keepalive:true}).catch(()=>{});
 }
 function finish(s){
  done=true;clearTimeout(poll);
  const won=s.winner==='team'||s.winner===seat(),draw=!team(mode)&&s.winner===null;
  const p=mine();
  $('.ms-finish').hidden=false;
  if(matched){
   $('.ms-again').hidden=false;$('.ms-back').classList.remove('ms-primary');
  }
  $('.ms-finish h2').textContent=draw?t('BERABERE','DRAW'):won?t('KAZANDIN!','YOU WIN!'):t('KAYBETTİN','YOU LOST');
  $('.ms-finish p').textContent=(team(mode)?t('Dalga ','Wave ')+s.round+'/3':p.score+' – '+s.players[1-seat()].score)+'  ·  '+p.shots+t(' atış',' shots')+'  ·  '+p.heads+t(' kafa vuruşu',' headshots');
  const stats=[
   [t('Taktik puan','Tactical score'),p.points||0],
   [t('İsabet','Accuracy'),p.shots?Math.round(100*(p.hits||0)/p.shots)+'%':'—'],
   [t('En iyi seri','Best streak'),'×'+(p.best||0)],
   team(mode)?[t('Engelleme','Interrupts'),p.stops||0]:[t('Kaçış','Escapes'),p.evades||0],
   mode==='coop'?[t('İşaret','Tags'),p.tags||0]:mode==='convoy'?[t('Kritik','Critical hits'),p.critical||0]:[t('Yetenek','Skills used'),p.uses||0],
   team(mode)?[health,s.hp+'%']:[t('Seviye','Level'),levels[s.level]]
  ];
  $('.ms-results').innerHTML=stats.map(([k,v])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('');
  $('.ms-lessons').textContent=won?(team(mode)?t('Takım puanı','Team score')+' · '+s.players.reduce((sum,player)=>sum+(player.points||0),0):
    t('Rakip','Opponent')+' · '+s.players[1-seat()].name):ops[mode][2];
  onResult?.({won,shots:p.shots,heads:p.heads,id:'mission-'+session.code+'-'+s.start});
 }
 function accept(data,sent){
  if(closed){if(data.token)leave({token:data.token,code:data.code});return}
  if(done||session&&(data.version<session.version||data.version===session.version&&data.now<session.now))return;
  const lag=Date.now()-sent;
  if(lag<best){best=lag;offset=data.now+lag/2-Date.now()}
  lastSuccess=Date.now();if(error.textContent)error.textContent='';
  session={...data,token:data.token||session?.token};
  const s=data.state;
  if(s.status==='waiting'){
   $('.ms-setup').hidden=true;$('.ms-wait').hidden=false;$('.ms-code').textContent=data.code;
   return;
  }
  if(!view){
   $('.ms-lobby').hidden=true;$('.ms-game').hidden=false;
   view=missionView(canvas,s);
   canvas.focus?.({preventScroll:true});frame=requestAnimationFrame(draw);
  }
  if(s.start!==lastPhase){lastPhase=s.start;relocate=false;aim=drag=null}
  if(s.status==='finished')finish(s);
 }
 async function send(op,extra={}){
  const sent=Date.now();
  try{
   const r=await fetch(apiURL('/api/mission'),{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({op,...(session?credentials():{name,loadout,mode,difficulty}),...extra}),signal:AbortSignal.timeout?.(9000)});
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   accept(data,sent);
  }catch(e){
   if(closed||done)return;
   error.textContent=errors[e.message]||t('Bağlantı sorunu. Tekrar dene.','Connection issue. Try again.');
   if(op==='sync'&&errors[e.message]){
    clearTimeout(poll);stopped=true;
    if(view){cancelAnimationFrame(frame);banner.textContent=error.textContent}
    else{session=null;$('.ms-setup').hidden=false;$('.ms-wait').hidden=true}
   }
  }
 }
 async function sync(){
  if(closed||done||!session||polling||stopped)return;
  polling=true;await send('sync');polling=false;
  if(!closed&&!done&&!stopped){clearTimeout(poll);poll=setTimeout(sync,view?180:800)}
 }
 function search(){
  if(loading||session||closed||solo)return;
  loading=true;stopped=false;error.textContent='';
  cancelSearch=findMatch({
   mode:'mission:'+mode,loadout,name,level:difficulty,title:ops[mode][0],cooperative:team(mode),
   onMatch(data){
    cancelSearch=null;loading=false;matched=true;
    accept(data,Date.now()-(data.rtt??0));
    if(!closed&&!done)poll=setTimeout(sync,150);
   },
   onCancel(){
    cancelSearch=null;loading=false;
    if(!closed)$('.ms-quick').focus?.({preventScroll:true});
   }
  });
 }
 async function setup(op,extra={}){
  if(loading||closed)return;
  stopped=false;loading=true;error.textContent=t('Bağlanıyor…','Connecting…');
  ui.querySelectorAll('.ms-panel button').forEach(b=>b.disabled=true);
  await send(op,extra);
  loading=false;ui.querySelectorAll('.ms-panel button').forEach(b=>b.disabled=false);
  if(session&&!closed&&!done){
   if(error.textContent===t('Bağlanıyor…','Connecting…'))error.textContent='';
   clearTimeout(poll);poll=setTimeout(sync,250);
  }
 }
 async function act(op,extra={}){
  if(pending||done||stopped||!session||session.state.status!=='playing'||now()<session.state.start)return;
  pending=true;
  try{await send(op,{phase:session.state.start,id:crypto.randomUUID(),...extra})}
  finally{pending=false}
 }
 $('.ms-exit').onclick=$('.ms-back').onclick=close;
 ui.onkeydown=e=>{
  e.stopPropagation();
  if(!view||done||closed||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='KeyQ'||e.code==='KeyE'){
   e.preventDefault();
   const b=e.code==='KeyQ'?power:action;
   if(!e.repeat&&!b.disabled&&!b.hidden)b.click();
  }else if(e.code.startsWith('Arrow')){
   e.preventDefault();
   const cell=mode==='windows';
   if(!aim)aim=cell?{x:450,y:300}:{x:500,y:300};
   const dx=(e.code==='ArrowRight')-(e.code==='ArrowLeft'),dy=(e.code==='ArrowDown')-(e.code==='ArrowUp');
   const step=e.shiftKey?7:27;
   aim={x:Math.max(0,Math.min(999,aim.x+dx*(cell?100:step))),y:Math.max(0,Math.min(599,aim.y+dy*(cell?120:step)))};
   canvas.focus?.({preventScroll:true});
  }else if(e.code==='Space'&&e.target===canvas){
   e.preventDefault();if(!e.repeat)trigger(aim);
  }
 };
 ui.oncancel=e=>{e.preventDefault();close()};
 $('.ms-quick').onclick=search;
 $('.ms-again').onclick=()=>{
  if(!matched||!done||closed)return;
  dispose();
  openMission({mode,loadout,name,onClose,onResult,difficulty,quick:true});
 };
 $('.ms-create').onclick=()=>setup('create');
 $('.ms-bot').onclick=()=>session?setup('start'):setup('create',{solo:true});
 $('.ms-code').onclick=async()=>{
  try{await navigator.clipboard.writeText(session.code);$('.ms-code').textContent=session.code+' ✓'}catch{}
 };
 $('.ms-join').onclick=()=>{
  const code=$('input').value.trim().toUpperCase();
  if(!/^[A-Z0-9]{6}$/.test(code)){error.textContent=t('6 karakterli kodu gir.','Enter the six-character code.');return}
  return setup('join',{code});
 };
 $('input').onkeydown=e=>{if(e.key==='Enter')$('.ms-join').click()};
 power.onclick=()=>act('ability');
 action.onclick=()=>{
  if(mode==='windows')relocate=!relocate;
  else if(team(mode))act('repair');
 };
 canvas.onpointerdown=e=>{
  if(stopped||e.button!==0||drag!=null||done||now()<session.state.start)return;
  e.preventDefault();drag=e.pointerId;canvas.setPointerCapture(drag);aim=view.point(e);
 };
 canvas.onpointermove=e=>{if(drag===e.pointerId||drag==null&&e.pointerType==='mouse')aim=view.point(e)};
 canvas.onpointerleave=()=>{if(drag==null)aim=null};
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{aim=drag=null};
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag)return;
  const a=view.point(e);drag=null;aim=null;
  trigger(a);
 };
 function trigger(a){
  if(!a||pending||!rendered||!session)return;
  if(relocate){
   relocate=false;act('move',{pos:Math.floor(a.x/100)+10*Math.floor(a.y/120)});
  }else if(mine().role==='runner'){
   let pos=-1;
   for(let j=0;j<30;j++){
    const b=walker(j,rendered-session.state.start);
    if(Math.abs(a.x-b.x)<68&&Math.abs(a.y-b.y)<53){pos=j;break}
   }
   if(pos>=0&&mine().move<=now())act('move',{pos});
  }else if(!session.state.smoked&&mine().ready<=now()+50)act('fire',{...a,at:rendered});
 }
 const radarPoints=$('.ms-radar span'),
  radarHint=$('.ms-radar b'),
  meter=$('.ms-radar i'),
  ownTag=$('.ms-top div:first-child small'),
  ownScore=$('.ms-top div:first-child b'),
  clock=$('.ms-top strong'),
  otherTag=$('.ms-top div:last-child small'),
  otherScore=$('.ms-top div:last-child b'),
  weaponState=$('.ms-footer b'),
  hint=$('.ms-footer p');
 function set(node,property,value){
  if(node[property]!==value)node[property]=value;
 }
 function text(node,value){set(node,'textContent',String(value))}
 // Limit work on high-refresh phones without throttling the input path.
 let nextFrame=0;
 function draw(frameTime){
  if(closed||done||stopped)return;
  if(frameTime<nextFrame-1.3){frame=requestAnimationFrame(draw);return}
  const s=session.state,p=mine(),q=s.players[1-seat()],at=now(),ready=p.role==='runner'||relocate?p.move:p.ready;
  rendered=Math.max(s.start,at);
  view.draw(s,rendered,aim,drag!=null,session.seat);
  if(Number.isFinite(frameTime))nextFrame=Math.max(frameTime,nextFrame)+view.frameInterval;
  frame=requestAnimationFrame(draw);
  if(at-lastHUD<75&&at>=lastHUD)return;
  lastHUD=at;
  const wave=team(mode),hunter=mode==='hunt',hide=mode==='windows';
  const active=s.status==='playing'&&at>=s.start;
  const danger=wave?s.nextAttack-at:null;
  const boosted=p.boost>at,scanning=boosted&&p.ability==='scan'&&p.lock>at;
  const alarm=active&&(s.alert||s.exposed||wave&&danger<=1100);
  set(radar,'className','ms-radar'+(alarm?' ms-alarm':s.smoked?' ms-fog':''));
  const e=s.events.at(-1);
  const pulse=hide?5400:4800;
  const untilPulse=pulse-((Math.max(0,at-s.start)+(hide?3150:2400))%pulse);
  const ms=Math.max(0,at-s.start),hot=dark&&(missionThermal(ms)||boosted);
  const thermalTime=(ms+3600)%8000;
  const alert=dark?(hot?t('TERMAL','THERMAL')+' · '+fmt(Math.max(3200-thermalTime,p.boost-at)):t('TERMAL BEKLE','THERMAL IN')+' · '+fmt(8000-thermalTime)):
   s.alert?(hide?t('TARANDIN · YER DEĞİŞTİR','SCANNED · MOVE'):t('TARANDIN · SİS KULLAN','SCANNED · USE SMOKE')):
   s.smoked?t('SİS','SMOKE')+' · '+fmt(s.smokeUntil-at):
   s.exposed?t('KONUMUN AÇIK','EXPOSED'):
   scanning?t('TARANIYOR','LOCKING')+' · '+fmt(p.lock-at):
   boosted?abilities[p.ability]+' · '+fmt(p.boost-at):
   wave?t('SALDIRI','INCOMING')+' · '+fmt(danger):
   s.glint!=null?t('SİNYAL VAR','SIGNAL LIVE'):t('SİNYAL','PULSE')+' · '+fmt(untilPulse);
  text(radarPoints,p.chain>1?'×'+p.chain+' · '+(p.points||0):(p.points||0)+t(' TAKTİK',' TACTICAL'));
  text(radarHint,active?alert:levels[s.level]);
  const fraction=dark?danger/8400:wave?danger/5000:untilPulse/pulse;
  set(meter.style,'width',Math.round(Math.min(1,Math.max(0,fraction))*10000)/100+'%');
  set(power,'hidden',!p.ability);
  set(power,'disabled',!active||pending||!p.charges||p.cool>at||s.smoked||hot);
  set(power,'title','Q · '+(skillTips[p.ability]||''));
  set(power,'className','ms-power'+(boosted?' ms-live':''));
  text(power,(abilities[p.ability]||'')+' '+(boosted?fmt(p.boost-at):p.charges&&p.cool>at&&active?fmt(p.cool-at):'×'+(p.charges||0)));
  set(action,'title','E · '+(hide?t('Yer değiştir','Relocate'):dark?t('İzini sil','Clear traces'):siege?t('Binayı onar','Repair building'):t('Kalkanı onar','Repair shield')));
  const tip=dark?(hot?t('Sarı röleleri vur','Shoot yellow relays'):t('Termali aç · Işıktan kaçın','Use thermal · Avoid light')):
   siege?t('Siperi del · Binayı koru','Pierce cover · Hold the line'):
   hide?(relocate?t('Yeni pencereye dokun','Tap your new window'):t('Parıltıya ateş et','Fire at the glint')):
   hunter?(p.role==='runner'?t('Kılık değiştirmek için birine dokun','Tap a walker to switch disguise'):t('Kırmızı atkıyı vur','Shoot the red scarf')):
   mode==='coop'?(p.role==='scout'?t('Kırmızı hedeflere dokun','Tap red targets to mark'):t('Turkuaz hedeflere ateş et','Shoot turquoise targets')):
   s.round===3?t('Helikopterin merkezini vur','Aim at the helicopter core'):t('Merkezi vur · ×2','Hit the center · ×2');
  text(ownTag,roles[p.role]+' · '+p.name);
  text(ownScore,hide?'♥ '+p.hp+'/2':hunter?p.score+t(' PUAN',' PTS'):hpLabel+' '+s.hp+'%');
  text(clock,Math.ceil(Math.max(0,s.end-rendered)/1000));
  text(otherTag,(q.bot||q.covering?'BOT':roles[q.role])+' · '+q.name);
  text(otherScore,hide?'♥ '+q.hp+'/2':hunter?q.score+t(' PUAN',' PTS'):t('DALGA ','WAVE ')+s.round+'/3');
  text(weaponState,ready>at?fmt(ready-at):pending?'…':roles[p.role]+(hunter?' · '+(3-s.misses)+t(' HAK',' TRIES'):''));
  text(hint,!active?tip:
   s.smoked?(p.role==='runner'?t('Şimdi kılık değiştir','Switch disguise now'):t('Sis dağılana kadar bekle','Wait for smoke to clear')):
   dark&&danger<=1300?t('Kırmızı halkayı durdur','Stop the red ring'):
   wave&&danger<=1100?(p.role==='scout'?t('Saldırganı işaretle','Tag the attacker'):t('Kritik vuruşla durdur','Interrupt with a critical hit')):
   boosted&&p.ability==='pierce'?(mode!=='coop'?t('Delici mermi · ×2','Piercing rounds · ×2'):t('İşaretsiz vur · ×2','Bypass tags · ×2')):
   hide&&p.heat===2?t('Bir atış daha silahı ısıtır','Next shot overheats'):
   tip);
  set(action,'hidden',hunter);
  set(action,'disabled',pending||s.status!=='playing'||at<s.start||(hide?p.move>at:!p.repair||s.hp===100));
  text(action,hide?(p.move>at?fmt(p.move-at):relocate?t('İPTAL','CANCEL'):t('YER DEĞİŞTİR','RELOCATE')):p.repair?dark?t('GİZLEN +30','HIDE +30'):t('ONAR +30','REPAIR +30'):t('KULLANILDI','USED'));
  const special=s.events.findLast(v=>at-v.time<830&&['interrupt','heat','evade'].includes(v.kind));
  const feedback=special||e;
  const eventName=feedback?.kind==='attack'&&dark?t('Tespit edildin','Detected'):feedback?.kind==='attack'&&siege?t('Bina hasarı','Building damage'):
   feedback?.kind==='repair'&&(dark||siege)?health+' +30':events[feedback?.kind];
  text(note,Date.now()-lastSuccess>3500?t('Bağlanıyor…','Reconnecting…'):
   feedback&&at-feedback.time<830?(feedback.src===1-seat()?q.name+' · ':'')+(eventName||'')+(feedback.damage>1?'  −'+feedback.damage:''):'');

  text(banner,s.status==='break'?(hunter?t('ROLLER DEĞİŞİYOR','SWITCHING ROLES'):t('DALGA TAMAM','WAVE CLEAR')):
   at<s.start?roles[p.role]+' · '+Math.ceil((s.start-at)/1000)+'\n'+tip+(p.ability?'\n'+abilities[p.ability]+' · '+skillTips[p.ability]:''):'');
 }
 if(solo){$('.ms-setup').hidden=true;setup('create',{solo:true})}
 else if(quick)search();
}
