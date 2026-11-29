/* G03 — platform-relative sliding cargo, SI units, y upward.
   The board angle is an externally imposed boundary condition; jar contacts are
   represented as 1D blocks constrained to the board while retained. This is NOT
   a full rolling cylinder or bidirectionally coupled multibody contact solver.
   Euler–Cromer stepping with robust static/kinetic transition. */
import {computeCompoundLoad} from './compound-load.js';
const assertFinite=(x,n)=>{if(!Number.isFinite(x))throw new Error(`${n} must be finite`);return x;};
const nonnegative=(x,n)=>{assertFinite(x,n);if(x<0)throw new Error(`${n} must be nonnegative`);return x;};
const positive=(x,n)=>{assertFinite(x,n);if(x<=0)throw new Error(`${n} must be positive`);return x;};
const sign=x=>x>0?1:x<0?-1:0;
export function createCargoPlatform({length=2.4,mass=4,thickness=.28,angle=0,muStatic=.5,muKinetic=.35,gravity=9.81,jarRadius=.12,jars=[-.9,-.3,.3,.9].map((x,i)=>({name:`Jar ${i+1}`,mass:1,x}))}={}){
  positive(length,'Platform length');positive(mass,'Platform mass');positive(thickness,'Platform thickness');positive(jarRadius,'Jar radius');positive(gravity,'Gravity');
  assertFinite(angle,'Board angle');if(Math.abs(angle)>=Math.PI/2)throw new Error('G03 board angle must be between -90 and 90 degrees');
  nonnegative(muStatic,'Static coefficient');nonnegative(muKinetic,'Kinetic coefficient');if(muKinetic>muStatic)throw new Error('Kinetic friction must not exceed static friction for this model');
  if(!Array.isArray(jars))throw new Error('Jar list required');
  const maxX=length/2-jarRadius;if(maxX<0)throw new Error('Jar wider than platform');
  const bodies=jars.map((j,i)=>{
    const x=assertFinite(j.x,`Jar ${i+1} position`);positive(j.mass,`Jar ${i+1} mass`);
    if(Math.abs(x)>maxX+1e-10)throw new Error(`Jar ${i+1} starts beyond board edge`);
    return {name:j.name??`Jar ${i+1}`,mass:j.mass,x,v:0,radius:jarRadius,mode:'sticking',fallen:false,distance:0};
  });
  return {length,mass,thickness,angle,muStatic,muKinetic,gravity,jarRadius,jars:bodies,time:0,events:[]};
}
export function platformCargoSummary(world){
  const components=[{type:'rectangle',name:'Board',mass:world.mass,width:world.length,height:world.thickness,x:0,y:0},
    ...world.jars.filter(j=>!j.fallen).map(j=>({type:'disk',name:j.name,mass:j.mass,radius:j.radius,x:j.x,y:world.thickness/2+j.radius}))];
  const load=computeCompoundLoad(components);
  // gravity force at each component center expressed in world coordinates;
  // torque about board design center: tau = -mg*x_world horizontal.
  const torque=components.reduce((sum,p)=>sum-world.gravity*p.mass*(p.x*Math.cos(world.angle)-p.y*Math.sin(world.angle)),0);
  return {mass:load.mass,com:load.com,inertia:load.inertia,gravityTorque:torque,
    retained:world.jars.filter(j=>!j.fallen).length,fallen:world.jars.filter(j=>j.fallen).length,
    sliding:world.jars.filter(j=>!j.fallen&&j.mode==='sliding').length};
}
export function stepCargoPlatform(world,dt){
  positive(dt,'Step duration');if(dt>.05)throw new Error('Use a numerical step <= 0.05 s');
  const g=world.gravity,theta=world.angle;
  const aGravity=-g*Math.sin(theta),normal=g*Math.cos(theta);
  const edge=world.length/2-world.jarRadius;
  for(const j of world.jars){
    if(j.fallen)continue;
    const staticBound=world.muStatic*normal;
    if(Math.abs(j.v)<1e-10 && Math.abs(aGravity)<=staticBound+1e-10){j.v=0;j.mode='sticking';continue;}
    const direction=Math.abs(j.v)>1e-10?sign(j.v):sign(aGravity);
    const a=aGravity-world.muKinetic*normal*direction;
    const vNext=j.v+a*dt;
    // Dissipative kinetic friction must not overshoot through rest when static
    // friction is sufficient to retain the jar on the inclined board.
    const stops=direction!==0 && Math.abs(j.v)>1e-10 && sign(vNext)!==sign(j.v);
    if(stops && Math.abs(aGravity)<=staticBound){
      const tStop=Math.min(dt,-j.v/a);
      j.x+=j.v*tStop+.5*a*tStop*tStop;
      j.distance+=Math.abs(j.v*tStop+.5*a*tStop*tStop);
      j.v=0;j.mode='sticking';
    }else{
      const dx=vNext*dt;
      j.x+=dx;j.distance+=Math.abs(dx);j.v=vNext;j.mode='sliding';
    }
    if(Math.abs(j.x)>edge+1e-10){j.fallen=true;j.mode='fallen';world.events.push({type:'edge-loss',jar:j.name,time:world.time+dt,x:j.x});}
  }
  world.time+=dt;
  return platformCargoSummary(world);
}
export function simulateCargoPlatform(world,duration,dt=.005){
  nonnegative(duration,'Duration');positive(dt,'Step duration');
  const steps=Math.ceil(duration/dt);if(steps>200000)throw new Error('Too many integration steps');
  for(let i=0;i<steps;i++)stepCargoPlatform(world,i===steps-1?duration-dt*(steps-1):dt);
  return platformCargoSummary(world);
}
export function setPlatformAngle(world,angle){
  assertFinite(angle,'Board angle');if(Math.abs(angle)>=Math.PI/2)throw new Error('G03 board angle must be between -90 and 90 degrees');
  world.angle=angle;
}
