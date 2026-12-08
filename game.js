/* CONDUIT INCLINOMETER — Complete 2D Arcade Engine (10 Levels / 20 Phases) */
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
        this.togglePause();
      });

      // Pause / Win / Lose / Victory overlays
      document.getElementById("btnResume").addEventListener("click", () => {
        clickSound();
        this.togglePause();
      });
      document.getElementById("btnPauseRestart").addEventListener("click", () => {
        clickSound();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById("btnPauseLevels").addEventListener("click", () => {
        clickSound();
        this.renderLevelSelect();
        this.setState(STATES.LEVEL_SELECT);
      });
      document.getElementById("btnPauseMenu").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });

      document.getElementById("btnNextLevel").addEventListener("click", () => {
        clickSound();
        if (this.currentLevelIndex + 1 < this.levels.length) {
          this.startLevel(this.currentLevelIndex + 1);
        }
      });
      document.getElementById("btnWinReplay").addEventListener("click", () => {
        clickSound();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById("btnWinMenu").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });

      document.getElementById("btnRetryLevel").addEventListener("click", () => {
        clickSound();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById("btnLoseLevels").addEventListener("click", () => {
        clickSound();
        this.renderLevelSelect();
        this.setState(STATES.LEVEL_SELECT);
      });
      document.getElementById("btnLoseMenu").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });

      document.getElementById("btnVictoryLevels").addEventListener("click", () => {
        clickSound();
        this.renderLevelSelect();
        this.setState(STATES.LEVEL_SELECT);
      });
      document.getElementById("btnVictoryMenu").addEventListener("click", () => {
        clickSound();
        this.setState(STATES.MENU);
      });

      // Bottom HUD Mouse Controls
      this.dom.gaugeCardA.addEventListener("click", () => {
        if (this.level && this.level.dualConduit) {
          this.activeLane = 0;
          this.sound.playClick();
          this.syncTrimSlider();
        }
      });
      this.dom.gaugeCardB.addEventListener("click", () => {
        if (this.level && this.level.dualConduit) {
          this.activeLane = 1;
          this.sound.playClick();
          this.syncTrimSlider();
        }
      });

      this.dom.trimSlider.addEventListener("input", (e) => {
        if (this.state !== STATES.PLAYING) return;
        const val = parseFloat(e.target.value) || 0;
        this.loads[this.activeLane].trimAngle = clamp(val, -35, 35);
        this.sound.playTiltTick();
      });

      const holdTilt = (dir) => {
        this.tiltButtonHeld = dir;
      };
      const releaseTilt = () => {
        this.tiltButtonHeld = 0;
      };
      this.dom.btnTiltLeft.addEventListener("mousedown", () => holdTilt(-1));
      this.dom.btnTiltRight.addEventListener("mousedown", () => holdTilt(1));
      this.dom.btnTiltLeft.addEventListener("touchstart", (e) => { e.preventDefault(); holdTilt(-1); });
      this.dom.btnTiltRight.addEventListener("touchstart", (e) => { e.preventDefault(); holdTilt(1); });
      window.addEventListener("mouseup", releaseTilt);
      window.addEventListener("touchend", releaseTilt);

      this.dom.btnCenterTrim.addEventListener("click", () => {
        if (this.state !== STATES.PLAYING) return;
        this.loads[this.activeLane].trimAngle = 0;
        this.syncTrimSlider();
        this.sound.playClick();
      });
      this.dom.btnSwitchLane.addEventListener("click", () => {
        if (this.state === STATES.PLAYING) this.switchActiveLane();
      });
      this.dom.btnInteractRelay.addEventListener("click", () => {
        if (this.state === STATES.PLAYING) this.handleRelayOrLaneAction();
      });
      this.dom.btnActivateSwitch.addEventListener("click", () => {
        if (this.state === STATES.PLAYING) this.activateNearbySwitch();
      });

      // Canvas click: interact with nearby switches/relays or select lane
      this.canvas.addEventListener("click", (e) => {
        if (this.state !== STATES.PLAYING) return;
        const rect = this.canvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
        const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

        for (const sw of this.switches) {
          if (dist(cx, cy, sw.x, sw.y) < 38 && dist(this.player.x, this.player.y, sw.x, sw.y) < 75) {
            this.triggerSwitch(sw);
            return;
          }
        }
        for (const rel of this.relays) {
          if (dist(cx, cy, rel.x, rel.y) < 38 && dist(this.player.x, this.player.y, rel.x, rel.y) < 75) {
            this.triggerRelay(rel);
            return;
          }
        }
      });

      // Keyboard input
      window.addEventListener("keydown", (e) => {
        const code = e.code;
        if (
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code) &&
          this.state === STATES.PLAYING
        ) {
          e.preventDefault();
        }

        if (code === "KeyP" && (this.state === STATES.PLAYING || this.state === STATES.PAUSED)) {
          this.togglePause();
          return;
        }
        if (code === "KeyR" && (this.state === STATES.PLAYING || this.state === STATES.PAUSED || this.state === STATES.GAME_OVER)) {
          this.startLevel(this.currentLevelIndex);
          return;
        }
        if (code === "KeyM") {
          this.toggleSound();
          return;
        }

        if (this.state === STATES.PLAYING) {
          if (code === "KeyE" && !e.repeat) {
            this.activateNearbySwitch();
          } else if (code === "Space" && !e.repeat) {
            this.handleRelayOrLaneAction();
          } else if ((code === "KeyQ" || code === "Tab") && !e.repeat) {
            if (code === "Tab") e.preventDefault();
            this.switchActiveLane();
          } else if (code === "Digit1" && this.level && this.level.dualConduit) {
            this.activeLane = 0;
            this.syncTrimSlider();
            this.sound.playClick();
          } else if (code === "Digit2" && this.level && this.level.dualConduit) {
            this.activeLane = 1;
            this.syncTrimSlider();
            this.sound.playClick();
          }
        }

        this.keys.add(code);
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener("blur", () => {
        this.keys.clear();
        this.tiltButtonHeld = 0;
      });
    }

    toggleSound() {
      this.saveData.settings.sound = !this.saveData.settings.sound;
      this.applySettingsToAudio();
      this.persistSaveData();
      this.refreshMenuUI();
      this.updateSoundButtons();
    }

    updateSoundButtons() {
      const on = this.saveData.settings.sound;
      this.dom.btnMenuSound.querySelector("span").textContent = on ? "🔊 SOUND: ON" : "🔇 SOUND: OFF";
      this.dom.btnHudSound.textContent = on ? "🔊 SOUND" : "🔇 MUTED";
    }

    refreshMenuUI() {
      const unlocked = Math.min(this.saveData.unlockedLevel, this.levels.length);
      this.dom.playContinueTag.textContent = `LVL ${unlocked}`;
      this.dom.unlockedCountTag.textContent = `${unlocked} / ${this.levels.length}`;
      this.updateSoundButtons();
    }

    refreshSettingsUI() {
      const s = this.saveData.settings;
      this.dom.btnSettingSound.textContent = s.sound ? "ON" : "OFF";
      this.dom.btnSettingSound.classList.toggle("off", !s.sound);
      this.dom.btnSettingMusic.textContent = s.music ? "ON" : "OFF";
      this.dom.btnSettingMusic.classList.toggle("off", !s.music);
      this.dom.btnSettingControls.textContent =
        s.controls === "arrows" ? "ARROWS MOVE / A-D TILT" : "WASD MOVE / ARROWS TILT";
      this.dom.btnSettingLives.textContent = s.cores === 3 ? "3 CORES" : "1 CORE";
    }

    renderLevelSelect() {
      this.dom.levelGrid.innerHTML = "";
      this.levels.forEach((lvl, idx) => {
        const isUnlocked = lvl.id <= this.saveData.unlockedLevel;
        const record = this.saveData.completed[lvl.id];

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        if (!isUnlocked) card.classList.add("locked");
        if (record) card.classList.add("completed");

        const badgeClass = record ? "done" : isUnlocked ? "" : "locked";
        const badgeText = record ? "✓ CLEARED" : isUnlocked ? "READY" : "🔒 LOCKED";
        const bestText = record ? `BEST: ${record.bestScore} pts` : "NO RECORD";

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">LEVEL ${String(lvl.id).padStart(2, "0")}</span>
            <span class="level-badge ${badgeClass}">${badgeText}</span>
          </div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-desc">${lvl.subtitle}</div>
          <div class="level-meta">
            <span>${lvl.mechanics.join(" • ")}</span>
            <span>${bestText}</span>
          </div>
        `;

        if (isUnlocked) {
          card.addEventListener("click", () => {
            this.sound.playClick();
            this.startLevel(idx);
          });
        }
        this.dom.levelGrid.appendChild(card);
      });
    }

    setState(newState) {
      this.state = newState;

      // Hide all overlays first
      const overlays = [
        this.dom.menuOverlay,
        this.dom.levelSelectOverlay,
        this.dom.instructionsOverlay,
        this.dom.settingsOverlay,
        this.dom.pauseOverlay,
        this.dom.winOverlay,
        this.dom.loseOverlay,
        this.dom.victoryOverlay
      ];
      overlays.forEach((el) => el.classList.add("hidden"));

      const inGameplay = [
        STATES.PLAYING,
        STATES.PAUSED,
        STATES.LEVEL_COMPLETE,
        STATES.GAME_OVER,
        STATES.VICTORY
      ].includes(newState);

      this.dom.hudTop.classList.toggle("hidden", !inGameplay);
      this.dom.hudBottom.classList.toggle("hidden", !inGameplay);
      this.dom.levelBanner.classList.toggle("hidden", newState !== STATES.PLAYING);

      if (newState !== STATES.PLAYING) {
        this.dom.actionPrompt.classList.add("hidden");
      }

      switch (newState) {
        case STATES.MENU:
          this.refreshMenuUI();
          this.dom.menuOverlay.classList.remove("hidden");
          break;
        case STATES.LEVEL_SELECT:
          this.dom.levelSelectOverlay.classList.remove("hidden");
          break;
        case STATES.INSTRUCTIONS:
          this.dom.instructionsOverlay.classList.remove("hidden");
          break;
        case STATES.SETTINGS:
          this.dom.settingsOverlay.classList.remove("hidden");
          break;
        case STATES.PAUSED:
          this.dom.pauseLevelDesc.textContent = this.level
            ? `Level ${this.level.id}: ${this.level.name}`
            : "";
          this.dom.pauseOverlay.classList.remove("hidden");
          break;
        case STATES.LEVEL_COMPLETE:
          this.dom.winOverlay.classList.remove("hidden");
          break;
        case STATES.GAME_OVER:
          this.dom.loseOverlay.classList.remove("hidden");
          break;
        case STATES.VICTORY:
          this.dom.victoryOverlay.classList.remove("hidden");
          break;
      }
    }

    togglePause() {
      if (this.state === STATES.PLAYING) {
        this.setState(STATES.PAUSED);
      } else if (this.state === STATES.PAUSED) {
        this.setState(STATES.PLAYING);
      }
    }

    startLevel(index) {
      this.currentLevelIndex = clamp(index, 0, this.levels.length - 1);
      const template = this.levels[this.currentLevelIndex];
      this.level = template;

      this.sound.ensureContext();
      if (this.saveData.settings.sound && this.saveData.settings.music) {
        this.sound.startMusic();
      }

      this.maxLives = this.saveData.settings.cores || 3;
      this.lives = this.maxLives;
      this.mistakes = 0;
      this.score = 0;
      this.balanceScoreAcc = 0;
      this.levelTime = 0;
      this.timeRemaining = template.timeLimit;
      this.stabilizeTimer = 0;

      this.spawnPoint = { x: template.start.x, y: template.start.y };
      this.player.x = template.start.x;
      this.player.y = template.start.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.facing = 0;
      this.player.invulnTimer = 1.0;
      this.player.inSafeZone = false;
      this.player.onBridgeEdge = false;

      this.activeLane = 0;
      this.loads = [
        { trimAngle: 0, bobAngle: 0, bobVel: 0, stability: 100, slope: 0 },
        { trimAngle: 0, bobAngle: 0, bobVel: 0, stability: 100, slope: 0 }
      ];

      this.checkpoints = template.checkpoints.map((cp, idx) => ({
        ...cp,
        index: idx,
        reached: false,
        phase: idx * 1.1
      }));

      this.surges = template.surges.map((s) => ({
        ...s,
        state: "SAFE", // SAFE | WARN | ACTIVE | SUPPRESSED
        suppressedTimer: 0,
        lastWarnBeep: -1
      }));

      this.switches = template.switches.map((sw) => ({
        ...sw,
        cooldown: 0,
        activeTimer: 0
      }));

      this.relays = template.relays.map((rel) => ({
        ...rel,
        cooldown: 0,
        activeTimer: 0
      }));

      this.rotatingRelays = template.rotatingRelays.map((rr) => ({
        ...rr,
        angle: rr.phase || 0,
        currentSlope: 0,
        lockedTimer: 0
      }));

      this.movingPlatforms = template.movingPlatforms.map((mp, idx) => ({
        ...mp,
        x: mp.x1,
        y: mp.y1,
        prevX: mp.x1,
        prevY: mp.y1,
        t: idx * 0.7
      }));

      // Reset 3-second trailing shadow cleanly
      this.resetShadowTracking();

      this.particles = [];
      this.floatingAlerts = [];
      this.shakeTimer = 0;

      // Configure Dual Conduit HUD visibility
      const isDual = !!template.dualConduit;
      this.dom.gaugeCardB.classList.toggle("hidden", !isDual);
      this.dom.missionCard.classList.toggle("hidden", isDual);
      this.dom.btnSwitchLane.classList.toggle("hidden", !isDual);
      this.dom.gaugeTitleA.textContent = isDual ? "INCLINOMETER A (CYAN)" : "INCLINOMETER";
      this.dom.missionTag.textContent = template.mechanics[0].toUpperCase();
      this.dom.missionText.textContent = template.hint;

      this.dom.levelBannerTitle.textContent = `LVL ${template.id}: ${template.name.toUpperCase()}`;
      this.dom.levelBannerSub.textContent = template.hint;

      this.syncTrimSlider();
      this.buildCheckpointDots();
      this.updateHUD();
      this.setState(STATES.PLAYING);
    }

    resetShadowTracking() {
      this.shadowClock = 0;
      this.pathHistory = [{ t: 0, x: this.player.x, y: this.player.y }];
      this.shadowPos = null;
      this.shadowActive = false;
      this.shadowDistance = 999;
    }

    buildCheckpointDots() {
      this.dom.hudCheckpointDots.innerHTML = "";
      this.checkpoints.forEach(() => {
        const dot = document.createElement("span");
        dot.className = "cp-dot";
        this.dom.hudCheckpointDots.appendChild(dot);
      });
    }

    syncTrimSlider() {
      const val = Math.round(this.loads[this.activeLane].trimAngle);
      this.dom.trimSlider.value = String(val);
      this.dom.trimValue.textContent = `${val > 0 ? "+" : ""}${val}°`;
      this.dom.gaugeCardA.classList.toggle("active-lane", this.activeLane === 0);
      this.dom.gaugeCardB.classList.toggle("active-lane", this.activeLane === 1);
    }

    switchActiveLane() {
      if (!this.level || !this.level.dualConduit) return;
      this.activeLane = this.activeLane === 0 ? 1 : 0;
      this.sound.playClick();
      this.syncTrimSlider();
      this.spawnAlert(
        this.player.x,
        this.player.y - 28,
        this.activeLane === 0 ? "LANE A ACTIVE" : "LANE B ACTIVE",
        this.activeLane === 0 ? "#00f0ff" : "#ffb703"
      );
    }

    handleRelayOrLaneAction() {
      // If near an interactive relay mechanism, trigger it; otherwise in Dual Conduit switch lane!
      for (const rel of this.relays) {
        if (dist(this.player.x, this.player.y, rel.x, rel.y) <= rel.radius + 32) {
          this.triggerRelay(rel);
          return;
        }
      }
      if (this.level && this.level.dualConduit) {
        this.switchActiveLane();
      }
    }

    activateNearbySwitch() {
      for (const sw of this.switches) {
        if (dist(this.player.x, this.player.y, sw.x, sw.y) <= sw.radius + 34) {
          this.triggerSwitch(sw);
          return;
        }
      }
    }

    triggerSwitch(sw) {
      if (sw.cooldown > 0) return;
      sw.cooldown = sw.duration + 1.5;
      sw.activeTimer = sw.duration;
      this.sound.playSwitch();
      this.score += 150;

      if (sw.targetSurgeId) {
        const surge = this.surges.find((s) => s.id === sw.targetSurgeId);
        if (surge) {
          surge.suppressedTimer = sw.duration;
          this.spawnAlert(sw.x, sw.y - 22, "SURGE SUPPRESSED!", "#00f59b");
        }
      }
      if (sw.targetRelayId) {
        const rr = this.rotatingRelays.find((r) => r.id === sw.targetRelayId);
        if (rr) {
          rr.lockedTimer = sw.duration;
          this.spawnAlert(sw.x, sw.y - 22, "ROTATION LOCKED!", "#00f59b");
        }
      }
      this.emitBurst(sw.x, sw.y, "#00f59b", 16);
    }

    triggerRelay(rel) {
      if (rel.cooldown > 0) return;
      rel.cooldown = rel.duration + 2.0;
      rel.activeTimer = rel.duration;
      this.stabilizeTimer = Math.max(this.stabilizeTimer, rel.duration);
      this.sound.playSwitch();
      this.score += 150;
      this.spawnAlert(rel.x, rel.y - 24, "TRACK STABILIZED!", "#00f0ff");
      this.emitBurst(rel.x, rel.y, "#00f0ff", 18);
    }

    createMenuParticles() {
      const arr = [];
      for (let i = 0; i < 42; i++) {
        arr.push({
          x: Math.random() * CANVAS_W,
          y: Math.random() * CANVAS_H,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 32,
          r: 1.5 + Math.random() * 2.5,
          color: i % 3 === 0 ? "#ffb703" : i % 4 === 0 ? "#b565ff" : "#00f0ff"
        });
      }
      return arr;
    }

    spawnAlert(x, y, text, color = "#ffffff") {
      this.floatingAlerts.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
    }

    emitBurst(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          size: 2 + Math.random() * 3,
          color
        });
      }
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.globalTime += dt;

      if (this.state === STATES.PLAYING) {
        this.updatePlaying(dt);
      } else {
        this.updateBackgroundFX(dt);
      }

      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }

    updateBackgroundFX(dt) {
      for (const p of this.menuParticles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 0) p.x += CANVAS_W;
        if (p.x > CANVAS_W) p.x -= CANVAS_W;
        if (p.y < 0) p.y += CANVAS_H;
        if (p.y > CANVAS_H) p.y -= CANVAS_H;
      }

      if (this.state === STATES.VICTORY) {
        this.victoryFireworkTimer -= dt;
        if (this.victoryFireworkTimer <= 0) {
          this.victoryFireworkTimer = 0.42;
          const colors = ["#00f0ff", "#ffb703", "#00f59b", "#b565ff"];
          const fx = 120 + Math.random() * (CANVAS_W - 240);
          const fy = 80 + Math.random() * (CANVAS_H - 220);
          this.emitBurst(fx, fy, colors[Math.floor(Math.random() * colors.length)], 22);
        }
      }
      this.updateParticles(dt);
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingAlerts.length - 1; i >= 0; i--) {
        const a = this.floatingAlerts[i];
        a.y -= 28 * dt;
        a.life -= dt;
        if (a.life <= 0) this.floatingAlerts.splice(i, 1);
      }
    }

    updatePlaying(dt) {
      this.levelTime += dt;
      if (this.timeRemaining !== null) {
        this.timeRemaining -= dt;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          this.triggerGameOver("Substation relay timer expired before route completion.");
          return;
        }
      }

      if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
      if (this.stabilizeTimer > 0) this.stabilizeTimer = Math.max(0, this.stabilizeTimer - dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

      // Update dynamic entities
      this.updateDynamicEntities(dt);

      // Handle movement & containment
      this.updatePlayerMovement(dt);

      // Handle inclinometer trim & plumb-bob physics
      this.updateBalancePhysics(dt);

      // Update surges & check shock collision
      this.updateSurges(dt);

      // Update 3-second trailing shadow
      this.updateShadow(dt);

      // Check checkpoints & exit relay
      this.updateObjectives(dt);

      // Update particles & HUD
      this.updateParticles(dt);
      this.updateHUD();
    }

    updateDynamicEntities(dt) {
      // Moving Checkpoints
      for (const cp of this.checkpoints) {
        if (cp.moving && !cp.reached) {
          cp.phase += dt * (cp.speed || 0.9);
          const alpha = (Math.sin(cp.phase) + 1) * 0.5;
          cp.x = cp.x1 + (cp.x2 - cp.x1) * alpha;
          cp.y = cp.y1 + (cp.y2 - cp.y1) * alpha;
        }
      }

      // Rotating Relays
      for (const rr of this.rotatingRelays) {
        if (rr.lockedTimer > 0) {
          rr.lockedTimer = Math.max(0, rr.lockedTimer - dt);
          rr.currentSlope += (0 - rr.currentSlope) * 6 * dt;
        } else {
          rr.angle += dt * rr.speed;
          rr.currentSlope = Math.sin(rr.angle) * rr.maxSlope;
        }
      }

      // Moving Relay Platforms
      for (const mp of this.movingPlatforms) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        mp.t += dt * mp.speed;
        const alpha = (Math.sin(mp.t) + 1) * 0.5;
        mp.x = mp.x1 + (mp.x2 - mp.x1) * alpha;
        mp.y = mp.y1 + (mp.y2 - mp.y1) * alpha;
      }

      // Switches & Relays cooldowns
      for (const sw of this.switches) {
        if (sw.cooldown > 0) sw.cooldown = Math.max(0, sw.cooldown - dt);
        if (sw.activeTimer > 0) sw.activeTimer = Math.max(0, sw.activeTimer - dt);
      }
      for (const rel of this.relays) {
        if (rel.cooldown > 0) rel.cooldown = Math.max(0, rel.cooldown - dt);
        if (rel.activeTimer > 0) rel.activeTimer = Math.max(0, rel.activeTimer - dt);
      }
    }

    updatePlayerMovement(dt) {
      const wasdMove = this.saveData.settings.controls === "wasd";
      let mx = 0;
      let my = 0;

      if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) my -= 1;
      if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) my += 1;
      if (this.keys.has("ArrowLeft") || (wasdMove && this.keys.has("KeyA"))) mx -= 1;
      if (this.keys.has("ArrowRight") || (wasdMove && this.keys.has("KeyD"))) mx += 1;

      if (mx !== 0 && my !== 0) {
        const inv = 1 / Math.SQRT2;
        mx *= inv;
        my *= inv;
      }

      const speed = this.level.baseSpeed;
      const targetVx = mx * speed;
      const targetVy = my * speed;
      const accel = 14;
      this.player.vx += (targetVx - this.player.vx) * Math.min(1, accel * dt);
      this.player.vy += (targetVy - this.player.vy) * Math.min(1, accel * dt);

      // Carry player along if standing on a moving platform
      for (const mp of this.movingPlatforms) {
        if (
          Math.abs(this.player.x - mp.x) <= mp.w * 0.52 &&
          Math.abs(this.player.y - mp.y) <= mp.h * 0.52
        ) {
          this.player.x += mp.x - mp.prevX;
          this.player.y += mp.y - mp.prevY;
          break;
        }
      }

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      if (Math.hypot(this.player.vx, this.player.vy) > 15) {
        this.player.facing = Math.atan2(this.player.vy, this.player.vx);
      }

      // Constrain player to walkable track union
      const trackInfo = this.projectToWalkableTrack(this.player.x, this.player.y);
      this.player.x = clamp(trackInfo.x, 30, CANVAS_W - 30);
      this.player.y = clamp(trackInfo.y, 30, CANVAS_H - 30);
      this.player.onBridgeEdge = trackInfo.onBridgeEdge;

      // Safe zone check
      this.player.inSafeZone = false;
      for (const sz of this.level.safeZones) {
        if (dist(this.player.x, this.player.y, sz.x, sz.y) <= sz.radius - 4) {
          this.player.inSafeZone = true;
          break;
        }
      }
    }

    projectToWalkableTrack(px, py) {
      let bestDist = Infinity;
      let bestX = px;
      let bestY = py;
      let onBridgeEdge = false;
      let slopeA = 0;
      let slopeB = 0;

      const considerPoint = (cx, cy, allowedRadius, sA, sB, isBridge = false) => {
        const d = dist(px, py, cx, cy);
        const overflow = d - allowedRadius;
        if (overflow <= 0) {
          if (d < bestDist || bestDist > 0) {
            bestDist = Math.min(0, overflow);
            bestX = px;
            bestY = py;
            slopeA = sA;
            slopeB = sB;
            onBridgeEdge = isBridge && overflow > -5;
          }
        } else if (overflow < bestDist) {
          bestDist = overflow;
          const ratio = allowedRadius / (d || 1);
          bestX = cx + (px - cx) * ratio;
          bestY = cy + (py - cy) * ratio;
          slopeA = sA;
          slopeB = sB;
          onBridgeEdge = isBridge;
        }
      };

      for (const seg of this.level.segments) {
        const cp = closestPointOnSegment(px, py, seg.x1, seg.y1, seg.x2, seg.y2);
        const halfW = seg.width * 0.5 - 8;
        const sA = seg.slopeDeg || 0;
        const sB = seg.slopeDegB !== undefined ? seg.slopeDegB : -sA * 0.8;
        considerPoint(cp.x, cp.y, halfW, sA, sB, seg.type === "bridge");
      }

      for (const sz of this.level.safeZones) {
        considerPoint(sz.x, sz.y, sz.radius - 6, 0, 0, false);
      }

      for (const rr of this.rotatingRelays) {
        considerPoint(rr.x, rr.y, rr.radius - 8, rr.currentSlope, -rr.currentSlope * 0.85, false);
      }

      for (const mp of this.movingPlatforms) {
        const halfW = mp.w * 0.5 - 6;
        const halfH = mp.h * 0.5 - 6;
        const clampedX = clamp(px, mp.x - halfW, mp.x + halfW);
        const clampedY = clamp(py, mp.y - halfH, mp.y + halfH);
        const d = dist(px, py, clampedX, clampedY);
        const sA = mp.slopeDeg || 0;
        const sB = mp.slopeDegB !== undefined ? mp.slopeDegB : -sA;
        if (d <= 0 && bestDist > 0) {
          bestDist = 0;
          bestX = px;
          bestY = py;
          slopeA = sA;
          slopeB = sB;
          onBridgeEdge = false;
        } else if (d < bestDist) {
          bestDist = d;
          bestX = clampedX;
          bestY = clampedY;
          slopeA = sA;
          slopeB = sB;
          onBridgeEdge = false;
        }
      }

      this.loads[0].slope = slopeA;
      this.loads[1].slope = slopeB;

      return { x: bestX, y: bestY, onBridgeEdge };
    }

    updateBalancePhysics(dt) {
      const wasdMove = this.saveData.settings.controls === "wasd";
      let tiltDir = this.tiltButtonHeld;

      if (!wasdMove) {
        if (this.keys.has("KeyA")) tiltDir -= 1;
        if (this.keys.has("KeyD")) tiltDir += 1;
      } else {
        if (this.keys.has("ArrowLeft")) tiltDir -= 1;
        if (this.keys.has("ArrowRight")) tiltDir += 1;
      }
      tiltDir = clamp(tiltDir, -1, 1);

      const activeLoad = this.loads[this.activeLane];
      if (tiltDir !== 0) {
        activeLoad.trimAngle = clamp(activeLoad.trimAngle + tiltDir * 52 * dt, -35, 35);
        this.sound.playTiltTick();
        this.syncTrimSlider();
      }

      const laneCount = this.level.dualConduit ? 2 : 1;
      const inertia = clamp(this.player.vx * 0.022 + this.player.vy * 0.015, -5.5, 5.5);
      const bridgeJitter = this.player.onBridgeEdge ? Math.sin(this.globalTime * 22) * 3.5 : 0;

      let bothSafe = true;
      for (let i = 0; i < laneCount; i++) {
        const load = this.loads[i];
        let effectiveSlope = load.slope;
        if (this.stabilizeTimer > 0) effectiveSlope *= 0.15;
        if (this.player.inSafeZone) effectiveSlope *= 0.25;

        // Slight assistance on inactive dual lane so single-player alternating feels fair
        const slopeFactor = i === this.activeLane ? 1.0 : 0.72;
        const targetBob = effectiveSlope * slopeFactor + inertia + bridgeJitter - load.trimAngle;

        load.bobVel += (targetBob - load.bobAngle) * 14 * dt;
        load.bobVel *= Math.exp(-5.6 * dt);
        load.bobAngle += load.bobVel * dt;

        const absBob = Math.abs(load.bobAngle);
        if (absBob <= 22) {
          load.stability = Math.min(100, load.stability + 26 * dt);
        } else if (absBob <= 36) {
          bothSafe = false;
          if (absBob > 28) {
            load.stability = Math.max(0, load.stability - 7 * dt);
          }
          this.sound.playBalanceWarn();
        } else {
          bothSafe = false;
          load.stability = Math.max(0, load.stability - 54 * dt);
          this.sound.playBalanceWarn();
        }

        if (absBob >= 47 || load.stability <= 0) {
          this.handleHazardHit(`Load ${i === 0 ? "A" : "B"} tipped past the safety threshold!`);
          return;
        }
      }

      // Reward steady balance while moving
      if (bothSafe && Math.hypot(this.player.vx, this.player.vy) > 35) {
        this.balanceScoreAcc += 28 * dt;
        if (this.balanceScoreAcc >= 1) {
          const pts = Math.floor(this.balanceScoreAcc);
          this.score += pts;
          this.balanceScoreAcc -= pts;
        }
      }
    }

    updateSurges(dt) {
      for (const s of this.surges) {
        if (s.suppressedTimer > 0) {
          s.suppressedTimer = Math.max(0, s.suppressedTimer - dt);
          s.state = "SUPPRESSED";
          continue;
        }

        const t = (this.levelTime + (s.offset || 0)) % s.cycle;
        const safeDur = Math.max(0.5, s.cycle - s.warn - s.active);
        if (t < safeDur) {
          s.state = "SAFE";
        } else if (t < safeDur + s.warn) {
          if (s.state !== "WARN") {
            this.sound.playSurgeWarn();
          }
          s.state = "WARN";
        } else {
          if (s.state !== "ACTIVE") {
            this.sound.playSurgeZap();
          }
          s.state = "ACTIVE";
        }

        if (s.state === "ACTIVE" && this.player.invulnTimer <= 0 && !this.player.inSafeZone) {
          if (
            this.player.x + 10 > s.x &&
            this.player.x - 10 < s.x + s.w &&
            this.player.y + 10 > s.y &&
            this.player.y - 10 < s.y + s.h
          ) {
            this.handleHazardHit("Struck by an active high-voltage surge!");
            return;
          }
        }
      }
    }

    updateShadow(dt) {
      if (!this.level.shadowEnabled) {
        this.shadowActive = false;
        this.shadowPos = null;
        return;
      }

      this.shadowClock += dt;
      this.pathHistory.push({
        t: this.shadowClock,
        x: this.player.x,
        y: this.player.y
      });

      if (this.shadowClock < SHADOW_DELAY) {
        this.shadowActive = false;
        this.shadowPos = { x: this.spawnPoint.x, y: this.spawnPoint.y };
        this.shadowDistance = dist(this.player.x, this.player.y, this.spawnPoint.x, this.spawnPoint.y);
        return;
      }

      this.shadowActive = true;
      const targetTime = this.shadowClock - SHADOW_DELAY;

      // Trim outdated samples older than targetTime - 0.5s
      while (this.pathHistory.length > 2 && this.pathHistory[1].t <= targetTime) {
        this.pathHistory.shift();
      }

      let sx = this.pathHistory[0].x;
      let sy = this.pathHistory[0].y;
      if (this.pathHistory.length >= 2) {
        const p0 = this.pathHistory[0];
        const p1 = this.pathHistory[1];
        const span = Math.max(0.0001, p1.t - p0.t);
        const alpha = clamp((targetTime - p0.t) / span, 0, 1);
        sx = p0.x + (p1.x - p0.x) * alpha;
        sy = p0.y + (p1.y - p0.y) * alpha;
      }

      this.shadowPos = { x: sx, y: sy };
      this.shadowDistance = dist(this.player.x, this.player.y, sx, sy);

      if (this.shadowDistance < 130 && !this.player.inSafeZone) {
        this.sound.playShadowPing(clamp(1 - this.shadowDistance / 130, 0, 1));
      }

      if (
        this.shadowDistance < 21 &&
        !this.player.inSafeZone &&
        this.player.invulnTimer <= 0
      ) {
        this.handleHazardHit("Caught by the 3-second trailing shadow hazard!");
      }
    }

    updateObjectives(dt) {
      // Checkpoints
      for (const cp of this.checkpoints) {
        if (!cp.reached && dist(this.player.x, this.player.y, cp.x, cp.y) <= cp.radius + 14) {
          const balancedA = Math.abs(this.loads[0].bobAngle) <= 34;
          const balancedB = !this.level.dualConduit || Math.abs(this.loads[1].bobAngle) <= 34;
          if (balancedA && balancedB) {
            cp.reached = true;
            this.spawnPoint = { x: cp.x, y: cp.y };
            this.score += 250;
            this.sound.playCheckpoint();
            this.emitBurst(cp.x, cp.y, "#00f59b", 20);
            this.spawnAlert(cp.x, cp.y - 26, "CHECKPOINT +250", "#00f59b");
          } else {
            this.spawnAlert(cp.x, cp.y - 26, "BALANCE TO LOCK CP!", "#ffb703");
          }
        }
      }

      // Contextual action prompt
      let promptText = "";
      for (const sw of this.switches) {
        if (sw.cooldown <= 0 && dist(this.player.x, this.player.y, sw.x, sw.y) <= sw.radius + 34) {
          promptText = `[E] ${sw.label}`;
          break;
        }
      }
      if (!promptText) {
        for (const rel of this.relays) {
          if (rel.cooldown <= 0 && dist(this.player.x, this.player.y, rel.x, rel.y) <= rel.radius + 32) {
            promptText = `[SPACE] ${rel.label}`;
            break;
          }
        }
      }
      this.dom.actionPrompt.textContent = promptText;
      this.dom.actionPrompt.classList.toggle("hidden", !promptText);
      this.dom.btnActivateSwitch.classList.toggle("ready", promptText.startsWith("[E]"));
      this.dom.btnInteractRelay.classList.toggle("ready", promptText.startsWith("[SPACE]"));

      // Exit Relay check
      const exit = this.level.exit;
      if (dist(this.player.x, this.player.y, exit.x, exit.y) <= 34) {
        const allCp = this.checkpoints.every((c) => c.reached);
        if (allCp) {
          this.completeLevel();
        } else {
          const doneCount = this.checkpoints.filter((c) => c.reached).length;
          if (this.floatingAlerts.length === 0) {
            this.spawnAlert(
              exit.x - 40,
              exit.y - 26,
              `CHECKPOINTS ${doneCount}/${this.checkpoints.length} REQUIRED`,
              "#ffb703"
            );
          }
        }
      }
    }

    handleHazardHit(reason) {
      this.lives -= 1;
      this.mistakes += 1;
      this.shakeTimer = 0.35;
      this.shakeIntensity = 7;
      this.sound.playTipOver();
      this.emitBurst(this.player.x, this.player.y, "#ff3366", 26);

      if (this.lives <= 0) {
        this.triggerGameOver(reason);
        return;
      }

      // Respawn at last reached checkpoint with recovery grace
      this.player.x = this.spawnPoint.x;
      this.player.y = this.spawnPoint.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invulnTimer = 2.0;
      this.loads.forEach((l) => {
        l.trimAngle = 0;
        l.bobAngle = 0;
        l.bobVel = 0;
        l.stability = 100;
      });
      this.syncTrimSlider();
      this.resetShadowTracking();
      this.spawnAlert(this.player.x, this.player.y - 28, `${reason.split(" ")[0]}! -1 CORE`, "#ff3366");
      this.updateHUD();
    }

    completeLevel() {
      const timeBonus = Math.max(0, Math.round((this.level.parTime * 1.6 - this.levelTime) * 18));
      const stabilityBonus = Math.round(
        ((this.loads[0].stability + (this.level.dualConduit ? this.loads[1].stability : 100)) / 2) * 5
      );
      const coreBonus = this.lives * 200;
      const totalScore = this.score + timeBonus + stabilityBonus + coreBonus;

      // Save progress
      const prev = this.saveData.completed[this.level.id];
      const bestScore = prev ? Math.max(prev.bestScore, totalScore) : totalScore;
      const bestTime = prev ? Math.min(prev.bestTime, this.levelTime) : this.levelTime;
      this.saveData.completed[this.level.id] = { bestScore, bestTime };
      if (this.level.id >= this.saveData.unlockedLevel && this.level.id < this.levels.length) {
        this.saveData.unlockedLevel = this.level.id + 1;
      }
      this.persistSaveData();

      if (this.level.id === this.levels.length) {
        // Final Level 10 Victory Animation!
        this.sound.playVictoryFanfare();
        const totalBest = Object.values(this.saveData.completed).reduce((acc, r) => acc + r.bestScore, 0);
        this.dom.victoryStats.innerHTML = `
          <div class="score-row"><span>Master Level Score</span><span>${totalScore} pts</span></div>
          <div class="score-row"><span>Completion Time</span><span>${formatTime(this.levelTime)}</span></div>
          <div class="score-row"><span>Cores Remaining</span><span>${this.lives} / ${this.maxLives}</span></div>
          <div class="score-row total"><span>CUMULATIVE GRID SCORE</span><span>${totalBest} pts</span></div>
        `;
        this.setState(STATES.VICTORY);
        return;
      }

      this.sound.playLevelWin();
      this.dom.winTitle.textContent = `LEVEL ${this.level.id} COMPLETE!`;
      this.dom.winScoreBreakdown.innerHTML = `
        <div class="score-row"><span>Navigation & Balance</span><span>+${this.score}</span></div>
        <div class="score-row"><span>Time Efficiency Bonus</span><span>+${timeBonus}</span></div>
        <div class="score-row"><span>Stability Bonus</span><span>+${stabilityBonus}</span></div>
        <div class="score-row"><span>Core Integrity (${this.lives}x)</span><span>+${coreBonus}</span></div>
        <div class="score-row total"><span>TOTAL LEVEL SCORE</span><span>${totalScore} pts</span></div>
      `;
      this.setState(STATES.LEVEL_COMPLETE);
    }

    triggerGameOver(reason) {
      this.sound.playGameOver();
      this.dom.loseReason.textContent = reason;
      const cpDone = this.checkpoints.filter((c) => c.reached).length;
      this.dom.loseStats.innerHTML = `
        <div class="score-row"><span>Level</span><span>${this.level.id} — ${this.level.name}</span></div>
        <div class="score-row"><span>Checkpoints</span><span>${cpDone} / ${this.checkpoints.length}</span></div>
        <div class="score-row"><span>Time Elapsed</span><span>${formatTime(this.levelTime)}</span></div>
        <div class="score-row total"><span>SCORE</span><span>${this.score} pts</span></div>
      `;
      this.setState(STATES.GAME_OVER);
    }

    updateHUD() {
      if (!this.level) return;

      this.dom.hudLevel.textContent = `${String(this.level.id).padStart(2, "0")} / ${this.levels.length}`;
      this.dom.hudScore.textContent = String(this.score).padStart(5, "0");
      this.dom.hudTimer.textContent =
        this.timeRemaining !== null ? formatTime(this.timeRemaining) : formatTime(this.levelTime);

      // Cores / Lives pips
      let pipsHtml = "";
      for (let i = 0; i < this.maxLives; i++) {
        pipsHtml += `<span class="core-pip ${i >= this.lives ? "lost" : ""}"></span>`;
      }
      this.dom.hudLives.innerHTML = pipsHtml;

      // Checkpoints
      const doneCp = this.checkpoints.filter((c) => c.reached).length;
      this.dom.hudCheckpoints.textContent = `${doneCp} / ${this.checkpoints.length}`;
      const dots = this.dom.hudCheckpointDots.children;
      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("done", this.checkpoints[i].reached);
      }

      // Voltage status pill
      let vState = "NOMINAL";
      let vClass = "status-safe";
      if (this.surges.length === 0) {
        vState = "NONE";
        vClass = "status-off";
      } else if (this.surges.some((s) => s.state === "ACTIVE")) {
        vState = "ARCING!";
        vClass = "status-danger";
      } else if (this.surges.some((s) => s.state === "WARN")) {
        vState = "WARNING";
        vClass = "status-warn";
      } else if (this.surges.every((s) => s.state === "SUPPRESSED")) {
        vState = "SUPPRESSED";
        vClass = "status-safe";
      }
      this.dom.hudVoltage.textContent = vState;
      this.dom.hudVoltage.className = `status-pill ${vClass}`;

      // Shadow status pill
      if (!this.level.shadowEnabled) {
        this.dom.hudShadow.textContent = "INACTIVE";
        this.dom.hudShadow.className = "status-pill status-off";
      } else if (!this.shadowActive) {
        const rem = Math.max(0, SHADOW_DELAY - this.shadowClock).toFixed(1);
        this.dom.hudShadow.textContent = `SPAWN ${rem}s`;
        this.dom.hudShadow.className = "status-pill status-shadow";
      } else if (this.player.inSafeZone) {
        this.dom.hudShadow.textContent = "SHIELDED";
        this.dom.hudShadow.className = "status-pill status-safe";
      } else if (this.shadowDistance < 95) {
        this.dom.hudShadow.textContent = `DANGER ${Math.round(this.shadowDistance)}px`;
        this.dom.hudShadow.className = "status-pill status-danger";
      } else {
        this.dom.hudShadow.textContent = `${Math.round(this.shadowDistance)}px BACK`;
        this.dom.hudShadow.className = "status-pill status-shadow";
      }

      // Gauges A & B
      this.updateGaugeDOM(this.loads[0], this.dom.gaugeCardA, this.dom.bobAngleA, this.dom.bobNeedleA, this.dom.stabFillA, this.dom.stabPctA);
      if (this.level.dualConduit) {
        this.updateGaugeDOM(this.loads[1], this.dom.gaugeCardB, this.dom.bobAngleB, this.dom.bobNeedleB, this.dom.stabFillB, this.dom.stabPctB);
      }
    }

    updateGaugeDOM(load, cardEl, angleEl, needleEl, fillEl, pctEl) {
      const ang = load.bobAngle;
      const abs = Math.abs(ang);
      angleEl.textContent = `${ang >= 0 ? "+" : ""}${ang.toFixed(1)}°`;
      const pctPos = clamp(50 + (ang / 48) * 50, 2, 98);
      needleEl.style.left = `${pctPos}%`;

      const stab = Math.round(load.stability);
      fillEl.style.width = `${stab}%`;
      pctEl.textContent = `${stab}%`;

      cardEl.classList.toggle("warn-state", abs > 22 && abs <= 36);
      cardEl.classList.toggle("danger-state", abs > 36);

      if (stab < 35) {
        fillEl.style.background = "linear-gradient(90deg, #ff3366, #ffb703)";
      } else if (abs > 22) {
        fillEl.style.background = "linear-gradient(90deg, #ffb703, #00f0ff)";
      } else {
        fillEl.style.background = "linear-gradient(90deg, #00f59b, #00f0ff)";
      }
    }

    // ==================== RENDERING ====================
    render() {
      const ctx = this.ctx;
      ctx.save();

      if (this.shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
        const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
        ctx.translate(sx, sy);
      }

      this.drawSubstationBackground(ctx);

      if (this.state === STATES.MENU || this.state === STATES.LEVEL_SELECT || this.state === STATES.INSTRUCTIONS || this.state === STATES.SETTINGS) {
        this.drawAnimatedMenuConduits(ctx);
      } else if (this.level) {
        this.drawLevelTrack(ctx);
        this.drawSafeZones(ctx);
        this.drawRotatingRelays(ctx);
        this.drawMovingPlatforms(ctx);
        this.drawSurges(ctx);
        this.drawSwitchesAndRelays(ctx);
        this.drawCheckpointsAndExit(ctx);
        this.drawShadowHazard(ctx);
        this.drawPlayerRig(ctx);
      }

      this.drawParticlesAndAlerts(ctx);
      ctx.restore();
    }

    drawSubstationBackground(ctx) {
      ctx.fillStyle = "#060b14";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle architectural substation grid
      ctx.strokeStyle = "rgba(0, 240, 255, 0.055)";
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x <= CANVAS_W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }

      // Corner transformer coils decor
      ctx.strokeStyle = "rgba(0, 240, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, CANVAS_W - 28, CANVAS_H - 28);
    }

    drawAnimatedMenuConduits(ctx) {
      const t = this.globalTime;
      const lines = [
        [{ x: 0, y: 120 }, { x: 240, y: 120 }, { x: 350, y: 230 }, { x: 960, y: 230 }],
        [{ x: 0, y: 450 }, { x: 310, y: 450 }, { x: 460, y: 340 }, { x: 960, y: 340 }],
        [{ x: 140, y: 0 }, { x: 140, y: 300 }, { x: 320, y: 490 }, { x: 960, y: 490 }]
      ];

      lines.forEach((pts, idx) => {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = idx === 1 ? "rgba(255, 183, 3, 0.18)" : "rgba(0, 240, 255, 0.2)";
        ctx.lineWidth = 18;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        ctx.strokeStyle = idx === 1 ? "#ffb703" : "#00f0ff";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([16, 22]);
        ctx.lineDashOffset = -t * (55 + idx * 18);
        ctx.stroke();
        ctx.restore();
      });

      for (const p of this.menuParticles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawLevelTrack(ctx) {
      const isDual = !!this.level.dualConduit;

      // First pass: dark trench casing
      for (const seg of this.level.segments) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = seg.type === "bridge" ? "#0d1f35" : "#10203a";
        ctx.lineWidth = seg.width + 12;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Outer neon rail
        ctx.strokeStyle =
          seg.type === "bridge"
            ? "rgba(0, 240, 255, 0.72)"
            : seg.type === "alternate"
            ? "rgba(255, 183, 3, 0.45)"
            : "rgba(0, 240, 255, 0.35)";
        ctx.lineWidth = seg.width;
        ctx.stroke();

        // Inner walkable bed
        ctx.strokeStyle = "#081224";
        ctx.lineWidth = seg.width - 7;
        ctx.stroke();
        ctx.restore();
      }

      // Second pass: glowing plasma conduits + slope chevrons
      for (const seg of this.level.segments) {
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        if (isDual) {
          this.drawConduitLine(ctx, seg.x1 + nx * 16, seg.y1 + ny * 16, seg.x2 + nx * 16, seg.y2 + ny * 16, "#00f0ff", seg.slopeDeg);
          this.drawConduitLine(ctx, seg.x1 - nx * 16, seg.y1 - ny * 16, seg.x2 - nx * 16, seg.y2 - ny * 16, "#ffb703", seg.slopeDegB);
        } else {
          const col = seg.type === "bridge" ? "#38f8ff" : seg.type === "alternate" ? "#ffb703" : "#00d4ff";
          this.drawConduitLine(ctx, seg.x1, seg.y1, seg.x2, seg.y2, col, seg.slopeDeg);
        }

        // Slope inclination badge at segment midpoint
        const mx = (seg.x1 + seg.x2) * 0.5;
        const my = (seg.y1 + seg.y2) * 0.5;
        if (Math.abs(seg.slopeDeg) > 0) {
          ctx.save();
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(232, 244, 255, 0.78)";
          const label = isDual
            ? `A:${seg.slopeDeg > 0 ? "+" : ""}${seg.slopeDeg}° B:${seg.slopeDegB > 0 ? "+" : ""}${seg.slopeDegB}°`
            : `${seg.slopeDeg > 0 ? "▶ +" : "◀ "}${seg.slopeDeg}°`;
          ctx.fillText(label, mx, my - seg.width * 0.5 - 6);
          ctx.restore();
        }
      }
    }

    drawConduitLine(ctx, x1, y1, x2, y2, color, slopeDeg) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Flowing plasma pulse
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 18]);
      const dir = slopeDeg >= 0 ? -1 : 1;
      ctx.lineDashOffset = dir * this.globalTime * (36 + Math.abs(slopeDeg) * 1.4);
      ctx.stroke();
      ctx.restore();
    }

    drawSafeZones(ctx) {
      for (const sz of this.level.safeZones) {
        ctx.save();
        ctx.fillStyle = "rgba(0, 245, 155, 0.12)";
        ctx.strokeStyle = "rgba(0, 245, 155, 0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#00f59b";
        ctx.fillText("SAFE ZONE", sz.x, sz.y + sz.radius - 8);
        ctx.restore();
      }
    }

    drawRotatingRelays(ctx) {
      for (const rr of this.rotatingRelays) {
        ctx.save();
        ctx.translate(rr.x, rr.y);

        // Outer turntable housing
        ctx.fillStyle = "#0c1c34";
        ctx.strokeStyle = rr.lockedTimer > 0 ? "#00f59b" : "#ffb703";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, rr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rotating cross-arm indicator
        ctx.rotate((rr.currentSlope * Math.PI) / 180);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(-rr.radius + 14, 0);
        ctx.lineTo(rr.radius - 14, 0);
        ctx.stroke();

        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-rr.radius + 14, 0);
        ctx.lineTo(rr.radius - 14, 0);
        ctx.moveTo(0, -rr.radius + 22);
        ctx.lineTo(0, rr.radius - 22);
        ctx.stroke();

        ctx.restore();

        ctx.save();
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = rr.lockedTimer > 0 ? "#00f59b" : "#ffb703";
        ctx.fillText(
          rr.lockedTimer > 0
            ? `LOCKED (${rr.lockedTimer.toFixed(1)}s)`
            : `ROTARY ${rr.currentSlope >= 0 ? "+" : ""}${Math.round(rr.currentSlope)}°`,
          rr.x,
          rr.y - rr.radius - 6
        );
        ctx.restore();
      }
    }

    drawMovingPlatforms(ctx) {
      for (const mp of this.movingPlatforms) {
        // Guide rail
        ctx.save();
        ctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
        ctx.lineWidth = 4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(mp.x1, mp.y1);
        ctx.lineTo(mp.x2, mp.y2);
        ctx.stroke();
        ctx.restore();

        // Shuttle deck
        ctx.save();
        ctx.fillStyle = "#102746";
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(mp.x - mp.w * 0.5, mp.y - mp.h * 0.5, mp.w, mp.h, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#00f0ff";
        ctx.fillText("RELAY DECK", mp.x, mp.y + 3);
        ctx.restore();
      }
    }

    drawSurges(ctx) {
      for (const s of this.surges) {
        ctx.save();
        if (s.state === "SUPPRESSED") {
          ctx.fillStyle = "rgba(0, 245, 155, 0.08)";
          ctx.strokeStyle = "rgba(0, 245, 155, 0.45)";
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(s.x, s.y, s.w, s.h);
          ctx.fillRect(s.x, s.y, s.w, s.h);
          ctx.fillStyle = "#00f59b";
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText(`SAFE ${s.suppressedTimer.toFixed(1)}s`, s.x + s.w / 2, s.y - 5);
        } else if (s.state === "SAFE") {
          ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
          ctx.setLineDash([4, 6]);
          ctx.strokeRect(s.x, s.y, s.w, s.h);
        } else if (s.state === "WARN") {
          const pulse = 0.22 + 0.18 * Math.sin(this.globalTime * 18);
          ctx.fillStyle = `rgba(255, 183, 3, ${pulse})`;
          ctx.strokeStyle = "#ffb703";
          ctx.lineWidth = 2;
          ctx.fillRect(s.x, s.y, s.w, s.h);
          ctx.strokeRect(s.x, s.y, s.w, s.h);
          ctx.fillStyle = "#ffb703";
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText("⚡ SURGE WARN", s.x + s.w / 2, s.y - 5);
        } else if (s.state === "ACTIVE") {
          ctx.fillStyle = "rgba(255, 51, 102, 0.34)";
          ctx.strokeStyle = "#ff3366";
          ctx.lineWidth = 2.5;
          ctx.fillRect(s.x, s.y, s.w, s.h);
          ctx.strokeRect(s.x, s.y, s.w, s.h);

          // Procedural jagged lightning arcs
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          for (let a = 0; a < 3; a++) {
            ctx.beginPath();
            const startY = s.y + 12 + a * ((s.h - 24) / 2);
            ctx.moveTo(s.x + 4, startY);
            for (let step = 1; step <= 5; step++) {
              const lx = s.x + (s.w * step) / 5;
              const ly = startY + (Math.random() - 0.5) * 18;
              ctx.lineTo(lx, ly);
            }
            ctx.stroke();
          }

          ctx.fillStyle = "#ff85a3";
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText("⚡ HIGH VOLTAGE", s.x + s.w / 2, s.y - 5);
        }
        ctx.restore();
      }
    }

    drawSwitchesAndRelays(ctx) {
      for (const sw of this.switches) {
        const ready = sw.cooldown <= 0;
        ctx.save();
        ctx.fillStyle = ready ? "rgba(255, 183, 3, 0.22)" : "rgba(0, 245, 155, 0.2)";
        ctx.strokeStyle = ready ? "#ffb703" : "#00f59b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(sw.x - 13, sw.y - 13, 26, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("E", sw.x, sw.y + 4);
        ctx.restore();
      }

      for (const rel of this.relays) {
        const ready = rel.cooldown <= 0;
        ctx.save();
        ctx.fillStyle = ready ? "rgba(0, 240, 255, 0.22)" : "rgba(0, 245, 155, 0.2)";
        ctx.strokeStyle = ready ? "#00f0ff" : "#00f59b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rel.x, rel.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("SPC", rel.x, rel.y + 3);
        ctx.restore();
      }
    }

    drawCheckpointsAndExit(ctx) {
      for (const cp of this.checkpoints) {
        ctx.save();
        ctx.strokeStyle = cp.reached ? "#00f59b" : "#00f0ff";
        ctx.fillStyle = cp.reached ? "rgba(0, 245, 155, 0.24)" : "rgba(0, 240, 255, 0.14)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, cp.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = cp.reached ? "#00f59b" : "#e8f4ff";
        ctx.fillText(cp.reached ? "✓ CP" : `CP ${cp.index + 1}`, cp.x, cp.y + 4);
        ctx.restore();
      }

      // Final Exit Relay
      const ex = this.level.exit;
      const ready = this.checkpoints.every((c) => c.reached);
      const pulse = 1 + 0.08 * Math.sin(this.globalTime * 5);

      ctx.save();
      ctx.translate(ex.x, ex.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = ready ? "rgba(0, 245, 155, 0.25)" : "rgba(255, 183, 3, 0.16)";
      ctx.strokeStyle = ready ? "#00f59b" : "#ffb703";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = ready ? "#00f59b" : "#ffb703";
      ctx.fillText(ex.label || "EXIT RELAY", ex.x, ex.y - 30);
      ctx.restore();
    }

    drawShadowHazard(ctx) {
      if (!this.level.shadowEnabled) return;

      // Draw faint violet breadcrumb trail for recent path history
      if (this.pathHistory.length > 2) {
        ctx.save();
        ctx.strokeStyle = "rgba(181, 101, 255, 0.22)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < this.pathHistory.length; i += 3) {
          const pt = this.pathHistory[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (!this.shadowPos) return;

      ctx.save();
      if (!this.shadowActive) {
        // 3.0s spawn rift countdown ring
        const prog = clamp(this.shadowClock / SHADOW_DELAY, 0, 1);
        ctx.strokeStyle = "#b565ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.shadowPos.x, this.shadowPos.y, 20, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#e3b8ff";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${(SHADOW_DELAY - this.shadowClock).toFixed(1)}s`, this.shadowPos.x, this.shadowPos.y + 4);
      } else {
        // Active trailing shadow entity
        const r = 16 + Math.sin(this.globalTime * 10) * 2;
        const grad = ctx.createRadialGradient(this.shadowPos.x, this.shadowPos.y, 3, this.shadowPos.x, this.shadowPos.y, r + 10);
        grad.addColorStop(0, "#12031f");
        grad.addColorStop(0.65, "rgba(181, 101, 255, 0.85)");
        grad.addColorStop(1, "rgba(181, 101, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.shadowPos.x, this.shadowPos.y, r + 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#f2d6ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.shadowPos.x, this.shadowPos.y, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#f2d6ff";
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("3S SHADOW", this.shadowPos.x, this.shadowPos.y - 22);
      }
      ctx.restore();
    }

    drawPlayerRig(ctx) {
      const p = this.player;
      if (p.invulnTimer > 0 && Math.floor(this.globalTime * 14) % 2 === 0) {
        ctx.save();
        ctx.globalAlpha = 0.55;
      } else {
        ctx.save();
      }

      if (this.level.dualConduit) {
        // Dual Conduit Twin-Carrier Straddle Rig
        const offset = 16;
        const perpX = -Math.sin(p.facing) * offset;
        const perpY = Math.cos(p.facing) * offset;

        // Energy tether beam
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x + perpX, p.y + perpY);
        ctx.lineTo(p.x - perpX, p.y - perpY);
        ctx.stroke();

        this.drawSingleInclinometerPod(ctx, p.x + perpX, p.y + perpY, this.loads[0], "#00f0ff", this.activeLane === 0);
        this.drawSingleInclinometerPod(ctx, p.x - perpX, p.y - perpY, this.loads[1], "#ffb703", this.activeLane === 1);
      } else {
        this.drawSingleInclinometerPod(ctx, p.x, p.y, this.loads[0], "#00f0ff", true);
      }

      // Shield halo inside safe zones
      if (p.inSafeZone) {
        ctx.strokeStyle = "rgba(0, 245, 155, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawSingleInclinometerPod(ctx, x, y, load, accentColor, isActive) {
      ctx.save();
      ctx.translate(x, y);

      const abs = Math.abs(load.bobAngle);
      const ringColor = abs > 36 ? "#ff3366" : abs > 22 ? "#ffb703" : accentColor;

      // Chassis ring
      ctx.fillStyle = "#0e223d";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inclinometer trim crossbar
      ctx.save();
      ctx.rotate((load.trimAngle * Math.PI) / 180);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.restore();

      // Hanging Plumb-Bob indicator needle
      const bobRad = (load.bobAngle * Math.PI) / 180;
      const bx = Math.sin(bobRad) * 12;
      const by = Math.cos(bobRad) * 12;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = ringColor;
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawParticlesAndAlerts(ctx) {
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const al of this.floatingAlerts) {
        ctx.save();
        ctx.globalAlpha = clamp(al.life / al.maxLife, 0, 1);
        ctx.font = "bold 12px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = al.color;
        ctx.fillText(al.text, al.x, al.y);
        ctx.restore();
      }
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    global.conduitGame = new ConduitGame();
  });
})(window);
