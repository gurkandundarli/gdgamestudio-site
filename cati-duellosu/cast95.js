import {MathUtils} from './three.module.js';
const {smoothstep:ease}=MathUtils;
const {sin,PI}=Math;

// Lift, compression, foot splay, hip transfer, elbow flare, reflex depth,
// recovery glance and cape weight. These are art-directed independently
// from body dimensions, with lighter fabrics used on the quicker runners.
const profiles=[
 [.113,.044,.16,.052,.051,.65,.28,.71], // Captain, measured march
 [.148,.047,.23,.083,.14,.89,.51,.58],  // Neon, high stepping
 [.086,.024,.08,.073,-.02,.78,.37,.44], // Mirage, soft landing
 [.136,.068,.12,.065,.03,1.16,.67,.32], // Scout, low and fast
 [.103,.047,.27,.073,.08,.72,.32,.93],  // Glacier, firm foothold
 [.091,.034,.31,.064,.13,.63,.38,.86],  // Admiral, deck roll
 [.163,.073,.16,.084,.01,1.18,.58,.33], // Spark, bounding
 [.083,.028,.06,.068,-.09,.86,.43,.52], // Raven, toe first
 [.121,.081,.36,.112,.27,.54,.22,1],    // Atlas, heavy stride
 [.154,.061,.24,.106,.15,1.08,.62,.43], // Coral, pronounced sway
 [.147,.054,.21,.07,.11,.97,.71,.61],   // Falcon, long stride
 [.079,.022,.13,.051,-.05,.76,.47,.54]  // Frost, deliberate steps
];
export function movement(style){
 const [lift,compress,splay,shift,elbow,duck,glance,cloth]=profiles[style];
 return {lift,compress,splay,shift,elbow,duck,glance,cloth};
}

// The midpoint of a gesture is the signature pose. Add a second beat
// during the release, before both hands take the weapon again.
export function retort(p,style,u){
 const beat=ease(u,.51,.667)-ease(u,.81,.985);
 if(!beat)return p;
 const wave=sin((u-.53)*PI*6)*beat;
 // Animate the reply through two or three syllables behind the smile.
 p.speech=beat*(.26+.74*sin((u-.53)*(6+style%3)*PI)**2);
 switch(style){
  case 0: p.look-=.28*beat;p.nod+=.31*wave;p.shrug=.64*beat;break;
  case 1: p.visor=Math.max(p.visor,beat);p.look+=.38*beat;p.lean-=.19*wave;p.grin=Math.max(p.grin,beat);break;
  case 2: p.wink=Math.max(p.wink,beat);p.neck+=.24*beat;p.look+=.43*beat;p.brush=Math.max(p.brush||0,beat);break;
  case 3: p.lean-=.23*wave;p.bend+=.15*beat;p.look+=.41*wave;break;
  case 4: p.nod+=.34*beat;p.turn+=.53*beat;p.shrug=-.64*wave;break;
  case 5: p.brim=beat;p.neck-=.17*beat;p.nod-=.24*wave;p.grin=Math.max(p.grin,beat);break;
  case 6: p.wave+=.09*wave;p.lean+=.16*wave;p.wink=Math.max(p.wink,beat);p.beckon=beat;break;
  case 7: p.look-=.54*beat;p.neck-=.24*beat;p.whirl=(p.whirl||0)+.52*beat;break;
  case 8: p.shrug=(p.shrug||0)+.87*wave;p.turn-=.46*beat;p.nod+=.25*beat;break;
  case 9: p.lean+=.27*wave;p.grin=Math.max(p.grin,beat);p.wink=Math.max(p.wink,beat);p.wave+=.09*wave;break;
  case 10:p.look+=.44*beat;p.lean-=.22*beat;p.nod+=.19*wave;break;
  case 11:p.look+=.29*wave;p.lean+=.12*beat;p.turn-=.36*beat;break;
 }
 return p;
}

// An outward startle, a delayed look at the passing round, and the
// counter-motion as the sights come back. All evaluated in replay time.
export function reflex(out,gait,u,direction){
 const close=ease(u,0,.122)-ease(u,.186,.56);
 const look=ease(u,.17,.38)-ease(u,.58,.991);
 const recover=ease(u,.37,.65)-ease(u,.72,1);
 out.duck=close*gait.duck;
 out.guard=direction*close;
 out.turn=direction*gait.glance*(look-.42*close);
 out.rise=recover*.044*gait.duck;
 return out;
}

// Constant speed under the stance foot. The swing curve matches the
// stance velocity at takeoff and landing, avoiding a stop at either end.
export function step(out,phase,side){
 const unit=phase/(2*PI)+(side<0?.5:0);
 const t=unit-Math.floor(unit);
 const swing=t<.5?2*t:0;
 const arch=sin(PI*swing);
 out.swing=swing;
 out.arch=arch*arch;
 out.cycle=t<.5?4*ease(swing,0,1)-2*swing-1:3-4*t;
 out.roll=sin(2*PI*swing)*arch;
 return out;
}
