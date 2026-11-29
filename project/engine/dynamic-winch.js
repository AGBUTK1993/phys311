/* G06 dynamic winch. SI. Positive angle/omega winds rope and raises payload.
   Inextensible taut rope, fixed effective drum radius. No pulleys, slack, rope inertia,
   motor electrical circuit, torque ripple, or load-platform collisions. */
const finite=(x,k)=>{if(!Number.isFinite(x))throw new RangeError(`${k} finite required`)};
const positive=(x,k)=>{finite(x,k);if(x<=0)throw new RangeError(`${k} positive required`)};
const nonnegative=(x,k)=>{finite(x,k);if(x<0)throw new RangeError(`${k} nonnegative required`)};
export function makeWinch({drumMass=8,drumRadius=.2,drumInertia,loadMass=6,stallTorque=35,noLoadSpeed=12,viscousFriction=.3,bearingFriction=.4,gravity=9.81,initialHeight=1.2,initialOmega=0,command=1}={}){
 for(const [v,k] of [[drumMass,'drumMass'],[drumRadius,'drumRadius'],[loadMass,'loadMass'],[stallTorque,'stallTorque'],[noLoadSpeed,'noLoadSpeed']])positive(v,k);
 for(const [v,k] of [[viscousFriction,'viscousFriction'],[bearingFriction,'bearingFriction'],[gravity,'gravity'],[initialHeight,'initialHeight']])nonnegative(v,k);
 finite(initialOmega,'initialOmega');finite(command,'command');if(Math.abs(command)>1)throw new RangeError('command must be between -1 and 1');
 const I=drumInertia??.5*drumMass*drumRadius**2;positive(I,'drumInertia');
 return {drumMass,drumRadius,drumInertia:I,loadMass,stallTorque,noLoadSpeed,viscousFriction,bearingFriction,gravity,initialHeight,theta:0,omega:initialOmega,time:0,command,events:[],history:[],peakOmega:Math.abs(initialOmega),workMotor:0,workFriction:0};
}
export function winchSnapshot(w){return Object.freeze({time:w.time,theta:w.theta,omega:w.omega,height:w.initialHeight+w.drumRadius*w.theta,velocity:w.drumRadius*w.omega,command:w.command,peakOmega:w.peakOmega,events:w.events.map(x=>({...x})),energy:winchEnergy(w)});}
export function effectiveInertia(w){return w.drumInertia+w.loadMass*w.drumRadius*w.drumRadius;}
export function motorTorque(w){return w.command*w.stallTorque*Math.max(0,1-(Math.sign(w.command)*w.omega)/w.noLoadSpeed);}
export function winchForces(w){
 const motor=motorTorque(w),gravity=-w.loadMass*w.gravity*w.drumRadius;
 const viscous=-w.viscousFriction*w.omega;
 // Stick when almost stopped, if bearing resistance suffices.
 const tendency=motor+gravity+viscous;
 let bearing=0;
 if(Math.abs(w.omega)<1e-9 && Math.abs(tendency)<=w.bearingFriction) bearing=-tendency;
 else bearing=-w.bearingFriction*Math.sign(Math.abs(w.omega)>1e-9?w.omega:tendency);
 return {motor,gravity,viscous,bearing,net:motor+gravity+viscous+bearing};
}
export function winchEnergy(w){
 const kinetic=.5*effectiveInertia(w)*w.omega*w.omega;
 const potential=w.loadMass*w.gravity*(w.initialHeight+w.drumRadius*w.theta);
 return {kinetic,potential,total:kinetic+potential};
}
export function stepWinch(w,dt){positive(dt,'dt');if(dt>.02)throw new RangeError('dt must <= .02');
 const f=winchForces(w);const oldOmega=w.omega;
 w.omega+=dt*f.net/effectiveInertia(w);
 // Bearing stick crossing: do not artificially reverse due solely to static friction.
 if(oldOmega!==0&&w.omega*oldOmega<0 && Math.abs(f.motor+f.gravity+f.viscous)<=w.bearingFriction)w.omega=0;
 const dTheta=w.omega*dt;w.theta+=dTheta;w.time+=dt;
 w.workMotor+=f.motor*dTheta;w.workFriction+=(f.viscous+f.bearing)*dTheta;
 w.peakOmega=Math.max(w.peakOmega,Math.abs(w.omega));
 if(w.initialHeight+w.drumRadius*w.theta<0){
  const contactTheta=-w.initialHeight/w.drumRadius;
  w.theta=contactTheta;w.omega=0;
  if(!w.events.some(e=>e.type==='floor'))w.events.push({type:'floor',time:w.time});
 }
 if(!Number.isFinite(w.theta)||!Number.isFinite(w.omega))throw Error('nonfinite state');
 return { ...winchSnapshot(w),forces:f };
}
export function simulateWinch(w,duration,dt=.002){positive(duration,'duration');positive(dt,'dt');const n=Math.ceil(duration/dt);if(n>300000)throw RangeError('too many steps');for(let i=0;i<n;i++)stepWinch(w,duration/n);return winchSnapshot(w);}
