# Foundational 03 — Contact, Impact, and Restitution

## Scope

This animated laboratory uses the existing `engine/pedestals.js`, `engine/contact-geometry.js`, and `engine/contact-response.js` modules to simulate a circle striking a finite, immovable, frictionless horizontal pedestal. The collision normal is evaluated by the game's actual detector and the normal impulse by its actual solver. Gravity and the free-flight motion are integrated with a fixed 0.002 s timestep.

## Equations

Free fall from rest, speed before the first impact: `v = sqrt(2 g h)`, with `h` measured from the bottom of the circle to the surface; frictionless normal restitution: `v_after = -e v_before`; impulse magnitude for an immovable surface: `J = m(1+e)|v_before|`; kinetic energy ratio: `K_after/K_before = e²`.

## Assumptions / exclusions

No surface friction, torsional collision impulse, artifact deformation, sound, fracturing, moving pedestal, or arbitrary polygon/edge collision. At low impact velocities, the demo imposes resting contact to suppress numerical bouncing under gravity. Changing mass, radius, gravity, and restitution in continuous mode takes effect on the active state; changing the initial drop height resets the simulation.

## Acceptance

Run 16 automated tests using `Run physics checks (popup)`. Check 4.0 s timed and untimed modes, live adjustments, and the equation panel below the controls. Save screenshot `phase5G066C_contact.png` and `phase5G066C_contact_checks.png` in `validation/screenshots/`.
