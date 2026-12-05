import { renderEquations } from '../live-equations.js';
import { stepContactLab } from './physics.js';

const byId = id => document.getElementById(id);
const scenario = byId('scenario');
const coefficient = byId('e');
const angle = byId('angle');
const speed = byId('speed');
const mass = byId('mass');
const context = byId('scene').getContext('2d');
const scale = 88;
const dt = 1 / 240;
const disk = (x, y, vx, vy, mass) => ({
    pos: { x, y }, vel: { x: vx, y: vy }, invMass: 1 / mass, radius: .3
});
let disks, planes, impact, elapsed, running = false, previous, accumulator = 0;
if (new URLSearchParams(location.search).get('mode') === 'impact') scenario.value = 'impact';

function reset() {
    const slope = scenario.value === 'slope';
    const stack = scenario.value === 'stack';
    const radians = Number(angle.value) * Math.PI / 180;
    const normal = slope ? { x: -Math.sin(radians), y: Math.cos(radians) } : { x: 0, y: 1 };
    planes = [
        { normal: { x: 1, y: 0 }, offset: .25 },
        { normal: { x: -1, y: 0 }, offset: -9.75 },
        { normal: { x: 0, y: -1 }, offset: -4.9 },
        { normal, offset: slope ? .3 * Math.cos(radians) : .3 }
    ];
    disks = slope ? [disk(2, 3.8, Number(speed.value), -.3, Number(mass.value))]
        : stack ? [disk(5, .65, 0, 0, 3), disk(5, 1.4, 0, 0, 2), disk(5, 2.2, 0, 0, 1)]
        : [disk(2, 2.5, Number(speed.value), 0, Number(mass.value)), disk(4.5, 2.5, 0, 0, 1), disk(7, 2.5, 0, 0, 3)];
    impact = null;
    elapsed = 0;
    accumulator = 0;
    running = false;
    byId('run').textContent = 'Run';
    byId('angle-label').hidden = !slope;
    coefficient.disabled = stack;
    byId('speed-label').hidden = stack;
    byId('mass-label').hidden = stack;
    byId('guide').textContent = slope ? 'Launch the disk toward the slope. The gold arrow shows the slope normal.'
        : stack ? 'Let the three disks fall and settle. Compare the kinetic energy during the drop and at rest.'
        : 'Track the transfer from disk A to B to C. Momentum is conserved until a disk strikes a wall.';
    byId('title').textContent = scenario.selectedOptions[0].textContent;
}

function draw() {
    const { width, height } = context.canvas;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    context.strokeStyle = '#ffffff14';
    context.lineWidth = 1;
    for (let x = scale; x < width; x += scale) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
    }
    for (let y = scale; y < height; y += scale) {
        context.moveTo(0, y);
        context.lineTo(width, y);
    }
    context.stroke();
    context.strokeStyle = '#c79452';
    context.lineWidth = 3;
    const { normal, offset } = planes.at(-1);
    const floorY = x => height - (offset - x * normal.x) / normal.y * scale;
    context.beginPath();
    context.moveTo(.25 * scale, floorY(.25));
    context.lineTo(.25 * scale, .1 * scale);
    context.lineTo(9.75 * scale, .1 * scale);
    context.lineTo(9.75 * scale, floorY(9.75));
    context.stroke();
    context.beginPath();
    context.moveTo(.25 * scale, floorY(.25));
    context.lineTo(9.75 * scale, floorY(9.75));
    context.stroke();
    if (scenario.value === 'slope') {
        const x = 4 * scale;
        const y = floorY(4);
        const endX = x + normal.x * 45;
        const endY = y - normal.y * 45;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(endX, endY);
        context.stroke();
        context.fillStyle = '#f1b64e';
        context.font = 'bold 17px system-ui';
        context.fillText('n ↑', endX + 7, endY);
    }
    disks.forEach((body, index) => {
        context.fillStyle = ['#f1b64e', '#62b5c8', '#d67965'][index];
        context.beginPath();
        context.arc(body.pos.x * scale, height - body.pos.y * scale, body.radius * scale, 0, 2 * Math.PI);
        context.fill();
        context.fillStyle = '#142c35';
        context.textAlign = 'center';
        context.font = 'bold 18px system-ui';
        context.fillText('ABC'[index], body.pos.x * scale, height - body.pos.y * scale + 6);
        context.textAlign = 'start';
    });
}

const format = value => value.toFixed(3);
function showEquations() {
    const stack = scenario.value === 'stack';
    const e = stack ? 0 : Number(coefficient.value);
    byId('coefficient').value = e.toFixed(2);
    byId('degrees').value = angle.value + '°';
    byId('speed-value').value = speed.value + ' m/s';
    byId('mass-value').value = mass.value + ' kg';
    const energy = disks.reduce((sum, { vel, invMass }) => sum + (vel.x ** 2 + vel.y ** 2) / (2 * invMass), 0);
    const momentum = disks.reduce((sum, { vel, invMass }) => sum + vel.x / invMass, 0);
    const slope = scenario.value === 'slope';
    const pair = !slope && !stack;
    renderEquations(byId('equations'), [slope
        ? ['Normal rebound', 'vₙ⁺ = −evₙ⁻', impact ? `−(${impact.coefficient}) × (${format(impact.incoming)}) = ${format(impact.outgoing)} m/s` : `−(${e}) × (−2 m/s) = ${format(2*e)} m/s (example)`,
            'e: restitution coefficient; vₙ⁻ and vₙ⁺: normal speeds with sign before and after impact (m/s).',
            'Taylor §§1.4 and 3.1 connect impulse and momentum change. Restitution supplies the extra collision rule along the contact normal.']
        : stack ? ['Vertical force balance', 'N − Mg = 0', '(6 kg) × (9.81 m/s²) = 58.86 N',
            'N: support force of the floor; M: total supported mass; g = 9.81 m/s².',
            'Taylor §1.4 relates acceleration to net force. Treat the settled stack as one system: internal contact forces cancel in pairs.']
        : ['Pair impulse along the normal', 'J = −(1 + e)vᵣ,ₙ / (1/m₁ + 1/m₂)', `−(1 + (${e})) × (−${speed.value} m/s) / (1/(${mass.value} kg) + 1/(1 kg)) = ${format((1+e)*Number(speed.value)/(1/Number(mass.value)+1))} N·s (first isolated impact)`,
            'e: restitution; vᵣ,ₙ: incoming relative normal velocity (m/s); m₁ and m₂: masses (kg).',
            'Taylor §3.1 explains momentum conservation. Internal collision impulses are equal and opposite, so they change individual momenta without changing their sum.'],
        ...(pair ? [['Horizontal momentum', 'Pₓ = ∑ mᵢvᵢₓ', `${format(momentum)} kg·m/s live`,
            'mᵢ: body mass (kg); vᵢₓ: signed horizontal velocity (m/s).',
            'Taylor §3.1 explains why total momentum stays fixed until a wall exerts an external impulse.']] : [])
    ]);
    byId('measured').textContent = scenario.value === 'slope' && impact
        ? `First plane impact: ${format(impact.incoming)} m/s in, ${format(impact.outgoing)} m/s out, J = ${format(impact.impulse)} N·s.`
        : `t = ${elapsed.toFixed(2)} s · Horizontal momentum: ${format(momentum)} kg·m/s. Kinetic energy: ${format(energy)} J.`;
}

byId('run').onclick = () => {
    running = !running;
    byId('run').textContent = running ? 'Pause' : 'Run';
};
byId('reset').onclick = scenario.onchange = angle.oninput = mass.oninput = speed.oninput = reset;
byId('step').onclick = () => {
    running = false;
    byId('run').textContent = 'Run';
    for (let index = 0; index < 24; index++) advance();
};
function advance() {
    const stack = scenario.value === 'stack';
    const contact = stepContactLab(disks, planes, dt, {
        gravity: scenario.value === 'impact' ? 0 : 9.81,
        restitution: stack ? 0 : Number(coefficient.value)
    });
    if (!impact && contact) impact = { ...contact, coefficient: stack ? 0 : Number(coefficient.value) };
    elapsed += dt;
}
function animate(now) {
    if (running) {
        accumulator += Math.min(.05, (now - previous) / 1000);
        while (accumulator >= dt) {
            advance();
            accumulator -= dt;
        }
    }
    previous = now;
    draw();
    showEquations();
    requestAnimationFrame(animate);
}
reset();
draw();
showEquations();
byId('startup').hidden = true;
for (const id of ['run', 'step', 'reset']) byId(id).disabled = false;
requestAnimationFrame(animate);
