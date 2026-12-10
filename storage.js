/* CONDUIT INCLINOMETER — Persistent Save & Settings Manager (localStorage) */
(function (global) {
  "use strict";

  const SAVE_KEY = "conduit_inclinometer_save_v1";

  class SaveManager {
    constructor(totalLevels = 10) {
      this.totalLevels = totalLevels;
    }

    defaultData() {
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

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return this.defaultData();
        const parsed = JSON.parse(raw);
        const def = this.defaultData();
        const unlocked = Math.max(1, Math.min(this.totalLevels, parsed.unlockedLevel || 1));
        return {
          unlockedLevel: unlocked,
          completed: parsed.completed || {},
          settings: Object.assign({}, def.settings, parsed.settings || {})
        };
      } catch (err) {
        return this.defaultData();
      }
    }

    save(data) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      } catch (err) {
        // Ignore storage quota errors gracefully
      }
    }

    recordLevelWin(data, levelId, score, elapsedSec) {
      const prev = data.completed[levelId];
      const bestScore = prev ? Math.max(prev.bestScore, score) : score;
      const bestTime = prev ? Math.min(prev.bestTime, elapsedSec) : elapsedSec;
      data.completed[levelId] = { bestScore, bestTime };

      if (levelId >= data.unlockedLevel && levelId < this.totalLevels) {
        data.unlockedLevel = levelId + 1;
      }
      this.save(data);
    }

    resetProgress(data) {
      data.unlockedLevel = 1;
      data.completed = {};
      this.save(data);
    }
  }

  global.SaveManager = SaveManager;
})(window);
