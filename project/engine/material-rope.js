/* G04 — material-dependent massless Kelvin–Voigt tensile rope.
 * SI units throughout. Illustrative tunable profiles, NOT measured ancient ropes.
 * Rope is tension-only; instantaneous material failure is irreversible.
 * Distributed rope mass and bending are G05+ scope.
 */
const requiredPositive = (v, label) => { if (!Number.isFinite(v) || v <= 0) throw new RangeError(`${label} must be positive and finite`); };
const requiredNonnegative = (v, label) => { if (!Number.isFinite(v) || v < 0) throw new RangeError(`${label} must be nonnegative and finite`); };
export const ROPE_PROFILES = Object.freeze({
  flax: Object.freeze({label:'Flax-like fiber (illustrative)', youngModulus:1.0e9, tensileStrength:35e6, dampingRatio:.12, failureStrain:.10}),
  palm: Object.freeze({label:'Palm-fiber-like (illustrative)', youngModulus:0.45e9, tensileStrength:18e6, dampingRatio:.20, failureStrain:.12}),
  linen: Object.freeze({label:'Linen-like fiber (illustrative)', youngModulus:1.5e9, tensileStrength:55e6, dampingRatio:.09, failureStrain:.08})
});
export function createMaterialRope({material='flax',length=2,diameter=.006,youngModulus,tensileStrength,dampingRatio,failureStrain, effectiveMass=3, strengthFactor=1}={}) {
  const p=ROPE_PROFILES[material]; if(!p)throw new RangeError('Unknown material');
  const E=youngModulus??p.youngModulus, S=tensileStrength??p.tensileStrength, z=dampingRatio??p.dampingRatio, e=failureStrain??p.failureStrain;
  for(const [v,n] of [[length,'length'],[diameter,'diameter'],[E,'Young modulus'],[S,'tensile strength'],[e,'failure strain'],[effectiveMass,'effective mass'],[strengthFactor,'strength factor']])requiredPositive(v,n);
  requiredNonnegative(z,'damping ratio');
  const area=Math.PI*diameter*diameter/4;
  const stiffness=E*area/length;
  const damping=2*z*Math.sqrt(stiffness*effectiveMass);
  const limit=S*area*strengthFactor;
  return {material,length,diameter,area,youngModulus:E,tensileStrength:S,dampingRatio:z,failureStrain:e,effectiveMass,strengthFactor,stiffness,damping,breakingStrength:limit,broken:false,peakTension:0,breakReason:null,breakTime:null, dissipatedEnergy:0};
}
export function sampleMaterialRope(rope,{extension=0,extensionRate=0,time=0}={}) {
  if(!rope || !Number.isFinite(rope.stiffness)) throw new TypeError('Invalid rope');
  requiredNonnegative(time,'time');
  if(!Number.isFinite(extension)||!Number.isFinite(extensionRate))throw new RangeError('Extension and extension rate must be finite');
  if(rope.broken)return Object.freeze({tension:0,elasticTension:0,dampingTension:0,broken:true,justBroke:false,energy:0,strain:Math.max(0,extension)/rope.length});
  const stretch=Math.max(0,extension), strain=stretch/rope.length;
  if(stretch===0)return Object.freeze({tension:0,elasticTension:0,dampingTension:0,broken:false,justBroke:false,energy:0,strain:0});
  const elasticTension=rope.stiffness*stretch;
  const dampingTension=rope.damping*extensionRate;
  const candidate=Math.max(0,elasticTension+dampingTension);
  rope.peakTension=Math.max(rope.peakTension,candidate);
  let reason=null;
  if(candidate>rope.breakingStrength)reason='tensile-stress';
  else if(strain>rope.failureStrain)reason='failure-strain';
  if(reason){rope.broken=true;rope.breakReason=reason;rope.breakTime=time;return Object.freeze({tension:0,candidateTension:candidate,elasticTension,dampingTension,broken:true,justBroke:true,energy:0,strain});}
  return Object.freeze({tension:candidate,candidateTension:candidate,elasticTension,dampingTension,broken:false,justBroke:false,energy:0.5*rope.stiffness*stretch*stretch,strain});
}
/* vertical point payload, y positive down. Attachment at fixed upper anchor; L+x is total rope length.
 * Deterministic symplectic-Euler integration, with tension applied upwards.
 */
export function createRopePayload({rope,mass=3,initialExtension=0,initialSpeed=0,gravity=9.81}={}){
  if(!rope||!Number.isFinite(rope.stiffness))throw new TypeError('Missing rope');
  requiredPositive(mass,'payload mass');requiredNonnegative(gravity,'gravity');
  if(!Number.isFinite(initialExtension)||!Number.isFinite(initialSpeed))throw new RangeError('Invalid initial state');
  return {rope,mass,gravity,x:initialExtension,v:initialSpeed,t:0,history:[],maxAbsExtension:Math.abs(initialExtension)};
}
export function stepRopePayload(world,dt){
  requiredPositive(dt,'timestep');if(dt>.02)throw new RangeError('timestep must be <= 0.02 seconds');
  const r=sampleMaterialRope(world.rope,{extension:world.x,extensionRate:world.v,time:world.t});
  const a=world.gravity-r.tension/world.mass;
  const vOld=world.v;
  world.v+=a*dt;
  world.x+=world.v*dt;
  world.t+=dt;
  world.maxAbsExtension=Math.max(world.maxAbsExtension,Math.abs(world.x));
  if(!world.rope.broken && world.x>0 && vOld*world.v>=0 && vOld>0){world.rope.dissipatedEnergy+=world.rope.damping*vOld*vOld*dt;}
  return {...r,acceleration:a,x:world.x,v:world.v,time:world.t};
}
export function simulateRopePayload(world,duration,dt=.001){
  requiredPositive(duration,'duration');requiredPositive(dt,'timestep');
  const steps=Math.ceil(duration/dt),h=duration/steps;if(steps>200000)throw new RangeError('Too many integration steps');
  let latest;for(let i=0;i<steps;i++)latest=stepRopePayload(world,h);
  return latest;
}
export function ropeStatics(rope,mass=rope.effectiveMass,gravity=9.81){
  requiredPositive(mass,'mass');requiredNonnegative(gravity,'gravity');
  const tension=mass*gravity;return {weight:tension,extension:tension/rope.stiffness,strain:tension/(rope.stiffness*rope.length),stress:tension/rope.area,safetyFactor:rope.breakingStrength/(tension||Number.MIN_VALUE),safe:tension<=rope.breakingStrength && tension/(rope.stiffness*rope.length)<=rope.failureStrain};
}
