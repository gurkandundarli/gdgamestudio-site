import {apiURL} from './endpoint.js';
import {t} from './i18n.js';
import {arenas,skyline} from './rules.js';

// History stays on this device. Only four bounded IDs accompany a ticket.
// A cancelled search or a lost reply should not consume a destination.
function recent125(){
 try{
  const ids=JSON.parse(localStorage.getItem('sr.recent125'));
  return ids.filter(m=>Number.isInteger(m)&&arenas[m]).slice(0,4);
 }catch{return []}
}
export function remember125(map){
 try{localStorage.setItem('sr.recent125',JSON.stringify([map,...recent125().filter(m=>m!==map)].slice(0,4)))}catch{}
}

// One ticket per tap, including retries on dropped acknowledgements. Do not
// start a local bot behind the server's back on a late human assignment.
async function mmPost(path,body,keepalive=false){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),keepalive?4000:2200);
 try{
  const res=await fetch(apiURL(path),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    body:JSON.stringify(body),signal:ctl.signal,keepalive});
  const data=await res.json();
  if(!res.ok||data.error)throw Error(data.error||'offline');
  return data;
 }finally{clearTimeout(timer)}
}
let latency89=0;
export async function ping89(){
 const start=performance.now();
 try{await mmPost('/api/match',{op:'ping'});latency89=Math.max(1,Math.round(performance.now()-start))}catch{}
}
export function findMatch({mode,party,again=false,shuffle='world',onPreview,loadout,name,title,level,key,cooperative=false,onMatch,onCancel}){
 const recent=shuffle?recent125():[];
 const panel=document.createElement('dialog');
 panel.className='find86';
 panel.setAttribute('aria-labelledby','mm86-heading');
 panel.innerHTML=`<div class="mm86-label"></div><div class="draw125" hidden><span></span></div>
 <div class="mm86-dial" aria-hidden="true"><svg viewBox="0 0 110 110">
 <circle cx="55" cy="55" r="45"/><circle class="mm86-time" cx="55" cy="55" r="45" pathLength="100"/>
 <path d="M55 0v17M55 93v17M0 55h17M93 55h17"/></svg><b>5</b></div>
 <h2 id="mm86-heading" role="status"></h2><div class="mm86-players"></div><p></p>
 <button type="button" class="mm89-share" hidden></button>
 <button type="button" class="mm86-retry" hidden>${t('TEKRAR DENE','TRY AGAIN')}</button>
 <button type="button" class="mm86-cancel">${t('ARAMAYI İPTAL ET','CANCEL SEARCH')}</button>`;
 const el=q=>panel.querySelector(q),cap=mode==='cup'||mode==='rush:survival'?8:mode==='team'||mode==='pair'||mode==='rush:team'?4:2;
 const dial=el('.mm86-time'),seconds=el('b'),label=el('.mm86-label'),counter=el('.mm86-players');
 const head=el('h2'),hint=el('p'),retry=el('.mm86-retry'),cancel=el('.mm86-cancel');
 const share=el('.mm89-share');
 let ticket,closed=false,clock,poll,until,attempts=0,count=0,waiting=false,expires=0;
 if(mode==='pair')panel.classList.add('mm97-party');
 label.textContent=title||t('Hızlı eşleşme','Quick match');
 const banner=el('.draw125');
 if(shuffle){
  banner.hidden=false;
  el('.draw125 span').textContent=shuffle==='gs'?t('Rastgele rota · BMW GS','Random route · BMW GS'):
   t('Rastgele harita','Random map')+'  /  '+arenas.length;
 }
 let proposed;
 function prepare(map){
  if(!shuffle||!Number.isInteger(map)||!arenas[map]||map===proposed)return;
  proposed=map;
  banner.style.setProperty('--horizon','url("'+skyline(map)+'")');
  onPreview?.(map);
 }
 document.body.append(panel);
 function stop(){
  clearTimeout(poll);clearInterval(clock);
 }
 function remove(){
  closed=true;stop();window.removeEventListener('pagehide',leave);
  if(panel.open)panel.close();panel.remove();
 }
 async function withdraw(id){
  try{
   const r=await mmPost('/api/match',{op:'cancel',ticket:id},true);
   if(!r.found||r.ghost)return;
   // If all seats were locked just before cancel, release our own seat.
   if(r.cup)await mmPost('/api/career',{op:'cupLeave',code:r.cup,key},true);
   else await mmPost(mode.startsWith('mission:')?'/api/mission':mode.startsWith('rush:')?'/api/rush':'/api/room',
    {op:'leave',code:r.code,token:r.token},true);
  }catch{}
 }
 function leave(){
  if(closed)return;
  remove();withdraw(ticket);onCancel?.();
 }
 function showCount(n){
  if(n===count)return;
  count=n;
  counter.innerHTML=Array.from({length:cap},(_,i)=>'<i class="'+(i<n?'ready':'')+'"></i>').join('')+
   '<span>'+n+' / '+cap+t(' oyuncu',' players')+'</span>';
 }
 function tick(){
  if(waiting){
   const left=Math.max(0,Math.ceil((expires-performance.now())/1000));
   const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
   if(seconds.textContent!==time)seconds.textContent=time;
   dial.style.strokeDashoffset=String(100-left/1.2);
   return;
  }
  const left=Math.max(0,until-performance.now());
  seconds.textContent=String(Math.ceil(left/1000));
  dial.style.strokeDashoffset=String(100-left/50);
  if(!left)head.textContent=t('Maç hazırlanıyor…','Preparing match…');
 }
 function start(){
  waiting=false;share.hidden=true;expires=0;
  stop();ticket=crypto.randomUUID().replaceAll('-','');attempts=0;
  panel.classList.remove('failed');retry.hidden=true;cancel.textContent=t('ARAMAYI İPTAL ET','CANCEL SEARCH');
  head.textContent=cooperative?t('Takım arkadaşı aranıyor…','Finding a teammate…'):cap>2?t('Oyuncular aranıyor…','Finding players…'):t('Rakip aranıyor…','Finding an opponent…');
  hint.textContent=cooperative?t('5 saniye içinde kimse katılmazsa bir bot takım arkadaşın olur.','A bot joins your team if no one connects in 5 seconds.'):
   cap>2?t('5 saniye sonunda boş yerleri botlar doldurur.','Bots fill open spots after 5 seconds.'):
   t('5 saniye içinde rakip bulunmazsa botla oynarsın.','If no opponent joins in 5 seconds, you’ll play a bot.');
  if(mode==='ranked'||mode==='cup')hint.textContent+=t(' Bot maçları lig puanını etkilemez.',' Bot matches don’t affect your rating.');
  until=performance.now()+5000;showCount(1);tick();clock=setInterval(tick,80);
  search('find',ticket);
 }
 async function search(op,id){
  const sent=performance.now();
  let data;
  try{
   data=await mmPost('/api/match',op==='find'?{op:mode==='pair'?'party':op,ticket:id,mode,party,again,shuffle,recent,loadout,name,level,key,ping:latency89||navigator.connection?.rtt||0}:{op,ticket:id});
  }catch(e){
   if(closed||id!==ticket)return;
   const active=e.message==='active'||e.message==='party_missing';
   if(!active&&++attempts<4&&performance.now()<until+2000){
    poll=setTimeout(()=>search(op,id),200);return;
   }
   stop();withdraw(id);
   panel.classList.add('failed');head.textContent=active?t('Aktif bir maçın var','Match already active'):t('Bağlantı kurulamadı','Connection failed');
   hint.textContent=active?t('Profilinden maça veya turnuvaya dön.','Return to your match or tournament from your profile.'):
    t('Bağlantını kontrol edip tekrar dene.','Check your connection and try again.');
   share.hidden=true;
   if(e.message==='party_missing'){
    head.textContent=t('Grup bulunamadı','Party unavailable');
    hint.textContent=t('Kod dolmuş veya süresi geçmiş olabilir. Arkadaşından yeni bir kod iste.','This group may be full or expired. Ask for a new code.');
   }
   retry.hidden=active;cancel.textContent=t('GERİ','BACK');return;
  }
  if(closed||id!==ticket)return;
  if(data.found){
   if(data.shuffle&&Number.isInteger(data.map)){
    remember125(data.map);prepare(data.map);
   }
   remove();onMatch({...data,ticket:id,rtt:performance.now()-sent});return;
  }
  if(!data.waiting){remove();onCancel?.();return}
  attempts=0;prepare(data.preview);
  if(data.invite){
   expires=performance.now()+Math.max(0,data.remaining-(performance.now()-sent)/2);
   if(waiting){poll=setTimeout(()=>search('poll',id),680);return}
   waiting=true;tick();
   head.textContent=t('Arkadaşın bekleniyor','Waiting for teammate');
   hint.textContent=t('Kodu arkadaşına gönder. Katıldığında aynı takımda rakip arayacaksınız.','Send this code to your friend. Matchmaking starts when they join your team.');
   share.hidden=false;share.textContent=data.invite+'   ·   '+t('KOPYALA','COPY');
   share.onclick=async()=>{try{await navigator.clipboard.writeText(data.invite);hint.textContent=t('Grup kodu kopyalandı.','Party code copied.')}catch{hint.textContent=data.invite}};
   poll=setTimeout(()=>search('poll',id),680);return;
  }
  if(waiting||mode==='pair'){
   waiting=false;share.hidden=true;
   head.textContent=t('Rakip ekip aranıyor…','Finding a rival team…');
   hint.textContent=t('Takımınız hazır. Bir ekip veya tek başına katılan iki rakip aranıyor. 5 saniyede boş yerlere botlar katılır.','Your team is ready. Looking for a duo or two solo players. Bots fill open spots after 5 seconds.');
   until=performance.now()+data.remaining;
  }
  if(mode==='team')hint.textContent=data.together?
   t('Rakip ekip hazır. Boş yerlere 5 saniye sonunda botlar katılır.','Opposing duo ready. Bots fill open spots after 5 seconds.'):
   t('5 saniye sonunda boş yerleri botlar doldurur.','Bots fill open spots after 5 seconds.');
  showCount(data.count);
  // Poll against the first player's deadline. A late join never restarts it.
  const remaining=Math.max(0,data.remaining-(performance.now()-sent)/2);
  until=Math.min(until,performance.now()+remaining);
  tick();poll=setTimeout(()=>search('poll',id),Math.min(420,Math.max(12,remaining)));
 }
 panel.oncancel=e=>{e.preventDefault();leave()};
 panel.onkeydown=e=>e.stopPropagation();
 retry.onclick=start;cancel.onclick=leave;
 window.addEventListener('pagehide',leave);
 panel.showModal();start();
 return leave;
}
