# CODEX.md - OpenAI Codex & GPT Guidelines

## Project Context
Steering Behaviors simulation platform based on Craig Reynolds' seminal 1999 GDC paper (*"Steering Behaviors For Autonomous Characters"*), built with p5.js for Master 2 IA2 (Marrakech).

## Inviolable Architectural Principles
1. **One Class per File**: Each class must have its own separate `.js` file.
2. **Every Animated Entity is a Vehicle**: Every animated element in the simulation is an instance of `Vehicle` or a subclass of `Vehicle`.
3. **Fixed Elements are Also Vehicles**: Elements such as obstacles, barriers, or static targets must inherit from or instantiate `Vehicle` (with `maxSpeed = 0`).
4. **Domain Specialization via Subclassing**: `Player`, `Enemy`, `Missile`, `Obstacle`, `Snake`, `Target`, `BouncingBall`, etc., must all extend `Vehicle`.
5. **Reynolds Steering Calculation**:
   - `desiredSpeed = p5.Vector.sub(target, this.pos).setMag(this.maxSpeed);`
   - `steeringForce = p5.Vector.sub(desiredSpeed, this.vel).limit(this.maxForce);`
   - Reset acceleration at end of frame: `this.acc.set(0, 0);`.
6. **Mandatory Post-Operation Execution**:
   - ALWAYS update `HANDOFF.md` after each operation.
   - ALWAYS execute `node scripts/update-readme.js` systematically after any change.

## p5.js Code Quality Standards
- Isolate drawing state using `push()` and `pop()` in all `show()` functions.
- Avoid unnecessary `new p5.Vector()` or `createVector()` allocations in `draw()`.
- Provide visual debug overlays with `Vehicle.debug` (toggled by the 'd' key).
- In `index.html`, declare `<script>` tags in correct dependency order: p5 -> Vehicle -> Subclasses -> sketch.js.

## Reference Documents
- Architecture & Behaviors Guide: `ARCHITECTURE.md`
- AI Continuity Protocol: `HANDOFF.md`
- p5 Best Practices: `docs/P5_BEST_PRACTICES.md`
- Dynamic README updater: `node scripts/update-readme.js`
