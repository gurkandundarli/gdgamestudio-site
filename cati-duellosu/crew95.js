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
export function crew95Camera(camera,a,b,view){
 const aspect=camera.aspect,portrait=aspect<1;
 if(view===2){
  camera.position.set(.44,3.65,-3.25);
  camera.lookAt(.44,1,-22);
  camera.fov=2*Math.atan(Math.max(5.2,11.8/aspect)/37.5)*180/Math.PI;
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

export function openCrew95({hub,map,night,acquire,back,beep=()=>{}}){
 map=map===56?56:46;
 const ui=document.createElement('dialog'),q=s=>ui.querySelector(s),button=id=>q('[data-act="'+id+'"]');
 ui.className='crew95';ui.setAttribute('aria-label','BMW GS 2v2');document.body.append(ui);
 const player=hub.player?.()||hub.loadout().tag;
 let state,role=0,token,code,seq=0,epoch=0,seenAt=0,timer,view=0,frame=0,release,observer,arena,stage,session=0,
  pending=null,active=true,busy=false,playing=false,aim={x:0,y:1},drag,lastFrame=-1,display,failed=false,revision=[0,0];
 const keys=new Set(),press=new Map();
 const clock=()=>epoch+now()-seenAt;
 const text=(s,v)=>{const el=q(s);if(el&&el.textContent!==String(v))el.textContent=v};
 const stored=()=>{try{return JSON.parse(sessionStorage.getItem(storeKey))}catch{return null}};
 const save=value=>{try{if(value)sessionStorage.setItem(storeKey,JSON.stringify(value));else sessionStorage.removeItem(storeKey)}catch{}};
 function clearInput(){keys.clear();press.clear();drag=null;for(const b of ui.querySelectorAll('.held95'))b.classList.remove('held95')}
 function cleanup(leave){
  session++;clearTimeout(timer);cancelAnimationFrame(frame);
  if(leave&&token&&code){save(null);post({op:'leave',token,code},true).catch(()=>{})}
  observer?.disconnect();release?.();clearInput();release=observer=arena=stage=state=code=token=display=pending=null;
  busy=playing=failed=false;lastFrame=-1;seq=0;view=0;aim={x:0,y:1};
 }
 function exit(){if(!active)return;active=false;cleanup(true);ui.close();ui.remove();window.removeEventListener('blur',clearInput);back?.()}
 function menu(error=''){
  const resume=stored(),draft=q('input')?.value||'';
  ui.style.setProperty('--road','url('+(map===46?'toros75.avif':skyline(map))+')');
  ui.innerHTML='<div class="c95-card">'+closeBtn()+'<small>BMW GS　 /　 2 v 2</small><h2>'+t('İki motor, dört oyuncu','Two bikes, four riders')+'</h2>'+
   '<div class="c95-pair">'+[46,56].map(id=>btn(id,route(id))).join('')+'</div>'+
   '<div class="c95-pair">'+btn('driver',job(0))+btn('gunner',job(1))+'</div>'+
   '<p class="c95-help"></p>'+
   (resume?.token&&resume?.code?btn('resume',t('Maça dön','Resume')+' · '+String(resume.code).replace(/[^A-Z0-9]/g,"").slice(0,6),'primary95'):'')+
   btn('quick',t('Hızlı eşleşme','Quick match')+'　·　5 s','primary95')+
   btn('host',t('Arkadaş odası kur','Create private room'))+
   '<div class="c95-pair"><input maxlength="6" autocomplete="off" aria-label="'+t('Oda kodu','Room code')+'" placeholder="'+t('ODA KODU','ROOM CODE')+'">'+btn('join',t('Katıl','Join'))+'</div>'+
   '<p class="c95-note" role="status"></p></div>';
  q('input').value=draft;
  for(const id of [46,56])button(id).setAttribute('aria-pressed',id===map);
  for(const [i,id] of ['driver','gunner'].entries())button(id).setAttribute('aria-pressed',i===role);
  text('.c95-help',role?t('Hedefe dokun veya sürükle. İşaretli rakibe +6 hasar ver. Dört atıştan sonra doldur.','Tap or drag to aim. Mark for +6 damage per hit. Reload after four shots.'):
   t('Oklarla yarış çizgisini izle. Gaz ve frenle rakibini geç. Sert yatış artçının nişanını bozar.','Follow the racing line with the arrows. Pass with throttle and brake. Hard leans shake your gunner’s aim.'));
  text('.c95-note',error||t('5 sn sonra boş koltuklara botlar geçer.','Bots take empty seats after 5 seconds.'));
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
   if(session!==key||!active||state?.phase!=='wait'||document.hidden)return;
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
   ui.innerHTML='<div class="c95-card">'+closeBtn()+'<small>BMW GS　·　'+route(state.map)+'</small><h2></h2>'+
    (state.private?btn('copy',code+'　⧉','code95'):'')+
    '<div class="c95-roster">'+[0,1,2,3].map(i=>'<div><b>'+('AB'[i>>1])+'　'+job(i)+'</b><span></span></div>').join('')+'</div>'+
    btn('start',t('Geri sayımı başlat','Start countdown'),'primary95')+'<p class="c95-note" role="status"></p></div>';
  }
  text('h2',state.deadline?t('Eşleşme','Matching')+' · '+time(state.deadline-clock())+' s':t('Arkadaş odası','Private room'));
  const spans=ui.querySelectorAll('.c95-roster span');
  state.roster.forEach((p,i)=>{spans[i].textContent=p.filled?p.name+(i===state.seat?t(' · Sen',' · You'):''):'—';spans[i].classList.toggle('you95',i===state.seat)});
  button('start').hidden=!(state.host&&state.private&&!state.deadline);
  text('.c95-note',state.deadline?t('Süre bitince botlar katılır.','Bots join when time runs out.'):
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
   const response=await post(op==='resume'?{op:'sync',token,code,seq:++seq}:{op,role,code,token,map,night,name:player,loadout:hub.loadout()});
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
  if(!state||busy||state.phase==='end')return;
  const key=session,cmd=pending;
  busy=true;
  const body=cmd?.op==='start'?{op:'start',token,code}:{op:'sync',token,code,seq:cmd?.seq??++seq,
    ...(!role?{gas:throttle(),steer:steering()}:cmd||{})};
  if(cmd&&body.op==='sync')cmd.seq=body.seq;
  try{
   const response=await post(body);
   if(key!==session)return;
   if(cmd===pending)pending=null;
   busy=false;failed=false;receive(response);
  }catch(e){
   if(key!==session)return;
   busy=false;
   if(['expired','unauthorized','role','invalid'].includes(e.message)){
    save(null);cleanup(false);menu(errorMsg(e));return;
   }
   failed=true;text('.c95-note',t('Yeniden bağlanıyor…','Reconnecting…'));
   timer=setTimeout(poll,600);
  }
 }
 function receive(data){
  state=data;seenAt=now();epoch=data.now;seq=Math.max(seq,data.seq);code=data.code;role=data.seat%2;map=data.map;night=data.night;
  if(data.phase==='end'){save(null);finish();return}
  if(!state.seq||!display||!display.saved||now()-display.saved>3500){save({token,code,seq});if(display)display.saved=now()}
  if(data.phase==='wait')waitRoom();
  else{
   if(!playing)begin();
   // Smooth the bike sockets between network snapshots. Keep the recoil,
   // shot sample and sight offset attached to the displayed simulation tick.
   display.previous=display.g.crew95;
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
  timer=setTimeout(poll,pending?0:data.phase==='wait'?375:155);
 }
 function finish(){
  playing=false;cancelAnimationFrame(frame);observer?.disconnect();release?.();release=observer=null;clearInput();
  const my=state.seat>>1,b=state.bikes[my],enemy=state.bikes[1-my],win=state.winner===my;
  const result=state.winner<0?t('Berabere','Tie'):win?t('Zafer','Victory'):t('Yenilgi','Defeat');
  sound(win?'win':'lose');
  ui.innerHTML='<div class="c95-card">'+closeBtn()+'<small>BMW GS　·　'+route(state.map)+'　·　'+job(role)+'</small><h2>'+result+'</h2>'+
   '<div class="c95-result">'+b.hp+'　/　'+enemy.hp+' HP</div><p>'+t('İsabet','Hits')+'　'+b.hits+' / '+b.shots+'　·　'+t('Sollama','Passes')+'　'+b.passes+'</p>'+
   '<p>'+Math.round(b.distance)+' m　/　'+Math.round(enemy.distance)+' m</p>'+
   btn('again',t('Tekrar oyna','Play again'),'primary95')+btn('exit',t('Geri dön','Back'))+'</div>';
 }
 function begin(){
  playing=true;revision=[0,0];view=role?2:1;
  ui.innerHTML='<div class="c95-stage"></div><div class="c95-hud"><div class="c95-top">'+closeBtn()+
   '<div class="c95-team"><span></span><div><i></i></div><b></b></div><strong></strong>'+
   '<div class="c95-foe"><span></span><div><i></i></div><b></b></div>'+btn('view',t('Açı','View'))+'</div>'+
   '<div class="c95-fps"></div><div class="c95-note"></div><div class="c95-tip"></div><div class="c95-badge"></div><div class="c95-mark"></div><div class="c95-aim"></div>'+
   '<div class="c95-base"><div class="c95-line"><b></b><i></i></div><div class="c95-info"></div></div>'+
   '<div class="c95-left">'+(role?btn('mark',t('İşaretle','Mark'))+btn('reload',t('Doldur','Reload')):btn('left','◀')+btn('right','▶'))+'</div>'+
   '<div class="c95-right">'+(role?btn('fire',t('ATEŞ','FIRE'),'primary95'):btn('brake',t('Fren','Brake'))+btn('gas',t('Gaz','Gas'),'primary95'))+'</div></div>';
  stage=q('.c95-stage');stage.style.backgroundImage='url('+skyline(map)+')';
  release?.();({arena,release}=acquire(stage));
  const prefs=deviceVideo();arena.setQuality(Math.min(prefs.quality,3),prefs.fps);
  const resize=()=>{if(stage?.clientWidth&&stage.clientHeight)arena.resize(stage.clientWidth,stage.clientHeight)};
  observer=new ResizeObserver(resize);observer.observe(stage);resize();
  const my=state.seat&2,p=state.roster[my+1],e=state.roster[3-my];
  const g={map,night,phase:'crew',online:true,bike:my?1:0,enemyBike:my?0:1,weapon:0,enemyWeapon:0,paint:0,enemyPaint:0,
   skin:p.skin,enemySkin:e.skin,name:p.name,enemyName:e.name,turn:1,crates:3,enemyCrates:3,pc:0,ec:0,pFall:0,eFall:0,pAim:1,eAim:1,
   crewCamera(camera){crew95Camera(camera,g.crew95[0],g.crew95[1],view)}};
  const fps=arena.fallback?18:prefs.fps;
  display={g,ready:framePacer(fps),stats:prefs.show?frameStats(fps):null,lastReport:0,count:0};arena.reset(g);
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
  const f=previous?clip((at-epoch)/Math.max(40,Math.min(175,target-from)),0,1):1;
  display.frame=Math.round((from+(target-from)*f-state.begin)/50)*50+state.begin;
  const sample=i=>{
   const v=state.bikes[team^i];
   if(f===1)return v;
   const bike={...v};
   for(const field of ['x','lane','lean','steer','accel','speed','line','dx','dy'])
    bike[field]=previous[i][field]+(v[field]-previous[i][field])*f;
   return bike;
  };
  const a=sample(0),b=sample(1);
  const elapsed=Math.max(0,at-state.begin)*.001,delta=clip((at-state.at)*.001,0,.4);
  const age=v=>(at-(v.last?.at||0))*.001;
  const recoil=v=>Math.max(0,1-age(v)*3.2);
  const road=(a.distance+b.distance+(a.speed+b.speed)*delta)/40;
  Object.assign(g,{crew95:[a,b],px:a.x,ex:b.x,ps:a.steer,es:b.steer,me:a.hp,them:b.hp,ammo:a.ammo,
   pAccel:a.accel,eAccel:b.accel,pStop:Math.max(0,-a.accel),eStop:Math.max(0,-b.accel),
   pGesture:a.mark>at?clip(1-(a.mark-2600-at)/1000,0,1):0,eGesture:b.mark>at?clip(1-(b.mark-2600-at)/1000,0,1):0,
   injured:b.last?.damage ? .45*recoil(b):0,stun:a.last?.damage ? .32*recoil(a):0,
   pLoad:a.reload?elapsed+(a.reload-at)/1000-1.9:-10,eLoad:b.reload?elapsed+(b.reload-at)/1000-1.9:-10,
   roadTime:road,rideSpeed:a.speed,t:elapsed,worldTime:elapsed,zoom:view===2?1:0,chase:view===1,
   recoil:recoil(a),eRecoil:recoil(b)});
  arena.render(g,dt);
  const place=(sel,x,y)=>{
   const pt=arena.screen(x,y,b.lane-22),el=q(sel);
   el.style.left=pt.x+'px';el.style.top=pt.y+'px';
  };
  if(role){
   aim.x=clip(aim.x-steering()*dt*3.7,-4.9,5.9);
   aim.y=clip(aim.y+throttle()*dt*2.1,-.5,2.4);
   place('.c95-aim',aim.x+a.dx,aim.y+a.dy);
  }
  q('.c95-mark').hidden=view===1||a.mark<=at;
  if(a.mark>at&&view!==1)place('.c95-mark',b.x+.52,2.12);
  for(const [sel,v] of [['.c95-team',a],['.c95-foe',b]]){
   text(sel+' b',v.hp+' HP');q(sel+' i').style.width=v.hp/1.6+'%';
  }
  text('.c95-top strong',time(state.end-Math.max(at,state.begin))+' s');
  const prep=time(state.begin-at);
  text('.c95-tip',prep?job(role)+'　·　'+prep:age(a)<.7?(a.last.damage?'−'+a.last.damage+' HP':t('Iska','Miss')):age(b)<.7&&b.last.damage?'−'+b.last.damage+' HP':'');
  q('.c95-tip').classList.toggle('warn95',!prep&&age(a)>=.7);
  const tip=role?t('İşaretle · Doldur · Ateş','Mark · Reload · Fire')+'　M / R / '+t('Boşluk','Space'):t('Sarı çizgiyi yeşil alanda tut','Keep the yellow line inside the green zone');
  text('.c95-note',failed?t('Yeniden bağlanıyor…','Reconnecting…'):prep?t('75 sn · Önce can, eşitlikte mesafe','75 s · Most HP wins, then distance'):
   a.mark>at?t('İşaretli · +6 hasar','Marked · +6 damage'):b.mark>at?t('Hedef sensin','You are marked'):elapsed<4&&(!role||matchMedia('(pointer:fine)').matches)?tip:'');
  const speed=Math.round(a.speed*3.6)+' km/h',ammo=a.reload>at?t('Doluyor ','Loading ')+time(a.reload-at):a.ammo+' / 4';
  text('.c95-info',job(role)+'　·　'+(role?ammo:speed));
  const diff=Math.round(a.distance-b.distance-2*(team?-1:1));
  text('.c95-badge',role?speed:(diff>0?'+':'')+diff+' m　·　'+t('Sollama ','Passes ')+a.passes);
  if(role){
   button('fire').disabled=!!prep||!a.ammo||a.ready>at||!!a.reload;
   button('reload').disabled=!!prep||!!a.reload||a.ammo===4;
   button('mark').disabled=!!prep||a.scan>at;
   text('[data-act=mark]',a.scan>at?time(a.scan-at)+' s':t('İşaretle','Mark'));
   q('.c95-aim').classList.toggle('warn95',a.jolt>.45||Math.abs(a.lean)>.34);
  }else{
   q('.c95-line b').style.left=(50+a.line*21)+'%';q('.c95-line i').style.left=(50+a.lane*21)+'%';
  }
 }
 function target(e){
  if(!role||!playing||!display.g.crew95)return;
  const rect=stage.getBoundingClientRect(),b=display.g.crew95[1];
  const pt=arena.toPlane(e.clientX-rect.left,e.clientY-rect.top,b.lane-22);
  aim={x:clip(pt.x,-4.9,5.9),y:clip(pt.y,-.5,2.4)};
 }
 function command(action){
  if(!action||!playing||!role||pending||button(action)?.disabled)return;
  pending={action,...aim,frame:display.frame??state.at};
  if(action==='reload')sound('reload');
  poll();
 }
 ui.onpointerdown=e=>{
  if(!playing||e.button!==0)return;
  const id=e.target.closest('button')?.dataset.act;
  if(!id&&role){drag=e.pointerId;target(e);ui.setPointerCapture(e.pointerId)}
  if(!role&&['gas','brake','left','right'].includes(id)){
   e.preventDefault();press.set(e.pointerId,id);button(id).setPointerCapture(e.pointerId);button(id).classList.add('held95');poll();
  }
 };
 ui.onpointermove=e=>{if(e.pointerId===drag)target(e)};
 ui.onpointerup=ui.onpointercancel=ui.onlostpointercapture=e=>{
  if(e.pointerId===drag)drag=null;
  const id=press.get(e.pointerId);
  if(id){press.delete(e.pointerId);button(id)?.classList.remove('held95');poll()}
 };
 ui.onkeydown=e=>{
  e.stopPropagation();
  if(!playing){if(e.code==='Enter'&&e.target.matches('input'))button('join').click();return}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space','KeyR','KeyM','KeyC'].includes(e.code)){
   e.preventDefault();keys.add(e.code);
   if(!e.repeat){
    if(e.code==='KeyC')button('view').click();
    if(role)command(({KeyR:'reload',KeyM:'mark',Space:'fire'})[e.code]||'');
    else poll();
   }
  }
 };
 ui.onkeyup=e=>{e.stopPropagation();if(keys.delete(e.code)&&playing&&!role)poll()};
 ui.onclick=e=>{
  const id=e.target.closest('button')?.dataset.act;if(!id)return;
  if(id==='exit'){exit();return}
  if(id==='view'){view=view===0?(role?2:1):0;return}
  if(playing){if(['mark','reload','fire'].includes(id))command(id);return}
  if(id==='again'){cleanup(false);menu();return}
  if(id==='copy'){navigator.clipboard?.writeText(code).then(()=>text('.code95',code+'　✓')).catch(()=>{});return}
  if(id==='start'){pending={op:'start'};poll();return}
  if(busy)return;
  beep();
  if(id==='driver'||id==='gunner'){role=id==='driver'?0:1;menu()}
  else if(id==='46'||id==='56'){map=Number(id);menu()}
  else if(['resume','quick','host','join'].includes(id))enter(id);
 };
 ui.oncancel=e=>{e.preventDefault();exit()};
 window.addEventListener('blur',clearInput);
 menu();ui.showModal();return exit;
}
