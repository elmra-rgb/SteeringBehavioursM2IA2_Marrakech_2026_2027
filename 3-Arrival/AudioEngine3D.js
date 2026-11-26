// AudioEngine3D.js – Procedural Web Audio API synthesizer for UI, gameplay, and results
export class AudioEngine3D {
  constructor() {
    this.ctx = null;
    this.sfxVol = 0.8;
    this.musicVol = 0.7;
  }

  _ensureCtx() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolumes(musicPct, sfxPct) {
    this.musicVol = Math.max(0, Math.min(1, musicPct / 100));
    this.sfxVol = Math.max(0, Math.min(1, sfxPct / 100));
  }

  playTone(freq, type, duration, vol = 0.25, delay = 0) {
    this._ensureCtx();
    if (!this.ctx || this.sfxVol <= 0.01) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(vol * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playClick() {
    this.playTone(620, 'sine', 0.08, 0.2);
    this.playTone(940, 'triangle', 0.06, 0.15, 0.03);
  }

  playTransition() {
    this.playTone(220, 'sine', 0.35, 0.25);
    this.playTone(440, 'triangle', 0.4, 0.2, 0.12);
    this.playTone(880, 'sine', 0.35, 0.18, 0.26);
  }

  playCollect(combo = 1) {
    const base = 660 + combo * 90;
    this.playTone(base, 'sine', 0.14, 0.28);
    this.playTone(base * 1.5, 'triangle', 0.16, 0.22, 0.06);
  }

  playShieldUp() {
    this.playTone(523, 'sine', 0.18, 0.25);
    this.playTone(784, 'sine', 0.22, 0.25, 0.08);
    this.playTone(1046, 'sine', 0.28, 0.25, 0.16);
  }

  playHit() {
    this.playTone(140, 'sawtooth', 0.42, 0.42);
    this.playTone(65, 'triangle', 0.55, 0.45, 0.05);
  }

  playElimination() {
    this.playTone(523.25, 'triangle', 0.14, 0.3);
    this.playTone(783.99, 'triangle', 0.16, 0.3, 0.08);
    this.playTone(1046.5, 'sine', 0.28, 0.32, 0.16);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 'triangle', 0.45, 0.3, i * 0.14);
    });
  }

  playGameOver() {
    [392, 311, 261, 146].forEach((f, i) => {
      this.playTone(f, 'sawtooth', 0.48, 0.3, i * 0.18);
    });
  }
}

export default AudioEngine3D;
