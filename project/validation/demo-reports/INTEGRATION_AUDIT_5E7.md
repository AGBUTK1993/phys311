# The Burial Shaft — Phase 5E.7 integration audit

**Basis:** `project_ZIP_15.zip` with the subsequently supplied 5E.6-C3 shared-results, testing-shortcut, and reset-progress patches layered in. This is a source-level architecture audit, **not a claim that I inspected the user's most recent committed branch**. User-reported browser verification: physics regression 58/58; saved-progress tests 10/10; reset exercised successfully.

## Integrated pathways

| Component | Source integration evidence | Status / limitation |
| --- | --- | --- |
| Original four chambers | `main.js`, `scenes.js`, `lift-levels.js`, `engine/winch.js` | Playable legacy suspension engine; rotating rectangular contact is not incorporated |
| Tutorial results | `main.js` emits completed delivery results; `tutorial-results.js` stores time, peak tension and swing; `menu-ui.js` displays records | Integrated; these statistics do not imply artifact preservation scores |
| Advanced Hoist | `advanced-game-shell.js` embeds `experimental-chamber.html`; `experimental-chamber-physics.js` runs advanced rigid-body stepping | Playable and embedded but still a distinct simulation and UI loop |
| Two ropes and failure | `experimental-chamber-physics.js` uses `applyBreakableAttachment`; rope failure state is per rope | Integrated in Chamber 05; demonstration strength, linear spring model |
| Surface support | Rectangle sampler, active-set normal impulses, support correction used in advanced step | Integrated for supported one-sided horizontal contact cases; no general multi-shape collision solver |
| Preservation | `experimental-chamber-preservation.js` tracks contact entry, impact exposure, and condition | Integrated gameplay metric, **not** physical crack/fracture prediction |
| Advanced scoring/progress | `experimental-chamber.js` saves accepted deliveries; `advanced-progress.js` and `menu-ui.js` show best record | Integrated, browser-local progress |
| All-progress reset | `reset-progress.js` deletes only three owned keys following confirmation and reloads | Implemented; user reports that actual reset succeeded |
| Testing | `physics-test-runner.html` / `physics-test-suite.js`, `advanced-progress-tests.html` | Existing independent test suites; distinguish overlapping checks |

## Physics that exists but is not in the normal advanced gameplay step

- `engine/contact-friction.js` models sliding friction for a nonrotating disk on a horizontal pedestal; not imported by `experimental-chamber-physics.js`.
- `engine/pedestal-tipping.js` assesses and simulates a restricted fixed-pivot tipping case; not imported by `experimental-chamber-physics.js`.
- Other experimental collision/geometry solvers may not be exercised by the main game loop. Their presence is not evidence of full-game functionality.

## Important model limitations and expansion candidates

- Ideal massless, tension-only **linear spring** rope; no distributed rope mass, bending, complex pulley wrapping, or material-calibrated failure.
- Advanced simulation uses a uniform rectangular 2 kg demonstration crate; not a full artifact-specific mass distribution or multi-artifact cargo model.
- Advanced normal contact is horizontal, discrete, immovable, and frictionless; tilted persistent contact, side walls, complex polygons, and general multi-body interactions need more development.
- Preservation is a gameplay exposure index based on incoming speed and normal impulse proxies, not a material fracture calculation.
- Original and advanced chambers share navigation / progress presentation but **not a common physics integrator**.

## Package acceptance steps

1. Install the new `project/integration-audit.html` alongside the existing game, without replacing any files.
2. Open it through Live Server and click **Run architecture audit**. Expected on the supplied reconstructed source: 16/16 architecture markers. **These are source contracts, not numerical physics validations.**
3. Use its links to run the existing **58-check physics suite** and **10-check save suite**. No additional screenshots needed if the reports remain passing; one audit-page screenshot is sufficient.
4. In the game, verify Chamber 05 opens and exits, tutorial completion remains visible, and the Reset button still offers confirmation. Do **not** reset saved progress just to test it again.
5. Reconcile any audit REVIEW rows before committing.

## Exit decision

Phase 5E.7 can close when these integration pathways and limits are accurately documented, the existing regression suites pass, and no new functional regression is identified. It must **not** be described as all advanced physics having been integrated into all five chambers.

**Next:** Phase 5F baseline validation; then required expansion G01–G10 (artifact/cargo, realistic rigging, friction/tipping/heavy bodies) followed by user-selected further ideas.
