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
      hint: "Watch for AMBER surge warnings! Pause in safe bays or press [E] at switches to suppress surges.",
      mechanics: ["Voltage Surges", "Switch Control"],
      dualConduit: false,
      shadowEnabled: false,
      shadowDelay: 3.0,
      timeLimit: 110,
      parTime: 45,
      baseSpeed: 190,
      start: { x: 95, y: 455 },
      exit: { x: 845, y: 145, label: "EXIT RELAY" },
      segments: [
        { x1: 95, y1: 455, x2: 390, y2: 455, width: 64, slopeDeg: 14, type: "normal" },
        { x1: 390, y1: 455, x2: 665, y2: 295, width: 62, slopeDeg: -20, type: "switchback" },
        { x1: 665, y1: 295, x2: 335, y2: 145, width: 62, slopeDeg: 20, type: "switchback" },
        { x1: 335, y1: 145, x2: 845, y2: 145, width: 64, slopeDeg: -14, type: "normal" }
      ],
      checkpoints: [
        { x: 390, y: 455, radius: 26, moving: false },
        { x: 335, y: 145, radius: 26, moving: false }
      ],
      surges: [
        { id: "s2_1", x: 205, y: 415, w: 92, h: 80, cycle: 5.4, warn: 1.6, active: 1.4, offset: 0.0 },
        { id: "s2_2", x: 545, y: 105, w: 104, h: 80, cycle: 5.4, warn: 1.6, active: 1.4, offset: 2.3 }
      ],
      safeZones: [
        { x: 390, y: 455, radius: 44 },
        { x: 665, y: 295, radius: 42 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [
        { x: 455, y: 145, radius: 24, targetSurgeId: "s2_2", duration: 6.5, label: "SUPPRESS SURGE" }
      ],
      relays: []
    },
    {
      id: 3,
      name: "The Double Switchback",
      subtitle: "Master rapid counter-tilts across two connected steep switchbacks.",
      hint: "Steep slopes (Â±28Â°) push the plumb-bob faster. Press [SPACE] at the Relay node to level the final span.",
      mechanics: ["Steep Switchbacks", "Relay Stabilizer"],
      dualConduit: false,
      shadowEnabled: false,
      shadowDelay: 3.0,
      timeLimit: 115,
      parTime: 50,
      baseSpeed: 208,
      start: { x: 90, y: 470 },
      exit: { x: 850, y: 130, label: "EXIT RELAY" },
      segments: [
        { x1: 90, y1: 470, x2: 430, y2: 470, width: 60, slopeDeg: 22, type: "switchback" },
        { x1: 430, y1: 470, x2: 185, y2: 345, width: 58, slopeDeg: -26, type: "switchback" },
        { x1: 185, y1: 345, x2: 560, y2: 255, width: 58, slopeDeg: 27, type: "switchback" },
        { x1: 560, y1: 255, x2: 295, y2: 130, width: 58, slopeDeg: -28, type: "switchback" },
        { x1: 295, y1: 130, x2: 850, y2: 130, width: 60, slopeDeg: 20, type: "normal" }
      ],
      checkpoints: [
        { x: 185, y: 345, radius: 25, moving: false },
        { x: 560, y: 255, radius: 25, moving: false },
        { x: 295, y: 130, radius: 25, moving: false }
      ],
      surges: [],
      safeZones: [
        { x: 90, y: 470, radius: 40 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: [
        { x: 590, y: 130, radius: 26, effect: "stabilize", duration: 6.0, label: "STABILIZE TRACK" }
      ]
    },
    {
      id: 4,
      name: "The Trailing Shadow",
      subtitle: "Outrun the shadow hazard retracing your exact path 3.0 seconds behind.",
      hint: "Keep moving! Green Safe Zones shield you from the 3-second shadow so you can catch your balance.",
      mechanics: ["3s Trailing Shadow", "Safe Zones"],
      dualConduit: false,
      shadowEnabled: true,
      shadowDelay: 3.0,
      timeLimit: 120,
      parTime: 48,
      baseSpeed: 202,
      start: { x: 95, y: 470 },
      exit: { x: 850, y: 115, label: "EXIT RELAY" },
      segments: [
        { x1: 95, y1: 470, x2: 460, y2: 470, width: 62, slopeDeg: 18, type: "normal" },
        { x1: 460, y1: 470, x2: 785, y2: 335, width: 60, slopeDeg: -24, type: "switchback" },
        { x1: 785, y1: 335, x2: 430, y2: 220, width: 60, slopeDeg: 24, type: "switchback" },
        { x1: 430, y1: 220, x2: 145, y2: 135, width: 60, slopeDeg: -22, type: "switchback" },
        { x1: 145, y1: 135, x2: 850, y2: 115, width: 62, slopeDeg: 18, type: "normal" }
      ],
      checkpoints: [
        { x: 460, y: 470, radius: 25, moving: false },
        { x: 430, y: 220, radius: 25, moving: false },
        { x: 145, y: 135, radius: 25, moving: false }
      ],
      surges: [],
      safeZones: [
        { x: 460, y: 470, radius: 45 },
        { x: 430, y: 220, radius: 45 },
        { x: 525, y: 124, radius: 44 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: []
    },
    {
      id: 5,
      name: "The Plasma Bridge",
      subtitle: "Thread narrow glowing plasma bridges and catch moving checkpoints.",
      hint: "Narrow bridges offer tighter clearanceâ€”stay centered and hit moving checkpoints while balanced!",
      mechanics: ["Plasma Bridges", "Moving Checkpoints", "Surges"],
      dualConduit: false,
      shadowEnabled: false,
      shadowDelay: 3.0,
      timeLimit: 125,
      parTime: 55,
      baseSpeed: 196,
      start: { x: 90, y: 460 },
      exit: { x: 855, y: 130, label: "EXIT RELAY" },
      segments: [
        { x1: 90, y1: 460, x2: 255, y2: 460, width: 64, slopeDeg: 12, type: "normal" },
