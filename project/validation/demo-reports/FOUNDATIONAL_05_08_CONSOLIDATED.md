# Phase 5G06.6 — Foundational Laboratory: Final Demonstrations

## Purpose

Four demonstrations complete the foundational physics laboratory without replacing any shared physics-engine code.

| Demo | Underlying module | Demonstrated | Model boundaries |
|---|---|---|---|
| 11 — Tipping and support | `engine/pedestal-tipping.js`, `engine/contact-geometry.js` | Support polygon, gravitational torque, pivot inertia, pivot-driven falling | Initially horizontal uniform rectangle; fixed, nonslipping pivot; no post-tip collision |
| 12 — Moving support and tension | `engine/suspension.js` | Horizontal/vertical rail motion, forced pendulum angle, instantaneous suspension tension | One rigid, massless rope; slack-stop logic; no distributed rope dynamics |
| 13 — Numerical integration | Harmonic oscillator equations; explicit Euler and semi-implicit Euler–Cromer benchmark | Timestep-sensitive phase and energy errors against analytic cosine solution | Isolated numerical teaching benchmark; not a new game integrator |
| 14 — True rolling versus sliding | `engine/rolling-contact.js`, `engine/body.js` | Contact-point slip, static and kinetic friction impulse, translational and angular velocity | Uniform circular disk on flat surface; prescribed normal support impulse; no deformation or slope/contact transitions |

### Demo 10 clarification and improvement

The friction laboratory uses `engine/contact-friction.js` and computes **sliding only**. It now shows distance markers in the stationary world under its camera-followed disk, making horizontal displacement visible. Its disk does **not** spin because no rotational contact dynamics are solved. Demo 14 is the separate demonstration in which the painted spoke follows physical angular velocity.

## Verification

- Local JavaScript test-runner: Demo 11: 10/10, Demo 12: 10/10, Demo 13: 10/10, Demo 14: 10/10.
- New and modified JavaScript syntax checked with Node.js.
- Existing physics modules are unchanged.
- Browser visual/UI acceptance and full regression suites remain required on installation.

## Architecture

New demo pages use a shared `demos/foundations-runtime.js` and `demos/foundations.css`, with all laboratory-specific presentation code below `project/demos/`. Shared production physics modules stay in `project/engine/`. Each page offers a timed run, continuous run, in-place parameter adjustment, equations beneath the simulation, and an actual in-page test-result dialog. Chapter and chamber browsing both use `project/demos/demo-catalog.json`.

## Future work

The planned PHYS 311 advanced physics packages G07–G10 remain independent of these foundational labs. A complete Taylor textbook companion and the sandbox workshop are post-submission wishlist projects, not claims of completed capabilities.
