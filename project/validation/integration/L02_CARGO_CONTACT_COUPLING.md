# L02 — Two-way cargo and platform contact

## Scope

A new selectable **two-way cargo contact** mode is included in the Integrated Hoist Trial. The prior **compound-load baseline** remains selectable and its 40 regression checks are retained. Original story chambers, saved records, existing rope models, and laboratory demonstrations are unchanged.

## Model and accounting

- The carrying board is a **16 kg planar rigid body** with its own mass, geometric center and inertia. The four jars are treated separately as 2 kg constrained point-translation loads with fixed disk radii.
- Supported jars have a board-relative coordinate `x` and velocity `v`. Each jar receives gravity, rigid-board translational and angular acceleration, and a unilateral normal and static/kinetic friction force.
- By Newton's third law, the **opposite normal/friction force** acts on the board at the contact location, producing both translation and torque. When a jar moves or falls off, forces and contact locations change automatically; a fallen jar ceases exerting contact force.
- The existing distributed-cable endpoints apply forces to the board attachments and the winch receives upper-rope load torque. A board nudge is a specified **4.5 N·m·s angular impulse**, not an angle teleport.
- Equations (board local tangent `t`, upward normal `n`, jar local coordinates `x,y`, board COM acceleration `a`, angular velocity ω, angular acceleration α):

  `N = max(0, m[g cosθ + a·n + αx − ω²y + 2ωv])`

  `a_relative,t = −g sinθ − a·t + αy + ω²x + F_f/m`

  `F_board ← −(N n + F_f t)`

  `|F_f| ≤ μ_s N` at stick; `F_f = −μ_k N sign(v)` while sliding (with a static/kinetic stop check).

## What this *does not* prove

This is **constrained, staggered, two-way contact**, not a general rigid-body collision solver. Each jar maintains contact with the board in the normal direction while retained. There is no jar–jar collision, independent jar free flight/landing, rolling jar rotation, or arbitrary contact topology. The board acceleration from the preceding timestep enters the jar calculation; this explicit staggered scheme has numerical error and is not an implicit multi-body constraint solve. A jar exiting the board edge is removed from supported contact; no free-flight body is spawned. A short timestep is required. The existing pedestal resolver still handles the carrying board, not individual jars.

The baseline mode uses the older changing-composite approximation; it is retained for A/B tests, **not** presented as an equivalently rigorous coupled-contact formulation.

## Tests and evidence

- Existing integration + lifting checks: **40**.
- New cargo-coupling checks: **18**.
- Expected combined dashboard: **58/58**, subject to browser verification.
- New checks include normal support, Newton-III reaction, static/kinetic friction, acceleration feedback, angular effects, contact torque, symmetric load balance, edge loss, 2-second integrated equilibrium, and timestep refinement.
- Use the browser in `integration/tests.html` and the in-game **Run integrated physics checks** modal.

## Future integration

Independent multiple rigid-body contacts, jar flight and impact, rolling, and generalized tipping–contact transitions remain open physics work. No physics model or test here should be described as general multibody collision dynamics.
