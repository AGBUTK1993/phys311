# Foundational 04 — Static and Kinetic Friction

Physics source: `project/engine/contact-friction.js` (existing experimental sliding-friction module).

Model: disk translates horizontally on an effectively wide, fixed horizontal pedestal. At contact, normal force is supplied as `N = mg`. Static resistance `|F_s| ≤ μ_s N`; kinetic friction magnitude `μ_k N` opposes slip. Discrete stopping rule prevents velocity reversal when friction can arrest motion in one step. Semi-implicit Euler uses `Δt = 0.002 s`. This **does not** simulate rolling, dynamic normal-force coupling, or general slipping/tipping contact.

This demo supports a four-second timed run and continuous animated playback with force, mass and coefficients adjustable during continuous running; initial velocity is a resettable initial condition. Live equations use MathML beneath the simulation and controls. The modal executes actual automated physics checks.

Verification: 16 dedicated test cases in `project/demos/demo10/friction-tests.js`; browser acceptance required. Existing baseline checks must also remain green.
