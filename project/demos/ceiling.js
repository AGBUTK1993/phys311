document.documentElement.classList.add('lab-ceiling');
const main = document.querySelector('main');
const bar = document.createElement('div');
bar.className = 'lab-theme';
const toggle = document.createElement('button');
toggle.type = 'button';
let stars = false;
try { stars = localStorage.getItem('burial-lab-theme') === 'stars'; } catch {}
function showTheme() {
    document.documentElement.dataset.labTheme = stars ? 'stars' : 'sandstone';
    toggle.textContent = stars ? 'Show sandstone background' : 'Show painted ceiling';
    toggle.setAttribute('aria-pressed', String(stars));
}
toggle.addEventListener('click', () => {
    stars = !stars;
    try { localStorage.setItem('burial-lab-theme', stars ? 'stars' : 'sandstone'); } catch {}
    showTheme();
});
showTheme();
bar.append(toggle);
main.prepend(bar);
const heading = main.querySelector(':scope > h1');
if (heading) {
    const panel = document.createElement('header');
    panel.className = 'lab-heading-panel';
    const introductory = [...main.children].filter(node =>
        node === heading || node.matches('p, nav, a') &&
        !node.matches('[role="status"]'));
    heading.before(panel);
    panel.append(...introductory);
}
const workbench = main.querySelector(':scope > .layout:has(#equations)');
if (workbench) workbench.classList.add('lab-workbench');


function arrangeLegacyLab(equations) {
    const scene = main.querySelector('canvas:not(#plot)');
    const simulation = scene?.closest('.panel');
    if (!simulation || !equations || simulation.contains(equations)) return;
    const layout = document.createElement('div');
    layout.className = 'lab-workbench';
    const original = simulation.parentElement;
    if (original !== main && original.classList.contains('layout')) original.before(layout);
    else simulation.before(layout);
    layout.append(simulation, equations);
    const plot = simulation.querySelector('#plot');
    if (plot) {
        const graph = document.createElement('section');
        graph.className = 'panel lab-graph-below';
        const heading = document.createElement('h2');
        heading.textContent = 'Simulation graph';
        const expand = plot.nextElementSibling?.matches('button[title*=graph]') ? plot.nextElementSibling : null;
        const following = expand ? expand.nextElementSibling : plot.nextElementSibling;
        const caption = following?.matches('p') ? following : null;
        graph.append(heading, plot);
        if (expand) graph.append(expand);
        if (caption) graph.append(caption);
        layout.after(graph);
    }
    if (original.classList.contains('layout')) {
        original.classList.remove('layout');
    }
}

if (!document.querySelector('#equations')) {
    const selector = '.equations, .lab-equations';
    const equations = document.querySelector(selector);
    if (equations) arrangeLegacyLab(equations);
    else {
        const observer = new MutationObserver(() => {
            const generated = document.querySelector(selector);
            if (generated) {
                observer.disconnect();
                arrangeLegacyLab(generated);
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }
}
