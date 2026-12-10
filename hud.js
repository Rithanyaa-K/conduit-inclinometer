/* CONDUIT INCLINOMETER — Arcade HUD & Gauge Controller */
(function (global) {
  "use strict";

  class HudController {
    constructor(dom) {
      this.dom = dom;
    }

    buildCheckpointDots(count) {
      this.dom.hudCheckpointDots.innerHTML = "";
      for (let i = 0; i < count; i++) {
        const dot = document.createElement("span");
        dot.className = "cp-dot";
        this.dom.hudCheckpointDots.appendChild(dot);
      }
    }

    syncTrimSlider(trimAngle, activeLane) {
      const val = Math.round(trimAngle);
      this.dom.trimSlider.value = String(val);
      this.dom.trimValue.textContent = `${val > 0 ? "+" : ""}${val}°`;
      this.dom.gaugeCardA.classList.toggle("active-lane", activeLane === 0);
      this.dom.gaugeCardB.classList.toggle("active-lane", activeLane === 1);
    }

    update(gameState) {
      const { level, totalLevels, score, timeRemaining, levelTime, formatTime } = gameState;
      if (!level) return;

      this.dom.hudLevel.textContent = `${String(level.id).padStart(2, "0")} / ${totalLevels}`;
      this.dom.hudScore.textContent = String(score).padStart(5, "0");
      this.dom.hudTimer.textContent =
        timeRemaining !== null ? formatTime(timeRemaining) : formatTime(levelTime);

      let pipsHtml = "";
      for (let i = 0; i < gameState.maxLives; i++) {
        pipsHtml += `<span class="core-pip ${i >= gameState.lives ? "lost" : ""}"></span>`;
      }
      this.dom.hudLives.innerHTML = pipsHtml;

      const doneCp = gameState.checkpoints.filter((c) => c.reached).length;
      this.dom.hudCheckpoints.textContent = `${doneCp} / ${gameState.checkpoints.length}`;
      const dots = this.dom.hudCheckpointDots.children;
      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("done", gameState.checkpoints[i].reached);
      }

      this.updateVoltagePill(gameState.surges);
      this.updateShadowPill(gameState);

      this.updateGauge(
        gameState.loads[0],
        this.dom.gaugeCardA,
        this.dom.bobAngleA,
        this.dom.bobNeedleA,
        this.dom.stabFillA,
        this.dom.stabPctA
      );
      if (level.dualConduit) {
        this.updateGauge(
          gameState.loads[1],
          this.dom.gaugeCardB,
          this.dom.bobAngleB,
          this.dom.bobNeedleB,
          this.dom.stabFillB,
          this.dom.stabPctB
        );
      }
    }

    updateVoltagePill(surges) {
      let vState = "NOMINAL";
      let vClass = "status-safe";
      if (surges.length === 0) {
        vState = "NONE";
        vClass = "status-off";
      } else if (surges.some((s) => s.state === "ACTIVE")) {
        vState = "ARCING!";
        vClass = "status-danger";
      } else if (surges.some((s) => s.state === "WARN")) {
        vState = "WARNING";
        vClass = "status-warn";
      } else if (surges.every((s) => s.state === "SUPPRESSED")) {
        vState = "SUPPRESSED";
        vClass = "status-safe";
      }
      this.dom.hudVoltage.textContent = vState;
      this.dom.hudVoltage.className = `status-pill ${vClass}`;
    }

    updateShadowPill({ level, shadowActive, shadowClock, shadowDelay, playerInSafeZone, shadowDistance }) {
      if (!level.shadowEnabled) {
        this.dom.hudShadow.textContent = "INACTIVE";
        this.dom.hudShadow.className = "status-pill status-off";
      } else if (!shadowActive) {
        const rem = Math.max(0, shadowDelay - shadowClock).toFixed(1);
        this.dom.hudShadow.textContent = `SPAWN ${rem}s`;
        this.dom.hudShadow.className = "status-pill status-shadow";
      } else if (playerInSafeZone) {
        this.dom.hudShadow.textContent = "SHIELDED";
        this.dom.hudShadow.className = "status-pill status-safe";
      } else if (shadowDistance < 95) {
        this.dom.hudShadow.textContent = `DANGER ${Math.round(shadowDistance)}px`;
        this.dom.hudShadow.className = "status-pill status-danger";
      } else {
        this.dom.hudShadow.textContent = `${Math.round(shadowDistance)}px BACK`;
        this.dom.hudShadow.className = "status-pill status-shadow";
      }
    }

    updateGauge(load, cardEl, angleEl, needleEl, fillEl, pctEl) {
      const ang = load.bobAngle;
      const abs = Math.abs(ang);
      angleEl.textContent = `${ang >= 0 ? "+" : ""}${ang.toFixed(1)}°`;
      const pctPos = Math.max(2, Math.min(98, 50 + (ang / 48) * 50));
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
  }

  global.HudController = HudController;
})(window);
