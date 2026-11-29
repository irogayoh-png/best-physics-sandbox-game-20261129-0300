// Synthesised sound, no audio files. A tiny WebAudio kit: thuds on
// impacts, a snap when a joint breaks, a chime when a mission clears.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    thud(power) { tone(70 + Math.min(power * 4, 60), 0.12, 'sine', Math.min(0.25, 0.05 + power * 0.012)); },
    snap() { tone(320, 0.08, 'square', 0.08); tone(180, 0.1, 'triangle', 0.08); },
    boom() { tone(48, 0.5, 'sine', 0.4); tone(120, 0.2, 'sawtooth', 0.12); },
    chime() { tone(660, 0.18, 'sine', 0.12); setTimeout(() => tone(880, 0.25, 'sine', 0.12), 110); },
    place() { tone(440, 0.06, 'triangle', 0.07); },
  };
}
