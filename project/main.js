import { scoreDelivery, formatChamberTime, parTimes } from "./engine/chamber-score.js";
import { installClawChamber, drawClawChamber } from "./engine/claw-chamber.js";
import { blockedGate, drawTutorialMaze } from "./engine/tutorial-maze.js";
import { createRopeControls } from "./rope-controls.js";
let syncRopeControls = () => { };
import "./checks.js";
import { LIFT_LEVELS } from "./lift-levels.js";

import { runCollisionValidation } from "./validation.js";
import {
    createBoxScene,
    createGravityScene,
    createSpringScene,
    createSuspensionScene,
} from "./scenes.js";
import {
    Euler,
    EulerCromer,
    VelocityVerlet,
} from "./engine/integrators.js";
import { Camera } from "./render/camera.js";
import { Renderer } from "./render/renderer.js";
import { drawHUD, toggleDebug } from "./render/hud.js";
import { PhysicsVisuals } from "./render/physics-visuals.js";
import { PerformanceRecorder } from "./performance.js";
import {
    capturePhysicalState,
    statesAreIdentical,
} from "./replay.js";
import { PointerInput, SlingshotInput } from "./input.js";
import { Body } from "./engine/body.js";
import { Vec2 } from "./engine/vec2.js";
import { drawPointerOverlay } from "./render/pointer-overlay.js";
import { drawLaunchOverlay } from "./render/launch-overlay.js";
import { wirePlaybackExtras, wireKeyboardControls, wirePhysicsSliders, } from "./ui.js";
runCollisionValidation();
import { Gravity, Spring, MouseSpring } from "./engine/forces.js";
import { assertUsableState } from "./part-c-validation.js";
import {
    runSuspensionPeriodValidation,
} from "./suspension-validation.js";


// Check the drag force without changing the displayed simulation.
{
    const testBody = {
        isStatic: false,
        pos: { x: 0, y: 0 },
        vel: { x: 1, y: 0 },
        force: { x: 0, y: 0 },
    };

    const testWorld = { bodies: [testBody] };
    const spring = new MouseSpring(20, 4);

    spring.attach(testBody, { x: 2, y: 0 });
    spring.apply(testWorld);

    const forceCorrect =
        testBody.force.x === 36 && testBody.force.y === 0;

    const energyCorrect = spring.potentialEnergy(testWorld) === 40;

    spring.release();
    testBody.force.x = 0;
    testBody.force.y = 0;
    spring.apply(testWorld);

    console.table({
        "Spring pull includes damping": forceCorrect,
        "Spring potential energy is correct": energyCorrect,
        "Released spring applies no force":
            testBody.force.x === 0 && testBody.force.y === 0,
        "Release preserves velocity": testBody.vel.x === 1,
    });
}

// References to the HTML elements we want to control.
const canvas = document.getElementById("sim");
const status = document.getElementById("status");
const sceneSelect = document.getElementById("sceneSelect");
const seededRunButton = document.getElementById("seededRunButton");
const replayButton = document.getElementById("replayButton");
const replayResults = document.getElementById("replayResults");

let savedReplayConfig = null;
let referenceState = null;
let bonusRunKind = null;
const bodyCountSelect = document.getElementById("bodyCountSelect");
const performanceRecorder = new PerformanceRecorder(
    document.getElementById("performanceResults")
);
const integratorSelect = document.getElementById("integratorSelect");
const restitutionInput = document.getElementById("restitutionInput");
const restitutionValue = document.getElementById("restitutionValue");
const restartButton = document.getElementById("restartButton");
const pauseButton = document.getElementById("pauseButton");
const durationSelect = document.getElementById("durationSelect");
const interactionSelect =
    document.getElementById("interactionSelect");

// Fixed drawing coordinates; pixel resolution follows the display.
canvas.logicalWidth = 1000;
canvas.logicalHeight = 850;

let canvasSizeDirty = true;
let lastDevicePixelRatio = 0;

function resizeCanvasBuffer() {
    const devicePixelRatio = window.devicePixelRatio || 1;
    if (!canvasSizeDirty && devicePixelRatio === lastDevicePixelRatio) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    canvasSizeDirty = false;
    lastDevicePixelRatio = devicePixelRatio;
    const nextWidth = 850 * rect.width / rect.height;

    if (Math.abs(canvas.logicalWidth - nextWidth) > 0.01) {
        pointer.cancelDrag();
        launcher.cancel();
    }

    canvas.logicalHeight = 850;
    canvas.logicalWidth = nextWidth;

    // Limit framebuffer pixels without changing logical or physics coordinates.
    const dpr = Math.min(devicePixelRatio, Math.sqrt(1600000 / (rect.width * rect.height)));
    const pixelWidth = Math.max(1, Math.round(rect.width * dpr));
    const pixelHeight = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
    }
}

const camera = new Camera(40, 500, 530);
const renderer = new Renderer(canvas, camera);
const physicsVisuals = new PhysicsVisuals();

const showVelocity = document.getElementById("showVelocity");
const showForce = document.getElementById("showForce");
const showEnergy = document.getElementById("showEnergy");
const energyPanel = document.getElementById("energyPanel");
const energyCanvas = document.getElementById("energyCanvas");
const showCoordinates = document.getElementById("showCoordinates");

const coordinateOverlay = document.createElement("p");
coordinateOverlay.className = "coordinate-overlay";
coordinateOverlay.hidden = true;

showCoordinates.addEventListener("change", () => {
    coordinateOverlay.hidden = !showCoordinates.checked || !pointer.position;
});
const energySummary = document.getElementById("energySummary");
const pointerReadout = document.createElement("p");
pointerReadout.id = "pointerReadout";
pointerReadout.textContent =
    "Pointer: move over or touch the game to inspect coordinates.";

energyPanel.append(pointerReadout);

showEnergy.addEventListener("change", () => {
    energyPanel.hidden = !showEnergy.checked;
});

energyPanel.hidden = !showEnergy.checked;
const zoomInput = document.getElementById("zoomInput");
const zoomValue = document.getElementById("zoomValue");
const resetViewButton = document.getElementById("resetViewButton");
const arrowScaleInput = document.getElementById("arrowScaleInput");
const arrowScaleValue = document.getElementById("arrowScaleValue");

const unrestrictedZoomMax = zoomInput.max || "3";
let viewZoom = 1;
let arrowMagnification = 1;

zoomInput.addEventListener("input", () => {
    const parsed = parseFloat(zoomInput.value);

    viewZoom = Number.isFinite(parsed)
        ? Math.max(0.5, Math.min(Number(zoomInput.max), parsed))
        : 1;

    zoomInput.value = String(viewZoom);
    zoomValue.textContent = viewZoom.toFixed(2);

    // Avoid moving a held target when the coordinate mapping changes.
    pointer.cancelDrag();
    launcher.cancel();
});

resetViewButton.addEventListener("click", () => {
    camera.followCenter = null;
    zoomInput.value = "1";
    zoomInput.dispatchEvent(new Event("input"));
});

arrowScaleInput.addEventListener("input", () => {
    const parsed = parseFloat(arrowScaleInput.value);

    arrowMagnification = Number.isFinite(parsed)
        ? Math.max(0.25, Math.min(10, parsed))
        : 1;

    arrowScaleInput.value = String(arrowMagnification);
    arrowScaleValue.textContent = arrowMagnification.toFixed(2);
});

function applyViewZoom() {
    const width = canvas.logicalWidth;
    const height = canvas.logicalHeight;

    if (sceneSelect.value === "suspension" && world?.anchor) {
        const area = canvas.closest(".game-area");
        const canvasRect = canvas.getBoundingClientRect();
        const screenScale = height / canvasRect.height;
        const slider = area?.querySelector("#gameSliderPanel");
        const sliderRect = slider && !slider.hidden ? slider.getBoundingClientRect() : null;
        const bannerHeight = area
            ?.querySelector(".game-banner-size")
            ?.getBoundingClientRect().height || 0;
        canvas.chamberTopY = bannerHeight * screenScale;
        const floorY = sliderRect?.height
            ? (sliderRect.top - canvasRect.top - 6) * screenScale
            : height - 24;
        canvas.groundBandY = Math.max(canvas.chamberTopY + 24, Math.min(height - 23, floorY));

        // The cornice and trim mark fixed elevations in the simulation.
        const fitScale = (canvas.groundBandY - canvas.chamberTopY) /
            (world.chamberCeilingY - world.chamberFloorY);
        camera.scale = fitScale * Math.min(1, viewZoom);
        camera.originY = canvas.groundBandY + world.chamberFloorY * camera.scale;
        const visibleHalfWidth = width / (2 * camera.scale);
        const framingWidth = world.claw?.maze ? world.supportXMax + .4 : 3.4;
        const cameraX = visibleHalfWidth >= framingWidth ? 0 : world.load.pos.x;
        camera.originX = width / 2 - cameraX * camera.scale;
        return;
    }

    // Fit the existing ball arena without changing its physics.
    if (sceneSelect.value === "box" && world?.bounds) {
        const area = canvas.closest(".game-area");
        const canvasHeight = canvas.getBoundingClientRect().height;
        const unitsPerPixel = height / Math.max(1, canvasHeight);

        const bannerHeight = area
            ?.querySelector(".game-banner-size")
            ?.getBoundingClientRect().height || 0;

        // Reserve space for the banner and lower controls.
        const side = 16 * unitsPerPixel;
        const bandHeight = bannerHeight > 0
            ? bannerHeight * unitsPerPixel
            : 92;

        const top = bandHeight + 12 * unitsPerPixel;
        const bottom = 120 * unitsPerPixel;

        const usableWidth = Math.max(1, width - 2 * side);
        const usableHeight = Math.max(1, height - top - bottom);

        const bounds = world.bounds;
        const arenaWidth = bounds.xMax - bounds.xMin;
        const arenaHeight = bounds.yMax - bounds.yMin;

        camera.followCenter = null;

        camera.scale = Math.min(
            usableWidth / arenaWidth,
            usableHeight / arenaHeight
        ) * viewZoom;

        camera.originX = width / 2 -
            (bounds.xMin + bounds.xMax) / 2 * camera.scale;

        camera.originY = top + usableHeight / 2 +
            (bounds.yMin + bounds.yMax) / 2 * camera.scale;

        return;
    }

    // Fit the other simulations to their original reference view.
    camera.followCenter = null;

    const fit = Math.min(width / 1000, height / 850);
    const baseOriginX = sceneSelect.value === "box" ? 100 : 500;
    const baseOriginY = sceneSelect.value === "box" ? 800 : 530;

    camera.scale = 40 * fit * viewZoom;
    camera.originX =
        width / 2 + (baseOriginX - 500) * fit * viewZoom;
    camera.originY =
        height / 2 + (baseOriginY - 425) * fit * viewZoom;
}

const pointer = new PointerInput(canvas, camera, {
    getWorld: () => world,

    canDrag: () =>
        interactionSelect.value === "drag" &&
        !finished &&
        bonusRunKind === null &&
        (
            sceneSelect.value === "box" ||
            sceneSelect.value === "springs"
        ),

    onDragStart: () => {
        performanceRecorder.stop();

        status.textContent =
            "Dragging with a damped spring. Release to let go. " +
            "Dragging adds external work, so energy need not stay constant.";
    },
});

const launcher = new SlingshotInput(canvas, camera, {
    canLaunch: () =>
        interactionSelect.value === "launch" &&
        sceneSelect.value === "box" &&
        bonusRunKind === null &&
        !finished,

    onLaunch: (position, velocity) => {
        const radius = 0.2;
        const bounds = world.bounds;

        // The entire new ball must fit inside the box.
        if (
            position.x < bounds.xMin + radius ||
            position.x > bounds.xMax - radius ||
            position.y < bounds.yMin + radius ||
            position.y > bounds.yMax - radius
        ) {
            status.textContent =
                "Launch position must be inside the box, away from its walls.";
            return;
        }

        const overlaps = world.bodies.some((body) =>
            Math.hypot(
                position.x - body.pos.x,
                position.y - body.pos.y
            ) < radius + body.radius
        );

        if (overlaps) {
            status.textContent =
                "Choose an empty launch position.";
            return;
        }

        if (world.bodies.length >= 250) {
            status.textContent =
                "250-ball limit reached. Restart to clear launched balls.";
            return;
        }

        world.addBody(new Body({
            m: 1,
            radius,
            pos: new Vec2(position.x, position.y),
            vel: new Vec2(velocity.x, velocity.y),
            name: "Launched ball",
        }));

        performanceRecorder.stop();

        // Adding a body adds energy and momentum.
        initialEnergy = world.totalEnergy();
        initialMomentum = world.totalMomentum();
        maximumRelativeEnergyError = 0;
        maximumMomentumDeviation = 0;

        status.textContent =
            `Ball launched at ${Math.hypot(
                velocity.x, velocity.y
            ).toFixed(2)} m/s. Energy comparison restarted.`;
    },
});

renderer.showTrails = true;

const DT = 1 / 240;
const REPLAY_DURATION = 60;

let runDuration = 60;
let maxSteps = Math.round(runDuration / DT);

function configureDuration(seconds) {
    runDuration = seconds;

    maxSteps = Number.isFinite(seconds)
        ? Math.round(seconds / DT)
        : Infinity;
}

function selectedDuration() {
    if (durationSelect.value === "unlimited") {
        return Infinity;
    }

    const seconds = parseFloat(durationSelect.value);

    return [30, 60, 120].includes(seconds) ? seconds : 60;
}

let world;
let initialEnergy;
let maximumRelativeEnergyError = 0;
let initialMomentum;
let maximumMomentumDeviation = 0;
let completedSteps = 0;
let accumulator = 0;
let previousTimestamp = null;
let paused = false;
let finished = false;
let simulationSpeed = 1;

// Gameplay performance measurements for the current attempt.
// These are observational and do not affect the physics.
let attemptMetrics = null;

function recordAttemptMetrics() {
    if (!attemptMetrics || !world?.liftLevel) return;

    // Use simulation time, not real-world clock time.
    attemptMetrics.simulatedTime = world.time;

    if (Number.isFinite(world.peakTension)) {
        attemptMetrics.peakTension = Math.max(
            attemptMetrics.peakTension,
            world.peakTension
        );
    }

    // The current suspension model measures swing with theta.
    // Convert radians to degrees for player-facing statistics.
    if (
        world.ropeState === "taut" &&
        Number.isFinite(world.theta)
    ) {
        attemptMetrics.maxSwingDegrees = Math.max(
            attemptMetrics.maxSwingDegrees,
            Math.abs(world.theta) * 180 / Math.PI
        );
    }
}

function reportAttemptOutcome(outcome) {
    if (!attemptMetrics || attemptMetrics.reported) return;

    recordAttemptMetrics();

    attemptMetrics.outcome = outcome;
    attemptMetrics.reported = true;

    console.group("Burial Shaft — Chamber Attempt");
    console.table({
        Chamber: world.liftLevel.name,
        Outcome: attemptMetrics.outcome,
        "Simulated time (s)":
            attemptMetrics.simulatedTime.toFixed(2),
        "Peak tension (N)":
            attemptMetrics.peakTension.toFixed(2),
        "Maximum swing (degrees)":
            attemptMetrics.maxSwingDegrees.toFixed(2)
    });
    console.groupEnd();

    if (outcome === "Delivered" && world?.liftLevel) {
        attemptMetrics.score = scoreDelivery(world.liftLevel.id, attemptMetrics, world.breakStrength);
        const result = window.BurialTutorialResults?.saveDelivered({
            chamberId: world.liftLevel.id,
            time: attemptMetrics.simulatedTime,
            peakTension: attemptMetrics.peakTension,
            maxSwingDegrees: attemptMetrics.maxSwingDegrees,
            score: attemptMetrics.score?.percent
        });
        if (result?.saved) {
            window.dispatchEvent(new Event("burial:tutorial-results-changed"));
        } else if (result && !result.saved) {
            console.warn("Tutorial delivery measurements were not saved:", result.reason);
        }
    }
}

const stats = {
    fps: 0,
    physicsMs: 0,
    renderMs: 0,
};

function selectedIntegrator() {
    switch (integratorSelect.value) {
        case "verlet":
            return new VelocityVerlet();

        case "euler-cromer":
            return new EulerCromer();

        case "euler":
            return new Euler();

        default:
            throw new Error("Unknown integrator selection.");
    }
}

function startBonusRun(isReplay) {
    if (isReplay && referenceState === null) return;

    if (!isReplay) {
        savedReplayConfig = {
            seed: 31109,
            count: Number(bodyCountSelect.value),
            restitution: Number(restitutionInput.value),
            method: integratorSelect.value,
        };

        referenceState = null;
    }

    // Restore the saved settings before rebuilding the world.
    sceneSelect.value = "box";
    bodyCountSelect.value = String(savedReplayConfig.count);
    restitutionInput.value = String(savedReplayConfig.restitution);
    integratorSelect.value = savedReplayConfig.method;

    restartSimulation();

    configureDuration(REPLAY_DURATION);
    durationSelect.disabled = true;

    // Replace the ordinary box with its seeded version.
    world = createBoxScene({
        count: savedReplayConfig.count,
        restitution: savedReplayConfig.restitution,
        integrator: selectedIntegrator(),
        seed: savedReplayConfig.seed,
    });

    initialEnergy = world.totalEnergy();
    initialMomentum = world.totalMomentum();

    // Keep this experiment separate from the performance measurements.
    performanceRecorder.stop();

    bonusRunKind = isReplay ? "replay" : "reference";
    document.getElementById("gravityInput").value = "0";
    document.getElementById("gravityValue").textContent = "0.00";
    applyPhysicsParameters();

    // Hold the physics settings fixed throughout the comparison.
    sceneSelect.disabled = true;
    bodyCountSelect.disabled = true;
    integratorSelect.disabled = true;
    restitutionInput.disabled = true;
    seededRunButton.disabled = true;
    replayButton.disabled = true;

    replayResults.textContent = isReplay
        ? "Replay running: comparing with the saved reference run."
        : `Reference run started with seed ${savedReplayConfig.seed}.`;

    status.textContent =
        "Seeded box simulation — 60 simulated seconds.";
}

function finishBonusRun() {
    if (bonusRunKind === null) return;

    const finalState = capturePhysicalState(
        world,
        DT,
        completedSteps
    );

    if (bonusRunKind === "reference") {
        referenceState = finalState;

        replayResults.textContent =
            `Reference saved: seed ${savedReplayConfig.seed}, ` +
            `${completedSteps} steps. Click Replay.`;
    } else {
        const identical = statesAreIdentical(
            referenceState,
            finalState
        );

        replayResults.textContent =
            `Seed: ${savedReplayConfig.seed} | ` +
            `Steps per run: ${completedSteps} | ` +
            `Compared bytes: ${finalState.length} | ` +
            `Bit-identical final physical states: ${identical}`;

        console.log(replayResults.textContent);
        console.assert(identical, "Replay states did not match.");
    }

    bonusRunKind = null;
    applyPhysicsParameters();

    sceneSelect.disabled = false;
    bodyCountSelect.disabled = false;
    integratorSelect.disabled = false;
    restitutionInput.disabled = false;
    seededRunButton.disabled = false;
    replayButton.disabled = false;
}

// Apply the current slider settings to the active scene's forces.
function applyPhysicsParameters() {
    const gravityInput = document.getElementById("gravityInput");
    const stiffnessInput = document.getElementById("stiffnessInput");

    const gravity = parseFloat(gravityInput.value);
    const stiffness = parseFloat(stiffnessInput.value);

    for (const force of world.forces) {
        if (force instanceof Gravity) {
            force.g = gravity;
        }

        if (force instanceof Spring) {
            force.k = stiffness;
        }
    }

    gravityInput.disabled =
        sceneSelect.value !== "box" || bonusRunKind !== null;

    stiffnessInput.disabled =
        sceneSelect.value !== "springs" || bonusRunKind !== null;
}

let selectedLiftLevel = 0;
const completedLiftLevels = new Set();

// Share the existing completion records with the menu interface.
function publishChamberProgress() {
    window.dispatchEvent(
        new CustomEvent("burial:progress-updated", {
            detail: {
                completedIds: [...completedLiftLevels]
            }
        })
    );
}

// Allow the level-selection screen to request current progress.
window.addEventListener("burial:request-progress", () => {
    publishChamberProgress();
});

// Replace the old world with a fresh copy of the initial scene.
function restartSimulation() {
    pointer.cancelDrag();
    launcher.cancel();

    durationSelect.disabled = false;
    configureDuration(selectedDuration());

    // Restart also lets the user leave an unfinished bonus run.
    if (bonusRunKind !== null) {
        replayResults.textContent =
            "Bonus run interrupted. Start a new seeded run or replay a saved reference.";
    }

    bonusRunKind = null;
    sceneSelect.disabled = false;
    integratorSelect.disabled = false;
    seededRunButton.disabled = false;
    replayButton.disabled = referenceState === null;

    const scene = sceneSelect.value;
    const integrator = selectedIntegrator();

    if (scene === "box") {
        world = createBoxScene({
            count: Number(bodyCountSelect.value),
            restitution: Number(restitutionInput.value),
            integrator,
        });

        camera.scale = 40;
        camera.originX = 100;
        camera.originY = 800;

        renderer.showTrails = false;
        restitutionInput.disabled = false;
    } else if (scene === "gravity") {
        world = createGravityScene({ integrator });

        camera.scale = 40;
        camera.originX = 500;
        camera.originY = 530;

        renderer.showTrails = true;
        restitutionInput.disabled = true;
    } else if (scene === "suspension") {
        world = createSuspensionScene(
            conservativeModeInput.checked ? 0 : selectedLiftLevel
        );
        world.conservativeMode = conservativeModeInput.checked;
        if ((world.liftLevel.id === "steady-hands" || world.liftLevel.clawTutorial) && !world.conservativeMode) {
            installClawChamber(world);
        }

        if (world.conservativeMode) {
            world.dampingRate = 0;
            world.anchor.vel.x = 0;
            world.anchor.vel.y = 0;
            world.supportTarget = world.anchor.pos.x;
            world.supportAcceleration = 0;
            world.updateBodyState();
        }

        camera.scale = 40;
        camera.originX = 500;
        camera.originY = 530;

        renderer.showTrails = false;
        restitutionInput.disabled = true;

        // This scene uses angular Velocity Verlet.
        integratorSelect.value = "verlet";
        integratorSelect.disabled = true;
    } else {
        world = createSpringScene({ integrator });

        camera.scale = 40;
        camera.originX = 500;
        camera.originY = 530;

        renderer.showTrails = false;
        restitutionInput.disabled = true;
    }

    applyPhysicsParameters();

    zoomInput.max = world.liftLevel ? "1" : unrestrictedZoomMax;
    if (viewZoom > Number(zoomInput.max)) {
        zoomInput.value = zoomInput.max;
        zoomInput.dispatchEvent(new Event("input"));
    }
    if (world.liftLevel) {
        world.chamberFloorY = world.clawFloorY ?? -3.8;
        // At maximum lift the top of the carriage clears the underside of the cornice.
        world.chamberCeilingY = world.supportHeightMax + .45;
        if (world.claw) world.claw.ceilingY = world.chamberCeilingY + world.claw.originY;
        world.introCraneTargets = [world.supportTarget, world.lengthTarget, world.supportHeightTarget];
        world.craneControlled = false;
    }
    initialEnergy = world.totalEnergy();
    bodyCountSelect.disabled = scene !== "box";

    if (scene === "box") {
        performanceRecorder.start(
            world.bodies.length,
            integratorSelect.value,
            world.restitution
        );
    } else {
        performanceRecorder.stop();
    }
    initialMomentum = world.totalMomentum();
    maximumRelativeEnergyError = 0;
    maximumMomentumDeviation = 0;

    completedSteps = 0;
    accumulator = 0;
    previousTimestamp = null;
    paused = false;
    finished = false;

    // Begin a fresh set of measurements for this chamber attempt.
    attemptMetrics = world.liftLevel
        ? {
            chamberId: world.liftLevel.id,
            simulatedTime: 0,
            peakTension: 0,
            maxSwingDegrees: 0,
            outcome: null,
            reported: false
        }
        : null;

    stats.fps = 0;
    stats.physicsMs = 0;
    stats.renderMs = 0;

    restitutionValue.textContent =
        Number(restitutionInput.value).toFixed(2);

    pauseButton.textContent = "Pause";
    pauseButton.disabled = false;

    const sceneName =
        sceneSelect.options[sceneSelect.selectedIndex].text;

    status.textContent = Number.isFinite(runDuration)
        ? `${sceneName} running — ${runDuration} simulated seconds.`
        : `${sceneName} running — unlimited duration.`;
    syncLiftLevelControls();
}

// Event listeners run their functions when the user uses a control.
restartButton.addEventListener("click", restartSimulation);
interactionSelect.addEventListener("change", () => {
    pointer.cancelDrag();
    launcher.cancel();
});
seededRunButton.addEventListener("click", () => {
    startBonusRun(false);
});

replayButton.addEventListener("click", () => {
    startBonusRun(true);
});

sceneSelect.addEventListener("change", restartSimulation);
bodyCountSelect.addEventListener("change", restartSimulation);

pauseButton.addEventListener("click", () => {
    performanceRecorder.stop();

    if (finished) return;

    paused = !paused;
    accumulator = 0;
    previousTimestamp = null;

    pauseButton.textContent = paused ? "Resume" : "Pause";
    status.textContent = paused
        ? "Simulation paused."
        : "Simulation running.";

    if (paused) {
        openGameMenu();
    }
});

integratorSelect.addEventListener("change", () => {
    performanceRecorder.stop();

    if (sceneSelect.value === "suspension") {
        integratorSelect.value = "verlet";
        return;
    }

    world.integrator = selectedIntegrator();
});

restitutionInput.addEventListener("input", () => {
    performanceRecorder.stop();

    const parsed = parseFloat(restitutionInput.value);

    world.restitution = Number.isFinite(parsed)
        ? Math.max(0, Math.min(1, parsed))
        : 1;

    restitutionInput.value = String(world.restitution);
    restitutionValue.textContent = world.restitution.toFixed(2);
});

function reportCompletion() {
    finishBonusRun();
    durationSelect.disabled = false;

    const finalEnergy = world.totalEnergy();
    console.log(
        "Maximum relative energy error:",
        maximumRelativeEnergyError.toExponential(6)
    );

    console.log(
        "Maximum energy error (%):",
        (100 * maximumRelativeEnergyError).toExponential(6)
    );

    console.log(
        "Maximum momentum-vector deviation:",
        maximumMomentumDeviation.toExponential(6),
        "kg m/s"
    );

    console.log(
        `Simulation completed: ${runDuration} simulated seconds.`
    );
    console.log("Initial energy:", initialEnergy.toFixed(6), "J");
    console.log("Final energy:", finalEnergy.toFixed(6), "J");
    console.log(
        "Relative energy change:",
        initialEnergy === 0
            ? "N/A: initial energy is zero; use absolute change."
            : ((finalEnergy - initialEnergy) / Math.abs(initialEnergy))
                .toExponential(3)
    );
    console.log("Absolute energy change:", finalEnergy - initialEnergy, "J");

    status.textContent =
        `${runDuration} simulated seconds complete. ` +
        "Click Restart to run again.";

    pointer.cancelDrag();
    launcher.cancel();

    pauseButton.textContent = "Complete";
    pauseButton.disabled = true;
}

// Advance one fixed physics step and update the diagnostics.
function advanceOneStep() {
    if (completedSteps >= maxSteps) return;

    try {
        const maze = world.liftLevel?.id === "upper-gallery" && !world.conservativeMode;
        const before = maze ? { x: world.load.pos.x, y: world.load.pos.y } : null;
        if (world.introCraneTargets && !world.craneControlled) {
            world.craneControlled = [world.supportTarget, world.lengthTarget, world.supportHeightTarget]
                .some((target, index) => target !== world.introCraneTargets[index]);
        }
        world.step(DT);
        if (world.clawMessage) {
            status.textContent = world.clawMessage;
            world.clawMessage = "";
        }
        if (world.liftLevel && !world.conservativeMode && !world.claw) {
            const minimum = world.chamberFloorY + world.load.radius;
            const maximum = world.chamberCeilingY - world.load.radius;
            if (world.load.pos.y < minimum || world.load.pos.y > maximum) {
                const hitFloor = world.load.pos.y < minimum;
                world.load.pos.y = hitFloor ? minimum : maximum;
                world.load.vel.y = 0;
                if (world.ropeState !== "broken") {
                    paused = true;
                    finished = true;
                    accumulator = 0;
                    pauseButton.disabled = true;
                    const surface = hitFloor ? "floor" : "ceiling";
                    status.textContent = `The artifact touched the ${surface}. Restart to try again.`;
                    reportAttemptOutcome(`Chamber ${surface} contact`);
                    return false;
                }
            }
        }
        assertUsableState(world);

        if (world.clawObstacleHit) {
            paused = true;
            finished = true;
            accumulator = 0;
            pauseButton.disabled = true;
            status.textContent = "The claw or cargo touched stone. Restart and steer through the opening.";
            reportAttemptOutcome("Maze wall contact");
            return false;
        }

        if (before && world.ropeState !== "broken") {
            const gate = blockedGate(before, world.load.pos, world.load.radius);
            if (gate) {
                paused = true;
                finished = true;
                accumulator = 0;
                pauseButton.disabled = true;
                status.textContent = `The artifact missed the ${gate.label.toLowerCase()}. Restart and guide it through the opening.`;
                reportAttemptOutcome("Maze wall contact");
                return false;
            }
        }

        // Sample after the physics step has advanced.
        recordAttemptMetrics();

        // Stop immediately when the rope model becomes invalid.
        if (world.stoppedForSlack) {
            paused = true;
            finished = true;
            accumulator = 0;
            pauseButton.disabled = true;
            status.textContent =
                "The rope would go slack. Click Restart to try again.";
            return false;
        }

        // Count delivery time in physics steps, not rendered frames.
        if (world.ropeState === "broken") {
            status.textContent =
                "Rope broken. Restart this chamber to try again.";

            // Show the release and fall before ending the attempt.
            if (world.time - world.breakTime >= 1.5) {
                reportAttemptOutcome("Rope broken");

                paused = true;
                finished = true;
                accumulator = 0;
                pauseButton.disabled = true;
                return false;
            }
        }

        if (
            world.delivery &&
            !world.conservativeMode &&
            world.ropeState !== "broken"
        ) {
            if (!world.claw || world.clawDeliveryReady) {
                world.delivery.update(world.load, DT);
            } else {
                world.delivery.heldTime = 0;
            }

            if (world.delivery.won) {
                reportAttemptOutcome("Delivered");

                completedLiftLevels.add(world.liftLevel.id);
                publishChamberProgress();
                syncLiftLevelControls();
                paused = true;
                finished = true;
                pauseButton.textContent = "Delivered";
                pauseButton.disabled = true;

                status.textContent =
                    "CHAMBER COMPLETE! The artifact stayed inside the " +
                    "zone below 0.2 m/s for one simulated second. " +
                    "Choose Next Chamber or Select Chamber.";
            }
        }
    } catch (error) {
        console.error("Simulation stopped and reset:", error);
        restartSimulation();
        performanceRecorder.stop();
        paused = true;
        accumulator = 0;
        previousTimestamp = null;
        pauseButton.textContent = "Resume";
        status.textContent =
            "Run stopped and reset after a numerical failure. " +
            "Choose Velocity Verlet and Restart. Details: " +
            (error instanceof Error ? error.message : String(error));
        return false;
    }

    const energy = world.totalEnergy();
    const momentum = world.totalMomentum();

    if (initialEnergy !== 0) {
        const relativeEnergyError =
            Math.abs(energy - initialEnergy) / Math.abs(initialEnergy);

        maximumRelativeEnergyError = Math.max(
            maximumRelativeEnergyError,
            relativeEnergyError
        );
    }

    maximumMomentumDeviation = Math.max(
        maximumMomentumDeviation,
        Math.hypot(
            momentum.x - initialMomentum.x,
            momentum.y - initialMomentum.y
        )
    );

    completedSteps++;
    return true;
}

function frame(timestamp) {
    requestAnimationFrame(frame);
    const menuOverlayVisible = Boolean(document.querySelector("#ui-overlay-root:not(.ui-hidden)"));
    if (document.hidden || menuOverlayVisible) {
        previousTimestamp = null;
        accumulator = 0;
        return;
    }

    // The fixed integrator still runs at DT; only the presentation is paced.
    if (previousTimestamp !== null && timestamp - previousTimestamp < 15.5) return;
    if (previousTimestamp === null) {
        previousTimestamp = timestamp;
    }

    const elapsed = (timestamp - previousTimestamp) / 1000;
    previousTimestamp = timestamp;

    if (elapsed > 0) {
        const currentFPS = 1 / elapsed;

        stats.fps =
            stats.fps === 0
                ? currentFPS
                : 0.9 * stats.fps + 0.1 * currentFPS;
    }

    const timeBeforeFrame = world.time;
    const physicsStart = performance.now();

    if (!paused && !finished && !world.readingControls) {
        accumulator += Math.min(elapsed, 0.1) * simulationSpeed;

        while (
            !paused && !finished &&
            accumulator >= DT && completedSteps < maxSteps
        ) {
            if (advanceOneStep() === false) break;
            accumulator -= DT;
        }
    }

    stats.physicsMs = performance.now() - physicsStart;

    if (!finished && completedSteps >= maxSteps) {
        finished = true;
        accumulator = 0;
        reportCompletion();
    }

    const renderStart = performance.now();

    resizeCanvasBuffer();
    applyViewZoom();
    renderer.draw(world);
    renderer.ctx.save();
    if (world.liftLevel) renderer.clipChamber();
    if (world.claw) drawClawChamber(renderer.ctx, camera, world);
    if (world.liftLevel?.id === "upper-gallery" && !world.conservativeMode) {
        drawTutorialMaze(renderer.ctx, camera);
    }
    physicsVisuals.draw(renderer.ctx, camera, world, {
        velocity: showVelocity.checked,
        force: showForce.checked,
        arrowScale: arrowMagnification,
    });
    renderer.ctx.restore();

    if (showEnergy.checked) {
        physicsVisuals.drawSeparateEnergyGraph(
            energyCanvas,
            energySummary
        );
    }

    if (document.getElementById("pageEnergyGraph")?.open) {
        physicsVisuals.drawSeparateEnergyGraph(
            document.getElementById("pageEnergyCanvas"),
            document.getElementById("pageEnergySummary")
        );
    }

    const position = pointer.position;
    coordinateOverlay.hidden = !showCoordinates.checked || !position;
    if (showEnergy.checked || showCoordinates.checked) {

        const pointerText = position
            ? `Pointer: x = ${position.x.toFixed(3)} m, ` +
            `y = ${position.y.toFixed(3)} m`
            : "Pointer: move over or touch the game to inspect coordinates.";

        for (const readout of [pointerReadout, coordinateOverlay]) {
            if (readout.textContent !== pointerText) {
                readout.textContent = pointerText;
            }
        }
    }

    const downwardGravity = world.forces.reduce(
        (sum, force) =>
            sum + (force instanceof Gravity ? force.g : 0),
        0
    );

    drawLaunchOverlay(
        renderer.ctx,
        camera,
        launcher,
        world,
        downwardGravity
    );

    drawHUD(renderer.ctx, world, initialEnergy, stats);
    drawPointerOverlay(renderer.ctx, camera, pointer);

    syncChamberPresentation();
    syncRopeControls();

    stats.renderMs = performance.now() - renderStart;

    if (!paused && !finished) {
        performanceRecorder.record(
            elapsed,
            stats.physicsMs,
            stats.renderMs,
            world.time - timeBeforeFrame
        );
    }

}

wirePlaybackExtras({
    onStep: () => {
        if (finished || completedSteps >= maxSteps) return;

        // Single step pauses playback and discards leftover frame time.
        performanceRecorder.stop();
        paused = true;
        accumulator = 0;
        previousTimestamp = null;

        const timeBefore = world.time;
        const stepsBefore = completedSteps;

        if (advanceOneStep() === false) return;

        pauseButton.textContent = "Resume";
        status.textContent =
            "Paused — advanced exactly one physics step.";

        console.log(
            `Single step: ${timeBefore.toFixed(9)} s → ` +
            `${world.time.toFixed(9)} s; ` +
            `increase = ${(world.time - timeBefore).toFixed(9)} s; ` +
            `physics steps = ${completedSteps - stepsBefore}`
        );
    },

    onSpeedChange: (speed) => {
        performanceRecorder.stop();
        simulationSpeed = speed;

        // Apply the new speed to future frame intervals.
        accumulator = 0;
        previousTimestamp = null;
    },
});

wirePhysicsSliders({
    onChange: () => {
        performanceRecorder.stop();
        applyPhysicsParameters();

        // Changing a force parameter can change potential energy.
        // Compare subsequent motion with this new starting state.
        initialEnergy = world.totalEnergy();
        initialMomentum = world.totalMomentum();
        maximumRelativeEnergyError = 0;
        maximumMomentumDeviation = 0;

        status.textContent =
            "Physics parameter changed — energy comparison restarted.";
    },
});

// Suspension controls: native range input supports mouse, touch,
// and keyboard arrows without adding global keyboard shortcuts.
const liftLevelControls = document.createElement("section");
liftLevelControls.className = "lift-level-controls";

const liftLevelLabel = document.createElement("label");
liftLevelLabel.htmlFor = "liftLevelSelect";
liftLevelLabel.textContent =
    "Lift chamber (changing restarts the scene): ";

const liftLevelSelect = document.createElement("select");
liftLevelSelect.id = "liftLevelSelect";

for (const [index, level] of LIFT_LEVELS.entries()) {
    liftLevelSelect.add(new Option(level.name, String(index)));
}

const liftLevelHint = document.createElement("p");

const nextChamberButton = document.createElement("button");
nextChamberButton.type = "button";
nextChamberButton.textContent = "Next chamber";

liftLevelControls.id = "liftChamberChoices";
liftLevelControls.hidden = true;
liftLevelControls.append(
    liftLevelLabel,
    liftLevelSelect,
    liftLevelHint
);

const menuChamberSelect =
    document.getElementById("menuChamberSelect");

menuChamberSelect.setAttribute(
    "aria-controls", liftLevelControls.id
);
menuChamberSelect.setAttribute("aria-expanded", "false");

const chamberBadge = document.createElement("p");
chamberBadge.className = "chamber-badge";
chamberBadge.id = "gameChamberBadge";
chamberBadge.setAttribute("aria-live", "polite");

const completionPanel = document.createElement("section");
completionPanel.className = "chamber-complete-panel sandstone-stela";
completionPanel.hidden = true;
completionPanel.setAttribute("role", "region");
completionPanel.setAttribute(
    "aria-labelledby", "chamberCompleteHeading"
);
completionPanel.innerHTML =
    '<h2 id="chamberCompleteHeading">Chamber Complete!</h2>';

const completionMessage = document.createElement("p");
const chamberTimer = document.createElement("p");
chamberTimer.className = "chamber-badge chamber-timer";
chamberTimer.hidden = true;
chamberTimer.setAttribute("aria-label", "Elapsed chamber time");
chamberTimer.innerHTML = '<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M4 2h16M4 24h16M6 3v3c0 4 6 5 6 7s-6 3-6 7v3M18 3v3c0 4-6 5-6 7s6 3 6 7v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8 22l4-4 4 4Z" fill="currentColor"/></svg>';
const chamberTimeValue = document.createElement("span");
chamberTimer.append(chamberTimeValue);
const completionScore = document.createElement("div");
completionScore.className = "completion-score";
const chamberLabels = document.createElement("div");
chamberLabels.className = "chamber-labels";
const scoringTargets = document.createElement("div");
scoringTargets.className = "chamber-scoring-targets";
scoringTargets.hidden = true;
const scoringTargetTime = document.createElement("span");
scoringTargets.append(scoringTargetTime);
scoringTargetTime.className = "score-target-time";

const scoreHelp = document.createElement("section");
scoreHelp.id = "chamberScoreHelp";
scoreHelp.className = "score-help";
scoreHelp.hidden = true;
scoreHelp.setAttribute("aria-labelledby", "scoreHelpHeading");
const scoreHelpHeading = document.createElement("h3");
scoreHelpHeading.id = "scoreHelpHeading";
const scoreHelpText = document.createElement("p");
const closeScoreHelp = document.createElement("button");
closeScoreHelp.type = "button";
closeScoreHelp.textContent = "Close";
scoreHelp.append(scoreHelpHeading, scoreHelpText, closeScoreHelp);

let activeScoreButton = null;
let scoreHelpWorld = null;
function dismissScoreHelp(restoreFocus = false) {
    const previousButton = activeScoreButton;
    previousButton?.setAttribute("aria-expanded", "false");
    activeScoreButton = null;
    scoreHelp.hidden = true;
    if (restoreFocus) previousButton?.focus({ preventScroll: true });
}
closeScoreHelp.addEventListener("click", () => dismissScoreHelp(true));

const scoreCategories = [
    {
        key: "tension", label: "Rope handling", max: 50,
        tip: "This score uses your highest rope tension so far. You keep all 50 points up to 90% of the breaking strength. Use Fine gear and ease into starts, stops, and changes in rope length.",
    },
    {
        key: "swing", label: "Swing control", max: 30,
        tip: "This score uses your largest swing angle while the rope was taut. You keep all 30 points up to 10° from vertical. Make small trolley adjustments and let the load settle before reversing.",
    },
    {
        key: "time", label: "Time bonus", max: 20,
        tip: "You keep all 20 points until the target time. After that, the bonus falls as elapsed time increases. Plan the route first and prioritize a clean delivery.",
    },
].map(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "score-category-button";
    // Override the standard game button minimum for these inline score rows.
    button.style.setProperty("min-height", "0", "important");
    button.style.setProperty("height", "1.1rem", "important");
    button.style.setProperty("padding-block", "0", "important");
    button.setAttribute("aria-controls", scoreHelp.id);
    button.setAttribute("aria-expanded", "false");
    const label = document.createElement("span");
    label.textContent = category.label;
    const points = document.createElement("span");
    button.append(label, points);
    button.addEventListener("click", () => {
        const wasOpen = activeScoreButton === button;
        dismissScoreHelp();
        if (wasOpen) return;
        activeScoreButton = button;
        scoreHelpWorld = world;
        button.setAttribute("aria-expanded", "true");
        scoreHelpHeading.textContent = category.label;
        scoreHelpText.textContent = category.tip;
        scoreHelp.hidden = false;
        closeScoreHelp.focus({ preventScroll: true });
    });
    scoringTargets.append(button);
    return { ...category, points };
});
const chamberScoreHud = document.createElement("div");
chamberScoreHud.className = "chamber-score-hud";
chamberScoreHud.hidden = true;
chamberScoreHud.append(chamberTimer, scoringTargets);
chamberLabels.append(chamberBadge, chamberScoreHud, scoreHelp);

const completionActions = document.createElement("div");
completionActions.className = "chamber-complete-actions";

const selectChamberButton = document.createElement("button");
selectChamberButton.type = "button";
selectChamberButton.textContent = "Select Chamber";

const retryChamberButton = document.createElement("button");
retryChamberButton.type = "button";
retryChamberButton.textContent = "Retry";
retryChamberButton.addEventListener("click", () => {
    restartSimulation();
    syncChamberPresentation();
    canvas.focus({ preventScroll: true });
});

completionActions.append(selectChamberButton, retryChamberButton, nextChamberButton);
const completionInscription = document.createElement("div");
completionInscription.className = "stela-inscription";
completionInscription.append(completionMessage, completionScore);
const awardPortrait = document.createElement("img");
awardPortrait.className = "stela-award";
awardPortrait.alt = "";
const completionRank = document.createElement("p");
completionRank.className = "stela-rank";
completionRank.hidden = true;
completionPanel.append(completionRank, awardPortrait, completionInscription, completionActions);

function showChamberSelection() {

    // Stop gameplay while the level-selection screen is open.
    paused = true;
    accumulator = 0;
    previousTimestamp = null;

    // Close the old settings dialog if it is open.
    if (gameMenu.open) {
        gameMenu.close();
    }

    // Hide the completion panel while browsing chambers.
    completionPanel.hidden = true;

    // Open the new full-window level-selection screen.
    window.dispatchEvent(
        new Event("burial:show-level-select")
    );
}

menuChamberSelect.addEventListener(
    "click", showChamberSelection
);
selectChamberButton.addEventListener(
    "click", showChamberSelection
);

let lastCompletedWorld = null;

function syncChamberPresentation() {
    const isLift =
        sceneSelect.value === "suspension" &&
        !!world?.liftLevel;

    chamberBadge.hidden = !isLift;
    chamberTimer.hidden = !isLift || world.conservativeMode;
    chamberScoreHud.hidden = chamberTimer.hidden;
    const targetTime = isLift ? parTimes[world.liftLevel.id] : null;
    scoringTargets.hidden = chamberTimer.hidden || !targetTime;
    if (!scoreHelp.hidden && (scoringTargets.hidden || scoreHelpWorld !== world ||
        gameMenu.open)) dismissScoreHelp();
    if (!scoringTargets.hidden) {
        const grade = attemptMetrics?.score ??
            (attemptMetrics && scoreDelivery(world.liftLevel.id, attemptMetrics, world.breakStrength));
        for (const { key, max, points } of scoreCategories) {
            const value = grade ? `${grade[key].toFixed(1)} / ${max} pts` : `— / ${max} pts`;
            if (points.textContent !== value) points.textContent = value;
        }
        const targetLabel = "Target " + formatChamberTime(targetTime).split(".")[0];
        if (scoringTargetTime.textContent !== targetLabel) scoringTargetTime.textContent = targetLabel;
    }
    if (!chamberTimer.hidden) {
        const time = formatChamberTime(world.time);
        if (chamberTimeValue.textContent !== time) chamberTimeValue.textContent = time;
    }

    completionPanel.hidden =
        !isLift ||
        world.conservativeMode ||
        !world.delivery.won ||
        gameMenu.open;

    if (!isLift) return;

    const label =
        "Chamber " + world.liftLevel.name +
        (world.conservativeMode ? " · Physics test" : "");

    if (chamberBadge.textContent !== label) {
        chamberBadge.textContent = label;
    }

    if (!completionPanel.hidden) {
        const message = selectedLiftLevel < LIFT_LEVELS.length - 1
            ? "Artifact secured."
            : "Final chamber complete.";

        if (completionMessage.textContent !== message) {
            completionMessage.textContent = message;
        }

        if (lastCompletedWorld !== world) {
            lastCompletedWorld = world;
            const grade = attemptMetrics?.score;
            const award = grade?.percent >= 95 ? ["imhotep.svg", "Seated Imhotep"]
                : grade?.percent >= 80 ? ["maat.svg", "Winged Ma’at"]
                : grade?.percent >= 60 ? ["ptah.svg", "Ptah holding a composite scepter"]
                : ["merer.svg", "Merer-inspired hauling crew"];
            completionRank.hidden = !grade;
            completionRank.textContent = grade?.title ?? "";
            awardPortrait.hidden = !grade;
            if (grade) {
                awardPortrait.src = new URL("./assets/stela-" + award[0], import.meta.url);
                awardPortrait.alt = award[1];
            }
            const lines = grade ? [
                `Score: ${grade.percent}%`,
                `Elapsed time: ${formatChamberTime(attemptMetrics.simulatedTime)}`,
                `Rope handling: ${grade.tension.toFixed(1)} / 50`,
                `Swing control: ${grade.swing.toFixed(1)} / 30`,
                `Time bonus: ${grade.time.toFixed(1)} / 20`
            ] : [];
            completionScore.replaceChildren(...lines.map(text => {
                const row = document.createElement("p");
                row.textContent = text;
                return row;
            }));

            requestAnimationFrame(() => {
                if (!completionPanel.hidden) {
                    (nextChamberButton.disabled
                        ? retryChamberButton
                        : nextChamberButton).focus();
                }
            });
        }
    }
}

function syncLiftLevelControls() {
    const active = sceneSelect.value === "suspension";
    if (!active) liftLevelControls.hidden = true;

    if (!active || !world) return;

    liftLevelSelect.value = String(selectedLiftLevel);
    liftLevelSelect.disabled = world.conservativeMode;

    for (const [index, level] of LIFT_LEVELS.entries()) {
        liftLevelSelect.options[index].textContent =
            level.name +
            (completedLiftLevels.has(level.id) ? " ✓" : "");
    }

    liftLevelHint.textContent = world.conservativeMode
        ? "Conservative testing uses the original chamber with no damping."
        : world.liftLevel.hint;

    nextChamberButton.disabled =
        world.conservativeMode ||
        !world.delivery.won ||
        selectedLiftLevel >= LIFT_LEVELS.length - 1;

    nextChamberButton.textContent = "Next Chamber";
}

liftLevelSelect.addEventListener("change", () => {
    selectedLiftLevel = Number(liftLevelSelect.value);
    restartSimulation();
    keepMenuPaused();
});

// Initialize a chamber selected from the new level screen.
window.addEventListener("burial:start-chamber", (event) => {
    const index = event.detail?.index;

    // Validate the selection against the real chamber definitions.
    if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= LIFT_LEVELS.length
    ) {
        console.warn("Unknown chamber index:", index);
        return;
    }

    // Select the requested chamber.
    selectedLiftLevel = index;

    // Normal gameplay, not the conservative validation setup.
    conservativeModeInput.checked = false;

    // Use the existing scene-selection pathway so that
    // the physics and interface reset together.
    sceneSelect.value = "suspension";
    sceneSelect.dispatchEvent(
        new Event("change", { bubbles: true })
    );

    console.info(
        "Starting chamber:",
        LIFT_LEVELS[index].name
    );
});

nextChamberButton.addEventListener("click", () => {
    if (nextChamberButton.disabled) return;

    selectedLiftLevel += 1;
    gameMenu.close();
    restartSimulation();
    canvas.focus({ preventScroll: true });
});

const suspensionControls = document.createElement("section");
suspensionControls.hidden = true;

const conservativeModeLabel = document.createElement("label");

const conservativeModeInput = document.createElement("input");
conservativeModeInput.type = "checkbox";
conservativeModeInput.id = "conservativeModeInput";

conservativeModeLabel.append(
    conservativeModeInput,
    document.createTextNode(
        " Conservative mode — fixed support, no damping; restarts scene"
    )
);

conservativeModeInput.addEventListener("change", () => {
    if (sceneSelect.value === "suspension") {
        restartSimulation();
    }
});

const supportLabel = document.createElement("label");
supportLabel.htmlFor = "supportTargetInput";
supportLabel.textContent = "Horizontal: ";

const supportTargetInput = document.createElement("input");
supportTargetInput.type = "range";
supportTargetInput.id = "supportTargetInput";
supportTargetInput.min = "-3";
supportTargetInput.max = "3";
supportTargetInput.step = "0.1";
supportTargetInput.value = "0";

const supportTargetValue = document.createElement("output");
supportTargetValue.htmlFor = supportTargetInput.id;
supportTargetValue.textContent = "0.0 m";

const suspensionInstructions = document.createElement("p");
suspensionInstructions.textContent =
    "Guide the entire load into the green delivery zone below " +
    "0.2 m/s for one continuous simulated second. " +
    "Tab to the support slider and use arrow keys, or use the mouse. " +
    "The motor can add or remove energy; suspension damping removes energy. " +
    "Conservative mode fixes the support, disables damping, and " +
    "disables delivery completion so you can check energy conservation.";

const suspensionReadout = document.createElement("p");
suspensionReadout.setAttribute("aria-live", "off");
supportLabel.append(supportTargetInput, supportTargetValue);
suspensionControls.append(
    conservativeModeLabel,
    document.createElement("br"),
    supportLabel,
    suspensionInstructions,
    suspensionReadout
);
canvas.before(suspensionControls);

supportTargetInput.addEventListener("input", () => {
    if (
        sceneSelect.value !== "suspension" ||
        !world ||
        world.conservativeMode ||
        finished ||
        world.stoppedForSlack
    ) return;

    world.horizontalJog = null;
    world.supportTarget = Number(supportTargetInput.value);
    supportTargetValue.textContent =
        world.supportTarget.toFixed(1) + " m";
});

// Refresh the readout and recognize new worlds created by Restart.
let lastSuspensionWorld = null;

setInterval(() => {
    const isSuspension = sceneSelect.value === "suspension";
    suspensionControls.hidden = !isSuspension;

    if (!isSuspension || !world) return;

    if (world !== lastSuspensionWorld) {
        lastSuspensionWorld = world;
        supportTargetInput.min = String(world.supportXMin ?? -3);
        supportTargetInput.max = String(world.supportXMax ?? 3);
        supportTargetInput.value = String(world.supportTarget);
        supportTargetValue.textContent =
            world.supportTarget.toFixed(1) + " m";
    }

    supportTargetInput.disabled =
        world.conservativeMode || finished || world.stoppedForSlack;

    const goal = world.delivery;
    const loadSpeed = Math.hypot(world.load.vel.x, world.load.vel.y);

    suspensionReadout.textContent =
        `Support x: ${world.anchor.pos.x.toFixed(2)} m | ` +
        `Height: ${world.anchor.pos.y.toFixed(2)} m | ` +
        `Tension: ${world.tension.toFixed(2)} N | ` +
        `Load speed: ${loadSpeed.toFixed(3)} m/s | `;

    if (world.conservativeMode) {
        suspensionReadout.textContent +=
            "Conservative mode: support fixed, damping off, delivery disabled.";
    } else {
        suspensionReadout.textContent += goal.guidance;
    }

    if (world.stoppedForSlack) {
        paused = true;
        accumulator = 0;
        pauseButton.disabled = true;
        suspensionReadout.textContent +=
            " — Stopped: the rope would go slack. Click Restart.";
        status.textContent =
            "Taut-rope model limit reached. Click Restart.";
    }
}, 100);

// Game menu: uses the existing simulation state.
const menuButton = document.getElementById("menuButton");
const gameMenu = document.getElementById("gameMenu");
const menuResume = document.getElementById("menuResume");
const menuRestart = document.getElementById("menuRestart");
const gameMenuStatus = document.getElementById("gameMenuStatus");
// Resume an existing chamber when Play is selected.
window.addEventListener("burial:resume-game", () => {
    if (finished) return;

    paused = false;
    accumulator = 0;
    previousTimestamp = null;

    pauseButton.textContent = "Pause";
    status.textContent = "Simulation running.";
});

function openGameMenu() {
    if (gameMenu.open) return;

    // Release active interactions before opening the menu.
    pointer.cancelDrag();
    launcher.cancel();
    performanceRecorder.stop();

    paused = true;
    accumulator = 0;
    previousTimestamp = null;

    if (!finished) {
        pauseButton.textContent = "Resume";
    }

    menuResume.disabled = finished;

    gameMenuStatus.textContent = finished
        ? "This run has ended. Restart to play again."
        : "Game paused.";

    gameMenu.showModal();
}

function closeGameMenu(resumePlay = false) {
    if (!gameMenu.open) return;

    // Only an explicit Resume action restarts motion.
    paused = finished || !resumePlay;
    accumulator = 0;
    previousTimestamp = null;

    if (!finished) {
        pauseButton.textContent = paused ? "Resume" : "Pause";
        status.textContent = paused
            ? "Paused — inspect the scene, use Single step, " +
            "or select Resume to continue."
            : "Simulation running.";
    }

    gameMenu.close();
    menuButton.focus();
}

menuButton.addEventListener("click", openGameMenu);

// Return from the in-game settings to the new main menu.
document.getElementById("menuMainMenu").addEventListener(
    "click",
    () => {
        closeGameMenu(false);

        window.dispatchEvent(
            new Event("burial:show-main-menu")
        );
    }
);

menuResume.addEventListener("click", () => {
    if (!finished) closeGameMenu(true);
});

menuRestart.addEventListener("click", () => {
    gameMenu.close();
    restartSimulation();
    menuButton.focus();
});

// Escape closes the menu while leaving the scene paused.
gameMenu.addEventListener("cancel", event => {
    event.preventDefault();
    closeGameMenu();
});

// Keep menu keystrokes away from gameplay keyboard handlers.
// Native Tab, Enter, Space, and Escape behavior still works.
gameMenu.addEventListener("keydown", event => {
    event.stopPropagation();
});

// Settings may restart a scene, but an open menu must keep it paused.
function keepMenuPaused() {
    if (!gameMenu.open) return;

    paused = true;
    accumulator = 0;
    previousTimestamp = null;

    menuResume.disabled = finished;

    if (!finished) {
        pauseButton.textContent = "Resume";
        gameMenuStatus.textContent =
            "Game paused. Select Resume when ready.";
    } else {
        gameMenuStatus.textContent =
            "This run has ended. Restart to play again.";
    }
}

for (const eventName of ["input", "change", "click"]) {
    gameMenu.addEventListener(eventName, keepMenuPaused);
}

// Move existing controls after both UI modules finish initialization.
window.addEventListener("DOMContentLoaded", () => {
    const settingsContent =
        document.getElementById("menuSettingsContent");
    const physicsToolsContent = document.getElementById("menuPhysicsToolsContent");

    const toolbar = document.createElement("div");
    toolbar.className = "game-toolbar";
    toolbar.id = "gamePlaybackControls";
    toolbar.setAttribute("role", "group");
    toolbar.setAttribute("aria-label", "Game controls");

    // Keep the canvas and its HTML controls in one positioned container.
    const gameArea = document.createElement("div");
    gameArea.className = "game-area";

    canvas.before(gameArea);
    gameArea.append(toolbar, canvas);
    const clawButton = document.createElement("button");
    clawButton.type = "button";
    clawButton.className = "claw-latch-button";
    clawButton.hidden = true;
    clawButton.textContent = "Close claw (E)";
    toolbar.append(clawButton);

    function operateClaw() {
        if (!world?.claw || paused || finished || gameMenu.open ||
            Boolean(document.querySelector("#ui-overlay-root:not(.ui-hidden)"))) return;
        world.craneControlled = true;
        status.textContent = world.operateClaw();
        updateClawButton();
        focusGame();
    }

    function updateClawButton() {
        const claw = world?.claw;
        const label = claw?.sarcophagus
            ? claw.offset
                ? (claw.latchCount === 2 ? "Release foot rope (E)" : claw.soloLifted ? "Release head rope (E)" : "Attach foot rope (E)")
                : (claw.latchCount === 0 ? "Attach head rope (E)" : "Attach foot rope (E)")
            : claw?.offset ? "Release cargo (E)"
            : claw?.armed ? "Disarm claw (E)" : "Arm claw (E)";
        clawButton.hidden = !world?.claw || paused || finished || gameMenu.open ||
            Boolean(document.querySelector("#ui-overlay-root:not(.ui-hidden)"));
        if (clawButton.textContent !== label) clawButton.textContent = label;
    }

    clawButton.addEventListener("click", operateClaw);

    // Return from the original project page to gameplay.
    const returnGameButton = document.createElement("button");
    returnGameButton.type = "button";
    returnGameButton.id = "returnGameButton";
    returnGameButton.textContent = "Return to Game";
    returnGameButton.hidden = true;

    gameArea.before(returnGameButton);

    const pageDiagnostics = document.createElement("details");
    pageDiagnostics.id = "pageDiagnostics";
    pageDiagnostics.open =
        new URLSearchParams(location.search).get("debug") === "1";

    const diagnosticsTitle = document.createElement("summary");
    diagnosticsTitle.textContent = "Physics diagnostics";

    pageDiagnostics.append(
        diagnosticsTitle,
        document.getElementById("textDiagnostics")
    );

    const pageGraph = document.createElement("details");
    pageGraph.id = "pageEnergyGraph";
    pageGraph.innerHTML = `
    <summary>Kinetic and potential energy graph</summary>
    <canvas id="pageEnergyCanvas" width="1000" height="180"
        role="img"
        aria-label="Kinetic and potential energy versus simulated time"
        aria-describedby="pageEnergySummary"></canvas>
    <p id="pageEnergySummary">Waiting for energy samples.</p>
`;

    gameArea.before(pageDiagnostics, pageGraph);

    // Fullscreen includes HTML controls and the settings dialog.
    gameArea.append(gameMenu, coordinateOverlay);
    gameArea.append(chamberLabels, completionPanel);

    gameMenu.addEventListener("close", () => {
        liftLevelControls.hidden = true;
        menuChamberSelect.setAttribute("aria-expanded", "false");
    });

    gameMenu.addEventListener("click", event => {
        if (event.target.closest?.("#debugToggleButton")) {
            closeGameMenu(false);
            focusGame();
        }
    });

    const bannerSize = document.createElement("div");
    bannerSize.className = "game-banner-size";
    bannerSize.id = "gameBannerSize";
    bannerSize.setAttribute("aria-hidden", "true");
    gameArea.append(bannerSize);

    const fullscreenButton = document.createElement("button");
    fullscreenButton.type = "button";
    fullscreenButton.className = "game-fullscreen-button";
    fullscreenButton.textContent = "Fullscreen";
    fullscreenButton.setAttribute("aria-label", "Enter fullscreen");
    fullscreenButton.setAttribute("aria-pressed", "false");
    gameArea.append(fullscreenButton);

    const touchLayout = window.matchMedia(
        "(pointer: coarse), (max-width: 700px)"
    );

    function syncTouchLayout() {
        gameArea.classList.toggle("touch-layout", touchLayout.matches);
        clearSupportKeys();
    }

    touchLayout.addEventListener("change", syncTouchLayout);

    const viewControls = document.createElement("div");
    viewControls.className = "game-view-controls";
    viewControls.id = "gameViewControls";
    viewControls.setAttribute("role", "group");
    viewControls.setAttribute("aria-label", "View controls");

    function makeViewButton(text, label, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "touch-view-button";
        button.textContent = text;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", () => {
            clearSupportKeys();
            action();
            if (!gameMenu.open) focusGame();
        });
        return button;
    }

    function changeTouchZoom(direction) {
        const next = Number(zoomInput.value) +
            direction * (Number(zoomInput.step) || 0.1);

        zoomInput.value = String(Math.max(
            Number(zoomInput.min),
            Math.min(Number(zoomInput.max), next)
        ));
        zoomInput.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const zoomOut = makeViewButton(
        "−", "Zoom out", () => changeTouchZoom(-1)
    );
    const zoomIn = makeViewButton(
        "+", "Zoom in", () => changeTouchZoom(1)
    );

    viewControls.append(
        makeViewButton("Reset view", "Reset zoom", () => {
            resetViewButton.click();
        }),
        fullscreenButton
    );

    gameArea.append(viewControls);

    const supportsFullscreen =
        document.fullscreenEnabled &&
        typeof gameArea.requestFullscreen === "function";

    let expandedView = false;
    let previousBodyOverflow = "";

    function setExpandedView(expanded) {
        if (expandedView === expanded) return;
        expandedView = expanded;

        if (expanded) {
            previousBodyOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = previousBodyOverflow;
        }

        gameArea.classList.toggle("is-expanded", expanded);
        fullscreenButton.textContent =
            document.fullscreenElement === gameArea
                ? "Exit fullscreen"
                : supportsFullscreen
                    ? "Fullscreen"
                    : "Expanded view";

        fullscreenButton.setAttribute(
            "aria-label",
            document.fullscreenElement === gameArea
                ? "Exit fullscreen"
                : supportsFullscreen
                    ? "Enter fullscreen"
                    : "Expanded game view"
        );

        fullscreenButton.setAttribute(
            "aria-pressed",
            String(document.fullscreenElement === gameArea)
        );

        clearSupportKeys();
        pointer.cancelDrag();
        launcher.cancel();
    }

    const projectPageButton =
        document.getElementById("menuProjectPage");

    // Leave immersive gameplay and display the original webpage.
    projectPageButton.addEventListener("click", async () => {
        closeGameMenu(false);

        if (document.fullscreenElement === gameArea) {
            try {
                await document.exitFullscreen();
            } catch (error) {
                console.warn("Could not leave fullscreen:", error);
                return;
            }
        }

        setExpandedView(false);
        returnGameButton.hidden = false;
    });

    // Return to immersive gameplay.
    returnGameButton.addEventListener("click", () => {
        returnGameButton.hidden = true;
        setExpandedView(true);

        if (!finished) {
            paused = false;
            accumulator = 0;
            previousTimestamp = null;
            pauseButton.textContent = "Pause";
            status.textContent = "Simulation running.";
        }

        focusGame();
    });

    fullscreenButton.textContent =
        supportsFullscreen ? "Fullscreen" : "Expand";
    fullscreenButton.setAttribute(
        "aria-label",
        supportsFullscreen ? "Enter fullscreen" : "Expand game view"
    );

    fullscreenButton.addEventListener("click", async () => {
        clearSupportKeys();

        try {
            if (document.fullscreenElement === gameArea) {
                // Leave browser fullscreen, but stay in the game.
                await document.exitFullscreen();
            } else if (supportsFullscreen) {
                // Keep the game expanded beneath browser fullscreen.
                setExpandedView(true);
                await gameArea.requestFullscreen();
            } else {
                // Browsers without fullscreen support stay expanded.
                setExpandedView(true);
            }
        } catch (error) {
            console.warn("Fullscreen request failed:", error);
            status.textContent =
                "Browser fullscreen is unavailable. Expanded view remains active.";
        }

        if (!gameMenu.open) focusGame();
    });

    document.addEventListener("fullscreenchange", () => {
        const isFullscreen =
            document.fullscreenElement === gameArea;
        if (!isFullscreen) {
            navigator.keyboard?.unlock?.();
        }

        fullscreenButton.textContent =
            isFullscreen ? "Exit fullscreen" : "Fullscreen";

        fullscreenButton.setAttribute(
            "aria-label",
            isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
        );

        fullscreenButton.setAttribute(
            "aria-pressed",
            String(isFullscreen)
        );

        clearSupportKeys();
        pointer.cancelDrag();
        launcher.cancel();

        if (!gameMenu.open) focusGame();
    });

    // Bottom-center support slider and shortcut strip.
    const bottomControls = document.createElement("div");
    bottomControls.className = "game-bottom-controls";
    bottomControls.id = "gameSliderPanel";

    const shortcuts = document.createElement("div");
    shortcuts.className = "game-shortcuts";
    shortcuts.setAttribute("aria-label", "Keyboard shortcuts");

    shortcuts.innerHTML = `
        <span>
            <kbd>A</kbd><kbd>D</kbd>
            /
            <kbd>←</kbd><kbd>→</kbd>
            Move
        </span>
        <span><kbd>Space</kbd> Pause</span>
        <span><kbd>M</kbd> Menu</span>
                <span><kbd>C</kbd> Controls</span>
        <span><kbd>G</kbd> Graph</span>
        <span><kbd>Esc</kbd> Close / exit</span>
    `;

    supportLabel.classList.add("game-support-control");
    bottomControls.append(supportLabel);
    gameArea.append(bottomControls);

    syncRopeControls = createRopeControls({
        getWorld: () => world,

        canAdjust: () =>
            sceneSelect.value === "suspension" &&
            !world.conservativeMode &&
            !finished,

        bottom: bottomControls,
        settings: physicsToolsContent,
    });

    // Keep portrait touch buttons above the actual slider-panel height.
    const sliderPanelObserver = new ResizeObserver(() => {
        gameArea.style.setProperty(
            "--slider-panel-height",
            `${bottomControls.getBoundingClientRect().height}px`
        );
    });

    sliderPanelObserver.observe(bottomControls);

    function syncGameOverlay() {
        bottomControls.hidden = sceneSelect.value !== "suspension";
    }

    sceneSelect.addEventListener("change", syncGameOverlay);
    syncGameOverlay();
    // Keyboard control belongs to the canvas. Settings retain normal input.
    const heldSupportKeys = new Set();
    const horizontalKeys = new Set([
        "a", "d", "ArrowLeft", "ArrowRight",
    ]);
    const reservedVerticalKeys = new Set([
        "w", "s", "ArrowUp", "ArrowDown",
    ]);

    function updateHorizontalJog() {
        const speed = world?.liftLevel?.horizontalJogSpeed;
        if (!speed || !world.anchor || world.conservativeMode) return;

        const left = heldSupportKeys.has("a") || heldSupportKeys.has("ArrowLeft") ||
            heldSupportKeys.has("touch-left");
        const right = heldSupportKeys.has("d") || heldSupportKeys.has("ArrowRight") ||
            heldSupportKeys.has("touch-right");
        const direction = Number(right) - Number(left);
        if ((direction || world.horizontalJog) && world.horizontalJog?.speed !== direction * speed) {
            world.horizontalJog = {
                speed: direction * speed,
                min: world.supportXMin ?? -3,
                max: world.supportXMax ?? 3,
            };
            world.supportTarget = world.anchor.pos.x;
            if (direction) world.craneControlled = true;
        }
    }

    function clearSupportKeys() {
        heldSupportKeys.clear();
        updateHorizontalJog();
    }

    const touchMovement = document.createElement("div");
    touchMovement.className = "game-touch-movement";
    touchMovement.setAttribute("role", "group");
    touchMovement.setAttribute("aria-label", "Move support");

    function canUseTouchMovement() {
        return sceneSelect.value === "suspension" &&
            world &&
            !paused &&
            !finished &&
            !gameMenu.open &&
            !world.conservativeMode &&
            !world.stoppedForSlack;
    }

    function makeMoveButton(text, direction, token, vertical = false) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.setAttribute(
            "aria-label",
            direction < 0 ? "Move support left" : "Move support right"
        );

        let activePointer = null;

        button.addEventListener("pointerdown", event => {
            if (event.button !== 0 || activePointer !== null) return;
            event.preventDefault();
            focusGame();

            if (
                !canUseTouchMovement() ||
                (vertical && !world.verticalEnabled)
            ) return;

            activePointer = event.pointerId;
            button.setPointerCapture(event.pointerId);
            heldSupportKeys.add(token);
            if (!vertical) updateHorizontalJog();
        });

        function release(event) {
            if (event.pointerId !== activePointer) return;
            heldSupportKeys.delete(token);
            if (!vertical) updateHorizontalJog();
            activePointer = null;
        }

        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
        button.addEventListener("contextmenu", event => {
            event.preventDefault();
        });

        // Keyboard/assistive activation makes one small movement.
        button.addEventListener("click", event => {
            if (event.detail !== 0 || !canUseTouchMovement()) return;
            if (vertical) {
                if (!world.verticalEnabled) return;

                world.supportHeightTarget = Math.max(
                    world.supportHeightMin,
                    Math.min(
                        world.supportHeightMax,
                        world.supportHeightTarget + direction * 0.1
                    )
                );
                return;
            }

            supportTargetInput.value = String(Math.max(
                Number(supportTargetInput.min),
                Math.min(
                    Number(supportTargetInput.max),
                    world.supportTarget + direction * 0.1
                )
            ));
            supportTargetInput.dispatchEvent(
                new Event("input", { bubbles: true })
            );
        });

        return button;
    }

    const leftMove = makeMoveButton("◀", -1, "touch-left");
    const rightMove = makeMoveButton("▶", 1, "touch-right");

    leftMove.setAttribute("aria-label", "Move support left");
    rightMove.setAttribute("aria-label", "Move support right");
    leftMove.classList.add("move-support");
    rightMove.classList.add("move-support");

    const leftCorner = document.createElement("div");
    const rightCorner = document.createElement("div");

    leftCorner.className = "game-corner game-corner-left";
    rightCorner.className = "game-corner game-corner-right";

    const downMove = makeMoveButton(
        "▼", -1, "touch-down", true
    );
    const upMove = makeMoveButton(
        "▲", 1, "touch-up", true
    );

    downMove.setAttribute("aria-label", "Lower support");
    upMove.setAttribute("aria-label", "Raise support");

    downMove.classList.add("move-support", "vertical-move");
    upMove.classList.add("move-support", "vertical-move");

    downMove.hidden = upMove.hidden = true;

    leftCorner.append(leftMove, zoomOut, downMove);
    rightCorner.append(zoomIn, rightMove, upMove);

    touchMovement.className = "game-corner-controls";
    touchMovement.setAttribute("aria-label", "Movement and zoom");
    touchMovement.append(leftCorner, rightCorner);
    gameArea.append(touchMovement);

    function syncMovementButtons() {
        const isLift = sceneSelect.value === "suspension";

        leftMove.hidden = rightMove.hidden = !isLift;

        downMove.hidden = upMove.hidden =
            !isLift || !world?.verticalEnabled;

        downMove.disabled = upMove.disabled =
            !canUseTouchMovement();
    }

    sceneSelect.addEventListener("change", syncMovementButtons);
    syncMovementButtons();
    syncTouchLayout();

    function focusGame() {
        canvas.focus({ preventScroll: true });
    }

    const controlsPanel = document.createElement("section");
    controlsPanel.id = "controlsPanel";
    controlsPanel.className = "game-info-panel controls-scroll";
    controlsPanel.hidden = true;
    controlsPanel.setAttribute("aria-labelledby", "controlsHeading");

    const controlsText = `
        <dl class="controls-list">
            <dt>A / D or ← / →</dt>
            <dd>Move the support; touch buttons and slider also work.</dd>

            <dt>W / S or ↑ / ↓</dt>
            <dd>Raise/lower the support in lifting chambers.
                On touchscreens use ▲/▼.
                The rope stays the same length.</dd>

            <dt>Space</dt>
            <dd>Pause or resume.</dd>

            <dt>R</dt>
            <dd>Restart this scene.</dd>

            <dt>U / J or numpad 8 / 2</dt>
<dd>
    Hold U or numpad 8 to shorten the rope.
    Hold J or numpad 2 to lengthen it.
    The rope-length slider also supports mouse, touch,
    and keyboard arrows when focused.
</dd>

<dt>H / K or numpad 4 / 6</dt>
<dd>
    Shift the winch down/up one gear.
    Faster gears allow faster rope movement and stronger acceleration,
    increasing the risk of breaking the rope.
</dd>

            <dt>F</dt>
            <dd>Toggle fullscreen or expanded view.</dd>

            <dt>+ / −</dt>
            <dd>Zoom in or out.</dd>

            <dt>M</dt>
            <dd>Open or close the menu.</dd>

            <dt>C</dt>
            <dd>Show or hide these controls.</dd>

            <dt>G</dt>
            <dd>Show or hide the energy graph.</dd>
                        <dt>B</dt>
            <dd>Show or hide the debug panel.</dd>

            <dt>Esc</dt>
            <dd>Close the menu or an information panel without resuming;
                otherwise exit fullscreen/expanded view.</dd>
        </dl>
        <p>Click the game to use shortcuts.
           Settings retain normal keyboard input.</p>
    `;

    const controlsSheet = document.createElement("div");
    controlsSheet.className = "controls-sheet";
    controlsSheet.tabIndex = 0;
    controlsSheet.innerHTML = '<div class="controls-sheet-content"><h2 id="controlsHeading">Controls</h2>' +
        controlsText + '</div>';
    const scrollArrow = (direction, label, glyph) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "scroll-roller";
        button.textContent = glyph;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", () => {
            controlsSheet.scrollBy({ top: direction * controlsSheet.clientHeight * .7 });
        });
        return button;
    };
    controlsPanel.append(scrollArrow(-1, "Scroll controls up", "▲"), controlsSheet,
        scrollArrow(1, "Scroll controls down", "▼"));

    energyPanel.classList.add("game-info-panel", "game-energy-panel");
    const energyHeading = document.getElementById("energyHeading");
    if (energyHeading) energyHeading.textContent = "Kinetic & potential energy";
    gameArea.append(controlsPanel, energyPanel);

    function setGraphVisible(visible) {
        showEnergy.checked = visible;
        showEnergy.dispatchEvent(
            new Event("change", { bubbles: true })
        );
    }

    function closeControls() {
        controlsPanel.hidden = true;
        controlsPanel.removeAttribute("data-intro");
        clearSupportKeys();
        if (world.readingControls) {
            world.readingControls = false;
            accumulator = 0;
            previousTimestamp = null;
        }
    }

    function openControls() {
        setGraphVisible(false);
        controlsPanel.hidden = false;
        controlsSheet.scrollTop = 0;
        controlsCloseButton.textContent = world.readingControls ? "Start chamber" : "Close";
        controlsSheet.focus({ preventScroll: true });
    }

    function toggleControls() {
        if (controlsPanel.hidden) {
            openControls();
        } else {
            closeControls();
            focusGame();
        }
    }

    function toggleGraph() {
        closeControls();
        setGraphVisible(!showEnergy.checked);
        focusGame();
    }

    function showFirstChamberControls() {
        if (world.liftLevelIndex !== 0 || world.conservativeMode ||
            world.controlsIntroShown || world.time > 0) return;
        world.controlsIntroShown = true;
        world.readingControls = true;
        controlsPanel.setAttribute("data-intro", "");
        openControls();
        requestAnimationFrame(() => {
            if (!controlsPanel.hidden) controlsSheet.focus({ preventScroll: true });
        });
    }

    window.addEventListener("burial:start-chamber", () => {
        closeControls();
        showFirstChamberControls();
    });
    window.addEventListener("burial:resume-game", showFirstChamberControls);

    showEnergy.addEventListener("change", () => {
        if (showEnergy.checked) closeControls();
    });

    let controlsCloseButton;
    for (const [panel, close] of [
        [controlsPanel, closeControls],
        [energyPanel, () => setGraphVisible(false)],
    ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "panel-close";
        button.textContent = "Close";

        button.addEventListener("click", () => {
            close();
            focusGame();
        });

        if (panel === controlsPanel) {
            controlsCloseButton = button;
            controlsPanel.append(button);
        } else {
            panel.prepend(button);
        }
    }

    const menuGraphButton = document.createElement("button");
    menuGraphButton.type = "button";
    menuGraphButton.textContent = "Show / hide energy graph";
    menuGraphButton.addEventListener("click", () => {
        closeGameMenu(false);
        toggleGraph();
    });
    physicsToolsContent.append(menuGraphButton);

    // Handle menu shortcuts before the canvas and dialog handlers.
    window.addEventListener("keydown", event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        const key = event.key.toLowerCase();
        const target = event.target;

        const inGame =
            gameArea.contains(document.activeElement) ||
            gameMenu.open ||
            document.fullscreenElement === gameArea;

        if (!inGame) return;
        if (world.readingControls && !["escape", "c"].includes(key) &&
            !controlsPanel.contains(target)) return;

        if (key === "escape" && !scoreHelp.hidden) {
            event.preventDefault();
            event.stopImmediatePropagation();
            dismissScoreHelp(true);
            return;
        }

        // Escape works from settings too; letter shortcuts must not
        // interfere with typing or native form-control behavior.
        const editingControl =
            target instanceof HTMLElement &&
            (
                target.closest(
                    "input, select, textarea, button, summary"
                ) ||
                target.isContentEditable
            );

        const debugFromButton =
            key === "b" &&
            target instanceof HTMLElement &&
            !target.isContentEditable &&
            !!target.closest("button, summary");

        if (
            key !== "escape" &&
            editingControl &&
            !debugFromButton &&
            !(key === "m" && gameMenu.open)
        ) return;
        if (key === "e" && world?.claw) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!event.repeat) operateClaw();
            return;
        }
        if (!["f", "m", "b", "c", "g", "escape"].includes(key)) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        // Holding a toggle key must not repeatedly toggle its action.
        if (event.repeat) return;

        clearSupportKeys();

        if (key === "c" || key === "g") {
            if (gameMenu.open) closeGameMenu(false);

            if (key === "c") toggleControls();
            else toggleGraph();

            return;
        }

        if (
            key === "escape" &&
            !gameMenu.open &&
            (!controlsPanel.hidden || !energyPanel.hidden)
        ) {
            closeControls();
            setGraphVisible(false);
            focusGame();
            return;
        }

        if (key === "f") {
            if (document.fullscreenElement === gameArea) {
                document.exitFullscreen().catch(error => {
                    console.warn("Could not exit fullscreen:", error);
                });
            } else if (supportsFullscreen) {
                gameArea.requestFullscreen().catch(error => {
                    console.warn("Could not enter fullscreen:", error);
                });
            } else {
                setExpandedView(true);
            }

            return;
        }

        if (key === "m") {
            if (gameMenu.open) {
                // Closing with M resumes the simulation.
                closeGameMenu(true);
            } else {
                openGameMenu();
            }
            return;
        }

        if (key === "b") {
            toggleDebug();

            if (gameMenu.open) closeGameMenu(false);
            focusGame();
            return;
        }

        // Escape closes the menu first, without resuming.
        if (gameMenu.open) {
            closeGameMenu(false);
            return;
        }

        // Escape during gameplay opens settings instead of
        // returning to the original webpage.
        if (key === "escape") {
            openGameMenu();
            return;
        }

        // Escape browser fullscreen before exiting expanded view.
        if (document.fullscreenElement === gameArea) {
            document.exitFullscreen().catch(error => {
                console.warn("Could not exit fullscreen:", error);
            });
            return;
        }

        if (expandedView) {
            setExpandedView(false);
            focusGame();
            return;
        }
    }, { capture: true });

    function movementKey(event) {
        if ([
            "Numpad8",
            "Numpad2",
            "Numpad4",
            "Numpad6",
        ].includes(event.code)) {
            return event.code;
        }

        return event.key.length === 1
            ? event.key.toLowerCase()
            : event.key;
    }

    // A finer slider step keeps its displayed position smooth.
    supportTargetInput.step = "0.01";

    canvas.addEventListener("pointerdown", focusGame);

    canvas.addEventListener("keydown", event => {
        if (world.readingControls) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        const key = movementKey(event);

        if (sceneSelect.value !== "suspension") return;

        const gearDirection =
            key === "h" || key === "Numpad4" ? -1 :
                key === "k" || key === "Numpad6" ? 1 :
                    0;

        if (gearDirection !== 0) {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (
                event.repeat ||
                gameMenu.open ||
                paused ||
                finished ||
                !world?.winchGears ||
                world.conservativeMode ||
                world.ropeState === "broken"
            ) return;

            world.winchGear = Math.max(
                0,
                Math.min(
                    world.winchGears.length - 1,
                    world.winchGear + gearDirection
                )
            );

            return;
        }

        const verticalKey = reservedVerticalKeys.has(key);

        const ropeKey = [
            "u",
            "j",
            "Numpad8",
            "Numpad2",
        ].includes(key);

        if (
            !horizontalKeys.has(key) &&
            !verticalKey &&
            !ropeKey
        ) return;

        if (verticalKey && !world?.verticalEnabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        if (
            gameMenu.open ||
            paused ||
            finished ||
            !world ||
            world.conservativeMode ||
            world.stoppedForSlack
        ) return;

        // Ignore auto-repeat after a focus change or pause.
        if (!event.repeat) {
            heldSupportKeys.add(key);
            if (horizontalKeys.has(key)) updateHorizontalJog();
        }
    }, { capture: true });

    window.addEventListener("keyup", event => {
        const key = movementKey(event);

        heldSupportKeys.delete(key);
        if (horizontalKeys.has(key)) updateHorizontalJog();
    }, { capture: true });

    canvas.addEventListener("blur", clearSupportKeys);
    window.addEventListener("blur", clearSupportKeys);
    window.addEventListener("pagehide", clearSupportKeys);
    document.addEventListener("visibilitychange", clearSupportKeys);
    sceneSelect.addEventListener("change", clearSupportKeys);

    // Clear movement as soon as the menu opens or closes.
    const menuObserver = new MutationObserver(clearSupportKeys);
    menuObserver.observe(gameMenu, {
        attributes: true,
        attributeFilter: ["open"],
    });

    // Playback actions clear held movement. Closing the menu returns
    // keyboard focus to the game; settings controls keep their own focus.
    for (const id of [
        "menuButton",
        "pauseButton",
        "restartButton",
        "menuResume",
        "menuRestart",
    ]) {
        document.getElementById(id).addEventListener("click", () => {
            clearSupportKeys();

            if (!gameMenu.open) focusGame();
        });
    }

    gameMenu.addEventListener("close", () => {
        clearSupportKeys();
        focusGame();
    });

    let previousSupportTime = null;
    let keyboardWorld = world;
    const supportKeyboardSpeed = 1.5; // Target movement in meters per second.

    function updateSupportKeyboard(timestamp) {
        const elapsed = previousSupportTime === null
            ? 0
            : Math.min((timestamp - previousSupportTime) / 1000, 0.05);

        previousSupportTime = timestamp;

        if (world !== keyboardWorld) {
            keyboardWorld = world;
            clearSupportKeys();
        }
        syncMovementButtons();
        updateClawButton();

        const canMove =
            document.activeElement === canvas &&
            !document.hidden &&
            !gameMenu.open &&
            sceneSelect.value === "suspension" &&
            world &&
            !paused &&
            !finished &&
            !world.conservativeMode &&
            !world.stoppedForSlack;

        if (!canMove) {
            clearSupportKeys();
        } else {
            const left =
                heldSupportKeys.has("a") ||
                heldSupportKeys.has("ArrowLeft") ||
                heldSupportKeys.has("touch-left");

            const right =
                heldSupportKeys.has("d") ||
                heldSupportKeys.has("ArrowRight") ||
                heldSupportKeys.has("touch-right");

            const direction = Number(right) - Number(left);

            if (world.ropeState && world.ropeState !== "broken") {
                const reelIn =
                    heldSupportKeys.has("u") ||
                    heldSupportKeys.has("Numpad8");

                const payOut =
                    heldSupportKeys.has("j") ||
                    heldSupportKeys.has("Numpad2");

                world.lengthTarget = Math.max(
                    world.minLength,
                    Math.min(
                        world.maxLength,
                        world.lengthTarget +
                        (Number(payOut) - Number(reelIn)) *
                        world.winchGears[world.winchGear].speed * elapsed
                    )
                );
            }

            const up =
                heldSupportKeys.has("w") ||
                heldSupportKeys.has("ArrowUp") ||
                heldSupportKeys.has("touch-up");

            const down =
                heldSupportKeys.has("s") ||
                heldSupportKeys.has("ArrowDown") ||
                heldSupportKeys.has("touch-down");

            if (world.verticalEnabled) {
                world.supportHeightTarget = Math.max(
                    world.supportHeightMin,
                    Math.min(
                        world.supportHeightMax,
                        world.supportHeightTarget +
                        (Number(up) - Number(down)) * 1.0 * elapsed
                    )
                );
            }

            if (world.liftLevel?.horizontalJogSpeed) {
                if (world.horizontalJog) {
                    supportTargetInput.value = String(world.anchor.pos.x);
                    const text = world.anchor.pos.x.toFixed(1) + " m";
                    if (supportTargetValue.textContent !== text) supportTargetValue.textContent = text;
                }
            } else if (direction !== 0) {
                const minimum = Number(supportTargetInput.min);
                const maximum = Number(supportTargetInput.max);

                world.supportTarget = Math.max(
                    minimum,
                    Math.min(
                        maximum,
                        world.supportTarget +
                        direction * supportKeyboardSpeed * elapsed
                    )
                );

                supportTargetInput.value = String(world.supportTarget);
                supportTargetValue.textContent =
                    world.supportTarget.toFixed(1) + " m";
            }
        }

        requestAnimationFrame(updateSupportKeyboard);
    }

    requestAnimationFrame(updateSupportKeyboard);

    // Start ready to play without requiring a click.
    focusGame();

    // Preserve the help button and explanation attached to each control.
    function moveWithHelp(id, destination) {
        const control = document.getElementById(id);
        if (!control) return;

        const unit = control.closest(".help-unit") || control;
        destination.append(unit);
    }

    // Keep the claw action immediately before Pause and Restart.
    for (const id of [
        "pauseButton",
        "restartButton",
    ]) {
        moveWithHelp(id, toolbar);
    }

    // Menu and Controls share a bottom-left group.
    const navigationCorner = document.createElement("div");
    navigationCorner.className = "game-navigation-corner";
    navigationCorner.setAttribute("role", "group");
    navigationCorner.setAttribute("aria-label", "Menu and controls");

    moveWithHelp("menuButton", navigationCorner);

    const controlsButton = document.createElement("button");
    controlsButton.type = "button";
    controlsButton.textContent = "Controls";
    controlsButton.setAttribute("aria-controls", "controlsPanel");

    controlsButton.addEventListener("click", () => {
        clearSupportKeys();
        toggleControls();
    });

    navigationCorner.append(controlsButton);
    gameArea.append(navigationCorner);

    // Respond to the game area's width, not only the browser window.
    const updateCompactLayout = () => {
        const minimumWidth = clawButton.hidden ? 1000 : 1240;
        gameArea.classList.toggle("compact-game", gameArea.clientWidth < minimumWidth);
    };
    const layoutObserver = new ResizeObserver(updateCompactLayout);
    updateCompactLayout();
    layoutObserver.observe(gameArea);
    layoutObserver.observe(toolbar);
    const measureStela = () => {
        const area = gameArea.getBoundingClientRect();
        gameArea.style.setProperty("--stela-unit", `${Math.min(area.width / 100, area.height / 62)}px`);
        gameArea.style.setProperty("--chamber-banner-size", `${bannerSize.getBoundingClientRect().height}px`);
    };
    const stelaObserver = new ResizeObserver(measureStela);
    stelaObserver.observe(gameArea);
    stelaObserver.observe(bannerSize);
    new ResizeObserver(() => { canvasSizeDirty = true; }).observe(canvas);

    measureStela();

    // Keep player-facing controls separate from experimental parameters.
    for (const id of ["interactionSelect", "zoomInput", "resetViewButton"]) {
        const label = document.querySelector(`label[for="${id}"]`);
        const control = document.getElementById(id);
        if (label && !label.contains(control)) settingsContent.append(label);
        moveWithHelp(id, settingsContent);
    }

    // Move numerical experiment controls into Physics Tools.
    for (const group of document.querySelectorAll("main > .controls")) {
        physicsToolsContent.append(group);
    }

    // Move the physics visuals checkboxes.
    const visuals = document.getElementById("showVelocity")
        ?.closest("fieldset");

    if (visuals) {
        const selectAllLabel = document.createElement("label");
        selectAllLabel.className = "visuals-select-all";

        const selectAll = document.createElement("input");
        selectAll.type = "checkbox";
        selectAll.id = "selectAllVisuals";

        selectAllLabel.append(
            selectAll,
            document.createTextNode(" Select all physics visuals")
        );

        const legend = visuals.querySelector("legend");

        if (legend) {
            legend.after(selectAllLabel);
        } else {
            visuals.prepend(selectAllLabel);
        }

        const visualOptions = [
            showVelocity,
            showForce,
            showEnergy,
            showCoordinates,
        ];

        function syncSelectAll() {
            const checkedCount =
                visualOptions.filter(option => option.checked).length;

            selectAll.checked = checkedCount === visualOptions.length;
            selectAll.indeterminate =
                checkedCount > 0 && checkedCount < visualOptions.length;
        }

        selectAll.addEventListener("change", () => {
            const checked = selectAll.checked;

            for (const option of visualOptions) {
                option.checked = checked;
                option.dispatchEvent(
                    new Event("change", { bubbles: true })
                );
            }

            syncSelectAll();
        });

        for (const option of visualOptions) {
            option.addEventListener("change", syncSelectAll);
        }

        syncSelectAll();
        physicsToolsContent.append(visuals);
    }

    // Move conservative mode; leave the support slider beside the game.
    physicsToolsContent.append(conservativeModeLabel);

    document.getElementById("mainMenuActions").after(
        liftLevelControls
    );


    // Use the window-filling game view by default; browser fullscreen is optional.
    setExpandedView(true);

    // Start drawing after the game containers and controls exist.
    requestAnimationFrame(frame);
});

wireKeyboardControls();
restartSimulation();
runSuspensionPeriodValidation();