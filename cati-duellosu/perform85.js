import {MathUtils} from './three.module.js';
const {smoothstep:ease}=MathUtils;
const {sin,cos,PI}=Math;
const span=(u,a,b,c,d)=>ease(u,a,b)-ease(u,c,d);

// Each main entrance has a wind-up, a held contact, and a release.
// All cues, including the cloth impulse and the secondary finger actions,
// are functions of time so seeking backward always restores the same pose.
export function signature(style,u,p){
 const swing=sin(2*PI*u),beat=p.beat;
 switch(style){
  case 0: // Hook the tab and pull twice.
   p.signal=1;p.beat=span(u,0,.23,.75,1);
   p.wave=.064*sin(5*PI*u)*p.beat;
   p.nod=-.39*beat+.17*span(u,.62,.76,.84,1);
   p.raise=.21*beat;p.turn=-.38*beat;
   break;
  case 1: // Visor switch, then roll the receiver up into view.
   p.turn=-.23*beat;
   p.signal=2;p.beat=span(u,0,.24,.48,.66);
   p.visor=span(u,.18,.4,.79,1);
   p.inspect=span(u,.45,.67,.78,1);
   p.raise=.28*p.inspect;p.twist=-.84*p.inspect;
   p.nod=.087*beat-.46*p.inspect;p.look=-.36*p.inspect;
   break;
  case 2: // Brush a side curl behind the ear and lower the veil.
   p.lean=-.146*beat;p.raise=-.136*beat;
   p.signal=15;p.beat=span(u,.04,.32,.64,.94);
   p.brush=span(u,.25,.6,.74,1);
   p.veil=span(u,.11,.37,.76,1);p.wink=beat**9;p.grin=p.veil;
   p.turn=.28*beat;p.look=-.24*beat;p.neck=-.21*beat;
   break;
  case 3: // Drop to a knee and look across the skyline.
   p.bend=.72*span(u,0,.34,.68,1);p.jump=0;
   p.signal=12;p.beat=span(u,.09,.36,.68,.94);
   p.look=.86*beat*cos(PI*(u-.04)*1.65);
   p.lean=.17*swing;p.turn=-.22*beat;p.raise=.04*beat;
   p.step=span(u,.23,.46,.54,.78);
   break;
  case 4: // Gloved palms, alternate strokes, then an exhale.
   p.turn=-.35*beat;p.look=.2*beat;
   p.signal=14;p.beat=span(u,.03,.29,.71,.974);
   p.nod=-.27*beat;p.bend=.14*beat;p.raise=0;
   p.wave=.051*sin(11*PI*u)*p.beat;
   p.frost=span(u,.29,.47,.68,.93);p.exhale=ease(u,.28,.94);
   break;
  case 5: // The binoculars stay against the chest while the hand salutes.
   p.signal=10;p.beat=span(u,.05,.31,.69,.87);
   p.nod=.104*beat-.24*span(u,.59,.73,.78,1);
   p.brim=span(u,.16,.32,.43,.56);
   p.turn=.28*beat;p.look=-.28*beat;p.raise=-.15*beat;
   p.strap=beat;
   break;
  case 6: // Compress, spring, land, rebound.
   p.signal=3;p.turn=-.36*beat;p.nod=.129*beat;p.grin=.93*beat;
   p.bend=.22*beat*cos(3*PI*u)**4;
   p.jump=.232*beat*sin(3*PI*u)**2;
   p.wave=.126*cos(4*PI*u)*beat;p.wink=beat**12;
   p.neck=.18*swing;p.lean=.16*swing;
   break;
  case 7: // Pivot on the supporting boot. The hem trails the turn.
   p.signal=7;p.lean=.115*beat;p.nod=-.143*beat;
   p.pivot=2*PI*ease(u,.04,.62);
   p.whirl=span(u,0,.25,.53,.95);
   p.veil=span(u,.17,.45,.74,1);
   p.step=.65*span(u,.09,.25,.36,.55);
   p.look=.47*swing;p.turn=-.28*beat;p.bend=.21*beat;
   break;
  case 8: // Roll shoulders in opposition before stretching the neck.
   p.nod=-.167*beat;p.twist=.26*beat;
   p.shrug=beat*sin(2.7*PI*u);
   p.neck=.66*p.shrug;p.turn=.34*swing;
   p.look=-.28*swing;p.raise=-.18*beat;
   break;
  case 9: // Inflate, pop and flinch.
   p.signal=4;p.lean=-.1*beat;p.wave=.162*sin(5*PI*u)*beat;
   p.gum=span(u,.06,.61,.67,.73);
   p.pop=span(u,.666,.717,.764,.914);
   p.wink=p.pop;p.nod=.18*beat+.24*p.pop;p.grin=.92*beat;
   break;
  case 10: // Sling the weapon and acquire both eyepieces.
   p.signal=8;p.beat=span(u,.03,.29,.73,.973);
   p.look=.59*beat*sin(2.6*PI*u);p.turn=.46*swing;
   p.lean=.079*swing;p.nod=.052*beat;p.grin=0;
   break;
  case 11: // Bring the well up, exchange, seat, then rack.
   p.signal=0;p.reload=ease(u,.045,.966);
   p.turn=.18*beat;p.look=-.096*beat;
   p.nod=-.17*beat;p.lean=-.083*beat;
   break;
 }
 return p;
}
