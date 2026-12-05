const hookMass = .45;
const cargoMass = 1.25;
const stiffness = 390;
const damping = 15;
const gravity = 9.81;
export const floor = .35;
export const cargoHeight = .36;

export function createRig({ mass = cargoMass, eye = cargoHeight } = {}) {
    const state = {
        anchor: { x: 1.7, y: 3.7 }, paidOut: 1.5,
        hook: { x: 1.7, y: 0, vx: 0, vy: 0 },
        cargo: { x: 2.6, y: floor, vx: 0, vy: 0 },
        offset: null, tension: hookMass * gravity, mass, eye
    };
    state.hook.y = state.anchor.y - state.paidOut - state.tension / stiffness;
    return state;
}

export function toggleLatch(state) {
    if (state.broken) return "The rope has broken. Restart to try again.";
    if (state.offset) {
        state.offset = null;
        return 'Released. Cargo keeps its position and velocity.';
    }
    const { hook, cargo } = state;
    if (Math.hypot(hook.x - cargo.x, hook.y - cargo.y - (state.eye ?? cargoHeight)) > .16) {
        return 'Move the hook closer to the cargo eye.';
    }
    if (Math.hypot(hook.vx - cargo.vx, hook.vy - cargo.vy) > .55) {
        return 'Slow the hook down before closing the latch.';
    }
    state.offset = { x: cargo.x - hook.x, y: cargo.y - hook.y };
    hook.vx = cargo.vx = (hookMass * hook.vx + state.mass * cargo.vx) / (hookMass + state.mass);
    hook.vy = cargo.vy = (hookMass * hook.vy + state.mass * cargo.vy) / (hookMass + state.mass);
    return 'Latched. Shorten the rope to lift.';
}

export function stepRig(state, targetX, targetLength, dt, targetY = state.anchor.y, payoutSpeed = .8) {
    const { anchor, hook, cargo, offset } = state;
    const limit = (delta, speed) => Math.max(-speed * dt, Math.min(speed * dt, delta));
    const anchorStep = limit(targetX - anchor.x, state.horizontalSpeed ?? .85);
    const payout = limit(targetLength - state.paidOut, payoutSpeed);
    const lift = limit(targetY - anchor.y, .7);
    anchor.y += lift;
    anchor.x += anchorStep;
    state.paidOut += payout;

    const dx = anchor.x - hook.x, dy = anchor.y - hook.y;
    const length = Math.hypot(dx, dy);
    const ux = length ? dx / length : 0, uy = length ? dy / length : 0;
    const extension = Math.max(0, length - state.paidOut);
    const extensionRate = (anchorStep / dt - hook.vx) * ux + (lift / dt - hook.vy) * uy - payout / dt;
    const mass = hookMass + (offset ? state.mass : 0);
    const combinedTension = !state.broken && extension > 0 ? Math.max(0, stiffness * extension + damping * extensionRate) : 0;
    if (state.sarcophagus) {
        // Split the shared rig tension only while both lifting lines carry cargo.
        state.lineTensions = state.latchCount === 1
            ? [combinedTension, 0] : [combinedTension / 2, combinedTension / 2];
        state.tension = state.lineTensions[0] + state.lineTensions[1];
    } else state.tension = combinedTension;
    const advance = (body, ax, ay, minimumY, maximumY) => {
        body.vx += ax * dt;
        body.vy += ay * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        if (body.y <= minimumY) {
            body.y = minimumY;
            body.vy = Math.max(0, body.vy);
            body.vx *= Math.exp(-9 * dt);
        }
        if (body.y >= maximumY) {
            body.y = maximumY;
            body.vy = Math.min(0, body.vy);
        }
    };
    const cargoFloor = state.cargoFloor ?? floor;
    advance(hook, state.tension * ux / mass - .5 * hook.vx,
        state.tension * uy / mass - gravity - .5 * hook.vy,
        offset ? Math.max(.05, cargoFloor - offset.y) : (state.hookFloorY ?? .05),
        (state.ceilingY ?? Infinity) - .15 - Math.max(0, offset?.y ?? 0));
    if (offset) {
        cargo.x = hook.x + offset.x;
        cargo.y = hook.y + offset.y;
        cargo.vx = hook.vx;
        cargo.vy = hook.vy;
    } else advance(cargo, 0, -gravity, cargoFloor, (state.ceilingY ?? Infinity) - .3);
}

export function rigEnergy(state) {
    const bodyEnergy = (body, mass) =>
        mass * (gravity * body.y + .5 * (body.vx ** 2 + body.vy ** 2));
    const stretch = Math.max(0, Math.hypot(state.anchor.x - state.hook.x, state.anchor.y - state.hook.y) - state.paidOut);
    return bodyEnergy(state.hook, hookMass) + bodyEnergy(state.cargo, state.mass)
        + (state.broken ? 0 : .5 * stiffness * stretch ** 2);
}


export function rigKineticEnergy(state) {
    return .5 * hookMass * (state.hook.vx ** 2 + state.hook.vy ** 2)
        + .5 * state.mass * (state.cargo.vx ** 2 + state.cargo.vy ** 2);
}
