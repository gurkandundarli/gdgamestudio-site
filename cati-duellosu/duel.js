import {apiURL} from './endpoint.js';
// Serialized requests keep state changes ordered. Only the server awards damage.
const seatKey='cati.duel.v2';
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
 const t=setTimeout(()=>guard.abort(),keepalive?3000:4800);
 try{
  const response=await fetch(apiURL('/api/room'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:guard.signal,keepalive});
  const r=await response.json();
  if(!response.ok||!r.state)throw new Error(r.error||'offline');
  return r;
 }finally{clearTimeout(t)}
}
export class Duel {
 constructor(input,receive,failure){
  this.input=input;this.receive=receive;this.failure=failure;
  this.state=null;this.pending=null;this.version=-1;this.offset=0;
  this.ack=0;this.closed=false;this.requesting=false;this.attempts=0;
 }
 now(){return Date.now()+this.offset}
 async connect(op,code,token,loadout){
  try{const r=await post({op,code,token,loadout});
   if(this.closed){if(op!=='sync')post({op:'leave',token:r.token,code:r.code},true).catch(()=>{});return}
   this.seat=r.seat;this.code=r.code;this.token=r.token;
   this.accept(r,0);
   this.wake();
  }catch(e){
   if(this.closed)return;
   this.fail(e.message);
  }
 }
 fail(code){
  this.closed=true;clearTimeout(this.timer);
  if(this.token||code==='unauthorized'||code==='expired'||code==='not_found')store(null);
  this.failure(errors[code]||errors.offline);
 }
 accept(r,rtt){
  if(this.closed||r.version<this.version)return;
  if(r.state.status==='closed'&&r.state.winner==null){this.fail('closed');return}
  const estimate=r.now-Date.now()+Math.min(300,rtt/2);
  this.offset=this.version<0?estimate:(.78*this.offset+.22*estimate);
  this.version=r.version;this.state=r.state;this.ack=Date.now();this.attempts=0;
  if(this.ack-(this.saved||0)>12000){
   this.saved=this.ack;store({code:this.code,token:this.token,time:this.ack});
  }
  this.receive(r.state);
 }
 fire(aim,seen,round=0){
  if(this.pending||this.closed)return false;
  this.pending={op:'fire',aim,round,turn:this.state.turn,match:this.state.match,seen,id:crypto.randomUUID()};
  this.wake();return true;
 }
 again(){
  if(this.closed||this.pending)return;
  this.pending={op:'again',match:this.state.match};
  this.wake();
 }
 wake(){
  if(this.closed||this.requesting||!this.state)return;
  clearTimeout(this.timer);
  this.poll();
 }
 async poll(){
  if(this.closed||this.requesting)return;
  this.requesting=true;
  const s=this.state;
  const action=this.pending, body=action||{op:'sync',turn:s.turn,match:s.match,...(s.status==='playing'?this.input(s):{})};
  const start=Date.now();
  try{
   const r=await post({...body,code:this.code,token:this.token});
   if(this.closed)return;
   if(action===this.pending)this.pending=null;
   this.accept(r,Date.now()-start);
  }catch(err){
   if(this.closed)return;
   if(errors[err.message]&&err.message!=='offline'){this.fail(err.message);return}
   ++this.attempts;
   if(Date.now()-this.ack>46000){this.fail('offline');return}
  }finally{
   this.requesting=false;
   if(!this.closed&&this.state.status!=='closed'&&!(this.state.status==='finished'&&['ranked','cup'].includes(this.state.mode))){
    const step=this.state.status==='playing'?(document.hidden?850:155):950;
    const delay=this.attempts?Math.min(2800,this.attempts*450):this.pending?0:Math.max(32,step-(Date.now()-start));
    this.timer=setTimeout(()=>this.poll(),delay);
   }
  }
 }
 stop(notify=true){
  if(this.closed)return;
  this.closed=true;clearTimeout(this.timer);store(null);
  if(this.token&&notify)post({op:'leave',code:this.code,token:this.token,match:this.state?.match},true).catch(()=>{});
 }
}
