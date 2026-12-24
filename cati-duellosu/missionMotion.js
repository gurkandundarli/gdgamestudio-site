// Referee and display use the same phase clock, including the 500 ms rewind.
export function missionWalker(j,ms){
 const r=Math.floor(j/6),dir=r%2?-1:1;
 return {x:((j%6*180+95+r*73+dir*ms*(.042+.006*r)+5400)%1080)-40,y:105+r*105,dir};
}
export function missionPoint(t,ms){
 const a=t.phase+t.speed*ms/1000;
 return {x:t.x+t.amp*Math.sin(a),y:t.y+(t.kind==='heli'?Math.sin(a*2)*83:0),dir:Math.sign(t.speed*Math.cos(a))};
}
export function missionLight(s,j,ms,y){
 const origin=j===0?165:835;
 const end=500+490*Math.sin((j===0?1:-1)*ms*(.00071+s.level*.000085)+s.round*2+j*1.45);
 return {x:origin+(end-origin)*y/600,r:23+(54+6*s.level)*y/600};
}
export function missionLit(s,t,ms){
 return [0,1].some(j=>{
  const l=missionLight(s,j,ms,t.y);
  return Math.abs(t.x-l.x)<=l.r;
 });
}
export function missionThermal(ms){
 return (ms+3600)%8000<3200;
}
// Patrols take cover at one end of their local route, leaving cover to fire.
export function missionCover(s,j,ms){
 const t=s.targets[j];
 return s.mode==='siege'&&j!==s.threat&&Math.sin(t.phase+t.speed*ms/1000)>.76;
}
