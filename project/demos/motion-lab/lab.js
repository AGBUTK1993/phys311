import { renderEquations } from '../live-equations.js';
import { drop, gravity, snag } from './physics.js';

const id = key => document.getElementById(key);
const read = key => Number(id(key).value);
const rope = new URLSearchParams(location.search).get('mode') === 'rope';
const profiles = {
    sphere: { name: 'Sphere', coefficient: .47, area: .12 },
    plate: { name: 'Broadside disk', coefficient: 1.17, area: .24 },
    streamlined: { name: 'Streamlined body', coefficient: .15, area: .12 }
};
const height = 40;
const fmt = (n, digits = 2) => Number.isFinite(n) ? n.toFixed(digits) : '—';
let elapsed = 0, running = false, previous;

function output(key, unit, digits = 2) {
    const value = read(key);
    id(key + '-value').value = fmt(value, digits) + unit;
    return value;
}


function renderDrop() {
    const mass = output('mass', ' kg', 1);
    const density = output('density', ' kg/m³');
    const items = [profiles[id('shape').value], profiles.sphere];
    const bodies = items.map(profile => {
        const at = time => drop(time, mass, density, profile.coefficient, profile.area);
        const state = at(elapsed);
        if (state.distance < height) return { ...state, landed: false };
        let low = 0, high = elapsed;
        for (let i = 0; i < 32; i++) {
            const mid = (low + high) / 2;
            if (at(mid).distance < height) low = mid;
            else high = mid;
        }
        return { ...at(high), distance: height, landed: true, impactTime: high };
    });
    id('plot').innerHTML = `<path d="M40 265H560 M300 42V265" stroke="#9ab9bf"/>
        ${bodies.map((body, i) => {
            const x = i ? 440 : 160;
            const y = 58 + 194 * body.distance / height;
            const color = i ? '#8ad7df' : '#ffd17d';
            const shape = items[i] === profiles.plate ? 'rx="24" ry="6"' :
                items[i] === profiles.streamlined ? 'rx="8" ry="18"' : 'rx="12" ry="12"';
            return `<text x="${x}" y="28" text-anchor="middle">${i ? 'B' : 'A'} · ${items[i].name}</text>
                <ellipse cx="${x}" cy="${y}" ${shape} fill="${color}"/>
                <text x="${x}" y="288" text-anchor="middle">${body.landed ? 'Impact' : 'Speed'} ${fmt(body.speed)} m/s</text>`;
        }).join('')}`;
    renderEquations(id('equations'), [
        ['Drag on A', 'F<sub>D</sub> = ½ρC<sub>D</sub>Av²', `½ × (${density}) × (${items[0].coefficient}) × (${items[0].area}) × (${fmt(bodies[0].speed)})² = ${fmt(bodies[0].force)} N`,
            'ρ: fluid density (kg/m³); CD: drag coefficient; A: projected area (m²); v: speed (m/s).',
            'Taylor §2.4 treats drag proportional to speed squared. Drag opposes motion, and increasing projected area increases its magnitude at the same speed.'],
        ['Terminal speed', 'v<sub>t</sub> = √(2mg / ρC<sub>D</sub>A)',
            density ? `√(2 × (${mass}) × (${gravity}) / ((${density}) × (${items[0].coefficient}) × (${items[0].area}))) = ${fmt(bodies[0].terminal)} m/s` : 'Vacuum · no finite terminal speed',
            'm: mass (kg); g = 9.81 m/s²; ρ, CD and A are the drag inputs above.',
            'Taylor §2.4 describes the approach to terminal speed. At that speed, drag balances weight, so acceleration is zero.']
    ]);
    id('status').textContent = bodies.map((body, i) => body.landed
        ? `${i ? 'B' : 'A'} landed at ${fmt(body.impactTime)} s`
        : `${i ? 'B' : 'A'} fell ${fmt(body.distance)} m`).join(' · ');
    if (bodies.every(body => body.landed)) stop();
}

function renderRope() {
    const degrees = output('angle', '°', 0);
    const radius = output('radius', ' m');
    const allowance = output('slack', ' m');
    const freeSpans = 1.8, stiffness = 100;
    const theta = degrees * Math.PI / 180;
    const result = snag(theta, radius, freeSpans, freeSpans + allowance, stiffness);
    const pixels = 38 + 25 * radius / .35;
    const samples = Math.max(1, Math.ceil(Math.abs(degrees) / 6));
    // Offset successive turns slightly in the diagram so overlapping wraps read clearly.
    const arc = Array.from({ length: samples + 1 }, (_, i) => {
        const angle = theta * i / samples;
        const rr = pixels + 4 * Math.abs(angle) / (2 * Math.PI);
        return [300 + rr * Math.sin(angle), 140 - rr * Math.cos(angle)];
    });
    const [endX, endY] = arc.at(-1);
    const direction = degrees < 0 ? -1 : 1;
    const guideX = endX + direction * 108 * Math.cos(theta);
    const guideY = endY + direction * 108 * Math.sin(theta);
    const color = result.tension ? '#ff9d82' : '#ffd17d';
    id('plot').innerHTML = `<circle cx="300" cy="140" r="${pixels - 4}" fill="#99704b" stroke="#d2a57a" stroke-width="2"/>
        <polyline points="${300 - direction * 108},${140-pixels} ${arc.map(p => p.join(',')).join(' ')} ${guideX},${guideY}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${guideX}" cy="${guideY}" r="6" fill="#9ed7de"/>
        <text x="300" y="145" text-anchor="middle">Fixed peg</text>
        <text x="300" y="280" text-anchor="middle">${fmt(Math.abs(theta) / (2 * Math.PI), 2)} turns · ${degrees < 0 ? 'counterclockwise' : degrees > 0 ? 'clockwise' : 'unwound'}</text>`;
    renderEquations(id('equations'), [
        ['Rope path length', 'L = L<sub>free</sub> + r|θ|', `(${freeSpans}) + (${radius}) × (${fmt(Math.abs(theta))}) = ${fmt(result.path)} m`,
            'Lfree: total straight-span length (m); r: peg radius (m); θ: signed wrap angle (rad).',
            'The peg adds an arc of length r|θ|. Taylor §1.7 provides the polar-coordinate background for measuring motion along a circular path.'],
        ['Tension', 'T = k max(0, L − L₀)', `(${stiffness}) × (${fmt(result.extension)}) = ${fmt(result.tension)} N`,
            'k: stiffness (N/m); L₀: unstretched rope length (m); L: current path length (m).',
            'Taylor §5.1 gives Hooke’s law. The rope applies it only after the wrap takes up the available slack.'],
        ['Elastic energy', 'U = ½k[max(0, L − L₀)]²', `½ × (${stiffness}) × (${fmt(result.extension)})² = ${fmt(result.energy)} J`,
            'U: stored energy (J); extension is the positive part of L − L₀.',
            'Taylor §§4.2 and 5.1 connect conservative spring force with quadratic stored energy. Unwinding releases the stored elastic energy.']
    ]);
    id('status').textContent = result.tension ? 'Taut around the peg. Reduce the wrap to release tension.'
        : degrees ? 'Rope is wrapped, with slack remaining.' : 'Rope is unwound.';
}

function stop() {
    running = false;
    id('run').textContent = 'Run';
}

function reset() {
    stop();
    elapsed = 0;
    renderDrop();
}

function animate(now) {
    if (running && previous !== undefined) {
        elapsed += Math.min(.05, (now - previous) / 1000);
        renderDrop();
    }
    previous = now;
    requestAnimationFrame(animate);
}

id('title').textContent = rope ? 'Rope Entanglement Around a Peg' : 'Shape-Dependent Drag';
id('drop-controls').hidden = rope;
id('rope-controls').hidden = !rope;
if (rope) {
    id('guide').textContent = 'The guided endpoint winds or unwinds a rope around a fixed peg. The model holds both free spans at fixed lengths and computes the added stretch. Turns are prescribed; self-contact and knot formation are outside this model.';
    id('rope-controls').oninput = renderRope;
    id('unwind').onclick = () => { id('angle').value = '0'; renderRope(); };
    renderRope();
} else {
    id('guide').textContent = `Two equal masses drop ${height} m from rest. Assumed drag coefficients and projected areas are held constant. Both bodies use g = ${gravity} m/s².`;
    for (const key of ['mass', 'density', 'shape']) id(key).oninput = reset;
    id('run').onclick = () => {
        if (running) stop();
        else { running = true; id('run').textContent = 'Pause'; }
    };
    id('step').onclick = () => { stop(); elapsed += .1; renderDrop(); };
    id('reset').onclick = reset;
    reset();
    requestAnimationFrame(animate);
}
id('loading').hidden = true;
id('lab').hidden = false;
