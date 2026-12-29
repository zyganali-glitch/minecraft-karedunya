/* =====================================================================
 * MİNECRAFT — Prosedürel Web Audio SFX Motoru (audio.js)
 * %100 çevrimdışı, dış ses dosyası gerektirmez.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC(); } catch { return null; }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur, type = 'square', gainVal = 0.08, slideTo = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur = 0.09, gainVal = 0.08, freq = 600) {
      const ctx = this.ensure();
      if (!ctx) return;
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    breakBlock() { this.noise(0.11, 0.12, 900); this.tone(180, 0.09, 'triangle', 0.06, 95); }
    placeBlock() { this.tone(240, 0.07, 'triangle', 0.07, 160); this.noise(0.04, 0.05, 1400); }
    step() { this.noise(0.035, 0.025, 450); }
    craft() { this.tone(440, 0.08, 'square', 0.06); setTimeout(() => this.tone(660, 0.1, 'square', 0.06), 60); }
    openBox() { this.tone(200, 0.11, 'sawtooth', 0.05, 310); }
    eat() { this.noise(0.06, 0.06, 1200); setTimeout(() => this.noise(0.06, 0.05, 950), 90); }
    hurt() { this.tone(160, 0.14, 'sawtooth', 0.09, 60); }
    hitMob() { this.tone(280, 0.07, 'square', 0.07, 120); }
    hiss() { this.noise(0.55, 0.09, 2800); }
    explode() { this.noise(0.45, 0.22, 420); this.tone(95, 0.35, 'sawtooth', 0.12, 28); }
    shoot() { this.tone(520, 0.09, 'triangle', 0.07, 190); }
    portal() { this.tone(140, 0.45, 'sawtooth', 0.07, 380); setTimeout(() => this.tone(260, 0.45, 'sine', 0.07, 110), 120); }
    beep() { this.tone(880, 0.05, 'sine', 0.04); }
    jump() { this.tone(190, 0.08, 'sine', 0.04, 320); }
  }

  MC.sound = new SoundEngine();
})(typeof window !== 'undefined' ? window : globalThis);
