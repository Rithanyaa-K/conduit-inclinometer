# Viva Preparation Guide — CONDUIT INCLINOMETER

Quick, clear answers for common project viva / oral exam questions.

---

### Q1. What is the objective of Conduit Inclinometer?
It is a **2D HTML5 Canvas arcade game** with **10 connected levels**. The player pilots a carrier rig through electrical substation trenches, counter-balancing a **plumb-bob inclinometer** across steep switchbacks while avoiding **timed voltage surges** and outrunning a **3-second trailing shadow hazard**.

### Q2. Why did you split the JavaScript into multiple files?
Separating concerns makes the project easy to maintain and explain:
- `physics.js` handles math and balance physics.
- `storage.js` handles `localStorage` saving/loading.
- `hud.js` updates the HTML HUD gauges.
- `audio.js` synthesizes sound effects via Web Audio API.
- `levels.js` stores all 10 level layouts as structured data.
- `game.js` runs the main game loop and 2D Canvas rendering.

### Q3. How does the game loop work?
`game.js` uses `requestAnimationFrame` to run at the monitor's refresh rate and computes **delta time (`dt`)** between frames (`(now - lastFrameTime) / 1000`, capped at `0.05s`). Using `dt` ensures movement, timers, and physics run at the exact same speed on 60Hz, 120Hz, or 144Hz screens.

### Q4. How is the Plumb-Bob balance calculated?
In `physics.js` (`stepLoadBalance`), the target angle is:
`targetBob = trackSlope + movementInertia - playerTrimAngle`
A spring-damper equation smoothly swings the plumb-bob toward `targetBob`. Inside `±22°` stability recovers; beyond `±36°` stability drains, giving the player a fair recovery window before tipping at `±47°` or `0%` stability.

### Q5. How does the 3-Second Trailing Shadow work?
While playing a shadow level (Levels 4, 6, 8, 9, 10), `updateShadow(dt)` records `{ t, x, y }` every frame into `pathHistory`. During the first `3.0` seconds, a countdown ring appears at the start point. After `3.0` seconds, the shadow looks up `t - 3.0` in `pathHistory` and **linearly interpolates** between the two nearest samples, guaranteeing an exact 3-second delay regardless of frame rate.

### Q6. How do Dual Conduit levels (Levels 6, 9, 10) work?
Dual Conduit levels render two parallel plasma lanes (Lane A in cyan, Lane B in amber) with different slope angles. The player carries two loads simultaneously and switches active inclinometer control using `Q`, `Space`, `1`/`2`, or by clicking either gauge in the HUD.

### Q7. How are sound effects generated without `.mp3` or `.wav` files?
`audio.js` uses the browser's built-in **Web Audio API** (`AudioContext`, `OscillatorNode`, and `GainNode`) to synthesize arcade tones, alarms, chimes, voltage zaps, and ambient music procedurally in real time.

### Q8. How is level progress saved?
`storage.js` (`SaveManager`) serializes unlocked levels, best scores, best times, and user settings as JSON into `localStorage` under the key `conduit_inclinometer_save_v1`, so progress persists across browser refreshes.
