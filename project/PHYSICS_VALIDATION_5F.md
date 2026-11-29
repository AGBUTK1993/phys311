# Phase 5F — Baseline physics verification

**Date:** November 28, 2026  
**Basis:** `project_ZIP_15.zip` engine sources plus previously completed 5E.6 and 5E.7 changes  
**Scope:** Baseline models currently running in Chamber 05 and the underlying standalone rigid-body/rope APIs. Not a claim of universal physical accuracy.

## Verification methodology

The independent `project/physics-validation-5f.html` dashboard imports the existing engine modules without modifying them. It runs 15 deterministic, read-only numerical tests. It does not write to browser storage. Each test reports its observed result and acceptance criterion. The page also links to three existing dashboards: the 58-test full physics regression suite, 10 save tests, and 16 architecture checks.

The tests assess:

1. **Analytical invariants:** disk and rectangle inertia, torque from an off-center force, conservation of velocity under zero force.
2. **Numerical convergence:** semi-implicit Euler for constant linear and angular acceleration. The position/angle error halves when timestep halves (a first-order ratio close to 2). Velocity matches analytical constant-acceleration prediction to floating-point tolerance.
3. **Rope physics:** slack ropes do not push, tension follows Hooke's law, energy equals `½ k e²`, symmetrical support produces `ΣT = mg`, and a rope that exceeds its threshold transmits no force.
4. **Energy behavior:** energy drift decreases with timestep in the undamped spring oscillator; viscous damping dissipates mechanical energy over time. This is not proof of exact energy conservation for a general multibody solver.
5. **Integrated stability:** the initialized Chamber 05 body stays finite and suspended for two seconds at its nominal equilibrium.

## Initial author-side numerical results

This suite was also executed in a local Node.js ECMAScript-module environment against the exact engine modules included in `project_ZIP_15.zip`: **15 / 15 checks passed**. Browser execution must be confirmed separately after installing the page.

Selected results:

| Check | Observed | Interpretation |
|---|---|---|
| Constant-acceleration position convergence | dt 0.02 s: error 0.020 m; dt 0.01 s: error 0.010 m | First-order convergence ratio 2.000 |
| Constant-torque angle convergence | Error ratio 2.000 | First-order angular-position convergence |
| Undamped spring energy range | dt 0.002 s: 0.001784 J; dt 0.001 s: 0.000894 J | Improved energy drift at finer timestep |
| Damped spring final energy | Without damping: ~0.4000 J; with damping: ~0.0649 J | Damping reduces mechanical energy |
| Symmetric rope equilibrium | 19.62 N total tension | Exactly matches 2 kg × 9.81 m/s² |
| Chamber 05 equilibrium after 2 s | body y=1.34125 m, each rope 9.81 N | Finite, stationary nominal suspension |

## Current physical equations and assumptions

- Translation: `ΣF = ma` in 2D. Rotation: `Στ = Iα` around the center of mass.
- Mass moments of inertia: uniform disk `I = ½mr²`; uniform rectangle `I = m(w²+h²)/12`.
- Integrator: semi-implicit (Euler–Cromer) update for translation and rotation in the advanced engine. No blanket claim of higher-order accuracy.
- Rope: `T = k max(0, L − L₀)` for each **massless, tension-only** attachment spring, with zero force after its independent failure threshold is exceeded.
- Simplified air damping: velocity-proportional force/torque.
- Contacts: immovable flat pedestal, discrete rigid-body collision/support solver for supported geometries, without generalized playable friction/tipping.
- Preservation is a gameplay contact-exposure score, **not** material fracture prediction.
- Tutorial Chambers 01–04 retain the original suspension model; the advanced rigid-body model runs in Chamber 05.

## What these tests do not establish

- General stability for arbitrarily large timesteps, extreme geometry, or all initial states.
- Conservation under nonconservative damping, impacts, or failed ropes.
- Distributed rope mass, rope sag, real-world rope material failure data, pulley inertia, winch dynamics.
- General friction, cargo interactions, rolling/tipping gameplay, fracture, multi-body collision robustness.
- Material-accurate behavior of Egyptian artifacts; parameters are demonstration values unless separately sourced.

These gaps remain in `PHYSICS_BACKLOG.md`, especially Phase 5G. The report is a numerical **baseline** for later expansion, not closure of the user's desired physics fidelity.

## Acceptance checklist

- [ ] Open `project/physics-validation-5f.html`, confirm **15 / 15** PASS.
- [ ] Run `project/physics-test-runner.html`, confirm **58 / 58** PASS.
- [ ] Run `project/advanced-progress-tests.html`, confirm **10 / 10** PASS.
- [ ] Confirm `project/integration-audit.html` retains **16 / 16** PASS.
- [ ] Save one screenshot: `project/validation/screenshots/phase5F_numerical_validation.png`.
- [ ] Append verified results to `PROGRESS.md` and commit/push.

For the course report, describe results as reproducible checks for specified models and test conditions; do not generalize them to fully realistic archaeology or an unconditionally stable solver.
