export const gravity = 9.81;

export function drop(time, mass, density, dragCoefficient, area) {
    const k = density * dragCoefficient * area / 2;
    if (k === 0) return { distance: gravity * time ** 2 / 2, speed: gravity * time, force: 0, terminal: Infinity };
    const terminal = Math.sqrt(mass * gravity / k);
    const u = gravity * time / terminal;
    const speed = terminal * Math.tanh(u);
    const logCosh = u < .001 ? u ** 2 * (.5 - u ** 2 / 12) : u + Math.log1p(Math.exp(-2 * u)) - Math.LN2;
    return { distance: terminal ** 2 / gravity * logCosh, speed, force: k * speed ** 2, terminal };
}

// Planar wrap around a fixed peg. The endpoint guides keep both free spans fixed.
export function snag(angle, radius, freeSpans, naturalLength, stiffness) {
    const wrapped = radius * Math.abs(angle);
    const path = freeSpans + wrapped;
    const extension = Math.max(0, path - naturalLength);
    return { wrapped, path, extension, tension: stiffness * extension, energy: stiffness * extension ** 2 / 2 };
}
