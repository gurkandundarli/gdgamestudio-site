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
 seats85.set(actor,seat);actor.ride85=seat.userData;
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
 const a=g.garage75,p=actor.root.position,x=p.x+(g.luggage?.78:.864);
 const r=Math.max(3.39+.51*Math.abs(sin(a)),(g.luggage?3.98:3.69)/camera.aspect);
 camera.position.set(x+r*sin(a),1.02+.21*sin(a*2),p.z+r*cos(a));
 camera.fov=44;
 camera.lookAt(x,.81,p.z);
}

// The seat follows the live suspension. Never infer a heading from the
// marksman's pose, which faces the opponent rather than the road.
const seats85=new WeakMap(),eye=new T.Vector3(),target=new T.Vector3();
export function rideCamera85(camera,g,actor,mode){
 const seat=seats85.get(actor);
 if(!seat)return false;
 const frame=seat.parent,lean=frame.parent,mount=lean.parent;
 const {bank=0,clock=0,accel=0}=seat.userData;
 const narrow=Math.max(0,1-camera.aspect),bob=sin(clock*2.6);
 const helmet=mode===1||mode==='helmet',chase=mode===2||mode==='chase';
 if(helmet){
  const socket=frame.getObjectByName('helmet-cam');
  if(socket){
   socket.getWorldPosition(eye);
   frame.worldToLocal(eye);
   eye.z*=.42-.68*narrow;
   eye.x=Math.min(.52,eye.x);
   frame.localToWorld(eye);
  }
  else frame.localToWorld(eye.set(.59,3.44,0));
  frame.localToWorld(target.set(9,.843+.18*accel,.48*bank));
  camera.fov=91+11*narrow;
 }else if(chase){
  mount.localToWorld(eye.set(-7.45-3*narrow+.21*bob,3.87+.27*cos(clock),2.39+1.66*sin(clock*.63)));
  mount.localToWorld(target.set(1,1.84,1.38*bank));
  camera.fov=45+12*narrow;
 }else{
  frame.localToWorld(eye.set(-1.17-.121*narrow,3.69+.05*bob,1.41+.08*sin(1.7*clock)));
  frame.localToWorld(target.set(3.74,1.91,-.49-.42*narrow));
  camera.fov=73+28*narrow;
 }
 camera.position.copy(eye);
 camera.lookAt(target);
 camera.rotateZ(-bank*(helmet?.72:chase?.085:.28));
 return true;
}
