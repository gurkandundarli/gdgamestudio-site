// Original one-shot effects synthesized on the audio clock. No downloads or timer loops.
let ctx, noise, limiter, bus;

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
    }
  } catch {
    bus = null;
  }
}

function play(name) {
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
    case 'break':
      air(0, 840, 205, .34, .84, 0, .52);
      tone(0, 185, 57, .21, .19, 'triangle');
      for (let i = 0; i < 8; i++) {
        const d = .014 + i * i * .0055 + Math.random() * .015;
        air(d, 1600 + Math.random() * 4300, 450, .105 + d / 3, .43 - i * .036, Math.random() - .5);
      }
      break;
    case 'hit':
    case 'head':
      air(.02, 4300, 1550, .086, .54);
      tone(.031, 760, 354, .096, .18, 'triangle');
      tone(.061, 1240, 1175, .175, .117);
      if (name === 'head') {
        tone(.109, 1760, 1760, .33, .121);
        tone(.113, 2637, 2637, .21, .043);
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

export function sound(name) {
  if (!bus || !ctx || ctx.state === 'closed') return;
  try { play(name); } catch { /* Continue the game if browser audio becomes unavailable. */ }
}
