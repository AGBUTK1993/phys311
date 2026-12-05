// Frictionless disks in inward-facing half-planes. Units are SI, with y up.
import { resolvePair } from './collisions.js';

export function resolvePlane(disk, plane, restitution) {
    const { x: nx, y: ny } = plane.normal;
    const gap = disk.pos.x * nx + disk.pos.y * ny - plane.offset - disk.radius;
    if (gap > 0) return null;

    disk.pos.x -= gap * nx;
    disk.pos.y -= gap * ny;
    const incoming = disk.vel.x * nx + disk.vel.y * ny;
    if (incoming >= 0) return null;

    const impulse = -(1 + restitution) * incoming / disk.invMass;
    disk.vel.x += impulse * disk.invMass * nx;
    disk.vel.y += impulse * disk.invMass * ny;
    return { incoming, outgoing: -restitution * incoming, impulse };
}

export function stepContactLab(disks, planes, dt, { gravity = 0, restitution = 0 } = {}) {
    for (const disk of disks) {
        disk.vel.y -= gravity * dt;
        disk.pos.x += disk.vel.x * dt;
        disk.pos.y += disk.vel.y * dt;
    }

    let impact = null;
    // Revisit contacts because correcting one overlap can create another.
    // Only the first sweep applies restitution to avoid repeated rebound.
    for (let sweep = 0; sweep < 12; sweep++) {
        const e = sweep === 0 ? restitution : 0;
        for (let i = 0; i < disks.length; i++) {
            for (let j = i + 1; j < disks.length; j++) {
                resolvePair(disks[i], disks[j], e);
            }
        }
        for (const disk of disks) {
            for (const plane of planes) {
                const contact = resolvePlane(disk, plane, e);
                if (sweep === 0 && contact) impact = contact;
            }
        }
    }
    return impact;
}
