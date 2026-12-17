'use strict';
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.06,110),canvas=document.createElement('canvas');
document.body.prepend(canvas);
const gl=canvas.getContext('webgl2',{antialias:true});
if(!gl){$('story').textContent='WebGL2 gerekli. Donanım hızlandırmalı Edge veya Chrome ile açın.';$('go').hidden=true;throw Error('WebGL2')}
const renderer=new T.WebGLRenderer({canvas,context:gl});
let seed=441,rand=()=>((seed=seed*16807%2147483647)/2147483647),quality=1;
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1800/innerWidth)*quality);renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize();
scene.background=new T.Color(0x849da4);scene.fog=new T.FogExp2(0x738a92,.044);
scene.add(new T.HemisphereLight(0xd6e7ff,0x94816d,1.65));
const sun=new T.DirectionalLight(0xffd9ad,2);sun.position.set(-9,9,-15);scene.add(sun);
const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,10,8),pine=new T.ConeGeometry(1,1,8),mats=new Map(),batches=new Map();
function grain(color,kind){
 let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);
 for(let i=0;i<18000;i++){g.fillStyle=rand()<.5?'#09070428':'#faead91b';g.fillRect(rand()*256,rand()*256,kind===1?rand()*35:rand()*5,rand()*2)}
 if(kind===1)for(let i=0;i<256;i+=16){g.fillStyle='#12131699';g.fillRect(0,i,256,2);g.fillRect(rand()*256,i,2,16)}
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind===2?13:2,kind===2?20:1);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshStandardMaterial({map:t,roughness:kind===2?.44:.84})
}
const planks=grain('#665443',1),mud=grain('#51473f',2),coat=grain('#495756',0),warm=new T.MeshBasicMaterial({color:0xffd18a}),wet=new T.MeshStandardMaterial({color:0x687675,roughness:.12,metalness:.15});
function group(x,y,z,parent=scene){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
function part(x,y,z,w,h,d,col,parent=null,geo=cube,rot=0){
 if(typeof col==='number'){if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col}));col=mats.get(col)}
 let o=parent?new T.Mesh(geo,col):new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rot;
 if(parent)parent.add(o);else{let key=geo.id+'-'+col.id;if(!batches.has(key))batches.set(key,{geo,col,list:[]});o.updateMatrix();batches.get(key).list.push(o.matrix)}
 return o
}
part(0,-.12,-4,90,.24,100,mud);
for(let i=0;i<210;i++){let x=rand()*17-8.5,z=rand()*42-25;
 if(i<48)part(x,.002,z,.3+rand(),.008,.2+rand()*.53,wet,null,oval);
 else part(x,0,z,.03+rand()*.11,.06,rand()*.14,0x38332d,null,oval)}
for(let i=0;i<200;i++){
 let x=rand()*86-43,z=rand()*75-49;if(Math.abs(x)<16&&z>-28&&z<18)continue;
 let h=4+rand()*13;part(x,h*.25,z,.35,h*.5,.35,0x312f2c);
 for(let j=0;j<3;j++)part(x,h*(.45+j*.21),z,h*(.21-j*.04),h*.59,h*(.21-j*.04),0x213937,null,pine)
}
for(let s of [-1,1]){
 for(let z of [-18,-5,8]){
 let x=s*10;part(x,1.6,z,6,3.2,10,planks);
 for(let k of [-1,1])part(x+1.6*k,3.73,z,3.65,.23,10.8,0x2a3132,null,cube,-k*.32);
 for(let i=-4;i<=4;i+=2){part(s*6.95,1.55,z+i,.18,3.15,.14,0x332d29);
 if(i<4){part(s*6.88,1.94,z+i+1,.06,.85,1.28,rand()>.45?warm:0x263134);part(s*6.83,1.94,z+i+1,.09,.9,.08,0x302921);part(s*6.82,1.94,z+i+1,.08,.06,1.35,0x302921)}}
 part(x,3.9,z-2,.55,2.7,.6,0x493c34)
 }
 for(let j=2;j<15;j+=.39)part(j*s,1.45,-24,.36,2.9+rand()*.2,.24,planks);
 part(2*s,2,-24,.48,4,.5,0x292d2b);
 part(1*s,1.56,-24,1.94,3.12,.23,planks);
 for(let y of [.45,2.7])part(1*s,y,-23.8,2,.16,.16,0x292d2b)
}
part(0,3.7,-24,5,.42,.55,0x242929);
function lamp(x,z){
 part(x,1.86,z,.13,3.72,.13,0x302921);part(x,3.7,z,.93,.1,.15,0x302921);
 let a=x-Math.sign(x)*.38;part(a,3.42,z,.24,.42,.24,warm);part(a,3.7,z,.35,.26,.35,0x242727,null,pine);
 let l=new T.PointLight(0xffa451,44,10);l.position.set(a,3.19,z);scene.add(l);
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),b=g.createRadialGradient(64,64,1,64,64,64);b.addColorStop(0,'#ffbc66dd');b.addColorStop(.22,'#ffa54c44');b.addColorStop(1,'#ff983300');g.fillStyle=b;g.fillRect(0,0,128,128);
 let glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false}));glow.position.copy(l.position);glow.position.y+=.24;glow.scale.setScalar(4);scene.add(glow)
}
lamp(-2,6);lamp(4,-4);lamp(-3,-21);
for(let [x,z] of [[-3,8],[3,2],[0,-22]]){
 part(x,.39,z,1.25,.78,.93,planks);for(let k of [-.46,.46])part(x+k,.4,z,.085,.83,.98,0x2c3030)
}
for(let {geo,col,list} of batches.values()){let mesh=new T.InstancedMesh(geo,col,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));scene.add(mesh)}
function person(x,z,npc){
 let root=group(x,0,z),body=group(0,.86,0,root),skin=0xb68a70,cloth=npc?0x764939:coat,legs=[],arms=[];
 let box=(x,y,z,w,h,d,c,p=body,r=0)=>part(x,y,z,w,h,d,c,p,cube,r);
 let ball=(x,y,z,w,h,d,c,p=body)=>part(x,y,z,w,h,d,c,p,oval);
 box(0,.31,0,.35,.64,.25,cloth);ball(0,.51,0,.241,.168,.145,cloth);
 box(0,.1,0,.369,.053,.268,0x362b24);box(0,.65,0,.126,.22,.14,skin);
 ball(0,.855,0,.143,.19,.145,skin);box(0,.79,-.047,.184,.157,.17,skin);
 ball(0,.944,.027,.16,.119,.169,0x392d27);ball(0,.839,-.151,.026,.043,.035,skin);
 ball(0,.999,.002,.173,.084,.189,npc?0x64362b:0x303735);box(0,.969,-.123,.27,.03,.205,0x282c2d);
 box(0,.625,0,.34,.104,.306,npc?0xe7ca90:0x875134);box(.095,.49,.16,.113,.29,.035,0x875134,body,.17);
 for(let s of [-1,1]){
 ball(s*.065,.867,-.131,.033,.017,.015,0x413330);ball(s*.085,.809,-.11,.042,.026,.027,0xca9979);
 box(s*.094,.556,-.135,.18,.024,.03,npc?0x98634a:0x65706c,body,s*.2);
 let arm=group(s*.235,.54,0,body);arms.push(arm);ball(0,-.166,0,.078,.23,.089,cloth,arm);box(0,-.468,-.05,.111,.31,.125,cloth,arm,.27);ball(0,-.65,-.108,.057,.092,.061,skin,arm);
 let leg=group(s*.103,.88,0,root);legs.push(leg);box(0,-.221,0,.157,.46,.2,0x32383b,leg);let knee=group(0,-.432,0,leg);leg.knee=knee;box(0,-.195,0,.127,.399,.154,0x303639,knee);box(0,-.39,-.059,.154,.132,.279,0x281f1b,knee)
 }
 box(-.105,.31,.135,.085,.7,.04,0x4a3727,body,-.29);box(-.13,.126,.194,.251,.216,.13,0x704d32);
 return {root,body,legs,arms}
}
let hero=person(0,12),mira=person(3,2.83,true);mira.root.rotation.y=Math.PI-.28;
let thread=group(-3,.96,8),flask=group(3,1,2);
part(0,0,0,.162,.166,.16,0xd6803f,thread,oval);for(let s of [-1,1])part(0,.15*s,0,.25,.042,.24,0xe4c695,thread);
part(0,0,0,.11,.39,.15,0x759491,flask);part(0,.23,0,.08,.08,.09,warm,flask);
let rain=new Float32Array(900*6),rg=new T.BufferGeometry();
for(let i=0;i<rain.length;i+=6){rain[i]=rand()*28-14;rain[i+1]=rand()*13;rain[i+2]=rand()*28-14}
rg.setAttribute('position',new T.BufferAttribute(rain,3));let drops=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xd3e9ec,transparent:true,opacity:.31,depthWrite:false}));drops.frustumCulled=false;scene.add(drops);
let band=group(0,0,-10);
for(let k=0;k<4;k++)part(0,.023,-k*3.4,13,.03,.065,warm,band);
// Local synthesis, activated only by a player gesture.
let audio;
function ring(n){
 if(!audio)return;
 for(let ratio of [1,2.01,3.96]){
 let osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.frequency.value=[0,293.66,369.99,440][n]*ratio;
 gain.gain.setValueAtTime(.062/ratio,t);gain.gain.exponentialRampToValueAtTime(.0001,t+1.8/ratio);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+2)
 }
}
const bell=group(0,1.34,-22);
part(0,0,0,.55,.48,.55,0xb58b4e,bell,new T.CylinderGeometry(.3,.61,1,16));
part(0,-.24,0,.76,.09,.76,0xd9a254,bell,new T.CylinderGeometry(.5,.5,1,16));
part(0,-.32,0,.084,.12,.084,0x493727,bell,oval);
for(let s of [-1,1])part(s*.51,1.29,-22,.08,1.1,.1,0x392f27,scene);
part(0,1.81,-22,1.16,.12,.12,0x392f27,scene);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=96;
const ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,2,48,48,48);
grad.addColorStop(0,'#070b0ede');grad.addColorStop(1,'#070b0e00');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
for(let [p,x,z,size] of [[hero.root,0,0,1.45],[mira.root,0,0,1.45],[scene,-3,8,2.9],[scene,3,2,2.9],[scene,0,-22,2.9]]){
 let blob=new T.Mesh(new T.PlaneGeometry(size,size*.83),shade);blob.rotation.x=-Math.PI/2;blob.position.set(x,.016,z);p.add(blob)
}
let keys={},mode,stage,food,water,energy,risk,bag,msg,timer,yaw,pitch,walk,phase,step,carry,quiet,moving;
const pos=hero.root.position,targets=[[-3,8,'İPLİK'],[3,2.83,'MİRA'],[3,2.83,'MİRA'],[0,-22,'ÇAN'],[0,-22,'ÇAN']],goals=['Makarayı al','Mira ile konuş','İpliği ezgiyle takas et','Sessizce çana ulaş','Üç sesi sırayla çal'];
function say(s,t=4){msg=s;timer=t}
function start(){
 if(mode&&window.AudioContext){audio??=new AudioContext();audio.resume()}
 mode='play';stage=step=risk=yaw=walk=phase=timer=0;pitch=.13;food=52;water=50;energy=100;bag=quiet=moving=false;carry=0;
 pos.set(0,0,12);thread.visible=flask.visible=true;keys={};$('panel').hidden=true;$('hud').hidden=false;camera()
}
function finish(win){
 mode=win?'won':'lost';$('panel').hidden=false;$('hud').hidden=true;
 $('label').textContent=win?'SON　 /　 VADİ':'YANKI　 /　 GECE';
 $('title').textContent=win?'Geçit açıldı':'Sesin duyuldu';
 $('story').textContent=win?'Çanın üçüncü sesi sisin içinde kayboldu. Mira ile vadiye ulaştınız. Cebinde hâlâ onun diktiği küçük bir mendil var.':'Avludaki yankı ezgiyi bastırdı. Altın çizgiler arasında C ile sessiz yürü.';
 $('go').textContent='R　 /　 YENİDEN BAŞLA';$('note').textContent='ESCAPE　 /　 CAMP ZERO'
}
$('go').onclick=start;
function near(){let [x,z]=targets[stage];return Math.hypot(x-pos.x,z-pos.z)<2.22}
function act(){
 if(!near())return say('Elmas işaretine yaklaş.',1.5);
 if(stage===0){thread.visible=false;carry=1;say('Yün iplik  +1　 ·　 I ile çantana bak.')}
 else if(stage===1)say('Mira — “İkimizin de paltosunu onarabilirim. İpliği verirsen çanın ezgisini öğretirim.”　[E] Takas',30);
 else if(stage===2){carry=2;flask.visible=false;say('Mira — “Biraz ekmek ve su al. Ezgi üç ses. Altın çizgilerde C tuşunu basılı tut.”',7)}
 else if(stage===3){timer=0;step=0}
 else return;
 stage++
}
const song=[2,1,3];
onkeydown=e=>{
 keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyR'||(mode==='intro'&&e.code==='Enter')){start();return}
 if(mode!=='play')return;
 if(e.code==='KeyI'){bag=!bag;timer=0}
 if(e.code==='KeyE'){bag=false;act()}
 if(carry===2&&e.code==='KeyF'){food=water=100;energy=100;carry=0;bag=false;say('Azık paylaşıldı. Kondisyon yenilendi.')}
 if(stage===4&&near()&&/^Digit[123]$/.test(e.code)){
 ring(+e.key);if(+e.key===song[step]){if(++step===3)finish(true);else say('Doğru ses',.5)}
 else{step=0;risk+=35;say('Uyumsuz ses. Diziyi baştan çal.',1.4);if(risk>=100)finish(false)}
 }
};
onkeyup=e=>delete keys[e.code];onblur=()=>keys={};
canvas.onmousemove=e=>{if(mode==='play'&&e.buttons===1){yaw-=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.004,-.07,.5)}};
function camera(){
 let c=Math.cos(yaw),s=Math.sin(yaw),d=3.18;
 if(s>0)d=Math.min(d,(6.62-pos.x-.47*c)/s);if(s<0)d=Math.min(d,(-6.62-pos.x-.47*c)/s);
 if(c<0)d=Math.min(d,(-23.7-pos.z+.47*s)/c);
 d=Math.max(.56,d);
 cam.position.set(pos.x+s*d+c*.47,1.52+d*Math.sin(pitch)+.29-(quiet?.22:0),pos.z+c*d-s*.47);
 cam.rotation.set(-pitch-.07,yaw,0,'YXZ');cam.updateMatrixWorld()
}
function update(dt){
 timer-=dt;let key=k=>Number(!!keys[k]);
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*2;
 let f=key('KeyW')-key('KeyS'),r=key('KeyD')-key('KeyA'),len=Math.hypot(f,r);
 quiet=!!keys.KeyC;moving=len>0;
 let run=moving&&!quiet&&keys.ShiftLeft&&energy>3,spd=quiet?1.95:run?5.3:3.32;
 energy=T.MathUtils.clamp(energy+dt*(run?-21:9),0,100);
 if(moving){
 let dx=(r*Math.cos(yaw)-f*Math.sin(yaw))/len,dz=(-f*Math.cos(yaw)-r*Math.sin(yaw))/len;
 pos.x=T.MathUtils.clamp(pos.x+dx*spd*dt,-6.22,6.22);pos.z=T.MathUtils.clamp(pos.z+dz*spd*dt,-23,14);
 for(let [x,z] of [[-3,8],[3,2],[3,2.83],[0,-22]]){
 let a=pos.x-x,b=pos.z-z;if(Math.abs(a)<.94&&Math.abs(b)<.78){if(.94-Math.abs(a)<.78-Math.abs(b))pos.x=x+(Math.sign(a)||1)*.94;else pos.z=z+(Math.sign(b)||1)*.78}}
 hero.root.rotation.y=Math.atan2(-dx,-dz);walk+=dt*spd*3.36;food=Math.max(0,food-dt*.43);water=Math.max(0,water-dt*(run?1.38:.67))
 }else hero.root.rotation.y=yaw;
 let zone=pos.z<-10&&pos.z>-20.2;
 risk=T.MathUtils.clamp(risk+dt*(zone&&moving&&!quiet?(run?72:43):stage===4?0:-14),0,100);
 if(risk>=100)return finish(false);
 camera();
 let [x,z,label]=targets[stage],v=new T.Vector3(x,stage===1||stage===2?2.21:1.62,z).project(cam);
 let m=$('mark'),away=v.z>1||Math.abs(v.x)>.94;
 m.style.left=away?'50%':(50+v.x*50)+'%';m.style.top=away?'29%':Math.max(22,Math.min(78,50-v.y*50))+'%';m.textContent=away?'DÖN · '+label:label;
 $('chapter').textContent='ÇAN SESİ　 /　 0'+(stage+1)+' — 05';
 $('goal').textContent=goals[stage];
 let cap=food+water>=85?3:2;
 $('stats').innerHTML='Besin '+Math.ceil(food)+'　 Su '+Math.ceil(water)+'　 Güç '+Math.ceil(energy)+'<br><b>Yankı '+Math.round(risk)+'%　'+(quiet?'Sessiz':'')+'</b><br>Çanta '+carry+'/'+cap+(carry===2?'　 F · Azık':'');
 $('cue').textContent=bag?'Çanta　 /　 '+['Boş','Yün iplik','Ekmek ve su · F ile kullan'][carry]+(stage>=3?'　 /　 Ezgi 2 · 1 · 3':''):
 timer>0&&(!near()||stage===2||stage===4)?msg:near()?stage===4?'2 ♢　1 △　3 ○　 /　 Rakam tuşları　 '+step+' / 3':'E　 /　 '+goals[stage]:zone?'C basılı tut　 ·　 Yankı %100 olursa geçit kapanır':stage===3?'C　 /　 Altın çizgiler arasında sessiz yürü':''
}
let last=performance.now(),avg=16,count=0;
function frame(now){
 let dt=Math.min(.066,Math.max(0,(now-last)/1000));last=now;phase+=dt;
 avg=.96*avg+.04*dt*1000;
 if(++count%120===0){let q=T.MathUtils.clamp(quality+(avg>25?-.08:avg<17?.04:0),.72,1);if(q!==quality){quality=q;resize()}}
 if(mode==='play')update(dt);
 bell.rotation.z=stage===4&&timer>0?Math.sin(phase*16)*.2:0;
 let stride=moving?Math.sin(walk)*.55:0;
 hero.body.scale.x=.83+.0011*(food+water);
 hero.body.position.y=.86+Math.sin(phase*2)*.009+Math.abs(stride)*.065-(quiet?.14:0);
 hero.body.rotation.x=quiet?-.39:-.096;
 mira.body.rotation.x=Math.sin(phase*1.8)*.035;
 for(let i=0;i<2;i++){let a=stride*(i?1:-1);hero.legs[i].rotation.x=a+(quiet?.5:0);hero.legs[i].knee.rotation.x=Math.min(0,-a)-(quiet?.95:0);hero.arms[i].rotation.x=-a*.85+.14;mira.arms[i].rotation.x=i&&stage===2?.89:.16}
 drops.position.set(pos.x,0,pos.z);
 for(let i=0;i<rain.length;i+=6){rain[i+1]-=dt*14;if(rain[i+1]<0)rain[i+1]+=13;rain[i+3]=rain[i]+.036;rain[i+4]=rain[i+1]+.32;rain[i+5]=rain[i+2]}
 rg.attributes.position.needsUpdate=true;
 renderer.render(scene,cam);requestAnimationFrame(frame)
}
start();mode='intro';$('panel').hidden=false;$('hud').hidden=true;cam.position.set(-2,2.15,14.7);cam.lookAt(-3,1,7);requestAnimationFrame(frame);

