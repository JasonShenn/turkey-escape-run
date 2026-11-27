// Gobble Dash — every sound is synthesized with WebAudio. No audio files, no network.
// A cheerful plucked melody loops under the run; spot/hurt/pickup effects ride on top.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.heartTimer = 0;
    // A minor-pentatonic autumn melody, 16 steps a bar, two bars a loop.
    this.melody = [
      440, 0, 523, 659, 0, 587, 523, 0,
      440, 0, 523, 659, 784, 659, 587, 523,
      392, 0, 440, 523, 0, 587, 523, 440,
      392, 330, 392, 0, 440, 0, 0, 0,
    ];
    this.bass = [110, 0, 0, 0, 165, 0, 0, 0, 110, 0, 0, 0, 196, 0, 165, 0,
      98, 0, 0, 0, 147, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0];
  }

  /** Create the context on first user gesture (browsers block audio before one). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(muted ? 0 : 0.9, this.ctx.currentTime);
    }
  }

  /** One oscillator blip: frequency slides from `from` to `to` over `dur` seconds. */
  blip({ from = 440, to = 440, dur = 0.12, type = 'square', vol = 0.2, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A short burst of filtered noise (feet, impacts, the cleaver's thud). */
  noise({ dur = 0.15, vol = 0.25, freq = 1200, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  jump() {
    this.blip({ from: 300, to: 640, dur: 0.14, type: 'square', vol: 0.12 });
  }

  land() {
    this.noise({ dur: 0.06, vol: 0.1, freq: 500 });
  }

  slide() {
    this.noise({ dur: 0.18, vol: 0.12, freq: 900 });
  }

  gobble() {
    // Gobble-gobble: two falling clucks.
    this.blip({ from: 520, to: 240, dur: 0.09, type: 'sawtooth', vol: 0.16 });
    this.blip({ from: 480, to: 220, dur: 0.1, type: 'sawtooth', vol: 0.16, when: 0.1 });
  }

  pickup() {
    this.blip({ from: 880, to: 880, dur: 0.07, type: 'triangle', vol: 0.18 });
    this.blip({ from: 1320, to: 1320, dur: 0.1, type: 'triangle', vol: 0.16, when: 0.07 });
  }

  spotted() {
    this.blip({ from: 700, to: 700, dur: 0.12, type: 'square', vol: 0.2 });
    this.blip({ from: 940, to: 940, dur: 0.16, type: 'square', vol: 0.2, when: 0.13 });
  }

  hurt() {
    this.noise({ dur: 0.22, vol: 0.3, freq: 700 });
    this.blip({ from: 220, to: 70, dur: 0.3, type: 'sawtooth', vol: 0.22 });
  }

  gasp() {
    this.blip({ from: 300, to: 900, dur: 0.12, type: 'sine', vol: 0.2 });
  }

  thud() {
    this.noise({ dur: 0.12, vol: 0.2, freq: 300 });
  }

  heartbeat() {
    this.blip({ from: 90, to: 50, dur: 0.1, type: 'sine', vol: 0.35 });
    this.blip({ from: 80, to: 45, dur: 0.1, type: 'sine', vol: 0.3, when: 0.16 });
  }

  win() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.blip({ from: f, to: f, dur: 0.22, type: 'triangle', vol: 0.2, when: i * 0.14 }));
  }

  lose() {
    [392, 330, 262, 196].forEach((f, i) =>
      this.blip({ from: f, to: f * 0.94, dur: 0.26, type: 'triangle', vol: 0.18, when: i * 0.16 }));
  }

  /** Start the plucked melody loop; call once after the first gesture. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const stepDur = 60 / 132 / 2; // eighth notes at 132 bpm
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.musicStep % 32;
      const note = this.melody[i];
      const low = this.bass[i];
      const t0 = this.ctx.currentTime;
      if (note) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        gain.gain.setValueAtTime(0.5, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + stepDur * 1.8);
        osc.connect(gain).connect(this.musicGain);
        osc.start(t0);
        osc.stop(t0 + stepDur * 2);
      }
      if (low) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = low;
        gain.gain.setValueAtTime(0.6, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + stepDur * 3);
        osc.connect(gain).connect(this.musicGain);
        osc.start(t0);
        osc.stop(t0 + stepDur * 3.2);
      }
      this.musicStep++;
    }, stepDur * 1000);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  /** Call every frame while the farmer chases: a heartbeat about twice a second. */
  updateChase(dt, chasing) {
    if (!chasing) {
      this.heartTimer = 0;
      return;
    }
    this.heartTimer -= dt;
    if (this.heartTimer <= 0) {
      this.heartbeat();
      this.heartTimer = 0.55;
    }
  }
}
