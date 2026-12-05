// SI units, y up. One disk tips outward around the right platform corner.
const gravity = 9.81;
const epsilon = 1e-9;

function edgePosition(board, cargo) {
    return board.localPointToWorld({ x: cargo.length / 2, y: cargo.thickness / 2 });
}

function pivotState(board, cargo, shot) {
    const pivot = edgePosition(board, cargo);
    const offsetX = pivot.x - board.pos.x;
    const offsetY = pivot.y - board.pos.y;
    const omega = board.angularVelocity;
    const alpha = board.angularAcceleration || 0;
    const ax = board.acc.x - alpha * offsetY - omega ** 2 * offsetX;
    const ay = board.acc.y + alpha * offsetX - omega ** 2 * offsetY;
    const nx = Math.sin(shot.angle);
    const ny = Math.cos(shot.angle);
    return {
        pivot, ax, ay, nx, ny,
        vx: board.vel.x - omega * offsetY,
        vy: board.vel.y + omega * offsetX,
        angularAcceleration: ((gravity + ay) * nx - ax * ny) / (1.5 * shot.radius),
        normalAcceleration: ax * nx + (gravity + ay) * ny - shot.radius * shot.omega ** 2
    };
}

function updatePivotPose(shot, p) {
    const { radius, omega } = shot;
    shot.x = p.pivot.x + radius * p.nx;
    shot.y = p.pivot.y + radius * p.ny;
    shot.vx = p.vx + radius * omega * p.ny;
    shot.vy = p.vy - radius * omega * p.nx;
}

export function beginJarEdgeRelease(rig) {
    if (rig.cargoDynamics !== 'coupled' || rig.jarRelease) return false;
    const jar = rig.cargo.jars.at(-1);
    if (!jar || jar.fallen || Math.abs(rig.body.angle) > Math.PI / 4) return false;
    // The test control explicitly stages the jar at the corner and gives it
    // a small outward speed. It is a controlled initial condition.
    const shot = {
        name: jar.name, mass: jar.mass, radius: jar.radius, mode: 'tipping',
        angle: -rig.body.angle, omega: .32 / jar.radius - rig.body.angularVelocity,
        elapsed: 0, events: [{ type: 'tip', time: 0 }]
    };
    updatePivotPose(shot, pivotState(rig.body, rig.cargo, shot));
    jar.fallen = true;
    jar.mode = 'fallen';
    rig.jarRelease = shot;
    return true;
}

function landingCandidate(shot, dt, surface) {
    const h = shot.y - shot.radius - surface.y;
    if (h < -epsilon) return null;
    const time = (shot.vy + Math.sqrt(shot.vy ** 2 + 2 * gravity * Math.max(0, h))) / gravity;
    if (time > dt + epsilon) return null;
    const x = shot.x + shot.vx * time;
    if (x < surface.minX || x > surface.maxX) return null;
    return { time, x, surface };
}

function stepFlight(shot, pedestal, dt) {
    const surfaces = [{ name: 'floor', y: 0, minX: -Infinity, maxX: Infinity }];
    if (pedestal) surfaces.push({ name: 'pedestal', y: pedestal.topY, minX: pedestal.xMin, maxX: pedestal.xMax });
    const hit = surfaces.map(surface => landingCandidate(shot, dt, surface))
        .filter(Boolean).sort((a, b) => a.time - b.time)[0];
    const travel = hit ? hit.time : dt;
    shot.x += shot.vx * travel;
    shot.y += shot.vy * travel - .5 * gravity * travel ** 2;
    shot.angle += shot.omega * travel;
    shot.vy -= gravity * travel;
    shot.elapsed += travel;
    if (hit) {
        const impactSpeed = -shot.vy;
        // Inelastic capture by a fixed surface: translational and spin
        // energy are dissipated. This increment does not model rebound.
        const energyLost = .5 * shot.mass * (shot.vx ** 2 + shot.vy ** 2)
            + .25 * shot.mass * shot.radius ** 2 * shot.omega ** 2;
        shot.x = hit.x;
        shot.y = hit.surface.y + shot.radius;
        shot.vx = shot.vy = shot.omega = 0;
        shot.mode = 'landed';
        shot.events.push({ type: 'land', time: shot.elapsed, surface: hit.surface.name, impactSpeed, energyLost });
    }
}

export function stepJarEdgeRelease(rig, dt) {
    const shot = rig.jarRelease;
    if (!shot || shot.mode === 'landed') return;
    if (shot.mode === 'tipping') {
        const { body, cargo } = rig;
        const p = pivotState(body, cargo, shot);
        updatePivotPose(shot, p);
        // A corner can push but cannot pull. The remaining contact arc is
        // the upper-to-outer quarter of the moving board's corner.
        if (p.normalAcceleration <= 0 || shot.angle + body.angle >= Math.PI / 2) {
            shot.mode = 'flight';
            shot.events.push({ type: 'release', time: shot.elapsed });
        } else {
            const rx = p.ax + shot.radius * (p.angularAcceleration * p.ny - shot.omega ** 2 * p.nx);
            const ry = p.ay + gravity - shot.radius * (p.angularAcceleration * p.nx + shot.omega ** 2 * p.ny);
            body.applyForceAtPoint({ x: -shot.mass * rx, y: -shot.mass * ry }, p.pivot);
            shot.angle += shot.omega * dt + .5 * p.angularAcceleration * dt ** 2;
            shot.omega += p.angularAcceleration * dt;
            shot.elapsed += dt;
            return;
        }
    }
    stepFlight(shot, rig.pedestal, dt);
}
