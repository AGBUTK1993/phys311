/* Equation Details — progressive enhancement for all Physics Laboratory demos.
   No physics calculations are changed. Numerical substitution is intentionally partial
   when a quantity is not exposed by the active model. */
(() => {
  'use strict';
  const MATH_NS='http://www.w3.org/1998/Math/MathML';
  const path=location.pathname;
  const key=(path.match(/\/demos\/([^/]+)\//)||[])[1]||'';
  const concepts = {
    demo01: 'Taylor §§3.3 and 10.1. The mass distribution locates the center of mass and sets the inertia that resists angular acceleration.',
    demo02: 'Taylor §3.3. Component masses weight their positions when building the center of mass of a compound body.',
    demo03: 'Taylor §§1.4 and 3.4. Force balance governs sliding, and moments about a support edge govern tipping.',
    demo04: 'Taylor §5.1. In the elastic range the stretching force is proportional to extension.',
    demo05: 'Taylor §16.1. A string’s tension and linear mass density affect how disturbances propagate.',
    demo06: 'Taylor §§3.4 and 10.2. Net torque changes rotation; the winch radius converts line tension into torque.',
    demo07: 'Taylor §§5.1–5.2. A restoring acceleration is approximately proportional to displacement near the stable equilibrium.',
    demo08: 'Taylor §§3.4 and 10.2. The moment arm determines applied torque, and moment of inertia determines angular acceleration.',
    demo09: 'Taylor §§1.4 and 3.1. A contact impulse changes momentum; the lab’s restitution parameter specifies the speed retained along the contact normal.',
    demo10: 'Taylor §1.4. Static friction can balance the applied force up to its limit; kinetic friction acts opposite the slip once motion starts.',
    demo11: 'Taylor §3.4. Gravity produces a moment about the contact edge whose sign changes when the center of mass crosses that edge.',
    demo12: 'Taylor §§1.7 and 7.2. The fixed rope length constrains the motion; tension supplies the force required along the rope.',
    demo13: 'Taylor §5.2. The oscillator supplies an analytic reference against which the numerical trajectories and their errors can be compared.',
    demo14: 'Taylor §§4.1 and 10.2. Rolling without slip couples translation to rotation, and energy can be shared between both.',
    pulleys: 'Taylor §§1.4 and 3.4. The pulley forces must satisfy translational balance and produce a torque if tensions differ.',
    'coupled-rolling': 'Taylor §§4.1 and 10.2. Rotation and translation are linked by the contact condition when the body rolls without slipping.',
    'tipping-transitions': 'Taylor §§3.4 and 10.2. As contact shifts to an edge, the moment of gravity determines the direction of angular acceleration.',
    'heavy-artifacts': 'Taylor §§1.4 and 3.4. Rope forces must balance both weight and moments for a supported load to remain at rest.'
  };
  const values={
    demo01:{m:'mass',x:'xpos',F:()=>12,M:()=>4+v('mass')},
    demo02:{M:()=>8,F:()=>12},
    demo03:{'θ':()=>v('angle')*Math.PI/180,'μ':'static',g:()=>9.81},
    demo04:{d:()=>v('diameter')/1000,L:'length',m:'mass',g:()=>9.81,A:()=>Math.PI*(v('diameter')/1000)**2/4},
    demo05:{'ρ':'density',A:()=>Math.PI*(v('diameter')/1000)**2/4,L:()=>3,N:'segments',m:'payload',g:()=>9.81},
    demo06:{R:'radius',m:'mass',g:()=>9.81,'α':null},
    demo07:{L:'length',g:()=>9.81,m:'mass','θ':()=>v('angle')*Math.PI/180},
    demo08:{m:'mass',w:'width',h:'height',F:'force','τ':()=>-v('force')*v('offset')},
    demo09:{m:'mass',g:'gravity',h:'drop',e:'restitution',v:()=>Math.sqrt(2*v('gravity')*v('drop'))},
    demo10:{m:'mass',g:()=>9.81,F:'force','μ':'muStatic',a:()=>{const m=v('mass');const F=v('force');const max=v('muStatic')*m*9.81;return m>0?(Math.abs(F)<=max?0:(F-Math.sign(F)*v('muKinetic')*m*9.81)/m):NaN;}},
    demo11:{m:'mass',g:'gravity',w:'width'},
    demo12:{m:'mass',g:()=>9.81,L:'length'},
    demo13:{'ω':'omega',A:'amplitude','Δt':'dt'},
    demo14:{m:'mass',R:'radius','ω':()=>parseDisplayed('omega'), 'ΔL':null},
    pulleys:{m:'mass',r:'radius',n:'strands','α':null,'τ':()=>parseMetric('Net torque')},
    'coupled-rolling':{m:'mass',R:'radius','ω':()=>parseMetric('Angular speed'), 'v':()=>parseMetric('Linear speed')},
    'tipping-transitions':{m:'mass',g:()=>9.81,'τ':null,'α':null},
    'heavy-artifacts':{k:'stiffness',c:'damping','T':null,'τ':null}
  };
  const descriptions={
    m:'Mass',M:'Total mass',F:'Applied force',g:'Gravitational acceleration',L:'Length',
    R:'Radius',r:'Radius or lever arm',w:'Width',h:'Height',e:'Coefficient of restitution',
    A:'Cross-sectional area',d:'Diameter',k:'Axial stiffness',c:'Damping coefficient',
    n:'Number of supporting strands',N:'Number of rope segments',I:'Moment of inertia',
    'τ':'Torque','α':'Angular acceleration','ω':'Angular frequency or velocity',
    'θ':'Angle','μ':'Coefficient of friction','ρ':'Mass density','π':'Pi (mathematical constant)',
    'Δt':'Integration timestep','ΔL':'Length change',v:'Velocity',x:'Position',
    T:'Period or tension (see equation)',E:"Young's modulus",'σ':'Stress',a:'Acceleration',
  };
  const genericUnits={m:'kg',M:'kg',F:'N',g:'m/s²',L:'m',R:'m',r:'m',w:'m',h:'m',
    e:'dimensionless',A:'m²',d:'m',k:'N/m',c:'N·s/m',n:'dimensionless',N:'dimensionless',
    I:'kg·m²','τ':'N·m','α':'rad/s²','ω':'rad/s','θ':'rad','μ':'dimensionless',
    'ρ':'kg/m³','π':'dimensionless','Δt':'s','ΔL':'m',v:'m/s',x:'m',
    E:'Pa','σ':'Pa',a:'m/s²'};
  const v=id=>Number(document.getElementById(id)?.value);
  const parseDisplayed=id=>Number.parseFloat(document.getElementById(id)?.textContent||'');
  const parseMetric=name=>{const el=[...document.querySelectorAll('.metric')].find(x=>x.textContent.includes(name));return Number.parseFloat(el?.querySelector('strong')?.textContent||'');};
  const fmt=(n)=>{if(!Number.isFinite(n))return 'N/A';if(n===0)return '0';if(Math.abs(n)>=10000||Math.abs(n)<0.0001)return n.toExponential(3);return String(Number(n.toPrecision(7)));};
  const config=values[key]||{};
  function ropeMass(){const rho=v('density'),d=v('diameter')/1000;return rho*Math.PI*d*d*3/4;}
  const known = {
    m_base: ['Uniform substrate mass','kg',()=>4],
    m_load: ['Concentrated inclusion mass','kg',()=>v('mass')],
    x_load: ['Inclusion position relative to geometric center','m',()=>v('xpos')],
    m_board: ['Carrying-board mass','kg',()=>4],
    m_jar: ['Mass of one secured jar','kg',()=>1],
    m_i: ['Mass of component i','kg',()=>null],
    x_i: ['Horizontal position of component i','m',()=>null],
    I_i: ['Moment of inertia of component i about its own COM','kg·m²',()=>null],
    d_i: ['Distance from component i to combined COM','m',()=>null],
    i: ['Component index','integer',()=>null],
    x_COM: ['Horizontal center-of-mass coordinate','m',()=>{const text=document.getElementById('com')?.textContent||'';const n=Number.parseFloat(text.replace(/[()]/g,''));return Number.isFinite(n)?n:null;}],
    I_COM: ['Total moment of inertia about center of mass','kg·m²',()=>{const el=document.getElementById('moment')||document.getElementById('inertia');return Number.parseFloat(el?.textContent||'');}],
    "r_⊥": ['Signed perpendicular lever arm from COM to force','m',()=> key==='demo01' ? -v('mass')*v('xpos')/(4+v('mass')) : key==='demo02' ? -Array.from({length:4},(_,i)=>v('jar'+i)).reduce((a,b)=>a+b,0)/8 : null],
    "r_⊥_force": ['Perpendicular lever arm','m',()=>null],
    m_rope: ['Total rope mass','kg',()=>ropeMass()],
    m_segment: ['Mass of one rope segment','kg',()=>ropeMass()/v('segments')],
    T_bottom: ['Tension at bottom of rope','N',()=>v('payload')*9.81],
    T_top: ['Tension at top of rope','N',()=> (v('payload')+ropeMass())*9.81],
    m_payload: ['Payload mass','kg',()=>v('mass')],
    I_drum: ['Rotational inertia of the drum','kg·m²',()=>.5*v('drumMass')*v('radius')**2],
    M_drum: ['Mass of the winch drum','kg',()=>v('drumMass')],
    I_eff: ['Effective rotational inertia','kg·m²',()=>.5*v('drumMass')*v('radius')**2+v('mass')*v('radius')**2],
    τ_gravity: ['Torque due to payload weight','N·m',()=>v('mass')*9.81*v('radius')],
    τ_net: ['Net torque on drum','N·m',()=>{const n=parseMetric('Net torque');return Number.isFinite(n)?n:null;}],
    F_break: ['Maximum permitted rope tension','N',()=>{const n=parseMetric('Tensile limit');return Number.isFinite(n)?n:null;}],
    σ_max: ['Material tensile strength','Pa',()=>null],
    s_remaining: ['Remaining strength fraction','dimensionless',()=>v('strength')/100],
    F_k: ['Kinetic friction magnitude','N',()=>null],
    μ_s: ['Coefficient of static friction','dimensionless',()=> v('static') || v('muStatic')],
    μ_k: ['Coefficient of kinetic friction','dimensionless',()=>v('kinetic') || v('muKinetic')],
    "F_∥": ['Force component parallel to incline','N',()=>null],
    N: ['Surface normal force OR segment count, as specified by equation','N or dimensionless',()=> key==='demo05'?v('segments'):null],
  };
  // Quantities indexed by i are families, not individual observable measurements.
  // Never turn an unknown member of a sum into a fabricated zero.
  function getValue(symbol){
    if(symbol==='π')return Math.PI;
    if(Object.hasOwn(known,symbol)){const z=known[symbol][2]();return z===null||z===undefined||!Number.isFinite(z)?null:z;}
    if(key==='demo05'&&symbol==='m_rope')return ropeMass();
    if(key==='demo05'&&symbol==='m_segment')return ropeMass()/v('segments');
    if(key==='demo05'&&symbol==='T_bottom')return v('payload')*9.81;
    if(key==='demo05'&&symbol==='T_top')return (v('payload')+ropeMass())*9.81;
    if(key==='demo05'&&symbol==='m')return v('payload');
    if(key==='demo05'&&symbol==='L')return 3;
    if(!Object.hasOwn(config,symbol))return null;
    const src=config[symbol];if(src===null)return null;
    const number=typeof src==='function'?src():(document.getElementById(src)?v(src):null);
    return number!==null&&Number.isFinite(number)?number:null;
  }
  function sliderFor(symbol){const src=config[symbol];return typeof src==='string'?document.getElementById(src):null;}
  function getSubscript(node){
    if(node.localName!=='msub')return null;
    const base=node.firstElementChild,sub=base?.nextElementSibling;
    if(!base||!sub)return null;
    const b=base.textContent.trim(),s=sub.textContent.trim();
    return b&&s?b+'_'+s:null;
  }
  function readSymbols(math){
    const result=[];const seen=new Set();
    const add=s=>{if(s&&!seen.has(s)){seen.add(s);result.push(s);}};
    // A subscripted quantity is one variable, not two independent symbols.
    const skip=new Set(['sin','cos','tan','max','min','exp','log','eff','COM','pulley','payload','drum']);
    for(const node of math.querySelectorAll('mi')){
      if(node.closest('msub')&&node.closest('msub').querySelector(':scope > mi')!==null){
        const sub=node.closest('msub');
        if(sub.firstElementChild===node)add(getSubscript(sub));
        continue;
      }
      const s=node.textContent.trim();if(!skip.has(s))add(s);
    }
    return result;
  }
  function nameFor(symbol,card){
    const special={
      'm_rope':['Rope mass','kg'],'m_segment':['Mass of one rope segment','kg'],
      'T_bottom':['Tension at the lower end','N'],'T_top':['Tension at the upper end','N'],
      'm_payload':['Payload mass','kg'],'I_eff':['Effective moment of inertia','kg·m²'],
      'I_pulley':['Pulley moment of inertia','kg·m²'],
      'x_COM':['Center-of-mass coordinate','m'],'x_pivot':['Pivot coordinate','m'],
      'τ_net':['Net torque','N·m'],'F_T':['Rope tension','N'],
      'μ_s':['Static friction coefficient','dimensionless'],
      'μ_k':['Kinetic friction coefficient','dimensionless'],
    };
    if(symbol==='π')return ['Pi (mathematical constant)','dimensionless'];
    if(Object.hasOwn(known,symbol))return known[symbol].slice(0,2);
    if(special[symbol])return special[symbol];
    const input=sliderFor(symbol);
    if(input){
      const label=document.querySelector(`label[for="${CSS.escape(input.id)}"]`)||input.closest('label');
      if(label){const copy=label.cloneNode(true);copy.querySelectorAll('input,strong,output,span').forEach(x=>x.remove());
        const txt=copy.textContent.trim().replace(/\s+/g,' ');
        if(txt)return [txt,genericUnits[symbol]||'see source control'];
      }
    }
    if(symbol==='T'){
      const content=(card?.textContent||'').toLowerCase();
      return content.includes('period')?['Oscillation period','s']:['Tension','N'];
    }
    // A subscript identifies which part of the physical system a symbol belongs to.
    if(symbol.includes('_')){
      const [base,...sub]=symbol.split('_');const suffix=sub.join('_').replace(/([a-z])([A-Z])/g,'$1 $2');
      const main=descriptions[base]||({F:'Force',I:'Moment of inertia',T:'Tension',x:'Position',m:'Mass',v:'Velocity',r:'Lever arm',τ:'Torque',μ:'Friction coefficient'}[base])||'Physical quantity';
      return [`${main} — ${suffix.replaceAll('_',' ')} component`,genericUnits[base]||'see equation'];
    }
    return [descriptions[symbol]||'Symbol defined by this model',genericUnits[symbol]||'see equation'];
  }
  function nodeSymbol(node){
    if(node.localName==='msub')return getSubscript(node);
    if(node.localName==='mi'){
      if(node.closest('msub'))return null;
      return node.textContent.trim();
    }
    return null;
  }
  function replaceMath(original){
    const clone=original.cloneNode(true);
    // Only replace RHS quantities. Make a parenthesized number to preserve
    // operator precedence, e.g., -(3.14) and (2)^2.
    const rows=[...clone.querySelectorAll('mrow')];
    const top=clone.querySelector(':scope > mrow')||clone;
    let rhs=false;
    function visit(parent){
      for(const node of [...parent.children]){
        if(node.localName==='mo'&&['=','≈','≃','≥','≤'].includes(node.textContent.trim())){rhs=true;continue;}
        if(!rhs){if(node.children.length)visit(node);continue;}
        const symbol=nodeSymbol(node);
        if(symbol&&!['sin','cos','tan','max','min'].includes(symbol)){
          const val=getValue(symbol);
          if(val!==null){
            const group=document.createElementNS(MATH_NS,'mrow');
            for(const [tag,text] of [['mo','('],['mn',fmt(val)],['mo',')']]){
              const child=document.createElementNS(MATH_NS,tag);child.textContent=text;group.append(child);
            }
            node.replaceWith(group);continue;
          }
        }
        if(node.children.length)visit(node);
      }
    }
    visit(top);
    return clone;
  }
  function mount(){
    const host=document.querySelector('.equations,.lab-equations');if(!host)return;
    if(!host.querySelector('math'))return;
    if(host.dataset.detailsMounted==='true')return;
    host.dataset.detailsMounted='true';
    const toolbar=document.createElement('div');toolbar.className='eqd-toolbar';
    const heading=document.createElement('strong');heading.textContent='Equation display';
    const chooser=document.createElement('div');chooser.className='eqd-switch';
    chooser.setAttribute('role','group');chooser.setAttribute('aria-label','Equation display mode');
    const symbolic=document.createElement('button');symbolic.type='button';symbolic.textContent='Symbols';symbolic.setAttribute('aria-pressed','true');
    const numeric=document.createElement('button');numeric.type='button';numeric.textContent='Numerical values';numeric.setAttribute('aria-pressed','false');
    chooser.append(symbolic,numeric);toolbar.append(heading,chooser);
    const subtitle=document.createElement('p');subtitle.className='eqd-note';subtitle.textContent='Choose how to display the equations. Expand any card for variable meanings, current values and linked controls.';
    const title=host.querySelector('h2');if(title)title.insertAdjacentElement('afterend',toolbar);else host.prepend(toolbar);
    toolbar.insertAdjacentElement('afterend',subtitle);
    let mode='symbols';let cards=[];
    const expanded=new Map();
    function scanCards(){
      cards=[];
      for (const group of host.querySelectorAll('.eq')) {
        if (group.closest('.explorer-equation')) continue;
        const formulas = [...group.querySelectorAll('math')].filter(math => !math.closest('details'));
        if (formulas.length < 2) continue;
        for (const formula of formulas) {
          const card = document.createElement('div');
          card.className = 'eq';
          formula.setAttribute('display', 'block');
          card.append(formula);
          group.before(card);
        }
        group.classList.replace('eq', 'eq-shared-values');
      }
      [...host.querySelectorAll('.eq,.lab-eq')].forEach((card,index)=>{
        if(card.closest('.explorer-equation'))return;
        const mathNodes=[...card.querySelectorAll('math')];if(!mathNodes.length)return;
        let detail=card.querySelector(':scope > .eqd-details');
        if(!detail){
          detail=document.createElement('details');detail.className='eqd-details';
          const summary=document.createElement('summary');summary.textContent='Variables and units';detail.append(summary);
          const list=document.createElement('div');list.className='eqd-vars';
          const sym=[...new Set(mathNodes.flatMap(readSymbols))];
          for(const symbol of sym){
            const row=document.createElement('div');row.className='eqd-var';
            const explain=document.createElement('span');const bold=document.createElement('b');
            // Keep actual subscripts as subscripts (e.g. m_base -> m with base below).
            // Never render them as literal parenthesized text.
            if(symbol.includes('_')){
              const [base, ...rest]=symbol.split('_');
              const sub=rest.join('_');
              const math=document.createElementNS(MATH_NS,'math');
              const msub=document.createElementNS(MATH_NS,'msub');
              const baseNode=document.createElementNS(MATH_NS,'mi');baseNode.textContent=base;
              const subNode=document.createElementNS(MATH_NS,sub.length===1?'mi':'mtext');subNode.textContent=sub;
              msub.append(baseNode,subNode);math.append(msub);bold.append(math);
            } else bold.textContent=symbol;
            const [description,unit]=nameFor(symbol,card);
            explain.append(bold,document.createTextNode(' — '+description));
            const sub=document.createElement('div');sub.className='eqd-input';
            const output=document.createElement('output');output.className='eqd-value';sub.append(output);
            const input=sliderFor(symbol);
            if(input?.type==='range'){
              const slider=document.createElement('input');slider.type='range';
              slider.min=input.min;slider.max=input.max;slider.step=input.step;slider.value=input.value;
              slider.setAttribute('aria-label',description);
              slider.addEventListener('pointerdown',e=>e.stopPropagation());
              slider.addEventListener('click',e=>e.stopPropagation());
              slider.addEventListener('input',()=>{
                // The original simulation input is always the source of truth.
                input.value=slider.value;input.dispatchEvent(new Event('input',{bubbles:true}));
              });
              sub.append(slider);row._mirror=slider;row._original=input;
            }
            row._symbol=symbol;row._unit=unit;row._output=output;
            row.append(explain,sub);list.append(row);
          }
          if(!sym.length){const empty=document.createElement('p');empty.textContent='No separately adjustable symbols in this expression.';list.append(empty);}
          detail.append(list);card.append(detail);
        }
        detail.open=expanded.get(index)??detail.open;
        detail.addEventListener('toggle',()=>{if(detail.isConnected)expanded.set(index,detail.open);});
        if (concepts[key] && !card.querySelector('.eqd-concept')) {
          const concept = document.createElement('details');
          concept.className = 'eqd-concept';
          const label = document.createElement('summary');
          label.textContent = '? Concept';
          const explanation = document.createElement('p');
          explanation.textContent = concepts[key];
          concept.append(label, explanation);
          card.append(concept);
        }
        cards.push({index,card,detail,original:mathNodes.map(n=>n.cloneNode(true))});
      });
      update(true);
    }
    function update(formulas=false){
      for(const c of cards){
        if(!c.card.isConnected)continue;
        for(const row of c.detail.querySelectorAll('.eqd-var')){
          const n=getValue(row._symbol);row._output.textContent=(n===null?(row._symbol.endsWith('_i')||row._symbol==='i'?'N/A (varies by component)':'N/A'):fmt(n))+(row._unit?' '+row._unit:'');
          if(row._mirror&&row._original)row._mirror.value=row._original.value;
        }
        if(formulas){
          // Limit substitutions to the math nodes that existed BEFORE the details
          // panel was attached. No DOM writes inside the <details> region.
          const current=[...c.card.querySelectorAll('math')].slice(0,c.original.length);
          current.forEach((node,i)=>node.replaceWith(mode==='symbols'?c.original[i].cloneNode(true):replaceMath(c.original[i])));
        }
      }
    }
    const generated=host.querySelector('.lab-formulas');
    if(generated){
      new MutationObserver(records=>{
        if(records.some(r=>r.target===generated)){
          // Preserve which card the user expanded when older demos rebuild all cards.
          scanCards();
        }
      }).observe(generated,{childList:true});
    }
    symbolic.addEventListener('click',()=>{mode='symbols';symbolic.setAttribute('aria-pressed','true');numeric.setAttribute('aria-pressed','false');update(true);});
    numeric.addEventListener('click',()=>{mode='numeric';symbolic.setAttribute('aria-pressed','false');numeric.setAttribute('aria-pressed','true');update(true);});
    document.addEventListener('input',()=>{update(mode==='numeric');});
    document.addEventListener('change',()=>{update(mode==='numeric');});
    // Readouts may change during continuous playback without slider events.
    setInterval(()=>update(mode==='numeric'),850);
    scanCards();
  }
  // Generated equations in G01–G06 are initialized by a module after DOM ready.
  let attempts=0;const start=()=>{mount();if(!document.querySelector('.equations[data-details-mounted="true"],.lab-equations[data-details-mounted="true"]')&&attempts++<80)setTimeout(start,120);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
