// Linearized beam with vertical, tension-only springs. SI units.
export const anchors = [-1.5, -.5, .5, 1.5];
export const stiffness = [1800, 2400, 2400, 1800];

export function supportLoads(weight, center, broken) {
    const available = anchors.map((_, i) => i).filter(i => !broken.has(i));
    for (let mask = 1; mask < 2 ** available.length; mask++) {
        const active = available.filter((_, bit) => mask & (1 << bit));
        let a = 0, b = 0, c = 0;
        for (const i of active) {
            a += stiffness[i];
            b += stiffness[i] * anchors[i];
            c += stiffness[i] * anchors[i] ** 2;
        }
        const determinant = a * c - b ** 2;
        if (determinant <= 0) continue;
        const drop = weight * (c - b * center) / determinant;
        const tilt = weight * (a * center - b) / determinant;
        const extensions = anchors.map(x => drop + tilt * x);
        if (!available.every(i => active.includes(i) ? extensions[i] >= -1e-10 : extensions[i] <= 1e-10)) continue;
        return { drop, tilt, loads: extensions.map((extension, i) => broken.has(i) ? 0 : stiffness[i] * Math.max(0, extension)) };
    }
    return null;
}

export function wrapLimit(holding, friction, angleRadians) {
    return holding * Math.exp(friction * angleRadians);
}
