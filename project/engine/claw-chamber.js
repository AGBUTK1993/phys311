import { createReferenceMaze } from "./reference-mazes.js";
import { mazeObstacles, touchesObstacle } from "./claw-obstacles.js";
import { createRig, stepRig, toggleLatch, floor, rigEnergy, rigKineticEnergy } from "./claw-rig.js";

const offsetX = 3;
const offsetY = 1.7;
const ordinaryPad = { left: 1.35, right: 2.65 };

// Resolve motion one axis at a time so the claw can slide along a wall.
function stopAtMazeWall(body, before, blocked) {
    if (!blocked(body)) return false;
    const { x, y } = body;
    body.x = before.x;
    body.y = before.y;
    body.x = x;
    if (blocked(body)) {
        body.x = before.x;
        body.vx = 0;
    }
    body.y = y;
    if (blocked(body)) {
        body.y = before.y;
        body.vy = 0;
    }
    return true;
}

export function installClawChamber(world) {
    const mode = world.liftLevel.clawTutorial;
    const sarcophagus = mode === "sarcophagus";
    const maze = createReferenceMaze(world.liftLevel.id, world.load.radius, floor);
    const pad = maze?.pad ?? (sarcophagus ? { left: .92, right: 3.08 }
        : mode === "maze" ? { left: 1.45, right: 2.93 } : ordinaryPad);
    const rig = createRig(sarcophagus ? { mass: world.load.m, eye: .49 } : undefined);
    rig.hookFloorY = floor - (sarcophagus ? .24 : world.load.radius) + .12;
    rig.pad = pad;
    rig.originY = offsetY;
    rig.maze = maze;
    rig.obstacles = maze?.obstacles ?? (mode === "maze" ? mazeObstacles : []);
    rig.sarcophagus = sarcophagus;
    if (sarcophagus) { rig.latchCount = 0; rig.lineSpacing = .57; }
    world.claw = rig;
    world.clawFloorY = floor - offsetY - (sarcophagus ? .24 : world.load.radius);
    rig.armed = false;
    rig.jaw = 0;
    // Bring the initial hook into view just above and beside the eye.
    rig.anchor.x = rig.hook.x = 2.35;
    rig.paidOut = 2.75;
    rig.drumStart = rig.paidOut;
    if (mode) {
        rig.cargo.x = 1.1;
        rig.anchor.x = rig.hook.x = .85;
        rig.paidOut = sarcophagus ? 2.64 : 2.79;
        world.supportHeightMin = 1.35;
        world.supportHeightMax = 4.65;
        world.maxLength = 5.4;
        if (sarcophagus) world.winchGear = 0;
    }
    if (maze) {
        rig.cargo.x = rig.anchor.x = rig.hook.x = maze.startX;
        rig.cargo.y = maze.startY - .25;
        rig.anchor.y = maze.maximumAnchorY;
        rig.paidOut = rig.anchor.y - rig.cargo.y - rig.eye;
        rig.offset = { x: 0, y: -rig.eye };
        rig.tension = (.45 + rig.mass) * 9.81;
        rig.paidOut -= rig.tension / 390;
        rig.jaw = 1;
        rig.horizontalSpeed = Math.max(.43, world.liftLevel.horizontalJogSpeed ?? 0);
        world.supportHeightMax = maze.maximumAnchorY - offsetY;
        world.minLength = .12;
        world.maxLength = maze.maximumAnchorY - floor;
        world.supportXMin = maze.startX - offsetX - .25;
        world.supportXMax = pad.right + .15;
    }
    rig.hook.y = rig.anchor.y - rig.paidOut - rig.tension / 390;
    world.clawMessage = "";
    world.supportTarget = rig.anchor.x - offsetX;
    world.lengthTarget = rig.paidOut;
    world.supportHeightTarget = rig.anchor.y - offsetY;
    world.clawDeliveryReady = false;
    const deliveryY = floor + (maze?.pedestalHeight ?? 0) - offsetY;
    world.delivery.zone = { xMin: pad.left, xMax: pad.right,
        yMin: deliveryY - world.load.radius - .02, yMax: deliveryY + world.load.radius + .03 };
    world.rope.b = { pos: { x: 0, y: 0 } };
    world.totalEnergy = () => rigEnergy(rig);
    world.kineticEnergy = () => rigKineticEnergy(rig);

    function sync() {
        world.anchor.pos.x = rig.anchor.x - offsetX;
        world.anchor.pos.y = rig.anchor.y - offsetY;
        world.load.pos.x = rig.cargo.x - offsetX;
        world.load.pos.y = rig.cargo.y - offsetY;
        world.load.vel.x = rig.cargo.vx;
        world.load.vel.y = rig.cargo.vy;
        world.rope.b.pos.x = rig.hook.x - offsetX;
        world.rope.b.pos.y = rig.hook.y - offsetY;
        world.length = rig.paidOut;
        world.tension = rig.tension;
        world.peakTension = Math.max(world.peakTension, rig.tension);
        world.theta = Math.atan2(rig.hook.x - rig.anchor.x, rig.anchor.y - rig.hook.y);
        world.ropeState = rig.broken ? "broken" : rig.tension > 0 ? "taut" : "slack";
    }
    world.operateClaw = () => {
        const wasLatched = Boolean(rig.offset);
        if (sarcophagus && !rig.broken) {
            if (rig.latchCount === 0) {
                const message = toggleLatch(rig);
                if (!rig.offset) return message;
                rig.latchCount = 1;
                rig.soloLifted = false;
                world.clawDeliveryReady = false;
                return "Head rope attached. Lift on one rope or press E to attach the foot rope.";
            }
            if (rig.latchCount === 1 && !rig.soloLifted) {
                if (Math.hypot(rig.cargo.vx, rig.cargo.vy) > .55) {
                    return "Let the sarcophagus settle before attaching the foot rope.";
                }
                rig.latchCount = 2;
                return "Both ropes attached. Reel in gently to lift.";
            }
            if (rig.cargo.y > floor + .025 || Math.hypot(rig.cargo.vx, rig.cargo.vy) >= world.delivery.speedLimit) {
                return "Set the sarcophagus down and let it settle before releasing the ropes.";
            }
            if (rig.latchCount === 2) {
                rig.latchCount = 1;
                rig.soloLifted = true;
                return "Foot rope released. Press E again to release the head rope.";
            }
            rig.latchCount = 0;
        }
        if (rig.broken) return "The rope broke. Restart this chamber.";
        if (!wasLatched && rig.armed) {
            rig.armed = false;
            return "Claw disarmed.";
        }
        const message = toggleLatch(rig);
        if (!wasLatched && !rig.offset) {
            rig.armed = true;
            return "Claw armed. Match the green pickup ring and let the hook settle.";
        }
        if (rig.offset) world.clawDeliveryReady = false;
        if (wasLatched && !rig.offset) {
            world.clawDeliveryReady = (!maze || rig.crossedExit) &&
                Math.abs(rig.cargo.y - (deliveryY + offsetY)) <= .025 &&
                Math.hypot(rig.cargo.vx, rig.cargo.vy) < world.delivery.speedLimit &&
                world.load.pos.x - world.load.radius >= pad.left &&
                world.load.pos.x + world.load.radius <= pad.right;
            return world.clawDeliveryReady
                ? "Cargo released on the landing mat. Let it settle."
                : "Cargo released. To deliver, set it down on the mat before opening the claw.";
        }
        return message;
    };
    world.step = dt => {
        const payoutSpeed = mode ? world.winchGears[world.winchGear].speed : .8;
        const previousLength = rig.paidOut;
        const beforeX = rig.cargo.x;
        const beforeHook = maze && { x: rig.hook.x, y: rig.hook.y };
        const pedestalHeight = maze?.pedestalHeight ?? 0;
        const overPad = beforeX - world.load.radius >= pad.left + offsetX &&
            beforeX + world.load.radius <= pad.right + offsetX;
        rig.cargoFloor = overPad && rig.cargo.y >= floor + pedestalHeight - .001
            ? floor + pedestalHeight : floor;
        const jog = world.horizontalJog;
        if (jog) {
            world.supportTarget = Math.max(jog.min, Math.min(jog.max,
                rig.anchor.x - offsetX + jog.speed * dt));
        }
        stepRig(rig, world.supportTarget + offsetX, world.lengthTarget, dt,
            world.supportHeightTarget + offsetY, payoutSpeed);
        if (maze && stopAtMazeWall(rig.hook, beforeHook, hook =>
            touchesObstacle(hook, .15, rig.obstacles))) {
            if (rig.offset) {
                rig.cargo.x = rig.hook.x + rig.offset.x;
                rig.cargo.y = rig.hook.y + rig.offset.y;
                rig.cargo.vx = rig.hook.vx;
                rig.cargo.vy = rig.hook.vy;
            }
            // A blocked claw cannot reel in farther against the wall this step.
            rig.paidOut = Math.max(rig.paidOut, previousLength);
            rig.tension = Math.min(rig.tension, world.tension);
        }
        if (sarcophagus && rig.latchCount === 1 && rig.cargo.y > floor + .05) rig.soloLifted = true;
        if (maze && beforeX <= maze.right && rig.cargo.x > maze.right &&
            Math.abs(rig.cargo.y - maze.exitY) < maze.cell / 2 - world.load.radius) {
            rig.crossedExit = true;
        }
        world.lengthRate = (rig.paidOut - previousLength) / dt;
        if (pedestalHeight && rig.cargo.y < floor + pedestalHeight - .04 &&
            rig.cargo.x + world.load.radius > pad.left + offsetX &&
            rig.cargo.x - world.load.radius < pad.right + offsetX) {
            world.clawObstacleHit = true;
        }
        if (rig.obstacles.length &&
            ((!maze && touchesObstacle(rig.hook, .15, rig.obstacles)) ||
             touchesObstacle(rig.cargo, world.load.radius, rig.obstacles))) {
            world.clawObstacleHit = true;
        }
        world.time += dt;
        if (rig.armed && !rig.broken) {
            const message = toggleLatch(rig);
            if (rig.offset) {
                rig.armed = false;
                world.clawDeliveryReady = false;
                world.clawMessage = message;
            }
        }
        const target = rig.offset ? 1 : 0;
        rig.jaw += Math.max(-7 * dt, Math.min(7 * dt, target - rig.jaw));
        sync();
        if (!rig.broken && rig.tension > world.breakStrength) {
            rig.broken = true;
            rig.armed = false;
            if (sarcophagus) rig.latchCount = 0;
            rig.offset = null;
            rig.tension = 0;
            world.breakTime = world.time;
            world.clawDeliveryReady = false;
            sync();
        }
    };
    sync();
}

export function drawClawChamber(ctx, camera, world) {
    const rig = world.claw;
    const pad = rig.pad;
    const floorY = camera.toScreen({ x: 0, y: world.clawFloorY }).y;
    const left = camera.toScreen({ x: pad.left, y: 0 }).x;
    const right = camera.toScreen({ x: pad.right, y: 0 }).x;
    const hook = camera.toScreen(world.rope.b.pos);
    const eye = camera.toScreen({ x: world.load.pos.x, y: world.load.pos.y + rig.eye });
    ctx.save();
    const pedestalHeight = (rig.maze?.pedestalHeight ?? 0) * camera.scale;
    ctx.fillStyle = "#568a84";
    if (pedestalHeight) {
        const top = floorY - pedestalHeight;
        ctx.fillStyle = "#275571";
        ctx.fillRect(left, top, right - left, pedestalHeight);
        ctx.fillStyle = "#a6c2c0";
        ctx.fillRect(left, top, right - left, 4);
        ctx.fillStyle = "#3b7892";
        ctx.fillRect(left + 4, top + 6, right - left - 8, pedestalHeight - 9);
    } else {
        ctx.fillRect(left, floorY - 6, right - left, 6);
    }
    if (rig.maze) {
        const {left: entrance, right: exit, startY, exitY} = rig.maze;
        ctx.fillStyle = "#79292b";
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = "center";
        for (const [x, y, label] of [[entrance-.34,startY,"IN →"],[exit+.35,exitY,"→ OUT"]]) {
            const marker = camera.toScreen({ x: x - offsetX, y: y - offsetY });
            ctx.fillText(label, marker.x, marker.y - 12);
        }
    }
    const unit = camera.scale;
    for (const { x, y, w, h } of rig.obstacles) {
        const top = camera.toScreen({ x: x - offsetX, y: y + h - offsetY });
        ctx.fillStyle = rig.maze ? "#f0ead7" : "#a3754e";
        ctx.strokeStyle = rig.maze ? "#8e8270" : "#5e432b";
        ctx.lineWidth = 2;
        ctx.fillRect(top.x, top.y, w * unit, h * unit);
        ctx.strokeRect(top.x, top.y, w * unit, h * unit);
        ctx.fillStyle = rig.maze ? "#fff8e5" : "#d4af79";
        ctx.fillRect(top.x + 2, top.y + 2, w * unit - 4, .04 * unit);
        if (rig.maze) {
            ctx.strokeStyle = "#a6957a";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = .54; x < w - .05; x += .54) {
                ctx.moveTo(top.x + x * unit, top.y + 1);
                ctx.lineTo(top.x + x * unit, top.y + h * unit - 1);
            }
            for (let y = .54; y < h - .05; y += .54) {
                ctx.moveTo(top.x + 1, top.y + y * unit);
                ctx.lineTo(top.x + w * unit - 1, top.y + y * unit);
            }
            ctx.stroke();
        }
    }
    if (rig.sarcophagus) {
        const cargo = camera.toScreen(world.load.pos);
        ctx.save();
        ctx.translate(cargo.x, cargo.y);
        ctx.scale(unit * 1.65, unit * 1.2);
        ctx.strokeStyle = "#463322";
        ctx.lineWidth = .035;
        ctx.fillStyle = "#b58040";
        ctx.beginPath();
        ctx.moveTo(-.47, .20);
        ctx.lineTo(-.43, -.11);
        ctx.quadraticCurveTo(-.31, -.23, -.19, -.17);
        ctx.lineTo(.41, -.10);
        ctx.lineTo(.48, .20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#28626c";
        ctx.beginPath();
        ctx.moveTo(-.49, -.02);
        ctx.lineTo(.49, -.02);
        ctx.moveTo(-.346, -.02);
        ctx.lineTo(-.346, -.408);
        ctx.moveTo(.346, -.02);
        ctx.lineTo(.346, -.408);
        ctx.moveTo(-.346, -.24);
        ctx.lineTo(.346, -.24);
        ctx.stroke();
        ctx.restore();
    }
    const ready = Math.hypot(rig.hook.x-rig.cargo.x, rig.hook.y-rig.cargo.y-rig.eye) <= .16 &&
        Math.hypot(rig.hook.vx-rig.cargo.vx, rig.hook.vy-rig.cargo.vy) <= .55;
    const ends = rig.sarcophagus ? [-rig.lineSpacing, rig.lineSpacing] : [0];
    ends.forEach((end, index) => {
        ctx.strokeStyle = ready && !rig.offset ? "#a6eeaa" : "#eac277";
        ctx.lineWidth = Math.max(1, .03 * unit);
        ctx.beginPath();
        ctx.arc(eye.x + end * unit, eye.y, (rig.armed && !rig.offset ? .16 : .062) * unit, 0, 2 * Math.PI);
        ctx.stroke();

        ctx.save();
        ctx.translate(hook.x + end * unit, hook.y);
        ctx.scale(unit, unit);
        ctx.strokeStyle = "#8ccad1";
        ctx.lineWidth = .045;
        ctx.lineCap = "round";
        const closed = rig.sarcophagus ? Number(rig.latchCount > index) : rig.jaw;
        const tip = .17 - .13 * closed;
        ctx.beginPath();
        ctx.moveTo(-.14, -.07);
        ctx.lineTo(.14, -.07);
        ctx.lineTo(.14, .03);
        ctx.lineTo(tip, .12);
        ctx.moveTo(-.14, -.07);
        ctx.lineTo(-.14, .03);
        ctx.lineTo(-tip, .12);
        ctx.stroke();
        ctx.restore();
    });
    ctx.restore();
}
