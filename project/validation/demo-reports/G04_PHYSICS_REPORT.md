# G04 — Material-Dependent Rope Mechanics

Status: Implemented as a standalone, experimentally parameterized massless rope module; pending in-browser acceptance. Not yet wired into Chamber 05.

## Governing model (SI units)

The rope is an axially loaded tension-only Kelvin–Voigt element of initial length L, diameter d, area A=πd²/4, Young's modulus E and tensile strength σ_ult.

- Stiffness: k=EA/L.
- Extension: x=max(0, current length−L).
- In tension, pre-failure force: T=max(0,kx+c ẋ), with damping c=2ζ√(k m_eff). With x=0, force=0, even if ẋ>0.
- Breaking force: T_ult=σ_ult A f_strength (0<f_strength≤1).
- Additional failure criterion: x/L>ε_ult. Once failed, rope transmits zero force.
- Stored elastic energy, while intact: U=½kx².
- One-dimensional downward-positive point payload: m ẍ=mg−T; semi-implicit Euler integration.
- Static extension: x_eq=mg/k; stress σ_eq=mg/A; safety factor T_ult/(mg).

Damping ratio ζ is defined using a user-provided effective mass. This is an engineering approximation for our hanging point payload, **not** a general dynamic impedance derived from distributed rope mechanics.

### Interpretation cautions

1. All material profiles are **illustrative tunable engineering parameters**, not measured or verified properties of historic Egyptian flax, linen or palm-fiber ropes. Fiber lay, moisture, knots, aging, damage, and weave affect real properties.
2. Massless axial ropes have no sag, bending, wave propagation, or varying tension along their length. Those are deferred to G05.
3. The model assumes constant linear elastic modulus until abrupt failure, with no plasticity, creep, fatigue, knot efficiency, or progressive rupture.
4. Zero force is enforced for slack ropes; viscoelastic damping cannot push a load.
5. The demo plots tension and uses a schematic payload; the physical quantities are from the numerical engine.
6. This package is not active in playable chambers yet. Integration into Chamber 05 requires controlled calibration and regression.
7. The tests establish the stated mathematical properties in specified cases, not archaeological material authenticity or universal stability at arbitrary timestep.

## Automated verification

The `project/g04-test-runner.html` dashboard runs **30 tests** of constitutive equations, material comparisons, geometry scaling, slack behavior, damping, irreversible stress/strain failure, equilibrium, a falling payload, convergence and input rejection. Tests passed 30/30 in Node 22; browser confirmation pending.

## Suggested physical extensions

G05: distributed rope mass, transverse/longitudinal dynamics; G06: rotary winch inertia and finite driving torque; G07: pulley torque, bearing friction and mechanical advantage. Later: abrasion, fatigue and contact interactions.
