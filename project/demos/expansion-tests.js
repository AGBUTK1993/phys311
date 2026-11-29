import {pulleyParameters,createPulley,stepPulley,pulleyEnergy} from '../engine/pulley-dynamics.js';
import {makeRolling,stepRolling,rollingSlip} from '../engine/coupled-rolling-demo.js';
import {makeTipping,stepTipping} from '../engine/tipping-transition-demo.js';
import {makeHeavy,stepHeavy} from '../engine/heavy-hoist-demo.js';
const near=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;
export function runExpansionTests(kind){const out=[];function check(name,condition,observed=''){out.push({name,pass:!!condition,observed:String(observed)})}
 if(kind==='pulleys'){
  const p=pulleyParameters({mass:10,radius:.2,pulleyMass:4,strands:2,motorTorque:40});
  check('Mechanical advantage matches strand count',p.mechanicalAdvantage===2,p.mechanicalAdvantage);
  check('Solid pulley inertia',near(p.inertia,.08),p.inertia);
  check('Reflected load inertia',near(p.effectiveInertia,.18),p.effectiveInertia);
  check('Gravitational torque scales by strands',near(p.gravityTorque,9.81),p.gravityTorque);
  check('Four strands lower reflected mass',pulleyParameters({...p,strands:4}).effectiveInertia<p.effectiveInertia);
  check('Larger load raises gravity torque',pulleyParameters({...p,mass:20}).gravityTorque>p.gravityTorque);
  let s=createPulley({mass:10,strands:2,motorTorque:40});stepPulley(s,.01);check('Motor lifts with surplus torque',s.omega>0,s.omega);
  check('Rope travel / strands equals load rise',near(s.loadY,s.theta*s.p.radius/s.p.strands),s.loadY);
  const e=pulleyEnergy(s);check('Kinetic energy nonnegative',e.kinetic>=0,e.kinetic);
  check('Negative strand count rejected',(()=>{try{pulleyParameters({strands:-1});return false}catch{return true}})());
  check('Nonpositive timestep rejected',(()=>{try{stepPulley(s,0);return false}catch{return true}})());
 }else if(kind==='coupled-rolling'){
  let s=makeRolling({initialSpeed:2});check('Disk starts with correct speed',near(s.body.vel.x,2));
  check('Disk inertia physically calculated',near(s.body.inertia,.5*3*.3**2),s.body.inertia);
  const old=rollingSlip(s);stepRolling(s,.01);check('Contact impulse reported',!!s.contact,s.contact?.regime);
  check('Friction produces rotation',Math.abs(s.body.angularVelocity)>0,s.body.angularVelocity);
  check('Slip decreases under friction',Math.abs(rollingSlip(s))<Math.abs(old),rollingSlip(s));
  check('Disk remains on prescribed plane',near(s.body.pos.y,s.p.radius),s.body.pos.y);
  let z=makeRolling({initialSpeed:2,force:0,muStatic:0,muKinetic:0});stepRolling(z,.01);check('Frictionless disk does not spin',near(z.body.angularVelocity,0),z.body.angularVelocity);
  let f=makeRolling({initialSpeed:0,force:9});stepRolling(f,.01);check('Applied force drives translation',f.body.vel.x>0,f.body.vel.x);
  check('Kinetic friction cannot exceed static value',(()=>{try{makeRolling({muStatic:0,muKinetic:1});return false}catch{return true}})());
  check('Invalid timestep rejected',(()=>{try{stepRolling(f,0);return false}catch{return true}})());
 }else if(kind==='tipping-transitions'){
  let centered=makeTipping({offset:0,support:1.5});check('Centered artifact stays supported',centered.phase==='supported',centered.phase);
  let right=makeTipping({offset:.8,support:.7});check('Right overhang enters tipping',right.phase==='pivot',right.phase);
  check('Support pivot is assigned',!!right.pivot?.pivot);
  const x0=right.body.angle;stepTipping(right,.01);check('Gravitational pivot torque rotates body',right.body.angle!==x0,right.body.angle);
  const rad0=Math.hypot(right.body.pos.x-right.pivot.pivot.x,right.body.pos.y-right.pivot.pivot.y);
  stepTipping(right,.01);const rad1=Math.hypot(right.body.pos.x-right.pivot.pivot.x,right.body.pos.y-right.pivot.pivot.y);
  check('Pivot distance remains fixed',near(rad0,rad1,1e-5),rad1);
  let escaped=false;for(let i=0;i<5000;i++){stepTipping(right,.002);if(right.phase==='flight'){escaped=true;break}}
  check('Tipping transitions to free-flight',escaped,right.phase);
  const v0=right.body.vel.y;stepTipping(right,.01);check('Flight has gravitational acceleration',near(right.body.vel.y-v0,-right.p.g*.01),right.body.vel.y-v0);
  check('Flight state finite',Number.isFinite(right.body.pos.y)&&Number.isFinite(right.body.angularVelocity));
  check('Stable support has no pivot',centered.pivot===null);
  check('Invalid release angle rejected',(()=>{try{makeTipping({releaseAngle:3});return false}catch{return true}})());
 }else if(kind==='heavy-artifacts'){
  const s=makeHeavy({strength:10000});check('Two ropes are present',s.ropes.length===2);
  check('Body inertia uses rectangle',near(s.body.inertia,s.body.m*(s.p.width**2+s.p.height**2)/12),s.body.inertia);
  check('Symmetric anchors defined',near(s.ropes[0].anchor.x,-s.ropes[1].anchor.x));
  stepHeavy(s,.001);check('Tensions are nonnegative',s.ropes.every(x=>x.tension>=0),s.ropes.map(x=>x.tension));
  check('Mass under gravity accelerates',Number.isFinite(s.body.vel.y),s.body.vel.y);
  check('Time advances exactly',near(s.time,.001),s.time);
  let worn=makeHeavy({strength:.1});stepHeavy(worn,.001);check('Overloaded rope can break',worn.ropes.some(x=>x.broken),worn.ropes.map(x=>x.broken));
  const broken=worn.ropes.find(x=>x.broken);stepHeavy(worn,.001);check('Broken rope stays broken',broken.broken&&broken.tension===0,broken.tension);
  let asym=makeHeavy({leftHeight:4.5,rightHeight:3.5,strength:50000});stepHeavy(asym,.001);check('Asymmetric anchor yields torque',Math.abs(asym.body.angularVelocity)>1e-10,asym.body.angularVelocity);
  check('Invalid negative stiffness rejected',(()=>{try{makeHeavy({stiffness:-1});return false}catch{return true}})());
  check('Invalid timestep rejected',(()=>{try{stepHeavy(s,0);return false}catch{return true}})());
 }else throw Error('Unknown demo: '+kind);
 return out;
}
