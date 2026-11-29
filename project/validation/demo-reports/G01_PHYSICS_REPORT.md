# Phase 5G — G01: Nonuniform Mass Distributions

**Status:** IMPLEMENTED / LOCAL TESTS PASS; awaiting in-browser verification.

## Objective
Represent a rigid rectangular substrate with one or more rigidly bonded concentrated internal masses. Calculate total mass, centre of mass, and rotational inertia; feed the exact composite properties to the existing `Body` rigid-body integrator.

## Mathematics (SI units)
For substrate mass M, dimensions w × h, centre (x0,y0), and inclusions mi at (xi,yi):

- Total mass: `m = M + Σ mi`.
- Centre of mass: `r_COM = (M*r0 + Σ mi*ri)/m`.
- Substrate intrinsic inertia: `I0 = M*(w²+h²)/12`.
- Composite inertia at COM: `I_COM = I0 + M*|r0-r_COM|² + Σ mi*|ri-r_COM|²`.
- At the design origin: `I_origin = I_COM + m*|r_COM|²` (parallel-axis theorem).
- Design point to body-local position: `r_local = r_design - r_COM`.
- Net torque from force at design point: `τ = (r_design-r_COM) × F` in the body frame.

Body world position **represents COM**, not the geometric centre. This is critical to avoid applying artificial torques. Existing `stepRigidBody` then uses `α = τ/I_COM` and `a = F/m`.

## Demonstration
The browser demo uses a 4 kg, 2×1 m uniform rectangle and a movable 0–4 kg concentrated inclusion. The same vertical 12 N force acts at the geometric centre in the absence of gravity/contact. Vary mass/position; view COM/inertia/initial angular acceleration and the numerical free-body response. The uniformly weighted case does not rotate; offset mass does.

## Scope/limitations
- Concentrated inclusions are *point masses* with zero intrinsic moment. This is deliberate for G01; G02/G03 can add multiple finite-sized cargo bodies and contact.
- The substrate remains a uniform rectangle, with inclusions assumed perfectly bonded; no shifting, deformation, or fracture.
- Computed properties are connected to the existing Body integrator for the standalone demo/test scenario. Chamber 05's pedestal contact geometry assumes body reference at its geometric centre and must be adapted before nonuniform bodies are enabled inside the existing game loop. This package **does not** claim that Chamber 05 already supports shifted COM in its collision solver.
- The force-only demo intentionally excludes gravity and collision contacts. This isolates torque response; it is not a full lifting rig.
- All current playable chambers remain untouched. The new module provides the future integration API.

## Validation
18 deterministic G01 checks cover symmetric/asymmetric COM, parallel-axis theorem, translated coordinate origin, two-axis COM, body inertia and inverse inertia, force and torque, attachments, rigid-body solver response, input validation, and no-inclusion compatibility.

Local Node test: 18/18 PASS (2026-11-28). Browser suite and previous regression suites to be checked by student.

## Evidence / expected commit
- `project/validation/screenshots/phase5G01_mass_demo.png`
- `project/validation/screenshots/phase5G01_18_checks.png`
- Commit after browser validation: `Phase 5G G01: Add composite mass distribution physics and validation`

## Next
G02: Multiple artifacts and compound loads, with finite-sized cargo dynamics. Update `PHYSICS_BACKLOG.md` G01 status to VALIDATED only after browser checks.
