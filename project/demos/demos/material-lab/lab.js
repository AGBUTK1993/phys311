import { deformation, fracture } from './physics.js';

const id = name => document.getElementById(name);
const value = name => Number(id(name).value);
const brittle = new URLSearchParams(location.search).get('mode') === 'fracture';
const format = (n, digits = 1) => n.toFixed(digits);
let peak = 0;
id('title').textContent = brittle ? 'Fracture & Separation' : 'Elastic & Permanent Deformation';
id('energy-label').hidden = !brittle;
id('guide').textContent = brittle
    ? 'Increase the opening until the joint separates, then reduce it. The joint loses stiffness during fracture and does not heal. This is a single cohesive joint under prescribed opening.'
    : 'Pull past yield, then unload. The remaining extension at zero force is permanent. This is an idealized tension-only specimen with perfect plasticity. Changing material settings starts a new specimen.';

function equation(label, formula, value) {
    return `<div class="eq">${label}<span>${formula}</span><output>${value}</output></div>`;
}

function render() {
    const millimeters = value('motion');
    const extension = millimeters / 1000;
    const k = value('stiffness') * 1000;
    const strength = value('strength');
    const energy = value('energy');
    const model = (x, history) => brittle ? fracture(x, history, k, strength, energy) : deformation(x, history, k, strength);
    const result = model(extension, peak);
    peak = result.peak;
    id('motion-value').value = format(millimeters) + ' mm';
    id('stiffness-value').value = value('stiffness') + ' N/mm';
    id('strength-value').value = strength + ' N';
    id('energy-value').value = format(energy) + ' J';
    id('equations').innerHTML = equation('Current tensile force', brittle ? 'F = (1 − D) kδ' : 'F = k max(0, δ − δₚ)', format(result.force) + ' N') +
        (brittle ? equation('Complete separation', 'δ<sub>f</sub> = 2G / F<sub>peak</sub>', format(1000 * result.separation) + ' mm')
            + equation('Joint damage', 'D = 1 − F<sub>env</sub>(δ<sub>max</sub>) / (kδ<sub>max</sub>)', format(result.damage * 100) + '%')
            : equation('Permanent extension', 'δₚ = max(0, δ<sub>max</sub> − F<sub>y</sub>/k)', format(result.permanent * 1000) + ' mm')) +
        equation('Dissipated energy', brittle ? 'W<sub>diss</sub> = W<sub>load</sub> − U<sub>elastic</sub>' : 'W<sub>diss</sub> = F<sub>y</sub>δₚ', format(result.dissipated, 3) + ' J');

    const maxX = Number(id('motion').max) / 1000;
    const x = offset => 64 + 490 * offset / maxX;
    const y = force => 245 - 145 * force / 80;
    const points = [...new Set([0, strength / k, brittle ? result.separation : maxX, maxX])].sort((a,b) => a-b)
        .map(p => `${x(p)},${y(model(p, 0).force)}`).join(' ');
    const unloadStart = brittle ? 0 : result.permanent;
    const gap = brittle ? 6 + 60 * extension / maxX : 0;
    const specimenWidth = brittle ? 100 : 196 + millimeters;
    id('plot').innerHTML = `<rect x="${brittle ? 300 - gap / 2 - specimenWidth : 300 - specimenWidth / 2}" y="26" width="${specimenWidth}" height="29" rx="3" fill="#ba8a58"/>
        ${brittle ? `<rect x="${300 + gap / 2}" y="26" width="100" height="29" rx="3" fill="#ba8a58"/>
        <path d="M${300 - gap / 2} 40h${gap}" stroke="#f49980" stroke-width="${4 * (1 - result.damage)}"/>` : ''}
        <path d="M64 90V245H554" fill="none" stroke="#a2b8bb"/>
        <polyline points="${points}" fill="none" stroke="#e7b873" stroke-width="3"/>
        <path d="M${x(unloadStart)} 245 L${x(peak)} ${y(model(peak, peak).force)}" stroke="#96d5de" stroke-width="2" stroke-dasharray="5 4"/>
        <circle cx="${x(extension)}" cy="${y(result.force)}" r="5" fill="#fff4ba"/>
        <text x="15" y="96">N</text><text x="35" y="105">80</text><text x="44" y="250">0</text>
        <text x="64" y="266">0</text><text x="554" y="266" text-anchor="end">${format(maxX * 1000, 0)} mm</text>
        <text x="309" y="288" text-anchor="middle">Displacement</text>`;
}

function reset() {
    id('motion').max = brittle ? Math.max(60, Math.ceil(2000 * value('energy') / value('strength') + 5)) : 60;
    peak = 0;
    id('motion').value = '0';
    render();
}
id('motion').oninput = render;
for (const control of ['stiffness', 'strength', 'energy']) id(control).oninput = reset;
id('reset').onclick = reset;
reset();
id('loading').hidden = true;
id('lab').hidden = false;
