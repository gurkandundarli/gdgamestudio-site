import {roadClock} from './race85.js';
import {floodlights} from './night.js';
import {t} from './i18n.js';
import {arenas} from './rules.js';

const duration=2720;
const clamp=n=>Math.max(0,Math.min(1,n));

// Keep at most three poses and never retain another replay inside a clip.
export function montageFrame(clips,progress,angle=0,count=3){
 const cursor=clamp(progress)*clips.length;
 const scene=Math.min(clips.length-1,Math.floor(cursor));
 return {scene,frame:replayFrame(clips[scene],cursor-scene,(angle+scene)%count)};
}
export function recordHighlight(g,hit){
 if(!hit?.damage||!Number.isFinite(hit.x)||!Number.isFinite(hit.y))return;
 const lethal=(hit.mine?g.them:g.me)===0;
 g[hit.mine?'pMood':'eMood']=1;
 const score=hit.damage+(hit.kind==='head'?48:hit.kind==='blast'?26:0)+(hit.glass?18:0)+(lethal?8:0);
 const {bestShot,clips=[],frame,snap,blend,burst,tracePoint,lock,...pose}=g;
 if(clips.length===3&&score<=clips[2].score)return;
 const clip={...pose,score,age:0,phase:'end',showIntro:false,showFly:false,intro:0,cine:null,
  lastImpact:{...hit,nonLethal:!lethal},trace:0,flash:0,marker:0,feedback:0};
 g.clips=[...clips,clip].sort((a,b)=>b.score-a.score).slice(0,3);
 g.bestShot=g.clips[0];
}
// Replays are local. Never send an input, mutate match state,
// resimulate hit detection, or award another result while seeking.
export function replayFrame(state,progress,angle=0){
 const p=clamp(progress),hit=state.lastImpact,fall=hit.nonLethal?0:clamp((p-.46)/.54);
 const flinch=hit.nonLethal&&p>=.46?Math.max(0,.42-(p-.46)*2.72):0;
 // Align older reduced-motion matches with the guided replay timeline.
 const elapsed=state.cine?p*duration/1000:(p-.46)*duration/1000;
 const offset=elapsed-(state.age||0);
 const world=(state.worldTime??state.t)+offset,road=roadClock(state,world);
 return {...state,...(state.roadTime!=null?{roadTime:road.time,rideSpeed:road.speed}:{}),phase:'end',victory:0,zoom:0,shake:0,injured:hit.mine?0:flinch,stun:hit.mine?flinch:0,recoil:0,eRecoil:0,
  t:state.t+offset,worldTime:(state.worldTime??state.t)+offset,
  cine:{...hit,p,angle},pFall:hit.mine===false?fall:0,eFall:hit.mine===false?0:fall};
}

// A shareable score never includes room codes, account IDs or player names.
export function matchSummary(state,won=state.me>0){
 const {round=1,hits=0,shots=0,heads=0}=state;
 const outcome=won?t('Zafer','Victory'):t('Yenilgi','Defeat');
 const accuracy=shots?Math.round(100*hits/shots)+'%':'—';
 const map=t(arenas[state.map]||arenas[0]);
 return ['Scope Rivals · '+outcome,map+' · '+t(round+'. tur','Round '+round),
  t('İsabet','Hits')+' '+hits+'/'+shots+'  ·  '+t('İsabet oranı','Accuracy')+' '+accuracy,
  t('Kafa vuruşu','Headshots')+' '+heads].join('\n');
}
export function createReplay(){
 const stats=document.querySelector?.('#stats');
 if(!stats?.insertAdjacentElement)return {offer(){},close(){}};
 const reel=document.createElement('button');
 reel.type='button';reel.id='reel65';
 const best=document.createElement('button');
 best.id='watchBest55';best.type='button';
 best.textContent=t('✦  MAÇIN ATIŞI','✦  SHOT OF THE MATCH');
 const opener=document.createElement('button');
 opener.id='watchFinal';opener.hidden=true;opener.type='button';
 opener.textContent=t('▶  SON ATIŞI İZLE','▶  WATCH FINAL SHOT');
 const summary=document.createElement('button'),saveSummary=document.createElement('a'),result=document.createElement('span');
 summary.type='button';summary.id='shareMatch34';saveSummary.id='saveMatch34';result.id='matchResult34';
 result.setAttribute('role','status');
 summary.textContent=globalThis.navigator?.share?t('Özeti paylaş','Share stats'):t('Özeti kopyala','Copy stats');
 saveSummary.textContent=t('Özeti indir (.txt)','Download stats (.txt)');
 saveSummary.download='scope-rivals.txt';
 for(const el of [result,saveSummary,summary,reel,best,opener]){
  el.hidden=true;stats.insertAdjacentElement('afterend',el);
 }
 let summaryText='',summaryUrl='';
 summary.onclick=async()=>{
  if(!summaryText)return;
  try{
   if(navigator.share)await navigator.share({title:'Scope Rivals',text:summaryText});
   else{
    await navigator.clipboard.writeText(summaryText);
    result.textContent=t('Özet kopyalandı.','Stats copied.');
   }
  }catch(error){
   if(error.name!=='AbortError')result.textContent=t('Özeti .txt olarak indirebilirsin.','Download your stats as a .txt file.');
  }
 };
 const panel=document.createElement('dialog');
 panel.id='film25';panel.setAttribute('aria-labelledby','film25Title');
 const angles=[t('Mermi','Bullet'),t('Yan açı','Side'),t('Yukarıdan','Overhead'),t('Atıcı','Shooter'),t('Rakip','Rival'),'TV',t('Kask','Helmet')];
 const labels={play:t('Oynat','Play'),pause:t('Duraklat','Pause'),export:t('Klip oluştur','Create clip'),
  still:t('Kareyi kaydet','Save frame'),wait:t('Kaydediliyor…','Recording…')};
 panel.innerHTML=`
 <div class="film25Bar"><strong id="film25Title">${t('SON ATIŞ','FINAL SHOT')}</strong>
 <small id="film25Kind"></small>
 <button type="button" id="film34Portrait" aria-pressed="false">${t('Dikey','Portrait')} 9:16</button>
 <button type="button" id="film25Close" aria-label="${t('Kapat','Close')}">×</button></div>
 <canvas aria-label="${t('Üç boyutlu tekrar','3D replay')}"></canvas>
 <div class="film25Bar film25Scrub">
 <button type="button" id="film25Play"></button>
 <input type="range" min="0" max="1000" step="1" value="0" aria-label="${t('Sahneyi sar','Seek through replay')}">
 <button type="button" id="film25Rate"></button>
 </div>
 <div class="film25Bar film25Bottom">
 <div class="film25Cams" role="group" aria-label="${t('Kamera','Camera')}">
 ${angles.map((str,i)=>`<button type="button" data-view="${i}">${str}</button>`).join('')}
 </div>
 <div class="film25Actions"><button type="button" id="film25Export"></button>
 <a hidden>${t('İndir','Download')}</a>
 <button type="button" id="film25Share" hidden>${t('Paylaş','Share')}</button></div></div>
 <div role="status"></div>`;
 document.body.append(panel);
 const get=q=>panel.querySelector(q),canvas=get('canvas');
 const closeBtn=get('#film25Close'),play=get('#film25Play'),rate=get('#film25Rate');
 const slider=get('input'),views=[...panel.querySelectorAll('[data-view]')];
 const prepare=get('#film25Export'),share=get('#film25Share'),download=get('a'),info=get('[role=status]');
 const portraitBtn=get('#film34Portrait');
 let portrait=false,montage=null;
 const hitTitle=hit=>hit.kind==='head'?t('KAFA VURUŞU','HEADSHOT'):hit.kind==='blast'?t('PATLAMA','BLAST'):t('GÖVDE','BODY HIT');
 const canRecord=!!(canvas.captureStream&&globalThis.MediaRecorder);
 const rates=[1,.5,.25];
 let game,arena,sky,ctx,frame=0,playing=false,p=0,angle=0,speed=1,then=0;
 let capture=null,generation=0,url,file,preview=null;
 function resetFile(){
  generation++;
  if(url)URL.revokeObjectURL(url);
  url=file=null;
  download.hidden=share.hidden=true;
  download.removeAttribute('href');
  prepare.hidden=false;info.textContent='';
 }
 function mark(){
  play.textContent=playing?'Ⅱ':p>=1?'↻':'▶';
  play.setAttribute('aria-label',playing?labels.pause:labels.play);
  rate.textContent=speed+'×';
  rate.setAttribute('aria-label',t('Oynatma hızı ','Playback speed ')+rate.textContent);
  views.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===(angle+(montage?Math.min(montage.length-1,Math.floor(p*montage.length)):0))%angles.length?'true':'false'));
  prepare.textContent=capture?labels.wait:canRecord?labels.export:labels.still;
  portraitBtn.setAttribute('aria-pressed',String(portrait));
  for(const el of [play,slider,rate,...views,prepare,portraitBtn])el.disabled=!!capture;
 }
 function draw(){
  const {scene,frame:current}=montage?montageFrame(montage,p,angle,angles.length):{scene:0,frame:replayFrame(preview,p,angle)};
  if(montage){
   const tag=(scene+1)+' / '+montage.length+'  ·  '+hitTitle(current.lastImpact)+'  −'+current.lastImpact.damage;
   if(get('#film25Kind').textContent!==tag){get('#film25Kind').textContent=tag;mark()}
  }
  arena.render(current,0);
  const w=canvas.width,h=canvas.height;
  ctx.fillStyle='#82bdff';ctx.fillRect(0,0,w,h);
  if(sky?.complete&&sky.naturalWidth){
   const s=Math.max(w/sky.naturalWidth,h/sky.naturalHeight);
   ctx.drawImage(sky,(w-sky.naturalWidth*s)/2,(h-sky.naturalHeight*s)/2,sky.naturalWidth*s,sky.naturalHeight*s);
  }
  // WebGL uses preserveDrawingBuffer:false, so copy within the same frame.
  const src=arena.canvas,k=Math.min(w/src.width,h/src.height);
  ctx.drawImage(src,(w-src.width*k)/2,(h-src.height*k)/2,src.width*k,src.height*k);
  if(current.night)floodlights(ctx,w,h,current,current.worldTime*1000,true);
  const size=Math.max(12,Math.round(Math.min(w,h)*.033));
  ctx.save();ctx.font='900 '+size+'px "Barlow Condensed",sans-serif';
  ctx.shadowBlur=4;ctx.shadowColor='#081c36';ctx.fillStyle='#fff';
  if(portrait){
   const bottom=720*h/w;if(w!==720)ctx.scale(w/720,w/720);
   // Reserve the lower edge for the receiving app's playback controls.
   ctx.shadowBlur=0;ctx.fillStyle='#07172bd9';ctx.fillRect(30,69,660,96);
   ctx.fillStyle='#55f5d6';ctx.fillRect(30,69,8,96);
   ctx.font='900 40px "Barlow Condensed",sans-serif';
   ctx.fillText('SCOPE RIVALS',58,112);
   ctx.fillStyle='#fff';ctx.font='700 26px "Barlow Condensed",sans-serif';
   ctx.fillText(t(arenas[current.map]||arenas[0])+'   /   '+get('#film25Kind').textContent,58,145,590);
   ctx.fillStyle='#ffda71';ctx.font='800 23px "Barlow Condensed",sans-serif';
   ctx.textAlign='right';ctx.fillText(angles[current.cine.angle].toUpperCase()+'  /  '+speed+'×',667,109,237);
   ctx.textAlign='left';
   ctx.fillStyle='#07172bd9';ctx.fillRect(30,bottom-203,660,65);
   ctx.fillStyle='#ffca36';ctx.fillRect(30,bottom-142,660*p,5);
   ctx.fillStyle='#fff';
   const cuts=montage?.length||1;
   for(let j=0;j<cuts;j++)ctx.fillRect(29+660*(j+.46)/cuts,bottom-147,3,15);
   ctx.font='900 29px "Barlow Condensed",sans-serif';
   if(montage)ctx.fillText((current.lastImpact.mine?t('SEN','YOU'):t('RAKİP','RIVAL'))+'   /   '+t('TUR','ROUND')+' '+(current.round||1)+'    •    '+current.lastImpact.damage+' '+t('HASAR','DAMAGE'),56,bottom-162,604);
   else ctx.fillText(t('İsabet','Hits')+'  '+(current.hits||0)+' / '+(current.shots||0)+'    ·    '+
    t('Kafa vuruşu','Headshots')+'  '+(current.heads||0),56,bottom-162,604);
  }else ctx.fillText('SCOPE RIVALS',size*.79,h-size*.75);
  ctx.restore();
  slider.value=Math.round(p*1000);
 }
 function tick(now){
  frame=0;
  if(!playing)return;
  p=clamp(p+Math.min(125,Math.max(0,now-then))*speed/(duration*(montage?.length||1)));then=now;draw();
  if(p<1)frame=requestAnimationFrame(tick);
  else{
   pause();
   if(capture&&capture.recorder.state==='recording')capture.recorder.stop();
  }
 }
 function pause(){
  playing=false;cancelAnimationFrame(frame);frame=0;mark();
 }
 function run(){
  if(p>=1)p=0;
  playing=true;then=performance.now();mark();draw();
  cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);
 }
 function setFormat(vertical){
  portrait=vertical;
  arena.setPortrait?.(vertical);
  const src=arena.canvas,scale=Math.min(1,(arena.cinematic?1920:1280)/Math.max(src.width,src.height));
  canvas.width=portrait?(arena.cinematic?1080:720):Math.max(2,2*Math.round(src.width*scale/2));
  canvas.height=portrait?(arena.cinematic?1920:1280):Math.max(2,2*Math.round(src.height*scale/2));
  ctx=canvas.getContext('2d',{alpha:false});
 }
 portraitBtn.onclick=()=>{
  if(capture)return;
  resetFile();setFormat(!portrait);mark();draw();
 };
 let finalFrame,trigger;
 function show(choice){
  trigger=choice;
  montage=choice===reel&&game?.clips?.length?[...game.clips].reverse():null;
  preview=montage?.[0]||(choice===best?game?.bestShot:finalFrame);
  get('#film25Title').textContent=montage?t('MAÇ ÖZETİ','HIGHLIGHTS'):choice===best?t('MAÇIN ATIŞI','SHOT OF THE MATCH'):t('SON ATIŞ','FINAL SHOT');
  if(!preview||panel.open)return;
  setFormat(!!montage);
  if(!ctx)return;
  resetFile();p=0;angle=0;speed=1;
  get('#film25Kind').textContent=hitTitle(preview.lastImpact);
  if(typeof panel.showModal==='function')panel.showModal();else panel.setAttribute('open','');
  closeBtn.focus({preventScroll:true});run();
 }
 function release(job){
  if(!job||job.released)return;
  job.released=true;
  if(capture===job)capture=null;
  for(const track of job.stream.getTracks())track.stop();
 }
 function close(){
  const wasOpen=panel.open;
  pause();resetFile();
  const job=capture;
  if(job){
   if(job.recorder.state==='recording')job.recorder.stop();
   release(job);
  }
  if(!wasOpen)return;
  if(typeof panel.close==='function')panel.close();else panel.removeAttribute('open');
  if(portrait)arena.setPortrait?.(false);
  portrait=false;
  if(game)arena.render(game,0);
  trigger.focus({preventScroll:true});
 }
 function ready(blob,id){
  if(id!==generation)return;
  if(!blob?.size){info.textContent=t('Kayıt yapılamadı.','Capture failed.');return}
  const type=blob.type||'video/webm',ext=type.includes('png')?'png':type.includes('mp4')?'mp4':'webm';
  const name='scope-rivals-'+(portrait?'9x16-':'')+Date.now()+'.'+ext;
  url=URL.createObjectURL(blob);download.href=url;download.download=name;
  download.hidden=false;prepare.hidden=true;
  download.textContent=t('İndir','Download')+' · '+ext.toUpperCase();
  download.setAttribute('aria-label',t('Kaydı indir','Download capture')+' '+ext.toUpperCase()+(portrait?' 9:16':''));
  try{
   file=new File([blob],name,{type:type.split(';')[0]});
   share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));
  }catch{share.hidden=true}
  info.textContent=ext==='png'?t('Kare hazır.','Frame ready.'):t('Klip hazır.','Clip ready.');
 }
 function still(id){
  if(id!==generation)return;
  try{canvas.toBlob(blob=>ready(blob,id),'image/png')}catch{ready(null,id)}
 }
 function record(){
  pause();resetFile();
  const id=generation;
  if(!canRecord){still(id);return}
  let stream;
  try{
   stream=canvas.captureStream(30);
   const mimeType=['video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4']
     .find(m=>MediaRecorder.isTypeSupported?.(m));
   const recorder=new MediaRecorder(stream,mimeType?{mimeType}:{});
   const chunks=[];
   const job=capture={stream,recorder};
   recorder.ondataavailable=e=>{if(id===generation&&e.data.size)chunks.push(e.data)};
   recorder.onstop=()=>{
    release(job);
    if(id!==generation)return;
    mark();
    if(chunks.length)ready(new Blob(chunks,{type:recorder.mimeType||chunks[0].type}),id);
    else still(id);
   };
   recorder.onerror=()=>{
    release(job);
    if(id!==generation)return;
    recorder.onstop=null;pause();still(id);
   };
   p=0;draw();recorder.start();run();
  }catch{
   if(stream)for(const track of stream.getTracks())track.stop();
   capture=null;pause();still(id);
  }
 }
 share.onclick=async()=>{
  if(!file)return;
  try{await navigator.share({files:[file],title:'Scope Rivals'})}
  catch(e){if(e.name!=='AbortError')info.textContent=t('Dosyayı indirip paylaşabilirsin.','Download the file to share it.')}
 };
 prepare.onclick=record;
 slider.oninput=()=>{pause();p=Number(slider.value)/1000;if(!canRecord)resetFile();draw();mark()};
 play.onclick=()=>{if(playing)pause();else{if(!canRecord)resetFile();run()}};
 rate.onclick=()=>{resetFile();speed=rates[(rates.indexOf(speed)+1)%rates.length];mark()};
 views.forEach((btn,i)=>btn.onclick=()=>{
  resetFile();
  const idx=montage&&p<1?Math.floor(p*montage.length):0;
  angle=(i+angles.length-idx)%angles.length;
  if(p>=1)run();else{mark();draw()}
 });
 reel.onclick=()=>show(reel);opener.onclick=()=>show(opener);best.onclick=()=>show(best);closeBtn.onclick=close;
 panel.oncancel=e=>{e.preventDefault();close()};
 panel.onkeydown=e=>e.stopPropagation();
 return {close,offer(state,scene,panorama,won){
  close();game=state;arena=scene;sky=panorama;
  if(summaryUrl)URL.revokeObjectURL(summaryUrl);
  summaryUrl='';summaryText='';result.textContent='';
  saveSummary.hidden=result.hidden=!state;
  summary.hidden=!state||!(globalThis.navigator?.share||globalThis.navigator?.clipboard?.writeText);
  if(state){
   summaryText=matchSummary(state,won);
   summaryUrl=URL.createObjectURL(new Blob([summaryText],{type:'text/plain;charset=utf-8'}));
   saveSummary.href=summaryUrl;
  }
  const impact=state?.lastImpact;
  finalFrame=impact&&Number.isFinite(impact.y)?{...state,lastImpact:{...impact}}:null;
  opener.hidden=!finalFrame;
  reel.hidden=!state?.clips?.length;
  if(!reel.hidden)reel.textContent=t('▶  DİKEY ÖZET','▶  VERTICAL REEL')+'   ·   '+state.clips.length+t(' ATIŞ',' SHOT'+(state.clips.length===1?'':'S'));
  best.hidden=!state?.bestShot||(!state.bestShot.lastImpact.nonLethal&&!!finalFrame);
 }};
}
