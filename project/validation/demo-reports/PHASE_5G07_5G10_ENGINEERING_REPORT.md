# The Burial Shaft — Combined Physics Expansion (G07–G10)

## Scope and status

This bundle supplies **four independently testable experimental physics modules** and four interactive Physics Laboratory experiments. It is **not** a claim that every module is already coupled to the playable chambers or to G05's finite-mass flexible rope. Final game-engine integration remains a separate acceptance milestone.

All new source files are in `project/engine/` and `project/demos/`; no existing physics-engine files are replaced. The existing graph-enlargement helper is replaced to enlarge time-history plots specifically. The new demonstrations are added to `project/demos/demo-catalog.json` by descriptive names.

## Pulley and mechanical advantage

For a drum radius `r`, `n` parallel supporting rope sections, load mass `m`, and pulley moment of inertia `I`, the generalized rotational inertia is `Ieff = I + m(r/n)^2`. Load displacement is `y = r θ/n`, and the gravity resisting torque is `mg r/n`. The angular equation includes prescribed motor torque, a viscous friction term, and Coulomb bearing friction. This is an ideal n-strand reeving arrangement with one dynamic rotating element, not a flexible multibody pulley network. A rope may go slack in later work; this demo assumes taut inextensible rope.

## Sliding and rolling

A solid disk has `I = 1/2 m R²`. A horizontal applied force changes its translational speed. The existing `applyDiskRollingFriction` impulse solver transmits tangential impulse into angular velocity and can impose no slip when friction permits. The normal force is prescribed as `mg` on an immovable horizontal plane. The model has no general uneven terrain, deformable disk, or free rolling off edges.

## Tipping and release

A uniform rectangular rigid body uses the existing `assessPedestalTipping`, `createPedestalTippingState`, and `stepPedestalTipping` modules. Stable flat support is detected from the center-of-mass projection. When the COM falls outside the support polygon, the object rotates about the finite pedestal edge. At a **user-specified release angle**, the fixed-pivot constraint is removed and free flight follows gravity. This release is an **explicit model assumption**, not a dynamically solved complementarity/contact transition. Subsequent impacts are not included.

## Heavy-artifact handling

A finite-inertia rectangular body, representing a heavy artifact, is connected at two body-local attachment points to fixed anchors via independent tension-only Kelvin–Voigt springs. Tension is computed from extension and relative endpoint speed. Each support fails irreversibly when its tension exceeds the specified strength. Translational force and torque are applied using the project's existing `Body` solver. Assumptions: ropes have negligible mass, no pulley coupling, no obstacle contacts, fixed anchors, and instantaneous threshold failure. G04 and G05 remain separate validated material/segmented-rope studies.

## Automated acceptance

The combined new suite contains **42 unit/numerical checks**: 11 pulley, 10 coupled rolling, 10 tipping/release, 11 heavy artifact. They passed locally with Node.js 22 against the supplied physics modules and existing project engine APIs. Browser integration, animations, and the **existing historical regression suites** still need confirmation in the user's running project.

## Suggested follow-up integration milestone

After standalone browser validation, run one consolidated story-engine integration pass. Choose exactly which subsystems are to be substituted into Chamber 05; assess solver timestep stability and total energy budget; connect the material and segmented rope modules to motor/pulley dynamics; audit contact/tipping events; and validate preservation results and saved game progress. Do not mark full engine unification complete before that pass.
