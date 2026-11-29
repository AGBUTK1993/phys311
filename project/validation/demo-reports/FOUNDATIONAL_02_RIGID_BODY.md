# Foundational 02 — Rigid-Body Forces and Torque

- Uses existing `engine/body.js` and `engine/vec2.js` rather than a duplicate solver.
- `Body.applyForceAtLocalPoint` gives both net force and torque; semi-implicit translation and `Body.stepRotation` advance the state.
- Adjustable mass, width, height, horizontal force, and local vertical attachment offset.
- Camera follows center of mass, plotting the last six seconds of unwrapped angle.
- No gravity, contact or collision in this isolated test.
- When mass/shape changes during continuous playback, linear and angular momentum are preserved across that parameter edit; this is an explicit idealized instantaneous edit, not a physical material transformation.
- Applied forces use world horizontal direction and a body-local attachment; as the body rotates, the torque changes. Equation readout reports instantaneous torque *at the initial orientation*, while acceleration varies over time.
- Interactive tests: 14 checks, including inertia, torque signs, motion, attachment transforms, momentum and invalid inputs.
- Browser acceptance required.
