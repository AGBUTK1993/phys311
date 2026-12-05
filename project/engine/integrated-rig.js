/* I01–I03 integrated test rig. SI units, x right, y up.
 * A single force step couples motor/drum, two material ropes, composite
 * suspended load, independently sliding board cargo and pedestal contacts.
 * Rope self-weight is a quasi-static correction, not G05 axial waves.
 * Cargo slip is one-way constrained contact; not yet general multibody impulse coupling.
 */
import {createMaterialRope,sampleMaterialRope} from './material-rope.js';
import {makeCoupledCable,stepCoupledCable,coupledCableSnapshot} from './coupled-segment-rope.js';
import {pulleyParameters} from './pulley-dynamics.js';
import {motorTorque} from './dynamic-winch.js';
import {createCargoPlatform,stepCargoPlatform,platformCargoSummary} from './cargo-stability.js';
import {stepCoupledCargo,cargoReactionBalance} from './coupled-cargo-contact.js';
import {computeCompoundLoad,createCompoundBody} from './compound-load.js';
import {beginJarEdgeRelease,stepJarEdgeRelease} from './jar-edge-release.js';
import {createPedestal} from './pedestals.js';
import {stepRigidBody} from './rigid-body-integrator.js';
import {sampleRectanglePedestalContacts} from './rectangle-contact-geometry.js';
import {resolveRectangleActiveContacts} from './rectangle-contact-active-set.js';
import {correctRectanglePedestalPenetration} from './rectangle-support-correction.js';

export const INTEGRATED_DT=1/240;
const finite=(x)=>Number.isFinite(x);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function compoundFromCargo(w){
 return computeCompoundLoad([{type:'rectangle',name:'Wooden carrying board',mass:w.mass,width:w.length,height:w.thickness,x:0,y:0},
   ...w.jars.filter(j=>!j.fallen).map(j=>({type:'disk',name:j.name,mass:j.mass,radius:j.radius,x:j.x,y:w.thickness/2+j.radius}))]);
}
export function createIntegratedRig({material='flax',strengthFactor=.65,leftWear=1,looseCargo=true,muStatic=.55,muKinetic=.38,ropeDynamics='lumped',cargoDynamics='baseline',naturalJarRelease=false,jarRestitution=0}={}){
 if(!['baseline','coupled'].includes(cargoDynamics))throw new RangeError('Unknown cargo dynamics');
 if(cargoDynamics==='coupled'&&!looseCargo)throw new RangeError('Two-way cargo mode requires unsecured cargo');
 if(!finite(jarRestitution)||jarRestitution<0||jarRestitution>.8)throw new RangeError('Jar restitution must be between 0 and 0.8');
 const cargo=createCargoPlatform({length:2.4,mass:16,thickness:.42,angle:0,muStatic,muKinetic,
   jars:[-.82,-.27,.27,.82].map((x,i)=>({name:`Jar ${i+1}`,mass:2,x}))});
 const load=compoundFromCargo(cargo);
 const body=createCompoundBody(load,{x:0,y:1.8,width:2.4,height:.42,name:'Integrated carrying platform'});
 const moduli={flax:8e7,palm:4.2e7,linen:1.15e8};
 const strengths={flax:28e6,palm:18e6,linen:42e6};
 const ropes=[0,1].map(i=>createMaterialRope({material,length:1.8,diameter:.006,
   youngModulus:moduli[material],tensileStrength:strengths[material],effectiveMass:body.m/2,strengthFactor:strengthFactor*(i===0?leftWear:1)}));
 const pulley=pulleyParameters({mass:body.m,radius:.2,pulleyMass:16,strands:2,motorTorque:32,bearingCoulomb:.7,bearingViscous:1.1});
 if(!['lumped','quasistatic'].includes(ropeDynamics))throw new RangeError('ropeDynamics must be lumped or quasistatic');
 const rig={body,cargo,load,ropes,ropeDynamics,cargoDynamics,naturalJarRelease,jarRestitution,cargoContacts:[],time:0,steps:0,winch:{theta:0,omega:0,alpha:0,command:0,inertia:pulley.inertia,radius:pulley.radius,strands:pulley.strands,
   stallTorque:32,noLoadSpeed:12,viscous:1.1,bearing:.7,brake:120,descentSpeed:3,lastBrakeTorque:0},
   railY:3.5,railX:0,railMin:2.6,railMax:4.1,tensions:[0,0],ropeTopTensions:[0,0],ropeDrumLoads:[0,0],
   pedestal:createPedestal({id:'integrated-landing',x:0,topY:.6,width:2.2,height:.4}),
   lastReaction:0,impacts:0,wasContact:false,energyImpact:0,paused:true,looseCargo,events:[],
   modelBoundary:'Material rope with selectable distributed mass; motor torque feedback; board/cargo model selectable; planar board contacts.'};
 // start close to loaded equilibrium for both material ropes.
 const k=ropes[0].stiffness;
 rig.body.pos.y=rig.railY-(.21-load.com.y)-ropes[0].length-(load.mass*9.81)/(2*k);
 rig.initialY=rig.body.pos.y;
 if(cargoDynamics==='coupled'){
   // Board reference point is its own geometric COM, not the moving cargo COM.
   rig.body.pos.x-=load.com.x;rig.body.pos.y-=load.com.y;
   rig.body.m=cargo.mass;rig.body.invMass=1/cargo.mass;
   rig.body.inertia=cargo.mass*(cargo.length**2+cargo.thickness**2)/12;
   rig.body.invInertia=1/rig.body.inertia;
   rig.initialY=rig.body.pos.y;
   rig.modelBoundary='Board and constrained jar coordinates coupled by normal/friction reactions; axial cable and motor coupling; unilateral support, no jar collisions or lift-off.';
 }
 if(ropeDynamics==='lumped'){
   rig.cables=ropes.map((materialRope,i)=>{
     const side=i===0?-1:1;
     const local=cargoDynamics==='coupled'?{x:side*.85,y:.21}:{x:side*.85-load.com.x,y:.21-load.com.y};
     const bottom=body.localPointToWorld(local);
     const top={x:side*.85,y:rig.railY};
     return makeCoupledCable(materialRope,{top,bottom,segments:6,density:900});
   });
 }
 return rig;
}
export function stepIntegratedRig(s,dt=INTEGRATED_DT){
 if(!finite(dt)||dt<=0||dt>.02)throw new RangeError('Invalid integrated timestep');
 const {body:b,winch:w,cargo}=s;
 const twoWay=s.cargoDynamics==='coupled';
 const g=9.81;
 // Force-feedback motor: load tension on drum resists the drive torque.
 const reaction=(s.ropeDrumLoads[0]+s.ropeDrumLoads[1])*w.radius/w.strands;
 const drive=motorTorque(w);
 const requested=drive-reaction-w.viscous*w.omega;
 const friction=Math.abs(w.omega)<1e-6&&Math.abs(requested)<=w.bearing?requested:Math.sign(w.omega||requested)*w.bearing;
 const unbraked=requested-friction;
 // A load-rated mechanical brake can act while the drum is moving.
 // The previous implementation only engaged near zero speed, allowing the
 // load to unwind uncontrollably after releasing Lower.
 let brakeTorque=0;
 const projected=w.omega+unbraked*dt/w.inertia;
 if(w.command===0){
   // Request zero speed. Brake torque is bounded, so an overload can still
   // back-drive the drum rather than creating an unlimited holding force.
   brakeTorque=clamp(-w.omega*w.inertia/dt-unbraked,-w.brake,w.brake);
 }else if(w.command<0 && projected < -w.descentSpeed){
   // Controlled lowering: the service brake dissipates excess energy instead
   // of allowing gravity and the reverse motor to create runaway speed.
   brakeTorque=clamp((-w.descentSpeed-w.omega)*w.inertia/dt-unbraked,0,w.brake);
 }else if(w.command>0 && projected<0){
   // The hoist's one-way anti-backdrive brake prevents the load from falling
   // when the available upward motor torque is temporarily insufficient.
   brakeTorque=clamp(-w.omega*w.inertia/dt-unbraked,0,w.brake);
 }
 w.lastBrakeTorque=brakeTorque;
 w.alpha=(unbraked+brakeTorque)/w.inertia;
 w.omega=clamp(w.omega+w.alpha*dt,-14,14);
 if(Math.abs(w.omega)<1e-9)w.omega=0;
 const proposedY=s.railY+w.omega*w.radius/w.strands*dt;
 s.railY=clamp(proposedY,s.railMin,s.railMax);
 if(proposedY!==s.railY)w.omega=0;
 w.theta=(s.railY-3.5)*w.strands/w.radius;
 // Cargo constrained to the actual angle of the rigid carrying board.
 // Its current COM and inertia drive the suspended body's dynamics.
 if(!twoWay && s.looseCargo && Math.abs(b.angle)<1.25){
   cargo.angle=b.angle;
   const before=s.load;
   stepCargoPlatform(cargo,dt);
   const after=compoundFromCargo(cargo);
   const shiftX=after.com.x-before.com.x,shiftY=after.com.y-before.com.y;
   if(Math.abs(shiftX)+Math.abs(shiftY)>0){
     const c=Math.cos(b.angle),sn=Math.sin(b.angle),dx=c*shiftX-sn*shiftY,dy=sn*shiftX+c*shiftY;
     b.pos.x+=dx;b.pos.y+=dy;
     b.vel.x-=b.angularVelocity*dy;b.vel.y+=b.angularVelocity*dx;
   }
   b.m=after.mass;b.invMass=1/after.mass;b.inertia=after.inertia;b.invInertia=1/after.inertia;
   const lost=after.parts.length-before.parts.length;
   if(lost<0)s.events.push({type:'cargo-lost',time:s.time,count:-lost});
   s.load=after;
 }else cargo.angle=clamp(b.angle,-1.25,1.25);
 b.clearForce();b.clearTorque();
 b.applyForceAtPoint({x:0,y:-b.m*g},{x:b.pos.x,y:b.pos.y});
 b.force.x-=1.2*b.vel.x;b.force.y-=1.7*b.vel.y;
 b.applyTorque(-1.2*b.angularVelocity);
 if(twoWay){
   const edgeOptions=s.naturalJarRelease&&!s.jarRelease?{
     rightEdgeJar:cargo.jars.at(-1),
     onRightEdge:()=>beginJarEdgeRelease(s,{natural:true})
   }:undefined;
   s.cargoContacts=s.looseCargo?stepCoupledCargo(b,cargo,dt,edgeOptions):[];
   const updated=compoundFromCargo(cargo);
   if(updated.parts.length<s.load.parts.length)s.events.push({type:'cargo-lost',time:s.time,count:s.load.parts.length-updated.parts.length});
   s.load=updated;
 }
 if(s.jarRelease)stepJarEdgeRelease(s,dt);
 s.tensions=[0,0];s.ropeTopTensions=[0,0];s.ropeDrumLoads=[0,0];
 for(let i=0;i<2;i++){
   const side=i===0?-1:1;const p=s.ropes[i];if(p.broken&&!s.cables?.[i])continue;
   const design={x:side*.85,y:.21};
   const local=twoWay?design:{x:design.x-s.load.com.x,y:design.y-s.load.com.y};
   const point=b.localPointToWorld(local);
   const anchor={x:s.railX+side*.85,y:s.railY};
   const rx=anchor.x-point.x,ry=anchor.y-point.y,length=Math.hypot(rx,ry);
   if(length<1e-10)continue;
   const ux=rx/length,uy=ry/length;
   const ox=point.x-b.pos.x,oy=point.y-b.pos.y;
   const vx=b.vel.x-b.angularVelocity*oy,vy=b.vel.y+b.angularVelocity*ox;
   const stretchRate=-(vx*ux+vy*uy);
   const cable=s.cables?.[i];
   const cableResult=cable?stepCoupledCable(cable,{
     top:anchor,bottom:point,
     topVelocity:{x:0,y:w.omega*w.radius/w.strands},
     bottomVelocity:{x:vx,y:vy},dt,time:s.time
   }):null;
   const sample=cableResult?{tension:cableResult.bottomTension,justBroke:cableResult.broken&&!p.broken}:
     sampleMaterialRope(p,{extension:length-p.length,extensionRate:stretchRate,time:s.time+dt});
   if(cableResult?.broken && !p.broken){p.broken=true;p.breakReason='distributed-segment';p.breakTime=s.time+dt;}

   if(sample.justBroke)s.events.push({type:'rope-break',side:i===0?'left':'right',time:s.time,reason:p.breakReason});
   s.tensions[i]=sample.tension;
   // A distributed rope's weight is approximated by adding half its weight
   // to the payload end and all its weight to the upper support reaction.
   const ropeMass=900*p.area*p.length;
   s.ropeTopTensions[i]=cableResult?cableResult.topTension:sample.tension+(p.broken?0:ropeMass*g);
   s.ropeDrumLoads[i]=cableResult?Math.max(0,-cableResult.topForce.y):s.ropeTopTensions[i];
   if(!p.broken || cableResult){
     // The cable's lower end-force is equal and opposite to its force on the last bead.
     // In lumped mode all rope self-weight is carried by moving beads.
     b.applyForceAtPoint(cableResult?cableResult.bottomForce:
       {x:sample.tension*ux,y:sample.tension*uy-ropeMass*g/2},point);
   }
 }
 stepRigidBody(b,dt);
 const contacts=sampleRectanglePedestalContacts(b,s.pedestal);
 s.lastReaction=0;
 if(contacts.length){
   const before=contacts.some(c=>c.normalSpeed<-.1);
   const solved=resolveRectangleActiveContacts(b,contacts,{restitution:.03});
   s.lastReaction=solved.totalNormalImpulse/dt;
   if(before&&!s.wasContact){s.impacts++;s.energyImpact+=Math.max(0,.5*b.m*(Math.min(0,...contacts.map(c=>c.normalSpeed)))**2);}
   correctRectanglePedestalPenetration(b,s.pedestal);
 }
 s.wasContact=contacts.length>0;
 s.time+=dt;s.steps++;
 if(![b.pos.x,b.pos.y,b.angle,b.vel.x,b.vel.y,b.angularVelocity,w.omega,...s.tensions].every(finite))throw Error('Non-finite integrated state');
 return s;
}
export function integratedSnapshot(s){
 const b=s.body,c=platformCargoSummary(s.cargo);
 return {time:s.time,x:b.pos.x,y:b.pos.y,angle:b.angle,omega:b.angularVelocity,
   mass:s.load.mass,inertia:s.load.inertia,boardMass:b.m,cargoMode:s.cargoDynamics,cargoContacts:s.cargoContacts.map(v=>({...v})),railY:s.railY,motorOmega:s.winch.omega,motorTorque:motorTorque(s.winch),
   tensions:[...s.tensions],topTensions:[...s.ropeTopTensions],drumLoads:[...s.ropeDrumLoads],broken:s.ropes.map(r=>r.broken),
   retained:c.retained,sliding:c.sliding,falling:c.fallen,impactCount:s.impacts,impactEnergy:s.energyImpact,
   events:s.events.map(e=>({...e})),groundReaction:s.lastReaction,ropeDynamics:s.ropeDynamics,
   cableEnergy:s.cables?.map(c=>({...c.energy})),cableNodes:s.cables?.map(c=>c.nodes.map(p=>({x:p.x,y:p.y}))),
   cableBreaks:s.cables?.map(c=>[...c.broken])};
}
