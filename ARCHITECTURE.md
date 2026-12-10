# System Architecture — CONDUIT INCLINOMETER

## 1. File Map (Modular Structure)

| File | Responsibility |
| :--- | :--- |
| `index.html` | HTML5 Canvas viewport (`960x580`), top/bottom HUD bars, and UI overlays (Menu, Level Select, Instructions, Settings, Pause, Win, Game Over, Victory). |
| `style.css` | Futuristic substation dark theme, neon glow styling, responsive canvas scaling, and inclinometer meter bars. |
| `physics.js` | 2D vector geometry (`clamp`, `dist`, `closestPointOnSegment`) and spring-damper plumb-bob physics (`stepLoadBalance`). |
| `storage.js` | `SaveManager` class managing `localStorage` persistence (`unlockedLevel`, high scores, best times, and audio/control settings). |
| `hud.js` | `HudController` class updating DOM HUD elements (level, score, timer, core pips, checkpoint dots, voltage/shadow pills, and balance needles). |
| `audio.js` | `SoundEngine` class generating procedural Web Audio API sound effects and ambient substation synth loops with zero external audio files. |
| `levels.js` | Data-driven definitions for all 10 playable levels (track segments, slopes, bridges, surges, safe zones, rotating relays, moving platforms, checkpoints). |
| `game.js` | `ConduitGame` main controller: `requestAnimationFrame` delta-time loop, state machine, input handling, 3.0s shadow tracking, and 2D Canvas rendering. |

## 2. Core Data Flow

```
Keyboard / Mouse Input
        │
        ▼
ConduitGame.updatePlaying(dt)
  ├─► updateDynamicEntities(dt)   [Moving checkpoints, rotating relays, moving platforms]
  ├─► updatePlayerMovement(dt)    [Velocity + track corridor clamping]
  ├─► ConduitPhysics.stepLoadBalance() [Plumb-bob angle & stability]
  ├─► updateSurges(dt)            [Safe -> Warn -> Active electric arc cycle]
  ├─► updateShadow(dt)            [Timestamped path buffer with 3.0s delay]
  └─► HudController.update()      [Syncs DOM meters & status pills]
        │
        ▼
ConduitGame.render()              [2D Canvas layers: grid -> track -> hazards -> player]
```

## 3. Key Algorithms
- **Plumb-Bob Balance:** `targetBob = effectiveSlope + inertia + bridgeJitter - trimAngle`. A spring-damper solver (`bobVel += (targetBob - bobAngle) * 14 * dt`) moves the plumb-bob smoothly. Crossing `±22°` triggers a warning; exceeding `±36°` drains stability; hitting `±47°` or `0%` stability tips the load.
- **Exact 3.0-Second Shadow:** Every frame records `{ t, x, y }`. Once `shadowClock >= 3.0`, the engine looks up `targetTime = shadowClock - 3.0` and linearly interpolates between the two surrounding samples.
- **Walkable Track Containment:** `projectToWalkableTrack()` checks the player's distance to every track segment, safe zone, rotating relay disc, and moving platform, clamping the player smoothly inside the active union.
