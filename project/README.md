# The Burial Shaft — PHYS 311 Computational Physics Project

An Egyptian archaeology–themed physics game about moving vulnerable artifacts safely through burial chambers using ropes, moving supports, motorized hoists and realistic constraints.

**Play:** https://agbutk1993.github.io/phys311/project/  
**Source:** https://github.com/AGBUTK1993/phys311  
**Numerical evidence:** [VALIDATION.md](VALIDATION.md) · [progress log](PROGRESS.md) · [decisions](DECISIONS.md)

## What it does

In the first four chambers, operate a suspended load, control swing and rope tension, and deliver it safely. Advanced Hoist introduces rigid-body lifting and contact. Canopic Jar Hoist uses a motor, supporting ropes and a platform carrying four jars; safe delivery requires a stable touchdown with both ropes intact and all jars retained. Chamber Select links to a Physics Laboratory of standalone numerical demonstrations.

## The physics and numerical integration

The initial suspended load follows a moving-pivot pendulum. With angular displacement θ from downward vertical, support acceleration (aₓ, aᵧ), length L, gravity g and angular damping γ:

`θ̈ = -[(g+aᵧ) sin θ + aₓ cos θ]/L - γ θ̇`.

The computed rope tension is `T = m[L θ̇² + (g+aᵧ) cos θ - aₓ sin θ]`. The constrained model stops when T is not positive, rather than silently pretending that a rope can push. In a fixed-support conservative run, `E = ½ m L² θ̇² + mgL(1-cos θ)`.

The suspension engine uses a fixed physics step (normally **1/240 s**) and a half-step/angular Verlet-style method with split exponential damping. The live motor can add or remove mechanical energy; the conservative test fixes the pivot and removes damping. The later hoist modules add rigid-body translation/rotation, spring/segmented ropes, pulley and winch load torque, friction/contact, and cargo reactions. These models have differing levels of coupling; see the limitations.

## Validation table (measured, not illustrative)

| Experiment | Conditions | Analytic target or interpretation | Measured |
|---|---|---|---|
| Small-angle pendulum | L=3 m, g=9.81 m/s², θ₀=0.05 rad, DT=1/240 s | T=3.474609414 s | T=3.475144182 s (**0.01539%** error) |
| Conservative pendulum energy | Fixed pivot, damping=0, 60 s, 14,400 steps | Max relative drift <0.1% proposal target | **0.00141898%** |
| Convergence | 10 s, fixed pivot; DT=1/60…1/960 s | Second-order behavior | Coarse error ratio **4.046946**, order **2.01683** |
| Damping work ledger | Fixed pivot, γ=0.35 s⁻¹, 60 s | Mechanical energy lost ≈ integrated dissipative work | Loss **1.173281227 J** vs ledger **1.173264245 J** |
| Canopic Jar Hoist regression | Local/browser integration suite | Checks for specific model and gameplay invariants | **75/75 reported passing** in browser; distinct from the four numerical studies above |

Supplementary headless checks using the existing point-body engine measured **500/500** resolved isolated collision impulses, maximum relative momentum error **1.93327×10⁻¹⁵**, and no positive kinetic-energy gain. In a 20 s spring test at DT=0.01 s, maximum energy drift was **458.865% (Euler)**, **1.51511% (Euler–Cromer)**, and **0.0227548% (Velocity Verlet)**. A separate 4/8/12/16-body collision stress survey reached **60 resolved contacts** in the 16-body case, with peak **23 contacts per timestep** and maximum absolute momentum discrepancy **4.09430×10⁻¹⁵ kg·m/s**. These values characterize specified tests, not every chamber or a global worst case.

See [VALIDATION.md](VALIDATION.md) for methods, full DT and stress tables, and model limitations. Reproduce from the repository root with `node project/convergence.js`, `node project/final-validation-headless.js`, and `node project/assignment13-additional-validation.js`.

## Visitor controls and what to notice

Select a chamber from the main menu. In the original suspended-load chambers, use the on-screen target controls and the in-game Controls help to move the support, adjust rope length where available, pause, restart and manage the chamber. In Canopic Jar Hoist, select a rope model, use the labeled **Raise/Lower** buttons or W/S keys, and watch how rope tension, platform angle, shifting jars, and pedestal contact respond. Navigation, restart, and escape/pause behavior follow the on-screen menus; use the labeled controls rather than assuming an undocumented shortcut.

**What to notice:** a load's position alone is not enough for safe delivery. Support acceleration, swing speed, tension and the platform's changing center of mass determine whether the rope holds and the cargo arrives intact.

## Architecture

- `engine/` — physics objects, timestepping, suspension, rigid-body forces, rope/winch and cargo/contact coupling, without canvas drawing.
- `render/` — the canvas camera, scene renderer, physical markers and diagnostic visuals.
- `main.js`, `scenes.js`, `lift-levels.js` — game loop, chamber selection, controls, goals and progression.
- `integration/` — Canopic Jar Hoist trial, delivery evaluation, browser test dashboard and persistent results.
- `demos/` — educational laboratory gallery; models vary in their level of integration with the main game.
- `validation/`, `physics-validation-5f.js` and related suites — regression tests and engineering reports.

## How to run

Clone https://github.com/AGBUTK1993/phys311 and serve the repository with VS Code Live Server or another local HTTP server (ES modules do not work reliably via `file://`). Open `/project/index.html`. Use Node.js for headless scripts:

```sh
node project/convergence.js
node project/final-validation-headless.js
node project/assignment13-additional-validation.js
```

## Known limitations

The original suspension model assumes a taut massless segment and stops on slack; later dynamic-rope models remain specialized. Not every G01–G10 demonstration is fully coupled to every chamber. The integrated hoist uses staggered force coupling, and jars are constrained while supported on its board rather than independent general-purpose contact bodies. Full rope wrapping, collision stacking, free-flight jar impacts and material fracture are future research/development. An earlier iPhone layout had overlapping controls and an orientation-induced canvas distortion; these were corrected with mobile-only CSS and were retested by the author on an actual iPhone in portrait, landscape and after rotation on November 29, 2026. Small presentation differences remain across orientations. The on-canvas **1 m** distance bar was visually verified. A performance/body-count degradation threshold is not established. The measured stress tests cover specified 4–16-body configurations and are not a universal worst-case guarantee. See [VALIDATION.md](VALIDATION.md) for numerical boundaries.

## References and project credits

Physics reference: John R. Taylor, *Classical Mechanics* (2005), especially Chapters 3–5 and 10 for center of mass, energy, oscillations, and rigid-body rotation. Numerical validation follows the PHYS 311 course assignment requirements. The measured headless results were reproduced in a local Node.js terminal, and the 75 integration checks were confirmed in the browser. 

**Development assistance:** OpenAI's ChatGPT was used for assistance with JavaScript development, physics implementations, debugging, and automated testing. I directed the project's design and development goals, selected and evaluated features, conducted testing, and reviewed the simulation results. I did as much coding as I could, but had help learning and figuring out the coding concepts I used. 