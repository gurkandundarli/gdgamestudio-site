import * as T from './three.module.js';
const {lerp:mix,clamp,smoothstep:smooth}=T.MathUtils;
const {sin,cos,PI}=Math;
// Camera moves only during presentation. All paths are seekable and use
// arena coordinates, with the active perspective retained on tall screens.
export function establishingShot(camera,map,progress){
 const u=clamp(progress,0,1),q=u*.38+.62*smooth(u,0,1);
 const narrow=Math.max(1,1.22/camera.aspect);
 const car=[5,8,13,19,25,26,36,45].includes(map);
 const air=[6,9,11,15,24,33].includes(map);
 const carrier=[7,14,20,29].includes(map);
 const low=car||air||carrier;
 const height=low?-1.25:.72;
 const span=(low?15.8:19.8)*Math.sqrt(narrow);
 const sweep=sin(q*PI);
 // Descend from the ridge, lift above the nearest deck, then track the
 // opposing vehicle. Never fly through the playable cover.
 const y=mix(low?1.65:8.9,low?2.1:3.86,q)+(low?4.8:1.44)*sweep;
 camera.position.set((low?6.8:5.72)*cos(q*PI*.88),y,span-(span+7.9)*q);
 camera.fov=(low?51:55)+(narrow-1)*3-5*q;
 camera.lookAt(0,height+.46*sweep,-3-19*q);
 camera.rotateZ(.046*sin(PI*(q*1.5-.32)));
}
export function mountainPass(camera,progress,victory){
 const q=clamp(progress,0,1),narrow=Math.max(1,1.56/camera.aspect);
 const arc=victory?-.16-.56*q:-.93+.95*q;
 const span=(victory?13.5-1.4*q:15.1-3.4*q)*Math.pow(narrow,.77);
 const y=victory?-1.32+2.06*q:1.5-3.28*smooth(q,0,1);
 camera.position.set(span*sin(arc),y,-11+span*cos(arc));
 camera.fov=(victory?44:47)-4*q;
 camera.lookAt(.55,-1.93,-10.55);
 camera.rotateZ(.04*cos(PI*q));
}
export function crashShot(camera,g){
 const near=g.pFall>0,d=near?1:-1;
 const u=smooth(g.cine.p,.68,1),x=(near?g.px:g.ex)-1.66;
 const z=(near?0:-22)+d*3*smooth(g.cine.p,.68,.97);
 const radius=(8.12-1.45*u)*Math.max(1,1.28/camera.aspect);
 // Parallel tracking shot. The sliding motorbike and the falling player
 // share a frame as the suspension gives way underneath the rider.
 camera.position.set(x+radius*(.69-.39*u),.78-2.32*u,z+radius*(.76+.18*u));
 camera.fov=51;
 camera.lookAt(x+.34,-1.52-1.1*u,z+.45);
 camera.rotateZ(-.053+.14*u);
}
export function vehicleSpeed(map){
 return ({5:32,6:44,7:16,8:17,11:54,13:18,14:10,19:39,20:12,24:51,25:23,26:24,29:8,32:19,33:66,36:25,45:11,46:20})[map]||0;
}
// A short overload sheds supersampling before shadows. Require sustained
// headroom to restore detail, avoiding changes during exports or seeking.
export function governor(){
 let state=0,debt=0,good=0;
 return {
  sample(dt){
   if(!(dt>0&&dt<.15))return state;
   debt=dt>.037?debt+1:Math.max(0,debt-2);
   good=dt<.034?good+1:Math.max(0,good-6);
   if(debt>=12&&state<3){state++;debt=good=0}
   else if(good>=105&&state>0){state--;debt=good=0}
   return state;
  }
 };
}
