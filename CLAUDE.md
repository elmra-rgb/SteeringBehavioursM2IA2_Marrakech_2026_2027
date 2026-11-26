# CLAUDE.md - Assistant Guidelines for Steering Behaviors (p5.js)

## Project Overview
This repository contains interactive p5.js simulations of Craig Reynolds' Steering Behaviors (*GDC 1999: "Steering Behaviors For Autonomous Characters"*), developed for the M2 IA2 program at Université Cadi Ayyad Marrakech.

## Golden Architectural Rules (STRICT ENFORCEMENT)
1. **One Class per File**: Every class must reside in its own dedicated JavaScript file named after the class (e.g., `Vehicle.js`, `Obstacle.js`, `Player.js`, `Missile.js`). No multiple class definitions per file.
2. **All Animated Elements are Vehicles**: Every visual moving entity MUST be an instance of `Vehicle` or a subclass of `Vehicle`.
3. **Fixed Elements are Also Vehicles**: Any static entity that could potentially move (obstacles, barriers, static targets, checkpoints) MUST also subclass or instantiate `Vehicle` (e.g. setting `this.maxSpeed = 0;`).
4. **Specialization by Subclassing**: Specialized entities (e.g. `Player`, `Enemy`, `Missile`, `BouncingBall`, `Snake`, `FloatingScore`) MUST extend `Vehicle` (or another `Vehicle` subclass).
5. **Reynolds Steering Formula**:
   $$\vec{F}_{\text{steering}} = \text{truncate}(\vec{V}_{\text{desired}} - \vec{V}_{\text{current}}, f_{\max})$$
   Never directly teleport positions; always apply steering forces through `applyForce(force)`.
6. **Zero Acceleration at End of Frame**: `this.acc.set(0, 0)` must always conclude `update()`.
7. **Always Execute `update-readme` & Update `HANDOFF.md`**: Mandate from user: "tjr tu l'execute". After EVERY single code edit, class creation, or task step, ALWAYS update `HANDOFF.md` and ALWAYS execute `node scripts/update-readme.js` systematically.

## p5.js Best Practices
- **Lifecycle**:
  - `preload()`: Only asset loading (`loadImage`, `loadSound`).
  - `setup()`: Canvas creation (`createCanvas(windowWidth, windowHeight)`), event hooks, entity instantiations.
  - `draw()`: Background clear, `applyBehaviors()`, `update()`, `edges()` / boundaries, `show()`.
  - `windowResized()`: Always resize canvas dynamically.
- **Rendering Isolation**: Every `show()` method MUST wrap styling and transformations between `push()` and `pop()`.
- **Garbage Collection Efficiency**: Avoid allocating vectors repeatedly inside `draw()` loops. Re-use existing vectors or mutate in-place (`.set()`, `.mult()`, etc.).
- **Visual Debugging**: Maintain a static flag `Vehicle.debug` toggled by pressing key `'d'`. Draw wander circles, projected points, avoidance boxes, and force vectors in debug mode.

## Key Files & Documentation
- Full Architectural Blueprint & Reynolds Catalog: [ARCHITECTURE.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/ARCHITECTURE.md)
- Multi-AI Continuity & Session State: [HANDOFF.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/HANDOFF.md)
- p5.js Coding Guidelines: [docs/P5_BEST_PRACTICES.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/docs/P5_BEST_PRACTICES.md)
- Automated README Updater: `node scripts/update-readme.js` or `npm run update-readme`
