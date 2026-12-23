import {apiURL} from './endpoint.js';
import {weapons,arenas,kit,skyline} from './rules.js';
import {preview} from './preview.js';

const q=s=>document.querySelector(s);
const key='catiduello.v7';
const league=n=>n<950?'Bronz':n<1050?'Gümüş':n<1150?'Altın':n<1300?'Platin':'Elmas';
const faces=['Kaptan','Neon','Serap','İzci','Buzul','Amiral'];
const paints=['Fildişi','Mavi akım','Kor','Siyah altın'];
const prices={skin:[0,100,150,150,220,350],paint:[0,75,125,200]};
const sky=['Boğaz • Gündüz','Neon • Yağmur','Çöl • Gün batımı','Kanallar • Öğle','Zirve • Kar'];
const titles={gear:'CEPHANELİK',shop:'MAĞAZA',profile:'PROFİL',board:'LİDERLER',ranked:'LİG MAÇI',cup:'TURNUVA'};
const errors={invalid:'Takma adı, iki harfli ülke kodunu veya katılım kodunu kontrol et.',unauthorized:'Bu profil artık geçerli değil.',not_found:'Turnuva bulunamadı. Kodu kontrol et.',full:'Bu turnuva dolu veya başlamış.',active:'Devam eden bir maçın veya turnuvan var. Profilinden geri dön.',expired:'Bu turnuva kapandı veya bekleme süresi doldu.',busy:'Sunucu meşgul. Tekrar dene.'};
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const button=(id,label,css='gold')=>'<button type="button" class="hb '+css+'" data-action="'+id+'">'+label+'</button>';
const emblem='<svg viewBox="0 0 24 24"><use href="#ico-cup"/></svg>';
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}

export function createHub({beep,enter}){
 const box=q('#hub'),content=q('#hubContent'),notice=q('#hubMessage');
 const db=read();
 db.kit=kit(db.kit);db.owned=Array.isArray(db.owned)?db.owned:['skin0','paint0'];
 db.coins=Number.isSafeInteger(db.coins)?db.coins:125;
 const loadout=()=>({...db.kit});
 let page='',seq=0,poll,stopView,queued=false,tryKit,section='map',country='',assigned=null;
 let account=null,lastCup='';
 function save(){
  try{localStorage.setItem(key,JSON.stringify(db))}catch{}
  q('#currentGear').textContent=arenas[db.kit.map].toLocaleUpperCase('tr');
  q('#coins').textContent=db.coins;
  q('#playerTag').textContent=db.profile?.name||'PROFİL';
 }
 save();
 function earn(win,id,shots,heads){
  if(!shots||id&&db.paid?.includes(id))return 0;
  if(id)db.paid=[...(db.paid||[]).slice(-49),id];
  const value=(win?40:15)+Math.min(heads,5)*5;
  db.coins+=value;save();return value;
 }
 function draw(html){
  stopView?.();stopView=null;notice.textContent='';
  lastCup='';content.innerHTML=html;
 }
 function status(text){notice.textContent=text}
 function close(silent=false){
  clearTimeout(poll);seq++;stopView?.();stopView=null;
  if(queued&&!silent){queued=false;cancelQueue()}
  if(box.open)box.close();page='';
 }
 async function cancelQueue(){
  try{const r=await request('cancel');if(r.room&&!page)go(r.room)}catch{}
 }
 function go(room){
  queued=false;close(true);enter(room);
 }
 box.addEventListener('cancel',e=>{e.preventDefault();if(queued)act('cancel');else close()});
 q('#hubClose').onclick=()=>queued?act('cancel'):close();
 box.addEventListener('click',e=>{if(e.target===box)q('#hubClose').onclick()});
 content.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
  beep();act(el.dataset.action);
 });
 content.addEventListener('submit',e=>{e.preventDefault();act(e.target.dataset.submit)});
 for(const k of Object.keys(titles))q('#'+k).onclick=()=>{beep();open(k)};
 function wallet(){return '<span class="money"><i>★</i> '+db.coins+' altın</span>'}
 function tabs(options,active){
  return '<div class="hubtabs">'+options.map(([k,name])=>button('tab-'+k,name,k===active?'tab active':'tab')).join('')+'</div>';
 }
 function gear(){
  const shop=page==='shop',k=section,i=tryKit[k],id=k+i;
  const gun=weapons[tryKit.weapon],map=tryKit.map;
  const owned=!shop||db.owned.includes(id),price=shop?prices[k][i]:0;
  const names=k==='skin'?faces:k==='paint'?paints:k==='map'?arenas:weapons.map(w=>w.name);
  const mapTab=k==='map';
  let html=tabs(shop?[['skin','Karakterler'],['paint','Kaplamalar']]:[['map','Haritalar'],['weapon','Silahlar']],k);
  if(mapTab){
   html+='<div class="mapgrid">'+arenas.map((label,n)=>'<button type="button" class="maptile '+(n===map?'picked':'')+'" data-action="pick-'+n+'" style="background-image:linear-gradient(transparent 15%,#051226eb),url('+skyline(n)+')"><span>'+label+'<small>'+sky[n]+'</small></span>'+(map===n?'<i>✓</i>':'')+'</button>').join('')+'</div>';
  }else{
   html+='<div class="kitgrid"><div class="displaycase"><div id="model"></div><strong>'+names[i]+'</strong></div><div class="itemrows">'+names.map((label,n)=>{
    const available=shop?db.owned.includes(k+n):true;
    const detail=shop?(db.kit[k]===n?'Kuşanıldı':available?'Sende':'★ '+prices[k][n]):weapons[n].role;
    return button('pick-'+n,'<b>'+label+'</b><small>'+detail+'</small>','item '+(i===n?'picked':''));
   }).join('')+'</div></div>';
  }
  if(k==='weapon')html+='<div class="metrics"><span>Baş<b>'+gun.head+'</b></span><span>Gövde<b>'+gun.body+'</b></span><span>Atış arası<b>'+(gun.bolt/1000).toLocaleString('tr')+' sn</b></span><span>Dürbün<b>×'+gun.zoom.toLocaleString('tr')+'</b></span></div>';
  if(shop)html+='<p class="tip">Görünüm gücünü değiştirmez. Maç bitirerek altın kazan.</p>';
  if(mapTab)html+='<p class="tip">Bot maçında ve kurduğun özel odada bu harita açılır. Lig ve kupada iki oyuncunun seçimi arasından kura çekilir.</p>';
  const equipped=db.kit[k]===i;
  html+='<div class="actions">'+(shop?wallet():'')+button(owned?'equip':'buy',!owned?price+' ALTINA AL':equipped?'TAMAM':shop?'KUŞAN':'SEÇ')+'</div>';
  draw(html);
  if(!mapTab)stopView=preview(q('#model'),tryKit);
 }
 async function request(op,extra={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
   const res=await fetch(apiURL('/api/career'),{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({op,key:db.profile?.key,...extra}),signal:controller.signal});
   const data=await res.json();
   if(!res.ok||data.error){
    if(data.error==='unauthorized'){delete db.profile;save()}
    throw Error(data.error||'offline');
   }
   if(data.profile){db.profile=data.profile;save()}
   return data;
  }finally{clearTimeout(timer)}
 }
 function getAccount(){
  if(!account)account=request('profile').finally(()=>account=null);
  return account;
 }
 function profile(r){
  const p=db.profile;
  assigned=r.room;
  draw('<div class="rankhero">'+emblem+'<div><strong>'+league(p.rating)+' Lig</strong><small>'+p.rating+' puan</small></div>'+wallet()+'</div>'+
   '<div class="metrics"><span>Galibiyet<b>'+p.wins+'</b></span><span>Mağlubiyet<b>'+p.losses+'</b></span><span>Seri<b>'+p.streak+'</b></span></div>'+
   '<form data-submit="save"><div class="fields"><label>Takma ad<input id="nickname" autocomplete="off" maxlength="16" value="'+esc(p.name)+'"></label><label>Ülke kodu<input id="country" maxlength="2" value="'+esc(p.country)+'"></label></div>'+
   '<p class="tip">Takma adın ve ülke kodun sıralamada görünür. Misafir profiline bu cihazdan erişebilirsin.</p>'+
   '<div class="actions">'+(r.room||r.cup?button('backgame',r.room?'MAÇA DÖN':'TURNUVAYA DÖN','plain'):'')+'<button class="hb gold">KAYDET</button></div></form>');
 }
 function board(r){
  const rows=r.board;
  draw(tabs([['world','Dünya'],['tr','Türkiye']],country?'tr':'world')+
   (rows.length?'<div class="ranklist"><div class="ranking cols"><span>#</span><span>Oyuncu</span><span>G / M</span><span>Puan</span></div>'+rows.map((v,i)=>'<div class="ranking '+(v.me?'mine':'')+'"><b>'+(i+1)+'</b><div>'+esc(v.name)+'<small>'+esc(v.country)+' · '+league(v.rating)+'</small></div><span>'+v.wins+' / '+v.losses+'</span><b>'+v.rating+'</b></div>').join('')+'</div>':'<p class="empty">Henüz sıralamaya giren yok. İlk lig maçını tamamla ve burada yerini al.</p>')+
   '<div class="actions">'+button('rank','LİG MAÇI BUL')+'</div>');
 }
 function queue(){
  const p=db.profile;queued=true;
  draw('<div class="searching"><svg><use href="#ico-target"/></svg></div><h3>Rakip aranıyor…</h3><p class="tip">'+esc(p.name)+' · '+league(p.rating)+' · '+p.rating+' puan</p><p>Başka bir oyuncu eşleşme aradığında maç otomatik başlar.</p><div class="actions">'+button('cancel','ARAMAYI İPTAL ET','plain')+'</div>');
 }
 function cupHome(){
  draw('<div class="rankhero">'+emblem+'<div><strong>Çatı Kupası</strong><small>8 oyuncu · Tek eleme · 3 tur</small></div></div>'+
   '<div class="actions">'+button('makecup','TURNUVA KUR')+'</div><p class="tip">Kupaya davet edildiysen altı karakterli turnuva kodunu gir.</p>'+
   '<form data-submit="joincup" class="join"><input id="cupcode" autocomplete="off" maxlength="6" aria-label="Turnuva kodu" placeholder="KOD"><button class="hb plain">KATIL</button></form>'+
   (db.cup?'<div class="actions">'+button('previous','SON TURNUVAYI GÖR','plain')+'</div>':''));
 }
 function cup(c){
  const who=i=>esc(c.players[i]?.name||'—')+(i===c.me?' (sen)':'');
  const done=c.status==='finished',waiting=c.status==='waiting';
  db.cup=c.code;save();
  let html='<div class="cupbar"><strong>'+esc(c.code)+'</strong>'+button('copy','KODU KOPYALA','plain')+'</div>';
  if(waiting)html+='<p class="tip">'+c.players.length+' / 8 hazır. Bu ekranı açık tut. Sekizinci oyuncu katılınca maçlar başlar.</p><div class="participants">'+Array.from({length:8},(_,i)=>'<div><b>'+(i+1)+'</b>'+who(i)+'</div>').join('')+'</div>';
  else{
   html+='<h3>'+(done?'Şampiyon · '+who(c.champion):c.eliminated?'Elendin':'Diğer maçlar bekleniyor')+'</h3>';
   html+=c.rounds.map((r,i)=>'<div class="bracket"><b>'+['Çeyrek final','Yarı final','Final'][i]+'</b>'+r.map(m=>'<div><span class="'+(m.winner===m.a?'adv':'')+'">'+who(m.a)+'</span> / <span class="'+(m.winner===m.b?'adv':'')+'">'+who(m.b)+'</span></div>').join('')+'</div>').join('');
  }
  html+='<div class="actions">'+(done||c.eliminated?button('newcup','TURNUVA MENÜSÜ'):button('leavecup','TURNUVADAN AYRIL','plain'))+'</div>';
  if(lastCup!==html){const pos=content.scrollTop;draw(html);lastCup=html;content.scrollTop=pos}
 }
 function reconnect(r,n){
  if(n!==seq)return true;
  if(r.cup){db.cup=r.cup.code;save()}
  if(r.room){go(r.room);return true}
  return false;
 }
 async function run(op,extra={},n=seq){
  try{
   const r=await request(op,extra);
   if(reconnect(r,n))return;
   if(op==='cancel'||op==='cupLeave'){queued=false;if(op==='cupLeave'){delete db.cup;save()}close(true);return}
   if(op==='board'){board(r);return}
   if(op==='save'){profile(r);status('Profil kaydedildi.');return}
   if(r.cup){
    cup(r.cup);
    if(r.cup.status!=='finished')poll=setTimeout(()=>run('cup',{code:r.cup.code},n),2100);
   }else if(op==='queue')poll=setTimeout(()=>run('queue',{loadout:loadout()},n),1900);
  }catch(e){if(n===seq)failure(e)}
 }
 function failure(e){
  clearTimeout(poll);
  if(e.message==='expired'||e.message==='not_found'){delete db.cup;save()}
  const msg=errors[e.message]||'Sunucuya ulaşılamadı. Bağlantını kontrol et.';
  if(e.message==='invalid'&&page==='profile'&&q('#nickname')){status(msg);return}
  queued=false;
  draw('<p class="empty">'+msg+'</p><div class="actions">'+button('retry','TEKRAR DENE')+'</div>');
 }
 async function open(kind,showLast=false){
  close();page=kind;const n=seq;
  q('#hubTitle').textContent=titles[kind];box.dataset.page=kind;
  if(!box.open)box.showModal();
  if(kind==='gear'||kind==='shop'){
   tryKit=loadout();section=kind==='gear'?'map':'skin';gear();return;
  }
  draw('<p class="empty">Bağlanılıyor…</p>');
  try{
   const r=await getAccount();
   if(n!==seq)return;
   if(kind==='profile'){profile(r);return}
   if(kind==='board'){country='';return run('board')}
   if(reconnect(r,n))return;
   if(r.cup){
    page='cup';q('#hubTitle').textContent=titles.cup;
    return run('cup',{code:r.cup.code});
   }
   if(kind==='ranked'){queue();return run('queue',{loadout:loadout()})}
   if(showLast&&db.cup)return run('cup',{code:db.cup});
   cupHome();
  }catch(e){if(n===seq)failure(e)}
 }
 function act(action){
  if(action==='cancel'){
   clearTimeout(poll);seq++;queued=false;draw('<p class="empty">Arama durduruluyor…</p>');return run('cancel');
  }
  if(action==='retry')return open(page);
  if(action==='rank')return open('ranked');
  if(action==='backgame')return assigned?go(assigned):open('cup');
  if(action==='save')return run('save',{name:q('#nickname').value.trim(),country:q('#country').value.trim().toUpperCase()});
  if(action==='makecup'||action==='joincup'){
   const code=action==='joincup'?q('#cupcode').value.trim().toUpperCase():undefined;
   if(action==='joincup'&&!/^[A-Z0-9]{6}$/.test(code))return status('Altı karakterli bir kod gir.');
   draw('<p class="empty">Turnuva açılıyor…</p>');
   return run(action==='makecup'?'cupCreate':'cupJoin',{code,loadout:loadout()});
  }
  if(action==='copy'){
   if(!navigator.clipboard?.writeText)return status('Turnuva kodu '+db.cup);
   navigator.clipboard.writeText(db.cup).then(()=>status('Kod kopyalandı.')).catch(()=>status('Turnuva kodu '+db.cup));return;
  }
  if(action==='previous'||action==='leavecup'||action==='newcup'){
   clearTimeout(poll);seq++;
   if(action==='newcup')return cupHome();
   return run(action==='previous'?'cup':'cupLeave',{code:db.cup});
  }
  if(action.startsWith('tab-')){
   const k=action.slice(4);
   if(page==='board'){country=k==='tr'?'TR':'';seq++;return run('board',{country})}
   tryKit=loadout();section=k;gear();return;
  }
  if(action.startsWith('pick-')){
   tryKit[section]=Number(action.slice(5));gear();return;
  }
  if(action==='buy'){
   const i=tryKit[section],price=prices[section][i];
   if(db.coins<price)return status('Bu görünüm için '+(price-db.coins)+' altın daha gerekiyor.');
   db.coins-=price;db.owned.push(section+i);
  }
  if(action==='equip'||action==='buy'){
   db.kit=kit(tryKit);save();
   if(action==='buy'){gear();status('Satın alındı ve kuşanıldı.');return}
   close();
  }
 }
 return {loadout,earn,open,afterCup(){open('cup',true)}};
}
