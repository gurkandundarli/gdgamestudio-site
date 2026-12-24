import * as T from './three.module.js';
const {lerp:mix,clamp,smoothstep:smooth}=T.MathUtils;
const {sin,cos,PI}=Math;
// Camera moves only during presentation. All paths are seekable and use
// arena coordinates, with the active perspective retained on tall screens.
export function establishingShot(camera,map,progress){
 const u=clamp(progress,0,1),q=u*.38+.62*smooth(u,0,1);
 const narrow=Math.max(1,1.22/camera.aspect);
 // Open from outside the envelope, then dip below the burner ring.
 if(map===47){
  const span=(38-24*q)*Math.sqrt(narrow),a=.846*(1-q);
  camera.position.set(span*sin(a),mix(9.5,2.37,smooth(q,0,.54)),span*cos(a)-9*q);
  camera.fov=mix(57,46,q);
  camera.lookAt(0,mix(9.47,1.098,smooth(q,0,.68)),-8-14*q);
  return;
 }
 const car=[5,8,13,19,25,26,36,45,49,50,54,55].includes(map);
 const air=[6,9,11,15,24,33,51,52].includes(map);
 const carrier=[7,14,20,29,48,53].includes(map);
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
export function mountainPass(camera,progress,victory,winner){
 const q=clamp(progress,0,1),narrow=Math.max(1,1.35/camera.aspect);
 const arc=victory?-.49+1.41*q:.095-.72*q;
 const span=(victory?3.97+.28*q:7.09-.56*q)*Math.pow(narrow,victory?.76:1.01);
 const x=victory?winner.x+.69:.62,z=victory?winner.z:-11;
 const y=victory?.73+.86*q:2.63-1.72*smooth(q,0,1);
 camera.position.set(x+span*sin(arc),y,z+span*cos(arc));
 camera.fov=(victory?43:47)-3*q;
 camera.lookAt(x,.83,z);
 camera.rotateZ(.038*cos(PI*q));
}
export function crashShot(camera,g){
 const near=g.pFall>0,d=near?1:-1;
 const u=smooth(g.cine.p,.53,1),x=(near?g.px:g.ex)-1.26*u;
 const z=(near?0:-22)+d*.64*u;
 const radius=(4.06+.71*u)*Math.max(1,1.06/camera.aspect);
 camera.position.set(x-radius*(.45-.36*u),1.94+.74*u,z-d*radius*(.89+.09*u));
 camera.fov=46;
 camera.lookAt(x+.44-.42*u,.91-.79*u,z);
 camera.rotateZ(d*(-.053+.14*u));
}
export function vehicleSpeed(map){
 return ({5:32,6:44,7:16,8:17,11:54,13:18,14:10,19:39,20:12,24:51,25:23,26:24,29:8,32:19,33:66,36:25,45:11,46:20,47:2,48:14,49:14,50:19,51:7,53:24,54:22,55:18,56:20})[map]||0;
}
// A short overload sheds supersampling before shadows. Require sustained
// headroom to restore detail, avoiding changes during exports or seeking.
export function governor(fps=60){
 const over=fps<=30?.044:.028,headroom=fps<=30?.035:.019;
 let state=0,debt=0,good=0;
 return {
  sample(dt){
   if(!(dt>0&&dt<.15))return state;
   debt=dt>over?debt+1:Math.max(0,debt-2);
   good=dt<headroom?good+1:Math.max(0,good-6);
   if(debt>=12&&state<3){state++;debt=good=0}
   else if(good>=105&&state>0){state--;debt=good=0}
   return state;
  }
 };
}
