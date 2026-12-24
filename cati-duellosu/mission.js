import {apiURL} from './endpoint.js';
import {t} from './i18n.js';
import {missionView,walker} from './missionView.js';

const ops={
 windows:[t('Gizli nişancı','Hidden sniper'),t('50 pencereden birinde rakibin saklı. Parıltıyı iki kez vur. Ateş ettiğinde sen de görünürsün. Turkuaz çerçeve senin penceren.','Your rival hides in one of 50 windows. Hit their glint twice. Shooting reveals you too. Your window is outlined in turquoise.')],
 hunt:[t('Avcı ve kaçak','Hunter & fugitive'),t('Avcı, kalabalıktaki kırmızı atkıyı bulur. Kaçak, başka birine dokunarak kılık değiştirir. Roller değişir. En hızlı yakalayan kazanır. Her ıska 15 puan götürür.','Hunt the red scarf in a crowd of decoys. Tap another walker to change disguise as the fugitive. Swap roles. Faster captures score more. Each miss costs 15 points.')],
 coop:[t('İkili operasyon','Joint operation'),t('Keşifçi düşmanı işaretler, nişancı turkuaz hedefi vurur. Her dalgada roller değişir. Ortak kalkanı koruyup üç dalgayı tamamlayın.','The scout marks enemies. The sniper hits turquoise targets. Switch roles each wave, protect your shared shield and clear all three waves.')],
 convoy:[t('Konvoy baskını','Convoy assault'),t('İki nişancı, tek kalkan. Kamyonlara ikişer kez isabet ettirin. Son dalgada helikopteri düşürün. Her oyuncu bir onarım yapabilir.','Two snipers share one shield. Hit each truck twice, then down the helicopter in the final wave. Each player can repair once.')]
};
const roles={hunter:t('AVCI','HUNTER'),runner:t('KAÇAK','FUGITIVE'),scout:t('KEŞİFÇİ','SCOUT'),sniper:t('NİŞANCI','SNIPER')};
const events={miss:t('Iska','Miss'),mark:t('İşaretlendi','Marked'),locked:t('Önce işaretle','Mark first'),hit:t('İsabet','Hit'),head:t('Kafa vuruşu','Headshot'),kill:t('Hedef düştü','Target down'),repair:t('Kalkan onarıldı','Shield repaired'),attack:t('Kalkan hasarı','Shield damage')};
const errors={full:t('Oda dolu.','Room full.'),missing:t('Oda bulunamadı.','Room not found.'),mode:t('Kod başka bir moda ait.','Code belongs to a different mode.'),unauthorized:t('Oturum sona erdi.','Session expired.')};
const fmt=ms=>(Math.ceil(Math.max(ms,0)/100)/10).toFixed(1)+' s';
const team=mode=>mode==='coop'||mode==='convoy';

export function openMission({mode='windows',loadout={},name='',onClose,onResult,solo=false,difficulty=0}={}){
 if(document.querySelector('dialog.msn')||!Object.hasOwn(ops,mode))return;
 const ui=document.createElement('dialog'),$=s=>ui.querySelector(s);
 ui.className='msn';
 ui.innerHTML=`
 <button class="ms-exit" aria-label="${t('Çık','Exit')}">×</button>
 <div class="ms-lobby"><div class="ms-panel">
 <small>${team(mode)?t('ORTAK GÖREV','COOPERATIVE'):t('CANLI DÜELLO','LIVE DUEL')} · 02</small>
 <h2>${ops[mode][0]}</h2><p>${ops[mode][1]}</p>
 <div class="ms-setup">
 <button class="ms-create ms-primary">${t('ODA KUR','CREATE ROOM')}</button>
 <div class="ms-joinline"><input maxlength="6" placeholder="${t('ODA KODU','ROOM CODE')}" aria-label="${t('Oda kodu','Room code')}" autocomplete="off" autocapitalize="characters">
 <button class="ms-join">${t('KATIL','JOIN')}</button></div></div>
 <div class="ms-wait" hidden><button class="ms-code"></button><p>${t('Kodu arkadaşına gönder. Katılınca maç başlar.','Share the code with a friend. Play starts when they join.')}</p></div>
 <button class="ms-bot">${team(mode)?t('BOTLA TAKIM OL','TEAM UP WITH A BOT'):t('BOTA KARŞI','VS BOT')}</button>
 <p class="ms-error" role="status"></p>
 </div></div>
 <div class="ms-game" hidden>
 <div class="ms-top"><div><small></small><b></b></div><strong></strong><div><small></small><b></b></div></div>
 <canvas></canvas>
 <div class="ms-footer"><div><b></b><p></p></div><button></button></div>
 <div class="ms-banner"></div><div class="ms-note"></div>
 </div>
 <div class="ms-finish" hidden><div class="ms-panel"><small>${ops[mode][0]}</small><h2></h2><p></p>
 <button class="ms-back ms-primary">${t('DEVAM ET','CONTINUE')}</button></div></div>`;
 document.body.append(ui);ui.showModal();
 const canvas=$('canvas'),action=$('.ms-footer button'),banner=$('.ms-banner'),note=$('.ms-note'),error=$('.ms-error');
 let session,view,frame,poll,done=false,closed=false,offset=0,best=Infinity,aim,drag,relocate=false,pending=false;
 let rendered=0,lastSuccess=0,lastPhase=0,loading=false,polling=false,stopped=false,lastHUD=0;
 const now=()=>Date.now()+offset;
 const seat=()=>session.seat;
 const mine=()=>session.state.players[seat()];
 const credentials=()=>({token:session.token,code:session.code});
 function close(){
  if(closed)return;
  closed=true;clearTimeout(poll);cancelAnimationFrame(frame);
  if(session&&!done)leave(credentials());
  ui.close();ui.remove();onClose?.();
 }
 function leave(creds){
  fetch(apiURL('/api/mission'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'leave',...creds}),keepalive:true}).catch(()=>{});
 }
 function finish(s){
  done=true;clearTimeout(poll);
  const won=s.winner==='team'||s.winner===seat(),draw=!team(mode)&&s.winner===null;
  const p=mine();
  $('.ms-finish').hidden=false;
  $('.ms-finish h2').textContent=draw?t('BERABERE','DRAW'):won?t('KAZANDIN!','YOU WIN!'):t('KAYBETTİN','YOU LOST');
  $('.ms-finish p').textContent=(team(mode)?t('Dalga ','Wave ')+s.round+'/3':p.score+' – '+s.players[1-seat()].score)+'  ·  '+p.shots+t(' atış',' shots')+'  ·  '+p.heads+t(' kafa vuruşu',' headshots');
  onResult?.({won,shots:p.shots,heads:p.heads,id:'mission-'+session.code+'-'+s.start});
 }
 function accept(data,sent){
  if(closed){if(data.token)leave({token:data.token,code:data.code});return}
  if(done||session&&(data.version<session.version||data.version===session.version&&data.now<session.now))return;
  const lag=Date.now()-sent;
  if(lag<best){best=lag;offset=data.now+lag/2-Date.now()}
  lastSuccess=Date.now();error.textContent='';
  session={...data,token:data.token||session?.token};
  const s=data.state;
  if(s.status==='waiting'){
   $('.ms-setup').hidden=true;$('.ms-wait').hidden=false;$('.ms-code').textContent=data.code;
   return;
  }
  if(!view){
   $('.ms-lobby').hidden=true;$('.ms-game').hidden=false;
   view=missionView(canvas,s);
   frame=requestAnimationFrame(draw);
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
 async function setup(op,extra={}){
  if(loading)return;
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
 ui.onkeydown=e=>e.stopPropagation();
 ui.oncancel=e=>{e.preventDefault();close()};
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
  if(!a||pending||!rendered||!session)return;
  if(relocate){
   relocate=false;act('move',{pos:Math.floor(a.x/100)+10*Math.floor(a.y/120)});
  }else if(mine().role==='runner'){
   let pos=-1;
   for(let j=0;j<30;j++){
    const b=walker(j,rendered-session.state.start);
    if(Math.abs(a.x-b.x)<68&&Math.abs(a.y-b.y)<53){pos=j;break}
   }
   if(pos>=0)act('move',{pos});
  }else act('fire',{...a,at:rendered});
 };
 function draw(){
  if(closed||done||stopped)return;
  const s=session.state,p=mine(),q=s.players[1-seat()],at=now(),ready=p.role==='runner'||relocate?p.move:p.ready;
  rendered=Math.max(s.start,at);
  view.draw(s,rendered,aim,drag!=null);
  frame=requestAnimationFrame(draw);
  if(at-lastHUD<75&&at>=lastHUD)return;
  lastHUD=at;
  const wave=team(mode),hunter=mode==='hunt',hide=mode==='windows';
  const tip=hide?(relocate?t('Yeni pencereye dokun','Tap your new window'):t('Parıltıya ateş et','Fire at the glint')):
   hunter?(p.role==='runner'?t('Kılık değiştirmek için birine dokun','Tap a walker to switch disguise'):t('Kırmızı atkıyı vur','Shoot the red scarf')):
   mode==='coop'?(p.role==='scout'?t('Kırmızı hedeflere dokun','Tap red targets to mark'):t('Turkuaz hedeflere ateş et','Shoot turquoise targets')):
   s.round===3?t('Helikopteri düşür','Down the helicopter'):t('Kamyonları vur','Hit the trucks');
  $('.ms-top div:first-child small').textContent=roles[p.role]+' · '+p.name;
  $('.ms-top div:first-child b').textContent=hide?'♥ '+p.hp+'/2':hunter?p.score+t(' PUAN',' PTS'):t('KALKAN ','SHIELD ')+s.hp+'%';
  $('.ms-top strong').textContent=Math.ceil(Math.max(0,s.end-rendered)/1000);
  $('.ms-top div:last-child small').textContent=(q.bot?'BOT':roles[q.role])+' · '+q.name;
  $('.ms-top div:last-child b').textContent=hide?'♥ '+q.hp+'/2':hunter?q.score+t(' PUAN',' PTS'):t('DALGA ','WAVE ')+s.round+'/3';
  $('.ms-footer b').textContent=ready>at?fmt(ready-at):pending?'…':roles[p.role]+(hunter?' · '+(3-s.misses)+t(' HAK',' TRIES'):'');
  $('.ms-footer p').textContent=tip;
  action.hidden=hunter;
  action.disabled=pending||s.status!=='playing'||at<s.start||(hide?p.move>at:!p.repair||s.hp===100);
  action.textContent=hide?(p.move>at?fmt(p.move-at):relocate?t('İPTAL','CANCEL'):t('YER DEĞİŞTİR','RELOCATE')):p.repair?t('ONAR +30','REPAIR +30'):t('KULLANILDI','USED');
  const e=s.events.at(-1);
  note.textContent=Date.now()-lastSuccess>3500?t('Bağlanıyor…','Reconnecting…'):e&&at-e.time<820?events[e.kind]:'';
  banner.textContent=s.status==='break'?(hunter?t('ROLLER DEĞİŞİYOR','SWITCHING ROLES'):t('DALGA TAMAM','WAVE CLEAR')):
   at<s.start?roles[p.role]+' · '+Math.ceil((s.start-at)/1000)+'\n'+tip:'';
 }
 if(solo){$('.ms-setup').hidden=true;setup('create',{solo:true})}
}
