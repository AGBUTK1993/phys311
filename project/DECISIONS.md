## Suspension damping for playable delivery

Planned: Use an undamped suspended load and require it to remain
fully inside the delivery zone below 0.2 m/s for one continuous
simulated second.

Observed: The load continued swinging. Near the turning points,
it slowed down but overlapped the zone boundary; inside the zone,
it moved too quickly. A separate stationary test successfully
triggered delivery after one second.

Changed: Added suspension damping with a rate of 0.35 s^-1.
The normal gameplay test then reached successful delivery.
The zone, speed limit, and required hold time were unchanged.

Physics consequence: The damper removes mechanical energy.
Conservation tests must disable damping and hold the support fixed.

## 2026-11-21 — Retrospective: interface and input

Decision: Keep gameplay controls as HTML elements over the canvas,
with settings and physics tools inside the menu.

Reason: Support keyboard, mouse, and touch interaction while keeping
the play area visible.

Behavior: Gameplay shortcuts operate when the game has focus.
Settings controls retain normal keyboard input. Opening the menu
pauses play; closing it does not automatically resume.

Validation: Main desktop controls and the menu/fullscreen sequence
were manually checked. Mobile testing found layout problems that
are being corrected incrementally.

## 2026-11-21 — Retrospective: chambers and vertical lifting

Decision: Use selectable chambers that introduce mechanics gradually.
Restart resets the selected chamber rather than the entire game.

Implementation: Added vertical support movement in the Upper Gallery
chamber. Vertical rail movement and rope-length adjustment are
separate controls.

Physics consequence: Moving the support can transfer energy to or
from the suspended artifact. Conservative testing fixes the support
and disables damping.

Validation: Chamber selection after the final chamber was confirmed
available. Vertical movement and chamber restart were manually checked.

## 2026-11-21 — Retrospective: winching and rope failure

Decision: Model a massless rope with adjustable length and distinct
taut, slack, and broken states.

Reason: Add lifting and failure mechanics while keeping the model
manageable for the beta.

Physics: Winching changes angular motion and tension. A slack or
broken rope exerts no tension. Breaking preserves the artifact's
velocity, after which it follows free fall.

Limitations: Slack recapture uses an ideal inelastic catch. The model
does not resolve an elastic catch-force peak. The curved slack-rope
drawing is illustrative, not a simulation of massive rope segments.
Floor and obstacle interactions remain future work.

Validation: Manual checks confirmed winching, deliberate breaking,
restart, chamber navigation, and conservative-mode controls.
Mobile verification follows deployment.

## 2026-11-22 — Current increment: winch gears and strength

Decision: Add Fine, Normal, and Fast winch gears, controlled with
H/K, numpad 4/6, and on-screen buttons. Retain U/J, numpad 8/2,
and the slider for rope-length control.

Reason: Let players trade precision for speed and greater tension.

Decision: Reduce default breaking strength from 35 N to 26 N.
This changes rope strength, not the tension required to support
the artifact.

Evidence: Development numerical checks found ordinary chamber
completion below 22 N peak tension. Combined lifting and fast
reeling exceeded 26 N in a tested case.

Status: Integration checks are pending. Syntax errors in main.js
must be resolved before this increment is committed.

## 2026-11-22 — Presentation and fullscreen

Decision: Group support and rope-length sliders in one panel.
Remove the shortcut strip and provide a Controls button beside Menu.

Decision: Give the ball-box scene the sandstone background.
Fit its existing arena more closely with the camera.

Constraint: Entering fullscreen must not restart the simulation,
move collision walls, or alter physical state. Preserve uniform
scaling so circles remain circular.

## 2026-11-22 — Planned Egyptian astronomy expansion

Decision: Develop the orbit scene as Senenmut's Celestial Chamber,
using documented Egyptian astronomical imagery.

Constraint: Distinguish historical imagery and uncertain star
identifications from the modern physics used for gameplay.

Future possibilities: Sopdet's Return and a decan-based night clock.
These are planned ideas, not implemented features.

## 2026-11-22 — Desktop checkpoint and remaining layout issues

Validation: Desktop checks passed except for the layout issues
listed below. Mobile testing remains pending deployment.

Known issues:
- The ball-arena boundaries do not yet match the sandstone play area
  and currently overlap the upper teal banner.
- The slider and gear panel occupies too much vertical space.
- A lower-left control appears obscured by Menu and Controls.

Next changes: Compact the slider panel, separate overlapping controls,
and align the arena presentation with the sandstone region.
Fullscreen must preserve the running simulation's physical state.

Planned scarab artwork: Approximately 65% deep lapis-ultramarine
and 35% Egyptian blue. Exact colors will follow reference photos.
This artwork is not implemented yet.

Planned: Keep the gameplay controls usable in narrow windows and align the chamber and view controls with the teal banner.
Did: Renamed the horizontal slider label, made the compact layout respond to the game area's width, replaced the latest slider-layout rules, and aligned the banner graphics with its HTML controls.
Why: The previous layout could squeeze slider tracks and place controls outside the banner. Other game expansion is deferred while completing the required beta checks and documentation.

Planned: Make physics diagnostics accessible without covering gameplay on startup.
Did: Added collapsible diagnostics and graph sections above the canvas while retaining the B/G overlay panels.
Why: Reviewers can inspect the measurements without immediately obstructing the game; fullscreen users retain the existing panels.

## 2026-11-22 — Final Week 12 validation and submission checkpoint

Planned: Complete the MUST-tier physics validation, CPU-throttling check, and documentation before attempting further gameplay expansion.

Did: Completed the 60-second conservative-energy validation with a maximum relative energy error of 0.001414556%, below the 0.1% tolerance. The small-angle period test measured 3.475144182 s against an expected 3.474609414 s, a relative error of approximately 0.01539%, below the 1% tolerance.

Why: Both numerical tests are required evidence that the suspension model behaves as expected under controlled conditions.

Planned: Verify that the simulation remains usable with reduced CPU performance.

Did: Tested Chrome at 4× CPU throttling. Sixty simulated seconds required approximately 60.53 seconds of real time. The displayed FPS remained between 60.0 and 60.1, with no noticeable stuttering.

Why: This provides evidence of stable fixed-timestep behavior under the tested conditions without assuming identical performance across all devices.

Planned: Complete mobile layout verification and make additional interface improvements.

Did: Tested the deployed game on an iPhone and identified overlapping controls in portrait orientation. Deferred further interface changes until after the required Module 12 submission.

Why: The current desktop implementation and numerical validation are sufficiently developed for the beta milestone. Additional CSS changes could introduce regressions immediately before submission. Mobile compatibility remains an outstanding improvement rather than a completed verification.

## 2026-11-29 — Assignment 13 release freeze and usability corrections

Decision: Freeze new gameplay features during the final grading release. Permit only explicit rubric requirements, defect fixes, reproducible testing and documentation. Post-submission experiments belong on a separate development branch until grading is complete.

SHOULD-tier retrospective (proposal): Tension and motion-speed readouts are present. Fine/Normal/Fast winch gears and rope-length controls support adjustable challenge conditions. The renderer has motion-trail support (`renderer.showTrails`); its visibility in every chamber has not been established by this audit, so it is not asserted as universally enabled. Keyboard, mouse and touch behaviors received manual acceptance checks; not every conceivable initial condition was exhausted.

Subtraction pass: Keep diagnostic overlays collapsible and put controls in separate responsive rows, rather than layering extra explanatory elements across the simulation. Cosmetic flourishes in the Egyptian design remain but do not replace physical labels, force/tension measurements or the distance scale. This documents the verified decluttering of controls, not a claim that every decorative asset was removed.

Mobile: Fixed overlapping touch controls and an orientation-related compressed canvas using phone-scoped CSS. Author retested the deployed site in portrait/landscape and accepted minor residual presentation issues.

Scale: Added a camera-calibrated 1 m ruler in the renderer, positioned to avoid the Fullscreen button.

Release: Default to the explanatory project page; retain expanded view for gameplay. Preserve 75/75 integration regression behavior and defer further optional mechanics.
