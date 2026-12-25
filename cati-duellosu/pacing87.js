// Refresh-rate-independent scheduler. The next deadline belongs to the
// panel clock, even when the previous frame arrived partway through a tick.
export function framePacer(fps=60){
 const step=1000/fps;
 let due=0;
 return now=>{
  if(now+1.1<due)return false;
  if(!due||now-due>step*4)due=now+step;
  else due+=step*Math.max(1,Math.floor((now-due+1.1)/step)+1);
  return true;
 };
}
export function frameStats(fps=60){
 const frames=new Float32Array(120);
 let head=0,n=0,hitches=0;
 return {
  tick(ms){
   if(ms<=0||ms>2500)return;
   frames[head++%frames.length]=ms;
   n=Math.min(n+1,frames.length);
   if(ms>Math.max(50,2200/fps))hitches++;
  },
  sample(){
   const sorted=frames.slice(0,n).sort();
   return {p95:Math.round(sorted[Math.max(0,Math.ceil(.95*n)-1)]||0),hitches};
  }
 };
}
