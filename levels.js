/* CONDUIT INCLINOMETER — All 10 Playable Substation Levels */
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
      hint: "Steep slopes (±28°) push the plumb-bob faster. Press [SPACE] at the Relay node to level the final span.",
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
      hint: "Narrow bridges offer tighter clearance—stay centered and hit moving checkpoints while balanced!",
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
        { x1: 255, y1: 460, x2: 550, y2: 350, width: 38, slopeDeg: 25, type: "bridge" },
        { x1: 550, y1: 350, x2: 235, y2: 215, width: 38, slopeDeg: -26, type: "bridge" },
        { x1: 235, y1: 215, x2: 655, y2: 130, width: 40, slopeDeg: 24, type: "bridge" },
        { x1: 655, y1: 130, x2: 855, y2: 130, width: 64, slopeDeg: -12, type: "normal" }
      ],
      checkpoints: [
        { x: 400, y: 405, radius: 26, moving: true, x1: 320, y1: 436, x2: 485, y2: 374, speed: 0.9 },
        { x: 445, y: 172, radius: 26, moving: true, x1: 330, y1: 196, x2: 565, y2: 148, speed: 1.0 }
      ],
      surges: [
        { id: "s5_1", x: 345, y: 240, w: 92, h: 78, cycle: 5.8, warn: 1.7, active: 1.3, offset: 0.5 }
      ],
      safeZones: [
        { x: 255, y: 460, radius: 42 },
        { x: 550, y: 350, radius: 45 },
        { x: 235, y: 215, radius: 45 },
        { x: 655, y: 130, radius: 42 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: []
    },
    {
      id: 6,
      name: "The Dual Conduit",
      subtitle: "Balance two parallel conduit lanes with independent inclinations.",
      hint: "Press [Q], [SPACE], [1/2], or click a gauge to switch between Lane A and Lane B while evading the 3s shadow!",
      mechanics: ["Dual Conduit", "Lane Switching", "3s Shadow"],
      dualConduit: true,
      shadowEnabled: true,
      shadowDelay: 3.0,
      timeLimit: 130,
      parTime: 60,
      baseSpeed: 198,
      start: { x: 100, y: 465 },
      exit: { x: 850, y: 112, label: "DUAL EXIT" },
      segments: [
        { x1: 100, y1: 465, x2: 445, y2: 465, width: 82, slopeDeg: 18, slopeDegB: -12, type: "normal" },
        { x1: 445, y1: 465, x2: 765, y2: 305, width: 82, slopeDeg: -24, slopeDegB: 20, type: "switchback" },
        { x1: 765, y1: 305, x2: 320, y2: 185, width: 82, slopeDeg: 25, slopeDegB: -22, type: "switchback" },
        { x1: 320, y1: 185, x2: 185, y2: 112, width: 82, slopeDeg: -16, slopeDegB: 24, type: "switchback" },
        { x1: 185, y1: 112, x2: 850, y2: 112, width: 82, slopeDeg: 14, slopeDegB: -20, type: "normal" }
      ],
      checkpoints: [
        { x: 445, y: 465, radius: 28, moving: false },
        { x: 320, y: 185, radius: 28, moving: false },
        { x: 185, y: 112, radius: 28, moving: false }
      ],
      surges: [],
      safeZones: [
        { x: 765, y: 305, radius: 48 },
        { x: 540, y: 112, radius: 46 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: []
    },
    {
      id: 7,
      name: "The Rotating Relay",
      subtitle: "Cross oscillating rotary turntables and moving relay platforms.",
      hint: "Rotating relays continuously shift inclination! Use [E] at the switch to lock Relay 2 flat briefly.",
      mechanics: ["Rotating Relays", "Moving Platforms", "Surges"],
      dualConduit: false,
      shadowEnabled: false,
      shadowDelay: 3.0,
      timeLimit: 135,
      parTime: 65,
      baseSpeed: 198,
      start: { x: 90, y: 465 },
      exit: { x: 115, y: 135, label: "EXIT RELAY" },
      segments: [
        { x1: 90, y1: 465, x2: 265, y2: 465, width: 62, slopeDeg: 14, type: "normal" },
        { x1: 470, y1: 385, x2: 550, y2: 350, width: 62, slopeDeg: -16, type: "normal" },
        { x1: 775, y1: 235, x2: 700, y2: 195, width: 60, slopeDeg: 18, type: "normal" },
        { x1: 520, y1: 135, x2: 115, y2: 135, width: 58, slopeDeg: -24, type: "switchback" }
      ],
      rotatingRelays: [
        { id: "rr7_1", x: 368, y: 425, radius: 88, maxSlope: 28, speed: 0.95, phase: 0 },
        { id: "rr7_2", x: 610, y: 165, radius: 88, maxSlope: 30, speed: 1.15, phase: 1.4 }
      ],
      movingPlatforms: [
        { x1: 565, y1: 342, x2: 750, y2: 248, w: 92, h: 62, speed: 0.72, slopeDeg: -18 }
      ],
      checkpoints: [
        { x: 545, y: 352, radius: 25, moving: false },
        { x: 775, y: 235, radius: 25, moving: false },
        { x: 245, y: 135, radius: 25, moving: false }
      ],
      surges: [
        { id: "s7_1", x: 350, y: 95, w: 90, h: 80, cycle: 5.2, warn: 1.6, active: 1.3, offset: 0.4 }
      ],
      safeZones: [
        { x: 265, y: 465, radius: 42 },
        { x: 545, y: 352, radius: 44 },
        { x: 775, y: 235, radius: 45 }
      ],
      switches: [
        { x: 775, y: 235, radius: 25, targetRelayId: "rr7_2", duration: 6.5, label: "LOCK ROTATION" }
      ],
      relays: []
    },
    {
      id: 8,
      name: "The Shadow Chase",
      subtitle: "Choose fast steep routes or safer detours while pursued by the 3s shadow.",
      hint: "The Upper Route is shorter but steeper (±30°). The Lower Route offers a Safe Zone!",
      mechanics: ["Alternate Paths", "3s Shadow Chase", "Surges"],
      dualConduit: false,
      shadowEnabled: true,
      shadowDelay: 3.0,
      timeLimit: 115,
      parTime: 52,
      baseSpeed: 214,
      start: { x: 95, y: 480 },
      exit: { x: 855, y: 110, label: "EXIT RELAY" },
      segments: [
        { x1: 95, y1: 480, x2: 335, y2: 480, width: 60, slopeDeg: 22, type: "normal" },
        // Upper fast route
        { x1: 335, y1: 480, x2: 535, y2: 340, width: 50, slopeDeg: 30, type: "alternate" },
        { x1: 535, y1: 340, x2: 765, y2: 340, width: 52, slopeDeg: -28, type: "alternate" },
        // Lower safe route
        { x1: 335, y1: 480, x2: 765, y2: 480, width: 58, slopeDeg: 18, type: "normal" },
        { x1: 765, y1: 480, x2: 765, y2: 340, width: 58, slopeDeg: -18, type: "normal" },
        // Upper chase
        { x1: 765, y1: 340, x2: 455, y2: 235, width: 56, slopeDeg: -27, type: "switchback" },
        { x1: 455, y1: 235, x2: 205, y2: 235, width: 56, slopeDeg: 25, type: "switchback" },
        { x1: 205, y1: 235, x2: 520, y2: 125, width: 56, slopeDeg: -26, type: "switchback" },
        { x1: 520, y1: 125, x2: 855, y2: 110, width: 58, slopeDeg: 22, type: "normal" }
      ],
      checkpoints: [
        { x: 765, y: 340, radius: 26, moving: false },
        { x: 205, y: 235, radius: 26, moving: false },
        { x: 520, y: 125, radius: 26, moving: false }
      ],
      surges: [
        { id: "s8_1", x: 560, y: 235, w: 92, h: 78, cycle: 5.0, warn: 1.5, active: 1.3, offset: 0.2 },
        { id: "s8_2", x: 655, y: 78, w: 95, h: 76, cycle: 5.0, warn: 1.5, active: 1.3, offset: 2.1 }
      ],
      safeZones: [
        { x: 565, y: 480, radius: 44 },
        { x: 765, y: 340, radius: 44 },
        { x: 205, y: 235, radius: 44 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [],
      relays: []
    },
    {
      id: 9,
      name: "The Substation Challenge",
      subtitle: "Guide dual coordinated loads through a dense substation trench.",
      hint: "Coordinate both inclinometer lanes across 4 checkpoints, arcing surges, and the 3s shadow!",
      mechanics: ["Dual Conduit", "Arcing Surges", "3s Shadow"],
      dualConduit: true,
      shadowEnabled: true,
      shadowDelay: 3.0,
      timeLimit: 145,
      parTime: 72,
      baseSpeed: 206,
      start: { x: 85, y: 485 },
      exit: { x: 860, y: 115, label: "GRID EXIT" },
      segments: [
        { x1: 85, y1: 485, x2: 395, y2: 485, width: 80, slopeDeg: 22, slopeDegB: -16, type: "normal" },
        { x1: 395, y1: 485, x2: 765, y2: 390, width: 80, slopeDeg: -26, slopeDegB: 22, type: "switchback" },
        { x1: 765, y1: 390, x2: 480, y2: 270, width: 78, slopeDeg: 24, slopeDegB: -25, type: "switchback" },
        { x1: 480, y1: 270, x2: 145, y2: 225, width: 78, slopeDeg: -22, slopeDegB: 24, type: "switchback" },
        { x1: 145, y1: 225, x2: 460, y2: 115, width: 78, slopeDeg: 28, slopeDegB: -20, type: "switchback" },
        { x1: 460, y1: 115, x2: 860, y2: 115, width: 80, slopeDeg: -20, slopeDegB: 26, type: "normal" }
      ],
      checkpoints: [
        { x: 395, y: 485, radius: 27, moving: false },
        { x: 765, y: 390, radius: 27, moving: false },
        { x: 145, y: 225, radius: 27, moving: false },
        { x: 460, y: 115, radius: 27, moving: false }
      ],
      surges: [
        { id: "s9_1", x: 210, y: 445, w: 88, h: 80, cycle: 5.2, warn: 1.6, active: 1.3, offset: 0.0 },
        { id: "s9_2", x: 275, y: 205, w: 92, h: 78, cycle: 5.2, warn: 1.6, active: 1.3, offset: 1.7 },
        { id: "s9_3", x: 635, y: 75, w: 95, h: 80, cycle: 5.2, warn: 1.6, active: 1.3, offset: 3.1 }
      ],
      safeZones: [
        { x: 395, y: 485, radius: 46 },
        { x: 480, y: 270, radius: 46 },
        { x: 460, y: 115, radius: 46 }
      ],
      rotatingRelays: [],
      movingPlatforms: [],
      switches: [
        { x: 480, y: 270, radius: 25, targetSurgeId: "s9_2", duration: 6.5, label: "SUPPRESS SURGE" }
      ],
      relays: []
    },
    {
      id: 10,
      name: "The Master Inclinometer",
      subtitle: "Final Exam: Dual loads, rotating & moving relays, bridges, surges, and the 3s shadow.",
      hint: "Every mechanic combined! Use [E] to calm the Rotating Relay and [SPACE] at the final Relay core!",
      mechanics: ["All Mechanics", "Dual Loads", "Final Relay"],
      dualConduit: true,
      shadowEnabled: true,
      shadowDelay: 3.0,
      timeLimit: 165,
      parTime: 85,
      baseSpeed: 208,
      start: { x: 85, y: 485 },
      exit: { x: 860, y: 98, label: "MASTER RELAY" },
      segments: [
        { x1: 85, y1: 485, x2: 310, y2: 485, width: 78, slopeDeg: 24, slopeDegB: -20, type: "normal" },
        { x1: 310, y1: 485, x2: 590, y2: 385, width: 60, slopeDeg: -28, slopeDegB: 24, type: "bridge" },
        { x1: 765, y1: 245, x2: 765, y2: 205, width: 76, slopeDeg: 18, slopeDegB: -18, type: "normal" },
        { x1: 530, y1: 205, x2: 205, y2: 205, width: 76, slopeDeg: 28, slopeDegB: -26, type: "switchback" },
        { x1: 205, y1: 205, x2: 135, y2: 98, width: 74, slopeDeg: -26, slopeDegB: 24, type: "switchback" },
        { x1: 135, y1: 98, x2: 860, y2: 98, width: 62, slopeDeg: 26, slopeDegB: -26, type: "bridge" }
      ],
      rotatingRelays: [
        { id: "rr10_1", x: 695, y: 325, radius: 92, maxSlope: 28, speed: 1.05, phase: 0.4 }
      ],
      movingPlatforms: [
        { x1: 720, y1: 205, x2: 545, y2: 205, w: 96, h: 74, speed: 0.78, slopeDeg: -22, slopeDegB: 22 }
      ],
      checkpoints: [
        { x: 310, y: 485, radius: 27, moving: false },
        { x: 450, y: 435, radius: 26, moving: true, x1: 380, y1: 460, x2: 520, y2: 410, speed: 0.9 },
        { x: 765, y: 205, radius: 27, moving: false },
        { x: 205, y: 205, radius: 27, moving: false }
      ],
      surges: [
        { id: "s10_1", x: 165, y: 445, w: 86, h: 80, cycle: 5.0, warn: 1.6, active: 1.3, offset: 0.0 },
        { id: "s10_2", x: 410, y: 60, w: 96, h: 76, cycle: 4.9, warn: 1.5, active: 1.3, offset: 1.6 }
      ],
      safeZones: [
        { x: 310, y: 485, radius: 46 },
        { x: 590, y: 385, radius: 45 },
        { x: 765, y: 205, radius: 45 },
        { x: 645, y: 98, radius: 46 }
      ],
      switches: [
        { x: 590, y: 385, radius: 26, targetRelayId: "rr10_1", duration: 7.0, label: "CALM ROTARY" }
      ],
      relays: [
        { x: 645, y: 98, radius: 26, effect: "stabilize", duration: 6.5, label: "MASTER BOOST" }
      ]
    }
  ];

  global.CONDUIT_LEVELS = LEVELS;
})(window);
