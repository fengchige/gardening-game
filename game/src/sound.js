// Four Seasons Garden — tiny WebAudio synth: soft plips and chimes, no audio files.
// Sound starts only after the first user gesture (browser autoplay rules).

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** One soft sine note that fades out. */
function note(freq, at, dur, gain) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, ac.currentTime + at);
  g.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

export const sfx = {
  till() { note(180, 0, 0.12, 0.12); note(120, 0.05, 0.14, 0.1); },
  plant() { note(520, 0, 0.16, 0.12); note(660, 0.07, 0.18, 0.1); },
  water() { note(880, 0, 0.1, 0.07); note(990, 0.09, 0.1, 0.06); note(1170, 0.18, 0.14, 0.05); },
  harvest() { note(660, 0, 0.16, 0.12); note(880, 0.08, 0.16, 0.12); note(1320, 0.16, 0.3, 0.1); },
  coin() { note(1046, 0, 0.12, 0.08); note(1318, 0.06, 0.2, 0.07); },
  night() { note(392, 0, 0.4, 0.08); note(523, 0.15, 0.4, 0.07); note(659, 0.3, 0.6, 0.06); },
  error() { note(220, 0, 0.15, 0.06); },
};
