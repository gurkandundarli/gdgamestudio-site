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

// Entrance blocking. The same curves play in the dressing room and in
// camera cuts. Hero poses resolve cleanly to the first playable frame.
export function entrance(style,u){
 const angle=u*Math.PI, beat=Math.sin(angle), snap=Math.sin(angle*2)*beat;
 const pose={turn:0,lean:0,bend:0,look:0,nod:0,raise:0,twist:0,wave:0,signal:0};
 switch(style){
  case 0: // measure target and acknowledge
   pose.turn=.37;pose.nod=-.26*snap;pose.signal=1;break;
  case 1: // show the lit side of the receiver
   pose.turn=-.41;pose.lean=.13;pose.nod=.14;pose.twist=1.51;pose.raise=.26;break;
  case 2: // uncoil from a low guard
   pose.turn=.69;pose.look=-.51;pose.bend=.62;pose.lean=-.24;pose.raise=-.28;break;
  case 3: // sprint to a stop and double take
   pose.bend=.35;pose.lean=.24;pose.look=.53*Math.sin(3*angle);pose.raise=.17;break;
  case 4: // steady breath, eyes down
   pose.turn=-.35;pose.look=.25;pose.nod=-.24;pose.raise=-.32;pose.signal=2;break;
  case 5: // parade rest and deliberate salute
   pose.nod=.116;pose.turn=.18;pose.raise=.49;pose.signal=1;break;
  case 6: // two sharp pumps
   pose.turn=-.36;pose.nod=.124;pose.lean=.146;pose.wave=.162*Math.cos(4*angle);pose.signal=3;break;
  case 7: // glide out of cover, check the flank
   pose.bend=.72;pose.turn=-.68;pose.lean=.27;pose.look=.67;pose.twist=-.44;break;
  case 8: // absorb the heavy landing and shoulder the weapon
   pose.bend=.46;pose.nod=-.171;pose.raise=.45;pose.twist=.44;break;
  case 9: // wave over the shoulder
   pose.lean=-.1;pose.nod=.12;pose.wave=.162*Math.sin(5*angle);pose.signal=4;break;
  case 10: // tip the brow and lift the chin
   pose.turn=.36;pose.look=-.35;pose.lean=-.22;pose.nod=.183;pose.signal=5;break;
  case 11: // sweeping curtsy
   pose.turn=.62;pose.lean=-.142;pose.bend=.29;pose.nod=-.19;pose.signal=6;break;
 }
 for(const key in pose)if(key!=='signal')pose[key]*=beat;
 pose.beat=beat;
 return pose;
}
