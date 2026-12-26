import {MatchLink} from './link.js';
import {apiURL} from './endpoint.js';
// Serialized requests keep state changes ordered. Only the server awards damage.
const seatKey='cati.duel.v2';
const staleMs=1800;
const errors={
 full:'Bu oda dolu. Arkadaşından yeni bir kod iste.',
 not_found:'Bu kodla bir oda bulunamadı. Kodu kontrol et.',
 expired:'Bu oda artık açık değil. Yeni bir oda kurabilirsin.',
 invalid:'Oda bilgileri geçersiz. Lütfen tekrar dene.',
 unauthorized:'Bu oturum sona erdi. Yeni bir oda kurabilirsin.',
 closed:'Arkadaşın odadan ayrıldı. Yeni bir oda kurabilirsin.',
 offline:'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.'
};
const store=seat=>{try{if(seat)sessionStorage.setItem(seatKey,JSON.stringify(seat));else sessionStorage.removeItem(seatKey)}catch{}};
export function savedSeat(){
 try{
  const seat=JSON.parse(sessionStorage.getItem(seatKey));
  if(/^[A-Z0-9]{6}$/.test(seat?.code)&&/^[a-f0-9]{32}$/.test(seat?.token)&&Date.now()-seat.time<1800000)return seat;
 }catch{}
 return null;
}
async function post(data,keepalive=false){
 const guard=new AbortController();
 const refresh=data.op==='sync'&&data.known!=null;
 const t=setTimeout(()=>guard.abort(),keepalive?3000:refresh?2100:4800);
 try{
  const response=await fetch(apiURL('/api/room'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:guard.signal,keepalive});
  const r=await response.json();
  if(!response.ok||(!r.state&&!r.still))throw new Error(r.error||'offline');
  return r;
 }finally{clearTimeout(t)}
}
export class Duel {
 constructor(input,receive,failure){
  this.input=input;this.receive=receive;this.failure=failure;
  this.link=new MatchLink();this.rtt=0;this.state=null;this.pending=null;this.version=-1;this.offset=0;
  this.resync=false;
  this.resume=event=>{
   if(this.closed||document.hidden||!this.state)return;
   if(this.state.status==='playing'&&(event?.persisted||this.stale))this.recover();
   if(!this.link.live)this.link.retryAt=0;
   this.link.start();this.wake();
  };
  this.sent=0;this.missed=0;this.ack=0;this.closed=false;this.requesting=false;this.attempts=0;
 }
 get stale(){return this.resync||Date.now()-this.ack>staleMs}
 // Waking from a frozen tab can leave an apparently open WebSocket and a
 // pre-freeze poll. Detach both, then fetch one authoritative snapshot
 // without carrying forward old movement, taps or unconfirmed actions.
 recover(){
  this.resync=true;this.pending=null;
  this.link.dispose();this.link=new MatchLink();
  this.requesting=false;this.urgent=false;this.attempts=0;
 }
 now(){return Date.now()+this.offset}
 async connect(op,code,token,loadout){
  let sent=Date.now();
  try{
   let r;
   try{r=await post({op,code,token,loadout})}
   catch(e){
    // A seat already dealt by the queue or saved during reload is safe
    // to resume. Never retry creation/join or a rejected credential.
    if(this.closed||op!=='sync'||(errors[e.message]&&e.message!=='offline'))throw e;
    sent=Date.now();r=await post({op,code,token,known:-1});
   }
   if(this.closed){if(op!=='sync')post({op:'leave',token:r.token,code:r.code},true).catch(()=>{});return}
   this.seat=r.seat;this.code=r.code;this.token=r.token;
   window.addEventListener('online',this.resume);
   window.addEventListener('pageshow',this.resume);
   document.addEventListener('visibilitychange',this.resume);
   this.link.start();this.accept(r,Date.now()-sent);
   this.wake();
  }catch(e){
   if(this.closed)return;
   this.fail(e.message);
  }
 }
 unbind(){
  this.closed=true;this.link.dispose();clearTimeout(this.timer);
  window.removeEventListener('online',this.resume);
  window.removeEventListener('pageshow',this.resume);
  document.removeEventListener('visibilitychange',this.resume);
 }
 fail(code){
  this.unbind();
  if(this.token||code==='unauthorized'||code==='expired'||code==='not_found')store(null);
  this.failure(errors[code]||errors.offline);
 }
 accept(r,rtt){
  if(this.closed||r.version<this.version||(r.version===this.version&&r.now<this.stamp))return;
  if(r.still&&(this.resync||!this.state||r.version!==this.version))return;
  const restored=this.resync;this.resync=false;
  this.stamp=r.now;
  if(!r.still){
   if(r.state.status==='closed'&&r.state.winner==null){this.fail('closed');return}
   this.spectator=!!r.spectator;this.bench=!!r.bench;this.slot=r.slot??r.seat;
   this.partner=r.partner||this.partner;
   this.watchCode=r.watchCode||this.watchCode;
  }
  const estimate=r.now-Date.now()+Math.min(300,rtt/2);
  // A delayed poll must not jerk a moving arena or restart the countdown.
  // Re-anchor immediately on connect or after a long interruption.
  if(this.version<0||restored||Date.now()-this.ack>3000)this.offset=estimate;
  else if(rtt<=Math.max(180,2.5*this.rtt)){
   const step=this.state?.status==='waiting'||r.now<(r.state||this.state).began?12:2.5;
   this.offset+=Math.max(-step,Math.min(step,.22*(estimate-this.offset)));
  }
  if(restored)this.jitter=this.rtt=0;
  if(rtt>0){
   if(this.rtt)this.jitter=(this.jitter||0)*.8+.2*Math.min(350,Math.abs(rtt-this.rtt));
   this.rtt=this.rtt?this.rtt*.76+rtt*.24:rtt;
  }
  this.version=r.version;this.ack=Date.now();this.attempts=0;
  if(!r.still)this.state=r.state;
  if(this.ack-(this.saved||0)>12000){
   this.saved=this.ack;store({code:this.code,token:this.token,time:this.ack});
  }
  if(r.still)return;
  // A reply to a sync may overtake an action on an old connection. Never
  // replay that command against a different turn or new match.
  if(this.pending&&(this.pending.match!==r.state.match||
     (this.pending.turn!=null&&(this.pending.turn!==r.state.turn||r.state.status!=='playing'))))this.pending=null;
  this.receive(r.state,restored);
 }
 fire(aim,seen,round=0,frame=null){
  if(this.pending||this.closed||this.stale)return false;
  this.pending={op:'fire',aim,round,turn:this.state.turn,match:this.state.match,seen,frame,id:crypto.randomUUID()};
  this.flushAction();return true;
 }
 // A shot goes out immediately, even when a slower sync is still in flight.
 flushAction(){
  if(!this.requesting){this.wake();return}
  if(this.urgent)return;
  this.urgent=true;
  const link=this.link,action=this.pending, start=Date.now();
  this.sent++;this.link.send({...action,code:this.code,token:this.token},post).then(r=>{
   if(this.closed||link!==this.link)return;
   if(action===this.pending)this.pending=null;
   this.accept(r,Date.now()-start);
  }).catch(()=>{if(link===this.link)this.missed++}).finally(()=>{
   if(link!==this.link)return;
   this.urgent=false;
   if(!this.closed&&!this.requesting)this.wake();
  });
 }
 skill(skill){
  if(this.pending||this.closed||this.stale||this.bench||this.spectator)return false;
  this.pending={op:'skill',skill,turn:this.state.turn,match:this.state.match};
  this.flushAction();return true;
 }
 again(redraw=false){
  if(this.closed||this.pending)return;
  this.pending={op:'again',match:this.state.match,...(redraw?{redraw:true}:{})};
  this.wake();
 }
 wake(){
  if(this.closed||this.requesting||!this.state)return;
  clearTimeout(this.timer);
  this.poll();
 }
 async poll(){
  if(this.closed||this.requesting)return;
  const s=this.state;
  if(!this.resync&&s.status==='playing'&&this.stale)this.recover();
  const link=this.link;
  this.requesting=true;
  const action=this.urgent?null:this.pending, body=action||{op:'sync',known:this.resync?-1:this.version,rtt:Math.min(5000,Math.round(this.rtt)),turn:s.turn,match:s.match,...(s.status==='playing'&&!this.resync?this.input(s):{})};
  const start=Date.now();
  try{
   if(s.status==='playing')this.link.start();
   this.sent++;const r=await this.link.send({...body,code:this.code,token:this.token},post);
   if(this.closed||link!==this.link)return;
   if(action===this.pending)this.pending=null;
   this.accept(r,Date.now()-start);
  }catch(err){
   if(this.closed||link!==this.link)return;
   if(errors[err.message]&&err.message!=='offline'){this.fail(err.message);return}
   ++this.attempts;this.missed++;
   if(Date.now()-this.ack>46000){this.fail('offline');return}
  }finally{
   if(link===this.link)this.requesting=false;
   if(link===this.link&&!this.closed&&this.state.status!=='closed'&&!(this.state.status==='finished'&&['ranked','cup'].includes(this.state.mode))){
    const step=this.state.status==='playing'?(document.hidden?650:this.spectator||this.bench?145:this.link.live?65:92):850;
    const delay=this.attempts?Math.min(2800,this.attempts*450):this.pending&&!this.urgent?0:Math.max(12,step-(Date.now()-start));
    this.timer=setTimeout(()=>this.poll(),delay);
   }
  }
 }
 stop(notify=true){
  if(this.closed)return;
  this.unbind();store(null);
  if(this.token&&notify&&!this.spectator)post({op:'leave',code:this.code,token:this.token,match:this.state?.match},true).catch(()=>{});
 }
}
