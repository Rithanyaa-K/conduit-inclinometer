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
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.victoryFireworkTimer = 0;

      this.cacheDOM();
      this.bindEvents();
      this.refreshMenuUI();
      this.setState(STATES.MENU);

      requestAnimationFrame((t) => this.loop(t));
    }

    defaultSaveData() {
      return {
        unlockedLevel: 1,
        completed: {},
        settings: {
          sound: true,
          music: true,
          controls: "arrows", // "arrows" | "wasd"
          cores: 3
        }
      };
    }

    loadSaveData() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return this.defaultSaveData();
        const parsed = JSON.parse(raw);
        const def = this.defaultSaveData();
        return {
          unlockedLevel: clamp(parsed.unlockedLevel || 1, 1, this.levels.length || 10),
          completed: parsed.completed || {},
          settings: Object.assign({}, def.settings, parsed.settings || {})
        };
      } catch (e) {
        return this.defaultSaveData();
      }
    }

    persistSaveData() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
      } catch (e) {
        // Ignore storage quota issues gracefully
      }
    }

    applySettingsToAudio() {
      this.sound.setSoundEnabled(this.saveData.settings.sound);
      this.sound.setMusicEnabled(this.saveData.settings.music);
    }

    cacheDOM() {
      this.dom = {
        hudTop: document.getElementById("hudTop"),
        hudBottom: document.getElementById("hudBottom"),
        hudLevel: document.getElementById("hudLevel"),
        hudScore: document.getElementById("hudScore"),
        hudTimer: document.getElementById("hudTimer"),
        hudLives: document.getElementById("hudLives"),
        hudCheckpoints: document.getElementById("hudCheckpoints"),
        hudCheckpointDots: document.getElementById("hudCheckpointDots"),
        hudVoltage: document.getElementById("hudVoltage"),
        hudShadow: document.getElementById("hudShadow"),
        levelBanner: document.getElementById("levelBanner"),
        levelBannerTitle: document.getElementById("levelBannerTitle"),
        levelBannerSub: document.getElementById("levelBannerSub"),
        actionPrompt: document.getElementById("actionPrompt"),

        // Overlays
        menuOverlay: document.getElementById("menuOverlay"),
        levelSelectOverlay: document.getElementById("levelSelectOverlay"),
        instructionsOverlay: document.getElementById("instructionsOverlay"),
        settingsOverlay: document.getElementById("settingsOverlay"),
        pauseOverlay: document.getElementById("pauseOverlay"),
        winOverlay: document.getElementById("winOverlay"),
        loseOverlay: document.getElementById("loseOverlay"),
        victoryOverlay: document.getElementById("victoryOverlay"),

        // Menu buttons & tags
        playContinueTag: document.getElementById("playContinueTag"),
        unlockedCountTag: document.getElementById("unlockedCountTag"),
        btnPlayGame: document.getElementById("btnPlayGame"),
        btnLevelSelect: document.getElementById("btnLevelSelect"),
        btnInstructions: document.getElementById("btnInstructions"),
        btnMenuSound: document.getElementById("btnMenuSound"),
        btnSettings: document.getElementById("btnSettings"),

        // Modal contents
        levelGrid: document.getElementById("levelGrid"),
        pauseLevelDesc: document.getElementById("pauseLevelDesc"),
        winTitle: document.getElementById("winTitle"),
        winScoreBreakdown: document.getElementById("winScoreBreakdown"),
        loseReason: document.getElementById("loseReason"),
        loseStats: document.getElementById("loseStats"),
        victoryStats: document.getElementById("victoryStats"),

        // Settings buttons
        btnSettingSound: document.getElementById("btnSettingSound"),
        btnSettingMusic: document.getElementById("btnSettingMusic"),
        btnSettingControls: document.getElementById("btnSettingControls"),
        btnSettingLives: document.getElementById("btnSettingLives"),
        btnResetProgress: document.getElementById("btnResetProgress"),

        // HUD buttons & gauges
        btnHudSound: document.getElementById("btnHudSound"),
        btnHudRestart: document.getElementById("btnHudRestart"),
        btnHudPause: document.getElementById("btnHudPause"),
        gaugeCardA: document.getElementById("gaugeCardA"),
        gaugeTitleA: document.getElementById("gaugeTitleA"),
        bobAngleA: document.getElementById("bobAngleA"),
        bobNeedleA: document.getElementById("bobNeedleA"),
        stabFillA: document.getElementById("stabFillA"),
        stabPctA: document.getElementById("stabPctA"),
        gaugeCardB: document.getElementById("gaugeCardB"),
        bobAngleB: document.getElementById("bobAngleB"),
        bobNeedleB: document.getElementById("bobNeedleB"),
        stabFillB: document.getElementById("stabFillB"),
        stabPctB: document.getElementById("stabPctB"),
        missionCard: document.getElementById("missionCard"),
        missionTag: document.getElementById("missionTag"),
        missionText: document.getElementById("missionText"),

        trimSlider: document.getElementById("trimSlider"),
        trimValue: document.getElementById("trimValue"),
        btnTiltLeft: document.getElementById("btnTiltLeft"),
        btnTiltRight: document.getElementById("btnTiltRight"),
        btnSwitchLane: document.getElementById("btnSwitchLane"),
        btnInteractRelay: document.getElementById("btnInteractRelay"),
        btnActivateSwitch: document.getElementById("btnActivateSwitch"),
        btnCenterTrim: document.getElementById("btnCenterTrim")
      };
    }

    bindEvents() {
      const clickSound = () => this.sound.playClick();

      // Main Menu
      this.dom.btnPlayGame.addEventListener("click", () => {
        clickSound();
        const targetLvl = Math.min(this.saveData.unlockedLevel, this.levels.length);
        this.startLevel(targetLvl - 1);
      });
      this.dom.btnLevelSelect.addEventListener("click", () => {
        clickSound();
        this.renderLevelSelect();
        this.setState(STATES.LEVEL_SELECT);
      });
      this.dom.btnInstructions.addEventListener("click", () => {
        clickSound();
        this.returnState = STATES.MENU;
        this.setState(STATES.INSTRUCTIONS);
      });
      this.dom.btnMenuSound.addEventListener("click", () => {
        this.toggleSound();
        clickSound();
      });
      this.dom.btnSettings.addEventListener("click", () => {
        clickSound();
        this.refreshSettingsUI();
        this.setState(STATES.SETTINGS);
      });

      // Modal backs
      document.getElementById("btnCloseLevelSelect").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });
      document.getElementById("btnCloseInstructions").addEventListener("click", () => {
        clickSound();
        this.setState(this.returnState || STATES.MENU);
      });
      document.getElementById("btnInstructionsPlay").addEventListener("click", () => {
        clickSound();
        const targetLvl = Math.min(this.saveData.unlockedLevel, this.levels.length);
        this.startLevel(targetLvl - 1);
      });
      document.getElementById("btnCloseSettings").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });

      // Settings toggles
      this.dom.btnSettingSound.addEventListener("click", () => {
        this.toggleSound();
        this.refreshSettingsUI();
        clickSound();
      });
      this.dom.btnSettingMusic.addEventListener("click", () => {
        this.saveData.settings.music = !this.saveData.settings.music;
        this.applySettingsToAudio();
        this.persistSaveData();
        this.refreshSettingsUI();
        clickSound();
      });
      this.dom.btnSettingControls.addEventListener("click", () => {
        this.saveData.settings.controls =
          this.saveData.settings.controls === "arrows" ? "wasd" : "arrows";
        this.persistSaveData();
        this.refreshSettingsUI();
        clickSound();
      });
      this.dom.btnSettingLives.addEventListener("click", () => {
        this.saveData.settings.cores = this.saveData.settings.cores === 3 ? 1 : 3;
        this.persistSaveData();
        this.refreshSettingsUI();
        clickSound();
      });
      this.dom.btnResetProgress.addEventListener("click", () => {
        this.saveData.unlockedLevel = 1;
        this.saveData.completed = {};
        this.persistSaveData();
        this.refreshMenuUI();
        this.renderLevelSelect();
        clickSound();
      });

      // HUD Top buttons
      this.dom.btnHudSound.addEventListener("click", () => {
        this.toggleSound();
        clickSound();
      });
      this.dom.btnHudRestart.addEventListener("click", () => {
        clickSound();
        this.startLevel(this.currentLevelIndex);
      });
      this.dom.btnHudPause.addEventListener("click", () => {
        clickSound();
