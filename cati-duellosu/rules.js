// Shared defaults for the server referee, the training arena and the kit screen.
export const weapons=[
 {name:'Poyraz',head:65,body:45,bolt:760,zoom:1,role:'Dengeli'},
 {name:'Şimşek',head:57,body:40,bolt:480,zoom:.94,role:'Seri atış'},
 {name:'Gök Gürültüsü',head:77,body:54,bolt:1510,zoom:.92,role:'Ağır'},
 {name:'Şahin',head:80,body:33,bolt:1120,zoom:1.33,role:'Uzak görüş'},
 {name:'Pars',head:55,body:51,bolt:990,zoom:1.08,role:'Taktik'}
];
export const arenas=['İstanbul','Tokyo','Dubai','Venedik','Alpler','Ekspres','Helikopter','Sürat Tekneleri','Tır Konvoyu','Teleferik','Gökdelen Vinçleri','Uçaklar','Petrol Platformu'];
export const skyline=map=>map?'arena'+map+'.webp':'city.webp';
export function kit(raw) {
 const item=(k,num)=>Number.isInteger(raw?.[k])&&raw[k]>=0&&raw[k]<num?raw[k]:0;
 return {map:item('map',arenas.length),weapon:item('weapon',5),skin:item('skin',6),paint:item('paint',4),...(item('role',4)?{role:raw.role}:{}),...(item('night',2)?{night:1}:{})};
}
export function hitResult(weapon,round,cover,head,body){
 const gun=weapons[weapon]||weapons[0];
 const kind=cover&&round!==1?'block':head?'head':body?'body':cover?'block':'miss';
 let damage=kind==='head'?gun.head:kind==='body'?gun.body:0;
 if(round===1)damage=Math.round(damage*70/100);
 if(round===2)damage=Math.round(damage*82/100);
 return {kind,damage};
}

// Colors and positions use the local coordinates of the player looking at the crates.
export const hazardHeight=map=>map===10?2.56:.64;
export function supplyBox(x,y,missing=0,map=0){
 if(Math.abs(Math.abs(x)-3.48)>.22||Math.abs(y-hazardHeight(map))>.34)return 0;
 const bit=x<0?1:2;
 return missing&bit?0:bit;
}
export function nextDash(x){return Math.max(-4.85,Math.min(4.85,x+(x>=0?-1:1)*2.35))}
export const skillFlags={focus:1,decoy:2,smoke:4,dash:8,repair:16};
export function materialFor(panel,map=0){return panel===0?'concrete':Math.abs(panel)===2?'metal':map%2===1?'glass':'wood'}

// panel and i use the same orientation as the target. Mirror only on the way
// to the renderer, so the server and training use the same fracture pattern.
export function fracture(block,round,map,role){
 if(!block)return [];
 const {panel,i,j}=block,mat=materialFor(panel,map);
 const width=round===2?(role===2?2:1):mat==='glass'&&round!==1?1:0;
 const row=round===2&&(role===2||mat==='wood')?0:j;
 const out=[];
 for(let k=Math.max(-1,i-width);k<=Math.min(1,i+width);k++)
  out.push({panel,i:k,j:mat==='metal'&&role!==2&&k!==i?Math.min(2,row+1):row});
 return out;
}
export function detonation(box,block,round,role,missing,target){
 let mask=box;
 if(round===2){
  if(box)mask=3;
  else if(block?.panel && (role===2||Math.abs(block.panel*2.32+block.i*.6-Math.sign(block.panel)*3.48)<.85))
   mask=block.panel<0?1:2;
 }
 mask&=~missing;
 let damage=0;
 for(const [bit,x] of [[1,-3.48],[2,3.48]])
  if(mask&bit&&Math.abs(x-target)<(role===2?1.85:1.28))damage=role===2?34:22;
 return {mask,damage};
}
