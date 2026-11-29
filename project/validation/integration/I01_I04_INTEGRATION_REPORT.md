# The Burial Shaft — I01–I04 Combined Integration Trial

**Source baseline:** `project_ZIP_18.zip` (November 29, 2026).

**Status:** Implementation and local numerical checks complete; browser acceptance and gameplay regression **not yet confirmed**.

## What this package actually does

**I01 — Architecture.** Adds `engine/integrated-rig.js` as a separate, deterministic, fixed-timestep (`1/240 s`) integrated world. Does not rewrite original `SuspensionWorld`, Advanced Hoist, storage keys, or user settings. Each test creates a new world so no persistent progress is touched.

**I02 — Lifting machinery.** A real drum degree of freedom receives a motor torque-speed law from the existing G06 winch module, motor inertia and strand geometry from G07 pulley parameters, and reaction torque from the sum of both independent material-rope top tensions. Each rope draws stiffness, damping, tensile limit, wear and irreversible breakage from G04 material-rope functions. Distributed rope **self-weight** contributes a quasi-static correction at each end. This DOES NOT integrate G05's full moving 1-D rope segments or a 2-D flexible cable into the motor loop.

**I03 — Artifacts and contact.** The platform and four artifacts form a COM/inertia calculation via G02 compound-load functions. When unsecured, the G03 board-relative slip function changes cargo positions, and the integrated body recalculates mass and inertia. The same rigid body experiences both rope forces and horizontal-pedestal impact, via the existing rectangle contact detector, active-set impulse response and penetration correction. Cargo contact is still **one-way constrained sliding**; reaction torques due to moving cargo, mutual jar impacts, tumbling and fully general contacts are NOT solved. That is an explicit physical limitation, not a verified multibody coupling.

**I04 — Playable acceptance.** Adds a self-contained **Integrated Hoist Trial** reachable from the main Chamber Select overlay. Player can start/pause, hold W/S or arrows to drive a load-bearing winch, compare material / wear / friction, lower the board, and test delivery with preserving cargo and ropes. Readouts show load mass, moment of inertia, rope tension, impacts and velocity. A modal and standalone test dashboard execute the actual I01–I04 integration checks. This is deliberately not stored as another scored chamber; original progress continues to mean Chambers 01–05 only.

## Physics conventions and caveats

- SI units, x right and y up, positive body angle counterclockwise.
- The two suspension lines are straight tension-only Kelvin–Voigt members, not a segmented rope wave solver. Material constants and fiber labels are illustrative (not calibrated historical rope measurements).
- Motor angular acceleration is computed from drive minus drum friction and measured reaction load torque, avoiding double-counting reflected payload inertia. Motor and body use a staggered explicit force update at fixed timestep; accuracy and stiff transitions need further convergence and coupling tests.
- Rope mass is approximated quasi-statically (one-half weight at the payload attachment; full rope weight in the pulley support reaction) rather than giving rope segments independent inertial degrees of freedom.
- Cargo relative motion uses a constrained slider-on-tilted-board model. Updating the composite rigid-body COM as cargo shifts is a kinematic approximation; the full platform/cargo reaction impulse problem is NOT solved. Board geometry is an approximate collision envelope.
- Contacts are on a stationary one-sided horizontal top with at most two active normal contacts; no general polygon collision, frictional impact or CCD.
- No rolling-surface response, rope wrapping, pulley bearing-body contact, general toppling release, multibody impact, or advanced fracture prediction is claimed.
- A basic `impactEnergy` readout is an exposure metric, not a fracture predictor.
- The old four tutorial scenes and Advanced Hoist remain running their existing, separately tested solvers. Only the new experimental scene couples the specific mechanisms listed above.

## Verified locally

- `20/20` new numerical checks in `project/integration/integration-tests.js`, including equilibrium, commanded lifting/lowering, real contact response, separate left-rope wear failure, cargo movement, finite state, and isolated snapshots.
- Prior 5F numerical suite: `15/15` when called locally.
- JavaScript syntax on new modules and related asset paths.

## Remaining acceptance before closure

1. Open Chamber Select > Integrated Hoist Trial, confirm new page, no console exceptions and back navigation.
2. Start and hold Raise; height increases. Hold Lower; board contacts pedestal; readouts update.
3. Reset and set left-rope condition to 15%; observe one-sided failure (other rope should not be automatically marked broken).
4. Run I01–I04 checks in the modal AND standalone test page; record displayed totals.
5. Verify Chambers 01–05 and their saved progress are unchanged, then rerun baseline physics and progress suites in Chrome.
6. Commit only after live-browser acceptance. Existing personal screenshots do not need to be recreated.

## Further integration required for ALL G01–G10 to share a physically complete model

- Replace the quasi-static rope-weight correction with G05 segmented rope dynamics and a stable winch/rope constraint coupling.
- Bidirectionally couple G03 loose cargo, board tilt, frictional reaction and collision impulses.
- Integrate G08 rolling and G09 tipping/contact-transition behavior into the SAME playable world, not only independent lab runners.
- Validate stability and convergence under mixed modes, two-way impulse coupling and altered mass geometry.
- Decide which upgraded mechanics should replace legacy behavior in story Chambers 01–05, and how to score/unlock new challenges without overwriting saves.

This report is deliberately scoped to the implementation in this ZIP rather than claiming all remaining physics is done.
