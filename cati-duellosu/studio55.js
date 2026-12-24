import {t} from './i18n.js';
import {inscription} from './rules.js';
import {preview} from './preview.js';

export const faces=[t('Kaptan','Captain'),'Neon',t('Serap','Mirage'),t('İzci','Scout'),t('Buzul','Glacier'),t('Amiral','Admiral'),t('Kıvılcım','Spark'),t('Kuzgun','Raven'),'Atlas',t('Mercan','Coral'),t('Şahin','Falcon'),t('Ayaz','Frost')];
const traits=[
 t('Soğukkanlı lider','Steady leader'),t('Sahnenin yıldızı','Showstopper'),t('Sessiz avcı','Silent hunter'),t('Ele avuca sığmaz','Restless scout'),
 t('Zirvenin sabrı','Patient climber'),t('Eski denizci','Old sea dog'),t('Ateşli yarışçı','Fiery racer'),t('Gece bekçisi','Night sentinel'),
 t('Takımın kalesi','Team anchor'),t('Şakacı dalgıç','Playful diver'),t('Gözü kara pilot','Fearless pilot'),t('Zarif iz sürücü','Graceful tracker')];
export const lines=[
 t('İlk kuralım sabır.','My first rule is patience.'),t('Işıkları açın, geldim!','Lights up, I’m here!'),
 t('Beni gördüğüne emin misin?','Sure you saw me?'),t('Buradayım. Şimdi de burada!','Over here. Now over there!'),
 t('Kar sessiz yağar.','Snow falls in silence.'),t('Rüzgâr döner, ben dönmem.','The wind turns. I hold my course.'),
 t('Son viraj benim!','The last turn is mine!'),t('Gölgeni iyi izle.','Keep an eye on your shadow.'),
 t('Arkamda kal.','Stay behind me.'),t('Bir tur daha, kaybeden ıslanır!','One more round. Loser gets wet!'),
 t('Bulutların üstünde görüşürüz.','See you above the clouds.'),t('İzini çoktan buldum.','I already picked up your trail.')];
const colors=['#ffbc62','#dd8afe','#59dae8','#bded82','#bdeaff','#f8bc6d','#fe8f63','#b2a1ff','#74e9d9','#ff96c9','#ebc185','#9ad6ff'];
const gestures=[0,9,8,5,4,6,3,7,2,8,5,1];
export const salute55=(skin,map)=>map===13||map===26||map===46||map===56?3:map===6||map===24?4:gestures[skin]??0;
const poseNames=[t('Selam','Salute'),t('Gözlük selamı','Shades up'),t('Omza al','Shoulder arms'),t('Yumruk','Fist pump'),t('Zafer işareti','Victory sign'),t('Zirve','Number one'),t('Eli kalbinde','Hand on heart'),t('Saygı','Bow'),t('Öpücük','Air kiss'),t('Alkışları al','Take the applause')];
const choices=[
 [t('Saç','Hair'),t('Geri taralı','Swept'),t('At kuyruğu','Ponytail'),t('Çift topuz','Twin buns')],
 [t('Saç rengi','Hair color'),t('Platin','Platinum'),t('Bakır','Copper'),t('Mor','Violet')],
 [t('Maske','Mask'),t('Açık','Off'),t('Filtreli','Filter'),t('Bandana','Bandana')],
 [t('Gözlük','Eyewear'),t('Yok','Off'),t('Pilot','Aviator'),t('Vizör','Visor')],
 [t('Eldiven','Gloves'),t('Parmaksız','Fingerless'),t('Fildişi','Ivory'),t('Karbon','Carbon')],
 [t('Pelerin','Cape'),t('Yok','Off'),t('Kısa','Short'),t('Uzun','Long')]
];
export function changeLook(code,index,value){
 if(!Number.isInteger(index)||index<0||index>5||!Number.isInteger(value)||value<0||value>3)return code;
 return ((code&4095)&~(3<<(index*2)))|(value<<(index*2));
}
export function studioState(){return {custom:false,close:false,angle:2.81,pose:-1,scroll:0,variant:0}}
const btn=(action,text,cls='',checked)=>'<button type="button" data-action="'+action+'" class="'+cls+'"'+(checked===undefined?'':' aria-pressed="'+checked+'"')+'>'+text+'</button>';
export function studioEdit(action,k,v){
 v.engrave=false;
 if(action==='roster'||action==='custom'){v.custom=action==='custom';v.scroll=0}
 else if(action==='lens'){v.close=!v.close}
 else if(action==='pose'){v.variant=v.pose<0?0:(v.variant+1)%3;v.pose=v.pose<0?gestures[k.skin]:(v.pose+1)%10;v.close=false;v.angle=3.36}
 else if(action==='signature65'){v.variant=(v.variant+1)%3;v.pose=-1;v.angle=2.91;v.custom=false;v.close=false}
 else if(action==='stand'){v.pose=-1;v.angle=2.81}
 else if(action==='clear'){delete k.look;delete k.tag}
 else if(action==='engrave'){v.close=true;v.engrave=true;v.angle=3.77;v.pose=-1}
 else if(action.startsWith('style-')){
  const [,a,b]=action.split('-');k.look=changeLook(k.look,+a,+b);
  v.pose=-1;v.close=+a<4;v.angle=+a===5?.68:2.81;
 }else return false;
 return true;
}
export function studio({k,v,db,price,owned,draw,wallet,root,prices}){
 const i=k.skin,pose=v.pose,tag=inscription(k.tag);
 const cards=faces.map((name,n)=>btn('pick-'+n,
  '<i style="--at:'+n*100/11+'%;--tone:'+colors[n]+'"></i><strong>'+name+'</strong><small>'+
  (db.kit.skin===n?t('Kuşanıldı','Equipped'):db.owned.includes('skin'+n)?t('Sende','Owned'):'★ '+prices[n])+'</small>','card55',i===n)).join('');
 const config=choices.map(([label,...items],n)=>'<fieldset><legend>'+label+'</legend><div>'+
  [t('Özgün','Original'),...items].map((title,j)=>btn('style-'+n+'-'+j,title,'',((k.look>>(2*n))&3)===j)).join('')+'</div></fieldset>').join('')+
  '<form data-submit="engrave"><label for="tag55">'+t('Tüfek üzerindeki isim','Rifle inscription')+'</label><div><input id="tag55" maxlength="16" autocomplete="off" value="'+tag+'" placeholder="'+faces[i]+'">'+btn('engrave',t('Önizle','Preview'))+'</div></form>'+
  btn('clear',t('Özgün görünüme dön','Reset to original'),'reset55');
 const afford=price<=db.coins;
 draw('<div class="studio55" style="--accent:'+colors[i]+'"><div class="stage55"><div class="ring55"></div>'+
  '<div id="model55"></div>'+(v.engrave?'<output class="plate55">'+(tag||faces[i])+'</output>':'')+'<div class="id55"><small>'+String(i+1).padStart(2,'0')+'　/　'+traits[i]+'</small><strong>'+faces[i]+'</strong></div>'+
  btn('lens',v.close?t('Tam boy','Full body'):t('Yakından','Close up'),'lens55')+
  '<aside><p>“'+lines[i]+'”</p><div>'+btn('pose','▷　'+(pose>=0?poseNames[pose]+'　›':t('Zafer hareketi','Victory pose')))+
  (pose>=0?btn('stand',t('Geri dön','Idle')):btn('signature65',t('Giriş hareketi','Intro move')+'　'+(v.variant+1)+'/3'))+'</div></aside></div>'+
  '<div class="options55"><nav>'+btn('roster',t('Karakterler','Characters'),'',!v.custom)+btn('custom',t('Özelleştir','Customize'),'',v.custom)+btn('tab-paint',t('Kaplamalar','Finishes'))+'</nav>'+
  '<div class="scroll55 '+(v.custom?'edits55':'grid55')+'">'+(v.custom?config:cards)+'</div>'+
  '<footer>'+wallet()+(owned?btn('equip',t('KAYDET VE KUŞAN','SAVE & EQUIP'),'hb gold'):afford?btn('buy',t('SATIN AL','BUY')+'　★ '+price,'hb gold'):
  btn('rewards','★ '+(price-db.coins)+t(' eksik · Ödüller',' short · Rewards'),'hb'))+'</footer></div></div>');
 const input=root.querySelector('#tag55');
 if(input)input.oninput=()=>{k.tag=inscription(input.value)};
 root.querySelector('.scroll55').scrollTop=v.scroll;
 return preview(root.querySelector('#model55'),{...k,name:tag||faces[i]},{
  studio:true,variant:v.variant,engrave:v.engrave,angle:v.angle,onTurn:y=>v.angle=y,closeup:v.close,celebration:pose,
  victory:pose>=0?time=>Math.min(1,Math.max(.01,time/1.72)):0,
  reload:v.engrave?0:undefined,intro:pose<0&&!v.custom?time=>Math.min(1,time/1.45):0
 });
}
