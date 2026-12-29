class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playStep(isSprinting = false) {
    this.tone(isSprinting ? 130 : 95, 0.06, 'triangle', isSprinting ? 0.05 : 0.025, 45);
  }

  playCoin() {
    this.tone(880, 0.08, 'sine', 0.08);
    setTimeout(() => this.tone(1320, 0.12, 'sine', 0.07), 55);
  }

  playPickup() {
    this.tone(523, 0.09, 'triangle', 0.08);
    setTimeout(() => this.tone(659, 0.09, 'triangle', 0.08), 70);
    setTimeout(() => this.tone(784, 0.14, 'triangle', 0.08), 140);
  }

  playDecoy() {
    this.tone(620, 0.12, 'sine', 0.07, 260);
  }

  playAlert() {
    this.tone(440, 0.14, 'sawtooth', 0.07, 660);
  }

  playHit() {
    this.tone(180, 0.2, 'sawtooth', 0.09, 55);
  }

  playVictory() {
    this.tone(523, 0.12, 'triangle', 0.09);
    setTimeout(() => this.tone(659, 0.12, 'triangle', 0.09), 110);
    setTimeout(() => this.tone(1046, 0.28, 'triangle', 0.1), 220);
  }

  playGameOver() {
    this.tone(330, 0.2, 'sawtooth', 0.07, 220);
    setTimeout(() => this.tone(196, 0.35, 'sawtooth', 0.07, 130), 180);
  }
}

export const sound = new SoundManager();
