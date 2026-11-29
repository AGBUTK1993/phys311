// G07: ideal n-strand reeving, with generalized drum angle, pulley inertia and bearing friction.
// Coordinates: upward load motion positive, angular velocity positive winds in rope.
const finite=(v,label)=>{if(!Number.isFinite(v))throw Error(label+' must be finite');return v};
export function pulleyParameters(p){
 const {mass=10,radius=.2,pulleyMass=4,strands=2,motorTorque=40,bearingCoulomb=.4,bearingViscous=.4,g=9.81}=p;
 for(const [k,v] of Object.entries({mass,radius,pulleyMass,strands,motorTorque,bearingCoulomb,bearingViscous,g}))finite(v,k);
 if(mass<=0||radius<=0||pulleyMass<0||!Number.isInteger(strands)||strands<1||strands>8||bearingCoulomb<0||bearingViscous<0||g<0)throw Error('Invalid pulley parameters');
 const inertia=.5*pulleyMass*radius*radius, effectiveInertia=inertia+mass*(radius/strands)**2;
 return {...p,mass,radius,pulleyMass,strands,motorTorque,bearingCoulomb,bearingViscous,g,inertia,effectiveInertia,gravityTorque:mass*g*radius/strands,mechanicalAdvantage:strands};
}
export function createPulley(p={}){return {p:pulleyParameters(p),theta:0,omega:0,loadY:0,time:0,alpha:0,torque:0};}
export function stepPulley(s,dt){if(!(Number.isFinite(dt)&&dt>0))throw Error('Invalid timestep');const p=s.p;const drive=p.motorTorque-p.gravityTorque-p.bearingViscous*s.omega;
 const friction=Math.abs(s.omega)<1e-8 && Math.abs(drive)<=p.bearingCoulomb?drive:Math.sign(s.omega||drive)*p.bearingCoulomb;
 s.torque=drive-friction;s.alpha=s.torque/p.effectiveInertia;s.omega+=s.alpha*dt;s.theta+=s.omega*dt;s.loadY=s.theta*p.radius/p.strands;s.time+=dt;return s;}
export function pulleyEnergy(s){const p=s.p;return {kinetic:.5*p.effectiveInertia*s.omega**2,potential:p.mass*p.g*s.loadY};}
