# Phase 5G06.5 — Laboratory Reorganization

## Installation (Windows / VS Code)

This ZIP contains a **complete `project/` folder** built from `project_ZIP_17.zip`. It is NOT an overlay-only patch: the old G01–G06 files in the project root must also be removed, or the root will remain cluttered.

1. In GitHub Desktop, verify your working tree is clean; keep your pushed commit as your recovery point.
2. Close Live Server and VS Code editing windows for the project.
3. Rename your existing `phys311/project` to `phys311/project_before_lab_migration` (outside the repo, or place it elsewhere so it isn't accidentally committed). Better yet, copy it outside the repository as a backup.
4. Extract this ZIP and place its **project** directory at `phys311/project`.
5. Reopen the workspace and start Live Server. Visit `http://127.0.0.1:5500/project/index.html`, select **Chamber Select**, then **Physics Laboratory** (last card).
6. Open each experiment and click **Run Gxx physics checks (popup)**. Confirm the real test results display and that the equations **beside the original sliders** update when parameters change.
7. Check all six independent test dashboards (links remain inside the demo folders), then the main physics and save regression pages.
8. Review the GitHub Desktop diff carefully: it will show the old root demo pages as removed and the new nested files as added. Only commit after the browser checks pass.

## Location changes

- `project/demos/index.html`: laboratory gallery
- `project/demos/demo01/` through `demo06/`: each demo, its JS, tests, and standalone test runner
- `project/demos/lab-ui.js`: shared **read-only educational equation panels** and genuine test popups
- `project/validation/demo-reports/`: G01–G06 physics reports plus 5F and 5E.7 validation reports
- `project/PROGRESS.md` and `project/PHYSICS_BACKLOG.md`: both still in the project root
- `project/engine/`: unchanged physics implementations

The old standalone demo URLs have moved. Navigate from the Laboratory gallery instead. Original game and save keys are unchanged.

## Scope and limitations

The equation cards are *educational derived readouts* beside the controls, not alternate physics solvers. They intentionally show selected governing relationships; only the existing simulation and test modules determine the motion. Some demonstration playback remains static, as before, except G06's animated playback.

New paths and graphical navigation need browser verification. The six migrated test functions passed a local JS rerun, but no claim is made that browser navigation has passed until you test it.

## Screenshots (only two required)

- `validation/screenshots/phase5G065_lab_gallery.png` — gallery showing six experiments
- `validation/screenshots/phase5G065_equations_and_tests.png` — one experiment with its equation cards and  test popup open
