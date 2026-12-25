import {lang,t} from './i18n.js';

// Calendar boundaries use UTC so changing a device's time zone has no effect.
const milestones=[50,150,300,500,750,1050,1400,1800,2400];
const rewards=[20,35,'paint1',60,80,'skin3',120,'skin5','skin10'];
const duplicate={paint1:75,skin3:150,skin5:350,skin10:270};
const tasks=[
 ['matches',2,50,'İki maç bitir','Finish two matches'],
 ['wins',1,40,'Bir maç kazan','Win a match'],
 ['heads',3,60,'Üç kafa vuruşu yap','Land three headshots']
];
export function season(db,now=Date.now()){
 const day=new Date(now).toISOString().slice(0,10),month=day.slice(0,7);
 if(db.season?.month!==month)db.season={month,xp:0,claimed:[]};
 const s=db.season;
 if(s.day!==day)Object.assign(s,{day,matches:0,wins:0,heads:0});
 return s;
}
export function recordMatch(db,win,heads){
 const s=season(db),xp=s.xp;
 s.xp+=25+(win?15:0)+5*Math.min(5,heads);
 const before={...s};
 s.matches++;s.wins+=Number(win);s.heads+=heads;
 for(const [key,goal,bonus] of tasks)if(before[key]<goal&&s[key]>=goal)s.xp+=bonus;
 return s.xp-xp;
}
export function level(s){return milestones.filter(v=>v<=s.xp).length}
function prize(db,i){
 const item=rewards[i];
 return typeof item==='string'&&db.owned.includes(item)?duplicate[item]:item;
}
export function claim(db,month,i){
 const s=season(db);
 if(s.month!==month||!Number.isInteger(i)||i<0||i>=level(s)||s.claimed.includes(i))return false;
 const item=prize(db,i);
 if(typeof item==='string')db.owned.push(item);
 else db.coins+=item;
 s.claimed.push(i);
 return true;
}
export function seasonPage(db,names){
 const s=season(db),lv=level(s),next=milestones[lv];
 const date=new Date(s.day+'T00:00:00Z').toLocaleDateString(lang,{month:'long',year:'numeric',timeZone:'UTC'});
 const progress=(value,max)=>'<progress aria-label="'+value+' / '+max+'" value="'+value+'" max="'+max+'"></progress>';
 const quests=tasks.map(([k,target,bonus,tr,en])=>{
  const value=Math.min(target,s[k]);
  return '<div class="quest"><div>'+t(tr,en)+'<small>'+value+' / '+target+'</small>'+progress(value,target)+'</div><b>'+(value===target?'✓ ':'')+'+'+bonus+' XP</b></div>';
 }).join('');
 const track=milestones.map((need,i)=>{
  const done=s.claimed.includes(i),ready=i<lv&&!done;
  const item=done?rewards[i]:prize(db,i);
  const name=typeof item==='string'?names[item]:'★ '+item;
  return '<div class="tier '+(ready?'ready':done?'done':'')+'"><b>'+(i+1)+'</b><span>'+name+'<small>'+need+' XP</small></span>'+
   (ready?'<button class="hb gold" data-action="claim-'+s.month+'-'+i+'">'+t('AL','CLAIM')+'</button>':'<small>'+(done?t('✓ Alındı','✓ Claimed'):'+'+(need-s.xp)+' XP')+'</small>')+'</div>';
 }).join('');
 return '<div class="passhero"><small>'+date+'</small><strong>'+t('Seviye ','Level ')+lv+' / '+milestones.length+'</strong><b>'+s.xp+(next?' / '+next:'')+' XP</b>'+
  progress(s.xp,next||s.xp)+'</div><h3>'+t('Günlük görevler','Daily quests')+'</h3>'+quests+
  '<p class="tip">'+t('Görev XP’si otomatik eklenir. Her gün 00.00 UTC’de yenilenir.','Quest XP is automatic. Quests reset daily at 00:00 UTC.')+'</p>'+
  '<h3>'+t('Sezon ödülleri','Season rewards')+'</h3>'+track+
  '<p class="tip">'+t('Maçı tamamla ve en az bir kez ateş et. Maç +25 XP, zafer +15, ilk beş kafa vuruşunun her biri +5.','Finish a match with at least one shot. Earn 25 XP per match, 15 more for a win and 5 for each of your first five headshots.')+'</p>'+
  '<p class="tip">'+t('Ay bitmeden ödüllerini al. Sezon her ayın ilk günü 00.00 UTC’de sıfırlanır. Altın ve görünümler bu cihazda kalır. Sende olan görünümler yerine altın alırsın.','Claim rewards before the first of each month at 00:00 UTC. Gold and cosmetics stay on this device after reset. Duplicate cosmetics grant gold.')+'</p>';
}
