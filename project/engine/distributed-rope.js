/* G05: vertical 1-D lumped-mass axial rope, SI units; downward y positive.
   Fixed top endpoint, N elastic Kelvin–Voigt tension-only segments, distributed rope mass.
   No transverse bending, pulley, wave propagation in 2D, contact, or fatigue.
   Material properties are illustrative; NOT archaeological measurements.
*/
import {createMaterialRope} from './material-rope.js';
const positive=(v,n)=>{if(!Number.isFinite(v)||v<=0)throw new RangeError(`${n} must be positive`)};
const nonneg=(v,n)=>{if(!Number.isFinite(v)||v<0)throw new RangeError(`${n} must be nonnegative`)};
export function makeDistributedRope({material='flax',length=3,diameter=.006,segments=8,density=900,payloadMass=4,gravity=9.81,youngModulus=5e7,tensileStrength,failureStrain,dampingRatio=.12,strengthFactor=1,initialSpeed=0,start='equilibrium'}={}){
  if(!Number.isInteger(segments)||segments<2||segments>48)throw new RangeError('segments 2..48');
  positive(density,'density');positive(payloadMass,'payloadMass');nonneg(gravity,'gravity');if(!Number.isFinite(initialSpeed))throw new RangeError('initialSpeed');
  const materialRope=createMaterialRope({material,length,diameter,youngModulus,tensileStrength,dampingRatio,failureStrain,strengthFactor,effectiveMass:payloadMass});
  const l=length/segments, linearDensity=density*materialRope.area, ropeMass=linearDensity*length;
  const masses=Array.from({length:segments+1},(_,i)=>i===0?0:(i===segments?payloadMass+linearDensity*l/2:linearDensity*l));
  const y=Array.from({length:segments+1},(_,i)=>i*l),v=Array(segments+1).fill(0);
  const stiffness=materialRope.youngModulus*materialRope.area/l;
  // Damping constant per segment, chosen from local bead inertia, not a bulk measurement.
  const damping=2*dampingRatio*Math.sqrt(stiffness*Math.max(linearDensity*l,payloadMass/segments));
  const obj={materialRope,segments,length,diameter,density,payloadMass,gravity,ropeMass,linearDensity,masses,restLength:l,stiffness,damping,y,v,broken:Array(segments).fill(false),tensions:Array(segments).fill(0),peakTensions:Array(segments).fill(0),time:0,events:[],initialState:start};
  if(start==='equilibrium'){
    // Each section carries all mass below it; prescribed static stretch.
    for(let j=0;j<segments;j++){
      const supported=masses.slice(j+1).reduce((a,b)=>a+b,0);
      y[j+1]=y[j]+l+supported*gravity/stiffness;
    }
  }else if(start!=='unstretched')throw new RangeError('start must be equilibrium or unstretched');
  v[segments]=initialSpeed;
  return obj;
}
export function ropeSnapshot(w){
  return {time:w.time,y:[...w.y],v:[...w.v],tensions:[...w.tensions],broken:[...w.broken],peakTensions:[...w.peakTensions],events:w.events.map(x=>({...x})),ropeMass:w.ropeMass,payloadMass:w.payloadMass};
}
export function staticTension(w,j){if(!Number.isInteger(j)||j<0||j>=w.segments)throw new RangeError('segment index');return w.masses.slice(j+1).reduce((a,b)=>a+b,0)*w.gravity;}
export function sampleDistributedForces(w){
  const f=Array.from({length:w.segments+1},(_,i)=>w.masses[i]*w.gravity),T=Array(w.segments).fill(0);
  for(let j=0;j<w.segments;j++){
    if(w.broken[j])continue;
    const ext=w.y[j+1]-w.y[j]-w.restLength;
    if(ext<=0)continue;
    const rate=w.v[j+1]-w.v[j];
    const candidate=Math.max(0,w.stiffness*ext+w.damping*rate);
    const strain=ext/w.restLength;
    w.peakTensions[j]=Math.max(w.peakTensions[j],candidate);
    if(candidate>w.materialRope.breakingStrength||strain>w.materialRope.failureStrain){
      w.broken[j]=true;
      w.events.push({time:w.time,segment:j,reason:candidate>w.materialRope.breakingStrength?'stress':'strain',candidate});
      continue;
    }
    T[j]=candidate;
    // Equal and opposite internal forces, anchor reaction omitted from dynamics.
    if(j>0)f[j]+=candidate;
    f[j+1]-=candidate;
  }
  return {forces:f,tensions:T};
}
export function distributedEnergy(w){
  let kinetic=0,potential=0,elastic=0;
  for(let i=1;i<=w.segments;i++){kinetic+=.5*w.masses[i]*w.v[i]*w.v[i];potential-=w.masses[i]*w.gravity*w.y[i];}
  for(let j=0;j<w.segments;j++)if(!w.broken[j]){
    const e=Math.max(0,w.y[j+1]-w.y[j]-w.restLength);elastic+=.5*w.stiffness*e*e;
  }
  return {kinetic,potential,elastic,total:kinetic+potential+elastic};
}
export function stepDistributedRope(w,dt){
  positive(dt,'dt');if(dt>.03)throw new RangeError('dt must <= 0.03');
  const minMass=Math.min(...w.masses.slice(1));
  const stable=Math.min(.003,.20*Math.sqrt(minMass/(2*w.stiffness)));
  const n=Math.ceil(dt/stable);if(n>20000)throw new RangeError('too many substeps');
  const h=dt/n;
  for(let s=0;s<n;s++){
    const {forces,tensions}=sampleDistributedForces(w);
    w.tensions=tensions;
    for(let i=1;i<=w.segments;i++){
      w.v[i]+=h*forces[i]/w.masses[i];
      w.y[i]+=h*w.v[i];
      if(!Number.isFinite(w.y[i])||!Number.isFinite(w.v[i]))throw new Error('nonfinite state');
    }
    w.time+=h;
  }
  w.tensions=sampleDistributedForces(w).tensions;
  return ropeSnapshot(w);
}
export function simulateDistributedRope(w,duration,dt=.005){
  positive(duration,'duration');positive(dt,'dt');
  const steps=Math.ceil(duration/dt);if(steps>100000)throw new RangeError('too many steps');
  for(let i=0;i<steps;i++)stepDistributedRope(w,duration/steps);
  return ropeSnapshot(w);
}
