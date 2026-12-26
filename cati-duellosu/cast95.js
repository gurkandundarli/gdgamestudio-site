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

// Idle performances follow an eye lead, a head turn and a slower shoulder
// transfer. Deliberately leave long still moments between glances. Each tuple
// gives a period, direction, eye line, head roll and how far to lower the gun.
const watch=[
 [6.81, .48, .05, .04,.042], [5.57,-.68, .28,-.16,.086],
 [6.34, .73,-.11,-.12,.042], [4.79,-.75,-.28, .09,.031],
 [7.48, .41,-.09, .13,.065], [7.15,-.47, .32, .05,.051],
 [4.53, .66, .26, .19,.071], [7.01,-.62,-.12, .16,.019],
 [7.72, .37,-.34,-.05,.095], [5.25,-.71, .14,-.21,.091],
 [6.19, .78, .24, .16,.062], [7.91,-.53, .08,-.08,.026]
];
export function attention(out,style,time,weight){
 const [period,yaw,pitch,tilt,lower]=watch[style];
 const t=time+period*((style*.237+.043)%1);
 const turn=Math.floor(t/period),u=t-period*turn;
 const sign=(turn&1)?-.81:1;
 const eyes=weight*(ease(u,.08,.157)-ease(u,1.23,1.33));
 const head=weight*(ease(u,.14,.645)-ease(u,1.29,1.82));
 const ribs=weight*(ease(u,.29,.843)-ease(u,1.39,2.19));
 const center=weight*(ease(u,1.62,1.88)-ease(u,1.88,2.31));
 out.gaze=sign*yaw*(eyes-.54*head);
 out.brow=sign*(eyes-.53*head);
 out.turn=sign*yaw*(head-.107*center);
 out.pitch=pitch*head;
 out.tilt=sign*tilt*head;
 out.ribs=sign*yaw*ribs;
 out.low=lower*ribs;
 return out;
}

// Rider and clothing use the same air speed. Independent oscillators prevent
// the scarf, hair and shoulders from all reaching their peak on the same frame.
export function slip(out,t,speed,active,brace,radio){
 const load=active*ease(speed,7,41),press=active*ease(brace,0,1);
 const contact=active*ease(radio,0,.21);
 const syllable=sin(17.1*t+.74*sin(5.3*t));
 out.air=load;
 out.buffet=load*(sin(18.6*t)+.51*sin(28.4*t+.42));
 out.ripple=load*(sin(9.3*t+.98)+.38*sin(17.8*t-.41));
 out.clamp=press;
 out.nod=contact*(.62+.38*sin(7.7*t));
 out.speech=contact*(.15+.85*syllable*syllable);
 return out;
}

// One shot has several distinct timings. The wrist leaves the grip before
// the bolt lifts, locks for its travel, and wraps the grip as the sight settles.
// A self-loading rifle stays in the hand. No frame history or new tweens.
export function followThrough(out,u,manual,weight){
 const tension=weight*(ease(u,.012,.19)-ease(u,.54,.89));
 const job=manual?weight:0;
 out.hand=job*(ease(u,.077,.234)-ease(u,.72,.909));
 out.latch=job*(ease(u,.239,.323)-ease(u,.631,.717));
 out.slide=job*(ease(u,.321,.468)-ease(u,.501,.631));
 out.fingers=job*((ease(u,.064,.136)-ease(u,.182,.251))+
                      (ease(u,.687,.76)-ease(u,.813,.942)));
 out.set=tension*(manual?1:.28);
 out.compress=weight*(ease(u,0,.108)-ease(u,.124,.42));
 out.breathe=weight*(ease(u,.273,.52)-ease(u,.559,.938));
 out.recover=weight*(ease(u,.522,.723)-ease(u,.754,1));
 return out;
}

// Load the lead leg, peel the opposite heel, then unwind from the waist.
// Brake strength decays towards zero. The delay between hip and shoulder
// peaks also drives the scarf and gear, like a weight transfer on a landing.
export function catchStep(out,brake,gait,weight){
 const u=1-Math.abs(brake),dir=Math.sign(brake)*weight;
 out.load=dir*(ease(u,0,.34)-ease(u,.41,.912));
 out.roll=dir*(ease(u,0,.45)-ease(u,.563,.985));
 out.return=dir*(ease(u,.48,.81)-ease(u,.81,1));
 out.drop=Math.abs(out.load)*(.032+gait.compress*.52);
 out.heel=Math.abs(out.roll)*(.235+gait.lift*1.4);
 return out;
}

// The eye leads, then the chin dips or lifts, and a wrist relaxes last.
// Pitch, cant, raised eyebrow, eye closure, shoulder, delay, second beat.
// A character's response to missing reverses the lift and the asymmetry.
const replies=[
 [-.16, .02, .36,.14, .46,.05,.00], // Captain, curt nod
 [ .09,-.19,-.8, .81,-.49,.02,.37], // Neon, sly wink
 [ .03, .17, .83,.68, .24,.09,.00], // Mirage, sidelong glance
 [-.12,-.09,-.36,.25,-.52,.00,.59], // Scout, double nod
 [-.18, .05, .27,.41, .66,.13,.00], // Glacier, slow dip
 [ .16,-.04,-.34,.19, .42,.09,.00], // Admiral, chin up
 [ .13, .18, .93,.88,-.59,.00,.76], // Spark, two quick beats
 [-.04,-.14,-.85,.26,-.17,.12,.00], // Raven, arched brow
 [-.12, .08, .47,.19, .95,.08,.26], // Atlas, shoulder roll
 [ .12,-.21,-.78,.93,-.81,.04,.43], // Coral, playful tilt
 [ .15, .11, .58,.46, .73,.03,.18], // Falcon, proud lift
 [ .04,-.08,-.62,.32,-.28,.14,.00]  // Frost, delayed glance
];
export function reply(out,style,feedback,sync,along,weight){
 const [pitch,cant,brow,lid,shoulder,delay,echo]=replies[style];
 const team=sync>0,miss=!team&&feedback<0;
 // Score feedback decays exponentially. Ease over its middle band so that
 // the reaction starts before the score fades and fully resolves by .09.
 const u=team?1-sync:1-Math.abs(feedback);
 const t=u-delay;
 const look=weight*(ease(u,0,.13)-ease(u,.39,.61));
 const chin=weight*(ease(t,.09,.29)-ease(t,.34,.57));
 const settle=weight*(ease(t,.41,.58)-ease(t,.61,.79));
 const beat=chin+(echo-.21)*settle;
 const roll=weight*(ease(t,.16,.36)-ease(t,.39,.72));
 const sign=miss?-1:1;
 out.pitch=(team?-.145+.42*pitch:miss?-.084-.47*pitch:pitch)*beat;
 out.tilt=sign*cant*beat;
 out.turn=team?.29*along*chin:(miss?-.19:.074)*brow*chin;
 out.gaze=team?-.92*along*look:sign*brow*.79*look;
 out.brow=sign*brow*(.58*look+.42*beat);
 out.lid=(miss?.46:lid)*chin;
 out.shrug=sign*shoulder*roll;
 out.release=roll;
 out.smile=team?(.55+.32*lid)*roll:0;
 out.call=team?.66*chin+.45*settle:0;
 return out;
}

// Each stance has a support side, preferred stock elevation, elbow angle,
// barrel cant, forward lean, fixation height and speed of weight transfer.
// These distances are relative to the rig, not the character's world origin.
const ready=[
 [ .043, .111, .108,-.07,-.056, .24,.87], // Captain, high square guard
 [-.052,-.028, .333, .27, .012,-.46,1.16], // Neon, hip carry
 [ .066, .052,-.168,-.23,-.073,-.29,1.04], // Mirage, shoulder tucked
 [-.038, .123,-.063,-.09,-.101, .58,1.34], // Scout, ready to break
 [ .035, .037, .014, .11,-.043, .34,.76], // Glacier, close to chest
 [-.069, .064, .204,-.18, .037, .61,.89], // Admiral, relaxed port arms
 [ .064, .139, .158, .17,-.087,-.42,1.48], // Spark, quick advance
 [-.046, .042,-.209,-.29,-.079, .28,.97], // Raven, folded
 [ .039,-.044, .379, .08,-.075,-.52,.71], // Atlas, heavy low guard
 [-.072, .089, .281, .31, .024, .39,1.26], // Coral, slung opposite
 [ .058, .116,-.049,-.17, .017, .74,1.13], // Falcon, high sight line
 [-.032, .099,-.164, .03,-.022,-.22,.79]  // Frost, narrow guard
];
export function guardPose(out,style,time,gaze,idle){
 const [side,high,open,cant,lean,line,pace]=ready[style];
 const period=watch[style][0];
 const at=time+period*((style*.237+.043)%1);
 const cycle=Math.floor(at/period),u=(at-period*cycle-2.19)*pace;
 // A second action in the quiet part of the watch cycle: glance down
 // the lane, plant the hips, shoulder the rifle, settle back. The eyes
 // return first. No per-frame history means backwards seeks are identical.
 const eyes=idle*(ease(u,0,.075)-ease(u,.77,.902));
 const head=idle*(ease(u,.068,.32)-ease(u,.839,1.16));
 const hips=idle*(ease(u,.17,.58)-ease(u,1.18,1.81));
 const stock=idle*(ease(u,.32,.81)-ease(u,1.04,1.64));
 const rebound=idle*(ease(u,1.22,1.66)-ease(u,1.76,2.12));
 const direction=(cycle&1?-1:1)*Math.sign(side);
 const focus=.61*direction+.39*gaze;
 out.eyes=focus*(eyes-.71*head);
 out.look=focus*(.47*head-.043*rebound);
 out.pitch=line*(.21*head-.06*rebound);
 out.up=line*(eyes-.71*head);
 out.squint=.47*stock;
 out.side=side*(.75*idle-1.61*hips+.29*rebound);
 out.low=.021*hips+.082*Math.abs(out.side);
 out.lean=lean*(idle*.61+.58*stock)-.045*hips;
 out.high=high*(.67*idle+.54*stock)+.062*stock-.035*rebound;
 out.cant=cant*(.78*idle-.6*stock+.19*rebound);
 out.elbow=open*(idle-.55*stock)+.177*hips;
 out.turn=focus*(.255*stock-.089*rebound);
 out.relax=.47*Math.max(0,idle-stock);
 return out;
}

// One shared bank / braking envelope for both riders. The initial load
// arrives at the bars, then the passenger locks their knees. Above a lean
// threshold both look through the corner. All values use replicated inputs.
export function crewLoad(out,bank,accelerate,speed,weight){
 const moving=weight*ease(speed,3,14);
 const trail=ease(-accelerate,.015,.52);
 const brake=ease(-accelerate,.21,.96);
 const inside=Math.sign(bank)*ease(Math.abs(bank),.038,.373);
 out.lead=inside*moving;
 out.turn=inside*moving*ease(Math.abs(bank),.115,.38);
 out.trail=trail*moving;
 out.press=brake*moving;
 out.squeeze=moving*ease(-accelerate,.39,.94);
 out.transfer=moving*inside*(1-.44*brake);
 return out;
}
