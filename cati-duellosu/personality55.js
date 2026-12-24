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

// Alternate gestures use the same wrist contacts as combat. Each row is
// keyed by agent, with a distinct first and second encore.
const encores=[
  ['salute','chest'],['scan','pulse'],['wipe','salute'],['survey','beckon'],
  ['warm','scan'],['salute','chest'],['twirl','pulse'],['scan','beckon'],
  ['chest','salute'],['bubble','beckon'],['shades','survey'],['toss','pulse']
];
export function arrival(style,u,variant){
 const pose=entrance(style,u);
 const a=u*Math.PI,beat=pose.beat,swing=Math.sin(2*a),sweep=Math.cos(a);
 // Keep the original contact cues for the first entrance.
 if(!variant){
   if(style===6)pose.wink=beat**12;
   if(style===9)pose.gum=beat**3;
   if(style===7)pose.veil=beat;
   return pose;
 }
 const type=encores[style][variant-1];
 const flavor=(style-5.5)*.032;
 for(const key in pose)if(key!=='beat')pose[key]=0;
 pose.turn=flavor*beat;
 switch(type){
   case 'salute':
     pose.signal=10;pose.nod=.147;pose.turn=.227;pose.look=-.153;pose.raise=-.133;break;
   case 'chest':
     pose.signal=11;pose.nod=-.31*swing;pose.lean=.116;pose.raise=-.208;pose.turn=-.36;break;
   case 'scan':
     pose.signal=12;pose.nod=.057;pose.look=.76*sweep+.22;pose.turn=.39*sweep;pose.bend=.22;break;
   case 'pulse':
     pose.signal=4;pose.nod=.127;pose.wave=.17*Math.sin(5*a);pose.lean=.19;pose.grin=.81;
     pose.visor=.78;pose.jump=.126*Math.sin(a*3)**2;break;
   case 'wipe':
     pose.signal=13;pose.wave=.14*sweep;pose.nod=-.173;pose.look=.41*swing;pose.turn=.34;break;
   case 'survey':
     pose.bend=.78;pose.look=.82*swing;pose.turn=-.45;pose.raise=.19;pose.twist=-.231;break;
   case 'beckon':
     pose.signal=3;pose.grin=.94;pose.lean=-.19;pose.turn=.31;
     pose.wave=.111*Math.sin(5*a);pose.wink=beat**11;break;
   case 'warm':
     pose.signal=14;pose.nod=-.337;pose.bend=.115;pose.wave=.038*Math.sin(9*a);break;
   case 'twirl':
     pose.signal=9;pose.nod=.153;pose.lean=.21;pose.wink=beat**11;pose.grin=.96;break;
   case 'bubble':
     pose.gum=beat**2;pose.turn=.27;pose.lean=.16;pose.nod=.204;pose.wink=beat**11;break;
   case 'shades':
     pose.signal=2;pose.shades=1;pose.nod=-.19*swing;pose.turn=.37;pose.grin=.72;break;
   case 'toss':
     pose.signal=6;pose.look=.557*swing;pose.nod=.324;pose.neck=.41*swing;
     pose.toss=1;pose.wave=.13*swing;pose.turn=-.345;break;
 }
 for(const key in pose)if(key!=='signal'&&key!=='beat')pose[key]*=beat;
 pose.turn+=flavor*beat;
 if(type==='twirl')pose.spin=2*Math.PI*u*u*(3-2*u);
 return pose;
}

// The chosen celebration determines the base action. The two alternate
// takes add a character-specific flourish with the support hand.
const finishes=[
 [11,10],[2,4],[13,12],[12,3],[14,4],[8,10],
 [9,3],[7,11],[11,12],[4,3],[2,9],[6,10]
];
export function flourish(style,u,variant){
 const pulse=Math.sin(u*Math.PI);
 const signal=finishes[style][variant-1];
 const pose=entrance(style,0);
 pose.beat=1;pose.signal=signal;
 pose.grin=.61+.29*pulse;
 pose.wave=.11*Math.sin(4*Math.PI*u);
 pose.look=(variant===1?-.32:.39)*Math.cos(u*Math.PI);
 pose.nod=variant===1?.103-.31*pulse:.096+.075*Math.cos(4*u*Math.PI);
 pose.lean=(variant===1?-.119:.136)+.061*pulse;
 pose.turn=(variant===1?-.3:.36)+.171*pulse;
 if(signal===9)pose.spin=2*Math.PI*u*u*(3-2*u);
 if(style===7)pose.veil=1;
 if(style===6||style===9)pose.wink=pulse**12;
 if(style===9)pose.gum=pulse**2;
 if(style===10&&signal===2)pose.shades=1;
 if(style===1)pose.visor=1;
 if(style===11)pose.toss=pulse;
 return pose;
}
