// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// A low bell toll under the title, paper-and-brass noises in a fight.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  draw: () => tone(620, 0.07, 'triangle', 0.05, 900),
  play: () => { tone(440, 0.1, 'triangle', 0.09, 660); },
  hit: () => { tone(160, 0.16, 'sawtooth', 0.1, 60); tone(90, 0.2, 'sine', 0.14, 45); },
  block: () => tone(300, 0.12, 'square', 0.05, 210),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.1, 110),
  venom: () => tone(520, 0.25, 'sine', 0.07, 240),
  gold: () => { tone(1320, 0.09, 'triangle', 0.08); tone(1760, 0.14, 'triangle', 0.08, null, 0.07); },
  heal: () => { tone(523, 0.18, 'sine', 0.09); tone(784, 0.26, 'sine', 0.09, null, 0.1); },
  turn: () => tone(392, 0.12, 'triangle', 0.08, 330),
  bell: () => { tone(196, 1.6, 'sine', 0.16); tone(294, 1.2, 'sine', 0.07); tone(392, 0.9, 'sine', 0.05); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'sine', 0.11, null, i * 0.2)),
  click: () => tone(700, 0.05, 'triangle', 0.05),
};
