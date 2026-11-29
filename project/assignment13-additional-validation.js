// Assignment 13 supplementary headless measurements. No browser, no gameplay changes.
// Run: node project/assignment13-additional-validation.js
import { Vec2 } from './engine/vec2.js';
import { Body } from './engine/body.js';
import { World } from './engine/world.js';
import { Euler, EulerCromer, VelocityVerlet } from './engine/integrators.js';
import { Spring } from './engine/forces.js';
import { resolvePair } from './engine/collisions.js';
const norm=v=>Math.hypot(v.x,v.y);
const ke=b=>.5*b.m*(b.vel.x**2+b.vel.y**2);
const momentum=bs=>bs.reduce((p,b)=>({x:p.x+b.m*b.vel.x,y:p.y+b.m*b.vel.y}),{x:0,y:0});
let seed=20261129;
const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
const rnd=(a,b)=>a+(b-a)*random();
function collisionSurvey(n=500){
 let maxRel=0,maxAbs=0,maxGain=0,minLoss=0,resolved=0;
 for(let i=0;i<n;i++){
  const m1=rnd(.5,4),m2=rnd(.5,4),v1=new Vec2(rnd(-4,4),rnd(-4,4));
  // Approach along collision normal + nonzero COM velocity ensures finite denominator.
  const angle=rnd(-Math.PI,Math.PI),nx=Math.cos(angle),ny=Math.sin(angle);
  const speed=rnd(.2,8),v2=new Vec2(v1.x-speed*nx,v1.y-speed*ny);
  const a=new Body({m:m1,pos:new Vec2(0,0),vel:v1,radius:.5});
  const b=new Body({m:m2,pos:new Vec2(.9*nx,.9*ny),vel:v2,radius:.5});
  const e=rnd(0,1),p0=momentum([a,b]),e0=ke(a)+ke(b);
  if(!resolvePair(a,b,e)) throw new Error('Expected collision impulse was not applied');
  resolved++;
  const p1=momentum([a,b]); const d=Math.hypot(p1.x-p0.x,p1.y-p0.y);
  maxAbs=Math.max(maxAbs,d); maxRel=Math.max(maxRel,d/Math.max(norm(p0),1e-9));
  const delta=ke(a)+ke(b)-e0;maxGain=Math.max(maxGain,delta);minLoss=Math.min(minLoss,delta);
 }
 return {cases:n,resolved,seed:20261129,maxMomentumAbsolute_kg_m_s:maxAbs,maxMomentumRelative:maxRel,maxKineticEnergyGain_J:maxGain,largestKineticEnergyLoss_J:minLoss};
}
function oscillator(Integrator,dt=.01,tEnd=20){
 // Two finite masses joined by a conservative Hookean spring; no gravity or collisions.
 const world=new World({integrator:new Integrator(),collisionsEnabled:false});
 const a=world.addBody(new Body({m:2,pos:new Vec2(-.8,0),vel:new Vec2(0,.23)}));
 const b=world.addBody(new Body({m:3,pos:new Vec2(.8,0),vel:new Vec2(0,-.12)}));
 world.addForce(new Spring(a,b,12,1.1));
 const initial=world.totalEnergy();let maxDrift=0;
 const steps=Math.round(tEnd/dt);
 for(let i=0;i<steps;i++){world.step(dt);maxDrift=Math.max(maxDrift,Math.abs(world.totalEnergy()-initial));}
 return {integrator:Integrator.name,dt_s:dt,duration_s:steps*dt,initialEnergy_J:initial,finalEnergy_J:world.totalEnergy(),maxRelativeEnergyDrift_percent:maxDrift/Math.abs(initial)*100,finalMomentum_kg_m_s:norm(world.totalMomentum())};
}
function stress(n=8,steps=6000,dt=1/240){
 // Closed finite body system: no walls, no external force. Dense initial configurations
 // and frequent contacts measure the pre-existing pairwise contact solver's behavior.
 const w=new World({integrator:new EulerCromer(),collisionsEnabled:true,restitution:.65});
 for(let i=0;i<n;i++){
  const ring=Math.floor(i/4),theta=i*Math.PI/2 + ring*.3;
  w.addBody(new Body({m:1+i*.16,radius:.24,pos:new Vec2((.27+ring*.1)*Math.cos(theta),(.27+ring*.1)*Math.sin(theta)),vel:new Vec2(-2*Math.cos(theta)+rnd(-.6,.6),-2*Math.sin(theta)+rnd(-.6,.6))}));
 }
 const p0=w.totalMomentum(),e0=w.kineticEnergy();let maxDeltaP=0,maxEIncrease=0,totalContacts=0,peakContacts=0,minEnergy=e0;
 for(let i=0;i<steps;i++){
  w.step(dt);totalContacts+=w.contactsResolved;peakContacts=Math.max(peakContacts,w.contactsResolved);
  const p=w.totalMomentum(),err=Math.hypot(p.x-p0.x,p.y-p0.y);maxDeltaP=Math.max(maxDeltaP,err);
  maxEIncrease=Math.max(maxEIncrease,w.kineticEnergy()-e0);
  minEnergy=Math.min(minEnergy,w.kineticEnergy());
 }
 return {bodies:n,dt_s:dt,duration_s:steps*dt,restitution:.65,totalContacts,peakContactsPerStep:peakContacts,initialKineticEnergy_J:e0,finalKineticEnergy_J:w.kineticEnergy(),maxAbsoluteMomentumError_kg_m_s:maxDeltaP,maxRelativeMomentumError:maxDeltaP/Math.max(norm(p0),1e-9),maxKineticEnergyAboveInitial_J:maxEIncrease,minimumKineticEnergy_J:minEnergy};
}
const results={scope:'Existing point-body engine, not complete integrated lifting rig',collisionSurvey:collisionSurvey(),integratorComparison:[oscillator(Euler),oscillator(EulerCromer),oscillator(VelocityVerlet)],denseCollisionStress:[4,8,12,16].map(n=>stress(n))};
console.log(JSON.stringify(results,null,2));
const finite=(obj)=>Object.values(obj).every(v=>typeof v!=='number'||Number.isFinite(v));
if(!finite(results.collisionSurvey)||results.denseCollisionStress.some(x=>!finite(x))||results.integratorComparison.some(x=>!finite(x)))process.exitCode=1;
