import {gearCode,tuneGun} from './ballistics.js';
// Shared defaults for the server referee, the training arena and the kit screen.
export const weapons=[
 {name:'Poyraz',head:65,body:45,bolt:760,zoom:1,role:'Dengeli'},
 {name:'Şimşek',head:57,body:40,bolt:480,zoom:.94,role:'Seri atış'},
 {name:'Gök Gürültüsü',head:77,body:54,bolt:1510,zoom:.92,role:'Ağır'},
 {name:'Şahin',head:80,body:33,bolt:1120,zoom:1.33,role:'Uzak görüş'},
 {name:'Pars',head:55,body:51,bolt:990,zoom:1.08,role:'Taktik'}
];
export const arenas=['İstanbul','Tokyo','Dubai','Venedik','Alpler','Ekspres','Helikopter','Sürat Tekneleri','Tır Konvoyu','Teleferik','Gökdelen Vinçleri','Uçaklar','Petrol Platformu','Motosikletler','Savaş Gemileri','Serbest Düşüş','Kapadokya','Çöken Gökdelen','Boğaz Köprüsü', 'Formula', 'Süper Tankerler', 'Yanardağ', 'Amazon', 'Uzay İstasyonu', 'Kargo Uçakları', 'Çöl Rallisi','İstanbul Otoyolu', 'Alp Kayak Merkezi', 'Hortum', 'Korsan Gemileri', 'Şantiye', 'Ay Yüzeyi', 'Siber Şehir', 'Savaş Jetleri', 'Tsunami', 'Orta Çağ Kalesi','Antalya Sahil Yolu', 'Gize Piramitleri', 'Japon Tapınağı', 'Amazon Şelalesi', 'Antarktika', 'Lav Nehri', 'Mars Kolonisi', 'Lunapark', 'Las Vegas', 'Vahşi Batı', 'Toroslar · BMW GS','Kapadokya · Şafak','İstanbul Boğazı','Karadeniz Yaylaları','İsviçre Alpleri','Rio de Janeiro','Şanghay','Norveç Fiyortları','Avustralya','Kanada · Yangın Hattı','Dolomitler · BMW GS'];
export const ridesBike=map=>map===46||map===56;
export const openLane=map=>map===15||ridesBike(map);
export const headCenter=map=>ridesBike(map)?1.65:1.01;
export const skyline=map=>map===46?'torosView75.avif':map?'arena'+map+'.avif':'city.avif';
export const inscription=value=>typeof value==='string'?value.replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,16):'';
export function kit(raw) {
 const item=(k,num)=>Number.isInteger(raw?.[k])&&raw[k]>=0&&raw[k]<num?raw[k]:0;
 const custom=arenaCustom(raw);
 const tag=inscription(raw?.tag);
 return {...custom,...(ridesBike(raw?.map)&&item('chase',2)?{chase:1}:{}),...(item('luggage',4)?{luggage:raw.luggage}:{}),...(item('bike',5)?{bike:raw.bike}:{}),...(item('look',4096)?{look:raw.look}:{}),...(tag?{tag}:{}),...(gearCode(raw?.gear)?{gear:raw.gear}:{}),map:item('map',arenas.length),weapon:item('weapon',5),skin:item('skin',12),paint:item('paint',4),...(item('role',4)?{role:raw.role}:{}),...(item('night',2)?{night:1}:{})};
}
export function hitResult(weapon,round,cover,head,body,gear=0){
 const gun=tuneGun(weapons[weapon]||weapons[0],gear);
 const kind=cover&&round!==1?'block':head?'head':body?'body':cover?'block':'miss';
 let damage=kind==='head'?gun.head:kind==='body'?gun.body:0;
 if(round===1)damage=Math.round(damage*70/100);
 if(round===2)damage=Math.round(damage*82/100);
 return {kind,damage};
}

// Colors and positions use the local coordinates of the player looking at the crates.
export const hazardHeight=map=>map===10?2.56:.64;
export function hazardX(sign,mounts=0){return sign*((mounts&(sign<0?1:2))?1.16:3.48)}
export function supplyBox(x,y,missing=0,map=0,mounts=0){
 if(openLane(map)||Math.abs(x-hazardX(x<0?-1:1,mounts))>.22||Math.abs(y-hazardHeight(map))>.34)return 0;
 const bit=x<0?1:2;
 return missing&bit?0:bit;
}
export function nextDash(x){return Math.max(-4.85,Math.min(4.85,x+(x>=0?-1:1)*2.35))}
export const skillFlags={focus:1,decoy:2,smoke:4,dash:8,repair:16,chute:32};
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
export function detonation(box,block,round,role,missing,target,mounts=0){
 let mask=box;
 if(round===2){
  if(box)mask=3;
  else if(block){
   const b=block.panel*2.32+block.i*.6,sign=Math.sign(b),bit=sign<0?1:2;
   if(sign&&((role===2&&block.panel)||Math.abs(b-hazardX(sign,mounts))<.85))mask=bit;
  }
 }
 mask&=~missing;
 let damage=0;
 for(const [bit,x] of [[1,hazardX(-1,mounts)],[2,hazardX(1,mounts)]])
  if(mask&bit&&Math.abs(x-target)<(role===2?1.85:1.28))damage=role===2?34:22;
 return {mask,damage};
}

// Custom layouts use the defender's coordinates and are confined to private games.
export const arenaCap=k=>Math.floor(k/3)%2?2:3;
export function arenaCustom(raw){
 if(openLane(raw?.map)||!Array.isArray(raw?.layout)||raw.layout.length!==15||
    !raw.layout.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=arenaCap(i)))return {};
 return {layout:raw.layout.slice(),boxes:[0,1,2,3].includes(raw.boxes)?raw.boxes:3,mounts:[0,1,2,3].includes(raw.mounts)?raw.mounts:0};
}
export function arenaRange(collapse=0){return Math.min(4.85,6.12-collapse)}
export function arenaEvent(map,elapsed){
 const collapse=map===17?Math.min(4,Math.max(0,Math.floor(elapsed/10000))):0;
 return {collapse,collapseAge:Math.max(0,(elapsed-collapse*10000)/1000),limit:arenaRange(collapse)};
}
export const arenaMissing=(map,boxes=3,collapse=0)=>openLane(map)||collapse===4?3:3^boxes;
