import {arenaCustom,arenas} from './rules.js';
// Forty-one bits fit exactly in a JS integer. Each column occupies two bits.
// A two-digit check prevents single-character typos from silently changing maps.
const check=n=>(n%97).toString().padStart(2,'0');
export function mapCode(data){
 const {map,night}=data,{layout,boxes,mounts}=arenaCustom(data);
 if(!layout||!Number.isInteger(map)||!arenas[map]||![0,1].includes(night))return null;
 const n=layout.reduce((a,k)=>a*4+k,((map*2+night)*4+boxes)*4+mounts);
 return n.toString(36).toUpperCase().padStart(8,'0')+check(n);
}
export function readMap(code){
 if(typeof code!=='string')return null;
 code=code.toUpperCase().trim();
 if(!/^[A-Z0-9]{8}\d\d$/.test(code))return null;
 let n=parseInt(code.slice(0,-2),36);
 if(code.slice(-2)!==check(n))return null;
 const pop=()=>{const d=n%4;n=Math.floor(n/4);return d};
 const layout=Array.from({length:15},pop).reverse(),mounts=pop(),boxes=pop();
 const data={layout,boxes,mounts,night:n%2,map:Math.floor(n/2)};
 return mapCode(data)===code?data:null;
}
