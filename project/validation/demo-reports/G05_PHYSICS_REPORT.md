# Phase 5G05 — Distributed-Mass Rope Dynamics

## Scope
A vertical **one-dimensional**, axial, moving, lumped-mass rope discretization. The anchor is fixed at the top; `N` Kelvin–Voigt, tension-only rope segments connect `N+1` nodes. Internal nodes carry rope mass; the last node carries the payload plus a half-segment of rope mass. The anchor supports the first half-segment (no dynamic mass at anchor).

## Governing equations
For each rope section of initial length `l=L/N`, cross-sectional area `A=pi d²/4`, modulus `E` and stiffness `k=EA/l`, extension is `e_j=y_(j+1)-y_j-l`. If e_j is positive and the section is intact, `T_j=max(0,k e_j+c(v_(j+1)-v_j))`, otherwise `T_j=0`. A section fails irreversibly if its candidate tensile force exceeds `sigma_max*A*strengthFactor` or its strain exceeds failure strain. Each unconstrained node follows `m_i y''_i=m_i g+T_i-T_(i-1)` (with absent endpoint segment tensions zero), using downward-positive vertical coordinates. Gravity potential is `-m_i*g*y_i`.

For static equilibrium, each section supports the gravitational weight of all moving masses below it. Consequently top section tension exceeds bottom section tension when rope mass is nonzero. Time integration uses semi-implicit Euler with automatic conservative substepping based on the lightest moving bead and section stiffness.

## Verified checks
28 automated checks cover distributed mass accounting; exact static tension balance, gravity, and elastic extension; density and diameter effects; equal-and-opposite internal forces; tension-only slack; local irreversible failure; energy; perturbations, timestep refinement; and invalid inputs. Browser verification is still required. Prior G04 material-rope functions remain unchanged.

## Explicit limitations
- 1-D axial model: no lateral sag, swinging, transverse wave propagation, bending, contact, knots, sliding over pulleys, or material fatigue.
- The numerical rope density, tensile strength, elastic modulus, and damping values are illustrative engineering inputs rather than archaeologically verified properties.
- The material spring formula remains linear elastic, with viscous damping and abrupt failure; large-strain behavior and strain-rate-dependent rupture are not modeled.
- Mesh convergence across different *segment counts* is not established by the current 28 checks; the timestep convergence check holds the mesh fixed.
- Individual broken sections do not reconnect. No collision with the ground is included, so detached pieces can fall indefinitely.
- This is a standalone laboratory. G04 and G05 do **not** yet replace the playable Chamber 05 rope implementation. Later G06/G07 and integration work must account for pulley/winch dynamics.

## Evidence to capture
`project/validation/screenshots/phase5G05_28_checks.png`
`project/validation/screenshots/phase5G05_rope_demo.png`
