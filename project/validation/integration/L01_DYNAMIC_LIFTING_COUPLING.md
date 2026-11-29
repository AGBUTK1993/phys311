# L01 — Distributed-rope / winch / pulley / artifact force coupling

**Status:** code complete; browser acceptance pending.

## Systems and coupling

- Uses the already established material-rope parameters from G04 (E, cross-section, damping, tensile strength, strain failure).
- Builds each cable as six elastic tensile segments with five moving interior masses and gravity, using world-space 2D node positions and an adaptive internal substep based on spring frequencies.
- Top node moves with the commanded drum/reeving position; the rope's **vertical upper-end reaction** is mapped into the generalized motor load torque (`r/n`).
- The lower node tracks a rotating attachment point on a rigid-body carrying platform. The rope's **actual lower-end force vector** is applied to the artifact at that attachment point, producing both translation and torque.
- Internal nodes evolve under Newton's second law, including rope's own gravity. No quasi-static weight force is added to the artifact in this mode (avoids double counting).
- Every segment has independently tracked stress, extension strain, peak tension, and irreversible failure; an upper segment can break without forcing the other entire rope to fail.
- Existing brake/anti-backdrive logic, cargo sliding, pedestal contact and 1/240-s outer timestep remain in place; old quasi-static rope mode is available as an explicit baseline for comparisons.

## Verification

The 24 previous integration tests and 16 new L01 coupling tests passed in a Node ES module run (**40/40**). Browser interaction, visual checks, all original game regression suites, and GitHub Pages deployment still require confirmation.

The L01 checks cover bead mass, internal force symmetry, end-force differences under gravity, moving beads, actual motor reaction, artifact force transmission, holding brake compatibility, irreversible and independent rope failure, model-selection A/B comparison, energy finiteness, long-run stability, and invalid-parameter rejection.

## Limitations to record rather than conceal

1. The endpoints and motor are integrated with **staggered explicit coupling** (force lag about one game timestep), not a simultaneous globally implicit integrator. For stiff parameter regimes, numerical stability/convergence needs further study.
2. The 2D cable is an axial **mass-spring chain**: no bending rigidity, twisting, rope contact/obstacle wrapping, or realistic knot models.
3. Load-bearing strand count is a pulley/reeving **geometric and inertial approximation**; detailed spatial motion over actual rotating pulley surfaces is not coupled. G07's pulley rotational inertia and G06's motor torque-speed relation remain integrated as generalized forces.
4. The dynamic model is **not yet applied to the original five chambers**; it is selectable only in the integrated trial.
5. Cargo sliding and platform coupling, and rolling/tipping/recontact physics, remain separate integration packages.
6. Material property profiles are illustrative rather than validated historical archaeological measurements.

## Future extension contracts

Future G11–G18 additions should contribute forces and torques through well-defined body/constraint interfaces and expose conservation/energy terms, instead of directly overriding body positions. Fracture and deformation could require a more extensive structural solver, but existing contact and winch APIs can remain around it.
