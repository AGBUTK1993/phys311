# Phase 5G06 — Dynamic winches and motor torque

## Scope
New standalone dynamic winch module and **animated** numerical demonstration. The drum radius converts translational payload displacement into shaft rotation. A rotating drum has intrinsic inertia; the taut payload contributes reflected inertia `m*r²`. A simple speed-dependent motor torque law competes with gravity, viscous losses, and Coulomb-bearing friction.

## Equations and units

- Solid-cylinder inertia: `I_drum = 0.5 M_drum r²` (kg m²)
- Effective inertia: `I_eff = I_drum + m_payload r²` (kg m²)
- Motor torque: `tau_motor = u * tau_stall * max(0, 1 - sign(u)*omega/omega_no_load)` for nonzero command `u ∈ [-1,1]`. With `u = 0` the motor torque is zero.
- Gravity torque: `tau_g = -m_payload*g*r` (N m)
- Drag torque: `tau_viscous = -b*omega`; bearing torque opposes rotation up to its Coulomb limit.
- Rotational equation: `alpha = (tau_motor + tau_g + tau_viscous + tau_bearing) / I_eff`.
- Payload height: `h = h_initial + r*theta` (m), with positive theta raising payload.
- Kinetic energy: `K = 0.5 I_eff omega²`; gravitational potential: `U = m g h`.

Numerical solver uses semi-implicit Euler; demonstration integrates with `dt=0.004` s, records states, then **animates those states** at browser frame rate. Animation itself never advances the physics solver, so repaint rate does not alter the numerical trajectory.

## Boundaries, not claims
1. Rope is taut and inextensible in G06. G04/G05 separately model rope material/axial mass; **dynamic coupling with G05 is pending**.
2. Drum winding radius is constant. Rope buildup/layering and winding geometry are not modeled.
3. Motor torque-speed law is illustrative. No electrical circuit, efficiency/thermal model, gearbox, electronic speed controller, or braking hardware is modeled.
4. The floor stop is a hard geometric limit; it is not an impact collision solver.
5. Bearing friction is simplified Coulomb + viscous; no bearing wear, thermal heating, or historical apparatus calibration.
6. The G06 module is tested and demonstrated independently. It is **not integrated into Chamber 05 yet**.

## Acceptance
- G06 test-runner: 32 analytical, integration, robustness, and energy checks.
- Demo: light load lifts, heavy load tends to descend if stall torque insufficient, reverse command lowers. The drum and payload move **visibly over 3 seconds**, and the speed graph draws during playback.
- Confirm G05 and previous regression suites remain unchanged.

## Archaeological use
Use a physical drive mechanism for lifting a stone artifact; document that the equipment is a gameplay engineering model unless supported by historical scholarship.
