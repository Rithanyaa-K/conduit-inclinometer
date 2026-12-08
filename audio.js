/* CONDUIT INCLINOMETER â€” Procedural Web Audio Synthesizer */
(function (global) {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.soundEnabled = true;
      this.musicEnabled = true;
      this.musicTimer = null;
      this.musicStep = 0;
      this.lastWarnTime = 0;
      this.lastShadowPing = 0;
      this.lastTiltTick = 0;
    }

    ensureContext() {
      if (!this.soundEnabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setSoundEnabled(enabled) {
      this.soundEnabled = !!enabled;
      if (!this.soundEnabled) {
        this.stopMusic();
      } else if (this.musicEnabled) {
        this.startMusic();
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = !!enabled;
      if (!this.musicEnabled) {
        this.stopMusic();
      } else if (this.soundEnabled) {
        this.startMusic();
      }
    }

    playTone(freq, duration, type = "sine", volume = 0.12, slideTo = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
