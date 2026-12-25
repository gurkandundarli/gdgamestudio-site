import {apiURL} from './endpoint.js';

// Reuse one connection for small updates. HTTP stays available while the
// socket negotiates or reconnects, including a mobile network handover.
export class MatchLink {
 constructor(){
  this.seq=0;this.inflight=new Map();this.retryAt=0;this.fails=0;this.timeouts=0;
 }
 start(){
  if(this.disposed||this.socket||!window.WebSocket||location.protocol!=='https:'||Date.now()<this.retryAt)return;
  try{
   const url=new URL(apiURL('/api/live'),location.href);
   url.protocol='wss:';
   const ws=this.socket=new window.WebSocket(url);
   this.handshake=setTimeout(()=>{if(this.socket===ws&&!this.live)this.close()},3000);
   ws.onopen=()=>{if(this.socket===ws)clearTimeout(this.handshake)};
   ws.onmessage=e=>{
    if(ws!==this.socket)return;
    try{
     const {id,reply}=JSON.parse(e.data),item=this.inflight.get(id);
     if(!item)return;
     this.inflight.delete(id);clearTimeout(item.timer);
     // An upgrade by itself is not proof of a healthy data path.
     const sample=Math.max(1,Date.now()-item.start);
     this.mean=this.mean ? .8*this.mean+.2*sample : sample;
     this.jitter=.8*(this.jitter||0)+.2*Math.abs(sample-this.mean);
     this.fails=0;this.retryAt=0;
     item.resolve(reply);
    }catch{this.close()}
   };
   ws.onerror=ws.onclose=()=>{if(ws===this.socket)this.close()};
  }catch{this.close()}
 }
 get live(){return this.socket?.readyState===1}
 get recovering(){return this.fails>0&&!this.live}
 close(){
  clearTimeout(this.handshake);
  const ws=this.socket;this.socket=null;
  this.retryAt=Date.now()+Math.min(30000,1000*2**Math.min(5,this.fails++));
  if(ws){ws.onclose=ws.onerror=ws.onopen=ws.onmessage=null;try{ws.close()}catch{}}
  for(const item of this.inflight.values()){clearTimeout(item.timer);item.resolve(null)}
  this.inflight.clear();
 }
 dispose(){this.disposed=true;this.close()}
 async send(data,fallback){
  if(this.disposed)throw Error('closed');
  if(!this.live)return fallback(data);
  // Fire commands carry an idempotency key. A lost acknowledgement on a
  // fast link should not hold up the following shot for a whole second.
  const limit=data.op==='fire'&&this.mean?
    Math.round(Math.min(1300,Math.max(260,3*this.mean+4*this.jitter+100))):Math.max(1000,Math.min(1700,(this.mean||0)*3));
  const reply=await new Promise(resolve=>{
   const id=++this.seq;
   this.inflight.set(id,{resolve,start:Date.now(),timer:setTimeout(()=>{
    if(!this.inflight.has(id))return;
    this.timeouts++;this.close();
   },limit)});
   try{this.socket.send(JSON.stringify({id,data}))}catch{this.close()}
  });
  if(this.disposed)throw Error('closed');
  if(!reply)return fallback(data);
  if(!reply.state&&!reply.still)throw Error(reply.error||'offline');
  return reply;
 }
}
