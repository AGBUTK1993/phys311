/* G01 — planar composite mass distribution, SI units.
   Reference origin is an arbitrary body-fixed point (geometric centre in demo).
   A uniform rectangular substrate and point-mass inclusions are rigidly bonded.
   Point-mass inclusions model compact loads; their intrinsic spin inertia is zero.
   x right, y up, angular motion CCW. */
import { Body } from './body.js';

function finitePositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be finite and positive`);
  return value;
}
function finite(value, name) {
  if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
  return value;
}

export function computeMassDistribution({ substrate, inclusions = [] } = {}) {
  if (!substrate || !Array.isArray(inclusions)) throw new Error('Provide substrate and an inclusions array');
  const width = finitePositive(substrate.width, 'substrate width');
  const height = finitePositive(substrate.height, 'substrate height');
  const baseMass = finitePositive(substrate.mass, 'substrate mass');
  const baseX = finite(substrate.x ?? 0, 'substrate x');
  const baseY = finite(substrate.y ?? 0, 'substrate y');
  const parts = [{ name: 'Uniform substrate', mass: baseMass, x: baseX, y: baseY,
    intrinsicInertia: baseMass * (width * width + height * height) / 12 }];
  for (const [i, part] of inclusions.entries()) {
    if (!part) throw new Error(`Inclusion ${i} is missing`);
    parts.push({ name: String(part.name ?? `Inclusion ${i + 1}`),
      mass: finitePositive(part.mass, `inclusion ${i} mass`),
      x: finite(part.x, `inclusion ${i} x`), y: finite(part.y, `inclusion ${i} y`),
      intrinsicInertia: 0 });
  }
  const mass = parts.reduce((sum, p) => sum + p.mass, 0);
  if (!Number.isFinite(mass) || mass <= 0) throw new Error('Total mass overflow');
  const cx = parts.reduce((sum, p) => sum + p.mass * p.x, 0) / mass;
  const cy = parts.reduce((sum, p) => sum + p.mass * p.y, 0) / mass;
  const inertia = parts.reduce((sum, p) => sum + p.intrinsicInertia +
    p.mass * ((p.x - cx) ** 2 + (p.y - cy) ** 2), 0);
  finitePositive(inertia, 'composite inertia');
  const inertiaAtOrigin = inertia + mass * (cx ** 2 + cy ** 2);
  return Object.freeze({ mass, com: Object.freeze({ x: cx, y: cy }), inertia,
    inertiaAtOrigin, width, height, baseMass,
    parts: Object.freeze(parts.map(p => Object.freeze({ ...p }))) });
}

/* Installs the calculated physical mass and moment of inertia into the actual
   Body rigid-body integrator. Body.pos represents the COM in world coordinates;
   body-local attachment points must therefore be measured FROM THE COM. */
export function createDistributedBody(distribution, { x = 0, y = 0, name = 'Composite artifact' } = {}) {
  if (!distribution || !Number.isFinite(distribution.mass) || !Number.isFinite(distribution.inertia) || distribution.inertia <= 0) {
    throw new Error('Valid mass-distribution result required');
  }
  const b = new Body({ m: distribution.mass, name });
  b.configureGeometry({ type: 'rectangle', width: distribution.width, height: distribution.height });
  b.inertia = distribution.inertia;
  b.invInertia = 1 / b.inertia;
  b.pos.set(finite(x, 'x'), finite(y, 'y'));
  b.massDistribution = distribution;
  return b;
}

export function designPointToBodyLocal(distribution, point) {
  return { x: finite(point.x, 'attachment x') - distribution.com.x,
    y: finite(point.y, 'attachment y') - distribution.com.y };
}
export function designPointToWorld(body, designPoint) {
  if (!body.massDistribution) throw new Error('Body has no mass distribution');
  return body.localPointToWorld(designPointToBodyLocal(body.massDistribution, designPoint));
}
