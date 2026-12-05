import {beginJarEdgeRelease} from '../engine/jar-edge-release.js';
import {runJarEdgeReleaseChecks} from './jar-edge-release-tests.js';
import {createIntegratedRig,stepIntegratedRig,integratedSnapshot,INTEGRATED_DT} from '../engine/integrated-rig.js';
import {runIntegrationChecks} from './integration-tests.js';
import {runLiftingCouplingChecks} from './lifting-coupling-tests.js';
import {runCargoCouplingChecks} from './cargo-coupling-tests.js';
import {evaluateDelivery,makeAcceptedAttempt,saveDelivery,loadDelivery} from './chamber-progress.js';
import {runChamberProgressChecks} from './chamber-progress-tests.js';
const $=id=>document.getElementById(id);
const canvas=$('scene'),ctx=canvas.getContext('2d');
let state,acc=0,last=0,pressed=0,landedDuration=0,deliveryRecorded=false;
const scale=157,X=x=>canvas.width/2+x*scale,Y=y=>canvas.height-43-y*scale;
function parameters(){return {material:$('material').value,strengthFactor:Number($('strength').value)/100,leftWear:Number($('leftWear').value)/100,looseCargo:$('loose').checked,muStatic:Number($('mu').value),muKinetic:Math.min(.38,Number($('mu').value)*.65),ropeDynamics:$('ropeDynamics').value,cargoDynamics:$('cargoDynamics').value,naturalJarRelease:$('naturalJarRelease').checked,jarRestitution:Number($('jarRestitution').value)}}
function reset(){if($('cargoDynamics').value==='coupled'){$('loose').checked=true;$('loose').disabled=true}else $('loose').disabled=false;state=createIntegratedRig(parameters());pressed=0;acc=0;landedDuration=0;deliveryRecorded=false;state.paused=true;$('state').textContent='Ready · trial reset';$('toggle').textContent='▶ Start / resume';$('strengthValue').textContent=$('strength').value+'%';$('leftWearValue').textContent=$('leftWear').value+'%';$('muValue').textContent=Number($('mu').value).toFixed(2);$('delivery-record').textContent='';refreshBest();render()}
function drawEdgeJar(shot) {
 if (!shot) return;
 ctx.save();
 ctx.translate(X(shot.x),Y(shot.y));
 ctx.rotate(shot.angle);
 const r=shot.radius*scale;
 ctx.fillStyle='#c99eaa';ctx.strokeStyle='#f0d6a1';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();ctx.stroke();
 // The stripe makes rotation visible without changing the disk contact shape.
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r*.8);ctx.stroke();
 ctx.restore();
}
function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#09272b';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.strokeStyle='#1c3c42';ctx.lineWidth=1;for(let x=0;x<canvas.width;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke()}for(let y=0;y<canvas.height;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke()}
 const s=state,b=s.body,p=s.pedestal;ctx.fillStyle='#715c48';ctx.fillRect(X(p.xMin),Y(p.topY),p.width*scale,p.height*scale);ctx.fillStyle='#bfa987';ctx.fillRect(X(p.xMin),Y(p.topY)-5,p.width*scale,5);
 // Motor pulley, drum and rail
 const gy=Y(s.railY);ctx.strokeStyle='#9a9d8c';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(X(-1.1),gy);ctx.lineTo(X(1.1),gy);ctx.stroke();ctx.fillStyle='#b38c5d';ctx.beginPath();ctx.arc(X(0),gy,23,0,2*Math.PI);ctx.fill();const a=s.winch.theta;ctx.strokeStyle='#fbe4a8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(X(0),gy);ctx.lineTo(X(0)+21*Math.cos(a),gy-21*Math.sin(a));ctx.stroke();
 for(let i=0;i<2;i++){const side=i===0?-1:1,design=s.cargoDynamics==='coupled'?{x:side*.85,y:.21}:{x:side*.85-s.load.com.x,y:.21-s.load.com.y};const pt=b.localPointToWorld(design);const rope=s.ropes[i];ctx.strokeStyle=rope.broken?'#f7786c':s.tensions[i]>rope.breakingStrength*.8?'#f0a456':'#efcf94';ctx.lineWidth=3;ctx.setLineDash(rope.broken?[6,8]:[]);ctx.beginPath();if(s.cables){const nodes=s.cables[i].nodes;nodes.forEach((node,j)=>{if(j===0)ctx.moveTo(X(node.x),Y(node.y));else if(!s.cables[i].broken[j-1])ctx.lineTo(X(node.x),Y(node.y));else ctx.moveTo(X(node.x),Y(node.y));});}else{ctx.moveTo(X(side*.85),gy);ctx.lineTo(X(pt.x),Y(pt.y));}ctx.stroke();ctx.setLineDash([]);if(s.cables){ctx.fillStyle='#e6b76d';for(let j=1;j<s.cables[i].nodes.length-1;j++){const node=s.cables[i].nodes[j];ctx.beginPath();ctx.arc(X(node.x),Y(node.y),3,0,2*Math.PI);ctx.fill();}}}
 // Rectangle and individually placed cargo in board design coordinates relative to COM
 ctx.save();ctx.translate(X(b.pos.x),Y(b.pos.y));ctx.rotate(-b.angle);if(s.cargoDynamics!=='coupled')ctx.translate(-s.load.com.x*scale,s.load.com.y*scale);
 ctx.fillStyle='#aa804f';ctx.strokeStyle='#f0d6a1';ctx.lineWidth=2;ctx.fillRect(-1.2*scale,-.21*scale,2.4*scale,.42*scale);ctx.strokeRect(-1.2*scale,-.21*scale,2.4*scale,.42*scale);
 for(const jar of s.cargo.jars){if(jar.fallen)continue;const cy=-(s.cargo.thickness/2+jar.radius)*scale;ctx.fillStyle=['#d8a46a','#d1bd8d','#87b8ac','#c99eaa'][Number(jar.name.slice(-1))-1];ctx.beginPath();ctx.arc(jar.x*scale,cy,jar.radius*scale,0,2*Math.PI);ctx.fill();ctx.strokeStyle='#f0d6a1';ctx.stroke();}
 ctx.restore();
 drawEdgeJar(s.jarRelease);
 const out=integratedSnapshot(s);ctx.fillStyle='#ffdfac';ctx.font='bold 16px system-ui';ctx.fillText(`t=${out.time.toFixed(2)} s · motor ${out.motorOmega.toFixed(2)} rad/s`,18,29);ctx.fillText(`Left ${out.broken[0]?'BROKEN':out.tensions[0].toFixed(0)+' N'} · Right ${out.broken[1]?'BROKEN':out.tensions[1].toFixed(0)+' N'}`,18,54);
}
const field=(k,v)=>`<div class="readout"><small>${k}</small><strong>${v}</strong></div>`;
function showJarEquations(shot) {
 const e=Number($('jarRestitution').value);
 const speed=Number($('equationImpactSpeed').value);
 const mass=state.cargo.jars.at(-1).mass;
 const rebound=e*speed;
 $('jarRestitutionValue').textContent=e.toFixed(2);
 $('equationImpactSpeedValue').textContent=`${speed.toFixed(1)} m/s`;
 const settles=rebound<.08;
 $('jarEquationPrediction').textContent=`Predicted: ${settles?'settles (0.00 m/s)':rebound.toFixed(2)+' m/s upward'}; normal energy loss ${(.5*mass*(speed**2-(settles?0:rebound**2))).toFixed(2)} J.`;
 const impact=shot?.events.find(event=>event.type==='bounce'||event.type==='land');
 $('jarEquationLive').textContent=impact
  ? `First measured contact: ${impact.impactSpeed.toFixed(2)} m/s in, ${impact.reboundSpeed.toFixed(2)} m/s up, ${impact.normalEnergyLost.toFixed(2)} J dissipated.`
  : shot?.mode==='tipping' ? `Live corner normal: ${(shot.supportNormal??0).toFixed(1)} N.`
   : shot?.mode==='flight' ? `Live flight: y = ${shot.y.toFixed(2)} m, vᵧ = ${shot.vy.toFixed(2)} m/s.` : '';
}
function render(){draw();const s=integratedSnapshot(state);$('readouts').innerHTML=[field('Board height',`${s.y.toFixed(2)} m`),field('Board angle',`${(s.angle*180/Math.PI).toFixed(1)}°`),field('Jars remaining',`${s.retained} / 4`),field('Pedestal impacts',s.impactCount),field('Motor speed',`${s.motorOmega.toFixed(2)} rad/s`),field('Accumulated impact exposure',`${s.impactEnergy.toFixed(1)} J`)].join('');$('gauges').innerHTML=[field('Total suspended mass',`${s.mass.toFixed(1)} kg`),field('Rotational inertia',`${s.inertia.toFixed(2)} kg·m²`),field('Rope 1 tension',`${s.tensions[0].toFixed(1)} N`),field('Rope 2 tension',`${s.tensions[1].toFixed(1)} N`),field('Rope failures',`${s.broken.filter(Boolean).length} / 2`),field('Cargo sliding',String(s.sliding)),field('Cargo contact',s.cargoMode==='coupled'?'Two-way reactions':'Compound baseline'),field('Jar support force',`${s.cargoContacts.reduce((v,c)=>v+c.normal,0).toFixed(1)} N`),field('Rope model',s.ropeDynamics==='lumped'?'Moving segments':'Quasi-static')].join('');
 const shot=state.jarRelease;
 const landing=shot?.events.at(-1);
 showJarEquations(shot);
 $('jar-tip').disabled=state.cargoDynamics!=='coupled'||Boolean(shot)||state.cargo.jars.at(-1).fallen;
 const tipResult=shot ? (shot.mode==='landed'
  ? `${shot.name} landed on the ${landing.surface} at ${landing.impactSpeed.toFixed(2)} m/s. Capture dissipated ${landing.energyLost.toFixed(2)} J.`
  : `${shot.name}: ${shot.mode==='flight'?'free flight':'tipping around the edge'}.`) : '';
 const tipStatus=$('jar-tip-result');
 if(tipStatus.textContent!==tipResult)tipStatus.textContent=tipResult;
 const eligibility=deliveryState(s);
 $('goal').textContent=deliveryRecorded?'✓ Delivery accepted and recorded. Reset to attempt another run.':eligibility.eligible?'✓ Delivery conditions met. Recording stable landing…':s.broken.some(Boolean)?'⚠ Rope failure. Reset to try again.':s.falling>0?'⚠ A jar fell from the board. Reset to retry.':'Lower the board onto the pedestal, stop the motion, retain the jars and avoid rope failure.';

}
function deliveryState(s){return evaluateDelivery({time:s.time,boardY:s.y,boardHalfHeight:state.body.geometry.height/2,pedestalTop:state.pedestal.topY,verticalSpeed:state.body.vel.y,angularSpeed:state.body.angularVelocity,retained:s.retained,fallen:s.falling,broken:s.broken});}
function refreshBest(){const record=loadDelivery(),el=$('saved-best');if(!record){el.textContent='No completed deliveries saved yet.';return;}el.textContent=`${record.completions} accepted · Best impact exposure ${record.best.impactEnergy.toFixed(2)} J · ${record.best.impacts} impacts · ${record.best.time.toFixed(2)} s`;}
function acceptIfStable(dt){if(deliveryRecorded||state.jarRelease)return;const o=integratedSnapshot(state);const candidate=deliveryState(o);landedDuration=candidate.eligible?landedDuration+dt:0;if(landedDuration<0.35)return;
 const accepted=makeAcceptedAttempt({time:o.time,boardY:o.y,boardHalfHeight:state.body.geometry.height/2,pedestalTop:state.pedestal.topY,verticalSpeed:state.body.vel.y,angularSpeed:state.body.angularVelocity,retained:o.retained,fallen:o.falling,broken:o.broken,impactCount:o.impactCount,impactEnergy:o.impactEnergy});
 if(!accepted)return;deliveryRecorded=true;pressed=0;state.winch.command=0;state.paused=true;$('toggle').textContent='▶ Start / resume';$('state').textContent='Delivery accepted';const res=saveDelivery(accepted);$('delivery-record').textContent=res.saved?`✓ Saved: ${accepted.time.toFixed(2)} s · ${accepted.impacts} impacts · ${accepted.impactEnergy.toFixed(2)} J impact exposure`:'✓ Delivery accepted, but browser storage unavailable; score not saved';refreshBest();}
function loop(now){if(!last)last=now;const elapsed=Math.min(.05,(now-last)/1000);last=now;if(!state.paused){acc+=elapsed;let steps=0;while(acc>=INTEGRATED_DT&&steps<15&&!state.paused){state.winch.command=pressed;try{stepIntegratedRig(state);acceptIfStable(INTEGRATED_DT)}catch(e){state.paused=true;$('state').textContent='Simulation paused: '+e.message;console.error(e);break}acc-=INTEGRATED_DT;steps++}if(steps>=15)acc=0;}render();requestAnimationFrame(loop)}
function holdButton(id,command){const el=$(id);el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pressed=command;el.classList.add('pressed')});for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,()=>{pressed=0;el.classList.remove('pressed')})}
holdButton('up',1);holdButton('down',-1);
window.addEventListener('keydown',e=>{if(e.target?.matches('input,select,textarea,[contenteditable="true"]'))return;if(['ArrowUp','KeyW'].includes(e.code)){e.preventDefault();pressed=1}if(['ArrowDown','KeyS'].includes(e.code)){e.preventDefault();pressed=-1}if(e.code==='Space'&&!e.target?.closest('button,a')){e.preventDefault();$('toggle').click()}});
window.addEventListener('keyup',e=>{if(['ArrowUp','KeyW','ArrowDown','KeyS'].includes(e.code))pressed=0});window.addEventListener('blur',()=>pressed=0);
$('toggle').onclick=()=>{state.paused=!state.paused;pressed=0;$('toggle').textContent=state.paused?'▶ Start / resume':'Ⅱ Pause';$('state').textContent=state.paused?'Paused':'Running';if(!state.paused)canvas.focus({preventScroll:true})};
$('brake').onclick=()=>{pressed=0;state.winch.command=0};
$('nudge').onclick=()=>{
  // Angular impulse: Delta omega = J / I. It changes velocity, not angle.
  state.body.angularVelocity+=4.5/state.body.inertia;
  if(state.paused){
    state.paused=false;
    $('toggle').textContent='Ⅱ Pause';
  }
  $('state').textContent='Running · platform nudged (4.5 N·m·s)';
  canvas.focus({preventScroll:true});
};
$('jar-tip').onclick=()=>{
 if (!beginJarEdgeRelease(state)) {
  $('state').textContent='Reset the trial to stage the jar on a nearly level board.';
  return;
 }
 pressed=0;
 state.paused=false;
 $('toggle').textContent='Ⅱ Pause';
 $('state').textContent='Running · right jar edge test';
 canvas.focus({preventScroll:true});
};
$('jarRestitution').addEventListener('input',()=>{
 state.jarRestitution=Number($('jarRestitution').value);
 if(state.jarRelease) state.jarRelease.restitution=state.jarRestitution;
 showJarEquations(state.jarRelease);
});
$('equationImpactSpeed').addEventListener('input',()=>showJarEquations(state.jarRelease));
$('reset').onclick=reset;
for(const id of ['material','strength','leftWear','mu','loose','ropeDynamics','cargoDynamics','naturalJarRelease'])$(id).addEventListener('change',reset);
$('checks').onclick=()=>{const results=[...runIntegrationChecks(),...runLiftingCouplingChecks(),...runCargoCouplingChecks(),...runChamberProgressChecks(),...runJarEdgeReleaseChecks()];$('summary').textContent=`${results.filter(r=>r.pass).length}/${results.length} checks passing`; $('rows').innerHTML=results.map(r=>`<tr><td class="${r.pass?'pass':'fail'}">${r.pass?'PASS':'FAIL'}</td><td>${r.name}</td><td>${r.observed}</td></tr>`).join('');$('modal').showModal()};$('close').onclick=()=>$('modal').close();
reset();requestAnimationFrame(loop);
