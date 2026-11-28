// Original WebAudio sounds for Last Gobble: every sound is synthesised live,
// no audio files. The context starts on the player's first gesture (browsers
// block audio before that), and every call is guarded so a missing context
// never breaks the game.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ type = 'sine', from = 440, to = null, dur = 0.12, vol = 1, when = 0 }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (err) {
      // Sound is garnish: never let it break the game.
    }
  }

  // The turkey's own voice: two quick low gobbles.
  gobble() {
    this.tone({ type: 'square', from: 220, to: 140, dur: 0.09, vol: 0.7 });
    this.tone({ type: 'square', from: 260, to: 150, dur: 0.09, vol: 0.7, when: 0.11 });
  }

  chirp() {
    this.tone({ type: 'sine', from: 700, to: 1200, dur: 0.1, vol: 0.8 });
  }

  dash() {
    this.tone({ type: 'triangle', from: 300, to: 900, dur: 0.16, vol: 0.7 });
  }

  jump() {
    this.tone({ type: 'sine', from: 320, to: 520, dur: 0.1, vol: 0.5 });
  }

  // The farmer spotted you: a short sawtooth wail.
  alarm() {
    this.tone({ type: 'sawtooth', from: 520, to: 780, dur: 0.22, vol: 0.8 });
    this.tone({ type: 'sawtooth', from: 780, to: 520, dur: 0.22, vol: 0.8, when: 0.22 });
  }

  thud() {
    this.tone({ type: 'sine', from: 180, to: 60, dur: 0.18, vol: 0.9 });
  }

  feather() {
    this.tone({ type: 'sine', from: 900, to: 1500, dur: 0.14, vol: 0.8 });
    this.tone({ type: 'sine', from: 1200, to: 1800, dur: 0.14, vol: 0.6, when: 0.1 });
  }

  click() {
    this.tone({ type: 'sine', from: 600, to: 500, dur: 0.05, vol: 0.5 });
  }

  win() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      this.tone({ type: 'triangle', from: freq, dur: 0.22, vol: 0.8, when: i * 0.14 });
    });
  }

  caught() {
    [400, 350, 300, 200].forEach((freq, i) => {
      this.tone({ type: 'sawtooth', from: freq, dur: 0.2, vol: 0.6, when: i * 0.16 });
    });
  }
}
