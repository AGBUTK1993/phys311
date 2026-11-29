## L01 — Distributed Rope and Lifting-System Coupling

**Status:** PENDING BROWSER ACCEPTANCE

- Added 2D moving-segment tensile ropes to the experimental integrated hoist.
- Rope mass is dynamically simulated; upper cable force feeds drum torque, lower cable force acts on the rigid artifact.
- Preserved independent segment failure, material-dependent strengths, pulley generalized inertia, motor speed/torque and holding brake.
- Retained explicitly selectable quasi-static baseline for A/B comparisons.
- Added 16 new coupling checks; 24 existing integration checks preserved (40/40 locally).
- Documentation: `validation/integration/L01_DYNAMIC_LIFTING_COUPLING.md`.
- Remaining: browser acceptance; additional cargo/rigid-body contact integration; story chamber deployment.
