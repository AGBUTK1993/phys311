# Foundational Physics Laboratory — Pendulum Motion and Damping

## Scope
Uses the original `SuspensionWorld` from `project/engine/suspension.js`, including its angular equation, velocity-Verlet-style integration, radial tension, and exponential angular damping.

## Model
For stationary support, `thetä = -(g/L)sin(theta)`; damping is applied multiplicatively to angular velocity inside the numerical step. Tension is `m[L omega² + g cos(theta)]` with stationary support. No rope stretch, distributed rope mass, or collision contact is modeled here.

## Validation
10 non-destructive browser checks cover geometry, tension, restoring acceleration, equilibrium, energy behavior, damping, time advancement, and parameter scaling. Run from the in-demo test dialog. These supplement (not replace) original regression checks.

## Educational notes
The small-angle period `2π√(L/g)` is only an approximation: large-angle periods increase. The mass cancels from angular acceleration for the ideal rigid-length pendulum but affects rope tension.
