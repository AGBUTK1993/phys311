# Phase 5G02 — Multiple Artifacts and Compound Loads

## Scope

The G02 module computes physical properties for a *rigidly attached* assembly of multiple artifacts or cargo elements. Components can be uniform rectangles, uniform disks, or idealized point masses at prescribed body-fixed positions. Their mass, two-dimensional center of mass, and angular moment of inertia are computed, then installed in the existing `Body` / `stepRigidBody` solver. It explicitly builds on G01.

For components with masses $m_i$, positions $(x_i,y_i)$, and intrinsic moments $I_{i,\mathrm{cm}}$:

$$M=\sum_i m_i,\qquad \mathbf r_{\mathrm{cm}}=\frac{\sum_i m_i\mathbf r_i}{M}$$

$$I_{\mathrm{cm}}=\sum_i\left[I_{i,\mathrm{cm}}+m_i\lVert\mathbf r_i-\mathbf r_{\mathrm{cm}}\rVert^2\right].$$

A disk has $I_{\mathrm{cm}}=mr^2/2$; a rectangle has $I_{\mathrm{cm}}=m(w^2+h^2)/12$. A force at design point $\mathbf p$ creates torque $\tau=(\mathbf p-\mathbf r_{\mathrm{cm}})\times\mathbf F$. In the demonstration the same 12 N upward force is applied at the board's design origin to isolate the effect of rearranging secured jars. Gravity and contact are disabled for the isolated experiment.

## Acceptance

- `project/g02-test-runner.html` — 23 analytical/solver checks.
- `project/g02-compound-demo.html` — compare Balanced, Right-loaded and Left-loaded; manually reposition four jar sliders and run 1.5 s.
- Existing G01 / 58 physics / 15 numerical / 10 save regression suites should still pass.

## Honest limitations and dependencies

- All components are **fixed relative to the carrying platform**; individual jars cannot slide, detach, roll, collide, or break in G02. Those are G03 and later work.
- The body currently uses a rectangular collision envelope. Contact reactions for arbitrary offset COM **have not** been validated; do not integrate directly into the Chamber 05 pedestal/contact loop until that adaptation is implemented and tested.
- This demonstration is a mechanics experiment, not a historically authenticated ancient Egyptian lifting method. Models are in SI units; masses and shapes are illustrative, not archaeological measurements.
- Separate platform/jar objects remain represented as one rigid composite body. True many-body dynamics are out of G02 scope.

## Source files

- `project/engine/compound-load.js` — compound mass computation and rigid-body adapter.
- `project/g02-tests.js` — verification.
- `project/g02-test-runner.html` — dashboard.
- `project/g02-compound-demo.html` and `project/g02-demo.js` — interactive scenario.
