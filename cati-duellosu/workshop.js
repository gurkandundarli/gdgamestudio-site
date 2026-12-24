import * as T from './three.module.js';
import {SoftwareRenderer} from './software.js';
import {t} from './i18n.js';
import {weapons} from './rules.js';
import {gearCode,gearParts,tuneGun} from './ballistics.js';
import {aimPrefs} from './optics.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const groups=['barrel','stock','scope','suppressor','magazine','ammo'];
// Local axes follow the model. The muzzle points along +X, the ejection port along +Z.
export function workshopModel(kit,code){
 const p=gearParts(code),root=new T.Group(),assembly=new T.Group();
 root.add(assembly);
 const materials=new Map(),geometries=new Map();
 const dark=0x172435,carbon=0x25374a,steel=0x566d83,black=0x091323,shine=0xc0d6e7,brass=0xfaaf42;
 const [paint,trim]=[[0xd3e1eb,0xffac20],[0x294157,0x1dffe0],[0xd82b3b,0xffd15b],[0xffb51f,0xffec99]][kit.paint]||[shine,brass];
 const parts=Object.fromEntries([...groups,'body','bolt'].map(name=>{
  const joint=new T.Group();joint.name=name;assembly.add(joint);return [name,joint];
 }));
 let parent=parts.body;
 function mesh(type,c,x,y,z,w,h,d,a=0){
  if(!geometries.has(type))geometries.set(type,type==='box'?new T.BoxGeometry():new T.CylinderGeometry(type==='cone'?.15:1,1,1,20));
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===paint?.48:.36,metalness:c===paint?.21:.48}));
  const m=new T.Mesh(geometries.get(type),materials.get(c));
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=a;parent.add(m);return m;
 }
 const box=(c,x,y,z,w,h,d,a)=>mesh('box',c,x,y,z,w,h,d,a);
 const cyl=(c,x,y,z,r,l,a=-Math.PI/2)=>mesh('tube',c,x,y,z,r,l,r,a);
 const pin=(c,x,y,z,r,l)=>{const m=cyl(c,x,y,z,r,l,0);m.rotation.x=Math.PI/2;return m};
 const heavy=kit.weapon===2,light=kit.weapon===1,tactical=kit.weapon===4;
 const end=[1.98,1.67,2.16,2.42,1.83][kit.weapon]+[0,-.26,.32][p.barrel];
 const tubeRadius=heavy?.093:tactical?.081:.064;
 // Receiver, lower chassis, ventilated fore-end and machined top rail.
 box(dark,-.25,0,0,1.77,.31,.25);
 box(paint,-.27,-.028,0,1.68,.226,.27);
 box(steel,-.19,.133,0,1.85,.073,.196);
 box(carbon,.55,.014,0,.91,heavy?.35:.28,.299);
 box(paint,.56,.018,0,.86,heavy?.265:.205,.308);
 box(black,.59,-.135,0,.91,.056,.185);
 for(let j=0;j<20;j++)box(dark,-.82+j*.092,.189,0,.061,.041,.18);
 for(let j=0;j<9;j++)box(steel,.23+j*.086,-.169,0,.042,.034,.175);
 for(const side of [-1,1]){
  for(let j=0;j<7;j++)box(black,.26+j*.096,.013,side*.157,.052,.119,.012,-.26);
  box(trim,.917,.018,side*.157,.038,.206,.018);
  box(carbon,-.93,.006,side*.14,.23,.183,.025);
  box(dark,-.395,.035,side*.14,.61,.127,.018);
  for(let x of [-1,-.86,-.64,-.14,.028,.191,.865]){
   pin(steel,x,-.075,side*.154,.027,.019);
   pin(black,x,-.075,side*.166,.012,.009);
  }
  for(let j=0;j<=kit.weapon;j++)box(trim,-.635+j*.055,.04,side*.153,.028,.068,.008,-.26);
 }
 parent=parts.bolt;
 cyl(steel,-.295,.034,.145,.049,.349);pin(dark,-.477,.03,.239,.033,.21);
 pin(trim,-.477,.03,.332,.053,.088);pin(carbon,-.477,.03,.385,.048,.024);
 parent=parts.body;
 box(black,-.735,-.378,0,.205,.528,.169,-.29);
 for(let j=0;j<5;j++)box(carbon,-.697-j*.022,-.247-j*.073,0,.222,.038,.182,-.29);
 box(dark,-.377,-.363,0,.427,.047,.08);box(dark,-.18,-.244,0,.046,.26,.08,.26);
 box(trim,-.483,-.223,0,.044,.153,.04,-.38);
 box(carbon,-.014,-.179,0,.389,.131,.239,-.03);
 if(tactical||heavy){
  for(const side of [-1,1]){
   box(steel,.801,-.347,side*.182,.072,.45,.062,.48).rotation.x=-side*.42;
   box(black,.9,-.529,side*.258,.165,.062,.108);
  }
 }
 parent=parts.stock;
 const pad=p.stock===2,short=p.stock===1,heel=short?-1.99:pad?-2.35:-2.22;
 cyl(steel,-1.495,.035,0,.084,.821);
 box(carbon,-1.294,.04,0,.298,.244,.223);
 for(let j=0;j<3;j++)box(black,-1.21-j*.082,.039,0,.027,.26,.233);
 box(paint,heel+.365,.01,0,.764,.217,.228);
 box(dark,heel+.308,.141,0,.581,.075,.24);
 box(carbon,heel+.065,-.151,0,.164,.601,.224);
 if(!short){
  box(paint,heel+.483,-.216,0,.986,.108,.179,.355);
  box(steel,heel+.326,-.161,0,.096,.26,.164,-.268);
 }
 if(pad)box(steel,heel+.34,.206,0,.684,.086,.237);
 box(black,heel-.054,-.134,0,pad?.185:.095,.7,.261,-.054);
 for(let j=0;j<(pad?8:5);j++)box(carbon,heel-(pad?.145:.105)-j*.004,.093-j*.074,0,.039,.036,.233);
 box(trim,heel+.111,.01,0,.037,.231,.236);
 parent=parts.barrel;
 cyl(steel,(end+.94)/2,0,0,tubeRadius,end-.94);
 cyl(dark,1.077,0,0,.127,.179);cyl(trim,1.039,0,0,.132,.035);
 for(let j=0;j<(p.barrel===2?6:3);j++)cyl(carbon,1.176+j*.052,0,0,tubeRadius+.016,.023);
 if(heavy||tactical)cyl(carbon,(1.2+end)/2,0,0,tubeRadius+.022,end-1.2);
 parent=parts.suppressor;
 const len=[.23,.44,.72][p.suppressor],rad=p.suppressor?.133:tubeRadius+.027;
 cyl(dark,end+len*.5,0,0,rad,len+.04);
 cyl(steel,end+len+.016,0,0,rad*.91,.025);cyl(black,end+len+.033,0,0,rad*.68,.012);
 cyl(trim,end+.021,0,0,rad+.008,.032);
 for(let j=0;j<3;j++)cyl(carbon,end+len-.029-j*.044,0,0,rad+.007,.017);
 if(p.suppressor===2)for(let j=0;j<5;j++)cyl(steel,end+.09+j*.035,0,0,rad+.004,.009);
 parent=parts.magazine;
 const depth=[.437,.325,.529][p.magazine];
 box(dark,.004,-.221-depth*.49,0,.312,depth,.178,.077);
 for(let j=0;j<3;j++)box(steel,-.063+j*.08,-.222-depth*.48,0,.033,depth*.74,.194,.077);
 box(p.magazine===1?trim:carbon,.028,-.201-depth,0,.347,.068,.228,.035);
 if(p.magazine===2)box(steel,.028,-.233-depth,0,.354,.069,.228);
 parent=parts.scope;
 box(black,-.213,.238,0,.682,.069,.204);
 if(p.scope===1){
  box(steel,-.224,.3,0,.424,.093,.161);
  for(const side of [-1,1])box(carbon,-.081,.429,side*.099,.147,.245,.046,-.19);
  box(dark,-.107,.549,0,.147,.051,.236);
  cyl(0x1ccad3,-.077,.426,0,.097,.017);
  box(trim,-.272,.294,0,.103,.04,.169);
 }else{
  const long=p.scope===2,front=long?.647:.393,rear=long?-.995:-.804;
  cyl(carbon,(front+rear)/2,.436,0,.112,front-rear);
  for(const x of [-.452,.024]){
   box(steel,x,.313,0,.113,.129,.184);cyl(dark,x,.436,0,.13,.117);
   pin(shine,x,.319,.09,.023,.021);
  }
  for(const [x,s,r] of [[front,1,long?.215:.174],[rear,-1,.148]]){
   cyl(dark,x-s*.126,.436,0,r,.28);
   for(let j=0;j<4;j++)cyl(steel,x-s*(.127+j*.028),.436,0,r+.004,.014);
   cyl(trim,x-s*.038,.436,0,r+.006,.036);
   cyl(black,x+s*.018,.436,0,r*.887,.016);
   cyl(0x087491,x+s*.03,.436,0,r*.782,.016);
   cyl(0x36d7f5,x+s*.042,.462,.017,r*.482,.012);
   cyl(0xdbfbff,x+s*.053,.49,.032,r*.199,.01);
  }
  cyl(steel,-.222,.576,0,.087,.124,0);cyl(dark,-.222,.637,0,.103,.062,0);
  pin(steel,-.222,.434,.117,.094,.129);pin(dark,-.222,.434,.179,.1,.033);
  pin(trim,-.222,.434,.197,.047,.011);
 }
 parent=parts.ammo;
 for(let j=0;j<3;j++){
  const x=heel+.192+j*.127,y=-.693;
  cyl(brass,x,y,0,.049,.24,0);
  cyl(0x99672a,x,y-.103,0,.054,.018,0);
  mesh('cone',[0xae5425,0xc4f9fa,0xe6432b][p.ammo],x,y+.17,0,.042,.129,.042);
 }
 const bounds=new T.Box3().setFromObject(assembly),center=bounds.getCenter(new T.Vector3());
 assembly.position.copy(center).negate();
 return {root,parts,size:bounds.getSize(new T.Vector3()),dispose(){
  for(const m of materials.values())m.dispose();
  for(const g of geometries.values())g.dispose();
 }};
}

function mountViewer(host,kit){
 const canvas=document.createElement('canvas');
 let renderer;
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(context)renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 }catch{}
 renderer??=new SoftwareRenderer();
 const surface=renderer.domElement;
 surface.tabIndex=0;
 surface.setAttribute('aria-label',t('3B silah · Döndürmek için sürükle veya ok tuşlarını kullan.','3D weapon · Drag or use arrow keys to rotate.'));
 host.replaceChildren(surface);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
 camera.position.z=10;
 const key=new T.DirectionalLight(0xffecd3,3.9),rim=new T.DirectionalLight(0x37dbff,4);
 key.position.set(-4,6,4);rim.position.set(2,2,-4);
 scene.add(key,rim,new T.HemisphereLight(0xffffff,0x9bc0ff,2.12));
 let model,frame,zoom=1,yaw=-.24,pitch=.23,action,start;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function refresh(){if(!frame)frame=requestAnimationFrame(render)}
 function render(now){
  frame=0;
  const w=host.clientWidth,h=host.clientHeight;
  if(!model||!w||!h)return;
  const v=Math.max(model.size.x*h/w,model.size.y+.46)*.58/zoom;
  camera.top=v;camera.bottom=-v;camera.left=-v*w/h;camera.right=-camera.left;camera.updateProjectionMatrix();
  model.root.rotation.set(pitch,yaw,.038,'XYZ');
  if(action){
   const k=clamp((now-start)/390,0,1),d=(1-k)**3;
   const slot=model.parts[action];
   if(action==='bolt')slot.position.x=-.26*Math.sin(k*Math.PI);
   else if(['barrel','stock','suppressor'].includes(action))slot.position.x=(action==='stock'?-1:1)*d*.55;
   else slot.position.y=(action==='scope'?1:-1)*d*.47;
   if(k<1)refresh();else action=null;
  }
  renderer.render(scene,camera);
 }
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(550000/Math.max(w*h,1)));
  renderer.setSize(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)),false);
  refresh();
 }
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 function handle(op){
  if(op==='reset'){zoom=1;yaw=-.24;pitch=.23}
  if(op==='in'||op==='out')zoom=clamp(zoom+(op==='in'?.21:-.21),.65,2.65);
  if(op==='bolt'&&model&&!still){
   for(const part of Object.values(model.parts))part.position.set(0,0,0);
   action='bolt';start=performance.now();
  }
  refresh();
 }
 const pointers=new Map();
 function span(){const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 surface.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  if(pointers.size===2){
   const distance=span();pointers.set(e.pointerId,e);
   zoom=clamp(zoom*span()/distance,.65,2.65);
  }else{
   yaw+=(e.clientX-prev.clientX)*5/host.clientWidth;
   pitch=clamp(pitch+(e.clientY-prev.clientY)*3/host.clientHeight,-1.5,1.5);
   pointers.set(e.pointerId,e);
  }
  refresh();
 };
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>pointers.delete(e.pointerId);
 surface.onwheel=e=>{e.preventDefault();handle(e.deltaY<0?'in':'out')};
 surface.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();e.stopPropagation();
  yaw+=(e.key==='ArrowLeft'?-.21:e.key==='ArrowRight'?.21:0);
  pitch=clamp(pitch+(e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0),-1.5,1.5);refresh();
 };
 return {handle,show(code,part){
  if(model){scene.remove(model.root);model.dispose()}
  model=workshopModel(kit,code);scene.add(model.root);
  action=still?null:part;start=performance.now();refresh();
 },dispose(){
  observer.disconnect();cancelAnimationFrame(frame);model?.dispose();renderer.dispose?.();renderer.forceContextLoss?.();surface.remove();
 }};
}

const labels=[
 [t('Namlu','Barrel'),t('Standart','Standard'),t('Kısa','Short'),t('Uzun','Long')],
 [t('Dipçik','Stock'),t('Sabit','Fixed'),t('Hafif','Light'),t('Destekli','Padded')],
 [t('Dürbün','Scope'),t('Mil-Dot','Mil-Dot'),t('Refleks','Reflex'),t('Keskin nişancı','Sniper')],
 [t('Susturucu','Suppressor'),t('Yok','None'),t('Kompakt','Compact'),t('Tam boy','Full size')],
 [t('Şarjör','Magazine'),t('Standart','Standard'),t('Hızlı','Quick'),t('Ağırlıklı','Weighted')],
 [t('Mermi','Ammo'),t('Standart','Standard'),t('Yüksek hızlı','High velocity'),t('Ağır','Heavy')]
];
const glyphs=[
 'M2 10h15v5H2zM17 8h4v9h-4M5 10v5M9 10v5',
 'M2 5h4v14H2zM6 7h15v4L6 17M12 7v7',
 'M2 12h5m10 0h5M12 2v5m0 10v5M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0',
 'M2 10h4v4H2M6 8h15v8H6zM10 8v8m4-8v8',
 'M5 3h12q0 9 4 16l-11 2Q5 12 5 3M7 8h10M12 12l1 4',
 'M3 20V8l3-5 3 5v12zM14 20V8l3-5 3 5v12zM4 16h5m5 0h5'
];
function svg(d){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'}
function stats(base,code){
 const gun=tuneGun(base,code),percent=n=>Math.round(n*100)+'%';
 const row=(name,value,better)=>'<div><span>'+name+'</span><b class="'+(better>0?'up':better<0?'down':'')+'">'+value+'</b></div>';
 return row(t('Gövde / Kafa','Body / Head'),gun.body+' / '+gun.head,gun.body-base.body)+
  row(t('Atış aralığı','Cycle'),gun.bolt+' ms',base.bolt-gun.bolt)+
  row(t('Büyütme','Zoom'),gun.zoom.toFixed(2)+'×',gun.zoom-base.zoom)+
  row(t('Salınım','Sway'),percent(gun.sway),1-gun.sway)+
  row(t('Geri tepme','Recoil'),percent(gun.recoil),1-gun.recoil)+
  row(t('Sapma','Drift'),percent(gun.drift),1-gun.drift);
}
export function createWorkshop({loadout,save,beep=()=>{},onClose}){
 let dialog,viewer,done;
 function close(){
  if(!dialog)return;
  const cb=done;done=null;
  viewer?.dispose();viewer=null;dialog.close();dialog.remove();dialog=null;cb?.();
 }
 function open(callback){
  if(dialog)return;
  done=typeof callback==='function'?callback:onClose;
  const kit=loadout(),base=weapons[kit.weapon]||weapons[0];
  let code=gearCode(kit.gear),section=0;
  dialog=document.createElement('dialog');
  dialog.id='workshopPanel';dialog.setAttribute('aria-labelledby','wsTitle');
  dialog.innerHTML=`
  <div class="ws-shell">
   <header><h2 id="wsTitle">${t('SİLAH ATÖLYESİ','WEAPON WORKSHOP')}</h2>
    <button data-act="aim">${svg(glyphs[2])}${t('Nişan','Aim')}</button>
    <button data-act="close" aria-label="${t('Kapat','Close')}">${svg('M5 5l14 14M19 5 5 19')}</button>
   </header>
   <div class="ws-scroll">
    <div class="ws-view"><div class="ws-canvas"></div>
     <b>${base.name}</b>
     <small>${t('Döndürmek için sürükle','Drag to rotate')}</small>
     <div class="ws-tools">
      <button data-act="bolt">${t('Kur','Cycle')}</button>
      <button data-act="out" aria-label="${t('Uzaklaştır','Zoom out')}">−</button>
      <button data-act="reset" aria-label="${t('Görünümü sıfırla','Reset view')}">↺</button>
      <button data-act="in" aria-label="${t('Yakınlaştır','Zoom in')}">+</button>
     </div>
    </div>
    <div class="ws-stats" aria-live="polite"></div>
    <div class="ws-build">
     <div class="ws-tab">${labels.map(([name],i)=>'<button data-slot="'+i+'">'+svg(glyphs[i])+name+'</button>').join('')}</div>
     <div class="ws-options"></div>
     <p>${t('Tur başına 3 atış. Yeşil değerler fabrika ayarından daha iyi.','3 shots per turn. Green values improve on stock settings.')}</p>
    </div>
    <div class="ws-aim" hidden>
     <label>${t('Dokunma ve jiroskop hassasiyeti','Touch and gyro sensitivity')} <output></output></label>
     <input aria-label="${t('Hassasiyet','Sensitivity')}" type="range" min="35" max="200" step="5">
     <div><button data-act="gyro"></button><button data-act="calibrate">${t('Kalibre et','Calibrate')}</button></div>
     <p role="status"></p>
     <p>${t('Nişan alırken nefesini tutmak için ekrandaki düğmeye veya Shift tuşuna basılı tut. Rüzgârın tersine nişan al.','Hold the breath button or Shift to steady your aim. Aim into the wind.')}</p>
    </div>
   </div>
   <footer><button data-act="factory">${t('Fabrika ayarları','Stock setup')}</button><button data-act="save">${t('KUŞAN','EQUIP')}</button></footer>
  </div>`;
  const el=s=>dialog.querySelector(s);
  document.querySelector('#game').append(dialog);dialog.showModal();
  viewer=mountViewer(el('.ws-canvas'),kit);
  function update(part){
   const p=gearParts(code);
   el('.ws-stats').innerHTML=stats(base,code);
   for(const btn of dialog.querySelectorAll('[data-slot]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.slot)===section));
   el('.ws-options').innerHTML=labels[section].slice(1).map((name,i)=>{
    const active=i===p[groups[section]];
    return '<button data-part="'+i+'" aria-pressed="'+active+'"><small>'+(active?'✓ ':'')+'0'+(i+1)+'</small>'+name+'</button>';
   }).join('');
   if(part!==false)viewer.show(code,part);
  }
  const range=el('input'),output=el('output'),gyro=el('[data-act="gyro"]'),calibrate=el('[data-act="calibrate"]'),status=el('[role="status"]');
  function motion(message){
   const enabled=aimPrefs.enabled();
   gyro.textContent=t('Jiroskop','Gyro')+' · '+(enabled?t('Açık','On'):t('Kapalı','Off'));
   gyro.setAttribute('aria-pressed',String(enabled));calibrate.disabled=!enabled;
   status.textContent=message;
  }
  motion(t('Nişan ayarları anında uygulanır.','Aim settings apply immediately.'));
  range.value=Math.round(aimPrefs.sensitivity()*100);output.textContent=range.value+'%';
  range.oninput=()=>{aimPrefs.set(range.value/100);output.textContent=range.value+'%'};
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclick=e=>{
   const button=e.target.closest('button');if(!button)return;
   const {act,part,slot}=button.dataset;beep();
   if(act==='close')return close();
   if(act==='save'){save(code);return close()}
   if(act==='factory'){code=0;return update()}
   if(act==='gyro')return aimPrefs.toggle(motion);
   if(act==='calibrate'){aimPrefs.calibrate();return motion(t('Merkez ayarlandı.','Centered.'))}
   if(act==='aim'){
    const aim=el('.ws-aim'),editing=aim.hidden;
    el('.ws-build').hidden=editing;aim.hidden=!editing;
    button.setAttribute('aria-pressed',String(editing));
    button.innerHTML=svg(glyphs[2])+(editing?t('Parçalar','Parts'):t('Nişan','Aim'));
    el('.ws-scroll').scrollTop=el('.ws-scroll').scrollHeight;
    return;
   }
   if(slot!=null){section=Number(slot);update(false);return}
   if(part!=null){
    code+=(Number(part)-gearParts(code)[groups[section]])*3**section;
    update(groups[section]);el('[data-part="'+part+'"]').focus({preventScroll:true});return;
   }
   viewer.handle(act);
  };
  update();
 }
 return {open,close};
}
