# Physics Laboratory — Continuous Playback and Equation Audit

**Increment:** Final pre-integration laboratory cleanup, November 29, 2026.

## Continuous-mode audit (18 demonstrations)

| Experiment | Before this patch | After this patch |
| --- | --- | --- |
| Nonuniform Mass Distributions | 1.5 s limited | Continuous and pause added |
| Compound Artifact Loads | 1.5 s limited | Continuous and pause added |
| Cargo Stability | 2.0 s limited | Continuous and pause added |
| Rope Material Mechanics | 2.0 s precomputed result | Fixed-step continuous simulation and pause added |
| Distributed-Mass Rope | 2.0 s precomputed result | Fixed-step continuous simulation and pause added |
| Dynamic Winch | 3.0 s precomputed playback | Live, fixed-step continuous simulation and pause added |
| Pendulum Motion and Damping | Already continuous | Unchanged |
| Rigid-Body Forces and Torque | Already continuous | Unchanged |
| Contact, Impact and Restitution | Already continuous | Unchanged |
| Static and Kinetic Friction | Already continuous | Unchanged |
| Pedestal Tipping and Stability | Already continuous | Unchanged |
| Moving Support and Rope Tension | Already continuous | Unchanged |
| Numerical Integration | Already continuous | Unchanged |
| Genuine Rolling and Sliding | Already continuous | Unchanged |
| Pulleys and Mechanical Advantage | Already continuous | Unchanged |
| Coupled Sliding and Rolling | Already continuous | Unchanged |
| Tipping, Pivot Release and Falling | Already continuous | Unchanged |
| Heavy-Artifact Hoist | Already continuous | Unchanged |

All six changed pages keep their original timed-run buttons. The new continuous control is separate. No gameplay engine or physics test-suite files are replaced.

## Physics assumptions and controls

- Mass-distribution and compound-load experiments are free bodies driven by an applied force with gravity excluded. During continuous playback their vertical camera follows the body. Mass/position adjustments rebuild the composite properties and approximately preserve linear/angular momentum. Changing a model parameter is a physical intervention; no claim is made that the changed system is energetically closed.
- Cargo Stability uses the same 1-D inclined-board sliding model, with a prescribed board inclination and no rolling of individual jars. Static/kinetic coefficients and inclination change the active model during continuous playback; the Reset control restores initial jar positions.
- Rope Material Mechanics uses the existing Kelvin–Voigt tension-only model with real numerical stepping. Material and geometry controls rebuild its initial-value problem, so changing them resets the rope rather than silently preserving incompatible states. The tension graph shows a moving two-second window.
- Distributed-Mass Rope uses the existing segmented axial rope, including distributed weight and independent breaks. Changing material/segment parameters rebuilds the model. The plotted segment tension history uses a two-second rolling window.
- Dynamic Winch uses the same `stepWinch` integrator as the timed demonstration. It advances the model in 0.004 s increments. Geometry and motor controls currently reconstruct the model and reset its continuous run; this is explicit rather than pretending to be instantaneous physics.
- A fixed physics timestep means calculations do not depend on the display refresh rate, but long runs remain subject to finite-precision and the stated limitations of each solver.

## Equation-variable reference changes

- Previously generic labels such as “Derived quantity” are replaced with explicit physical meanings where the source makes them identifiable, e.g. `m_base`, `m_load`, `m_board`, `m_jar`, `I_i`, `m_rope`, `I_eff`, `T_bottom`.
- Known constants and model inputs are shown with their current values and units.
- Indexed families (`m_i`, `x_i`, `I_i`, `d_i`) have **no single value**. They are explicitly marked `N/A (varies by component)` with their units.
- Other unexposed quantities show `N/A` rather than a fabricated zero. Zero is shown only for quantities for which the model actually supplies a zero.
- The existing two-column layout, centered formulas, green computed values and Symbols/Numerical toggle are retained.

## Validation requirement

JavaScript syntax checked for all seven patched script files. The browser environment used for packaging blocked navigation to a locally served app, so test the six new continuous controls, pause, slider updates, and the original physics-test popups in Chrome before committing. If any issue occurs, replace only the patched files with the versions from the prior commit.
