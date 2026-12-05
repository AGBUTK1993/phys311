// Frictionless disks in inward-facing half-planes. Units are SI, with y up.
// Resolve an overlapping pair. Return true if an impulse was applied.
function resolvePair(a, b, e = 1) {
  const dx = b.pos.x - a.pos.x;
  const dy = b.pos.y - a.pos.y;
  const radiusSum = a.radius + b.radius;
  const distanceSquared = dx * dx + dy * dy;

  if (distanceSquared >= radiusSum * radiusSum) return false;

  const inverseMassSum = a.invMass + b.invMass;
  if (inverseMassSum === 0) return false;

  const distance = Math.sqrt(distanceSquared);

  // The normal points from a toward b.
  // Coincident centers need a fallback direction.
  const nx = distance > 0 ? dx / distance : 1;
  const ny = distance > 0 ? dy / distance : 0;

  // 1. Remove overlap, moving lighter bodies farther.
  const overlap = radiusSum - distance;
  const correctionA = overlap * a.invMass / inverseMassSum;
  const correctionB = overlap * b.invMass / inverseMassSum;

  a.pos.x -= nx * correctionA;
  a.pos.y -= ny * correctionA;
  b.pos.x += nx * correctionB;
  b.pos.y += ny * correctionB;

  // 2. Measure relative velocity along the collision normal.
  const relativeVX = b.vel.x - a.vel.x;
  const relativeVY = b.vel.y - a.vel.y;
  const vn = relativeVX * nx + relativeVY * ny;

  // Separating guard: do not bounce bodies already moving apart.
  if (vn > 0) return false;

  // Zero normal relative speed needs no impulse.
  if (vn === 0) return false;

  // 3. Apply equal-and-opposite impulses.
  const impulse = -(1 + e) * vn / inverseMassSum;

  a.vel.x -= impulse * nx * a.invMass;
  a.vel.y -= impulse * ny * a.invMass;
  b.vel.x += impulse * nx * b.invMass;
  b.vel.y += impulse * ny * b.invMass;

  return true;
}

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
