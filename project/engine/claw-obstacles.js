// Coordinates are in the rig's local meters, and the rope is not a collision body.
export const mazeObstacles = [
    { x: 2.05, y: .15, w: .45, h: 1.11 },
    { x: 3.55, y: 1.98, w: .40, h: 4.9 },
    { x: 4.77, y: .15, w: .24, h: 1.02 }
];

export function touchesObstacle(body, radius, obstacles) {
    return obstacles.some(({ x, y, w, h }) => {
        // Most maze segments are far from the moving body.
        if (body.x + radius < x || body.x - radius > x + w ||
            body.y + radius < y || body.y - radius > y + h) return false;
        return Math.hypot(body.x - Math.max(x, Math.min(x + w, body.x)),
            body.y - Math.max(y, Math.min(y + h, body.y))) < radius;
    });
}
