// audio.js — tiny WebAudio synth blips: thrust hum, scan ping, discovery
// chime and verdict fanfare. No audio files, no network; silence until the
// player first interacts (browser autoplay rules).
export function createAudio() {
  return { ctx: null, muted: false, hum: null };
}

function ensure(audio) {
  if (audio.ctx === null) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx !== null && audio.ctx.state === 'suspended') {
    // A resume can reject when the tab is not yet allowed to play sound;
    // that is fine — the next blip retries it.
    audio.ctx.resume().catch(() => {});
  }
  return audio.ctx;
}

/** A short oscillator blip at `freq` Hz for `dur` seconds. */
export function blip(audio, freq, dur, type = 'sine', gain = 0.08) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function sfxScanTick(audio) {
  blip(audio, 880, 0.08, 'sine', 0.05);
}

export function sfxDiscovery(audio) {
  blip(audio, 523, 0.18, 'sine', 0.09);
  setTimeout(() => blip(audio, 659, 0.18, 'sine', 0.09), 120);
  setTimeout(() => blip(audio, 784, 0.3, 'sine', 0.09), 240);
}

export function sfxVerdict(audio, won) {
  const notes = won ? [523, 659, 784, 1047] : [392, 330, 262];
  notes.forEach((f, i) => setTimeout(() => blip(audio, f, 0.35, 'triangle', 0.1), i * 160));
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
