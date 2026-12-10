/* CONDUIT INCLINOMETER — 2D Geometry & Plumb-Bob Physics Helpers */
(function (global) {
  "use strict";

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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

  /**
   * Advances one plumb-bob load using spring-damper physics.
   * Returns { tipped: boolean, warn: boolean }
   */
  function stepLoadBalance(load, targetBob, dt) {
    load.bobVel += (targetBob - load.bobAngle) * 14 * dt;
    load.bobVel *= Math.exp(-5.6 * dt);
    load.bobAngle += load.bobVel * dt;

    const absBob = Math.abs(load.bobAngle);
    let warn = false;

    if (absBob <= 22) {
      load.stability = Math.min(100, load.stability + 26 * dt);
    } else if (absBob <= 36) {
      warn = true;
      if (absBob > 28) {
        load.stability = Math.max(0, load.stability - 7 * dt);
      }
    } else {
      warn = true;
      load.stability = Math.max(0, load.stability - 54 * dt);
    }

    const tipped = absBob >= 47 || load.stability <= 0;
    return { tipped, warn };
  }

  global.ConduitPhysics = {
    clamp,
    dist,
    closestPointOnSegment,
    formatTime,
    stepLoadBalance
  };
})(window);
