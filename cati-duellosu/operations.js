import {t,lang} from './i18n.js';
import {apiURL} from './endpoint.js';
import {skyline,arenas} from './rules.js';

const labels=[
 [t('Keskin nişancı','Sniper'),t('Odakta daha güçlü yakınlaştırma','Extra magnification when focused'),'M12 2v6m0 8v6M2 12h6m8 0h6M12 4a8 8 0 1 0 .01 0'],
 [t('Mühendis','Engineer'),t('İki siper onarımı','Two cover repairs'),'M12 2l9 4v5q0 7-9 11-9-4-9-11V6ZM8 11h8M12 7v8'],
 [t('Sabotajcı','Saboteur'),t('Daha güçlü siper patlaması','Stronger cover blast'),'M14 2 4 14h7l-1 8 10-12h-7z'],
 [t('Keşifçi','Scout'),t('Daha hızlı kaçış','Faster evasive movement'),'M3 5l7 7-7 7m10-14 7 7-7 7']
];
const routes=[
 ['duel',11,'1v1',t('Çifte tetik','Crossfire'),t('Sıra beklemeden hareket et ve ateş et.','Move and fire at the same time.')],
 ['team',10,'2v2',t('Ekip düellosu','Team duel'),t('Takım arkadaşının siperini onar.','Repair your teammate’s cover.')],
 ['survival',12,t('8 OYUNCU','8 PLAYERS'),t('Son kalan','Survival'),t('Daralan alanda hayatta kal.','Outlast your rivals in a shrinking arena.')],
 ['last',9,'1v1',t('Son mermi','Last bullet'),t('Siperler yıkılır. İlk isabet kazanır.','No cover. The first hit wins.')]
];
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const btn=(a,b,c='')=>`<button type="button" data-do="${a}" class="${c}">${b}</button>`;
const tabs=[t('MODLAR','MODES'),t('SINIF & GECE','CLASS & NIGHT'),t('DÜNYA KUPASI','WORLD CUP')];
export function createOps({hub,bot,online,beep,quick}){
 const trigger=document.querySelector('#operations');
 let ui,body,seq=0,tab=0,busy=false,board,group='players';
 trigger.onclick=()=>{beep();open(0)};
 function open(index){
  if(!ui){
   ui=document.createElement('dialog');ui.id='ops';ui.setAttribute('aria-labelledby','ops-title');
   ui.innerHTML=`<div class="opsHead"><h2 id="ops-title">${t('CANLI MODLAR','LIVE MODES')} <small>V105</small></h2>
    <button data-do="exit" aria-label="${t('Kapat','Close')}"><svg><use href="#ico-close"/></svg></button></div>
    <div class="opsNav">${tabs.map((title,i)=>btn('tab'+i,title)).join('')}</div>
    <div class="opsBody"></div><div class="opsMsg" role="status"></div>`;
   document.body.append(ui);body=ui.querySelector('.opsBody');
   ui.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b){beep();act(b.dataset.do)}});
   ui.oncancel=e=>{e.preventDefault();close()};
   ui.onkeydown=e=>e.stopPropagation();
  }
  if(!ui.open)ui.showModal();change(index);
 }
 function close(){seq++;busy=false;ui.close()}
 function status(msg){ui.querySelector('.opsMsg').textContent=msg}
 function change(index){
  tab=index;seq++;busy=false;status('');body.scrollTop=0;
  ui.querySelectorAll('.opsNav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  if(index===2){body.innerHTML='';return fetchBoard('board')}
  draw();
 }
 function draw(){
  const kit=hub.loadout(),role=kit.role||0;
  const kitRow=`<div class="opsKit">${btn('gear',`<img src="${skyline(kit.map)}" alt=""><span>${t(arenas[kit.map])} <em>›</em></span>`)}
    ${btn('tab1',labels[role][0]+' · '+(kit.night?t('Gece','Night'):t('Gündüz','Day'))+'  ›')}</div>`;
  if(tab===0){
   body.innerHTML=`<div class="opsModes">${routes.map(([k,n,a,b,c])=>btn(k,`<img src="${skyline(n)}" alt=""><small>${a}</small><strong>${b}</strong><span>${c}</span>`)).join('')}</div>`+
    kitRow+`<p>${t('Bir mod seçip Hızlı Eşleşme’ye dokun. 5 saniyede boş kalan yerleri botlar doldurur.','Pick a mode and tap Quick Match. Bots fill open spots after 5 seconds.')}</p>`+
    btn('tab2','<svg><use href="#ico-cup"/></svg> '+t('HAFTALIK DÜNYA KUPASI','WEEKLY WORLD CUP')+'  ›','opsGold');
  }else if(tab===1){
   body.innerHTML=`<div class="opsRoles">${labels.map(([title,desc,path],i)=>btn('role'+i,`<svg viewBox="0 0 24 24"><path d="${path}"/></svg><div><strong>${title}</strong><span>${desc}</span></div>`,i===role?'picked':'')).join('')}</div>
    <div class="opsPair">${btn('day',t('GÜNDÜZ','DAY'),!kit.night?'picked':'')}${btn('night',t('GECE HAREKÂTI','NIGHT OPS'),kit.night?'picked':'')}</div>
    <p>${t('Seçimin kaydedilir. Klasik düelloda gece görüşü ile termal arasında geçiş yap. Kırmızı panoları, yakıt varillerini veya vinçteki sarı yükü hedef al. Patlayıcı mermi zincirleme hasar verir.','Your choice is saved. Switch between night vision and thermal in classic duels. Target red power boxes, fuel drums or yellow crane cargo. Use a blast round to set off a chain reaction.')}</p>
    ${kitRow}${btn('quick',t('HIZLI EŞLEŞME','QUICK MATCH'),'opsGold')}<div class="opsPair">${btn('bot',t('BOTA KARŞI','VS BOT'))}${btn('online',t('ARKADAŞINLA OYNA','PLAY WITH A FRIEND'),'opsGold')}</div>`;
  }
 }
 async function fetchBoard(op,extra={}){
  if(busy)return;
  const n=++seq;busy=true;status(t('Bağlanıyor…','Connecting…'));
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const {key}=await hub.account();
   if(seq!==n)return;
   const res=await fetch(apiURL('/api/world'),{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({key,op,...extra})});
   const data=await res.json();
   if(seq!==n)return;
   if(!res.ok)throw Error(data.error);
   board=data;
   for(const entry of board.medals)hub.prize(entry);
   status('');drawBoard();
  }catch(err){
   if(seq!==n)return;
   const errors={title:t('Klan adı 3–18 karakter olmalı.','Use 3–18 characters for your clan name.'),code:t('Kodu kontrol et. Klan dolu olabilir.','Check the code. The clan may be full.'),member:t('Zaten bir klana üyesin.','You already belong to a clan.')};
   status(errors[err.message]||t('Bağlantı kurulamadı. Yeniden dene.','Connection failed. Try again.'));
   if(!body.children.length)body.innerHTML=btn('tab2',t('TEKRAR DENE','TRY AGAIN'),'opsGold');
  }finally{clearTimeout(timeout);if(n===seq)busy=false}
 }
 function drawBoard(){
  const {end,self,clan,medals}=board,rows=board[group];
  const closing=new Date(end).toLocaleString(lang==='tr'?'tr-TR':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const select=[['players',t('Oyuncular','Players')],['countries',t('Ülkeler','Countries')],['teams',t('Klanlar','Clans')]];
  body.innerHTML=`<div class="opsBanner"><svg><use href="#ico-cup"/></svg><div><strong>${self.score} ${t('puan','points')} · ${self.cups} ${t('kupa','cups')}</strong><div>${t('Haftanın bitişi','Week ends')} · ${closing}</div></div>${btn('tab2','↻','opsReload')}</div>
   <p>${t('Lig galibiyeti 10, kupa turu 15, final zaferi 50 puan. İlk üç oyuncuya her pazartesi 500, 300 ve 150 altın. Puan için maçta en az bir isabet gerekir.','Earn 10 for a ranked win, 15 for a cup round or 50 for winning the final. Every Monday the top three get 500, 300 and 150 gold. Games need at least one hit to count.')}</p>
   <div class="opsPair">${btn('ranked',t('LİGDE YARIŞ','PLAY RANKED'),'opsGold')}${btn('cup',t('8 KİŞİLİK KUPA','8-PLAYER CUP'))}</div>
   ${medals.length?`<p class="opsMedal">★ ${t('Haftalık podyum','Weekly podium')} · ${medals.length} × &nbsp; ${t('Son ödül','Latest prize')} +${medals[0].gold} ${t('altın','gold')}</p>`:''}
   <div class="opsPair">${select.map(([id,title])=>btn(id,title,id===group?'picked':'')).join('')}</div>
   ${group==='teams'?clan?`<div class="opsClan"><div><strong>${esc(clan.title)} · ${clan.members}/32</strong><br>${btn('copy',esc(clan.code)+' ⧉')}</div>${btn('leave',t('Ayrıl','Leave'))}</div>`:
     `<div class="opsPair"><input maxlength="18" placeholder="${t('Klan adı','Clan name')}" id="clanTitle">${btn('create',t('KLAN KUR','CREATE CLAN'))}</div>
     <div class="opsPair"><input maxlength="8" placeholder="${t('Davet kodu','Invite code')}" id="clanCode">${btn('join',t('KATIL','JOIN'))}</div>`:''}
   <div class="opsTable">${rows.map((r,i)=>`<div class="${r.me?'mine':''}"><b>${i+1}</b><span>${esc(r.name)} ${esc(r.country)}</span><small>${r.cups?'★ '+r.cups:''}</small><strong>${r.score}</strong></div>`).join('')||`<p>${t('Henüz puan yok. İlk galibiyeti sen al.','No points yet. Take the first win.')}</p>`}</div>`;
 }
 async function act(action){
  if(action==='exit')return close();
  if(action.startsWith('tab'))return change(+action.slice(3));
  if(action.startsWith('role')||action==='night'||action==='day'){
   const k=hub.loadout();
   hub.configure(action.startsWith('role')?+action.slice(4):k.role||0,action==='night'?1:action==='day'?0:k.night||0);
   return draw();
  }
  if(['players','countries','teams'].includes(action)){group=action;status('');return drawBoard()}
  if(action==='create')return fetchBoard(action,{title:ui.querySelector('#clanTitle').value});
  if(action==='join')return fetchBoard(action,{code:ui.querySelector('#clanCode').value});
  if(action==='copy'){
   const code=board.clan.code;
   try{await navigator.clipboard.writeText(code);status(t('Klan kodu kopyalandı.','Clan code copied.'))}catch{status(code)}
   return;
  }
  if(action==='leave'){
   const target=ui.querySelector('[data-do=leave]');
   target.dataset.do='confirm';target.textContent=t('Ayrılmayı onayla','Confirm leave');return;
  }
  if(action==='confirm')return fetchBoard('leave',{code:board.clan.code});
  if(routes.some(r=>r[0]===action)){
   const n=++seq;
   try{
    const {openRush}=await import('./rush.js');
    if(n!==seq)return;
    close();openRush({mode:action,loadout:hub.loadout(),name:hub.player(),onClose:()=>open(0),
      onResult:({won,shots,heads,id})=>hub.earn(won,id,shots,heads)});
   }catch{if(n===seq)status(t('Mod yüklenemedi. Tekrar dene.','Unable to load mode. Please retry.'));else open(0)}
   return;
  }
  close();
  if(action==='quick')quick();else if(action==='bot')bot();else if(action==='online')online();else hub.open(action);
 }
}
