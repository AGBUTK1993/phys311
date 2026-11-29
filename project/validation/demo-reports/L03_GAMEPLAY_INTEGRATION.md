# L03 — Canopic Jar Hoist: Playable Chamber Integration

Status: implemented, local numerical tests passed; browser acceptance pending.

## Gameplay flow

The Integrated Hoist Trial is now titled **Canopic Jar Hoist** in Chamber Select. The original tutorial chambers and Advanced Hoist remain independent. Players lower a carrying board to the pedestal while retaining four canopic jars and both ropes. The existing L01/L02 force-coupled rigid-body simulation is unchanged.

Acceptance is based on actual integrated rig state, requiring all conditions: 
- board bottom within 0.06 m of pedestal top;
- absolute vertical velocity < 0.06 m/s;
- absolute angular velocity < 0.05 rad/s;
- all four jars supported and none fallen;
- both ropes intact;
- elapsed simulated time >= 0.25 s;
- conditions persist for 0.35 simulated seconds to reduce momentary contact false positives.

On first acceptance per reset, the game pauses, writes a separate localStorage record, and shows the achieved delivery time, impact count, and accumulated impact exposure (J). These are **measured gameplay diagnostics**, not damage/fracture or preservation predictions. Ranking uses least accumulated impact exposure, then fewest impacts, then fastest time. Only accepted attempts update the record. No repeated saves during the same run.

The save key is `burial-shaft:integrated-hoist:v1`, and it is removed by the game's existing *Reset All Progress* button. The Chamber Select tile reads Available or Completed with completion count and best measured results.

## Regression

- Existing integration and numerical tests: 58 checks.
- New L03 acceptance, ranking, persistence and isolation tests: 17 checks.
- Total: 75 local checks passed; browser integration pending.

## Model limitations

The new playable chamber uses L01 moving rope segments and L02 constrained two-way cargo–board contact, retaining their documented approximations. It does not claim that independent jar flight, general rolling/tipping, all G01–G10 systems, or rope wrapping have been connected to the story engine. Existing five chambers' physics remains unchanged.

## Browser acceptance

1. Launch Canopic Jar Hoist from Chamber Select.
2. Raise/hold/lower, verify keyboard and Nudge controls.
3. Deliver safely: four jars retained, both ropes intact, board settled on pedestal; verify a saved result and Completed state on return.
4. Reload and ensure progress persists; confirm Reset All Progress clears the new record (only when intentionally testing reset).
5. Damage a rope or lose cargo and verify that attempt does not count as a completion.
6. Run integrated dashboard: 75/75. Run legacy suites if completing the final regression cycle.
