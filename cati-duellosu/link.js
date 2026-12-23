import {apiURL} from './endpoint.js';

// Reuse one connection for small game updates. Failed upgrades never prevent HTTP play.
export class MatchLink {
 constructor(){
  this.seq=0;this.inflight=new Map();this.failedAt=0;
 }
 start(){
  if(this.socket||!window.WebSocket||location.protocol!=='https:'||Date.now()-this.failedAt<45000)return;
  try{
   const url=new URL(apiURL('/api/live'),location.href);
   url.protocol='wss:';
   const ws=this.socket=new window.WebSocket(url);
   ws.onmessage=e=>{
    if(ws!==this.socket)return;
    try{
     const {id,reply}=JSON.parse(e.data), item=this.inflight.get(id);
     if(!item)return;
     this.inflight.delete(id);clearTimeout(item.timer);
     item.resolve(reply);
    }catch{this.close()}
   };
   ws.onerror=ws.onclose=()=>{if(ws===this.socket)this.close()};
  }catch{this.close()}
 }
 get live(){return this.socket?.readyState===1}
 close(){
  const ws=this.socket;this.socket=null;this.failedAt=Date.now();
  if(ws){ws.onclose=ws.onerror=ws.onmessage=null;try{ws.close()}catch{}}
  for(const item of this.inflight.values()){clearTimeout(item.timer);item.resolve(null)}
  this.inflight.clear();
 }
 async send(data,fallback){
  if(!this.live)return fallback(data);
  const reply=await new Promise(resolve=>{
   const id=++this.seq;
   this.inflight.set(id,{resolve,timer:setTimeout(()=>this.close(),1000)});
   try{this.socket.send(JSON.stringify({id,data}))}catch{this.close()}
  });
  if(!reply)return fallback(data);
  if(!reply.state)throw Error(reply.error||'offline');
  return reply;
 }
}
