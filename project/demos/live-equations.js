export function renderEquations(target, equations) {
    if (!target.querySelector('.formula-card')) {
        target.innerHTML = `<label class="formula-mode">Equation display
            <select><option value="symbolic">Symbolic</option><option value="numeric">Numeric</option></select>
            </label><div class="formula-list"></div>`;
    }
    const list = target.querySelector('.formula-list');
    if (list.children.length !== equations.length || list.dataset.labels !== equations.map(x => x[0]).join('|')) {
        list.dataset.labels = equations.map(x => x[0]).join('|');
        list.innerHTML = equations.map(([label, symbolic, numeric, variables, help]) => `
            <article class="formula-card">
                <h3>${label}</h3><div class="formula-symbolic">${symbolic}</div><div class="formula-numeric"></div>
                <details><summary>Variables & constants</summary><ul>${variables.split(";").map(item => `<li>${item.trim()}</li>`).join("")}</ul></details>
                <details><summary aria-label="Explain ${label}">? <span>Concept</span></summary><p>${help}</p></details>
            </article>`).join('');
    }
    equations.forEach((equation, index) => {
        const numeric = list.children[index].querySelector('.formula-numeric');
        if (numeric.dataset.value !== equation[2]) {
            numeric.innerHTML = equation[2];
            numeric.dataset.value = equation[2];
        }
    });
}
