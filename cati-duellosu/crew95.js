import {cue115,sectorSummary,splitRecord,seconds115} from './sprint115.js';
import {speedGraph135,clipRecorder,tweenBike,crewPose,phrases,dolly105,driveLabel,driveRecord} from './tandem105.js';
import {framePacer,frameStats} from './pacing87.js';
import {apiURL} from './endpoint.js';
import {t} from './i18n.js';
import {deviceVideo} from './video.js';
import {skyline} from './rules.js';
import {sound} from './audio.js';

const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
const job=i=>i%2?t('Artçı','Gunner'):t('Sürücü','Driver');
const storeKey='sr.crew95';
const btn=(id,name,css='')=>'<button type="button" class="'+css+'" data-act="'+id+'">'+name+'</button>';
const closeBtn=()=>'<button type="button" data-act="exit" aria-label="'+t('Çık','Exit')+'">×</button>';
const route=map=>map===56?t('Dolomitler','Dolomites'):t('Toroslar','Taurus');
const time=n=>Math.max(0,Math.ceil(n/1000));
const now=()=>performance.now();
const post=async (body,keepalive=false)=>{
 const res=await fetch(apiURL('/api/crew95'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),
  keepalive,...(!keepalive&&globalThis.AbortSignal?.timeout?{signal:AbortSignal.timeout(4800)}:{})});
 const data=await res.json();
 if(!res.ok)throw new Error(data.error);
 return data;
};

// View 0 is the broadside team view, 1 the driver's chase camera and
// 2 the pillion sight. The HUD projects through the same camera as the bikes.
export function crew95Camera(camera,a,b,view,lens){
 const aspect=camera.aspect,portrait=aspect<1;
 if(view===2){
  const x=lens?clip(lens.x,-3.15,4.1):.44;
  camera.position.set(x,3.65,-3.25);
  camera.lookAt(x,1,-22);
  camera.fov=2*Math.atan(Math.max(5.2,11.8/aspect)/(lens?75:37.5))*180/Math.PI;
 }else if(view===1){
  camera.position.set(a.x-4.95,2.32,a.lane+.93);
  camera.lookAt(a.x+1.45,1.28,a.lane-.31-a.steer*.58);
  camera.fov=portrait?60:46;
 }else{
  const depth=portrait?7.7:5.65;
  camera.position.set(a.x+.46-(b.x-a.x)*depth/(22+a.lane-b.lane)*.83,3.31,a.lane+depth);
  camera.lookAt(b.x+.45,-2.65,b.lane-22);
  camera.fov=portrait?Math.max(56,2*Math.atan(.235/aspect)*180/Math.PI):46;
 }
}

export function openCrew95({hub,map,night,invite='',acquire,back,beep=()=>{}}){
 map=map===56?56:46;
 const ui=document.createElement('dialog'),q=s=>ui.querySelector(s),button=id=>q('[data-act="'+id+'"]');
 ui.className='crew95';ui.setAttribute('aria-label','BMW GS 2v2');document.body.append(ui);
 const player=hub.player?.()||hub.loadout().tag;
 let state,role=0,token,code,seq=0,epoch=0,seenAt=0,timer,view=0,frame=0,release,observer,arena,stage,session=0,
  pending=null,queuedShot=null,active=true,busy=false,playing=false,aim={x:0,y:1},drag,lastFrame=-1,display,failed=false,revision=[0,0];
 let tape,review=false,rematching=false,point=0,cut=0,paused=false,reviewClock=0,measured=0,dirty=false;
 let fine=false,grip=null,watchEnd=0;
 let sprint=new URL(location.href).searchParams.get('race')==='750',record=null;
 const mode=()=>sprint?'Sprint 750 m':t('Düello','Duel');
 const calls=()=>role?['hold','reload','duck']:['attack','pass'];
 const keys=new Set(),press=new Map();
 const clock=()=>epoch+now()-seenAt;
 const text=(s,v)=>{const el=q(s);if(el&&el.textContent!==String(v))el.textContent=v};
 const stored=()=>{try{return JSON.parse(sessionStorage.getItem(storeKey))}catch{return null}};
 const save=value=>{try{if(value)sessionStorage.setItem(storeKey,JSON.stringify(value));else sessionStorage.removeItem(storeKey)}catch{}};
 function clearInput(){keys.clear();press.clear();drag=grip=null;for(const b of ui.querySelectorAll('.held95'))b.classList.remove('held95')}
 function cleanup(leave){
  session++;review=rematching=dirty=false;tape=record=null;clearTimeout(timer);cancelAnimationFrame(frame);
  if(leave&&token&&code){save(null);post({op:'leave',token,code},true).catch(()=>{})}
  observer?.disconnect();release?.();clearInput();release=observer=arena=stage=state=code=token=display=pending=queuedShot=null;
  busy=playing=failed=false;lastFrame=-1;seq=0;view=0;aim={x:0,y:1};
 }
 function recover115(){
  if(!active||!playing)return;
  clearInput();
  // A stale fire/boost must not execute on return to the foreground.
  pending=queuedShot=null;
  if(document.hidden)return;
  if(now()-seenAt>1200){
   session++;busy=dirty=false;lastFrame=-1;display.frame=undefined;
   display.previous=display.g.crew95=null;
  }
  poll();
 }
 function exit(){
  if(!active)return;
  active=false;cleanup(true);ui.close();ui.remove();
  window.removeEventListener('blur',clearInput);
  window.removeEventListener('online',recover115);
  document.removeEventListener('visibilitychange',recover115);
  back?.();
 }
 function menu(error=''){
  const resume=stored(),draft=q('input')?.value??invite;
  ui.style.setProperty('--road','url('+(map===46?'toros75.avif':skyline(map))+')');
  ui.innerHTML='<div class="c95-card garage115">'+closeBtn()+'<div class="headline115"><small>BMW GS　 /　 2 V 2</small><h2>'+route(map)+'</h2></div>'+
   '<div class="c95-pair choose115">'+btn('classic',t('Düello','Duel'))+btn('sprint','Sprint 750 m')+'</div>'+
   '<div class="c95-pair">'+[46,56].map(id=>btn(id,route(id))).join('')+'</div>'+
   '<div class="c95-pair">'+btn('driver',job(0))+btn('gunner',job(1))+'</div>'+
   '<p class="c95-help"></p>'+
   (invite?'<p class="invite105">'+t('Takım daveti','Team invitation')+' · '+invite+'</p>':'')+
   (resume?.token&&resume?.code?btn('resume',t('Maça dön','Resume')+' · '+String(resume.code).replace(/[^A-Z0-9]/g,"").slice(0,6),'primary95'):'')+
   btn('quick',t('Hızlı eşleşme · Rastgele','Quick match · Random')+' · 5 s','primary95')+
   btn('host',t('Arkadaş odası kur','Create private room'))+
   '<div class="c95-pair"><input maxlength="6" autocomplete="off" aria-label="'+t('Oda kodu','Room code')+'" placeholder="'+t('ODA KODU','ROOM CODE')+'">'+btn('join',t('Katıl','Join'))+'</div>'+
   '<p class="c95-note" role="status"></p></div>';
  q('input').value=draft;
  if(invite)button('join').classList.add('primary95');
  for(const id of ['classic','sprint'])button(id).setAttribute('aria-pressed',sprint===(id==='sprint'));
  for(const id of [46,56])button(id).setAttribute('aria-pressed',id===map);
  for(const [i,id] of ['driver','gunner'].entries())button(id).setAttribute('aria-pressed',i===role);
  text('.c95-help',role?
   (sprint?t('İsabetle rakibi yavaşlat. ','Hit to slow your rival. '):t('İşaretle ve ateş et. ','Mark and fire. '))+
    t('2× ile yakınlaştır. Parmağını ekranda kaydırarak hassas nişan al.','Use 2× and drag anywhere to fine-tune your aim.'):
   (sprint?t('750 metreyi ilk sen bitir. ','Race to 750 m. '):t('Denge ile artçıya destek ol. ','Steady the gunner. '))+
    t('Takip ivmesi için rakibin 2–18 m gerisinde gaz ver ve yeşil çizgiyi 1,25 sn tut.','To surge, hold the gas and the green line for 1.25 s while 2–18 m behind.'));
  text('.c95-note',error||t('Seçtiğin rota özel odada geçerli. Hızlı maçta boş koltuklara 5 sn sonra botlar oturur.','Your selected route applies to private rooms. In quick matches, bots fill free seats after 5 s.'));
 }
 // The countdown is also a loading budget. Don't put 2 rigs, road, render
 // targets and camera programs on the first playable frame.
 function prepare95(){
  const key=session,my=state.seat&2,local=document.createElement('div');
  const opts=deviceVideo(),gear={map,night,bike:my?1:0,enemyBike:my?0:1,weapon:0,paint:0};
  const kitFor=i=>{const {name,skin}=state.roster[i];return {...gear,skin,name}};
  const tasks=[
   ()=>{({arena,release}=acquire(local));arena.setQuality(Math.min(opts.quality,3),opts.fps)},
   ()=>arena.prepareMap(map),()=>arena.prepareRide(gear),
   ()=>arena.preparePlayer(kitFor(my+1)),()=>arena.warmOpponent(kitFor(3-my)),
   ()=>arena.warmShaders()
  ];
  function step(){
   if(session!==key||!active||state?.phase!=='wait'||gear.map!==map||gear.night!==night||document.hidden)return;
   tasks.shift()();
   if(tasks.length)schedule();
  }
  function schedule(){
   if(window.requestIdleCallback)requestIdleCallback(step,{timeout:290});
   else requestAnimationFrame(step);
  }
  schedule();
 }
 function waitRoom(){
  if(!q('.c95-roster')){
   prepare95();
   ui.innerHTML='<div class="c95-card">'+closeBtn()+'<small>'+mode()+'　·　'+route(state.map)+'</small><h2></h2>'+
    (state.private?btn('copy',code+'　⧉','code95'):'')+
    '<div class="c95-roster">'+[0,1,2,3].map(i=>'<div><b>'+('AB'[i>>1])+'　'+job(i)+'</b><span></span></div>').join('')+'</div>'+
    (state.private?btn('share',t('Davet bağlantısını kopyala','Copy invite link'))+btn('pair',t('Rakip bul · Rastgele rota','Rivals · Random route'),'primary95'):'')+
    btn('start',t('Geri sayımı başlat','Start countdown'),'primary95')+'<p class="c95-note" role="status"></p></div>';
  }
  text('h2',state.deadline?t('Eşleşme','Matching')+' · '+time(state.deadline-clock())+' s':t('Arkadaş odası','Private room'));
  const spans=ui.querySelectorAll('.c95-roster span');
  state.roster.forEach((p,i)=>{spans[i].textContent=p.filled?p.name+(i===state.seat?t(' · Sen',' · You'):''):'—';spans[i].classList.toggle('you95',i===state.seat)});
  button('start').hidden=!(state.host&&state.private&&!state.deadline);
  if(button('pair')){
   button('pair').hidden=!(state.host&&!state.deadline&&state.roster[0].filled&&state.roster[1].filled&&!state.roster[2].filled&&!state.roster[3].filled);
   button('share').hidden=!!state.open;
   button('copy').hidden=!!state.open;
   button('start').classList.toggle('primary95',button('pair').hidden);
  }
  text('.c95-note',state.open?t('Diğer motor için oyuncu aranıyor…','Finding riders for the other bike…'):state.deadline?t('Süre bitince botlar katılır.','Bots join when time runs out.'):
   t('İlk katılan arkadaşın senin motoruna biner.','The first friend to join shares your bike.'));
 }
 function errorMsg(e){
  if(e.message==='expired'||e.message==='unauthorized')return t('Oda bulunamadı veya oturum kapandı.','Room not found or session expired.');
  if(e.message==='full')return t('Oda dolu veya maç başladı.','Room full or match already started.');
  if(e.message==='invalid')return t('Altı karakterli kodu kontrol et.','Check the six-character code.');
  return t('Bağlanılamadı. Tekrar dene.','Could not connect. Please retry.');
 }
 async function enter(op){
  if(busy)return;
  const resume=stored(),key=++session;
  token=op==='resume'?resume.token:crypto.randomUUID().replaceAll('-','');
  code=op==='resume'?resume.code:op==='join'?q('input').value.trim().toUpperCase():undefined;
  const issued=token;
  if(op==='resume')seq=resume.seq||0;
  busy=true;text('.c95-note',t('Bağlanıyor…','Connecting…'));
  try{
   const response=await post(op==='resume'?{op:'sync',token,code,seq:++seq}:{op,role,code,token,map,night,sprint,shuffle:op==='quick',name:player,loadout:hub.loadout()});
   if(key!==session){if(op!=='resume')post({op:'leave',code:response.code,token:issued},true).catch(()=>{});return}
   busy=false;receive(response);
  }catch(e){
   if(key!==session)return;
   if(op==='resume'&&['expired','unauthorized'].includes(e.message))save(null);
   busy=false;token=code=null;menu(errorMsg(e));
  }
 }
 const held=(id,...codes)=>Array.from(press.values()).includes(id)||codes.some(k=>keys.has(k));
 const axis=(a,b)=>Number(a)-Number(b);
 const steering=()=>axis(held('left','KeyA','ArrowLeft'),held('right','KeyD','ArrowRight'));
 const throttle=()=>axis(held('gas','KeyW','ArrowUp'),held('brake','KeyS','ArrowDown'));
 async function poll(){
  clearTimeout(timer);
  if(!state||review||state.phase==='end'&&!rematching&&(!watchEnd||now()>watchEnd))return;
  if(busy){dirty=true;return}
  dirty=false;
  const key=session,cmd=pending;
  busy=true;
  const body=cmd?.op?{...cmd,token,code}:state.phase==='end'?{op:'score',token,code}:{op:'sync',token,code,round:state.round,seq:cmd?.seq??++seq,
    ...(!role?{gas:throttle(),steer:steering()}:{}),...cmd};
  if(cmd&&body.op==='sync')cmd.seq=body.seq;
  try{
   const sent=now(),response=await post(body);
   measured=measured?measured*.8+(now()-sent)*.2:now()-sent;
   if(key!==session)return;
   if(review){busy=false;return}
   if(cmd===pending){
    pending=queuedShot&&now()-queuedShot.local<370?queuedShot.command:null;
    queuedShot=null;
   }
   busy=false;failed=false;receive(response);
  }catch(e){
   if(key!==session)return;
   busy=false;
   if(e.message==='full'&&cmd?.op==='pair'){pending=null;timer=setTimeout(poll,30);return}
   if(['expired','unauthorized','role','invalid'].includes(e.message)){
    save(null);cleanup(false);menu(errorMsg(e));return;
   }
   if(playing&&pending===cmd){pending=queuedShot=null}
   if(state.phase==='end')text('.vote105',t('Yeniden bağlanıyor…','Reconnecting…'));
   failed=true;text('.c95-note',t('Yeniden bağlanıyor…','Reconnecting…'));
   timer=setTimeout(poll,600);
  }
 }
 function receive(data){
  if(data.map!==map||data.night!==night){
   ui.style.setProperty('--road','url('+(data.map===46?'toros75.avif':skyline(data.map))+')');
   if(data.phase==='wait'&&q('.c95-roster')){release?.();release=null;ui.replaceChildren()}
  }
  const finalScreen=state?.phase==='end';
  state=data;seenAt=now();epoch=data.now;seq=Math.max(seq,data.seq);code=data.code;role=data.seat%2;map=data.map;night=data.night;sprint=!!data.sprint;
  if(data.phase==='end'){
   if(!finalScreen){
    queuedShot=pending=null;
    save(null);tape?.push(data);finish();
   }else if(!pending){
    if(rematching&&!state.again?.[state.seat]){
     rematching=false;
     for(const id of ['same','swap','review','route','graph'])if(button(id))button(id).disabled=false;
     text('.vote105',t('Süre doldu. Tekrar teklif verebilirsin.','Offer expired. You can ask again.'));
    }else votes();
   }
   clearTimeout(timer);
   if(pending||rematching||state.again?.filter(v=>v>=0).length>1&&now()<watchEnd)
    timer=setTimeout(poll,pending?0:rematching?650:1500);
   return;
  }
  if(!state.seq||!display||!display.saved||now()-display.saved>3500){save({token,code,seq});if(display)display.saved=now()}
  if(data.phase==='wait')waitRoom();
  else{
   if(!playing)begin();
   tape.push(data);
   // Smooth the bike sockets between network snapshots. Keep the recoil,
   // shot sample and sight offset attached to the displayed simulation tick.
   // After a stalled frame do not interpolate from a pose too old to
   // be accepted by the 600 ms server rewind buffer.
   display.previous=data.at-(display.frame??data.at)>280?null:display.g.crew95;
   display.from=display.frame??data.at;
   display.target=data.at;
   for(const [i,b] of data.bikes.entries()){
    if(b.last&&b.last.at>revision[i]&&data.now-b.last.at<1100){
     revision[i]=b.last.at;sound(i===(data.seat>>1)?'shot':'enemy');
     if(b.last.damage)sound(b.last.head?'head':'hit');
    }
   }

   const crew=data.roster.map(p=>(p.bot?'BOT · ':'')+p.name);
   const my=data.seat&2;
   for(const [sel,id] of [['.c95-team',my],['.c95-foe',2-my]])text(sel+' span',crew[id]+' / '+crew[id+1]);
  }
  timer=setTimeout(poll,pending||dirty?0:data.phase==='wait'?335:Math.max(45,140-Math.min(95,measured)));
 }
 function votes(){
  const group=state.again||[],human=group.filter(v=>v>=0),yes=human.filter(Boolean).length;
  const votes=(state.routeVotes||[]).filter(Boolean).length;
  const different=route(map===46?56:46);
  if(yes){
   const expiry=state.voteUntil?Math.max(0,Math.ceil((state.voteUntil-state.now)/1000)):0;
   text('.vote105',t('Hazır ','Ready ')+yes+'/'+human.length+' · '+different+' '+votes+'/'+human.length+
    (expiry?' · '+expiry+' s':'')+(group[state.seat^1]===2?t(' · Eşin rol değişimi istiyor',' · Partner wants to swap'):''));
  }else if(!rematching){
   text('.vote105',t('Rota için herkes, rol değişimi için iki takım arkadaşı onay vermeli.','All players must agree to change route. Both partners must agree to swap.'));
  }
 }
 function finish(quiet=false){
  playing=review=false;cancelAnimationFrame(frame);observer?.disconnect();release?.();release=observer=null;clearInput();
  const my=state.seat>>1,b=state.bikes[my],enemy=state.bikes[1-my],win=state.winner===my;
  const result=state.winner<0?t('Berabere','Tie'):win?t('Zafer','Victory'):t('Yenilgi','Defeat');
  const stats=driveRecord(state,my),wins=state.wins||[0,0];
  const cell=(value,label)=>'<div><b>'+value+'</b><span>'+label+'</span></div>';
  if(sprint&&!record)record=splitRecord(state,my);
  watchEnd=now()+60000;
  if(!quiet)sound(win?'win':'lose');
  ui.innerHTML='<div class="c95-card result105">'+closeBtn()+'<small>'+route(state.map)+'　/　'+job(role)+'　/　'+mode()+'</small>'+
   '<div class="podium105"><h2>'+result+'</h2><strong>'+wins[my]+' <i>:</i> '+wins[my^1]+'</strong></div>'+
   '<p>'+t('Seri','Series')+' · '+(state.round||1)+t('. maç',state.round===1?' match':' matches')+'　　'+(sprint?'':b.hp+' / '+enemy.hp+' HP　　')+Math.round(b.distance)+' / '+Math.round(enemy.distance)+' m</p>'+
   (sprint?sectorSummary(state,my,record):'')+
   '<div class="figures105">'+cell(stats.speed+' km/h',t('En yüksek hız','Top speed'))+
   cell(stats.line+'%',t('İdeal çizgi','On line'))+cell(b.passes,t('Sollama','Passes'))+
   cell(b.hits+' / '+b.shots,t('İsabet','Hits'))+cell(b.heads||0,t('Kafa vuruşu','Headshots'))+cell(b.links||0,t('Dengeli isabet','Steady hits'))+'</div>'+
   '<p class="best105">'+t('Atak','Boosts')+' '+(b.attacks||0)+' · '+t('Kombo','Combos')+' '+(b.combos||0)+' · '+t('Takip ivmesi','Surges')+' '+(b.kicks||0)+'　·　'+t('Rekorlar','Bests')+' '+stats.record.speed+' km/h · '+stats.record.passes+' '+t('sollama','passes')+'</p>'+
   (tape?.duration>250?btn('graph','<span>'+t('Hız · km/sa','Speed · km/h')+' <i>'+t('Biz','Us')+'</i> <i>'+t('Rakip','Rival')+'</i><em>'+t('Dokun ve izle','Tap to replay')+'</em></span>'+speedGraph135(tape,my),'graph135'):'')+
   (tape?.duration>250?btn('review',t('Maçı izle','Watch replay')+'　·　'+(tape.duration/1000).toFixed(1)+' s','film105'):'')+
   btn('route',t('Rotayı değiştir','Switch route')+' · '+route(map===46?56:46),'route135')+
   '<div class="c95-pair">'+btn('same',t('Rövanş','Rematch'),'primary95')+btn('swap',t('Rolleri değiştir','Swap roles'))+'</div>'+
   '<p class="vote105" role="status">'+t('Rövanş için herkes onay verir. Rol değişimini iki takım arkadaşı da seçmeli.','All players must agree to a rematch. Both teammates must choose to swap roles.')+'</p>'+
   btn('again',t('Yeni eşleşme','New match'))+'</div>';
  button('route').setAttribute('aria-pressed','false');votes();
  if(quiet)timer=setTimeout(poll,250);
 }
 // Local replay borrows the same 3D arena. It has no input channel and no
 // gameplay side effects. Final samples can be revisited repeatedly.
 function viewReplay(fraction=0){
  if(rematching||!tape?.duration||!display)return;
  clearTimeout(timer);review=true;point=tape.duration*fraction;cut=fraction?3:0;paused=false;reviewClock=now();
  const moments=tape.events(state.seat>>1);let selected=-1;
  ui.innerHTML='<div class="c95-stage"></div><div class="review105"><div><strong>GS　/　'+t('TEKRAR','REPLAY')+'</strong>'+
   btn('angle','')+btn('closefilm',t('Skora dön','Results'))+'</div>'+
   '<div class="moments115"'+(moments.length?'':' hidden')+'>'+btn('previous',t('Önceki','Previous'))+'<span></span>'+btn('next',t('Sonraki','Next'))+'</div>'+
   '<div>'+btn('pausefilm',t('Duraklat','Pause'))+'<input type="range" min="0" step="1" max="'+tape.duration+'" aria-label="'+t('Tekrar süresi','Replay time')+'"><b></b></div></div>';
  stage=q('.c95-stage');stage.style.backgroundImage='url('+skyline(map)+')';
  ({arena,release}=acquire(stage));const g={...display.g};
  const resize=()=>{if(stage.clientWidth&&stage.clientHeight)arena.resize(stage.clientWidth,stage.clientHeight)};
  observer=new ResizeObserver(resize);observer.observe(stage);resize();
  const seek=q('input'),label=q('.review105 b'),caption=q('.moments115 span');

  const updateCaption=()=>{
   const m=moments[selected];
   caption.textContent=m?(m.side?t('Rakip','Rival'):t('Takım','Team'))+' · '+m.word+' · '+(m.at/1000).toFixed(1)+' s':t('Önemli anlar','Highlights');
   caption.classList.toggle('opposition',!!m?.side);
  };
  const jump=step=>{
   if(!moments.length)return;
   selected=(selected<0?(step>0?0:moments.length-1):(selected+step+moments.length)%moments.length);
   const m=moments[selected];cut=m.side;point=Math.max(0,m.at-850);paused=false;reviewClock=now();
   updateCaption();update();render(0);
  };
  button('previous').onclick=()=>jump(-1);button('next').onclick=()=>jump(1);updateCaption();
  const cuts=[t('Takım','Team'),t('Rakip','Rival'),t('Takip','Chase'),t('İki motor','Both bikes')];
  const update=()=>{text('[data-act=angle]',cuts[cut]);text('[data-act=pausefilm]',paused?t('Oynat','Play'):t('Duraklat','Pause'))};
  function render(dt){
   const {a,b,at,call}=tape.sample(point,state.seat>>1),v=cut===2?1:0;
   crewPose(g,a,b,at,state.begin,v,call);
   const p=point/tape.duration;
   g.crewCamera=camera=>cut<2?dolly105(camera,cut?b:a,!!cut,p):crew95Camera(camera,a,b,v);
   arena.render(g,dt);
   label.textContent=(point/1000).toFixed(1)+' s · '+(sprint?Math.round(a.distance)+' / '+Math.round(b.distance)+' m':a.hp+' / '+b.hp+' HP');
   seek.value=point;
  }
  const due=framePacer(arena.fallback?18:Math.min(60,deviceVideo().fps));
  function animate(ts){
   if(!review)return;
   frame=requestAnimationFrame(animate);
   if(!due(ts))return;
   const dt=Math.max(0,Math.min(.38,(ts-reviewClock)/1000));reviewClock=ts;
   if(paused||document.hidden)return;
   point=Math.min(tape.duration,point+dt*(point>tape.duration-1050||selected>=0&&Math.abs(moments[selected].at-point)<430?380:1000));
   if(point===tape.duration){paused=true;update()}
   render(dt);
  }
  seek.oninput=()=>{paused=true;selected=-1;updateCaption();point=Number(seek.value);update();render(0)};
  button('pausefilm').onclick=()=>{if(point>=tape.duration)point=0;paused=!paused;reviewClock=now();update()};
  button('angle').onclick=()=>{cut=(cut+1)%cuts.length;update();render(0)};
  update();render(0);frame=requestAnimationFrame(animate);
 }
 function begin(){
  fine=false;grip=null;playing=true;rematching=review=false;lastFrame=-1;aim={x:0,y:1};record=null;tape=clipRecorder(76000);
  revision=[0,0];view=role?2:1;
  ui.innerHTML='<div class="c95-stage"></div><div class="c95-hud"><div class="c95-top">'+closeBtn()+
   '<div class="c95-team"><span></span><div><i></i></div><b></b></div><strong></strong>'+
   '<div class="c95-foe"><span></span><div><i></i></div><b></b></div>'+btn('view',t('Açı','View'))+'</div>'+
   '<div class="intercom105"><div class="air105" role="status"></div><div class="say105" hidden>'+calls().map(word=>btn('call-'+word,phrases[word])).join('')+'</div>'+
   btn('radio',t('Telsiz','Radio'))+'</div>'+
   '<div class="stead105">'+btn('brace','')+'</div>'+
   '<div class="attack115">'+btn('attack',t('Atak','Boost'))+'</div>'+
   '<div class="split115" role="status"></div>'+
   '<div class="c95-fps"></div><div class="c95-note"></div><div class="c95-tip"></div><div class="c95-badge"><span></span><i class="mag125" aria-hidden="true"><i></i><i></i><i></i><i></i></i></div><div class="c95-mark"></div><div class="c95-aim"></div><div class="edge135" hidden>'+t('Rakip','Rival')+'</div>'+
   '<div class="track105" aria-hidden="true"><i></i><b></b></div>'+
   '<div class="c95-base"><div class="c95-line"><b></b><i></i></div><div class="c95-info"></div></div>'+
   (role?'<button type="button" class="lens135" data-act="lens" aria-pressed="false" aria-label="'+t('Hassas nişan 2×','Precision sight 2×')+'">2×</button>':'')+
   '<div class="c95-left">'+(role?btn('mark',t('İşaretle','Mark'))+btn('reload',t('Doldur','Reload')):btn('left','◀')+btn('right','▶'))+'</div>'+
   '<div class="c95-right">'+(role?btn('fire',t('ATEŞ','FIRE'),'primary95'):btn('brake',t('Fren','Brake'))+btn('gas',t('Gaz','Gas'),'primary95'))+'</div></div>';
  stage=q('.c95-stage');stage.style.backgroundImage='url('+skyline(map)+')';
  release?.();({arena,release}=acquire(stage));
  const prefs=deviceVideo();arena.setQuality(Math.min(prefs.quality,3),prefs.fps);
  const resize=()=>{
   if(!stage?.clientWidth||!stage.clientHeight)return;
   arena.resize(stage.clientWidth,stage.clientHeight);
   if(display)display.width=stage.clientWidth;
  };
  observer=new ResizeObserver(resize);observer.observe(stage);resize();
  const my=state.seat&2,p=state.roster[my+1],e=state.roster[3-my];
  const g={map,night,sprint,phase:'crew',online:true,bike:my?1:0,enemyBike:my?0:1,weapon:0,enemyWeapon:0,paint:0,enemyPaint:0,
   skin:p.skin,enemySkin:e.skin,name:p.name,enemyName:e.name,turn:1,crates:3,enemyCrates:3,pc:0,ec:0,pFall:0,eFall:0,pAim:1,eAim:1,
   crewCamera(camera){crew95Camera(camera,g.crew95[0],g.crew95[1],view,fine?aim:null)}};
  const fps=arena.fallback?18:prefs.fps;
  display={g,width:stage.clientWidth,edge:q('.edge135'),ready:framePacer(fps),stats:prefs.show?frameStats(fps):null,lastReport:0,count:0};arena.reset(g);
  q('.track105').hidden=!!role;
  q('.c95-aim').hidden=!role;q('.c95-line').hidden=!!role;
  ui.focus();frame=requestAnimationFrame(draw);
 }
 function draw(ms){
  if(!playing)return;
  frame=requestAnimationFrame(draw);
  if(document.hidden||!display.ready(ms))return;
  if(display.stats){
   if(lastFrame>=0)display.stats.tick(ms-lastFrame);
   if(!display.lastReport)display.lastReport=ms;
   if(++display.count&&ms-display.lastReport>=900){
    const m=display.stats.sample();
    text('.c95-fps',Math.round(display.count*1000/(ms-display.lastReport))+' FPS · P95 '+m.p95+' ms · '+t('Takılma ','Hitches ')+m.hitches);
    display.count=0;display.lastReport=ms;
   }
  }
  const dt=lastFrame<0?0:clip((ms-lastFrame)*.001,0,.12);lastFrame=ms;
  const at=clock(),team=state.seat>>1,{g,previous,from,target}=display;
  const span=Math.max(40,Math.min(125,target-from));
  const f=previous?clip((at-epoch)/span,0,1):1;
  display.frame=Math.round((from+(target-from)*f-state.begin)/50)*50+state.begin;
  const sample=i=>{
   const v=state.bikes[team^i];
   if(f===1)return v;
   return tweenBike(previous[i],v,f,true);
  };
  const a=sample(0),b=sample(1);
  const elapsed=Math.max(0,at-state.begin)*.001;
  const age=v=>(at-(v.last?.at||0))*.001;
  crewPose(g,a,b,at,state.begin,view,state.call);
  // Maintain forward wheel travel during the network interval.
  const drift=clip((at-display.frame)*.001,0,.35);
  g.roadTime+=(a.speed+b.speed)*drift/40;
  if(display.road!==undefined)g.roadTime=clip(g.roadTime,display.road,display.road+dt*2.1+.005);
  display.road=g.roadTime;
  const radio=state.call&&at-state.call.at<1800?state.call:null;
  text('.air105',radio?job(radio.from)+' · '+phrases[radio.word]:'');
  const support=button('brace'),on=a.assist>at;
  const activeAttack=a.tuck>at;
  const [label,blocked,fx]=cue115(a,state.seat,at),attack=button('attack');
  attack.disabled=blocked||at<state.begin;
  if(attack.dataset.fx!==fx)attack.dataset.fx=fx;
  if(attack.textContent!==label)attack.textContent=label;
  support.disabled=!!role||on||activeAttack||a.offer>at||a.focus<100||at<state.begin;
  const gate=a.splits?.length,split=gate?a.splits[gate-1]:0,other=gate?b.splits?.[gate-1]:0;
  const splitText=split&&at-state.begin-split<2200?(gate*250)+' m  ·  '+seconds115(split)+' s'+(other?'  '+(split>other?'+':'')+seconds115(split-other)+' s':''):'';
  text('.split115',splitText);
  support.parentNode.classList.toggle('lit',on||a.focus>=100);
  support.style.setProperty('--charge',(on?clip((a.assist-at)/25,0,100):a.focus||0)+'%');
  text('[data-act=brace]',driveLabel(a,at));
  arena.render(g,dt);
  const place=(sel,x,y)=>{
   const pt=arena.screen(x,y,b.lane-22),el=q(sel);
   el.style.left=pt.x+'px';el.style.top=pt.y+'px';
  };
  if(role){
   aim.x=clip(aim.x-steering()*dt*3.7,-4.9,5.9);
   aim.y=clip(aim.y+throttle()*dt*2.1,-.5,2.4);
   place('.c95-aim',aim.x+a.dx,aim.y+a.dy);
   // A direction cue when the target leaves the zoomed frame. Never snap
   // the sight to a rider, and never modify the player's submitted aim.
   const point=fine?arena.screen(b.x+.51,1.15,b.lane-22):null;
   const lost=point&&(point.x<0||point.x>display.width);
   if(display.edge.hidden!==!lost)display.edge.hidden=!lost;
   if(lost)display.edge.classList.toggle('west',point.x<0);
  }
  q('.c95-mark').hidden=view===1||a.mark<=at;
  if(a.mark>at&&view!==1)place('.c95-mark',b.x+.52,2.12);
  for(const [sel,v] of [['.c95-team',a],['.c95-foe',b]]){
   text(sel+' b',sprint?Math.floor(v.distance)+' / 750 m':v.hp+' HP');
   q(sel+' i').style.width=(sprint?v.distance/7.5:v.hp/1.6)+'%';
  }
  text('.c95-top strong',sprint?elapsed.toFixed(1)+' s':time(state.end-Math.max(at,state.begin))+' s');
  const prep=time(state.begin-at);
  const impact=offense=>sprint?(offense?t('Rakip yavaşladı','Rival slowed'):t('Yavaşladın','Slowed')):'−'+(offense?a:b).last.damage+' HP';
  const combo=a.syncUntil>at,relay=!activeAttack&&a.relay>at;
  text('.c95-tip',prep?job(role)+'　·　'+prep:combo?t('Kombo · +1 mermi','Combo · +1 round'):age(a)<.7?(a.last.damage?impact(true):t('Iska','Miss')):age(b)<.7&&b.last.damage?impact(false):'');
  q('.c95-tip').classList.toggle('warn95',!combo&&!prep&&age(a)>=.7);
  q('.c95-tip').classList.toggle('sync125',combo);
  const tip=role?t('İşaretle · Doldur · Ateş','Mark · Reload · Fire')+'　M / R / '+t('Boşluk','Space'):t('Sarı çizgiyi yeşil alanda tut','Keep the yellow line inside the green zone');
  text('.c95-note',failed||now()-seenAt>1200?t('Yeniden bağlanıyor…','Reconnecting…'):prep?(sprint?t('750 m · İsabetler rakibi yavaşlatır','750 m · Hits slow the rival'):t('75 sn · Önce can, eşitlikte mesafe','75 s · Most HP wins, then distance')):
   activeAttack?t('Atak sonrası isabet → +1 mermi','Hit after boost → +1 round'):
   relay?t('İsabet → +1 mermi · ','Hit → +1 round · ')+((a.relay-at)/1000).toFixed(1)+' s':a.offer>at?(a.ask===state.seat?t('Ekip arkadaşın bekleniyor','Waiting for teammate'):t('Atak için onayla','Accept the boost')):
   a.mark>at?(sprint?t('İşaretli · Daha uzun yavaşlama','Marked · Longer slowdown'):t('İşaretli · +6 hasar','Marked · +6 damage')):b.mark>at?t('Hedef sensin','You are marked'):elapsed<4&&(!role||matchMedia('(pointer:fine)').matches)?tip:'');
  const speed=Math.round(a.speed*3.6)+' km/h',ammo=a.reload>at?t('Doluyor ','Loading ')+time(a.reload-at):a.ammo+' / 4';
  text('.c95-info',job(role)+'　·　'+(role?ammo:speed));
  const diff=Math.round(a.distance-b.distance-(sprint?0:2)*(team?-1:1));
  const badge=q('.c95-badge'),mag=q('.mag125');
  if(mag.dataset.ammo!==String(a.ammo)){
   mag.dataset.ammo=a.ammo;
   for(let i=0;i<4;i++)mag.children[i].classList.toggle('filled',i<a.ammo);
  }
  mag.classList.toggle('loading',a.reload>at);
  badge.classList.toggle('relay125',relay);
  if(relay)badge.style.setProperty('--relay',Math.ceil((a.relay-at)/35)+'%');
  const surge=a.kickEnd>at,following=!surge&&a.catchup>0;
  badge.classList.toggle('surge135',surge||following);
  if(surge||following)badge.style.setProperty('--gap',Math.ceil(surge?(a.kickEnd-at)/18:a.catchup/12.5)+'%');
  text('.c95-badge span',surge?t('Takip ivmesi','Pursuit surge')+' · '+speed:
   following?t('Takip ','Pursuit ')+Math.round(a.catchup/12.5)+'%':role?speed:a.reload>at?t('Artçı dolduruyor','Gunner reloading'):(diff>0?'+':'')+diff+' m · '+t('Sollama ','Passes ')+a.passes);
  if(role){
   button('fire').disabled=activeAttack||!!prep||!a.ammo||a.ready>at||!!a.reload;
   button('reload').disabled=!!prep||!!a.reload||a.ammo===4;
   button('mark').disabled=!!prep||a.scan>at;
   text('[data-act=mark]',a.scan>at?time(a.scan-at)+' s':t('İşaretle','Mark'));
   q('.c95-aim').classList.toggle('warn95',a.jolt>.45||Math.abs(a.lean)>.34);
  }else{
   q('.track105 i').style.left=(50+38*Math.tanh(diff/12))+'%';
   q('.track105 b').style.left=(50-38*Math.tanh(diff/12))+'%';
   q('.c95-line b').style.left=(50+a.line*21)+'%';q('.c95-line i').style.left=(50+a.lane*21)+'%';
  }
 }
 function relay(cmd){
  if(!playing||pending||failed||now()-seenAt>1200)return;
  pending=cmd;poll();
 }
 function target(e){
  if(!role||!playing||!display.g.crew95)return;
  const rect=stage.getBoundingClientRect(),b=display.g.crew95[1];
  if(fine){
   if(grip){
    // Relative movement keeps the thumb clear of the reticle. It does
    // not follow the target or alter the shot trace sent to the referee.
    const k=Math.max(5.2/rect.height,11.8/rect.width)*.46;
    aim={x:clip(grip.x+(e.clientX-grip.cx)*k,-4.9,5.9),y:clip(grip.y-(e.clientY-grip.cy)*k,-.5,2.4)};
   }else grip={...aim,cx:e.clientX,cy:e.clientY};
   return;
  }
  const pt=arena.toPlane(e.clientX-rect.left,e.clientY-rect.top,b.lane-22);
  aim={x:clip(pt.x,-4.9,5.9),y:clip(pt.y,-.5,2.4)};
 }
 function command(action){
  if(!action||!playing||!role||button(action)?.disabled||failed||now()-seenAt>1200)return;
  const command={action,...aim,frame:display.frame??state.at};
  if(pending){
   // Capture the release pose even if the mark or radio ACK is in flight.
   // Never buffer a second shot behind the cooldown of the first.
   if(action==='fire'&&(pending.action==='mark'||pending.call)&&!queuedShot)queuedShot={command,local:now()};
   return;
  }
  pending=command;
  if(action==='reload')sound('reload');
  poll();
 }
 ui.onpointerdown=e=>{
  if(!playing||e.button!==0)return;
  const id=e.target.closest('button')?.dataset.act;
  if(!id&&role&&drag==null){q('.say105').hidden=true;drag=e.pointerId;target(e);ui.setPointerCapture(e.pointerId)}
  if(!role&&['gas','brake','left','right'].includes(id)){
   e.preventDefault();press.set(e.pointerId,id);button(id).setPointerCapture(e.pointerId);button(id).classList.add('held95');poll();
  }
 };
 ui.onpointermove=e=>{if(e.pointerId===drag)target(e)};
 ui.onpointerup=ui.onpointercancel=ui.onlostpointercapture=e=>{
  if(e.pointerId===drag)drag=grip=null;
  const id=press.get(e.pointerId);
  if(id){press.delete(e.pointerId);button(id)?.classList.remove('held95');poll()}
 };
 ui.onkeydown=e=>{
  e.stopPropagation();
  if(!playing){if(e.code==='Enter'&&e.target.matches('input'))button('join').click();return}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space','KeyR','KeyM','KeyC','KeyE','KeyQ','KeyF','KeyZ'].includes(e.code)){
   e.preventDefault();keys.add(e.code);
   if(!e.repeat){
    if(e.code==='KeyZ'&&role)button('lens').click();
    if(e.code==='KeyC')button('view').click();
    if(e.code==='KeyF')button('attack').click();
    if(e.code==='KeyQ')button('radio').click();
    if(e.code==='KeyE'&&!role)button('brace').click();
    if(role)command(({KeyR:'reload',KeyM:'mark',Space:'fire'})[e.code]||'');
    else poll();
   }
  }
 };
 ui.onkeyup=e=>{e.stopPropagation();if(keys.delete(e.code)&&playing&&!role)poll()};
 ui.onclick=e=>{
  const id=e.target.closest('button')?.dataset.act;if(!id)return;
  if(id==='exit'){exit();return}
  if(id==='closefilm'){finish(true);return}
  if(id==='review'){viewReplay();return}
  if(id==='graph'){
   const box=button('graph').getBoundingClientRect();
   viewReplay(e.detail?clip((e.clientX-box.left)/box.width,0,.995):.5);return
  }
  if(id==='route'){
   const el=button(id);el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')!=='true');return
  }
  if(id==='same'||id==='swap'){
   if(rematching||state?.phase!=='end')return;
   rematching=true;button('same').disabled=button('swap').disabled=true;
   if(button('review'))button('review').disabled=true;
   text('.vote105',t('Rövanş bekleniyor…','Waiting for a rematch…'));
   button('route').disabled=true;if(button('graph'))button('graph').disabled=true;
   pending={op:'again',round:state.round,swap:id==='swap',switchRoute:button('route').getAttribute('aria-pressed')==='true'};poll();return;
  }
  if(id==='radio'){const bar=q('.say105');bar.hidden=!bar.hidden;return}
  if(id.startsWith('call-')){q('.say105').hidden=true;relay({call:id.slice(5)});return}
  if(id==='attack'){relay({attack:true});return}
  if(id==='brace'){if(!role)relay({brace:true});return}
  if(id==='share'){
   const url=new URL(location.href);url.search='';url.hash='';
   url.searchParams.set('crew',code);if(sprint)url.searchParams.set('race','750');if(state.map===56)url.searchParams.set('gs','dolomites');
   const ok=()=>text('[data-act=share]',t('Bağlantı kopyalandı','Link copied'));
   const fallback=()=>{text('.c95-note',url.href);q('.c95-note').style.userSelect='text'};
   if(navigator.clipboard)navigator.clipboard.writeText(url.href).then(ok,fallback);else fallback();
   return;
  }
  if(id==='view'||id==='lens'){
   grip=null;
   if(id==='view'){view=view===0?(role?2:1):0;fine=false}
   else{fine=!fine;view=2}
   if(role){
    button('lens').setAttribute('aria-pressed',fine);
    q('.c95-aim').classList.toggle('fine135',fine);
    text('[data-act=lens]',fine?'1×':'2×');
   }
   return
  }
  if(playing){if(['mark','reload','fire'].includes(id))command(id);return}
  if(id==='again'){cleanup(true);invite='';menu();return}
  if(id==='copy'){navigator.clipboard?.writeText(code).then(()=>text('.code95',code+'　✓')).catch(()=>{});return}
  if(id==='start'||id==='pair'){if(!pending){pending={op:id,shuffle:id==='pair'};poll()}return}
  if(busy)return;
  beep();
  if(id==='classic'||id==='sprint'){sprint=id==='sprint';menu()}
  else if(id==='driver'||id==='gunner'){role=id==='driver'?0:1;menu()}
  else if(id==='46'||id==='56'){map=Number(id);menu()}
  else if(['resume','quick','host','join'].includes(id))enter(id);
 };
 ui.oncancel=e=>{e.preventDefault();if(review)finish(true);else exit()};
 window.addEventListener('blur',clearInput);
 window.addEventListener('online',recover115);
 document.addEventListener('visibilitychange',recover115);
 menu();ui.showModal();return exit;
}
