import * as T from './three.module.js';
const {smoothstep:smooth,euclideanModulo:mod,lerp:mix}=T.MathUtils;
const {sin,cos}=Math;
export {ridesBike as motoMap} from './rules.js';
export const roadY=-.275;
export const motoTunnel=t=>smooth(mod(t,22),7,7.47)-smooth(mod(t,22),12.54,13);
export const garage=g=>Number.isFinite(g.garage75);

// Seat transforms are read from the bike after suspension and steering.
// A thrown passenger follows the impact clock, even on a backwards seek.
export function mountFighter(actor,seat,far,f){
 const p=actor.root.position,x=p.x;
 seat.getWorldPosition(p);
 p.y-=.79;
 if(f>0){
  const slide=smooth(f,.04,1),jump=smooth(f,.055,.85);
  p.x=mix(p.x,x-2.7,slide);
  p.z=mix(p.z,far?-22.85:.85,jump);
  p.y=mix(p.y,roadY,jump)+.42*sin(Math.PI*jump)+.065*sin(Math.PI*smooth(f,.85,1));
 }
}
export function showroom(camera,g,actor){
 const a=g.garage75,p=actor.root.position,x=p.x+.715;
 const r=Math.max(3.85+.62*Math.abs(sin(a)),4.32/camera.aspect);
 camera.position.set(x+r*sin(a),1.21+.14*sin(a*2),p.z+r*cos(a));
 camera.fov=44;
 camera.lookAt(x,.91,p.z);
}
