import {t} from './i18n.js';
export const seconds115=ms=>ms==null?'—':(ms/1000).toFixed(3);
export function tuck115(b,at){
 return Math.max(0,Math.min(1,((b.tuck||0)-at)/250,(at-(b.tuck||0)+2000)/300));
}
export function cue115(a,seat,at){
 if(a.tuck>at)return [t('Atak','Boost')+' '+((a.tuck-at)/1000).toFixed(1),true,'go'];
 if(a.cool>at)return [t('Atak','Boost')+' · '+Math.ceil((a.cool-at)/1000)+' s',true,''];
 if(a.offer>at){
  const mine=a.ask===seat;
  return [(mine?t('Bekle','Wait'):t('Onayla','Accept'))+' · '+Math.ceil((a.offer-at)/1000),mine,'ask'];
 }
 return [t('Atak','Boost'),a.assist>at,''];
}
// Store only the rider's best completed run on this device. Sector times
// are cumulative from the shared race start, measured by the server.
export function splitRecord(state,team){
 const bike=state.bikes[team],id='sr.sprint115.'+state.map+'.'+(state.night?1:0);
 let best;
 try{best=JSON.parse(localStorage.getItem(id))}catch{}
 if(!Array.isArray(best)||best.length!==3||!best.every(v=>Number.isSafeInteger(v)&&v>0))best=[];
 const improved=!!bike.finish&&(!best[2]||bike.finish<best[2]);
 if(improved)try{localStorage.setItem(id,JSON.stringify(bike.splits))}catch{}
 return {best:improved?bike.splits:best,improved};
}
export function sectorSummary(state,team,record){
 const a=state.bikes[team],b=state.bikes[1-team];
 const row=(cls,title,data)=>'<div class="'+cls+'"><b>'+title+'</b>'+data.map(v=>'<span>'+v+'</span>').join('')+'</div>';
 const times=arr=>[0,1,2].map(j=>seconds115(arr?.[j]));
 return '<div class="sectors115">'+row('labels115',t('Süre (sn)','Time (s)'),['250 m','500 m','750 m'])+
  row('ally115',t('Takım','Team'),times(a.splits))+row('rival115',t('Rakip','Rival'),times(b.splits))+
  (record.best.length?row('best115',record.improved?t('Yeni rekor','New best'):t('Rekor','Best'),times(record.best)):'')+'</div>';
}
