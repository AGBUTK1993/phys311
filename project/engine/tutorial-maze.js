// Gates check the cargo disk's clearance at each wall crossing.
export const upperGalleryGates = [
    { x: -.95, low: .07, high: 1.4, label: 'Upper passage' },
    { x: .55, low: -.9, high: .35, label: 'Lower passage' }
];

export function blockedGate(before, after, radius, gates = upperGalleryGates) {
    const dx = after.x - before.x;
    if (dx === 0) return null;
    for (const gate of gates) {
        const fraction = (gate.x - before.x) / dx;
        if (fraction <= 0 || fraction > 1) continue;
        const y = before.y + fraction * (after.y - before.y);
        if (y - radius < gate.low || y + radius > gate.high) return gate;
    }
    return null;
}

export function drawTutorialMaze(ctx, camera, gates = upperGalleryGates) {
    ctx.save();
    ctx.strokeStyle = '#cb9a65';
    ctx.fillStyle = '#173f66';
    ctx.font = 'bold 14px system-ui';
    ctx.lineWidth = 5;
    for (const gate of gates) {
        const top = camera.toScreen({ x: gate.x, y: gate.high });
        const bottom = camera.toScreen({ x: gate.x, y: gate.low });
        ctx.beginPath();
        ctx.moveTo(top.x, -100);
        ctx.lineTo(top.x, top.y);
        ctx.moveTo(bottom.x, bottom.y);
        ctx.lineTo(bottom.x, ctx.canvas.height + 100);
        ctx.stroke();
        ctx.fillText(gate.label, top.x + 8, (top.y + bottom.y) / 2);
    }
    ctx.restore();
}
