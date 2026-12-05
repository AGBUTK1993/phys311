// Educational equation panels for G01–G06. Native MathML works offline in modern Chrome.
// These read live control values; they do not modify the physics solvers.
const ns='http://www.w3.org/1998/Math/MathML';
const t=(tag,value)=>`<${tag}>${value}</${tag}>`;
const mi=x=>t('mi',x),mn=x=>t('mn',x),mo=x=>t('mo',x);
const sub=(a,b)=>`<msub>${mi(a)}${mi(b)}</msub>`;
const sup=(a,b)=>`<msup>${mi(a)}${mn(b)}</msup>`;
const frac=(a,b)=>`<mfrac>${a}${b}</mfrac>`;
const root=(a)=>`<msqrt>${a}</msqrt>`;
const math=expression=>`<math xmlns="${ns}" display="block"><mrow>${expression}</mrow></math>`;
const get=(id,fallback=0)=>{const el=document.getElementById(id);return el?Number(el.value):fallback};
const f=(n,d=3)=>Number.isFinite(n)?n.toFixed(d):'—';
const eq=(label,expression,result,description)=>({label,expression:math(expression),result,description});
const sum=(s)=>s.reduce((a,b)=>a+b,0);
const equations={
'01':()=>{const m=get('mass',2),x=get('xpos',.8),M=4+m,c=m*x/M;const I0=4*(2**2+1**2)/12;const I=I0+4*c*c+m*(x-c)**2;const tau=-12*c;return [
 eq('Total artifact mass',`${mi('M')}${mo('=')}${sub('m','base')}${mo('+')}${sub('m','load')}`,`${f(M,2)} kg`,'Base mass and concentrated inclusion mass.'),
 eq('Center of mass',`${sub('x','COM')}${mo('=')}${frac(`${sub('m','load')}${sub('x','load')}` ,`${sub('m','base')}${mo('+')}${sub('m','load')}`)}`,`${f(c)} m`,'Measured from the geometric center. Update the position and mass sliders.'),
 eq('Moment of inertia',`${sub('I','COM')}${mo('=')}${mo('∑')}${mo('(')}${sub('I','i')}${mo('+')}${sub('m','i')}${sup('d','2')}${mo(')')}`,`${f(I)} kg·m²`,'Parallel-axis theorem with a point-like inclusion.'),
 eq('Applied torque',`${mi('τ')}${mo('=')}${sub('r','⊥')}${mi('F')}`,`${f(tau)} N·m`,'Signed torque for the 12 N upward force at the geometric center.')];},
'02':()=>{const jars=[0,1,2,3].map(i=>document.getElementById(`jar${i}`));if(jars.some(el=>!el))return [];const xs=jars.map(el=>Number(el.value));const c=sum(xs)/8;const Iboard=4*(2.4**2+.28**2)/12;const yCom=.09;const I=Iboard+4*(c*c+yCom*yCom)+sum(xs.map(x=>(.5*.12**2)+(x-c)**2+(.18-yCom)**2));return [
 eq('Combined mass',`${mi('M')}${mo('=')}${sub('m','board')}${mo('+')}${mo('∑')}${sub('m','jar')}`,`${f(8,1)} kg`,'Four 1 kg jars, each rigidly fixed to a 4 kg board.'),
 eq('Combined center of mass',`${sub('x','COM')}${mo('=')}${frac(`${mo('∑')}${sub('m','i')}${sub('x','i')}`,`${mi('M')}`)}`,`${f(c)} m`,'The four jar sliders alter the combined mass distribution.'),
 eq('Composite moment of inertia',`${sub('I','COM')}${mo('=')}${mo('∑')}${mo('(')}${sub('I','i')}${mo('+')}${sub('m','i')}${sup('d','2')}${mo(')')}`,`${f(I)} kg·m²`,'Includes each disk’s intrinsic inertia and its displacement from the combined COM.'),
 eq('Applied torque',`${mi('τ')}${mo('=')}${sub('r','⊥')}${mi('F')}`,`${f(-12*c)} N·m`,'12 N upward at the geometric center of the board.')];},
'03':()=>{const deg=get('angle',0),muS=get('static',.5),muK=get('kinetic',.35),rad=deg*Math.PI/180;return [
 eq('Down-slope gravity',`${sub('F','∥')}${mo('=')}${mi('m')}${mi('g')}${mi('sin')}${mi('θ')}`,`${f(9.81*Math.sin(rad))} N per kg`,'Signed force per kilogram along the inclined board.'),
 eq('Surface normal',`${mi('N')}${mo('=')}${mi('m')}${mi('g')}${mi('cos')}${mi('θ')}`,`${f(9.81*Math.cos(rad))} N per kg`,'Normal force per kilogram; the board angle is imposed.'),
 eq('Static-friction threshold',`${sub('μ','s')}${mo('≥')}${mo('|')}${mi('tan')}${mi('θ')}${mo('|')}`,`${f(muS)} vs ${f(Math.tan(Math.abs(rad)))} required`,muS+1e-9>=Math.tan(Math.abs(rad))?'Static equilibrium is possible.':'Cargo begins sliding from rest in this constrained model.'),
 eq('Kinetic friction',`${sub('F','k')}${mo('=')}${sub('μ','k')}${mi('N')}`,`${f(muK*9.81*Math.cos(rad))} N per kg`,'Acts opposite the direction of slip.')];},
'04':()=>{const d=get('diameter',4)/1000,L=get('length',3.5),mass=get('mass',13),strength=get('strength',100)/100,A=Math.PI*d*d/4;const material=document.getElementById('material')?.value||'flax';return [
 eq('Rope cross-sectional area',`${mi('A')}${mo('=')}${frac(`${mi('π')}${sup('d','2')}`,`${mn('4')}`)}`,`${f(A*1e6)} mm²`,'Doubling rope diameter multiplies its cross-sectional area by four.'),
 eq('Axial spring stiffness',`${mi('k')}${mo('=')}${frac(`${mi('E')}${mi('A')}`,`${mi('L')}`)}`,`A/L = ${f(A/L,7)} m`,'Young’s modulus E comes from the illustrative material preset.'),
 eq('Tensile-force limit',`${sub('F','break')}${mo('=')}${sub('σ','max')}${mi('A')}${sub('s','remaining')}`,`${f(strength*100,0)}% strength remaining`,'Actual threshold also depends on the selected material’s tensile strength.'),
 eq('Static rope extension',`${mi('Δ')}${mi('L')}${mo('=')}${frac(`${mi('m')}${mi('g')}`,`${mi('k')}`)}`,`Payload weight: ${f(mass*9.81,2)} N`,'The demo’s parameter readouts show the solver-derived extension.')];},
'05':()=>{const d=get('diameter',6)/1000,rho=get('density',900),N=get('segments',8),payload=get('payload',4),L=3,m=rho*Math.PI*d*d*L/4;return [
 eq('Rope mass',`${sub('m','rope')}${mo('=')}${mi('ρ')}${mi('A')}${mi('L')}`,`${f(m,4)} kg`,'Total rope mass for the 3 m vertical test rope.'),
 eq('Segment mass',`${sub('m','segment')}${mo('=')}${frac(`${sub('m','rope')}`,`${mi('N')}`)}`,`${f(m/N,5)} kg per segment`,'Each segment carries inertia in the numerical model.'),
 eq('Static bottom tension',`${sub('T','bottom')}${mo('≈')}${mi('m')}${mi('g')}`,`${f(payload*9.81,3)} N`,'Approximate static load at the bottom, ignoring the half-segment detail.'),
 eq('Tension gradient',`${sub('T','top')}${mo('−')}${sub('T','bottom')}${mo('≈')}${sub('m','rope')}${mi('g')}`,`${f(m*9.81,4)} N`,'Upper segments must support rope weight as well as the payload.')];},
'06':()=>{const r=get('radius',.2),md=get('drumMass',8),m=get('mass',20),stall=get('torque',35),command=get('command',1),I=.5*md*r*r,eff=I+m*r*r,gravity=m*9.81*r;return [
 eq('Drum moment of inertia',`${sub('I','drum')}${mo('=')}${frac(`${mn('1')}`,`${mn('2')}`)}${sub('M','drum')}${sup('R','2')}`,`${f(I)} kg·m²`,'Solid-drum approximation.'),
 eq('Effective rotational inertia',`${sub('I','eff')}${mo('=')}${sub('I','drum')}${mo('+')}${sub('m','payload')}${sup('R','2')}`,`${f(eff)} kg·m²`,'Reflects the translating payload into the drum’s rotation.'),
 eq('Gravity torque',`${sub('τ','gravity')}${mo('=')}${mi('m')}${mi('g')}${mi('R')}`,`${f(gravity)} N·m`,'Torque the winch must counter to lift the payload.'),
 eq('Angular acceleration',`${mi('α')}${mo('=')}${frac(`${sub('τ','net')}`,`${sub('I','eff')}`)}`,`Command × stall torque = ${f(command*stall)} N·m`,'Net torque also includes speed-dependent motor torque and bearing friction.')];}
};
const demoId=document.querySelector('script[data-demo]')?.dataset.demo||document.body.dataset.demo;
if(demoId){
  const id=String(demoId).padStart(2,'0');
  const layout=document.querySelector('.layout');
  const host=document.createElement('section');host.className='lab-equations lab-equations-wide';
  host.innerHTML='<h2>Interactive physics equations</h2><p class="lab-equations-intro">These equations update with the parameters above. Change a slider, then compare the calculated quantities with the simulated motion. They explain the model; they do not replace its numerical solver.</p><div class="lab-formulas" aria-live="polite"></div>';
  (layout||document.querySelector('main')||document.body).insertAdjacentElement('afterend',host);
  const container=host.querySelector('.lab-formulas');
  const cards=new Map();
  const refresh=()=>{
    const active=new Set();
    for(const {label,expression,result,description} of equations[id]?.()||[]){
      active.add(label);
      let entry=cards.get(label);
      if(!entry){
        const card=document.createElement('article');card.className='lab-eq';
        const heading=document.createElement('h3');heading.textContent=label;
        const formula=document.createElement('div');formula.className='lab-eq-math';
        const parsed=new DOMParser().parseFromString(expression,'application/xml');
        const node=parsed.documentElement;
        if(node.nodeName==='parsererror')formula.textContent='Equation unavailable';
        else formula.append(document.importNode(node,true));
        const value=document.createElement('strong');value.className='lab-eq-value';
        const detail=document.createElement('p');
        card.append(heading,formula,value,detail);
        entry={card,value,detail};
        cards.set(label,entry);
        container.append(card);
      }
      if(entry.value.textContent!==result)entry.value.textContent=result;
      if(entry.detail.textContent!==description)entry.detail.textContent=description;
    }
    for(const [label,entry] of cards){
      if(active.has(label))continue;
      entry.card.remove();
      cards.delete(label);
    }
  };
  // Delegation also covers the jar controls that G02 creates on load.
  document.addEventListener('input',e=>{if(e.target?.matches?.('input[type="range"]'))refresh()});
  document.addEventListener('change',e=>{if(e.target?.matches?.('select'))refresh()});
  document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>queueMicrotask(refresh)));
  refresh();
}
