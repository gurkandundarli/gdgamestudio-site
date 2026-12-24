// Per-agent dimensions and motion cues. Distances are in actor metres,
// rates are radians per second. Never use a frame counter or random input.
const cues=[
 // shoulder, waist, legs, breath, sway, chin, tilt, pace, grip, cant, reload sweep, step
 [1.04,1,.245,2.66,.57,.034,0,10.7,-.031,.012,-.051,.18], // Captain
 [1.01,.95,.29,3.12,1.2,.08,.079,11.5,.034,.153,.092,.205], // Neon
 [.96,.91,.266,2.44,.73,-.073,-.09,12.5,-.024,-.121,-.082,.167], // Mirage
 [.97,.94,.205,3.69,1.37,-.031,.08,13.1,.019,.043,.056,.16], // Scout
 [.96,.93,.211,2.17,.54,.026,-.038,10.6,-.011,-.038,.013,.175], // Glacier
 [1.025,1,.193,2.51,.38,.093,0,10.3,.022,-.072,-.049,.194], // Admiral
 [.97,.91,.282,3.78,1.33,-.047,.081,12.7,-.019,.18,.123,.18], // Spark
 [.95,.93,.253,2.41,.86,-.103,-.103,13.4,.014,-.174,-.11,.172], // Raven
 [1.064,1.14,.31,2.22,.61,-.061,.019,9.3,-.052,.058,-.062,.239], // Atlas
 [.93,.94,.229,3.54,1.5,.086,-.113,11.7,.043,-.1,.082,.186], // Coral
 [1.018,.9,.257,3.02,1.18,.128,.096,12,-.029,.111,.101,.226], // Falcon
 [.972,.87,.206,2.03,.68,.05,-.066,10.43,.008,-.054,-.031,.181] // Frost
];
export function character(style){
 const [shoulder,waist,stance,rate,sway,chin,tilt,pace,grip,cant,sweep,step]=cues[style];
 return {shoulder,waist,stance,rate,sway,chin,tilt,pace,grip,cant,sweep,step};
}

// Breath, footing and counter-lean are local presentation offsets. Deck
// transforms belong to the arena and do not get applied here a second time.
export function footing(map,t){
 const sin=Math.sin;
 switch(map){
  case 13:case 46:{
    const road=sin(23*t)+.47*sin(37.7*t);
    return {bend:.093+.023*road,lean:-.166,bank:.054*sin(1.91*t),rush:.81+.13*sin(t*6),stance:.079};
  }
  case 6:return {bend:.026+.012*sin(18*t),lean:-.045,bank:.052*sin(2.2*t),rotor:.68+.3*sin(t*18)};
  case 11:case 24:case 33:return {bend:.036,lean:-.109,bank:.063*sin(2.7*t),rush:.68+.12*sin(t*9),stance:.032};
  case 5:case 45:{
    const bump=Math.max(0,sin(t*8))**8;
    return {bend:.008+.051*bump,bank:.049*sin(3*t),lean:-.033-.037*bump,rush:.31,stance:.025};
  }
  default:return {};
 }
}

// Curves return continuously to the playable stance. The signal identifies
// the contact target for the support hand, in head, weapon or torso space.
export function entrance(style,u){
 const angle=u*Math.PI, beat=Math.sin(angle),snap=Math.sin(angle*2);
 const pose={turn:0,lean:0,bend:0,look:0,nod:0,raise:0,twist:0,wave:0,signal:0,
   wink:0,visor:0,jump:0,neck:0,spin:0,grin:0};
 switch(style){
  case 0: // Pull the opposite cuff snug, then settle the wrist.
   pose.turn=-.32;pose.nod=-.32;pose.raise=.31;pose.signal=1;pose.wave=.055*snap;break;
  case 1: // Touch the switch and illuminate the visor.
   pose.turn=-.23;pose.nod=.074;pose.signal=2;pose.visor=Math.min(1,Math.max(0,6*u-2));break;
  case 2:
   pose.turn=.48;pose.look=-.5;pose.wink=beat**9;pose.grin=.89;pose.lean=-.146;pose.raise=-.136;break;
  case 3: // Spring on the balls of both feet.
   pose.bend=.25*Math.cos(3*angle)**2;pose.jump=.119*Math.sin(3*angle)**2;
   pose.lean=.12*snap;pose.look=.51*Math.sin(3*angle);pose.raise=.127;break;
  case 4: // Sweep snow off the receiver.
   pose.turn=-.35;pose.look=.2;pose.nod=-.264;pose.raise=.267;pose.signal=5;pose.wave=.219*snap;break;
  case 5: // Raise the binoculars and scan.
   pose.nod=.038;pose.turn=.24;pose.look=.21*snap;pose.signal=8;break;
  case 6: // Beckon twice.
   pose.turn=-.36;pose.nod=.129;pose.lean=.133;pose.wave=.105*Math.cos(4*angle);pose.signal=3;pose.grin=.93;break;
  case 7:
   pose.bend=.28;pose.turn=-.27;pose.lean=.115;pose.look=.22;pose.nod=-.143;pose.signal=7;break;
  case 8: // Stretch slowly, ear to shoulder.
   pose.neck=.64*Math.sin(2.51*angle);pose.nod=-.167;pose.raise=.099;pose.twist=.26;break;
  case 9:
   pose.lean=-.1;pose.nod=.12;pose.wave=.162*Math.sin(5*angle);pose.signal=4;pose.grin=.96;break;
  case 10:
   pose.turn=-.17;pose.lean=.146;pose.nod=.143;pose.grin=.7;pose.signal=9;break;
  case 11:
   pose.turn=.473;pose.lean=-.125;pose.nod=.092;pose.wave=.119*snap;pose.signal=6;break;
 }
 for(const key in pose)if(key!=='signal')pose[key]*=beat;
 pose.beat=beat;
 if(style===10)pose.spin=2*Math.PI*(u*u*(3-2*u));
 return pose;
}
