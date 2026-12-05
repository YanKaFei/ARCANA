export function createAudio() {
  let ctx;
  let muted = false, volume = .6;
  const master = { gain: null };
  const wake = () => {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const g = ctx.createGain(); g.gain.value = .16 * volume; g.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6;
      comp.connect(g); master.gain = g;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { ctx = null; }
    return ctx;
  };
  const noise = (dur, filterFreq, q = .7) => {
    const ac = wake(); if (!ac || muted) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * .18));
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = .5;
    src.connect(f).connect(g).connect(master.gain); src.start();
  };
  const tone = (freq, dur = .8, gain = .06) => {
    const ac = wake(); if (!ac || muted) return;
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + .01);
    g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
    o.connect(g).connect(master.gain); o.start(); o.stop(ac.currentTime + dur + .02);
  };
  return {
    wake,
    muted: () => muted,
    setMuted(v) { muted = Boolean(v); if (master.gain) master.gain.gain.value = muted ? 0 : .16 * volume; },
    setVolume(v) { volume = Math.max(0,Math.min(1,Number(v)||0)); if (master.gain) master.gain.gain.value = muted ? 0 : .16 * volume; },
    crack() { noise(.22, 2200, .6); tone(92, .5, .05); },
    tear() { noise(.34, 1300, .5); },
    open() { tone(196, 1.4, .045); setTimeout(() => tone(293.66, 1.6, .03), 120); },
    flip() { noise(.05, 3200, .9); tone(523.25, .35, .025); },
    chime() { tone(659.25, .7, .03); setTimeout(() => tone(987.77, .9, .018), 90); }
  };
}

/* M1 additions: material-scale feedback for shuffle, cut, place, reveal. */
const base = createAudio;
export function createAudioM1() {
  const a = base();
  const noise = (duration, freq, gain=.25, q=.8) => {
    const ac = a.wake?.(); if (!ac || a.muted?.()) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i=0;i<len;i++) d[i] = (Math.random()*2-1) * Math.exp(-i/(len*.22));
    const src=ac.createBufferSource(); src.buffer=buf;
    const f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q;
    const g=ac.createGain(); g.gain.value=gain;
    src.connect(f).connect(g).connect(ac.destination); src.start();
  };
  const tone = (freq, dur, gain=.04, type='sine') => {
    const ac=a.wake?.(); if(!ac||a.muted?.()) return;
    const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(.0001,ac.currentTime); g.gain.exponentialRampToValueAtTime(gain,ac.currentTime+.012); g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+dur+.02);
  };
  return {
    ...a,
    shuffle(v=.4) { noise(.18+v*.2, 1800, .14, .7); setTimeout(()=>noise(.15,1300,.1,.8), 120); },
    cut() { noise(.09, 900, .28, .6); tone(86, .4, .05); },
    place() { noise(.06, 2600, .16, .9); tone(392, .18, .018); },
    flip() { noise(.05, 3400, .12, .9); tone(523.25, .35, .022); },
    reveal() { tone(392, 1.2, .03); setTimeout(()=>tone(587.33,1.4,.022),90); },
    select() { tone(880, .18, .018); }
  };
}
