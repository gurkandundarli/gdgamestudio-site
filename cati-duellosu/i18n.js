// Match copy is keyed by the Turkish text. Never translate player-provided text.
const pref='catiduello.language';
function language(){
 try{
  const url=new URL(location.href);
  if(['tr','en'].includes(url.searchParams.get('lang')))return url.searchParams.get('lang');
 }catch{}
 try{if(localStorage.getItem(pref)==='en')return 'en'}catch{}
 return 'tr';
}
export const lang=language();
const catalog={
 'Kapadokya · Şafak':'Cappadocia · Dawn','İstanbul Boğazı':'Bosphorus Yachts','Karadeniz Yaylaları':'Black Sea Highlands','İsviçre Alpleri':'Swiss Alps','Rio de Janeiro':'Rio de Janeiro','Şanghay':'Shanghai','Norveç Fiyortları':'Norwegian Fjords','Avustralya':'Australia','Kanada · Yangın Hattı':'Canada · Fireline','Dolomitler · BMW GS':'Dolomites · BMW GS',
 'YÖN DEĞİŞTİR':'CHANGE LANES','VİRAJA GİR':'LEAN INTO THE TURN',
 'Boğaz Köprüsü': 'Bosphorus Bridge', 'Formula': 'Formula', 'Süper Tankerler': 'Supertankers', 'Yanardağ': 'Volcano', 'Amazon': 'Amazon', 'Uzay İstasyonu': 'Space Station', 'Kargo Uçakları': 'Cargo Planes', 'Çöl Rallisi': 'Desert Rally',
 'İstanbul Otoyolu': 'Istanbul Highway', 'Alp Kayak Merkezi': 'Alpine Ski Resort', 'Hortum': 'Tornado', 'Korsan Gemileri': 'Pirate Ships', 'Şantiye': 'Construction Site', 'Ay Yüzeyi': 'Moon Surface', 'Siber Şehir': 'Cyber City', 'Savaş Jetleri': 'Fighter Jets', 'Tsunami': 'Tsunami', 'Orta Çağ Kalesi': 'Medieval Castle',
 'Antalya Sahil Yolu': 'Antalya Coast', 'Gize Piramitleri': 'Giza Pyramids', 'Japon Tapınağı': 'Japanese Temple', 'Amazon Şelalesi': 'Amazon Falls', 'Antarktika': 'Antarctica', 'Lav Nehri': 'Lava River', 'Mars Kolonisi': 'Mars Colony', 'Lunapark': 'Funfair', 'Las Vegas': 'Las Vegas', 'Vahşi Batı': 'Wild West', 'Toroslar · BMW GS': 'Taurus Mountains · BMW GS',
 'Motosikletler':'Motorcycles','Savaş Gemileri':'Warships','Serbest Düşüş':'Freefall','Kapadokya':'Cappadocia','Çöken Gökdelen':'Falling Tower',
 'OPERASYONLAR':'OPERATIONS','ATÖLYE':'WORKSHOP','HARİTA TASARLA':'MAP EDITOR','GÖREVLER':'MISSIONS',
 'Teleferik':'Cable Cars','Gökdelen Vinçleri':'Skyline Cranes','Uçaklar':'Airplanes','Petrol Platformu':'Oil Rigs','CANLI MODLAR':'LIVE MODES',
 'Beş yetenek · Mühendise iki onarım':'Five abilities · Engineers get two repairs',
 'SEN':'YOU','Duraklat':'Pause','Maç menüsü':'Match menu','DELİCİ':'PIERCE','PATLAYICI':'BLAST',
 'Oyuncu profili':'Player profile','PROFİL':'PROFILE','ARKADAŞINLA OYNA':'PLAY WITH A FRIEND',
 'HIZLI EŞLEŞME':'QUICK MATCH','BOTA KARŞI':'VS BOT','TURNUVA':'TOURNAMENT',
 'Oyuncu menüsü':'Player menu','CEPHANELİK':'ARMORY','İSTANBUL':'ISTANBUL','MAĞAZA':'SHOP','LİDERLER':'LEADERS','SIRALAMA':'RANKINGS',
 'SOSYAL':'SOCIAL','SEZON':'SEASON','Sosyal · Takımlar, arkadaşlar ve izleme':'Social · Teams, friends and spectating',
 'Nasıl oynanır?':'How to play','Sesi kapat':'Mute','Sesi aç':'Unmute','Tam ekran':'Full screen','Tam ekrandan çık':'Exit full screen',
 'Kapat':'Close','Nişan al':'Take aim','Üç mermini kullan':'Use your three shots','Sipere geç':'Take cover',
 'Silahını cephanelikten seç. Delici siperden geçer, patlayıcı yan blokları da kırar. İkisini de maçta birer kez kullan. Normal mermi için tekrar dokun.':'Pick a weapon in the armory. Pierce shoots through cover and Blast breaks adjacent blocks. Use each once per match. Tap again for normal ammo.',
 'Beş yetenek · Maçta birer kez':'Five abilities · One use each per match',
 'Hücumda Odak ile yakınlaş. Savunmada Atıl ile hızla kaç, Sis ile görüşü kapat, Sahte Hedef ile şaşırt veya Onarım ile siperini yenile.':'On attack, use Focus to zoom in. On defense, Dash to dodge, use Smoke to block sight, deploy a Decoy or Repair your cover.',
 'Turuncu kutuyu vur':'Shoot the orange crate',
 'Patlama bitişik siper sütunlarını da yıkar.':'The blast also destroys the columns of cover next to it.',
 'ANA MENÜ':'MAIN MENU','NASIL OYNANIR?':'HOW TO PLAY','DURAKLATILDI':'PAUSED','KAZANDIN!':'YOU WIN!','KAYBETTİN':'YOU LOST',
 'ANLADIM':'GOT IT','DEVAM ET':'RESUME','TEKRAR OYNA':'PLAY AGAIN',
 'Nişan almak için parmağını sürükle, ateş etmek için bırak. Hedefe doğrudan da dokunabilirsin.':'Drag to aim and release to fire. You can also tap your target.',
 'Fareyle nişan alıp tıkla. Klavyede yön tuşlarıyla nişan al, boşluk tuşuyla ateş et.':'Aim with the mouse and click to shoot, or use the arrow keys to aim and Space to fire.',
 'Sağa veya sola sürükle. Kırmızı lazeri takip et ve atıştan önce kaç.':'Drag left or right. Watch the red laser and dodge before the shot.',
 'A / D veya yön tuşlarını kullan. Kırmızı lazeri takip et ve atıştan önce kaç.':'Use A / D or the arrow keys. Watch the red laser and dodge before the shot.',
 'ÇEVRİM İÇİ MAÇ':'ONLINE MATCH','MAÇTAN AYRIL':'LEAVE MATCH','Maç devam ediyor. Ayrılırsan rakibin kazanır.':'The match is still live. If you leave, your opponent wins.',
 'SİPERE GEÇ':'TAKE COVER','RAKİP ATIŞTA':'UNDER FIRE','ATIŞ SIRASI SENDE':'YOUR TURN',
 'Lazerden kaçmak için yana sürükle':'Swipe sideways to dodge','A / D veya ← → ile siper değiştir':'Switch cover with A / D or ← →',
 'Nişan alıp bırak veya hedefe dokun':'Aim and release or tap the target','Nişan al ve tıkla':'Aim and click',
 'SİPER DAĞILDI':'COVER BLASTED','SİPER KIRILDI':'COVER BROKEN','ISKA':'MISS','KAFA VURUŞU':'HEADSHOT','GÖVDE':'BODY HIT',
 'İSABET':'HIT','RAKİP ISKALADI':'OPPONENT MISSED','SİPER AL':'TAKE COVER','HAZIRLAN':'GET READY',
 'Hemen yana kay!':'Dodge now!','Kaç!   A / D   veya   ← →':'Dodge!   A / D   or   ← →',
 'TURNUVAYA DÖN':'BACK TO CUP','YENİ RAKİP':'NEW OPPONENT',
 'Sonuç turnuva tablosuna işlendi.':'The tournament bracket has been updated.','Lig puanın güncellendi.':'Your rating has been updated.',
 'RAKİP BEKLENİYOR…':'WAITING…','RÖVANŞ':'REMATCH','Bağlantı süresi doldu.':'Connection timed out.',
 'Rakibin odadan ayrıldı.':'Your opponent left the room.','Rakibin rövanş istiyor.':'Your opponent wants a rematch.',
 'Rakibinin de rövanşı kabul etmesi gerekiyor.':'Waiting for your opponent to accept the rematch.',
 'İkiniz de rövanş isterseniz yeni maç başlar.':'A new match starts if you both agree to a rematch.',
 'Yeniden bağlanılıyor…':'Reconnecting…','Rakibin bağlantısı bekleniyor…':'Waiting for your opponent to reconnect…',
 'Oda kuruluyor…':'Creating room…','Odaya katılıyorsun…':'Joining room…','Odaya dönüyorsun…':'Rejoining room…',
 'Bu oda dolu. Arkadaşından yeni bir kod iste.':'This room is full. Ask your friend for a new code.',
 'Bu kodla bir oda bulunamadı. Kodu kontrol et.':'Room not found. Check your code.',
 'Bu oda artık açık değil. Yeni bir oda kurabilirsin.':'This room has expired. Create a new one.',
 'Oda bilgileri geçersiz. Lütfen tekrar dene.':'Invalid room details. Please try again.',
 'Bu oturum sona erdi. Yeni bir oda kurabilirsin.':'Your session has expired. Create a new room.',
 'Arkadaşın odadan ayrıldı. Yeni bir oda kurabilirsin.':'Your friend left the room. Create a new one.',
 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.':'Server unreachable. Check your connection and try again.',
 'ODA KUR':'CREATE ROOM','VEYA':'OR','ODA KODUYLA KATIL':'JOIN WITH A CODE','Altı karakterli oda kodu':'Six-character room code',
 'KATIL':'JOIN','ODA KODU':'ROOM CODE','Oda kodunu kopyala':'Copy room code','Arkadaşın bekleniyor…':'Waiting for your friend…',
 'LİNKİ KOPYALA':'COPY LINK','ODAYI KAPAT':'CLOSE ROOM','Kopyalanacak metin':'Text to copy','DAVET ET':'INVITE',
 'Odayı kapat':'Close room','Bağlanıyor…':'Connecting…','Bağlantı kurulamadı. Tekrar dene.':'Could not connect. Please try again.',
 'Seçili metni basılı tutarak kopyala.':'Press and hold the selected text to copy it.',
 'Oda kodu kopyalandı.':'Room code copied.','Davet bağlantısı kopyalandı.':'Invitation link copied.',
 'İstanbul':'Istanbul','Venedik':'Venice','Alpler':'Alps','Ekspres':'Express','Helikopter':'Helicopter','Sürat Tekneleri':'Speedboats','Tır Konvoyu':'Truck Convoy',
 'Dengeli':'Balanced','Seri atış':'Rapid fire','Ağır':'Heavy','Uzak görüş':'Long range','Taktik':'Tactical'
};
export function t(text,en){
 if(lang==='tr'||!text)return text;
 if(en!=null)return en;
 if(Object.hasOwn(catalog,text))return catalog[text];
 return text.replace(/^(\d+)\. TUR$/,'ROUND $1').replace(/^(\d+)\. tur$/,'Round $1')
  .replace(/^(\d+) sn$/,'$1 s').replace(/^(KAFA VURUŞU|GÖVDE|İSABET|SİPER AL|HAZIRLAN)(?=\s+[−·])/,s=>catalog[s])
  .replace(/ isabet/g,' hits').replace(/(\d+) kafa vuruşu/g,(_,n)=>n+(n==='1'?' headshot':' headshots')).replace(/ altın/g,' gold');
}
function translateNode(node){
 if(node.nodeType===3){
  const source=node.data.trim(),translated=t(source);
  if(source!==translated)node.data=node.data.replace(source,()=>translated);
 }else if(node.nodeType===1){
  for(const attr of ['aria-label','title','placeholder']){
   const value=node.getAttribute(attr);
   if(value&&value!==t(value))node.setAttribute(attr,t(value));
  }
  for(const child of node.childNodes)translateNode(child);
 }
}
export function localize(root){
 if(lang==='en'&&root)translateNode(root);
}
export function initLanguage(){
 document.documentElement.lang=lang;
 const toggle=document.querySelector('#language');
 toggle.onclick=()=>{
  const next=lang==='tr'?'en':'tr';
  const url=new URL(location.href);
  try{localStorage.setItem(pref,next);url.searchParams.delete('lang')}
  catch{url.searchParams.set('lang',next)}
  location.replace(url.href);
 };
 if(lang==='tr')return;
 toggle.textContent='TR';
 toggle.setAttribute('aria-label','Switch to Turkish');
 toggle.title='Türkçe';
 localize(document.querySelector('#game'));
 const meta=document.querySelector('meta[name=description]');
 if(meta)meta.content='Join a quick match. If no rival connects in 5 seconds, play a bot. Private rooms are available for friends.';
 // Only these text fields are written by the match loop. Player names, forms,
 // room codes, team rosters and social UI are deliberately outside this list.
 if(typeof MutationObserver==='undefined')return;
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='attributes')localize(record.target);
   else for(const node of record.addedNodes)localize(node);
  }
 });
 for(const id of ['round','mode','clock','connection','result','callout','hint','title','resume','exit','stats','onlineNote','aimtext','movetext','pause','sound','full']){
  const field=document.querySelector('#'+id);
  if(field)observer.observe(field,{childList:true,subtree:true,attributeFilter:['aria-label']});
 }
}
