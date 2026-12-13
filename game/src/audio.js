// Synthesised WebAudio SFX + a slow bell-and-drone loop. No assets.
let ctx = null, master = null, musicTimer = null;
let muted = false;
const MASTER_VOLUME = 0.5;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_VOLUME;
    master.connect(ctx.destination);
    startMusic();
  } catch (e) { /* silent is fine */ }
}

// Mute toggle: flips (or, with a boolean argument, sets) the master gain
// without tearing down the context or the music loop, so unmuting resumes
// exactly where the drone left off. Returns the new muted state. Safe to
// call before initAudio() — the choice is remembered and applied on init.
export function toggleMute(force) {
  muted = typeof force === 'boolean' ? force : !muted;
  if (master && ctx) {
    master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, ctx.currentTime, 0.02);
  }
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
function noise(dur, vol, freq) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
export const sfx = {
  card: () => noise(0.12, 0.25, 1800),
  hit: () => { noise(0.15, 0.5, 400); tone(110, 0.18, 'triangle', 0.4, 55); },
  block: () => tone(320, 0.12, 'square', 0.12, 210),
  hurt: () => tone(180, 0.25, 'sawtooth', 0.25, 90),
  poison: () => tone(520, 0.3, 'sine', 0.18, 240),
  gold: () => { tone(1320, 0.09, 'sine', 0.2); setTimeout(() => tone(1760, 0.14, 'sine', 0.2), 70); },
  heal: () => { tone(523, 0.2, 'sine', 0.2); setTimeout(() => tone(784, 0.3, 'sine', 0.2), 110); },
  bell: () => { tone(196, 1.6, 'sine', 0.4); tone(294, 1.2, 'sine', 0.18); tone(392, 0.9, 'sine', 0.1); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.25), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.25), i * 200)),
  click: () => tone(700, 0.05, 'sine', 0.12),
};
function startMusic() {
  const notes = [110, 130.8, 164.8, 196, 164.8, 130.8];
  let i = 0;
  const step = () => {
    tone(notes[i % notes.length], 2.8, 'sine', 0.07);
    tone(notes[i % notes.length] * 2, 2.2, 'triangle', 0.025);
    if (i % 8 === 0) tone(98, 3.5, 'sine', 0.09);
    i++;
    musicTimer = setTimeout(step, 2400);
  };
  step();
}
