// The same logical range is letterboxed on narrow and wide displays.
export const trialTotal=10,trialBeat=1450,trialMax=trialBeat*trialTotal;
export function trialTarget(seed,elapsed){
 const i=Math.floor(elapsed/trialBeat),phase=elapsed/trialBeat-i;
 const wave=seed%8191+i*17.27;
 return {x:500+Math.round(315*Math.sin(wave)+79*Math.sin(wave+phase*4)),
  y:500+Math.round(270*Math.cos(wave*1.491)+79*Math.cos(wave+phase*3)),i};
}
export function trialScore(seed,trace){
 if(!Array.isArray(trace)||trace.length>trialTotal)return null;
 let last=-1,score=0,hits=0;
 const marks=[];
 for(const shot of trace){
  if(!Array.isArray(shot)||shot.length!==3||!shot.every(Number.isInteger))return null;
  const [at,x,y]=shot,target=trialTarget(seed,at);
  if(at<0||at>=trialMax||x<0||x>1000||y<0||y>1000||target.i<=last)return null;
  last=target.i;
  const d=Math.hypot(target.x-x,target.y-y);
  const points=d<=80?Math.round(100-d*.75+50*(1-at%trialBeat/trialBeat)):0;
  if(points)hits++;score+=points;marks.push(points);
 }
 return {score,hits,marks};
}
