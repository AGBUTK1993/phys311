# The Burial Shaft — Assignment 13 validation

**Prepared November 29, 2026.** The measurements in the first three sections below were run against the actual `engine/suspension.js` in ZIP #21, with Node.js in a headless terminal (runtime version not independently recorded in this report). The original five story chambers and the advanced Canopic Jar Hoist have additional independent tests; passing those tests does **not** substitute for this report's specific numerical claims.

## B1 — Headless timestep convergence

Run `node project/convergence.js` from the repository root (or `node convergence.js` inside `project/`). This runs the game's `SuspensionWorld`, not a separately coded animation. Fixed support, zero damping, initial θ = 0.2 rad, ω = 0, 10.0 simulated seconds. Observable: final suspension angle θ.

The 1/960-s result is used as a finite-resolution reference, not as an analytic exact answer. Therefore the ratio at the penultimate step is biased by the reference and should not be used as the asymptotic-order estimate.

| DT (s) | Final θ (rad) | Absolute difference from 1/960 result (rad) | Error ratio |
|---|---:|---:|---:|
| 1/60 | 0.1378248723540 | 9.81478749e-5 | — |
| 1/120 | 0.1377509768076 | 2.42523285e-5 | 4.046946 |
| 1/240 | 0.1377324990828 | 5.77460369e-6 | 4.199826 |
| 1/480 | 0.1377278794118 | 1.15493273e-6 | 4.999948 (reference-biased) |
| 1/960 (reference) | 0.1377267244791 | 0 | n/a |

Coarse-step estimate: log₂(4.046946) = **2.01683**, consistent with approximately second-order integration for this smooth fixed-support case. This does not establish order at slack, rope breakage, collision events, or other non-smooth transitions.

## B2 — Conservation and stress diagnostics

Run `node project/final-validation-headless.js`. Both tests use the game's actual angular integrator at DT = 1/240 s with fixed support.

| Test | Initial conditions / duration | Measured result | Interpretation |
|---|---|---|---|
| Mechanical energy, conservative | θ₀=0.05 rad, ω₀=0, damping=0; 60 s = 14,400 steps | Max \|ΔE/E₀\| = **0.00141898%**; E₀=0.0735596732 J; Efinal=0.0735586392 J | Below proposal threshold of 0.1%; not machine-exact conservation |
| Large-angle conservative stress | θ₀=1.2 rad, ω₀=0, damping=0; 60 s = 14,400 steps | Max \|ΔE/E₀\| = **0.00126844%**, E₀=37.53162257 J, Efinal=37.53117046 J | A large-angle test only, **not** the worst case of all gameplay/contact cases |

**Momentum and angular momentum applicability:** the anchored pendulum exchanges linear momentum and torque with its fixed external support/gravity, so total linear/angular momentum of the pendulum alone is not conserved. Instead, `assignment13-additional-validation.js` separately measures an isolated collision test in the existing point-body engine. These are **subsystem** checks, not whole-game hoist momentum claims.

### Isolated two-body collision survey (existing engine)

Run `node project/assignment13-additional-validation.js` from the repository root. Deterministic pseudorandom seed **20261129**; **500** approaching, overlapping two-disk configurations, masses from 0.5 to 4 kg, varying normal approach speeds and coefficient of restitution e from 0 to 1. No external forces or boundaries. The existing `resolvePair` collision impulse is used; no implementation is changed.

| Quantity | Measured |
|---|---:|
| Successful collision impulses | **500/500** |
| Maximum absolute total-momentum error | **8.98115×10⁻¹⁵ kg·m/s** |
| Maximum relative total-momentum error | **1.93327×10⁻¹⁵** |
| Maximum kinetic-energy gain | **0 J** |
| Largest single-collision kinetic-energy loss | **49.4052 J** |

Linear momentum is conserved to floating-point precision in this isolated survey. Inelastic collisions show no positive kinetic-energy gain at the reported resolution. This test does not establish energy behavior for every contact manifold, multi-body configuration, or the integrated hoist. Angular momentum is **not** measured here because the simple translational circle-impulse model does not include spin/contact angular impulses. Angular momentum in relevant orbital and rotational models has separate tests outside this final report.

### Same-scene integrator comparison (existing point-body spring engine)

Two finite masses (2 kg and 3 kg) joined by a Hookean spring (k=12 N/m, natural length 1.1 m), initial positions (−0.8,0) m and (0.8,0) m, initial velocities (0,0.23) and (0,−0.12) m/s. No gravity, damping, boundaries or collisions. Run **20 s**, DT **0.01 s**, same initial conditions for all three engine integrators. Report maximum energy deviation from initial energy, **not** final-only drift:

| Integrator | Initial E (J) | Final E (J) | Max relative energy drift |
|---|---:|---:|---:|
| Standard Euler | 1.5745 | 8.79933188 | **458.865%** |
| Euler–Cromer | 1.5745 | 1.57079883 | **1.51511%** |
| Velocity Verlet | 1.5745 | 1.57451798 | **0.0227548%** |

Velocity Verlet produces much smaller maximum energy deviation for this smooth conservative spring problem. A single-energy comparison is not a proof of global convergence order. These results compare **the Lab 10 engine's integrators on an identical spring scene**, rather than presenting a nonexistent integrator selector for the game's constrained `SuspensionWorld`.

## B3 — Analytic limit and dissipation ledger

| Test | Expected / calculated | Measured | Error |
|---|---:|---:|---:|
| Small-angle period, θ₀=0.05 rad, L=3 m, g=9.81 m/s² | 2π√(L/g) = 3.474609414 s | 3.475144182 s, 18 positive-to-negative crossings over 60 s | **0.0153907%** |

The small positive period offset is consistent with finite-amplitude pendulum corrections; numerical timestep error also contributes.

Damped fixed-support test: θ₀=0.2 rad, damping coefficient γ=0.35 s⁻¹, DT=1/240 s, 60 s. Initial energy **1.173281228 J**; final energy **9.68e-10 J**. Direct energy loss **1.173281227 J**. Trapezoidal integration of `m L² γ ω² dt` gives **1.173264245 J**; absolute discrepancy **1.69826e-5 J**, or about **0.00145%** of initial energy. The discrepancy combines numerical quadrature and time-stepping error. This is an energy ledger for the **fixed-support damped pendulum**, not for the motor-driven hoist.

## B4 — Model limitations and what is not yet established

- The base pendulum is constrained to a **taut, fixed-length rope**. Its solver stops at nonpositive tension rather than modeling a free-falling slack rope.
- The moving-support motor prescribes acceleration; it does not include motor mass/inertia back-reaction. Separate integrated hoist trials have dynamic rope, winch and cargo models with documented approximations.
- The measured convergence order above is limited to the smooth fixed-support case, 10 s, DT ∈ [1/960, 1/60] s. It is **not** an empirical timestep bound for every collision or multiple-rope configuration.
- The 60-second suspension energy tests used 14,400 steps; the tested large-amplitude case is **not a global worst case**. The dense-contact measurements below probe the separate Lab 10 point-body solver, not the complete hoist or its worst possible conditions.
- The integrated hoist employs staggered coupling and constrained on-board cargo contacts; it does not provide full independent jar free flight, multi-jar collisions, general 2D flexible cable wrapping, or fracture physics.
- An earlier iPhone portrait check showed overlapping buttons and a rotation-dependent compressed canvas. Mobile-only CSS corrections were deployed to the public site and retested by the author on November 29, 2026 in portrait, landscape and after rotation. Controls and canvas were reported usable; minor orientation/layout presentation differences remain. This is manual device acceptance, not automated cross-device verification.
- Performance/body-count degradation thresholds have **not yet been quantified** for the final version. Do not present old 4× throttle FPS data as a maximum body count.

## Additional automated regression evidence

The Canopic Jar Hoist integration dashboard contains **75 checks** (58 lifting/cargo model tests and 17 gameplay/persistence checks), reported passed by the author in Chrome on November 29. Screenshot: `validation/screenshots/phase_L03_75_checks.png` (present in the November 29 project snapshot). Those tests establish targeted properties, not an all-purpose proof of numerical fidelity.

## Additional measured collision stress cases

The same headless script executes deliberately dense collision runs of **4, 8, 12, and 16** finite bodies in open space, restitution **0.65**, Euler–Cromer, `dt = 1/240 s`, **25 s = 6,000 steps per run**. No external force or walls. The initial disk placement is deliberately overlapping and inward-moving; seeded perturbations vary velocities. Contacts are resolved by the existing pairwise engine. Results are deterministic for the supplied code and seed.

| Bodies | Impulse contacts total | Peak contacts in a step | Max absolute momentum drift (kg·m/s) | Max KE above initial (J) |
|---:|---:|---:|---:|---:|
| 4 | 4 | 4 | 1.38778×10⁻¹⁶ | 0 |
| 8 | 14 | 10 | 2.10650×10⁻¹⁵ | 0 |
| 12 | 31 | 16 | 1.98603×10⁻¹⁵ | 0 |
| 16 | 60 | 23 | **4.09430×10⁻¹⁵** | 0 |

Among **these four tested configurations only**, the 16-body case produced the largest absolute momentum discrepancy, 4.09430×10⁻¹⁵ kg·m/s. For that run, initial kinetic energy was 83.6671 J and final kinetic energy 33.1563 J (dissipative e=0.65). A larger or different configuration may perform worse. The solver uses sequential pairwise impulse resolution and penetration correction; no general guarantee about stacked rigid bodies, stable contact, or independent jar free-flight follows from these data.

## Final submission usability evidence and remaining boundaries

- **Physical distance scale:** A camera-calibrated, labeled **1 m** bar was added to the canvas renderer and manually verified in the regular project page and expanded gameplay; the bar was repositioned away from the Fullscreen button.
- **Keyboard:** The author confirmed Tab navigation with visible focus outlines, gameplay keyboard and numpad controls, and Space activation of the native Conservative Mode checkbox. Space is the standard checkbox activation key.
- **Mobile:** The deployed site was tested on an actual iPhone using cellular service in portrait, landscape and return rotation. The original overlapping-controls problem and the compressed canvas were corrected; the final version was reported usable with minor presentational imperfections. Screenshots may be retained as acceptance evidence; no quantitative touch-latency measurement was made.
- **Performance threshold:** FPS and a general body-count degradation limit are **not** quantified in these headless studies. The 4–16-body collision study measures impulse counts and numerical error rather than frame rate.
- **Scope:** The collision survey, spring integrator comparison and dense-contact stress runs exercise the preexisting general-purpose point-body engine. Their results must not be generalized to the coupled lifting rig without independent evidence.
- **Submission verification:** The final deployed URL must be checked in a fresh browser after the last push. Canvas submission confirmation is retained separately as the official submission record.