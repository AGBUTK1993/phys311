import { renderEquations } from '../live-equations.js';
import { anchors, stiffness, supportLoads, wrapLimit } from './physics.js';

const byId = id => document.getElementById(id);
const value = id => Number(byId(id).value);
const fixed = (number, decimals = 1) => number.toFixed(decimals);
const broken = new Set();
const diagram = byId('diagram');
const wrap = new URLSearchParams(location.search).get('mode') === 'wrap';

function readout(id, unit, decimals = 0) {
    const number = value(id);
    byId(id + '-value').value = fixed(number, decimals) + unit;
    return number;
}


function drawHoist(center, result, capacity) {
    const x = position => 320 + 125 * position;
    const drop = position => result ? Math.min(125 * (result.drop + result.tilt * position), 65) : 63 + position * 12;
    const y = position => 173 + drop(position);
    const ropes = anchors.map((position, i) => {
        const load = result?.loads[i] ?? 0;
        const color = load > capacity ? '#ff8b77' : '#ffcf7d';
        const base = x(position);
        const end = broken.has(i) ? 78 : y(position);
        return `<path d="M${base} 54 V${end}" stroke="${color}" stroke-width="5" ${load === 0 ? 'stroke-dasharray="6 5"' : ''}/>
        <text x="${base}" y="35" text-anchor="middle">Rope ${i + 1}</text>`;
    }).join('');
    diagram.innerHTML = `<path d="M70 53 H570" stroke="#82a4a9" stroke-width="7"/>${ropes}
        <path d="M${x(-1.75)} ${y(-1.75)} L${x(1.75)} ${y(1.75)}" stroke="#bb8050" stroke-width="16"/>
        <circle cx="${x(center)}" cy="${y(center)}" r="7" fill="#ffdc8b"/>
        <text x="${x(center)}" y="${y(center) + 30}" text-anchor="middle">COM</text>`;
}

function showHoist() {
    const weight = 9.81 * readout('mass', ' kg');
    const center = readout('center', ' m', 2);
    const capacity = readout('capacity', ' N');
    const result = supportLoads(weight, center, broken);
    const loads = result?.loads;
    drawHoist(center, result, capacity);
    renderEquations(byId('equations'), [
        ['Rope tension', 'Tᵢ = kᵢ max(0, δ + φxᵢ)', result ? result.loads.map((load,i) => broken.has(i) ? `T${i+1} = 0 N (cut)` : `T${i+1} = (${stiffness[i]} N/m) × max(0, (${fixed(result.drop,4)} m) + (${fixed(result.tilt,4)}) × (${anchors[i]} m)) = ${fixed(load)} N`).join('<br>') : 'No static solution',
            'kᵢ: rope stiffness (N/m); δ: center drop (m); φ: small tilt (rad); xᵢ: attachment position (m).',
            'Taylor §5.1 introduces Hooke’s law. Here it acts in tension only: a slack rope cannot push.'],
        ['Force balance', '∑ Tᵢ = mg', `${loads ? fixed(loads.reduce((sum, n) => sum + n, 0)) : '—'} N of support · ${fixed(weight)} N required`,
            'Tᵢ: support tension (N); m: mass (kg); g = 9.81 m/s².',
            'Taylor §1.4 relates net force to acceleration. Zero vertical acceleration requires the support forces to balance gravity.'],
        ['Moment balance', '∑ xᵢTᵢ = mgx<sub>COM</sub>', `(${fixed(weight)} N) × (${fixed(center,2)} m) = ${fixed(center * weight)} N·m required`,
            'xᵢ and xCOM: signed positions measured from the beam center (m).',
            'Taylor §3.4 relates torque to change in angular momentum. A resting beam requires zero net torque as well as zero net force.']
    ]);
    byId('results').innerHTML = loads ? `<table><thead><tr><th>Rope</th><th>k (N/m)</th><th>Tension</th></tr></thead><tbody>${loads.map((load, i) => `<tr><th>${i + 1}</th><td>${stiffness[i]}</td><td>${broken.has(i) ? 'Broken' : load < 1e-8 ? 'Slack' : fixed(load) + ' N' + (load > capacity ? ' · overload' : '')}</td></tr>`).join('')}</tbody></table>` : '';
    byId('status').textContent = !loads ? 'The remaining ropes cannot support the load in this model.'
        : loads.some(load => load > capacity) ? 'Overload detected. Apply overloads to see the failure cascade.' : 'Static support equilibrium.';
}

function showWrap() {
    const holding = readout('hold', ' N');
    const pulling = readout('pull', ' N');
    const mu = readout('mu', '', 2);
    const degrees = readout('angle', '°');
    const theta = degrees * Math.PI / 180;
    const limit = wrapLimit(Math.min(holding, pulling), mu, theta);
    const ratio = Math.max(pulling, holding) / Math.min(pulling, holding);
    const slip = Math.max(holding, pulling) > limit + 1e-9;
    const cx = 320, cy = 135, r = 73;
    const start = -Math.PI / 2 - theta / 2;
    const end = start + theta;
    const point = (angle, along = 0) => [cx + r * Math.cos(angle) - along * Math.sin(angle), cy + r * Math.sin(angle) + along * Math.cos(angle)].map(n => fixed(n)).join(' ');
    diagram.innerHTML = `<circle cx="${cx}" cy="${cy}" r="67" fill="#98704a" stroke="#deb079" stroke-width="4"/>
      <path d="M ${point(start, -80)} L ${point(start)} A ${r} ${r} 0 ${theta > Math.PI ? 1 : 0} 1 ${point(end)} L ${point(end, 80)}" stroke="${slip ? '#ff8b77' : '#ffcf7d'}" stroke-width="6" fill="none"/>
      <text x="20" y="245">Holding end: ${holding} N</text><text x="620" y="245" text-anchor="end">Pulling end: ${pulling} N</text>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle">${degrees}° wrap</text>`;
    renderEquations(byId('equations'), [
        ['Capstan inequality', 'T<sub>tight</sub> ≤ T<sub>slack</sub> e<sup>μ<sub>s</sub>θ</sup>',
            `${Math.max(holding,pulling)} N ${slip ? '>' : '≤'} (${Math.min(holding,pulling)} N) × exp((${fixed(mu,2)}) × (${fixed(theta,3)})) = ${fixed(limit)} N`,
            'Tight and slack subscripts name the higher- and lower-tension ends (N); μₛ: static friction coefficient; θ: wrap angle in radians.',
            'Taylor §1.4 gives the force-balance framework. The lab’s capstan model applies it along the curved rope: friction on each small segment is limited by the local normal force.']
    ]);
    byId('results').textContent = `Maximum tight-side tension: ${fixed(limit)} N.`;
    byId('status').textContent = slip ? `Static friction is exceeded. Slip starts toward the ${pulling > holding ? 'pulling' : 'holding'} end.` : 'Static friction can hold.';
}

if (wrap) {
    byId('title').textContent = 'Rope Wrap & Friction';
    byId('support-controls').hidden = true;
    byId('wrap-controls').hidden = false;
    byId('scope').textContent = 'The capstan equation models the threshold for slip on a fixed drum. The diagram shows the imposed wrap; motion after slip is outside this model.';
    byId('wrap-controls').oninput = showWrap;
    showWrap();
} else {
    byId('title').textContent = 'Independent Rope Loads';
    byId('scope').textContent = 'The four ropes act as vertical elastic springs. The beam uses a small-angle static model, so failure redistribution omits transient peak forces.';
    anchors.forEach((_, i) => {
        const button = document.createElement('button');
        button.textContent = `Cut rope ${i + 1}`;
        button.onclick = () => { broken.add(i); button.disabled = true; showHoist(); };
        byId('cuts').append(button);
    });
    byId('support-controls').oninput = showHoist;
    byId('reset').onclick = () => {
        broken.clear();
        for (const button of byId('cuts').children) button.disabled = false;
        showHoist();
    };
    byId('failure').onclick = () => {
        const sequence = [];
        while (true) {
            const result = supportLoads(9.81 * value('mass'), value('center'), broken);
            if (!result) break;
            const overloaded = result.loads.map((load, i) => load > value('capacity') ? i : -1).filter(i => i >= 0);
            if (!overloaded.length) break;
            sequence.push(overloaded.map(i => i + 1).join(' & '));
            for (const i of overloaded) { broken.add(i); byId('cuts').children[i].disabled = true; }
        }
        showHoist();
        if (sequence.length) byId('status').textContent += ' Failure sequence: ' + sequence.join(' → ') + '.';
    };
    showHoist();
}
byId('loading').hidden = true;
byId('lab').hidden = false;
