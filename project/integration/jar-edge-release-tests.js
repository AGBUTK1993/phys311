import { createIntegratedRig, stepIntegratedRig, integratedSnapshot, INTEGRATED_DT } from '../engine/integrated-rig.js';
import { beginJarEdgeRelease, stepJarEdgeRelease } from '../engine/jar-edge-release.js';

const assert = (condition, message) => { if (!condition) throw new Error(message); };

function simulate(dt = INTEGRATED_DT) {
    const rig = createIntegratedRig({ cargoDynamics: 'coupled' });
    assert(beginJarEdgeRelease(rig), 'Could not stage jar');
    for (let i = 0; i < Math.ceil(4 / dt) && rig.jarRelease.mode !== 'landed'; i++) {
        stepIntegratedRig(rig, dt);
    }
    assert(rig.jarRelease.mode === 'landed', 'No landing within 4 seconds');
    return rig;
}

function slideRightJar(naturalJarRelease, jarRestitution = .35) {
    const rig = createIntegratedRig({
        cargoDynamics: 'coupled', naturalJarRelease, jarRestitution, muStatic: 0, muKinetic: 0
    });
    const jar = rig.cargo.jars.at(-1);
    jar.x = rig.cargo.length / 2 - .01;
    jar.v = .8;
    for (let step = 0; step < 600; step++) stepIntegratedRig(rig);
    return rig;
}

export function runJarEdgeReleaseChecks() {
    const checks = [
        ['Opt-in slide starts a natural release at the right edge', () => {
            const rig = slideRightJar(true);
            const shot = rig.jarRelease;
            assert(shot?.name === 'Jar 4' && shot.events[0].type === 'tip', 'Right jar did not transition to tipping');
            assert(!slideRightJar(false).jarRelease, 'Default slide started the opt-in model');
            return 'Natural and legacy routes distinguished';
        }],
        ['Rebound speed and normal energy follow restitution', () => {
            const { jarRelease } = slideRightJar(true);
            const bounce = jarRelease.events.find(event => event.type === 'bounce');
            assert(bounce && Math.abs(bounce.reboundSpeed / bounce.impactSpeed - .35) < 1e-12, 'Incorrect rebound speed');
            const expected = .5 * jarRelease.mass * bounce.impactSpeed ** 2 * (1 - .35 ** 2);
            assert(Math.abs(bounce.normalEnergyLost - expected) < 1e-10, 'Incorrect normal energy loss');
            assert(jarRelease.mode === 'landed', 'Rebounds did not settle');
            return 'e = 0.35, with eventual capture';
        }],
        ['Zero restitution captures at the first strike', () => {
            const { jarRelease } = slideRightJar(true, 0);
            assert(jarRelease.events.map(event => event.type).join(',') === 'tip,release,land', 'Unexpected rebound at e = 0');
            return 'First impact ends flight';
        }],
        ['Normal hoist does not stage a jar', () => {
            const rig = createIntegratedRig({ cargoDynamics: 'coupled' });
            stepIntegratedRig(rig);
            assert(!rig.jarRelease && integratedSnapshot(rig).retained === 4, 'Default cargo changed');
            return '4 jars retained';
        }],
        ['Stage only the rightmost jar, once', () => {
            const rig = createIntegratedRig({ cargoDynamics: 'coupled' });
            assert(beginJarEdgeRelease(rig) && !beginJarEdgeRelease(rig), 'Duplicate staging permitted');
            assert(rig.jarRelease.name === 'Jar 4' && integratedSnapshot(rig).retained === 3, 'Wrong jar removed');
            return 'Jar 4 staged; 3 jars retained';
        }],
        ['Compound baseline rejects the edge test', () => {
            assert(!beginJarEdgeRelease(createIntegratedRig()), 'Wrong cargo mode allowed');
            return 'Baseline preserved';
        }],
        ['Tip, release and land in order', () => {
            const { events } = simulate().jarRelease;
            assert(events.map(event => event.type).join(',') === 'tip,release,land', 'Unexpected event sequence');
            assert(events[1].time > 0 && events[2].time > events[1].time, 'Zero-duration phase');
            return `${events[1].time.toFixed(3)} s release; ${events[2].time.toFixed(3)} s landing`;
        }],
        ['Free flight matches the analytical trajectory', () => {
            const jarRelease = { mode: 'flight', x: 0, y: 2, vx: 1.5, vy: .5, angle: 0, omega: 2, radius: .12, mass: 2, elapsed: 0, events: [] };
            stepJarEdgeRelease({ jarRelease }, .01);
            assert(Math.abs(jarRelease.y - (2 + .005 - 4.905 * .01 ** 2)) < 1e-12, 'Incorrect vertical trajectory');
            assert(Math.abs(jarRelease.x - .015) < 1e-12 && Math.abs(jarRelease.angle - .02) < 1e-12, 'Incorrect linear or angular motion');
            return 'Analytical x, y and spin match';
        }],
        ['Pedestal hits use the crossing position', () => {
            const jarRelease = { mode: 'flight', x: .99, y: .73, vx: 3, vy: -1, angle: 0, omega: 0, radius: .12, mass: 2, elapsed: 0, events: [] };
            const pedestal = { topY: .6, xMin: -1, xMax: 1 };
            stepJarEdgeRelease({ jarRelease, pedestal }, .02);
            assert(jarRelease.mode === 'flight', 'False hit beyond pedestal');
            Object.assign(jarRelease, { x: 0, y: .73, vx: 0, vy: -1 });
            stepJarEdgeRelease({ jarRelease, pedestal }, .02);
            assert(jarRelease.mode === 'landed' && jarRelease.events[0].surface === 'pedestal', 'Missed pedestal strike');
            return 'Edge miss and valid hit both detected';
        }],
        ['Landing dissipates energy and remains at rest', () => {
            const rig = simulate();
            const shot = rig.jarRelease;
            const event = shot.events.at(-1);
            const expectedY = shot.radius + (event.surface === 'pedestal' ? rig.pedestal.topY : 0);
            assert(event.energyLost > 0 && event.impactSpeed > 0, 'Nonphysical impact measurement');
            assert(Math.abs(shot.y - expectedY) < 1e-10 && shot.vx === 0 && shot.vy === 0 && shot.omega === 0, 'Invalid landing state');
            stepIntegratedRig(rig);
            assert(shot.y === expectedY && shot.events.length === 3, 'Repeated impact at rest');
            return `${event.surface}, ${event.energyLost.toFixed(2)} J dissipated`;
        }],
        ['Halving the step keeps landing time within 20 ms', () => {
            const coarse = simulate().jarRelease.elapsed;
            const fine = simulate(INTEGRATED_DT / 2).jarRelease.elapsed;
            assert(Math.abs(coarse - fine) < .02, 'Step-size sensitivity exceeds 20 ms');
            return `${(1000 * Math.abs(coarse - fine)).toFixed(2)} ms difference`;
        }]
    ];
    return checks.map(([name, check]) => {
        try { return { name, pass: true, observed: check() }; }
        catch (error) { return { name, pass: false, observed: error.message }; }
    });
}
