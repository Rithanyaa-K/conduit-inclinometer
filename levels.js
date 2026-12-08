/* CONDUIT INCLINOMETER â€” All 10 Playable Substation Levels */
(function (global) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "The Balance Chamber",
      subtitle: "Learn movement & plumb-bob balance on a gentle switchback.",
      hint: "Use Arrow Keys (or W/S) to move. Counter track tilt with A / D to keep the plumb-bob green!",
      mechanics: ["Inclinometer", "Switchback"],
      dualConduit: false,
      shadowEnabled: false,
      shadowDelay: 3.0,
      timeLimit: null,
      parTime: 35,
      baseSpeed: 185,
      start: { x: 105, y: 445 },
      exit: { x: 825, y: 145, label: "EXIT RELAY" },
      segments: [
        { x1: 105, y1: 445, x2: 340, y2: 445, width: 68, slopeDeg: 0, type: "normal" },
        { x1: 340, y1: 445, x2: 525, y2: 295, width: 64, slopeDeg: 18, type: "switchback" },
        { x1: 525, y1: 295, x2: 315, y2: 145, width: 64, slopeDeg: -18, type: "switchback" },
        { x1: 315, y1: 145, x2: 825, y2: 145, width: 66, slopeDeg: 12, type: "normal" }
      ],
      checkpoints: [
        { x: 525, y: 295, radius: 26, moving: false }
      ],
      surges: [],
      safeZones: [
        { x: 105, y: 445, radius: 42 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: []
    },
    {
      id: 2,
      name: "The First Voltage Surge",
      subtitle: "Time your crossing between arcing electrical voltage surges.",
