// Idealized monotonic tensile loading with unloading/reloading; SI units.
export function deformation(extension, previousPeak, stiffness, yieldForce) {
    const peak = Math.max(previousPeak, extension);
    const permanent = Math.max(0, peak - yieldForce / stiffness);
    const force = stiffness * Math.max(0, extension - permanent);
    return { peak, permanent, force, dissipated: yieldForce * permanent };
}

// Bilinear cohesive traction converted to total force for a single joint.
export function fracture(opening, previousPeak, stiffness, strength, energy) {
    const peak = Math.max(previousPeak, opening);
    const onset = strength / stiffness;
    const separation = 2 * energy / strength;
    const envelope = p => p <= onset ? stiffness * p
        : strength * Math.max(0, (separation - p) / (separation - onset));
    const peakForce = envelope(peak);
    const damage = peak ? 1 - peakForce / (stiffness * peak) : 0;
    const softening = Math.max(0, Math.min(separation, peak) - onset);
    const work = .5 * stiffness * Math.min(onset, peak) ** 2
        + strength * softening * (1 - softening / (2 * (separation - onset)));
    return { peak, onset, separation, damage, force: opening * stiffness * (1 - damage),
        dissipated: Math.max(0, work - .5 * peakForce * peak) };
}
