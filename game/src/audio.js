// Lullock — sound: a soft detuned pad, a gentle bell when a ring settles, and a
// swelling tone that breathes with the closing cue. All synthesized with Web
// Audio; there are no audio files. The context is created on the Begin gesture,
// and the master gain follows the wind-down arc (0.9 easing to 0.22).

import { GAIN_START, GAIN_END } from './config.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let breathOsc = null;
  let breathGain = null;
  let muted = false;
  let lastArcGain = -1;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : GAIN_START;
    master.connect(ctx.destination);

    // The pad: three detuned oscillators through a lowpass, breathing slowly.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.4;
    padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    filter.connect(padGain);
    padGain.connect(master);
    const notes = [
      { f: 110.0, type: 'sine', g: 0.5 },
      { f: 164.81, type: 'sine', g: 0.3 },
      { f: 220.0, type: 'triangle', g: 0.12 },
      { f: 277.18, type: 'sine', g: 0.1 },
    ];
    for (const n of notes) {
      const o = ctx.createOscillator();
      o.type = n.type;
      o.frequency.value = n.f;
      o.detune.value = (Math.random() - 0.5) * 7;
      const og = ctx.createGain();
      og.gain.value = n.g;
      o.connect(og); og.connect(filter);
      o.start();
    }
    // A very slow LFO opens and closes the pad's filter a little.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
    lfo.start();
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.037;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 0.045;
    lfo2.connect(lfo2Gain); lfo2Gain.connect(padGain.gain);
    lfo2.start();
  }

  // Called every frame with the smoothed arc progress; moves the master gain
  // only when it has actually changed, so there is no zipper noise.
  function setArc(smoothP) {
    if (!ctx || !master) return;
    const target = muted ? 0 : GAIN_START + (GAIN_END - GAIN_START) * smoothP;
    if (Math.abs(target - lastArcGain) > 0.004) {
      lastArcGain = target;
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
    }
  }

  // A soft bell for a ring coming home: fundamental plus a quiet harmonic,
  // long release, a different pitch per ring.
  function bell(ringIndex) {
    if (!ctx || !master || muted) return;
    const base = [392.0, 440.0, 523.25][ringIndex] || 440;
    const t = ctx.currentTime;
    for (const [mult, vol] of [[1, 0.14], [2, 0.045], [2.76, 0.02]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 3);
    }
  }

  // The breathing tone: a low sine whose level follows the breath's swell.
  function startBreath() {
    if (!ctx || breathOsc) return;
    breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 174.61;
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    breathOsc.connect(breathGain);
    breathGain.connect(master);
    breathOsc.start();
  }

  function setBreathLevel(v) {
    if (!ctx || !breathGain) return;
    breathGain.gain.setTargetAtTime(muted ? 0 : v * 0.055, ctx.currentTime, 0.25);
  }

  function stopBreath() {
    if (!ctx || !breathOsc) return;
    const o = breathOsc, g = breathGain;
    breathOsc = null; breathGain = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => { try { o.stop(); } catch (e) { /* already stopped */ } }, 1200);
  }

  function setMuted(m) {
    muted = m;
    lastArcGain = -1; // force the next setArc to re-apply
    if (ctx && master) master.gain.setTargetAtTime(m ? 0 : GAIN_START, ctx.currentTime, 0.1);
  }

  return {
    ensure, setArc, bell, startBreath, setBreathLevel, stopBreath, setMuted,
    get muted() { return muted; },
    get running() { return !!ctx; },
  };
}
