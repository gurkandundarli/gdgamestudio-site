import {t} from './i18n.js';
import {rideOptions} from './race85.js';
import {openGarage75,bikes75} from './garage75.js';
import {arenas,skyline,arenaCap,ridesBike,openLane} from './rules.js';
import {mapCode,readMap} from './mapcode.js';
import {deviceVideo,storeVideo} from './video.js';
import {openMission} from './mission.js';
import {preview} from './preview.js';
import {openGhost} from './ghost.js';

const tabs=[['tour',t('Arenalar','Arenas')],['missions',t('Görevler','Missions')],['story',t('Hikâye','Story')],['editor',t('Harita','Editor')],['ghost',t('Hayalet','Ghost')]];
const missions={
 windows:[1,t('Gizli nişancı','Hidden sniper'),t('Tara, ateş et, yer değiştir.','Scan, shoot, relocate.')],
 hunt:[3,t('Avcı ve kaçak','Hunter & fugitive'),t('Sisle izini kaybettir.','Vanish in the smoke.')],
 coop:[4,t('İkili operasyon','Joint operation'),t('İşaretle, saldırıyı kes.','Mark and intercept.')],
 convoy:[8,t('Konvoy baskını','Convoy assault'),t('Zırhın zayıf noktasını vur.','Hit the weak spot.')],
 stealth:[10,t('Gece sızması','Night infiltration'),t('Işığa yakalanmadan röleleri devre dışı bırak.','Disable the relays outside the searchlight.')],
 siege:[0,t('Kuşatma','Siege'),t('Sıhhiyecileri durdur, üç dalgayı püskürt.','Stop the medics. Hold for three waves.')]
};
const story=[
 ['windows',0,0,t('İlk sinyal','First signal'),t('Boğaz’daki sevkiyatı bir gözcü izliyor. Pencerelerdeki parıltıyı iki kez vur.','A watcher is tracking the shipment on the Bosphorus. Hit the glint twice.')],
 ['hunt',3,0,t('Kırmızı atkı','Red scarf'),t('Kanal kıyısındaki kuryeyi bul. Roller değiştiğinde kalabalıkta izini kaybettir.','Find the courier by the canal. When roles switch, lose your tail in the crowd.')],
 ['coop',4,0,t('Dağ geçidi','Mountain pass'),t('Kurye bir koordinat bıraktı. Eşinle nöbet değiştirerek geçidi üç dalga boyunca savun.','The courier left coordinates. Trade duties with your partner and hold the pass for three waves.')],
 ['convoy',8,0,t('Kayıp sevkiyat','Missing cargo'),t('Kayıp kasalar otoyolda. Kamyonları ve hava desteğini durdur.','The missing crates are on the road. Stop the trucks and their air support.')],
 ['windows',1,1,t('Neon izleri','Neon trail'),t('Kasalar boş çıktı. Tokyo’daki sahte alıcıyı gözetleyen nişancıyı bul.','The crates were empty. Find the sniper watching the decoy buyer in Tokyo.')],
 ['hunt',2,1,t('Son tanık','Last witness'),t('Tanık kaçıyor. Kırmızı atkıyı gözden kaçırma, sonra kendi kimliğini gizle.','The witness is on the move. Track the red scarf, then conceal your identity.')],
 ['coop',12,1,t('Açık deniz','Open sea'),t('Sinyal platformdan geliyor. Takım arkadaşınla kalkanı koru ve yolu aç.','The signal leads to the rig. Protect your shared shield and clear the route.')],
 ['convoy',14,0,t('Son uçuş','Last flight'),t('Filo limana giriyor. Son konvoyu durdur ve kaçış helikopterini indir.','The fleet is entering port. Stop the last convoy and down the escape helicopter.')]
];
const extras=[t('Virajlarda sürücünün hareketini takip et.','Follow your driver through the bends.'),t('Dalga yükselirken atışını zamanla.','Time your shots with the swell.'),t('16 saniye içinde paraşütünü aç.','Deploy your parachute within 16 seconds.'),t('Balonun yükselişini hesaba kat.','Watch the climb of your balloon.'),t('Her 10 saniyede bir kenarlar çöker.','The edges give way every 10 seconds.'),
 t('Boğaz üzerinde sallanan bakım platformlarından düello yap.','Duel on suspended platforms above the strait.'),
 t('Viraja girerken pilotun eğilişini takip et.','Watch the driver lean into the bend.'),
 t('Güverteye vuran dalgalara dikkat et.','Watch waves break across the decks.'),
 t('Kül bulutları arasında sarsıntıyı bekle.','Time the tremors under the ash cloud.'),
 t('Yağmur perdesinin ardından rakibini takip et.','Track your rival through the rain.'),
 t('Rüzgârsız yörüngede parçaların süzülüşünü izle.','Debris drifts in a windless orbit.'),
 t('Bulutların üzerinde açık kargo rampalarından nişan al.','Aim from open cargo ramps above the clouds.'),
 t('Kum tepesinden atlarken rakibini takip et.','Track your rival over the dunes.'),
 t('Trafiğin arasından geçen motosikletlerde düello yap.','Duel on motorcycles weaving through traffic.'),
 t('Teleferikler karşılaşırken hedefini takip et.','Track your rival as the cable cars cross.'),
 t('Hortumun savurduğu araçların arasından nişan al.','Aim between cars caught in the vortex.'),
 t('Direkler kırılırken güvertenin eğimini takip et.','Watch the deck tilt as the masts splinter.'),
 t('Vinçlerin taşıdığı konteynerlerden ateş et.','Shoot from cargo containers suspended by cranes.'),
 t('Meteor yağmuru altında rüzgârı hesaba katmadan nişan al.','Take a windless shot under a meteor shower.'),
 t('Uçan araçlar ve hologramların arasında hedefini bul.','Find your rival among aircars and holograms.'),
 t('Bulutların üzerinde jetin yatışını takip et.','Follow the bank of your jet above the clouds.'),
 t('Su yükselirken çatılardan rakibini izle.','Track your rival from the rooftops as the water rises.'),
 t('Kale surları yıkılmadan düelloyu bitir.','Finish the duel before the ramparts crumble.'),
 t('Spor otomobillerle sahil virajlarına gir.','Race sports cars along the twisting coast.'),
 t('Sütunlar kum fırtınasında devrilirken hedefini izle.','Track your rival as columns fall in the sandstorm.'),
 t('Çiçeklerin arasından tapınağın ahşap siperlerine nişan al.','Aim through falling petals at wooden cover.'),
 t('Şelalenin üzerinde köprünün salınımını takip et.','Read the swing of the bridge above the falls.'),
 t('Buzlar kırılırken iki ayrı kütle üzerinde düello yap.','Duel on two drifting slabs of fractured ice.'),
 t('Erimiş kayanın üzerinden savrulan parçaları izle.','Watch for debris above the molten rock.'),
 t('Kızıl tozun içinde, düşük yerçekimi altında düello yap.','Duel in a red dust storm under low gravity.'),
 t('Dönme dolapların kabinleri karşılaştığında ateş et.','Shoot when the two Ferris wheel cabins meet.'),
 t('Neonlar arasında yükselen cam asansörden nişan al.','Aim from a glass elevator above the neon skyline.'),
 t('Kanyonda yan yana giden posta arabalarından düello yap.','Duel from side-by-side stagecoaches in the canyon.'),
 t('Artçı koltuğundan ateş et. Virajda rakibin yatışını takip et.','Fire from the pillion seat. Follow your rival through the bend.'),
 t('Gün doğarken yükselen balonlardan vadiye bak.','Rise with the balloons as the valley catches the morning sun.'),
 t('Yatlar Boğaz’ı geçerken dalgaların ritmini izle.','Read the wake as two yachts cross the Bosphorus.'),
 t('Dağ yollarında sisin arasından rakibini takip et.','Track the other off-roader through the highland mist.'),
 t('Çığdan kaçan kar motosikletlerinden düello yap.','Outrun an avalanche on snowmobiles.'),
 t('Teleferikler körfezin üstünde kesişirken nişan al.','Take aim as cable cars cross above the bay.'),
 t('Neon ışıklarının altında cam köprüleri parçala.','Shatter glass on the neon skyline.'),
 t('Kuzey ışıkları altında iki sürat teknesinden nişan al.','Duel from speedboats under the northern lights.'),
 t('Toz fırtınasında yarış kamyonlarını takip et.','Track the rally trucks through the dust storm.'),
 t('Alevler vadiden yükselirken konvoyu koru.','Defend your convoy as flames race across the valley.'),
 t('Dağ geçidinde artçı koltuğundan nişan al.','Ride pillion through the switchbacks and take aim.')];
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('sr.'+key))??def}catch{return def}};
const write=(key,data)=>{try{localStorage.setItem('sr.'+key,JSON.stringify(data));return true}catch{return false}};
const rank=n=>Math.min(3,Math.floor(n/2));
const reward=i=>50+10*i;
const art=n=>'style="--scene:url('+(n===46?'toros75.avif':skyline(n))+')"';
const icon=id=>'<svg aria-hidden="true"><use href="#ico-'+id+'"/></svg>';
const btn=(action,label,css='',extra='')=>'<button type="button" data-x="'+action+'" class="'+css+'" '+extra+'>'+label+'</button>';
const zoomIcon='<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
const active=b=>' aria-pressed="'+!!b+'"';
const basic=()=>Array.from({length:15},(_,i)=>arenaCap(i));
export function createExpedition({hub,beep,workshop,classic,acquire}){
 const ui=document.createElement('dialog');
 ui.className='xp';ui.setAttribute('aria-label',t('Operasyonlar','Operations'));
 ui.innerHTML='<header><h2>'+t('OPERASYONLAR','OPERATIONS')+' <sup>V135</sup></h2>'+
  btn('workshop',icon('gear')+t('Atölye','Workshop'),'xp-chip')+btn('video',zoomIcon,'xp-chip','aria-label="'+t('Grafik ayarları','Graphics settings')+'"')+
  btn('exit',icon('close'),'xp-chip','aria-label="'+t('Kapat')+'"')+'</header><nav>'+
  tabs.map(([key,label])=>btn(key,label)).join('')+'</nav><div class="xp-main"></div>';
 const body=ui.querySelector('.xp-main'),q=s=>body.querySelector(s);
 document.body.append(ui);
 let page,cleanup,design,notice='',debrief='',choice=46,windDir=1;
 const completed=()=>{const n=read('progress35',0);return Number.isInteger(n)&&n>=0&&n<=story.length?n:0};
 const maps=()=>{const saved=read('maps35',[]);return Array.isArray(saved)?saved.filter(c=>readMap(c)&&mapCode(readMap(c))===c).slice(0,6):[]};
 const clear=()=>{cleanup?.();cleanup=null};
 const close=()=>{clear();ui.close()};
 ui.oncancel=e=>{e.preventDefault();close()};
 function open(tab='missions',code,restore=false){
  const preserveLight=restore||ui.open&&["tour","garage"].includes(page);
  if(!preserveLight&&["tour","garage"].includes(tab))atNight=hub.loadout().night||0;
  page=tab;clear();
  for(const b of ui.querySelectorAll('nav button,button[data-x="video"]'))b.setAttribute('aria-pressed',b.dataset.x===page);
  if(!ui.open)ui.showModal();
  body.replaceChildren();body.scrollTop=0;
  if(tab==='garage'){
   if(Number.isInteger(code)&&ridesBike(code))choice=code;
   if(!ridesBike(choice))choice=46;
   cleanup=openGarage75(body,hub,acquire,choice,atNight);return;
  }
  if(tab==='tour'){
   if(Number.isInteger(code)&&arenas[code])choice=code;
   return tour();
  }
  if(tab==='ghost'){cleanup=openGhost({container:body,hub,beep,code});return}
  if(tab==='story')return campaign();
  if(tab==='video')return settings();
  if(tab==='editor'){
   if(code){design=readMap(code);notice=design?t('Harita yüklendi.','Map loaded.'):t('Geçersiz harita kodu.','Invalid map code.')}
   const kit=hub.loadout();
   design??={map:openLane(kit.map)?0:kit.map,night:kit.night||0,layout:basic(),boxes:3,mounts:0};
   return editor();
  }
  dashboard();
 }
 function tour(){
  // Keep action controls visible while browsing, including on small phones.
  const current=[56,47,48,49,50,51,52,53,54,55];
  const rest=Array.from({length:47},(_,i)=>46-i);
  const cards=items=>items.map(i=>btn('pick-'+i,'<b>'+t(arenas[i])+'</b>','xp-map',art(i)+active(choice===i))).join('');
  body.innerHTML='<div class="tour65"><div class="spot65"><div><small></small><h3></h3><p></p></div>'+btn('garage',t('Motosiklet seç','Choose a bike'),'openBay75')+'</div>'+
   '<div class="tourList65"><h4>'+t('Öne çıkanlar','Featured')+'　<span>10</span></h4><div class="xp-arenas">'+cards(current)+'</div>'+
   '<h4>'+t('Diğer arenalar','More arenas')+'　<span>47</span></h4><div class="xp-arenas">'+cards(rest)+'</div></div>'+
   '<div class="tourActions65">'+btn('night65','','xp-cta')+btn('train',t('Bota karşı','Vs bot'),'xp-cta')+btn('friend',t('Arkadaşınla oyna','Play with a friend'),'xp-cta')+btn('quick',t('Hızlı eşleşme','Quick match'),'xp-cta gold')+'</div></div>';
  route();
 }
 let atNight=0;
 function dashboard(){
  const progress=completed();
  const pilot=hub.loadout(),chapter=story[Math.min(progress,7)];
  // A real loadout on the briefing screen, with its own wind controls. Changing
  // the preview wind never alters match conditions for either player.
  const chips=Array.from({length:8},(_,i)=>'<i class="'+(i<progress?'done':i===progress?'current':'')+'"></i>').join('');
  body.innerHTML='<div class="xp-stage" style="--scene:url('+skyline(chapter[1])+')">'+
   btn('story','<small>'+t('HİKÂYE','STORY')+'　'+progress+' / 8</small><strong>'+t('Kayıp Sinyal','Lost Signal')+'</strong><span>'+ (progress===8?t('Tamamlandı','Completed'):t(arenas[chapter[1]])+' · '+chapter[3])+'</span><div class="xp-chain">'+chips+'</div><em>'+ (progress===8?t('Tekrar oyna','Play again'):progress?t('Devam et','Resume'):t('Hikâyeye başla','Start story'))+'　›</em>','xp-story-link')+
   '<div class="xp-pilot"></div>'+btn('wind','','xp-wind','title="'+t('Önizlemede rüzgârın yönünü çevir','Reverse wind in preview')+'"')+'</div>'+
   '<div class="xp-grid xp-modes">'+Object.entries(missions).map(([mode,[map,title,desc]],i)=>btn('go-'+mode,
    '<small>'+icon(i<2?'target':'pair')+(i<2?'1 VS 1':t('2 KİŞİ · TAKIM','2P · CO-OP'))+'</small><strong>'+title+'</strong><span>'+desc+'</span>','xp-mission','style="--scene:url(op-'+mode+'.webp);--tint:'+['#fc91bf','#ffdc8f','#76ffe3','#ffb465','#a1faff','#ffdb96'][i]+';"')).join('')+'</div>'+
    '<h3>'+t('Düello arenaları','Duel arenas')+' · V135</h3><div class="xp-fleet55"><div class="xp-arenas">'+[46,56,47,48,49,50,51,52,53,54,55,36,37,38,39,40,41,42,43,44,45,26,27,28,29,30,31,32,33,34,35,18,19,20,21,22,23,24,25,13,14,15,16,17].map(i=>btn('pick-'+i,t(arenas[i]),'xp-map',art(i)+active(choice===i))).join('')+'</div><div class="xp-route"></div></div>';
  route();windLabel();
  cleanup=preview(q('.xp-pilot'),pilot,{hero:true,wind:()=>windDir*8});
 }
 function windLabel(){
  const wind=q('.xp-wind');
  wind.textContent=(windDir===1?'→':'←')+'  8 m/s';
  wind.setAttribute('aria-label',wind.title+' · '+wind.textContent);
 }
 function route(){
  for(const e of body.querySelectorAll('.xp-map'))e.setAttribute('aria-pressed',e.dataset.x==='pick-'+choice);
  if(page==='tour'){
   q('.spot65').style.setProperty('--scene','url('+(choice===46?'toros75.avif':skyline(choice))+')');
   q('.spot65 small').textContent=(choice>=46?'V135  /  APEX':'SCOPE RIVALS')+'   ·   '+String(choice+1).padStart(2,'0')+' / '+arenas.length;
   q('.spot65 h3').textContent=t(arenas[choice]);
   q('.openBay75').hidden=!ridesBike(choice);
   q('.spot65 p').textContent=ridesBike(choice)?bikes75[hub.loadout().bike||0].slice(0,2).join(' '):extras[choice-13]||t('Nişan al, ateş et ve siper değiştir.','Aim, shoot and move between cover.');
   const toggle=q('[data-x=night65]');
   toggle.textContent=atNight?t('☾ Gece','☾ Night'):t('☀ Gündüz','☀ Day');
   toggle.setAttribute('aria-pressed',!!atNight);
   q('.spot65').classList.toggle('night',!!atNight);
   return;
  }
  q('.xp-route').innerHTML='<p><b>'+t(arenas[choice])+'</b> · '+extras[choice-13]+'</p><div class="xp-flex">'+btn('train',t('Bota karşı','Vs bot'),'xp-cta')+btn('friend',t('Arkadaşınla oyna','Play with a friend'),'xp-cta')+btn('quick',t('Hızlı eşleşme','Quick match'),'xp-cta gold')+'</div>';
 }
 function campaign(){
  const n=completed(),tier=rank(n);
  const badge=[t('Acemi','Rookie'),t('Gözcü','Scout'),t('Uzman','Specialist'),t('Usta','Master')][tier];
  const rows=story.map(([mode,map,night,title,line],i)=>{
   const current=i===Math.min(n,7);
   return btn('chapter-'+i,'<b>'+(i<n?'✓':'0'+(i+1))+'</b><div><small>'+t(arenas[map])+' · '+missions[mode][1]+(night?' ◆ '+t('Gece','Night'):'')+'</small><strong>'+title+'</strong>'+(current||i<n?'<span>'+line+'</span>':'')+'</div><em>'+(i>n?t('Kilitli','Locked'):i<n?'↻':'★ '+reward(i)+' ›')+'</em>',
    'xp-episode'+(current?' now':''),'style="--scene:url(op-'+mode+'.webp)"'+(i>n?' disabled':''));
  });
  body.innerHTML='<div class="xp-brief"><small>'+t('KAYIP SİNYAL','LOST SIGNAL')+' · '+n+' / 8</small><h3>'+badge+' · '+t('Bekleme süresi','Cooldown')+' '+(tier?t('−%'+tier*5,'−'+tier*5+'%'):t('standart','standard'))+'</h3><p>'+
   (n===8?t('Sevkiyat güvende. Tüm bölümleri yeniden oynayabilirsin.','The cargo is safe. Replay any chapter.'):t('Tek oyuncu · İki bölümde bir bekleme süren azalır. İlerleme bu tarayıcıya kaydedilir.','Solo · Cooldowns improve every two chapters. Progress saves in this browser.'))+
   '</p></div>'+(debrief?'<div class="xp-notice">'+debrief+'</div>':'')+rows.splice(Math.min(n,7),1)[0]+
   '<h3>'+t('Bölümler','Chapters')+'</h3>'+rows.join('');
  debrief='';
 }
 function play(mode,i){
  const solo=i!==undefined,n=completed();
  if(solo&&i>n)return;
  const loadout=hub.loadout();
  if(solo)Object.assign(loadout,{map:story[i][1],night:story[i][2],training:rank(n)});
  else loadout.map=missions[mode][0];
  close();
  openMission({mode,loadout,name:hub.player(),solo,difficulty:solo?rank(i):0,onResult:r=>{
   const gold=hub.earn(r.won,r.id,r.shots,r.heads),xp=hub.xp();
   if(!solo)return;
   const advance=r.won&&i===completed();
   const ok=!advance||write('progress35',i+1);
   if(advance)hub.promote('expedition35-'+i,reward(i));
   debrief=(r.won?t('Görev tamamlandı','Mission complete'):t('Yeniden dene','Try again'))+' · +'+xp+' XP　★ +'+(gold+(advance?reward(i):0));
   if(!ok)debrief+=' · '+t('Kayıt için tarayıcı depolamasını aç.','Enable browser storage to save.');
  },onClose:()=>open(solo?'story':'missions')});
 }
 function settings(){
  const v=deviceVideo();
  const group=(label,items,type,selected)=>'<h3>'+label+'</h3><div class="xp-flex">'+items.map(([value,title])=>btn(type+'-'+value,title,'xp-cta',active(value===selected))).join('')+'</div>';
  body.innerHTML='<div class="xp-brief"><small>'+t('3D DÜELLO','3D DUEL')+'</small><h3>'+t('Grafik ayarları','Graphics settings')+'</h3><p>'+t('Ayarlar bir sonraki düelloda geçerli olur. Sinematik mod tekrarları daha yüksek çözünürlükte çizer. Oyun sırasında akıcılığı korumak için detaylar otomatik ayarlanır.','Changes take effect in the next duel. Cinematic renders higher-resolution replays. During play, detail adapts automatically to maintain responsiveness.')+'</p></div>'+
  group(t('Kalite','Quality'),[[0,t('Ekonomik','Economy')],[1,t('Dengeli','Balanced')],[2,t('Yüksek','High')],[3,'Ultra'],[4,t('Sinematik','Cinematic')]],'quality',v.quality)+
  group(t('Kare hızı sınırı','Frame rate limit'),[30,60,90,120].map(k=>[k,k+' FPS']),'fps',v.fps)+
  group(t('Performans · FPS ve ağ','Performance · FPS and network'),[[0,t('Kapalı','Off')],[1,t('Açık','On')]],'show',+v.show)+
  group(t('Maç açılışı','Duel intro'),[[0,t('Kapalı','Off')],[1,t('Açık','On')]],'intro',+v.intro)+
  '<p class="xp-help">'+t('Sinematik modda dikey tekrarlar 1080 × 1920. 90 ve 120 FPS için uyumlu cihaz, ekran ve tarayıcı gerekir.','Cinematic renders portrait replays at 1080 × 1920. 90 and 120 FPS require a compatible device, display and browser.')+'</p>';
 }
 function status(note){const el=q('.xp-notice');if(el)el.textContent=note}
 function editor(){
  const {map,night,layout,boxes,mounts}=design,code=mapCode(design),saved=maps(),y=body.scrollTop;
  const opts=arenas.map((a,i)=>openLane(i)?'':'<option value="'+i+'" '+(i===map?'selected':'')+'>'+t(a)+'</option>').join('');
  const grid=layout.map((z,i)=>btn('cell-'+i,[2,1,0].map(k=>'<i class="'+(k>=arenaCap(i)?'void':k>=z?'empty':'')+'"></i>').join(''),'xp-tile','aria-label="'+t('Sütun','Column')+' '+(i+1)+' · '+z+'"')).join('');
  const crate=(bit)=>btn('box-'+bit,(bit===1?t('Sol','Left'):t('Sağ','Right'))+' · '+(!(boxes&bit)?t('Yok','Off'):mounts&bit?t('İçte','Inner'):t('Dışta','Outer')),'xp-cta',active(boxes&bit));
  const dots=[1,2].map(b=>boxes&b?'<b style="left:'+(50+(b===1?-1:1)*(mounts&b?10:30))+'%">✦</b>':'').join('');
  body.innerHTML='<div class="xp-flex"><select aria-label="'+t('Arena','Arena')+'">'+opts+'</select>'+btn('night',night?t('Gece','Night'):t('Gündüz','Day'),'xp-cta')+btn('reset',t('Sıfırla','Reset'),'xp-cta')+'</div>'+
   '<p class="xp-help">'+t('Yüksekliği değiştirmek için sütunlara dokun. İki taraf aynı siperlerle başlar.','Tap a column to change its height. Both players start with matching cover.')+'</p>'+
   '<div class="xp-plan '+(night?'night':'')+'" '+art(map)+'>'+grid+dots+'</div>'+
   '<div class="xp-flex"><small>'+t('Patlayıcılar','Explosives')+'</small>'+crate(1)+crate(2)+'</div>'+
   '<div class="xp-flex">'+btn('test',t('Bota karşı dene','Test vs bot'),'xp-cta')+btn('host',t('Özel oda kur','Host private game'),'xp-cta')+btn('quick',t('Hızlı eşleşme','Quick match'),'xp-cta gold')+'</div>'+
   '<div class="xp-flex"><code>'+code+'</code>'+btn('save',t('Kaydet','Save'),'xp-cta')+btn('copy',t('Linki kopyala','Copy link'),'xp-cta')+'</div>'+
   '<div class="xp-flex"><input aria-label="'+t('Harita kodu','Map code')+'" placeholder="'+t('Harita kodu','Map code')+'" autocapitalize="characters" autocomplete="off" maxlength="10">'+btn('load',t('Yükle','Load'),'xp-cta')+'</div><div class="xp-notice" role="status"></div>'+
   (saved.length?'<h3>'+t('Son kayıtlar','Saved maps')+'</h3><div class="xp-grid">'+saved.map(c=>btn('saved-'+c,t(arenas[readMap(c).map])+' · '+c,'xp-cta')).join('')+'</div>':'');
  status(notice);notice='';body.scrollTop=y;
  q('select').onchange=e=>{design.map=Number(e.target.value);editor()};
 }
 ui.addEventListener('click',async e=>{
  const b=e.target.closest('[data-x]');if(!b||b.disabled)return;
  beep();
  const a=b.dataset.x,[type,arg]=a.split('-'),i=Number(arg);
  if(a==='exit')return close();
  if(a==='wind'){windDir*=-1;windLabel();return}
  if(a==='workshop'){const last=page;close();return workshop(()=>open(last))}
  if(tabs.some(([id])=>id===a)||a==='video')return open(a);
  if(type==='go')return play(arg);
  if(type==='chapter')return play(story[i][0],i);
  if(a==='crew95'){
   b.disabled=true;
   try{
    const {openCrew95}=await import('./crew95.js');
    if(!ui.open||!b.isConnected)return;
    close();openCrew95({hub,map:choice,night:atNight,acquire,beep,back:()=>open('garage',choice,true)});
   }catch{b.disabled=false;open('garage',choice,true);status(t('Tekrar dene.','Try again.'))}
   return;
  }
  if(a==='garage')return open('garage');
  if(type==='ride'){choice=i;return open('garage')}
  if(a==='night75'){atNight=1-atNight;return open('garage')}
  if(a==='night65'){atNight=1-atNight;return route()}
  if(type==='pick'){choice=i;if(ridesBike(i))return open('garage');return route()}
  if(['quality','fps','show','intro'].includes(type)){
   storeVideo({...deviceVideo(),[type]:type==='show'||type==='intro'?!!i:i});return settings();
  }
  if(['test','host','train','friend','quick'].includes(a)){
   const data=page==='editor'?{...design,layout:[...design.layout]}:{map:choice,...(page==='garage'?{chase:rideOptions().chase}:{}),night:page==='tour'||page==='garage'?atNight:hub.loadout().night||0};
   const back=page;close();return classic(data,a==='host'||a==='friend',a==='quick'?()=>open(back,back==='editor'?undefined:choice,true):null);
  }
  if(page!=='editor')return;
  if(type==='cell')design.layout[i]=(design.layout[i]+1)%(arenaCap(i)+1);
  if(type==='box'){
   if(!(design.boxes&i)){design.boxes|=i;design.mounts&=~i}
   else if(design.mounts&i){design.boxes&=~i;design.mounts&=~i}
   else design.mounts|=i;
  }
  if(a==='night')design.night^=1;
  if(a==='reset')Object.assign(design,{layout:basic(),boxes:3,mounts:0});
  if(a==='load'||type==='saved'){
   const val=readMap(arg||q('input').value);
   if(!val)return status(t('Geçersiz harita kodu.','Invalid map code.'));
   design=val;notice=t('Harita yüklendi.','Map loaded.');
  }
  const code=mapCode(design);
  if(a==='save')notice=write('maps35',[code,...maps().filter(c=>c!==code)].slice(0,6))?t('Bu cihazda kaydedildi.','Saved on this device.'):t('Kaydedilemedi.','Save failed.');
  if(a==='copy'){
   const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('harita',code);
   try{await navigator.clipboard.writeText(u.href);status(t('Bağlantı kopyalandı.','Link copied.'))}
   catch{if(page==='editor'){q('input').value=code;q('input').select();status(t('Kodu kopyalayıp arkadaşına gönder.','Copy the code and send it to a friend.'))}}
   return;
  }
  editor();
 });
 return {open};
}
