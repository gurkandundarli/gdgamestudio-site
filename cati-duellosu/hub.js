import {findMatch} from './match86.js';
import {t,initLanguage,lang} from './i18n.js';
import {season,level,recordMatch,claim,seasonPage} from './season.js';
import {apiURL} from './endpoint.js';
import {weapons,arenas,kit,skyline} from './rules.js';
import {preview} from './preview.js';

const q=s=>document.querySelector(s);
const key='catiduello.v7';
const league=n=>n<950?t('Bronz','Bronze'):n<1050?t('Gümüş','Silver'):n<1150?t('Altın','Gold'):n<1300?t('Platin','Platinum'):n<1500?t('Elmas','Diamond'):t('Efsane','Legend');
import {faces,studio,studioEdit,studioState} from './studio55.js';
const paints=[t('Fildişi','Ivory'),t('Mavi akım','Blue Current'),t('Kor','Ember'),t('Siyah altın','Black Gold')];
const prices={skin:[0,100,150,150,220,350,0,130,180,220,270,320],paint:[0,75,125,200]};
const swatches={skin:['#3f5676','#9549f8','#ffdf90','#86b946','#d8ecf8','#433650','#fa6040','#7569ed','#188f96','#f14682','#eba244','#82c8ff'],paint:['#f4f4e7','#00faec','#d42735','#ffb128']};
const sky=[t('Boğaz • Gündüz','Strait • Day'),t('Neon • Yağmur','Neon • Rain'),t('Çöl • Gün batımı','Desert • Dusk'),t('Kanallar • Öğle','Canals • Noon'),t('Zirve • Kar','Peak • Snow'),t('Trenin hızını izle','Track the train'),t('Sallanmayı takip et','Watch the sway'),t('Dalga ritmini izle','Time the waves'),t('Araçlara dikkat','Watch the trucks'),t('Buzul hattı','Glacier run'),t('Gün batımı','Golden hour'),t('Bulutların üstünde','Above the clouds'),t('Açık deniz','Offshore'),t('Sahil otoyolu','Coastal highway'),t('Fırtına hattı','Storm front'),t('Paraşütünü aç','Deploy your chute'),t('Sıcak hava balonları','Hot air balloons'),t('10 sn arayla çöküş','Collapse every 10 s'),t('Köprü • Alacakaranlık','Bridge • Dusk'),t('Sahil pisti','Coastal circuit'),t('Dev dalgalar','Giant swells'),t('Lav ve kül','Lava and ash'),t('Yağmur ormanı','Rainforest'),t('Sıfır yerçekimi','Zero gravity'),t('Açık rampalar','Open ramps'),t('Kum tepeleri','Rolling dunes'),
 t('Trafik • Gün batımı','Traffic • Sunset'),
 t('Kar • Teleferik','Snow • Cable cars'),
 t('Fırtına • Enkaz','Storm • Debris'),
 t('Top ateşi • Dalgalar','Cannons • Waves'),
 t('Vinçler • Yükler','Cranes • Freight'),
 t('Meteor • Düşük yerçekimi','Meteors • Low gravity'),
 t('Hologram • Yağmur','Holograms • Rain'),
 t('Bulutlar • Sürat','Clouds • Speed'),
 t('Dalga • Sel','Wave • Flood'),
 t('Kuleler • Kuşatma','Towers • Siege'),
 t('Spor otomobiller','Sports cars'),
 t('Kum fırtınası','Sandstorm'),
 t('Kiraz çiçekleri','Cherry blossom'),
 t('Asma köprüler','Rope bridges'),
 t('Buz kütleleri','Ice floes'),
 t('Volkanik kayalar','Volcanic rocks'),
 t('Kızıl fırtına','Red dust storm'),
 t('Dönme dolap','Ferris wheels'),
 t('Cam asansörler','Glass elevators'),
 t('Posta arabaları','Stagecoaches'),
 t('Dağ geçidi','Mountain pass')];
const titles={season:t('SEZON','SEASON'),gear:t('CEPHANELİK','ARMORY'),shop:t('MAĞAZA','SHOP'),profile:t('PROFİL','PROFILE'),board:t('LİDERLER','LEADERS'),ranked:t('LİG MAÇI','RANKED MATCH'),cup:t('TURNUVA','TOURNAMENT')};
const errors={invalid:t('Takma adı, iki harfli ülke kodunu veya katılım kodunu kontrol et.','Check the nickname, two-letter country code or entry code.'),unauthorized:t('Bu profil artık geçerli değil.','This profile is no longer valid.'),not_found:t('Turnuva bulunamadı. Kodu kontrol et.','Tournament not found. Check the code.'),full:t('Bu turnuva dolu veya başlamış.','This tournament is full or has started.'),active:t('Devam eden bir maçın veya turnuvan var. Profilinden geri dön.','You have an active match or tournament. Return from your profile.'),expired:t('Bu turnuva kapandı veya bekleme süresi doldu.','This tournament has closed or timed out.'),busy:t('Sunucu meşgul. Tekrar dene.','Server busy. Try again.')};
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const button=(id,label,css='gold')=>'<button type="button" class="hb '+css+'" data-action="'+id+'">'+label+'</button>';
const emblem='<svg viewBox="0 0 24 24"><use href="#ico-cup"/></svg>';
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}

export function createHub({beep,enter,workshop}){
 const box=q('#hub'),content=q('#hubContent'),notice=q('#hubMessage');
 initLanguage();
 const db=read();
 let earnedXP=0;
 db.kit=kit(db.kit);db.owned=Array.isArray(db.owned)?db.owned:['skin0','paint0'];
 if(!db.owned.includes('skin6'))db.owned.push('skin6');
 db.coins=Number.isSafeInteger(db.coins)?db.coins:125;
 const loadout=()=>({...db.kit});
 let page='',seq=0,poll,stopView,tryKit,section='map',country='',assigned=null;
 let account=null,lastCup='',studioView=studioState();
 if(!Array.isArray(db.outfits))db.outfits=[];
 db.outfits[db.kit.skin]=db.kit.look||0;
 function save(){
  const pass=season(db);
  try{localStorage.setItem(key,JSON.stringify(db))}catch{}
  q('#currentGear').textContent=t(arenas[db.kit.map]).toLocaleUpperCase(lang);
  q('#level').textContent=level(pass);
  const ready=level(pass)-pass.claimed.length;
  q('#season').classList.toggle('available',ready>0);
  q('#season').setAttribute('aria-label',t('Sezon, seviye ','Season, level ')+level(pass)+(ready?t(', ödül hazır',', reward available'):''));
  q('#season').title=ready?t('Ödülünü al','Claim your reward'):t('Sezon ve günlük görevler','Season and daily quests');
  q('#coins').textContent=db.coins;
  q('#playerTag').textContent=db.profile?.name||t('PROFİL','PROFILE');
 }
 save();
 function earn(win,id,shots,heads){
  earnedXP=0;
  if(!shots||id&&db.paid?.includes(id))return 0;
  if(id)db.paid=[...(db.paid||[]).slice(-49),id];
  const value=(win?40:15)+Math.min(heads,5)*5;
  earnedXP=recordMatch(db,win,heads);
  db.coins+=value;save();return value;
 }
 function draw(html){
  stopView?.();stopView=null;notice.textContent='';
  lastCup='';content.innerHTML=html;
 }
 function status(text){notice.textContent=text}
 function close(){
  clearTimeout(poll);seq++;stopView?.();stopView=null;
  if(box.open)box.close();page='';
 }
 function go(room){
  close();enter(room);
 }
 box.addEventListener('cancel',e=>{e.preventDefault();close()});
 q('#hubClose').onclick=close;
 box.addEventListener('click',e=>{if(e.target===box)q('#hubClose').onclick()});
 content.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
  beep();act(el.dataset.action);
 });
 content.addEventListener('submit',e=>{e.preventDefault();act(e.target.dataset.submit)});
 for(const k of Object.keys(titles))if(k!=='ranked')q('#'+k).onclick=()=>{beep();open(k)};
 function showSeason(){
  const scroll=content.scrollTop;
  draw(seasonPage(db,{paint1:paints[1],skin3:faces[3],skin5:faces[5],skin10:faces[10]})+
    '<div class="actions">'+wallet()+button('store',t('MAĞAZA','SHOP'),'plain')+'</div>');
  content.scrollTop=scroll;
  clearTimeout(poll);
  poll=setTimeout(()=>{if(page==='season'){save();showSeason()}},86400000-Date.now()%86400000+50);
 }
 function wallet(){return '<span class="money"><i>★</i> '+db.coins+' '+t('altın','gold')+'</span>'}
 function tabs(options,active){
  return '<div class="hubtabs">'+options.map(([k,name])=>button('tab-'+k,name,k===active?'tab active':'tab')).join('')+'</div>';
 }
 function gear(){
  const shop=page==='shop',k=section,i=tryKit[k],id=k+i;
  const gun=weapons[tryKit.weapon],map=tryKit.map;
  const owned=!shop||(prices[k][i]===0||db.owned.includes(id)),price=shop?prices[k][i]:0;
  if(shop&&k==='skin'){
   stopView=studio({k:tryKit,v:studioView,db,price,owned,draw,wallet,root:content,prices:prices.skin});
   return;
  }
  const names=k==='paint'?paints:k==='map'?arenas:weapons.map(w=>w.name);
  const mapTab=k==='map';
  let html=tabs(shop?[['skin',t('Karakterler','Characters')],['paint',t('Kaplamalar','Finishes')]]:[['map',t('Haritalar','Maps')],['weapon',t('Silahlar','Weapons')],['workshop',t('Atölye','Workshop')]],k);
  if(mapTab){
   html+='<div class="mapgrid">'+arenas.map((label,n)=>[label,n]).sort((a,b)=>(b[1]===46)-(a[1]===46)||(b[1]>=47)-(a[1]>=47)||(b[1]>=36)-(a[1]>=36)).map(([label,n])=>'<button type="button" class="maptile '+(n===map?'picked':'')+'" data-action="pick-'+n+'" style="background-image:linear-gradient(transparent 15%,#051226eb),url('+(n===46?'toros75.avif':skyline(n))+')"><span>'+t(label)+'<small>'+(n>=36?t('YENİ · ','NEW · '):'')+sky[n]+'</small></span>'+(map===n?'<i>✓</i>':'')+'</button>').join('')+'</div>';
  }else{
   html+='<div class="kitgrid"><div class="displaycase"><div id="model"></div><strong>'+names[i]+'</strong></div><div class="itemrows">'+names.map((label,n)=>{
    const available=shop?db.owned.includes(k+n):true;
    const detail=shop?(db.kit[k]===n?t('Kuşanıldı','Equipped'):available?t('Sende','Owned'):'★ '+prices[k][n]):t(weapons[n].role);
    const dot=shop?'<i class="swatch" style="background:'+swatches[k][n]+'"></i>':'';
    return button('pick-'+n,'<b>'+dot+label+'</b><small>'+detail+'</small>','item '+(i===n?'picked':''));
   }).join('')+'</div></div>';
  }
  if(k==='weapon')html+='<div class="metrics"><span>' + t('Baş','Head') + '<b>'+gun.head+'</b></span><span>' + t('Gövde','Body') + '<b>'+gun.body+'</b></span><span>' + t('Atış arası','Shot interval') + '<b>'+(gun.bolt/1000).toLocaleString(lang)+' '+t('sn','s')+'</b></span><span>' + t('Dürbün','Scope') + '<b>×'+gun.zoom.toLocaleString(lang)+'</b></span></div>';
  if(shop)html+='<div class="collect"><span>'+t('Koleksiyon','Collection')+'</span><b>'+names.filter((_,n)=>db.owned.includes(k+n)).length+' / '+names.length+'</b></div>'+
  '<p class="tip">' + t('Görünüm gücünü değiştirmez. Maç bitirerek altın kazan.','Cosmetics have no effect on power. Finish matches to earn gold.') + '</p>';
  if(shop){
   const missing=price-db.coins;
   html+='<small class="spinTip">'+t('Önizlemeyi döndürmek için sürükle.','Drag the preview to rotate.')+'</small>';
   if(!owned&&missing>0){
    html+='<div class="shortfall">'+t(missing+' altın eksik','Short by '+missing+' gold')+
     button('rewards',t('SEZON ÖDÜLLERİ','SEASON REWARDS'),'plain')+'</div>';
   }
  }
  if(mapTab)html+='<p class="tip">' + t('Bot maçında ve kurduğun özel odada bu harita açılır. Lig ve kupada iki oyuncunun seçimi arasından kura çekilir.','Use this map against bots or when hosting a private room. Ranked and cup matches choose randomly between both selections.') + '</p>';
  const equipped=db.kit[k]===i;
  html+='<div class="actions">'+(shop?wallet():'')+button(owned?'equip':'buy',!owned?t(price+' ALTINA AL','BUY · ★ '+price):equipped?t('TAMAM','DONE'):shop?t('KUŞAN','EQUIP'):t('SEÇ','SELECT'))+'</div>';
  draw(html);
  if(shop&&!owned&&price>db.coins)content.querySelector('[data-action=buy]').disabled=true;
  if(!mapTab){
   stopView=preview(q('#model'),{...tryKit,name:tryKit.tag||faces[tryKit.skin]});
   if(lang==='en')q('#model canvas')?.setAttribute('aria-label','Character preview. Drag or use the arrow keys to rotate.');
  }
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
  if(!account)account=request('profile').catch(e=>{
   if(e.message==='unauthorized'&&!db.profile)return request('profile');
   throw e;
  }).finally(()=>account=null);
  return account;
 }
 function profile(r){
  const p=db.profile;
  assigned=r.room;
  draw('<div class="rankhero">'+emblem+'<div><strong>'+league(p.rating)+t(' Lig',' League')+'</strong><small>'+p.rating+t(' puan',' points')+'</small></div>'+wallet()+'</div>'+
   '<div class="metrics"><span>' + t('Galibiyet','Wins') + '<b>'+p.wins+'</b></span><span>' + t('Mağlubiyet','Losses') + '<b>'+p.losses+'</b></span><span>' + t('Seri','Streak') + '<b>'+p.streak+'</b></span></div>'+
   '<div class="actions">'+button('history',t('SON MAÇLARIM','RECENT MATCHES'),'plain')+'</div>'+
   '<form data-submit="save"><div class="fields"><label>' + t('Takma ad','Nickname') + '<input id="nickname" autocomplete="off" maxlength="16" value="'+esc(p.name)+'"></label><label>' + t('Ülke kodu','Country code') + '<input id="country" maxlength="2" value="'+esc(p.country)+'"></label></div>'+
   '<p class="tip">' + t('Takma adın ve ülke kodun sıralamada görünür. Misafir profiline bu cihazdan erişebilirsin.','Your nickname and country code appear on the leaderboard. Your guest profile is stored on this device.') + '</p>'+
   '<div class="actions">'+(r.room||r.cup?button('backgame',r.room?t('MAÇA DÖN','RETURN TO MATCH'):t('TURNUVAYA DÖN','BACK TO CUP'),'plain'):'')+'<button class="hb gold">' + t('KAYDET','SAVE') + '</button></div></form>');
 }
 function board(r){
  const rows=r.board;
  draw(tabs([['world',t('Dünya','World')],['tr','Türkiye']],country?'tr':'world')+
   (rows.length?'<div class="ranklist"><div class="ranking cols"><span>#</span><span>' + t('Oyuncu','Player') + '</span><span>' + t('G / M','W / L') + '</span><span>' + t('Puan','Rating') + '</span></div>'+rows.map((v,i)=>'<div class="ranking '+(v.me?'mine':'')+'"><b>'+(i+1)+'</b><button class="inspect89" data-action="history-'+v.player+'">'+esc(v.name)+'<small>'+esc(v.country)+' · '+league(v.rating)+' ›</small></button><span>'+v.wins+' / '+v.losses+'</span><b>'+v.rating+'</b></div>').join('')+'</div>':'<p class="empty">' + t('Henüz sıralamaya giren yok. İlk lig maçını tamamla ve burada yerini al.','No players ranked yet. Finish a ranked match to appear here.') + '</p>')+
   '<div class="actions">'+button('rank',t('LİG MAÇI BUL','FIND RANKED MATCH'))+'</div>');
 }
 async function history89(player){
  const n=++seq,back=page;
  draw('<p class="empty">'+t('Maçlar yükleniyor…','Loading matches…')+'</p>');
  try{
   const {rival:p,recent}=await request('history',{player});
   if(n!==seq)return;
   const accuracy=x=>x.shots?Math.round(x.hits*100/x.shots)+'%':'—';
   const rate=Math.round(100*p.wins/Math.max(p.wins+p.losses,1));
   const rows=recent.map(x=>'<div class="round89"><b class="'+(x.won?'won':'')+'">'+(x.won?'+':'')+x.points+'</b><span>'+esc(x.name)+'<small>'+t(arenas[x.map])+
    ' · '+new Date(x.played).toLocaleDateString(lang,{day:'numeric',month:'short'})+'</small></span><strong>'+accuracy(x)+'<small>'+x.hits+'/'+x.shots+' · '+x.heads+' HS</small></strong></div>').join('');
   draw('<div class="rankhero">'+emblem+'<div><strong>'+esc(p.name)+'</strong><small>'+league(p.rating)+' · '+p.rating+' · '+esc(p.country)+'</small></div></div>'+
    '<div class="metrics"><span>'+t('G / M','W / L')+'<b>'+p.wins+' / '+p.losses+'</b></span><span>'+t('Kazanç','Win rate')+'<b>'+rate+'%</b></span><span>'+t('Seri','Streak')+'<b>'+p.streak+'</b></span></div>'+
    '<h3>'+t('Son lig ve kupa maçları','Recent league and cup matches')+'</h3>'+
    (rows||'<p class="tip">'+t('Bu sürümden itibaren gerçek oyuncularla tamamlanan maçlar burada görünür.','Completed human matches since this update appear here.')+'</p>')+
    '<div class="actions">'+button('to-'+back,t('GERİ','BACK'),'plain')+button('rank',t('LİG MAÇI BUL','FIND RANKED MATCH'))+'</div>');
  }catch(e){if(n===seq)failure(e)}
 }
 function publicPlay(mode){
  const n=seq,p=db.profile;
  if(mode==='ranked')draw('<div class="rankhero">'+emblem+'<div><strong>'+league(p.rating)+'</strong><small>'+p.rating+t(' puan',' points')+'</small></div></div>');
  findMatch({mode,key:p.key,name:p.name,loadout:loadout(),
   title:mode==='ranked'?titles.ranked+' · '+league(p.rating):t('Çatı Kupası','Rooftop Cup'),
   onCancel(){if(n===seq&&mode==='ranked')close()},
   onMatch:data=>{
    if(n!==seq)return;
    if(mode==='ranked')return go(data);
    db.cup=data.cup;save();
    draw('<p class="empty">'+t('Turnuva başlıyor…','Tournament starting…')+'</p>');
    run('cup',{code:data.cup},n);
   }});
 }
 function cupHome(){
  draw('<div class="rankhero">'+emblem+'<div><strong>' + t('Çatı Kupası','Rooftop Cup') + '</strong><small>' + t('8 oyuncu · Tek eleme · 3 tur','8 players · Single elimination · 3 rounds') + '</small></div></div>'+
   '<div class="actions">'+button('quickcup',t('HIZLI EŞLEŞME','QUICK MATCH'))+button('makecup',t('TURNUVA KUR','CREATE TOURNAMENT'),'plain')+'</div><p class="tip">' + t('Kupaya davet edildiysen altı karakterli turnuva kodunu gir.','Have an invitation? Enter the six-character tournament code.') + '</p>'+
   '<form data-submit="joincup" class="join"><input id="cupcode" autocomplete="off" maxlength="6" aria-label="'+t('Turnuva kodu','Tournament code')+'" placeholder="'+t('KOD','CODE')+'"><button class="hb plain">' + t('KATIL','JOIN') + '</button></form>'+
   (db.cup?'<div class="actions">'+button('previous',t('SON TURNUVAYI GÖR','LAST TOURNAMENT'),'plain')+'</div>':''));
 }
 function cup(c){
  const who=i=>esc(c.players[i]?.name||'—')+(i===c.me?t(' (sen)',' (you)'):'');
  const done=c.status==='finished',waiting=c.status==='waiting';
  db.cup=c.code;save();
  let html=c.quick?'':'<div class="cupbar"><strong>'+esc(c.code)+'</strong>'+button('copy',t('KODU KOPYALA','COPY CODE'),'plain')+'</div>';
  if(waiting)html+='<p class="tip">'+c.players.length+' / 8 '+t('hazır. Bu ekranı açık tut. Sekizinci oyuncu katılınca maçlar başlar.','ready. Keep this screen open. Matches start when all eight players join.')+'</p><div class="participants">'+Array.from({length:8},(_,i)=>'<div><b>'+(i+1)+'</b>'+who(i)+'</div>').join('')+'</div>';
  else{
   html+='<h3>'+(done?t('Şampiyon · ','Champion · ')+who(c.champion):c.eliminated?t('Elendin','Eliminated'):t('Diğer maçlar bekleniyor','Waiting for other matches'))+'</h3>';
   html+=c.rounds.map((r,i)=>'<div class="bracket"><b>'+[t('Çeyrek final','Quarterfinals'),t('Yarı final','Semifinals'),'Final'][i]+'</b>'+r.map(m=>'<div><span class="'+(m.winner===m.a?'adv':'')+'">'+who(m.a)+'</span> / <span class="'+(m.winner===m.b?'adv':'')+'">'+who(m.b)+'</span></div>').join('')+'</div>').join('');
  }
  html+='<div class="actions">'+(done||c.eliminated?button('newcup',t('TURNUVA MENÜSÜ','TOURNAMENT MENU')):button('leavecup',t('TURNUVADAN AYRIL','LEAVE TOURNAMENT'),'plain'))+'</div>';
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
   if(op==='cupLeave'){delete db.cup;save();close();return}
   if(op==='board'){board(r);return}
   if(op==='save'){profile(r);status(t('Profil kaydedildi.','Profile saved.'));return}
   if(r.cup){
    cup(r.cup);
    if(r.cup.status!=='finished')poll=setTimeout(()=>run('cup',{code:r.cup.code},n),2100);
   }
  }catch(e){if(n===seq)failure(e)}
 }
 function failure(e){
  clearTimeout(poll);
  if(e.message==='expired'||e.message==='not_found'){delete db.cup;save()}
  const msg=errors[e.message]||t('Sunucuya ulaşılamadı. Bağlantını kontrol et.','Server unreachable. Check your connection.');
  if(e.message==='invalid'&&page==='profile'&&q('#nickname')){status(msg);return}
  draw('<p class="empty">'+msg+'</p><div class="actions">'+button('retry',t('TEKRAR DENE','TRY AGAIN'))+'</div>');
 }
 async function open(kind,showLast=false){
  close();page=kind;const n=seq;
  q('#hubTitle').textContent=titles[kind];box.dataset.page=kind;
  if(!box.open)box.showModal();
  content.scrollTop=0;
  if(kind==='season'){save();showSeason();return}
  if(kind==='gear'||kind==='shop'){
   studioView=studioState();tryKit=loadout();section=kind==='gear'?'map':'skin';gear();return;
  }
  draw('<p class="empty">' + t('Bağlanılıyor…','Connecting…') + '</p>');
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
   if(kind==='ranked')return publicPlay('ranked');
   if(showLast&&db.cup)return run('cup',{code:db.cup});
   cupHome();
  }catch(e){if(n===seq)failure(e)}
 }
 function act(action){
  if(page==='shop'&&section==='skin'){
   studioView.scroll=content.querySelector('.scroll55')?.scrollTop||0;
   if(studioEdit(action,tryKit,studioView)){
    gear();content.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});return;
   }
  }
  if(action==='tab-workshop'){close();workshop?.();return}
  if(action==='rewards'&&page==='shop')return open('season');
  if(action==='store'&&page==='season')return open('shop');
  if(action.startsWith('claim-')&&page==='season'){
   const ok=claim(db,action.slice(6,13),Number(action.slice(14)));
   save();showSeason();status(ok?t('Ödül alındı.','Reward claimed.'):t('Ödül alınamadı.','Reward unavailable.'));return;
  }
  if(action==='history'||action.startsWith('history-'))return history89(action==='history'?undefined:Number(action.slice(8)));
  if(action==='to-profile'||action==='to-board')return open(action.slice(3));
  if(action==='quickcup')return publicPlay('cup');
  if(action==='retry')return open(page);
  if(action==='rank')return open('ranked');
  if(action==='backgame')return assigned?go(assigned):open('cup');
  if(action==='save')return run('save',{name:q('#nickname').value.trim(),country:q('#country').value.trim().toUpperCase()});
  if(action==='makecup'||action==='joincup'){
   const code=action==='joincup'?q('#cupcode').value.trim().toUpperCase():undefined;
   if(action==='joincup'&&!/^[A-Z0-9]{6}$/.test(code))return status(t('Altı karakterli bir kod gir.','Enter a six-character code.'));
   draw('<p class="empty">' + t('Turnuva açılıyor…','Opening tournament…') + '</p>');
   return run(action==='makecup'?'cupCreate':'cupJoin',{code,loadout:loadout()});
  }
  if(action==='copy'){
   if(!navigator.clipboard?.writeText)return status(t('Turnuva kodu ','Tournament code ')+db.cup);
   navigator.clipboard.writeText(db.cup).then(()=>status(t('Kod kopyalandı.','Code copied.'))).catch(()=>status(t('Turnuva kodu ','Tournament code ')+db.cup));return;
  }
  if(action==='previous'||action==='leavecup'||action==='newcup'){
   clearTimeout(poll);seq++;
   if(action==='newcup')return cupHome();
   return run(action==='previous'?'cup':'cupLeave',{code:db.cup});
  }
  if(action.startsWith('tab-')){
   const k=action.slice(4);
   if(page==='board'){country=k==='tr'?'TR':'';seq++;return run('board',{country})}
   studioView=studioState();tryKit=loadout();section=k;gear();return;
  }
  if(action.startsWith('pick-')){
   const index=Number(action.slice(5));
   if(section==='skin'){
    tryKit.look=db.outfits[index]||0;
    Object.assign(studioView,{pose:-1,angle:2.81,variant:0});
   }
   tryKit[section]=index;gear();
   content.querySelector('[data-action="pick-'+index+'"]')?.focus({preventScroll:true});return;
  }
  if(action==='buy'){
   if(page!=='shop')return;
   const i=tryKit[section],price=prices[section][i];
   if(db.owned.includes(section+i))return gear();
   if(db.coins<price)return status(t('Bu görünüm için '+(price-db.coins)+' altın daha gerekiyor.','You need '+(price-db.coins)+' more gold for this item.'));
   db.coins-=price;db.owned.push(section+i);
  }
  if(action==='equip'||action==='buy'){
   if(page==='shop'&&!db.owned.includes(section+tryKit[section]))return;
   db.kit=kit(tryKit);db.outfits[db.kit.skin]=db.kit.look||0;save();
   if(action==='buy'){gear();status(t('Satın alındı ve kuşanıldı.','Purchased and equipped.'));return}
   close();
  }
 }
 return {loadout,earn,open,
  configureLuggage(luggage){db.kit=kit({...db.kit,luggage});save()},
  configureBike(bike){db.kit=kit({...db.kit,bike});save()},
  configureGear(gear){db.kit=kit({...db.kit,gear});save()},
  chooseArena(map,night){db.kit=kit({...db.kit,map,night});save()},
  promote(id,gold){if(!db.ribbons?.includes(id)){db.ribbons=[...(db.ribbons||[]),id];db.coins+=gold;save()}},
  configure(role,night){db.kit=kit({...db.kit,role,night});save()},
  identity:()=>db.profile?.key,player:()=>db.profile?.name||'',
  prize(entry){if(!entry || db.prizes?.includes(entry.week))return;db.prizes=[...(db.prizes||[]),entry.week];db.coins+=entry.gold;save()},
  xp:()=>earnedXP,account:async()=>(await getAccount()).profile,afterCup(){open('cup',true)}};
}
