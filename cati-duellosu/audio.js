// Original one-shot effects synthesized on the audio clock. No downloads or timer loops.
let ctx, noise, limiter, bus;
let nextDebrisAt = 0;

function init() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // Leave headroom for simultaneous weapon, debris and hit cues.
  limiter = ctx.createWaveShaper();
  limiter.curve = Float32Array.from({length: 2049}, (_, i) => .89 * Math.tanh(1.55 * (i / 1024 - 1)));
  limiter.connect(ctx.destination);
}

export function enableSound(on = true) {
  try {
    if (!on) {
      // A fresh bus on unmute prevents queued echoes or chimes from coming back.
      if (bus) {
        const old = bus;
        bus = null;
        old.gain.setTargetAtTime(0, ctx.currentTime, .004);
        setTimeout(() => old.disconnect(), 40);
      }
      return;
    }
    if (!ctx || ctx.state === 'closed') {
      bus = null;
      init();
    }
    if (!ctx || !limiter) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!bus) {
      bus = ctx.createGain();
      bus.gain.value = .78;
      bus.connect(limiter);
      nextDebrisAt = 0;
    }
  } catch {
    bus = null;
  }
}

function play(name, impactPan) {
  const now = ctx.currentTime + .003;
  const pitch = .965 + Math.random() * .07;
  function voice(node, t, duration, vol, pan, attack = .002) {
    const env = ctx.createGain();
    node.connect(env);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + attack);
    env.gain.exponentialRampToValueAtTime(.0001, t + duration);
    if (pan && ctx.createStereoPanner) {
      const spatial = ctx.createStereoPanner();
      spatial.pan.value = pan;
      env.connect(spatial);
      spatial.connect(bus);
    } else env.connect(bus);
  }
  function tone(delay, from, to, duration, vol, type = 'sine', pan = 0, attack = .002) {
    const t = now + delay, osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * .53);
    voice(osc, t, duration, vol, pan, attack);
    osc.start(t);
    osc.stop(t + duration);
  }
  function air(delay, from, to, duration, vol, pan = 0, q = .72, attack = .001) {
    const t = now + delay, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(to * pitch, t + duration * .57);
    src.connect(filter);
    voice(filter, t, duration, vol, pan, attack);
    src.start(t, Math.random() * .95);
    src.stop(t + duration);
  }
  function bolt(delay, level) {
    air(delay, 6500, 3100, .062, .39 * level, .18);
    tone(delay, 1190 * pitch, 680, .049, .135 * level, 'triangle', .18);
    air(delay + .024, 1350, 610, .127, .46 * level, .22, 1.3, .013);
    air(delay + .101, 3600, 1500, .09, .54 * level, .1);
    tone(delay + .101, 470, 190, .091, .17 * level, 'triangle');
  }
  switch (name) {
    case 'button':
      tone(0, 710, 480, .063, .12, 'triangle');
      tone(.018, 1010, 1070, .068, .062);
      break;
    case 'scope':
      air(0, 730, 3600, .24, .26, 0, 1.3, .042);
      tone(.007, 310, 590, .19, .069, 'sine', 0, .035);
      air(.11, 4900, 1700, .052, .2);
      break;
    case 'shot':
    case 'enemy': {
      const local = name === 'shot', power = local ? 1 : .69, side = local ? .05 : -.29;
      // Short, bright crack, then the pitched report and two rooftop reflections.
      air(0, local ? 5550 : 2850, 1280, .096, .93 * power, side, .6);
      air(.004, 1420, 260, .31, .81 * power, side, .52);
      tone(0, 285 * pitch, 44, .165, .34 * power, 'triangle', side);
      tone(.009, 122 * pitch, 41, .4, .35 * power, 'sine', side, .006);
      air(.039, 640, 170, .77, .49 * power, -.27, .52, .016);
      air(.094, 1690, 493, .49, .34 * power, .64);
      air(.184, 1210, 260, .8, .24 * power, -.6, .82, .006);
      if (local) {
        bolt(.293, .62);
        tone(.52, 3314 * pitch, 3120, .16, .033, 'sine', .49);
        tone(.588, 2960, 2880, .109, .021, 'sine', .54);
      } else {
        air(.056, 2100, 660, .26, .39, .51, 3.3, .035);
      }
      break;
    }
    case 'crate':
    case 'blast':
    case 'break': {
      // A row can lose several blocks at once. Give it a single report.
      if (now < nextDebrisAt) break;
      nextDebrisAt = now + .21;
      const pan = Number.isFinite(impactPan) ? Math.max(-.65, Math.min(.65, impactPan)) : 0;
      const heavy = name !== 'break', fuse = name === 'crate';
      // Stagger the impact behind the muzzle crack. The mid-range plate
      // resonance is audible even on phone speakers without much bass.
      const t = fuse ? .044 : .024;
      if (fuse) {
        air(.005, 6900, 2250, .108, .56, pan, 1.25);
        tone(.014, 2640 * pitch, 580, .082, .082, 'triangle', pan);
      }
      air(t, heavy ? 2490 : 4100, 525, heavy ? .24 : .133, .64, pan, .65);
      tone(t + .009, (heavy ? 287 : 428) * pitch, heavy ? 86 : 157, .204,
        heavy ? .208 : .135, 'triangle', pan);
      air(t + .019, heavy ? 870 : 1130, heavy ? 115 : 286, heavy ? .48 : .265,
        heavy ? .75 : .52, pan, .52, .008);
      if (heavy) {
        tone(t + .013, (fuse ? 135 : 162) * pitch, 41, fuse ? .55 : .42, .32, 'sine', pan * .35, .008);
        air(t + .095, 633, 155, .517, .43, -pan * .7, .72, .021);
      }
      // Brittle splinters travel outwards and a loose steel fastener rings down.
      const direction = Math.random() < .5 ? -1 : 1;
      for (let i = 0; i < (heavy ? 3 : 4); i++) {
        const d = t + .035 + i*i*(heavy ? .059 : .025) + Math.random() * .016;
        const side = pan + direction * (i%2 ? -1 : 1) * (.11 + i*.072);
        air(d, 2050 + Math.random() * 3250, 680, .082 + d*.19, .32 - .052*i, side, .91);
      }
      const ring = (fuse ? 1770 : heavy ? 987 : 1520) * pitch;
      tone(t + (heavy ? .158 : .084), ring, ring * .96, .24, .047, 'sine', pan - direction*.25);
      break;
    }
    case 'drop': {
      const pan=Math.max(-.84,Math.min(.84,impactPan));
      // Metal makes two brief contacts before the shoulder settles.
      for(const [delay,v] of [[0,1],[.142,.46],[.225,.22]]){
        air(delay,5200,1050,.09,.27*v,pan,1.22);
        tone(delay,792*pitch,527,.16,.078*v,'triangle',pan);
        tone(delay+.006,1807*pitch,1771,.18,.031*v,'sine',pan);
      }
      tone(.148,104,38,.295,.26,'sine',pan*.8);
      air(.118,350,93,.36,.39,pan,.93,.044);
      air(.186,1200,274,.28,.21,pan*.83,1,.019);
      break;
    }
    case 'hit':
    case 'head':
      // Weight on contact before the short confirmation chime.
      tone(0,154,49,.175,.27);
      air(.004,790,240,.141,.42,0,.91);
      air(.02, 4300, 1550, .086, .54);
      tone(.031, 760, 354, .096, .18, 'triangle');
      tone(.061, 1240, 1175, .175, .117);
      if (name === 'head') {
        tone(.109, 1760, 1760, .33, .121);
        tone(.113, 2637, 2637, .21, .043);
      }
      break;
    case 'decoy':
      for(let i=0;i<4;i++)tone(.035*i,1250/(1+i),180,.13,.127,'triangle',.2-i*.13);
      break;
    case 'rebuild':
      for(let j=0;j<3;j++){
        air(.075*j,2400,880,.091,.182);
        tone(.075*j,275+137*j,296+137*j,.18,.119,'triangle');
      }
      break;
    case 'miss':
      air(.03, 3100, 640, .32, .26, -.56, 2.9, .031);
      tone(.045, 1280, 535, .24, .058, 'sine', -.65, .021);
      break;
    case 'tick':
      tone(0, 860, 785, .114, .121, 'triangle');
      break;
    case 'danger':
      for (const d of [0, .117]) tone(d, 485, 613, .151, .168, 'triangle', 0, .008);
      break;
    case 'reload':
      bolt(0, .92);
      bolt(.245, 1);
      break;
    case 'win':
    case 'lose': {
      const victory = name === 'win';
      const notes = victory ? [523.25, 659.25, 784, 1046.5] : [392, 329.63, 293.66, 196];
      notes.forEach((hz, i) => {
        const d = i * (victory ? .081 : .124);
        tone(d, hz, hz, i === 3 ? .87 : .46, .154, 'triangle', 0, .009);
        tone(d, hz / 2, hz / 2, .57, .091, 'sine', 0, .016);
      });
      break;
    }
  }
}

export function sound(name, impactPan = 0) {
  if (!bus || !ctx || ctx.state === 'closed') return;
  try { play(name, impactPan); } catch { /* Continue the game if browser audio becomes unavailable. */ }
}

// Two crank revolutions per cycle, one opposed cylinder firing each turn.
// A short pressure rise, a decaying exhaust resonance and valve chatter
// share the same phase as RPM changes. No samples are fetched.
let runningBike,combustion;
function boxerLoop(){
 if(combustion?.sampleRate===ctx.sampleRate)return combustion;
 const loop=ctx.createBuffer(1,2048,ctx.sampleRate),data=loop.getChannelData(0);
 for(let i=0;i<data.length;i++){
  const u=i/1024%1,a=2*Math.PI*u;
  const pulse=Math.exp(-u*8.4)-Math.exp(-u*106);
  const exhaust=.37*Math.sin(a)+.28*Math.sin(2*a-.4)+.166*Math.sin(3*a);
  const clack=.32*Math.sin(5*a)+.19*Math.sin(9*a)+.068*Math.sin(17*a);
  data[i]=exhaust+(i<1024?1:.82)*pulse*(.85+clack)-.09;
 }
 return combustion=loop;
}
function bikeSound(g,road,zoom){
 const now=ctx.currentTime;
 let current=runningBike;
 if(!current||current.bus!==bus||now>=current.end){
  const engine=ctx.createBufferSource(),air=ctx.createBufferSource();
  const intake=ctx.createBiquadFilter(),roadNoise=ctx.createBiquadFilter();
  const level=ctx.createGain(),tyres=ctx.createGain();
  engine.buffer=boxerLoop();air.buffer=noise;
  engine.loop=air.loop=true;
  intake.type='lowpass';intake.Q.value=.78;
  roadNoise.type='bandpass';roadNoise.Q.value=.51;
  engine.connect(intake);intake.connect(level);level.connect(bus);
  air.connect(roadNoise);roadNoise.connect(tyres);tyres.connect(bus);
  level.gain.value=tyres.gain.value=0;
  engine.start(now);air.start(now);
  current=runningBike={bus,engine,air,intake,roadNoise,level,tyres,next:0};
 }
 if(now<current.next)return;
 const {engine,air,intake,roadNoise,level,tyres}=current;
 const {speed=20,drive=0,brake=0,rpm=3450,wet,tunnel=0}=road;
 const fall=Math.max(g.pFall||0,g.eFall||0);
 const skid=Math.sin(Math.PI*Math.min(1,fall))**2;
 const boxer=(g.bike||0)<2;
 const mix=(1-.58*zoom)*(1+.22*tunnel);
 engine.playbackRate.setTargetAtTime(rpm*engine.buffer.length/(120*ctx.sampleRate)*(boxer?1:1.28),now,.063);
 intake.frequency.setTargetAtTime((boxer?640:940)+1190*drive-220*brake,now,.037);
 roadNoise.frequency.setTargetAtTime((wet?2800:1180)+360*brake+1750*skid,now,.05);
 // Renew a short release envelope while the scene is live. Both sources
 // stop on the audio clock if a tab is hidden, paused or muted.
 current.next=now+.032;current.end=now+.39;
 function sustain(gain,volume){
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(volume,now,.032);
  gain.setTargetAtTime(0,now+.16,.044);
 }
 sustain(level.gain,(.094+.062*drive-.022*brake)*mix*(1-.74*(g.pFall||0)));
 sustain(tyres.gain,(.009+speed*(wet?.00096:.00062)+.014*brake+.155*skid)*mix);
 engine.stop(current.end);air.stop(current.end);
}

// Short overlapping grains expire naturally when rendering stops (pause,
// home, tab suspension). No background timer and no permanent oscillator.
let motorAt=0, motorBus, lastMotor;
export function motorSound(map,zoom=0,g={},road={}){
  if(!bus||ctx?.state!=='running')return;
  if(map===46||map===56){
   try{bikeSound(g,road,zoom)}catch{ /* Keep play responsive without Web Audio. */ }
   return;
  }
  if(map<5||map>12)return;
  const now=ctx.currentTime;
  if(now<motorAt&&motorBus===bus&&map===lastMotor)return;
  try{
    motorAt=now+.47;lastMotor=map;motorBus=bus;
    const [rpm,cutoff,pulse,gain]=[
      [73,580,5.5,.069], [54,256,11,.083], [96,1400,3,.072], [67,350,7,.059], [106,760,3.2,.05], [57,420,2.5,.04], [136,1260,13,.075], [47,650,1.2,.044]
    ][map-5];
    const bed=ctx.createGain(),engine=ctx.createOscillator(),wind=ctx.createBufferSource();
    const filter=ctx.createBiquadFilter(),level=ctx.createGain();
    const t=now+.003,end=t+.67,peak=gain*(1-.46*zoom);
    filter.type='bandpass';filter.frequency.value=cutoff;filter.Q.value=.66;
    wind.buffer=noise;wind.loop=true;
    wind.connect(filter);filter.connect(bed);
    engine.type='triangle';
    engine.frequency.value=rpm+2*Math.sin(now*1.6);
    level.gain.value=map===7?.116:.232;
    engine.connect(level);level.connect(bed);
    bed.connect(bus);
    bed.gain.setValueAtTime(0,t);
    for(let i=1;i<34;i++){
      const s=i*.019;
      const shape=Math.min(1,s/.19,(.67-s)/.2);
      const beat=.5+.5*Math.cos((t+s)*pulse*2*Math.PI);
      bed.gain.linearRampToValueAtTime(peak*shape*(.55+beat**(map===5?6:2)),t+s);
    }
    bed.gain.linearRampToValueAtTime(0,end);
    engine.start(t);wind.start(t,Math.random()*.28);
    engine.stop(end);wind.stop(end);
  }catch{ /* A suspended audio device must not interrupt a frame. */ }
}
