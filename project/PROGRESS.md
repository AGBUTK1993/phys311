# Week 12 — Build Sprint Progress Log
**Project:** The Burial Shaft  
**Course:** PHYS 311 — Classical Mechanics I  
**Date:** November 22, 2026

## 1. MUST Tier Status

| Requirement | Status | Notes |
|---|---|---|
| Reuse Lab 10 engine, renderer, and controls | Done | The project retains the modular physics engine and rendering structure. |
| Implement suspension physics | Done | The suspended artifact responds to gravity and moving-support acceleration. Rope tension is calculated and monitored. |
| Playable first chamber | Done | The player can move the support horizontally and guide the artifact toward a delivery zone. |
| Keyboard-accessible interaction | Done | Keyboard shortcuts and HTML controls provide support movement, pause, restart, and other interactions. |
| Restart and pause | Done | Restart restores the chamber's initial conditions and resets the energy baseline. |
| Delivery goal | Done | The artifact must remain fully inside the zone below 0.2 m/s for one continuous simulated second. Successful delivery was demonstrated after introducing damping. |
| Tension monitoring | Done | Tension is displayed, and the suspension model handles rope-state limitations. |
| GitHub Pages deployment | Done | A public playable version has been deployed. |
| Instructions | Done | Instructions and gameplay controls are available through the interface. |
| Validation | Done | Conservative-energy and small-angle-period tests passed their stated tolerances. |
| Fixed timestep | Done | Physics uses an accumulator with a timestep of 1/240 s. CPU-throttling behavior was checked. |
| Debug instrumentation | Implemented; final audit pending | The HUD displays energy, drift, momentum, body count, contacts, maximum speed, and FPS. Final live-site verification remains. |

The playable MUST tier is implemented. Additional chambers and mechanics have also been developed, but they are not necessary to satisfy the original first-chamber scope.

## 2. Validation Results

### Test 1 — Small-Angle Suspension Period

A separate validation world was initialized with a fixed support, no damping, an initial angle of 0.05 rad, and a timestep of 1/240 s.

| Measurement | Value |
|---|---:|
| Expected period | 3.474609414 s |
| Measured period | 3.475144182 s |
| Completed periods measured | 17 |
| Relative error | 0.015390734% |
| Required tolerance | Below 1% |
| Result | PASS |

The measured period agrees closely with the small-angle prediction

\[
T = 2\pi\sqrt{\frac{L}{g}}.
\]

The remaining difference is consistent with the finite initial amplitude and numerical approximation.

### Test 2 — Conservative Energy

The support was held fixed, damping was disabled, and the simulation was run for 60 simulated seconds at a timestep of 1/240 s.

| Measurement | Value |
|---|---:|
| Initial energy | 1.173281 J |
| Final energy | 1.173265 J |
| Maximum relative energy error | 0.001414556% |
| Required tolerance | Below 0.1% |
| Result | PASS |

Mechanical energy was calculated using

\[
E=\frac12 mL^2\dot{\theta}^2+mgL(1-\cos\theta).
\]

The maximum measured error was well below the required tolerance.

### CPU-Throttling Check

With Chrome CPU throttling set to 4×, the conservative simulation completed 60 simulated seconds in approximately 60.53 seconds, measured manually with a stopwatch.

The displayed FPS stayed between 60.0 and 60.1 during the run. No noticeable lag or stuttering occurred.

The maximum relative energy error remained 0.001414556%, matching the earlier unthrottled result. This supports stable, approximately real-time operation under the tested conditions. It does not establish identical performance on every device or under every workload.

## 3. Scope Decisions

### Suspension Damping

**Planned:** Use an undamped suspended load and require it to remain fully inside the delivery zone below 0.2 m/s for one continuous simulated second.

**Did:** Added suspension damping at a rate of 0.35 s⁻¹, disabled in conservative mode. The delivery thresholds were unchanged.

**Why:** The undamped load continued swinging. Near the turning points, it slowed but overlapped the zone boundary; inside the zone, it moved too quickly. Damping allowed the normal gameplay test to reach successful delivery.

### Rope Mechanics and Controls

**Planned:** Use a fixed-length, taut-rope suspension model for the first chamber.

**Did:** Extended the model with adjustable rope length, slack and broken states, and multiple winch speeds while retaining the original suspension gameplay.

**Why:** These extensions allow the player to explore lifting, tension, and rope failure. They also make it necessary to distinguish ordinary gameplay from the restricted conservative test.

### Interface and Presentation

**Planned:** Provide understandable keyboard controls and a visible playable chamber.

**Did:** Grouped gameplay sliders into a control panel, added menu-based settings and diagnostics, and retained keyboard-accessible controls.

**Why:** These changes make the primary physics and gameplay settings easier to find without permanently covering the scene.

Mobile testing revealed overlapping controls in portrait orientation. This remains a known layout issue, not a completed mobile verification.

## 4. Diagnosed Problems and Fixes

### Problem 1 — Suspension Restart Failure

**Symptom:** The Burial Shaft scene initially failed to restart because `SuspensionWorld.updateBodyState()` referenced an undefined `pointer`.

**Cause:** User-interface logic had been included in the suspension physics update, creating a dependency on a variable not defined inside that model.

**Fix:** Reworked the method to update the physical state—position, velocity, tension, and forces—without depending on the pointer interface.

**Result:** The simulation restarted and the suspension scene became usable.

### Problem 2 — Invalid Negative Rope Tension

**Symptom:** An earlier high-acceleration suspension stress test produced a calculated minimum tension of approximately −33.507 N.

**Cause:** The original taut-rope equations could be evaluated outside their physical domain. A rope can pull but cannot exert a compressive force to keep a load constrained to a circular path.

**Fix:** Added rope-state handling for nonpositive tension rather than continuing to interpret the constraint as a physically valid taut rope. The expanded model also supports slack and broken states.

**Result:** The model now explicitly distinguishes taut suspension from cases in which the taut-rope constraint is invalid. The negative-tension measurement came from the earlier risk spike, not a new integrated-game regression test.

## 5. Week 13 Plan — SHOULD Priorities

1. **Verify and refine tension and speed indicators.** Confirm that gameplay readouts, energy diagnostics, and warnings remain clear during ordinary play and conservative testing.

2. **Add a motion trail if the remaining schedule allows.** This would make oscillation, release behavior, and changes in swing amplitude easier to observe.

3. **Refine adjustable challenge settings.** Test the existing controls and safe operating ranges before expanding gameplay difficulty.

Before adding new features, I will complete the required validation, documentation, presentation, and launch work. Mobile layout problems will be addressed after the required submission is secure.

## 6. Known Limitations

- Strong support acceleration can move the system outside the valid taut-rope regime.
- Support movement and damping exchange or remove energy; conservation should only be expected under the designated conservative conditions.
- Slack-rope recapture uses an idealized inelastic catch rather than modeling the full transient catch force.
- Floor and obstacle interactions are not fully modeled.
- Portrait mobile layouts currently have overlapping interface elements.
- The CPU-throttling result demonstrates performance only under the tested browser and hardware conditions.

The current beta provides a working interactive suspension-physics game, with successful validation of the two original proposal tests. The remaining work is primarily verification, documentation, and presentation rather than development of the core physics model.

### Phase 5A — Experimental rigid-body physics validation

- Implemented rotational inertia, torque integration, body-local attachment points, and combined translation/rotation.
- Added a separate tension-only elastic connector model supporting multiple attachments.
- Verified symmetric and asymmetric load sharing, slack behavior, and independent rope failure.
- Stiffness tests (30, 300, 3000 N/m) remained finite at dt = 0.01, 0.005, and 0.001 s.
- Maximum relative energy deviation increased substantially for stiff connectors; at 3000 N/m, it decreased from approximately 48.54% (dt = 0.01 s) to 2.79% (dt = 0.001 s).
- Conclusion: Stiff-rope dynamics require additional timestep and integrator validation before gameplay integration.
- The original playable suspension engine remains separate and unchanged by these experimental rigid-body modules.

### Phase 5B — Contact Geometry

- Added finite-size pedestal geometry.
- Validated circular contact and floating-point tangency tolerance.
- Implemented rotated-rectangle corner detection.
- Added polygon clipping to detect overlap with narrow surfaces.
- Implemented geometric support-footprint and center-of-mass checks.
- Preserved the original playable suspension mechanics.
- Contact detection is currently separate from collision response.
- Next: normal forces, friction, impacts, and stable resting contact.

### Phase 5C — Contact Physics

- Implemented isolated circular contact response with penetration correction and normal impulses.
- Validated restitution from 0 (inelastic) to 1 (elastic).
- Implemented experimental static and kinetic sliding friction.
- Validated stopping distance and frictional energy dissipation.
- Added frictional torque and sliding-to-rolling transition for uniform disks.
- Added geometric equilibrium assessment and fixed-pivot tipping for rectangular artifacts.
- Verified symmetry, pivot constraints, and numerical energy convergence.
- Preserved existing playable suspension mechanics.
- Limitations: contact modules remain experimental and separate; no general multi-contact rigid-body solver, dynamic normal-load distribution, or fully coupled rope/contact behavior yet.
- Next: Phase 5D — impact mechanics and artifact damage.

### Phase 5D — Experimental Impact and Artifact Condition

- Implemented analysis of collision impulse, incoming normal kinetic energy, restitution, and energy dissipation.
- Added configurable low/moderate/high impact-intensity classifications.
- Developed experimental artifact-vulnerability profiles with condition and geometry modifiers.
- Added cumulative impact tracking with duplicate-event rejection and separate artifact histories.
- Implemented configurable artifact-condition states, preservation scores, warnings, and gameplay failure recommendations.
- Validated the complete impact-to-condition pipeline.
- Preserved existing playable chamber mechanics.

Limitations:
- Vulnerability scales and failure thresholds are provisional gameplay parameters, not measured fracture limits.
- Condition scores do not predict physical cracks or material integrity.
- Automatic identification of distinct collision events remains to be implemented.
- Impact analysis currently focuses on circular bodies and immovable surfaces; generalized off-center rigid-body impacts require further work.
- New physics modules are still independent of the playable game.

Next: Phase 5E — Integration of experimental rigid-body, rope, contact, and artifact-condition systems into gameplay.


## Phase 5E.5-A — Playable Experimental Chamber (Complete)

**Status:** COMPLETE — Validated November 28, 2026.

### Implementation

- Created an isolated experimental physics chamber at `project/experimental-chamber.html`.
- Integrated rectangular rigid-body dynamics, gravity, two spring-based ropes, and physical pedestal contact.
- Added a movable suspension rail with horizontal and vertical controls.
- Implemented keyboard and on-screen movement controls.
- Added wide and narrow pedestal configurations.
- Added live measurements for rope tensions, artifact position, vertical velocity, orientation, and contact events.
- Added automated validation checks within the experimental chamber.
- Corrected initial control-focus problems and adjusted rope stiffness to permit lifting the artifact after landing.
- Preserved the existing four playable chambers and their original physics implementation.

### Validation

- All eight manual hotfix verification checks passed.
- Automated experimental chamber validation: 12/12 PASS.
- Confirmed the rectangular artifact can be lowered onto the pedestal and lifted again.
- Confirmed that the artifact responds to horizontal and vertical rail movement.
- Confirmed stable pedestal support and suspended operation in the browser.
- No failures reported during the completed manual verification.

### Validation Screenshots

- `project/validation/screenshots/phase5E5A_pedestal_contact.png`
- `project/validation/screenshots/phase5E5A_suspended_crate.png`

### Known Limitations

- Experimental chamber remains separate from the four original gameplay chambers.
- More complex tilted landings, tipping, and asymmetric rope behavior require additional validation.
- Contact physics are not yet a complete general-purpose rigid-body collision solver.
- Artifact preservation and damage assessment are not yet fully integrated into the playable experimental chamber.

### Next Steps — Phase 5E.5-B

- Improve suspension and winch controls.
- Refine rope motion and visual feedback.
- Introduce controlled asymmetric suspension challenges.
- Improve interaction feedback and diagnostics.
- Perform gameplay regression testing before broader integration.


## Phase 5E.5-B — Experimental Chamber Gameplay Improvements

**Status:** COMPLETE — Validated November 28, 2026.

### Implementation

- Added Fine, Normal, and Fast winch gears.
- Implemented smoother rail acceleration and deceleration.
- Added a Center Rail control.
- Added live rope tension labels and visual tension meters.
- Added experimental asymmetric suspension by raising the right rope anchor.
- Added live gear, anchor-offset, and suspension feedback.
- Preserved the isolated experimental environment and original gameplay chambers.

### Validation

- Automated batch validation: 17/17 PASS.
- Confirmed working gear selection and rail movement.
- Confirmed live tension measurements and visual feedback.
- Confirmed asymmetric suspension produces observable artifact rotation.
- Verified the suspended crate remains controllable.
- No test failures visible in the submitted screenshots.

### Screenshots

- `project/validation/screenshots/phase5E5B_17_checks.png`
- `project/validation/screenshots/phase5E5B_gear_tension.png`
- `project/validation/screenshots/phase5E5B_asymmetric_suspension.png`

### Known Limitations

- Advanced tilted contact and asymmetric landing remain experimental.
- Rope tension indicators do not yet represent fully implemented rope-breaking behavior.
- Impact counts are cumulative and should be distinguished from current contact status.
- Artifact damage assessment is not yet fully integrated into the experimental chamber.

### Next — Phase 5E.5-C

- Integrate artifact condition and preservation scoring.
- Connect physical impacts to the damage-assessment pipeline.
- Introduce clear warnings and meaningful delivery outcomes.
- Validate repeated contacts without counting continuous resting contact as repeated damage.
- Preserve and regression-test the existing gameplay.

## Phase 5E.5-C — Artifact preservation and delivery evaluation

Completed browser validation for the experimental chamber preservation system.

### Added
- Collision-driven preservation tracking wired into actual landing events.
- Gameplay preservation model with demonstration artifact profiles:
  - Metal artifact
  - Stone artifact
  - Ceramic vessel
- Preservation percentage, exposure total, recorded landings, and filtered contacts UI.
- Delivery evaluation based on:
  - artifact positioned on pedestal
  - artifact settled
  - preservation above failure threshold
- Protection against repeated damage from persistent resting contact.
- Separate landing events counted only after real separation.

### Verified
- Full Batch C validation checklist passed in browser.
- Batch output reported BATCH PASS.
- Preservation panel updated correctly during testing.
- Delivery evaluation worked after settling on pedestal.
- Different artifact profiles showed different preservation outcomes.

### Notes
- Experimental chamber only; original chambers remain untouched.
- Model remains a gameplay preservation/exposure system, not a real fracture simulation.
- Existing contact-model limitations still noted for edge/tilted cases, but Batch C goals passed.


## Phase 5E.5-D — Delivery Objectives and Evaluation

**Status:** COMPLETE — Validated November 28, 2026.

### Implementation

- Added a visible delivery objective and requirements.
- Added delivery acceptance and rejection feedback.
- Added performance ratings based on preservation.
- Added an attempt summary showing preservation, impacts, time,
  and overall performance rating.
- Added Retry attempt functionality.
- Preserved the selected experimental setup when retrying.
- Extended automated validation from 25 to 32 checks.

### Validation

- Automated batch validation: 32/32 PASS.
- Confirmed successful delivery evaluation in the browser.
- Successful delivery achieved 87.3% preservation.
- Delivery received an "Excellent" performance rating.
- Confirmed the artifact was centered and stationary on the pedestal.
- Attempt tracking visible in the evaluation summary.
- All original automated validation checks remained passing.

### Screenshots

- project/validation/screenshots/phase5E5D_32_checks.png
- project/validation/screenshots/phase5E5D_delivery_accepted.png

### Known Limitations

- The experimental chamber remains separate from the main game.
- Tilted contacts and complex asymmetric landings require further work.
- Artifact preservation remains a gameplay exposure model rather
  than a physical fracture prediction.
- The experimental system has not yet been integrated into the
  original four playable chambers.

### Next Phase — 5E.6

Integrate validated experimental mechanics into the main game,
while preserving existing gameplay and maintaining regression tests.


## Phase 5E.6-A — Automated Physics Regression Testing

**Status:** VALIDATED — November 28, 2026.

### Implementation
- Added a browser-based automated physics regression dashboard.
- Consolidated experimental gameplay and physics validation.
- Added pass/fail summaries and expected-versus-observed results.
- Added failure filtering and JSON/CSV report exports.
- Preserved existing gameplay and physics implementations.

### Validation
- Full browser regression suite: 45/45 PASS.
- No failed checks reported.
- Dashboard screenshot saved:
  `project/validation/screenshots/phase5E6A_test_dashboard.png`

### Scope
- Existing regression tests cover experimental gameplay,
  rigid-body dynamics, rope mechanics, contact physics,
  and coupled support behavior.
- Additional integration and edge-case validation will be
  added as development continues.

### Next
Phase 5E.6-B — Integrate advanced physics into the main game.


## Phase 5E.6-B1 — Advanced Chamber Navigation

**Status:** COMPLETE — Validated November 28, 2026.

### Implementation
- Added 05 — Advanced Hoist (Physics Preview) to the
  main game's chamber-selection screen.
- Connected the fifth chamber to the experimental
  advanced-physics gameplay scene.
- Added navigation back to the main chamber-selection screen.
- Preserved the four original playable chambers.

### Validation
- All six browser integration checks passed.
- Advanced chamber appears in Level Select.
- Advanced chamber launches successfully.
- Return navigation works.
- Original chamber navigation remains functional.
- Physics regression dashboard remains passing: 45/45.

### Screenshot
- project/validation/screenshots/phase5E6B1_chamber_navigation.png

### Next
Phase 5E.6-B2 — Shared completion and preservation tracking.


## Phase 5E.6-B2 — Shared Progress and Chamber Cards

**Status:** COMPLETE — November 28, 2026.

### Implementation

- Integrated Advanced Hoist completion records with the main
  game's Level Select screen.
- Added persistent best preservation, rating, and accepted
  delivery count for Chamber 05.
- Updated Chamber 05 to use the same card layout as the
  four original chambers.
- Added persistent completion tracking for Chambers 01–04.
- Corrected Chamber 04's completion identifier to
  `upper-gallery`.
- Preserved existing physics and gameplay behavior.

### Validation

- All six browser integration checks passed.
- Advanced Hoist completion and best score persist.
- Chambers 01–04 retain completion after page reload.
- Advanced chamber navigation works.
- Save-system regression: 10/10 PASS.
- Physics regression: 45/45 PASS.
- No regression failures reported.

### Screenshot

- project/validation/screenshots/phase5E6B2_five_chamber_cards.png

### Next

Phase 5E.6-C — Deeper integration of advanced physics
into the main game.


## Phase 5E.6-C1 — Embedded Advanced Chamber

**Status:** COMPLETE — November 28, 2026.

### Implementation

- Embedded Advanced Hoist directly into the main game's interface.
- Preserved the existing advanced rigid-body and two-rope physics.
- Added in-game navigation back to Chamber Select.
- Connected successful delivery notifications to the main game.
- Retained persistent completion and best-preservation tracking.
- Preserved the original four chambers.

### Validation

- All six browser integration checks passed.
- Advanced Hoist launches within index.html.
- Physical pedestal contact and delivery evaluation work.
- Successful delivery showed 87.3% preservation.
- Previous 100.0% best preservation remained saved.
- Four accepted deliveries displayed correctly.
- Return navigation preserved Chamber 05 completion.
- Automated regression suites: 55/55 PASS.

### Screenshots

- project/validation/screenshots/phase5E6C1_advanced_in_game.png
- project/validation/screenshots/phase5E6C1_returned_progress.png

### Remaining Work

- Complete deeper integration between the advanced and original
  gameplay systems.
- Retain the validated advanced physics capabilities.
- Perform full integration and regression review in Phase 5E.7.


## Phase 5E.6-C2 — Independent Rope Failure and Testing Usability

**Status:** VALIDATED — November 28, 2026.

### Implementation
- Implemented independent left and right rope failure.
- Added configurable breaking strengths and peak-tension tracking.
- Broken ropes no longer transmit tension.
- Added rope failure warnings and delivery rejection.
- Improved initial rope suspension configuration.
- Added fixed gameplay viewport and independently scrolling controls.
- Added compact four-column validation results dialog.

### Validation
- Chamber 05 gameplay: 32/32 PASS.
- Full physics regression: 50/50 PASS.
- Saved-progress regression: 10/10 PASS.
- Independent left-rope failure confirmed in gameplay.
- Right rope remained intact after left-rope failure.
- Compact validation dialog displayed all 32 results without scrolling.

### Screenshots
- project/validation/screenshots/phase5E6C2_broken_left_rope.png
- project/validation/screenshots/phase5E6C2_rope_failure_tests.png
- project/validation/screenshots/phase5E6C2_validation_popup.png

### Next
Phase 5E.6 — Final integration work and review of
remaining differences between advanced and original gameplay.


## Phase 5E.6-C3 — Shared Results and Progress Management

**Status:** COMPLETE — November 28, 2026.

### Implementation

- Added persistent performance statistics for tutorial
  Chambers 01–04.
- Added completed-delivery counts and fastest successful
  delivery times.
- Recorded peak rope tension and maximum swing angle
  for successful tutorial deliveries.
- Preserved Chamber 05's separate artifact-preservation
  model, ratings, and accepted-delivery records.
- Added direct testing-dashboard links to the Advanced
  Hoist sidebar.
- Added Reset All Progress with confirmation.
- Kept existing physics engines and gameplay controls intact.

### Validation

- Physics regression suite: 58/58 PASS.
- Save-system regression suite: 10/10 PASS.
- Tutorial results and completion persistence verified.
- Advanced Hoist preservation records unaffected.
- Existing chamber navigation and controls verified.
- Full-game progress reset exercised by the developer.

### Screenshots

- project/validation/screenshots/phase5E6C3_58_checks.png
- project/validation/screenshots/phase5E6C3_results_cards.png

### Known Architecture Distinction

Chambers 01–04 currently retain their original suspension
physics model. Chamber 05 runs the advanced rigid-body
physics model. Shared results and navigation do not imply
identical underlying physics implementations.

### Next

Phase 5E.7 — Final integration audit and physics backlog
reconciliation.

Phase 5F — Baseline physics verification and documentation.

Phase 5G — Required advanced-physics expansion.


## Phase 5E.7 — Final Integration Audit

**Status:** VALIDATED — November 28, 2026

### Results
- Architecture audit: 16/16 PASS.
- Expected integration markers verified across game,
  physics engines, navigation, saving, and reset.
- Existing physics and save-system regressions were
  previously validated at 58/58 and 10/10.

### Documented Limitations
- Tutorial chambers retain the original suspension engine.
- Advanced Hoist uses the separate rigid-body engine.
- Ropes remain idealized massless springs.
- Pedestal friction and generalized tipping are not
  fully integrated into Chamber 05.
- Preservation scoring is not a physical fracture model.

### Next
Phase 5F — Baseline numerical physics verification.
Phase 5G — Required physics expansion.


## Phase 5F — Baseline Numerical Physics Validation

**Status:** VALIDATED — November 28, 2026

### Verification Results
- Numerical physics validation: 15/15 PASS.
- Physics regression: 58/58 PASS.
- Saved-progress regression: 10/10 PASS.
- Architecture audit: 16/16 PASS.

### Physics Validated
- Rigid-body moments of inertia and torque.
- Numerical integration and timestep convergence.
- Rope tension, slack behavior, and failure thresholds.
- Spring energy and damping behavior.
- Advanced Hoist equilibrium and numerical stability.

### Documentation
- PHYSICS_VALIDATION_5F.md
- INTEGRATION_AUDIT_5E7.md
- PHYSICS_BACKLOG.md

### Evidence
- project/validation/screenshots/phase5F_numerical_validation.png

### Next
Phase 5G — Required Advanced Physics Expansion.

G01: Nonuniform mass distributions and
off-center centers of mass.


## Phase 5G01 — Nonuniform Mass Distributions

**Status:** VALIDATED — November 28, 2026

### Implementation
- Composite mass distributions with concentrated inclusions.
- Two-dimensional center-of-mass calculations.
- Moment of inertia using the parallel-axis theorem.
- Correct attachment coordinates relative to the COM.
- Force-induced torque and angular acceleration.
- Integration with the existing rigid-body solver.
- Interactive demonstration with adjustable mass and position.

### Validation
- G01 automated physics tests: 18/18 PASS.
- Interactive demonstration verified.
- Right-heavy artifact rotated -76.98 degrees in 1.5 s.
- Total demonstration mass: 6.00 kg.
- COM displacement: 0.267 m.
- Moment of inertia: 2.520 kg m^2.

### Evidence
- project/validation/screenshots/phase5G01_18_checks.png
- project/validation/screenshots/phase5G01_mass_demo.png

### Remaining Integration
- Apply composite mass distributions to playable artifacts.
- Adapt contact geometry and response for off-center COM.
- Retain automated G01 tests in future regressions.

### Next
Phase 5G02 — Multiple Artifacts and Compound Loads.

## Phase 5G02 — Compound Loads
- Implemented compound-load physics for multiple rigidly secured artifacts.
- Added G02 automated verification suite (23/23 checks passing).
- Added canopic-jar demonstration showing combined mass, COM, and inertia changes under different load arrangements.
- Validation complete.


## Phase 5G03 — Platform Cargo Stability

**Status:** VALIDATED — November 28, 2026

### Implementation
- Added static and kinetic friction for unsecured cargo.
- Added gravity-driven sliding on inclined platforms.
- Added dynamic center-of-mass and inertia updates.
- Added edge-loss detection and supported-load updates.
- Added interactive four-jar cargo demonstration.

### Validation
- G03 automated tests: 27/27 PASS.
- Level and gentle incline behavior verified.
- Steep and reversed inclines produced cargo sliding.
- At 40 degrees with default friction, all four jars
  could slide beyond the platform edges.
- With friction coefficients increased to 0.80,
  three jars remained supported after 2.0 seconds.
- Dynamic COM and inertia changes confirmed.

### Evidence
- project/validation/screenshots/phase5G03_27_checks.png
- project/validation/screenshots/phase5G03_cargo_demo.png

### Model Limitations
- Platform angle is externally imposed.
- Cargo is modeled as constrained sliding loads.
- Rolling, jar-to-jar collisions, and fully coupled
  platform tipping remain future development tasks.

### Next
Phase 5G04 — Material-Dependent Rope Mechanics.


## Phase 5G04 — Material-Dependent Rope Mechanics

**Status:** VALIDATED — November 28, 2026

### Implementation
- Material-dependent rope stiffness using EA/L.
- Diameter- and length-dependent mechanical properties.
- Kelvin–Voigt tensile response and viscous damping.
- Tensile strength, breaking strain, and irreversible failure.
- Adjustable wear, damping, and hanging payload.
- Interactive tension-versus-time demonstration.

### Validation
- G04 automated tests: 30/30 PASS.
- Browser demonstration verified.
- Example: 13 kg payload, 221.2 N breaking limit,
  200.6 N peak tension, rope remained intact.
- Damped oscillatory response observed.

### Evidence
- project/validation/screenshots/phase5G04_30_checks.png
- project/validation/screenshots/phase5G04_rope_demo.png

### Model Boundaries
- Rope mass and spatial dynamics not yet included.
- Material values are illustrative engineering estimates.
- Full gameplay integration remains future work.

### Next
Phase 5G05 — Distributed-Mass Rope Dynamics.


## Phase 5G05 — Distributed-Mass Rope Dynamics

**Status:** VALIDATED — November 28, 2026

### Implementation
- One-dimensional segmented rope with distributed mass.
- Segment-level elasticity, damping, and tension.
- Gravity acting on the rope and suspended payload.
- Independent segment failure.
- Numerical integration and convergence testing.

### Validation
- G05 automated checks: 28/28 PASS.
- Browser demonstration verified.
- Different tensions observed at top, middle, and bottom.
- Rope motion and segment integrity recorded.

### Remaining Development
- Animated playback for the G05 demonstration.
- Fully two-dimensional flexible rope dynamics.
- Coupling to dynamic winches and playable chambers.

### Evidence
- project/validation/screenshots/phase5G05_28_checks.png
- project/validation/screenshots/phase5G05_rope_demo.png

### Next
Phase 5G06 — Dynamic Winches and Motor Torque.


## Phase 5G06.5 — Physics Laboratory Organization

The demonstration sources and their standalone tests now live under `demos/demo01/` through `demos/demo06/`. Demo validation reports are under `validation/demo-reports/`. Shared physics engines remain under `engine/`. This is a file organization and presentation change, not a physics-model replacement.


## Phase 5G06.5 — Physics Laboratory Organization

**Status:** VALIDATED — November 28, 2026

- Reorganized G01–G06 demonstrations into dedicated folders.
- Added Physics Laboratory selection screen.
- Added live physics-test dialogs within demonstrations.
- Added interactive, typeset equations beneath demos.
- Preserved simulation controls and underlying engines.
- Verified laboratory navigation and existing checks.

### Next
Phase 5G06.6 — Foundational Physics Laboratory.
Phase 5G07 — Pulley dynamics and mechanical advantage.


## Phase 5G06.6-B — Continuous Playback and Rigid Bodies

**Status:** VALIDATED — November 28, 2026

### Implementation
- Added continuous playback to the pendulum laboratory.
- Added live parameter adjustment during playback.
- Added Foundational 02: Rigid-Body Forces and Torque.
- Added timed and continuous rigid-body simulations.
- Added interactive equations beneath the demonstration.
- Added automated physics checks displayed in a modal.

### Validation
- Pendulum physics checks: 10/10 PASS.
- Rigid-body physics checks: 14/14 PASS.
- Continuous playback and live controls verified.
- Laboratory navigation verified.

### Evidence
- project/validation/screenshots/phase5G066B_rigid_body.png
- project/validation/screenshots/phase5G066B_rigid_body_checks.png

### Next
Phase 5G06.6-C — Contact Mechanics.


## Phase 5G06.6-C — Contact Mechanics Laboratory

**Status:** VALIDATED — November 28, 2026

### Implementation
- Added Foundational 03: Contact, Impact & Restitution.
- Reused existing pedestal contact and impulse solvers.
- Added timed and continuous animated playback.
- Added live adjustment of physical parameters.
- Added interactive equations beneath the simulation.
- Added automated physics checks in a results dialog.

### Validation
- Contact physics checks: 16/16 PASS.
- Animated impact and rebound behavior verified.
- Continuous playback and live controls verified.
- Existing laboratory functionality preserved.

### Evidence
- project/validation/screenshots/phase5G066C_contact.png
- project/validation/screenshots/phase5G066C_contact_checks.png

### Next
Phase 5G06.6-D — Friction and Stability Laboratory.


## Phase L01 — Dynamic Lifting-System Coupling

**Status:** VALIDATED — November 29, 2026

### Implementation
- Integrated distributed-mass rope dynamics into
  the experimental lifting system.
- Coupled rope endpoint forces to the winch and artifact.
- Added moving rope segments with independent inertia.
- Retained the quasi-static rope model for comparison.
- Preserved motor control, holding brake, and rope failure.

### Validation
- Integration regression: 24/24 PASS.
- Dynamic lifting checks: 16/16 PASS.
- Total integration checks: 40/40 PASS.
- Raise, hold, lower, and restart controls verified.
- Original chamber functionality verified.

### Limitations
- Coupling uses a staggered numerical scheme.
- Rope wrapping and slipping remain outside the model.
- Full cargo/contact coupling remains incomplete.

### Evidence
- validation/screenshots/phase_L01_distributed_lifting_40_checks.png

### Next
Phase L02 — Cargo, Platform, and Contact Coupling.


## Phase L02 — Cargo, Platform, and Contact Coupling

**Status:** VALIDATED — November 29, 2026

### Implementation
- Added two-way cargo-platform contact forces.
- Implemented normal and friction reaction forces.
- Coupled cargo movement to platform acceleration.
- Added cargo-induced platform torque.
- Preserved the L01 compound-load model for comparison.
- Added Nudge platform angular impulse control.
- Corrected the Nudge button event handler.

### Validation
- Previous integration tests: 40/40 PASS.
- New cargo-coupling tests: 18/18 PASS.
- Combined integration suite: 58/58 PASS.
- Nudge control verified after correction.
- Raise, hold, lower, and cargo interactions verified.

### Remaining Work
- Gameplay integration and regression validation.
- General multibody collisions and unconstrained
  cargo motion remain future physics extensions.

### Next
Phase L03 — Playable Chamber Integration.

## Phase L03 — Playable Chamber Integration

**Status:** Browser-validated, November 29, 2026.

Integrated Canopic Jar Hoist into Chamber Select, delivery evaluation and persistent progress. Safe delivery requires settled board contact, both ropes intact, and all four jars retained. Browser acceptance passed, including navigation, successful delivery, saved results and isolation of the original five chambers. Combined integration dashboard reported **75/75 PASS**. Source details: `validation/demo-reports/L03_GAMEPLAY_INTEGRATION.md`. The underlying solver's documented coupled-model approximations remain in force.

Final Assignment 13: use `convergence.js`, `final-validation-headless.js`, `VALIDATION.md` and the revised `README.md` for reproducible numerical evidence. Other rubric items are individually audited; passing gameplay regression does not imply completion of the assignment's momentum, integrator-comparison, mobile and accessibility checks.


## 2026-11-29 — Final Assignment 13 numerical and usability validation

- Ran headless `convergence.js` and `final-validation-headless.js` locally. Pendulum convergence order approximately 2.01683; 60 s conservative drift approximately 0.001419%; small-angle period error approximately 0.01539%; fixed-support damping-ledger discrepancy approximately 1.69826×10⁻⁵ J.
- Ran `assignment13-additional-validation.js`: 500/500 isolated impulses; maximum relative momentum error 1.93327×10⁻¹⁵; Euler/Euler–Cromer/Verlet maximum spring-energy deviations 458.865% / 1.51511% / 0.0227548%; 4, 8, 12 and 16-body collision stress cases. Reports and screenshots saved under `validation/`.
- Re-ran the combined Canopic Jar Hoist checks: **75/75 PASS**. Verified original four chambers, expansion/navigation, keyboard controls and calibrated 1 m scale.
- Deployed mobile-only layout and rotation corrections; tested the public site on iPhone in portrait and landscape and accepted the final state with minor presentational imperfections.
- Final graded release remains feature-frozen. Documentation review, any required course-policy attribution, and Canvas submission verification are separate closing tasks.
