/* CONDUIT INCLINOMETER â€” Complete 2D Arcade Engine (10 Levels / 20 Phases) */
(function (global) {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 580;
  const SAVE_KEY = "conduit_inclinometer_save_v1";
  const SHADOW_DELAY = 3.0; // Exact 3.0-second trailing shadow delay

  const STATES = {
    MENU: "MENU",
    LEVEL_SELECT: "LEVEL_SELECT",
    INSTRUCTIONS: "INSTRUCTIONS",
    SETTINGS: "SETTINGS",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY"
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: x1, y: y1, t: 0 };
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return { x: x1 + t * dx, y: y1 + t * dy, t };
  }

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
  }

  class ConduitGame {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");
      this.sound = new global.SoundEngine();
      this.levels = global.CONDUIT_LEVELS || [];

      this.state = STATES.MENU;
      this.returnState = STATES.MENU;
      this.globalTime = 0;
      this.lastFrameTime = performance.now();

      this.saveData = this.loadSaveData();
      this.applySettingsToAudio();

      this.keys = new Set();
      this.tiltButtonHeld = 0; // -1 left, +1 right, 0 none

      this.currentLevelIndex = 0;
      this.level = null;

      // Gameplay runtime state
      this.player = {
        x: 100,
        y: 440,
        vx: 0,
        vy: 0,
        facing: 0,
        radius: 15,
        invulnTimer: 0,
        inSafeZone: false,
        onBridgeEdge: false
      };

      this.loads = [
        { trimAngle: 0, bobAngle: 0, bobVel: 0, stability: 100, slope: 0 },
        { trimAngle: 0, bobAngle: 0, bobVel: 0, stability: 100, slope: 0 }
      ];
      this.activeLane = 0; // 0 = A, 1 = B

      this.levelTime = 0;
      this.timeRemaining = null;
      this.score = 0;
      this.balanceScoreAcc = 0;
      this.lives = 3;
      this.maxLives = 3;
      this.mistakes = 0;
      this.spawnPoint = { x: 100, y: 440 };

      // Dynamic level entities
      this.checkpoints = [];
      this.surges = [];
      this.switches = [];
      this.relays = [];
      this.rotatingRelays = [];
      this.movingPlatforms = [];
      this.stabilizeTimer = 0;

      // 3-second trailing shadow state
      this.shadowClock = 0;
      this.pathHistory = [];
      this.shadowPos = null;
      this.shadowActive = false;
      this.shadowDistance = 999;

      // Visual FX
      this.particles = [];
      this.menuParticles = this.createMenuParticles();
      this.floatingAlerts = [];
