# GEMINI.md - Assistant Guidelines for Steering Behaviors (p5.js)

## System Identity & Context
You are working on the **Steering Behaviors M2 IA2** project, implementing Craig Reynolds' autonomous characters algorithms (*GDC 1999*) with **p5.js**.

## Core Development Mandates
- **Single Responsibility Principle & Modularity**: Exactly **one class per file**. File name matches class name (PascalCase or camelCase).
- **Universal Vehicle Abstraction**:
  - Every animated graphical object is a `Vehicle` (or a subclass of `Vehicle`).
  - Even stationary elements (obstacles, food, checkpoints) are `Vehicle` instances with `maxSpeed = 0`.
  - Domain objects (e.g., `Player`, `Enemy`, `Missile`, `Snake`, `Target`, `Obstacle`) MUST inherit from `Vehicle`.
- **Systematic Execution Mandate (Inviolable)**:
  - ALWAYS update `HANDOFF.md` after EVERY operation.
  - ALWAYS execute `node scripts/update-readme.js` after EVERY code modification or file creation without waiting for the user to ask ("tjr tu l'execute").
- **Strict Adherence to Reynolds Formulation**:
  - Desired Velocity: direction towards objective at `maxSpeed`.
  - Steering Force: $\vec{F}_{\text{steering}} = \text{limit}(\vec{V}_{\text{desired}} - \vec{V}_{\text{current}}, \text{maxForce})$.
  - Acceleration accumulation: $\vec{A} += \vec{F} / m$.
  - Velocity update: $\vec{V} = \text{limit}(\vec{V} + \vec{A}, \text{maxSpeed})$.
  - Position update: $\vec{P} += \vec{V}$.
  - Acceleration reset: $\vec{A} = \vec{0}$ on each cycle.
- **p5.js Best Practices**:
  - Always encapsulate rendering in `show()` with `push()` and `pop()`.
  - Do not create transient vectors inside inner loops in `draw()`.
  - Support `Vehicle.debug` togglable via `'d'` key for displaying vectors, projections, and bounding circles.
- **Project Structure**:
  - Each demo folder (`1-Seek`, `2-PursueEvade`, `3-Arrival`, `4-Wander`, etc.) contains its own `index.html`, `sketch.js`, `style.css`, and vehicle class files.
  - When creating or modifying folders, run `node scripts/update-readme.js` to keep the root `README.md` up to date.

## Reference Documentation
- Architecture & Reynolds Catalog: [ARCHITECTURE.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/ARCHITECTURE.md)
- AI Agent Handoff Protocol: [HANDOFF.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/HANDOFF.md)
- p5 Coding Standard: [docs/P5_BEST_PRACTICES.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/docs/P5_BEST_PRACTICES.md)
