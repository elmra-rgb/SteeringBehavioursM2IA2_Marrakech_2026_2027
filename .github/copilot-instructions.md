# GitHub Copilot Instructions - Steering Behaviors (p5.js)

## Project Summary
This repository implements Craig Reynolds' Steering Behaviors (*GDC 1999: "Steering Behaviors For Autonomous Characters"*) using **p5.js** for the Master 2 IA2 curriculum.

## Mandatory Architectural Guidelines
- **One Class Per File**: Never declare more than one class per file. File name must reflect the class name.
- **Universal Vehicle Model**:
  - Every animated entity in the canvas is a `Vehicle` (direct instance or subclass).
  - Even static entities (e.g. `Obstacle`, `Target`, `Food`, `Wall`) MUST be instances or subclasses of `Vehicle` (e.g., `this.maxSpeed = 0;`).
  - Specialized objects (`Player`, `Enemy`, `Missile`, `Snake`, `BouncingBall`) must be implemented as `class X extends Vehicle`.
- **Reynolds Steering Implementation**:
  - $\vec{F}_{\text{steering}} = \text{truncate}(\vec{V}_{\text{desired}} - \vec{V}_{\text{current}}, f_{\max})$.
  - Forces are applied with `applyForce(force)`.
  - Velocity is integrated and capped by `maxSpeed`.
  - `this.acc.set(0, 0)` is strictly required at the end of each `update()` call.

## p5.js Conventions
- Encapsulate all transformations and visual styles inside `push()` and `pop()` in `show()`.
- Use `preload()` strictly for media loading, `setup()` for canvas and object initialization, and `draw()` for per-frame orchestration.
- Implement debug views governed by `Vehicle.debug` toggled by pressing key `'d'`.
- Avoid object allocation churn inside 60 FPS `draw()` loops to protect the Garbage Collector.

## References & Post-Operation Workflow
- See `ARCHITECTURE.md` for full Reynolds behavior algorithms.
- See `HANDOFF.md` for project status and AI agent continuity.
- **Mandatory**: ALWAYS update `HANDOFF.md` after EVERY operation.
- **Mandatory**: ALWAYS execute `node scripts/update-readme.js` after EVERY modification or addition ("tjr tu l'execute").
