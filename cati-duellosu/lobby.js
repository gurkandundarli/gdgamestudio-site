import {t,localize} from './i18n.js';
// One modal for creating, joining and sharing a two-seat duel.
export function makeLobby({ create, join, cancel, back, begin }) {
  const style = document.createElement('style');
  style.textContent = `
#duelLobby {
  --edge:#07162c;
  position:fixed; inset:0; margin:auto;
  width:min(92vw,430px); max-width:96vw;
  max-height:calc(100vh - 28px);
  max-height:calc(100dvh - max(14px,env(safe-area-inset-top)) - max(14px,env(safe-area-inset-bottom)));
  padding:32px clamp(18px,6vw,32px) 26px;
  overflow:auto; overscroll-behavior:contain;
  color:#fff; -webkit-overflow-scrolling:touch;
  scrollbar-width:thin; scrollbar-color:#396787 transparent;
}
#duelLobby::backdrop {background:#051329ae; backdrop-filter:blur(5px)}
#duelLobby h2 {font-size:clamp(1.53rem,7.55vw,2.27rem);margin:0 auto 22px;line-height:1.08}
#duelLobby .quitRoom {position:absolute;right:10px;top:10px;width:37px;min-height:37px;border-radius:10px;font-size:18px}
#duelLobby .primary {display:flex;font-size:clamp(1.32rem,5.8vw,1.6rem);width:97%;height:58px;margin:0 auto}
#duelLobby .primary span {letter-spacing:.015em}
#duelLobby .roomRule {display:flex;align-items:center;gap:14px;margin:25px 0 13px;color:#bdd3e7;font:900 15px/1 var(--head);letter-spacing:.06em}
#duelLobby .roomRule::before,#duelLobby .roomRule::after {content:"";height:1px;flex:1;background:#bfe3ff36}
#duelLobby label,#duelLobby .hostLabel {display:block;font:900 1.08rem/1 var(--head);color:#71f8e9;letter-spacing:.065em;margin:0 0 11px}
#duelLobby .roomRow {display:flex;gap:10px;width:100%;align-items:stretch}
#duelLobby input {
  width:100%;min-width:0;flex:1; border-radius:10px; border:2px solid #5c849b;
  box-shadow:inset 0 3px 0 #051326; font:900 1.77rem/1 var(--head);color:#fff;
  background:#07182c;letter-spacing:.14em;text-align:center;
  padding:8px 0 8px .14em; min-height:52px;
  -webkit-user-select:text;user-select:text;-webkit-touch-callout:default; touch-action:manipulation;
}
#duelLobby input:focus {outline:none;border-color:var(--teal);box-shadow:0 0 0 3px #3ee3d322}
#duelLobby input::placeholder {color:#7992a7;letter-spacing:.17em}
#duelLobby .joinBtn {
  min-width:clamp(76px,23vw,104px);font-size:1.37rem;
  background:linear-gradient(#96fff2,#27decd 65%,#1ac6c1);color:var(--ink);
  border:3px solid var(--edge);border-radius:10px;box-shadow:0 3px 0 var(--edge),inset 0 -3px 0 #0bada9;
}
#duelLobby .joinBtn:disabled {cursor:default;color:#cbdeec;background:#2a4c68;box-shadow:0 3px 0 var(--edge);translate:0;filter:none}
#duelLobby .roomMessage {font-size:1rem;line-height:1.25;color:var(--teal);margin-top:13px}
#duelLobby .roomMessage:empty {display:none}
#duelLobby .roomMessage.warning {color:#ffb399}
#duelLobby .loading {margin:19px auto;display:flex;align-items:center;justify-content:center;gap:13px;font-size:1.1rem}
#duelLobby .loading::before {content:"";display:inline-block;width:16px;height:16px;border:3px solid #ffffff30;border-top-color:var(--teal);border-bottom-color:var(--teal);border-radius:50%;animation:roomSpin 1.25s linear infinite}
@keyframes roomSpin {to {transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#duelLobby .loading::before {animation:none}}
#duelLobby .copyCode {width:100%;position:relative;color:#fff;background:#06192d;border:2px dashed #406884;padding:13px 0;border-radius:12px;gap:12px}
#duelLobby .copyCode b {font:900 clamp(2.03rem,9.75vw,3rem)/1 var(--head);letter-spacing:.105em;padding-left:.105em}
#duelLobby .copyCode svg {font-size:19px;color:#8beee7;stroke-width:2}
#duelLobby .roomFooter {display:flex;justify-content:center;align-items:center;gap:14px;flex-wrap:wrap;margin:16px auto -8px}
#duelLobby .textBtn {min-height:44px;font-size:1.06rem;letter-spacing:.015em;gap:5px;color:#c3d9ed}
#duelLobby .textBtn svg {color:var(--teal);width:17px;height:17px}
#duelLobby .roomFooter .textBtn+.textBtn {color:#ffe4b9}
#duelLobby .watchLabel {font-size:1rem;color:#bedaf1;margin-top:12px}
#duelLobby .watchLabel b {color:#ffdc5a;letter-spacing:.08em;user-select:text}
#duelLobby .squadList {display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:9px;font-size:.94rem}
#duelLobby .squadList div {overflow:hidden;white-space:nowrap;text-overflow:ellipsis;background:#091c32;padding:7px;border-radius:6px;border-left:3px solid var(--teal)}
#duelLobby .squadList .other {border-color:#ff8066}
#duelLobby .manual {font:600 16px/1.3 Barlow,sans-serif;letter-spacing:normal;margin-top:8px;padding:8px;min-height:40px}
@media (max-width:369px){
 #duelLobby {padding-inline:16px;padding-top:41px}
 #duelLobby h2 {margin-bottom:16px}
 #duelLobby .roomFooter {gap:10px}
 #duelLobby .textBtn {font-size:.98rem}
 #duelLobby .quitRoom {top:6px;right:7px}
}
@media (max-height:435px) {
 #duelLobby {padding:17px 23px 15px}
 #duelLobby h2 {font-size:1.55rem;margin-bottom:13px}
 #duelLobby .roomRule {margin:18px 0 8px}
 #duelLobby .primary {height:46px;font-size:1.3rem}
 #duelLobby .loading {margin:11px auto;font-size:1rem}
 #duelLobby .roomFooter {margin-top:8px}
 #duelLobby .copyCode {padding:6px 0}
 #duelLobby .copyCode b {font-size:2rem}
 #duelLobby .hostLabel {margin:0 0 6px}
}`;
  document.head.append(style);
  const panel = document.createElement('dialog');
  panel.id = 'duelLobby';
  panel.className = 'dialog';
  panel.setAttribute('aria-labelledby','roomHeading');
  const copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/></svg>';
  const linkIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8 12 5a5 5 0 0 1 7 7l-3 3M15 16l-3 3a5 5 0 0 1-7-7l3-3M8.5 15.5l7-7"/></svg>';
  const shareIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-4M8 13l7 4"/></svg>';
  panel.innerHTML = `
    <button class="icon quitRoom" type="button" aria-label="Kapat"><svg aria-hidden="true"><use href="#ico-close"/></svg></button>
    <h2 id="roomHeading">ARKADAŞINLA OYNA</h2>
    <div class="roomEntry">
      <button class="primary newRoom" type="button"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="3.4" d="M12 4v16M4 12h16"/></svg>ODA KUR</span></button>
      <div class="roomRule">VEYA</div>
      <form>
        <label for="duelCode">ODA KODUYLA KATIL</label>
        <div class="roomRow">
          <input type="text" id="duelCode" placeholder="------" aria-label="Altı karakterli oda kodu" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="6">
          <button class="joinBtn" type="submit" disabled>KATIL</button>
        </div>
      </form>
    </div>
    <div class="pending loading" role="status" hidden></div>
    <div class="hostRoom" hidden>
      <div class="hostLabel">ODA KODU</div>
      <button class="copyCode" type="button" title="Oda kodunu kopyala"><b></b>${copyIcon}</button>
      <div class="watchLabel" hidden></div>
      <div class="squadList" hidden></div>
      <div class="loading" role="status">Arkadaşın bekleniyor…</div>
      <button class="primary shareRoom" type="button"><span></span></button>
      <div class="roomFooter">
        <button class="textBtn copyLink" type="button">${linkIcon}LİNKİ KOPYALA</button>
        <button class="textBtn endRoom" type="button">ODAYI KAPAT</button>
      </div>
    </div>
    <div class="roomMessage" role="status" aria-live="polite"></div>
    <input class="manual" type="text" readonly aria-label="Kopyalanacak metin" hidden>`;
  document.body.append(panel);
  const $ = selector=>panel.querySelector(selector);
  const code = $('#duelCode'), note = $('.roomMessage'), manual = $('.manual');
  const canShare = typeof navigator.share === 'function';
  $('.shareRoom span').innerHTML = canShare ? shareIcon+t('DAVET ET') : linkIcon+t('LİNKİ KOPYALA');
  localize(panel);
  $('.copyLink').hidden = !canShare;
  let mode = '', room = '', epoch=0, timer, team=false, lastRoster='';
  function message(text='',warning=false) {
    clearTimeout(timer);
    manual.hidden=true;
    note.textContent=t(text);
    note.classList.toggle('warning',warning);
    if (text && !warning) timer=setTimeout(()=>{note.textContent=''},2600);
  }
  function show(next){
    mode=next;
    ++epoch;
    message();
    $('.roomEntry').hidden = next!=='open';
    $('.hostRoom').hidden = next!=='wait';
    $('.pending').hidden = next!=='busy';
    $('.quitRoom').setAttribute('aria-label',t(next==='wait'?'Odayı kapat':'Kapat'));
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function clean(value){
    const raw = String(value||'').trim();
    const invite = raw.match(/[?&]oda=([a-z0-9]{6})(?:[&#]|$)/i);
    return (invite?invite[1]:raw).replace(/İ/g,'I').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  }
  function setCode(value) {
    code.value=clean(value);
    $('.joinBtn').disabled=code.value.length!==6;
    message();
  }
  function open(prefill=''){
    room='';
    $('#roomHeading').textContent=t('ARKADAŞINLA OYNA');
    setCode(prefill);
    show('open');
    (code.value.length===6?$('.joinBtn'):$('.newRoom')).focus({preventScroll:true});
  }
  function busy(text,quick=false){
    if(quick)$('#roomHeading').textContent=t('HIZLI EŞLEŞME');
    $('.pending').textContent=t(text||'Bağlanıyor…');
    show('busy');
    $('.quitRoom').focus({preventScroll:true});
  }
  function wait(value,watchCode='',roster=null,slot=0){
    const initial=mode!=='wait'||room!==clean(value);
    const snapshot=JSON.stringify([watchCode,roster,slot]);
    if(!initial && lastRoster===snapshot)return;
    lastRoster=snapshot;
    room=clean(value);
    team=Array.isArray(roster);
    $('.copyCode b').textContent=room;
    $('.copyCode').setAttribute('aria-label',t('Oda kodunu kopyala')+', '+room.split('').join(' '));
    const watch=$('.watchLabel'), list=$('.squadList');
    watch.hidden=!watchCode;
    if(watchCode){
      watch.textContent=t('İzleyici kodu · ','Spectator code · ');
      const tag=document.createElement('b');tag.textContent=watchCode;watch.append(tag);
    }
    list.hidden=!team;
    $('.copyLink').hidden=team||!canShare;
    $('.shareRoom').hidden=team;
    $('.endRoom').textContent=team?t('ODADAN AYRIL','LEAVE ROOM'):t('ODAYI KAPAT');
    $('#roomHeading').textContent=team?t('TAKIM MAÇI','TEAM MATCH'):t('ARKADAŞINLA OYNA');
    $('.hostRoom .loading').textContent=team
      ?roster.filter(Boolean).length+'/4 · '+t('Sosyal → Özel oda menüsünden bu kodla katıl.','Join with this code under Social → Private room.')
      :t('Arkadaşın bekleniyor…');
    if(team){
      list.replaceChildren();
      for(let i=0;i<4;i++){
        const player=document.createElement('div');
        player.textContent=(roster[i]?.name||t('Boş','Open'))+(i===slot?t(' (sen)',' (you)'):'');
        player.classList.toggle('other',i%2!==slot%2);
        list.append(player);
      }
    }
    if(initial){
      show('wait');
      $(team?'.copyCode':'.shareRoom').focus({preventScroll:true});
    }
  }
  function error(text){
    open(code.value);
    message(text||'Bağlantı kurulamadı. Tekrar dene.',true);
    note.scrollIntoView({block:'nearest'});
  }
  function close(){
    ++epoch;
    mode='';room='';team=false;
    if(panel.open)panel.close();
    setCode('');
    manual.value='';
    $('.copyCode b').textContent='';
    $('.pending').textContent='';
  }
  function dismiss(){
    if(!mode)return;
    const action=mode==='wait'?cancel:back;
    close();action();
  }
  const invite=()=>location.origin+location.pathname+'?oda='+room;
  async function copy(text,success){
    const stamp=epoch;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if(stamp!==epoch)return;
      manual.hidden=false;
      manual.value=text;manual.focus();manual.select();manual.setSelectionRange(0,text.length);
      let copied=false;
      try{copied=document.execCommand('copy')}catch{}
      if(!copied){
        clearTimeout(timer);note.classList.remove('warning');
        note.textContent=t('Seçili metni basılı tutarak kopyala.');
        manual.scrollIntoView({block:'nearest'});
        return;
      }
    }
    if(stamp===epoch)message(success);
  }
  $('.copyCode').onclick=()=>copy(room,'Oda kodu kopyalandı.');
  $('.copyLink').onclick=()=>!team&&copy(invite(),'Davet bağlantısı kopyalandı.');
  $('.shareRoom').onclick=async()=>{
    if(team)return;
    const stamp=epoch, url=invite();
    if(!canShare)return copy(url,'Davet bağlantısı kopyalandı.');
    try{
      await navigator.share({title:'Scope Rivals',text:t('Scope Rivals’ta karşılaşalım! Oda kodu ','Join me in Scope Rivals! Room code ')+room,url});
    }catch(e){
      if(e.name!=='AbortError' && stamp===epoch)await copy(url,'Davet bağlantısı kopyalandı.');
    }
  };
  code.oninput=()=>setCode(code.value);
  code.onpaste=e=>{
    const value=e.clipboardData?.getData('text/plain');
    if(value && clean(value).length===6){e.preventDefault();setCode(value)}
  };
  $('.newRoom').onclick=()=>{if(mode==='open'){begin?.();create()}};
  $('form').onsubmit=e=>{
    e.preventDefault();
    if(mode!=='open'||code.value.length!==6)return;
    begin?.();join(code.value);
  };
  $('.quitRoom').onclick=dismiss;
  $('.endRoom').onclick=dismiss;
  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  panel.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();dismiss()}
  });
  return {open,busy,wait,error,close};
}
