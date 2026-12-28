// GARDENBLOOM — audio.js
// Tiny WebAudio synth: soft blips for planting, watering, harvest and coins.
// No audio files, no network. Muted until the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  plant() { this.tone(340, 0.12, 'triangle', 0.07); this.tone(520, 0.1, 'sine', 0.05, 0.06); }
  water() { this.tone(900, 0.08, 'sine', 0.04); this.tone(700, 0.1, 'sine', 0.04, 0.07); this.tone(500, 0.12, 'sine', 0.04, 0.14); }
  harvest() { this.tone(523, 0.1, 'triangle', 0.07); this.tone(659, 0.1, 'triangle', 0.07, 0.07); this.tone(784, 0.16, 'triangle', 0.07, 0.14); }
  coin() { this.tone(988, 0.09, 'square', 0.03); this.tone(1319, 0.14, 'square', 0.03, 0.06); }
  error() { this.tone(180, 0.16, 'sawtooth', 0.04); }
  day() { this.tone(392, 0.14, 'triangle', 0.06); this.tone(523, 0.14, 'triangle', 0.06, 0.1); this.tone(659, 0.2, 'triangle', 0.06, 0.2); }
}
