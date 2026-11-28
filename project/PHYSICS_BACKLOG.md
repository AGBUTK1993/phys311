# The Burial Shaft — Physics Development Backlog

**Planning baseline:** 2026-11-28. This is a proposed plan, not a claim of implementation.

## Status vocabulary
- `PLANNED`: not yet scheduled for implementation.
- `PARTIAL`: relevant standalone code/tests exist; gameplay integration incomplete.
- `IN PROGRESS`: work underway.
- `VALIDATED`: integrated behavior and automated tests confirmed.
- `DEFERRED`: deliberately postponed, not discarded.

## Immediate closure (Phase 5)
| ID | Package | Status | Exit criteria |
|---|---|---|---|
| 5E.6-close | Close existing integration milestone | IN PROGRESS | Save/reset verified, PROGRESS updated, commit/push |
| 5E.7 | Integration audit | PLANNED | Differences, unsupported behaviors, and regressions documented; actual integration defects fixed |
| 5F | Physics verification and documentation | PLANNED | Numerical tests, assumptions, scope, and presentation-ready methods/results |

## Physics expansion (provisional Phase 5G)
**Required minimum:** G01–G10; user specified artifact-specific physics/multi-object transport, realistic ropes and winches, and heavy bodies/friction/tipping as the minimum.

| ID | Feature | Priority | Current assessment | Core tests / demonstration |
|---|---|---|---|---|
| G01 | Nonuniform mass distributions, off-center COM and inertia | REQUIRED | PLANNED | Analytical COM and inertia; torque response |
| G02 | Multiple artifacts, compound loads | REQUIRED | PLANNED | Sum mass/COM, relative motion, load sharing |
| G03 | Cargo platforms, sliding loads and stability | REQUIRED | PLANNED | Platform-vessel contact, tipping, constraints |
| G04 | Material-based rope elasticity, damping, tensile strength | REQUIRED | PLANNED | Constitutive response, force/strain, break boundary |
| G05 | Distributed rope mass, sag, wave/dynamic tension | REQUIRED | PLANNED | Static sag, convergence, energy, force propagation |
| G06 | Dynamic winches, motor torque and inertia | REQUIRED | PLANNED | Torque-speed, work/energy, acceleration |
| G07 | Pulleys, mechanical advantage, bearing friction | REQUIRED | PLANNED | Tension differences, torque balance, efficiency |
| G08 | Integrate friction, sliding and rolling | REQUIRED | PARTIAL (standalone models) | Static/kinetic transitions, energy dissipation, sticking |
| G09 | Full tipping, pivoting, falling and recontact | REQUIRED | PARTIAL (standalone models) | COM threshold, dynamic pivot, impacts |
| G10 | Heavy artifacts / sarcophagus support scenarios | REQUIRED | PLANNED | Multiple attachments, handling loads, stability |
| G11 | More than two independently loaded ropes | ADDITIONAL | PARTIAL (two-rope model) | Load distribution, independent failure cascades |
| G12 | Obstacles, slopes, walls, generalized contact geometry | ADDITIONAL | PLANNED | Impact/penetration, contact normals, slopes |
| G13 | Multi-rigid-body impacts and persistent contacts | ADDITIONAL | PLANNED | Momentum/energy, stability, stacked contacts |
| G14 | Rope rubbing/wrapping across surfaces | ADDITIONAL | PLANNED | Variable direction, contact, friction and wrap geometry |
| G15 | Material deformation and physical damage models | ADDITIONAL | PLANNED | Constitutive deformation, energy accounting |
| G16 | Fracture/fragmentation | ADDITIONAL | PLANNED | Failure thresholds, fracture energy and fragments |
| G17 | Shape-dependent drag / air resistance | ADDITIONAL | PLANNED | Velocity regimes, terminal speed, energy loss |
| G18 | Rope entanglement / complex interactions | ADDITIONAL | PLANNED | Contact/topology changes; stability |

## One-package protocol
1. Define physical assumptions, units, and acceptance tolerances.
2. Implement behind a feature flag or within a controlled demonstration; preserve previous gameplay.
3. Add deterministic automated tests (analytic cases, invariant checks, edge cases, parameter sweeps, convergence checks when applicable).
4. Add a short player-visible demo; run full regression suite automatically.
5. Record measured results, screenshots/report, model limits, and commit reference in PROGRESS.md.
6. Mark status VALIDATED only when integration and regression checks pass.

## Dependency order (proposed)
- G01 -> G02 -> G03 -> G10
- G04 -> G05 -> G06/G07 -> G10/G11/G14/G18
- G08 -> G09 -> G10; G08/G12 -> G13 -> G15 -> G16
- G17 can be independent

## Scope safeguards
- No feature is discarded solely to accelerate development.
- Distinguish analytically proven behavior from numerical approximation and from gameplay calibration.
- Document archaeological evidence separately from physically plausible reconstruction.
- Complexity estimates are not deadlines or fixed package counts.

## Decision log
| Date | Decision | Rationale |
|---|---|---|
| 2026-11-28 | Finish three current Phase 5 packages before expansion | Preserve stable integrated baseline |
| 2026-11-28 | G01–G10 constitute required minimum expansion | User prioritizes artifact physics, rope/winch realism, heavy-body behavior |
| 2026-11-28 | G11–G18 remain available for selection | Keep all discussed physics ideas visible |
