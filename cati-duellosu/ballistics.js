// Six ternary digits. Referee accepts only a complete, in-range configuration.
// Timing, drift and damage are always derived locally, never read from a packet.
export function gearCode(value){
 return Number.isInteger(value)&&value>0&&value<729?value:0;
}
export function gearParts(code){
 const n=gearCode(code);
 return {barrel:n%3,stock:Math.floor(n/3)%3,scope:Math.floor(n/9)%3,
  suppressor:Math.floor(n/27)%3,magazine:Math.floor(n/81)%3,ammo:Math.floor(n/243)%3};
}
function gearDrift(p){
 return [1,1.3,.74][p.barrel]*[1,.66,.88][p.ammo];
}
export function tuneGun(base,code){
 const p=gearParts(code);
 const damage=[0,-2,-4][p.suppressor]+[0,-3,4][p.ammo];
 const bolt=base.bolt*(1+[0,-.08,.09][p.barrel]+[0,-.05,.05][p.stock]+
  [0,-.06,.07][p.scope]+[0,-.10,.06][p.magazine]+[0,0,.09][p.ammo]);
 return {...base,head:base.head+damage,body:base.body+damage,
  bolt:Math.max(340,Math.round(bolt)),zoom:base.zoom*[1,.84,1.26][p.scope],
  sway:[1,1.31,.72][p.stock]*[1,.88,1.18][p.scope]*[1,1.25,.84][p.magazine],
  recoil:[1,1.12,.87][p.stock]*[1,.79,.58][p.suppressor]*[1,1,.78][p.magazine]*[1,1,1.27][p.ammo],
  drift:gearDrift(p)};
}
// Wind is locked to the turn, so even delayed fire sees the same crosswind.
// Each side reads direction relative to its own line of sight.
const gearSkies=['clear','storm','dust','fog','snow','wind','fog','rain','dust','snow','wind','wind','storm','rain','storm','wind','fog','dust','wind','wind','storm','dust','rain','clear','wind','dust','wind','snow','storm','wind','dust','clear','rain','wind','storm','fog','wind','dust','wind','rain','snow','dust','dust','clear','rain','wind','rain',
 'wind','wind','fog','snow','wind','rain','snow','dust','wind','wind'];
export function skyConditions(map,turn){
 const id=Number.isInteger(map)&&map>=0?map:0;
 const cycle=Math.max(0,Math.floor(turn||1)-1);
 const kind=gearSkies[id]||['rain','fog','wind','storm','dust'][id%5];
 const magnitude=id===0||id===23||id===31?0:id<5?1+(id+cycle)%3:3+(id*3+cycle*5)%7;
 return {kind,wind:magnitude&&((id+Math.floor(cycle/2)+Math.floor(cycle/5))%2?-magnitude:magnitude)};
}
export function windShift(map,turn,code){
 return skyConditions(map,turn).wind*.014*gearDrift(gearParts(code));
}
