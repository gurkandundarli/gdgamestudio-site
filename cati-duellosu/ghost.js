import {t} from './i18n.js';
import {arenas,skyline} from './rules.js';
import {apiURL} from './endpoint.js';
import {findMatch} from './match86.js';
import {trialBeat,trialMax,trialTotal,trialTarget,trialScore} from './trial.js';

// A bot takes one plausible shot per target, with variable reaction time and aim.
function botRun(seed){
 const trace=Array.from({length:trialTotal},(_,i)=>{
  const at=i*trialBeat+Math.floor(315+Math.random()*620);
  const {x,y}=trialTarget(seed,at),angle=Math.random()*Math.PI*2;
  const radius=9+Math.random()*83;
  return [at,x+Math.round(radius*Math.cos(angle)),y+Math.round(radius*Math.sin(angle))];
 });
 return {name:'BOT · Echo',trace,points:trialScore(seed,trace).score};
}
const historyKey='catiduello.ghost.1';
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const valid=code=>typeof code==='string'&&/^[A-Z2-9]{8}$/.test(code);
function recent(){
 try{return JSON.parse(localStorage.getItem(historyKey)).filter(r=>valid(r?.code)&&Number.isInteger(r.points)&&r.until>Date.now()).slice(0,6)}catch{return []}
}
function remember(game){
 const rows=recent().filter(r=>r.code!==game.code);
 rows.unshift({code:game.code,points:game.points,until:Date.now()+14*86400000});
 try{localStorage.setItem(historyKey,JSON.stringify(rows.slice(0,6)))}catch{}
}
const btn=(act,text,cls='',code='')=>'<button type="button" class="'+cls+'" data-go="'+act+'" data-code="'+esc(code)+'">'+text+'</button>';
const emblem='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><path d="M32 1v10M32 53v10M1 32h10M53 32h10M19 46V30a13 13 0 0 1 26 0v16l-7-5-6 5-6-5z"/><path stroke-width="4" d="M27 29v3m10-3v3"/></svg>';
const intro=t('Her hedefe bir kez dokun. Ne kadar hızlı ve merkeze yakın vurursan o kadar çok puan alırsın.','Tap each target once. Faster shots closer to the center earn more points.');
const invite=t('Bağlantıyı kopyala','Copy link');
export function openGhost({container,hub,beep=()=>{},code}){
 const root=document.createElement('div');root.className='gh-range';container.replaceChildren(root);
 const q=s=>root.querySelector(s);
 let frame=0,closed=false,busy=false,controller,retry,observer,cancelSearch,raceTimer;
 function stop(){clearTimeout(raceTimer);cancelAnimationFrame(frame);observer?.disconnect();observer=null}
 function page(html){
  stop();root.innerHTML=html+'<div class="gh-status" role="status"></div>';container.scrollTop=0;
 }
 function notice(text){if(!closed)q('.gh-status').textContent=text}
 async function post(data,limit=10000){
  if(closed)throw Error('cancelled');
  const abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),limit);
  try{
   const response=await fetch(apiURL('/api/challenge'),{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(data),cache:'no-store',signal:abort.signal});
   const json=await response.json();
   if(!response.ok||json.error)throw Error(json.error||'offline');
   if(closed)throw Error('cancelled');
   return json;
  }finally{clearTimeout(timeout)}
 }
 async function request(work){
  if(busy||closed)return;
  busy=true;root.setAttribute('aria-busy','true');
  notice(t('Bağlanıyor…','Connecting…'));
  try{await work()}
  catch(e){
   if(closed)return;
   const expired=e.message==='expired';
   if(expired&&retry){retry=null;home()}
   notice(expired?t('Bu kod bulunamadı veya süresi doldu.','Code not found or expired.'):t('Bağlantı kurulamadı. Tekrar dene.','Could not connect. Please retry.'));
  }finally{busy=false;root.removeAttribute('aria-busy')}
 }
 function home(){
  retry=null;
  const rows=recent();
  page(`<div class="gh-banner">
    <div class="gh-tag">${emblem}${t('HAYALET DÜELLOSU','GHOST DUEL')}</div>
    <h3>${t('10 hedef · 14,5 saniye','10 targets · 14.5 seconds')}</h3>
    <p>${intro} ${t('5 saniyede rakip bulunamazsa botla oynarsın.','If no opponent joins in 5 seconds, you play a bot.')}</p>
    <div class="gh-actions">${btn('quick',t('HIZLI EŞLEŞME','QUICK MATCH'),'gh-go')}${btn('start',t('SERİYİ BAŞLAT','START RUN'))}</div>
    <p class="gh-help">${t('Seriyi başlatıp atışlarını paylaşırsan arkadaşların daha sonra da yarışabilir.','Start a run and share your shots so friends can race you later.')}</p>
   </div>
   <form class="gh-entry">
    <label for="ghostJoin">${t('Düello kodu','Duel code')}</label>
    <input id="ghostJoin" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" placeholder="ABCD2345">
    <button type="submit">${t('Katıl','Join')}</button>
   </form>
   ${rows.length?'<h4>'+t('Son serilerim','My recent runs')+'</h4>'+rows.map(r=>row(r,r.code,t('Yanıtlar','Replies'))).join(''):''}`);
  q('form').onsubmit=e=>{e.preventDefault();if(!busy){beep();read(q('input').value.trim().toUpperCase())}};
 }
 function row(game,label,action){
  return '<div class="gh-row"><strong>'+esc(label)+'</strong><b>'+esc(game.points)+'</b>'+btn('read',action,'',game.code)+'</div>';
 }
 function share(code){
  return '<div class="gh-share"><strong>'+esc(code)+'</strong>'+btn('copy',invite,'',code)+'</div>';
 }
 function read(id){
  if(!valid(id)){notice(t('Sekiz karakterli düello kodunu gir.','Enter an eight-character duel code.'));return}
  request(async()=>{
   const game=await post({op:'read',code:id});
   const own=recent().some(r=>r.code===id);
   page(`<div class="gh-banner">
    <div class="gh-tag">${emblem}${own?t('SENİN SERİN','YOUR RUN'):t('MEYDAN OKUMA','CHALLENGE')}</div>
    <h3>${esc(game.name)} · ${esc(game.points)} ${t('puan','points')}</h3>
    <p>${intro} ${t('Mor işaretler kayıtlı atışları gösterir.','Purple markers show recorded shots.')}</p>
    <div class="gh-actions">${btn('start',own?t('KENDİNİ GEÇ','BEAT YOUR RUN'):t('DÜELLOYA BAŞLA','TAKE CHALLENGE'),'gh-go',id)}${btn('home',t('Geri','Back'))}</div>
   </div>${share(id)}
   <div class="gh-list-head"><h4>${t('En iyi yanıtlar','Top replies')}</h4>${btn('read',t('Yenile','Refresh'),'',id)}</div>
   ${game.responses.map(r=>row(r,r.name,t('Rövanş','Rematch'))).join('')||'<p>'+t('Henüz yanıt yok. Kodu paylaşarak rakip çağır.','No replies yet. Share the code to invite a rival.')+'</p>'}`);
  });
 }
 async function copy(id){
  const link=new URL(location.href);link.hash='';link.search='';link.searchParams.set('ghost',id);
  try{await navigator.clipboard.writeText(link.href);notice(t('Düello bağlantısı kopyalandı.','Duel link copied.'))}
  catch{
   if(closed)return;
   const field=document.createElement('input');field.readOnly=true;field.value=link.href;
   field.setAttribute('aria-label',t('Düello bağlantısı','Duel link'));
   notice(t('Bu bağlantıyı kopyala','Copy this link'));q('.gh-status').append(field);field.focus();field.select();
  }
 }
 function search(){
  if(cancelSearch||closed||busy)return;
  notice('');
  cancelSearch=findMatch({
   mode:'ghost',title:t('Hayalet düellosu','Ghost duel'),name:hub.player(),
   onMatch(data){
    cancelSearch=null;
    if(closed)return;
    const {seed,rival,start}=data.ghost;
    play({seed,map:data.map,quick:true,lead:start-data.now-Math.min(200,(data.rtt??0)/2),ticket:rival==null?null:data.ticket,
     rival:rival==null?botRun(seed):{name:rival,points:0,trace:[]}});
   },
   onCancel(){cancelSearch=null}
  });
 }
 function start(id){
  retry=null;
  request(async()=>{
   const {key}=await hub.account();
   const run=await post({op:'start',key,code:id});
   play(run,key,id);
  });
 }
 function finish(run,key,id,trace,verified){
  const {score,hits}=verified??trialScore(run.seed,trace),rival=run.rival;
  const result=!rival?t('SERİ TAMAMLANDI','RUN COMPLETE'):score===rival.points?t('BERABERE','DRAW'):score>rival.points?t('KAZANDIN','YOU WON'):t('RAKİP ÖNDE','RIVAL WINS');
  const card=`<div class="gh-banner">
   <div class="gh-tag">${emblem}${result}</div>
   <h3>${score} ${t('puan','points')} · ${hits}/${trialTotal} ${t('isabet','hits')}</h3>
   ${rival?'<p>'+esc(rival.name)+' · '+esc(rival.points)+' '+t('puan','points')+'</p>':''}
   <div class="gh-actions">${run.quick?btn('quick',t('TEKRAR OYNA','PLAY AGAIN'),'gh-go'):btn('start',id?t('RÖVANŞ','REMATCH'):t('YENİ SERİ','NEW RUN'),'gh-go',id)}${btn('home',t('Geri','Back'))}</div>
  </div>`;
  if(run.quick)return page(card);
  retry=()=>request(async()=>{
   const saved=await post({op:'finish',key,code:run.code,trace});
   remember(saved);retry=null;
   page(card+share(saved.code)+'<div class="gh-list-head"><p>'+t('Bu kod 14 gün geçerli.','This code expires in 14 days.')+'</p>'+btn('read',t('Yanıtlar','Replies'),'',saved.code)+'</div>');
  });
  page(card+btn('retry',t('Kaydetmeyi tekrar dene','Retry saving'),'gh-retry'));
  retry();
 }
 function play(run,key,id){
  const {seed,rival,ticket}=run;
  page(`<div class="gh-game">
   <div class="gh-hud"><b>${t('SEN','YOU')} <span data-me>0</span></b>
   <strong data-count>0 / 10</strong>
   <b class="gh-rival">${rival?esc(rival.name):t('İSABET','HITS')} <span data-them>0</span></b></div>
   <canvas tabindex="0" width="1000" height="1000" aria-label="${t('Nişan alanı. Dokun veya ok tuşları ve boşlukla oyna.','Target field. Tap or use arrows and Space.')}"></canvas>
  </div>`);
  const canvas=q('canvas'),ctx=canvas.getContext('2d'),me=q('[data-me]'),them=q('[data-them]'),count=q('[data-count]');
  const field=run.quick&&Number.isInteger(run.map)&&arenas[run.map];
  if(field)canvas.style.setProperty('--sky125','url("'+skyline(run.map)+'")');
  const resize=()=>{
   const wide=window.matchMedia('(max-height:470px) and (orientation:landscape)').matches;
   const h=container.clientHeight-(wide?0:q('.gh-hud').offsetHeight)-27;
   canvas.style.width=Math.max(145,Math.min(root.clientWidth,h,590))+'px';
  };
  resize();observer=new ResizeObserver(resize);observer.observe(container);
  const trace=[],lead=run.lead??2100,begins=performance.now()+lead;
  let ghost=rival?.trace||[],marks=trialScore(seed,ghost).marks,shown=0,syncing=false,settled=false;
  let last=-1,points=0,hits=0,ghostPoints=0,next=0,cursor=null,latest;
  const elapsed=()=>Math.floor(performance.now()-begins);
  async function sync(){
   if(!ticket||closed||syncing||settled)return;
   clearTimeout(raceTimer);syncing=true;
   const done=elapsed()>=trialMax,shots=trace.length;
   try{
    const data=await post({op:'race',ticket,trace,done},1800);
    if(closed)return;
    ghost=data.rival.trace;marks=trialScore(seed,ghost).marks;
    if(done&&data.done&&data.rival.done){
     settled=true;rival.points=data.rival.points;
     return finish(run,key,id,trace,{score:data.points,hits:data.hits});
    }
   }catch(e){
    if(closed)return;
    if(e.message==='expired'||elapsed()>=trialMax+7500){
     settled=true;
     page(`<div class="gh-banner"><div class="gh-tag">${emblem}${t('SONUÇ ALINAMADI','RESULT UNAVAILABLE')}</div>
      <h3>${points} ${t('puan','points')} · ${hits}/${trialTotal}</h3><p>${t('Bağlantı kesildi. Maç sonucu doğrulanamadı.','Connection lost. Could not verify this result.')}</p>
      <div class="gh-actions">${btn('quick',t('TEKRAR OYNA','PLAY AGAIN'),'gh-go')}${btn('home',t('Geri','Back'))}</div></div>`);
     return;
    }
   }finally{syncing=false}
   if(!closed&&!settled)raceTimer=setTimeout(sync,shots<trace.length||!done&&elapsed()>=trialMax?0:280);
  }
  if(ticket)raceTimer=setTimeout(sync,Math.max(0,lead));
  function shoot(x,y){
   const time=elapsed();
   if(time<0||time>=trialMax||time<(last+1)*trialBeat)return;
   last=Math.floor(time/trialBeat);
   const shot=[time,Math.round(x),Math.round(y)];
   trace.push(shot);
   const gain=trialScore(seed,[shot]).score;
   points+=gain;hits+=Number(gain>0);
   latest={shot,gain};me.textContent=points;if(!rival)them.textContent=hits;
   if(ticket)sync();
  }
  canvas.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();cursor=null;
   const box=canvas.getBoundingClientRect();
   const x=(e.clientX-box.left)*1000/box.width,y=(e.clientY-box.top)*1000/box.height;
   if(x>=0&&x<=1000&&y>=0&&y<=1000)shoot(x,y);
  };
  canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code))return;
   e.preventDefault();e.stopPropagation();cursor??={x:500,y:500};
   const delta=e.shiftKey?12:40;
   cursor.x=Math.min(1000,Math.max(0,cursor.x+delta*((e.code==='ArrowRight')-(e.code==='ArrowLeft'))));
   cursor.y=Math.min(1000,Math.max(0,cursor.y+delta*((e.code==='ArrowDown')-(e.code==='ArrowUp'))));
   if(e.code==='Space'&&!e.repeat)shoot(cursor.x,cursor.y);
  };
  canvas.focus({preventScroll:true});
  const tau=Math.PI*2;
  function disc(x,y,r,c,width=0,fraction=1){
   ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,tau*(fraction-.25));
   if(width){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
  }
  function label(x,y,text,color,size){
   ctx.font='900 '+size+'px "Barlow Condensed",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.lineJoin='round';ctx.strokeStyle='#041226';ctx.lineWidth=7;ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function marker(shot,gain,now,other){
   const [at,x,y]=shot,age=(now-at)/625;
   if(age<0||age>=1)return;
   ctx.save();ctx.globalAlpha=1-age*age;
   const color=other?'#e4aaff':gain?'#62ffdb':'#ff8462';
   disc(x,y,16+age*56,color,6);disc(x,y,9,color);
   label(Math.max(76,Math.min(924,x)),y+(other?57:-57),gain?'+'+gain:'×',color,50);ctx.restore();
  }
  function draw(){
   const now=elapsed();
   if(now>=trialMax){
    if(!ticket)return finish(run,key,id,trace);
    ctx.fillStyle='#041226dc';ctx.fillRect(0,0,1000,1000);
    label(500,500,t('SONUÇLAR BEKLENİYOR…','AWAITING RESULTS…'),'#ffdb51',56);
    sync();return;
   }
   ctx.clearRect(0,0,1000,1000);
   if(now<0){
    if(field)label(500,218,t(field),'#86ffeb',60);
    disc(500,455,135,'#03172ad9');disc(500,455,135,'#68f5eb',9,-now/lead);
    label(500,455,Math.ceil(-now/(run.quick?1000:700)),'#ffdb51',149);
    label(500,668,t('HEDEF BAŞINA TEK ATIŞ','ONE SHOT PER TARGET'),'white',52);
   }else{
    const {x,y,i}=trialTarget(seed,now),available=i!==last;
    count.textContent=(i+1)+' / '+trialTotal;
    while(next<ghost.length&&ghost[next][0]<=now){shown=now;ghostPoints+=marks[next++];them.textContent=ghostPoints}
    ctx.save();ctx.globalAlpha=available?1:.29;
    disc(x,y,88,'#071a30');disc(x,y,80,'#fbfbef');disc(x,y,66,'#ee5534');
    disc(x,y,47,'#fff6e4');disc(x,y,29,'#e94122');disc(x,y,10,'#ffdc62');
    disc(x,y,96,'#0a253f',9);disc(x,y,96,'#66ffe4',8,1-(now%trialBeat)/trialBeat);
    ctx.restore();
    if(next)marker(ghost[next-1],marks[next-1],ticket?ghost[next-1][0]+now-shown:now,true);
    if(latest)marker(latest.shot,latest.gain,now,false);
    if(cursor){disc(cursor.x,cursor.y,21,'#0e193b',9);disc(cursor.x,cursor.y,21,'#67ffe5',5)}
   }
   frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
 }
 root.onclick=e=>{
  const button=e.target.closest('button[data-go]');if(!button||busy||closed)return;
  const {go,code}=button.dataset;beep();
  if(go==='home')home();
  if(go==='quick')search();
  if(go==='start')start(code);
  if(go==='read')read(code);
  if(go==='copy')copy(code);
  if(go==='retry')retry?.();
 };
 home();if(code)read(String(code).toUpperCase());
 return ()=>{closed=true;cancelSearch?.();controller?.abort();stop();root.remove()};
}
