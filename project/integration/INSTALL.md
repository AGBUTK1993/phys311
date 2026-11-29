# I01–I04 Combined Integration Trial — Installation

This is an **overlay patch** generated from `project_ZIP_18.zip`.

1. Commit or back up the current `phys311/project/` folder.
2. Extract this ZIP to a temporary folder. Copy its `project/` contents into your existing `phys311/project/`, merging folders.
3. When prompted, replace **only `project/index.html`** (the new Chamber Select tile). All other included files are new.
4. Start VS Code Live Server at your usual project root.
5. Open `http://127.0.0.1:5500/project/index.html`, choose Chamber Select, then **Integrated Hoist Trial**. If you use another Live Server port, use that port.
6. Direct test URL: `http://127.0.0.1:5500/project/integration/tests.html`.
7. In the trial, click **Start / resume**, hold **Raise** or **Lower**, or use W/S or arrow keys while focus is outside the sliders. Release to let the brake hold the rail. Click **Reset Trial** to restore intact ropes.
8. Try setting **Left rope condition** to 15%, then run to see one-sided material failure.
9. Run the twenty checks, then the original physics and save regressions. Verify Chamber 05 and its saved results.
10. Do NOT treat the integration as complete until the browser tests and the physical modeling boundaries in the report have been reviewed.

All new files belong under `phys311/project` as requested. No game save keys are written by the trial.
