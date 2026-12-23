// Shared defaults for the server referee, the training arena and the kit screen.
export const weapons=[
 {name:'Poyraz',head:65,body:45,bolt:760,zoom:1,role:'Dengeli'},
 {name:'Şimşek',head:57,body:40,bolt:480,zoom:.94,role:'Seri atış'},
 {name:'Gök Gürültüsü',head:77,body:54,bolt:1510,zoom:.92,role:'Ağır'},
 {name:'Şahin',head:80,body:33,bolt:1120,zoom:1.33,role:'Uzak görüş'},
 {name:'Pars',head:55,body:51,bolt:990,zoom:1.08,role:'Taktik'}
];
export const arenas=['İstanbul','Tokyo','Dubai','Venedik','Alpler','Ekspres','Helikopter','Sürat Tekneleri','Tır Konvoyu'];
export const skyline=map=>map?'arena'+map+'.webp':'city.webp';
export function kit(raw) {
 const item=(k,num)=>Number.isInteger(raw?.[k])&&raw[k]>=0&&raw[k]<num?raw[k]:0;
 return {map:item('map',arenas.length),weapon:item('weapon',5),skin:item('skin',6),paint:item('paint',4)};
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
export function supplyBox(x,y,missing=0){
 if(Math.abs(Math.abs(x)-3.48)>.22||Math.abs(y-.64)>.34)return 0;
 const bit=x<0?1:2;
 return missing&bit?0:bit;
}
export function nextDash(x){return Math.max(-4.85,Math.min(4.85,x+(x>=0?-1:1)*2.35))}
export const skillFlags={focus:1,decoy:2,smoke:4,dash:8,repair:16};
