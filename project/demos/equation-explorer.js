/* Equation Explorer: linked readouts for G07–G10. No changes to physics solvers. */
(()=>{
'use strict';
const kind=document.body.dataset.kind;
const eqPanel=document.querySelector('.equations');
if(!eqPanel)return;
const $=id=>document.getElementById(id);
const number=(n, digits=3)=>Number.isFinite(n)?Number(n.toFixed(digits)).toLocaleString(undefined,{maximumFractionDigits:digits}):'—';
const definitions={
 'pulleys':[
  {title:'Effective rotational inertia',vars:[
   ['Iₑff','Effective inertia seen at the drum','kg·m²',()=>{const m=v('mass'),r=v('radius'),n=v('strands');return .5*v('pulleyMass')*r*r+m*(r/n)**2;}],
   ['Iₚ','Pulley moment of inertia (solid disk)','kg·m²',()=>.5*v('pulleyMass')*v('radius')**2],
   ['m','Suspended payload mass','kg','mass'],['r','Drum radius','m','radius'],['n','Number of load-supporting rope sections','', 'strands'],
   ['½','Uniform solid-disk inertia coefficient','',()=>.5]]},
  {title:'Torque and angular acceleration',vars:[
   ['τ','Net torque about the drum axis','N·m',()=>metric('Net torque')],
   ['Iₑff','Effective rotational inertia','kg·m²',()=>.5*v('pulleyMass')*v('radius')**2+v('mass')*(v('radius')/v('strands'))**2],
   ['α','Angular acceleration (net torque / inertia)','rad/s²',()=>{const q=metric('Net torque'),I=.5*v('pulleyMass')*v('radius')**2+v('mass')*(v('radius')/v('strands'))**2;return Number.isFinite(q)&&I>0?q/I:NaN;}],
   ['g','Gravitational acceleration (model constant)','m/s²',()=>9.81],
   ['τg','Gravity resistance torque, mgr/n','N·m',()=>v('mass')*9.81*v('radius')/v('strands')],
   ['τmotor','Motor stall torque command','N·m','motorTorque']]}],
 'coupled-rolling':[
  {title:'Slip at the contact point',vars:[
   ['vcontact','Contact point velocity relative to ground','m/s',()=>metric('Contact slip')],
   ['vₓ','Horizontal disk center velocity','m/s',()=>metric('Linear speed')],
   ['R','Disk radius','m','radius'],
   ['ω','Signed angular velocity','rad/s',()=>metric('Angular speed')],
   ['μs','Static friction coefficient','', 'muStatic'],['μk','Kinetic friction coefficient','', 'muKinetic']]},
  {title:'Moment of inertia of a solid disk',vars:[
   ['I','Rotational inertia about disk center','kg·m²',()=>.5*v('mass')*v('radius')**2],
   ['m','Disk mass','kg','mass'],['R','Disk radius','m','radius'],['½','Solid-disk geometry factor','',()=>.5],
   ['F','Applied horizontal force','N','force']]}],
 'tipping-transitions':[
  {title:'Gravitational tipping torque',vars:[
   ['τ','Gravitational torque about the support pivot','N·m',()=>NaN],
   ['m','Artifact mass','kg','mass'],['g','Gravitational acceleration (model constant)','m/s²',()=>9.81],
   ['xCOM','Horizontal location of center of mass at setup','m','offset'],
   ['xpivot','Edge location of the support (simplified setup)','m',()=>Math.sign(v('offset')||1)*v('support')/2],
   ['w','Artifact width','m','width'],['s','Pedestal support width','m','support']]},
  {title:'Angular acceleration about the pivot',vars:[
   ['α','Angular acceleration, governed by torque and pivot inertia','rad/s²',()=>NaN],
   ['τ','Instantaneous gravitational torque','N·m',()=>NaN],
   ['Ipivot','Artifact inertia about the active contact pivot','kg·m²',()=>NaN],
   ['θrelease','Angle at which the solver changes to free flight','rad','releaseAngle'],
   ['h','Artifact height','m','height']]}],
 'heavy-artifacts':[
  {title:'Tension-only viscoelastic ropes',vars:[
   ['T','Rope tensile force (each attachment separately)','N',()=>NaN],
   ['k','Axial stiffness per rope','N/m','stiffness'],
   ['ΔL','Rope extension beyond its natural length','m',()=>NaN],
   ['c','Viscous damping coefficient','N·s/m','damping'],
   ['ΔL̇','Rate of rope extension','m/s',()=>NaN],
   ['L₀','Rope natural length','m','restLength'],
   ['Tmax','Breaking-force threshold for each rope','N','strength']]},
  {title:'Torque from the two attachments',vars:[
   ['τ','Total torque about the artifact center of mass','N·m',()=>NaN],
   ['rL, rR','Attachment position vectors relative to COM','m',()=>NaN],
   ['FL, FR','Forces from left and right ropes','N',()=>NaN],
   ['TL','Current left-rope tension','N',()=>metric('Left tension')],
   ['TR','Current right-rope tension','N',()=>metric('Right tension')],
   ['m','Artifact mass','kg','mass'],
   ['g','Gravitational acceleration (model constant)','m/s²',()=>9.81],
   ['hL','Left anchor height','m','leftHeight'],['hR','Right anchor height','m','rightHeight']]}]
};
const v=id=>Number($(id)?.value);
function metric(name){const card=[...document.querySelectorAll('#numbers .metric')].find(x=>x.querySelector('small')?.textContent.trim()===name);const raw=card?.querySelector('strong')?.textContent??'';return Number.parseFloat(raw.replace(/,/g,''));}
const specs=definitions[kind];if(!specs)return;
const parent=eqPanel.querySelector('.eq-grid');if(!parent)return;
const maths=[...parent.querySelectorAll('math')];if(!maths.length)return;
// Retain original live summary node; split equations into readable individual panels.
parent.classList.add('explorer-grid');
const cards=[];
specs.forEach((spec,i)=>{
 const card=document.createElement('section');card.className='explorer-equation';
 const title=document.createElement('h3');title.textContent=spec.title;card.append(title);
 if(maths[i]){maths[i].classList.add('explorer-math');card.append(maths[i]);}
 const help=document.createElement('p');help.className='explorer-hint';help.textContent='Values are live. Adjustable variables reuse the sliders beside the simulation.';card.append(help);
 const table=document.createElement('div');table.className='explorer-variables';
 for(const [symbol,meaning,unit,source] of spec.vars){
  const item=document.createElement('div');item.className='explorer-variable';
  const info=document.createElement('div');info.className='explorer-info';
  const name=document.createElement('strong');name.textContent=symbol;const desc=document.createElement('span');desc.textContent=meaning;
  info.append(name,desc);
  const value=document.createElement('output');value.className='explorer-value';
  const active=document.createElement('div');active.className='explorer-active';active.append(value);
  if(typeof source==='string'){
   const original=$(source);
   if(original?.type==='range'){
    const slider=document.createElement('input');slider.type='range';slider.min=original.min;slider.max=original.max;slider.step=original.step;slider.value=original.value;slider.setAttribute('aria-label',meaning);
    slider.addEventListener('input',()=>{original.value=slider.value;original.dispatchEvent(new Event('input',{bubbles:true}));update();});
    active.append(slider);item.dataset.source=source;item._mirror=slider;
   }
  }
  item.append(info,active);table.append(item);
  item._value=value;item._source=source;item._unit=unit;
 }
 card.append(table);parent.append(card);cards.push({card,table});
});
// Preserve the original dynamically populated numerical summary, but display it as a distinct footer.
const old=parent.querySelector('.eq');if(old){old.classList.add('explorer-summary');parent.append(old);}
const note=document.createElement('p');note.className='explorer-footnote';note.textContent='A dash means the solver does not expose that instantaneous quantity in this demonstration. It is not an independently adjustable constant.';eqPanel.append(note);
function update(){for(const {table} of cards){for(const item of table.children){const src=item._source;let q=typeof src==='string'?v(src):src();item._value.textContent=Number.isFinite(q)?number(q)+(item._unit?' '+item._unit:''):'—';if(item._mirror&&$(src))item._mirror.value=$(src).value;}}}
for(const el of document.querySelectorAll('aside input[type="range"]'))el.addEventListener('input',update);
// Readouts depend on simulation; modest refresh cadence avoids a MutationObserver loop.
setInterval(update,200);update();
})();