/* CONDUIT INCLINOMETER — Procedural Web Audio Synthesizer */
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
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone(620, 0.06, "triangle", 0.08, 880);
    }

    playTiltTick() {
      const t = performance.now();
      if (t - this.lastTiltTick < 85) return;
      this.lastTiltTick = t;
      this.playTone(340, 0.035, "sine", 0.035, 390);
    }

    playBalanceWarn() {
      const t = performance.now();
      if (t - this.lastWarnTime < 420) return;
      this.lastWarnTime = t;
      this.playTone(760, 0.11, "sawtooth", 0.06, 540);
    }

    playTipOver() {
      this.playTone(320, 0.35, "sawtooth", 0.14, 72);
      this.playTone(190, 0.4, "square", 0.09, 55, 0.06);
    }

    playCheckpoint() {
      this.playTone(523.25, 0.12, "triangle", 0.11);
      this.playTone(659.25, 0.14, "triangle", 0.11, null, 0.08);
      this.playTone(783.99, 0.22, "sine", 0.12, null, 0.16);
    }

    playSwitch() {
      this.playTone(440, 0.09, "square", 0.09, 660);
      this.playTone(880, 0.14, "triangle", 0.09, null, 0.07);
    }

    playSurgeWarn() {
      this.playTone(940, 0.08, "sine", 0.05, 860);
    }

    playSurgeZap() {
      this.playTone(210, 0.18, "sawtooth", 0.11, 95);
      this.playTone(1180, 0.1, "square", 0.06, 320, 0.02);
    }

    playShadowPing(proximityRatio) {
      const t = performance.now();
      const interval = Math.max(240, 820 - proximityRatio * 520);
      if (t - this.lastShadowPing < interval) return;
      this.lastShadowPing = t;
      this.playTone(130 + proximityRatio * 90, 0.12, "sine", 0.06 + proximityRatio * 0.05, 95);
    }

    playLevelWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.22, "triangle", 0.12, null, idx * 0.09);
      });
    }

    playVictoryFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.28, "triangle", 0.13, null, idx * 0.11);
      });
    }

    playGameOver() {
      this.playTone(300, 0.22, "sawtooth", 0.11, 220);
      this.playTone(220, 0.28, "sawtooth", 0.11, 140, 0.2);
      this.playTone(140, 0.45, "triangle", 0.12, 70, 0.42);
    }

    startMusic() {
      if (!this.soundEnabled || !this.musicEnabled || this.musicTimer) return;
      const bassPattern = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      this.musicTimer = global.setInterval(() => {
        if (!this.soundEnabled || !this.musicEnabled) return;
        if (!this.ctx || this.ctx.state !== "running") return;
        const freq = bassPattern[this.musicStep % bassPattern.length];
        this.playTone(freq, 0.24, "sine", 0.028);
        if (this.musicStep % 4 === 0) {
          this.playTone(freq * 2, 0.14, "triangle", 0.016);
        }
        this.musicStep++;
      }, 340);
    }

    stopMusic() {
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
