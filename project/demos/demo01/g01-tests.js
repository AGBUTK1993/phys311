import { computeMassDistribution as mass, createDistributedBody, designPointToBodyLocal, designPointToWorld } from '../../engine/mass-distribution.js';
import { stepRigidBody } from '../../engine/rigid-body-integrator.js';
const close=(a,b,t=1e-9)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
export function runG01Tests(){
  const tests=[];
  const add=(name,fn)=>{try{const r=fn();tests.push({name,pass:r.pass===true,observed:String(r.observed),expected:String(r.expected)});}catch(e){tests.push({name,pass:false,observed:`ERROR: ${e.message}`,expected:'No exception'});}};
  const base={width:2,height:1,mass:4};
  const build=(inclusions=[])=>mass({substrate:base,inclusions});
  add('Uniform rectangle COM at geometric centre',()=>{const d=build();return {pass:close(d.com.x,0)&&close(d.com.y,0),observed:JSON.stringify(d.com),expected:'(0, 0) m'};});
  add('Uniform rectangle inertia matches m(w²+h²)/12',()=>{const d=build();return {pass:close(d.inertia,5/3),observed:d.inertia,expected:'1.6666667 kg m²'};});
  add('Off-centre inclusion produces expected COM',()=>{const d=build([{mass:2,x:1,y:0}]);return {pass:close(d.mass,6)&&close(d.com.x,1/3),observed:`M=${d.mass}, COM=${d.com.x}`,expected:'6 kg, +1/3 m'};});
  add('Parallel-axis theorem gives expected inertia',()=>{const d=build([{mass:2,x:1,y:0}]);return {pass:close(d.inertia,3),observed:d.inertia,expected:'3 kg m²'};});
  add('Inertia about design origin matches direct sum',()=>{const d=build([{mass:2,x:1,y:0}]);return {pass:close(d.inertiaAtOrigin,11/3),observed:d.inertiaAtOrigin,expected:'11/3 kg m²'};});
  add('Symmetric additions cancel COM displacement',()=>{const d=build([{mass:2,x:-1,y:0},{mass:2,x:1,y:0}]);return {pass:close(d.com.x,0)&&close(d.inertia,17/3),observed:`COM=${d.com.x}, I=${d.inertia}`,expected:'COM=0, I=17/3'};});
  add('Arbitrary two-axis weighted COM',()=>{const d=build([{mass:2,x:1,y:.5},{mass:1,x:-.5,y:-.25}]);return {pass:close(d.com.x,1.5/7)&&close(d.com.y,.75/7),observed:JSON.stringify(d.com),expected:'(1.5/7, 0.75/7)'};});
  add('Body mass/inertia use composite results',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d);return {pass:close(b.m,6)&&close(b.inertia,3)&&close(b.invInertia,1/3),observed:`m=${b.m}; I=${b.inertia}`,expected:'m=6, I=3'};});
  add('Attachment transforms subtract COM offset',()=>{const d=build([{mass:2,x:1,y:0}]);const p=designPointToBodyLocal(d,{x:1,y:0});return {pass:close(p.x,2/3)&&close(p.y,0),observed:JSON.stringify(p),expected:'(2/3, 0)'};});
  add('World attachment respects body rotation and COM',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d,{x:2,y:3});b.angle=Math.PI/2;const p=designPointToWorld(b,{x:1,y:0});return {pass:close(p.x,2)&&close(p.y,3+2/3),observed:JSON.stringify(p),expected:'(2, 3+2/3)'};});
  add('Force through COM yields zero torque',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d);b.applyForceAtLocalPoint({x:0,y:12},{x:0,y:0});return {pass:close(b.torque,0)&&close(b.force.y,12),observed:`tau=${b.torque}, Fy=${b.force.y}`,expected:'0 Nm, 12 N'};});
  add('Same design-point force produces offset torque',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d);b.applyForceAtLocalPoint({x:0,y:12},designPointToBodyLocal(d,{x:0,y:0}));return {pass:close(b.torque,-4),observed:b.torque,expected:'-4 Nm'};});
  add('Composite inertia controls angular acceleration',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d);b.applyTorque(6);stepRigidBody(b,.01);return {pass:close(b.angularAcceleration,2)&&close(b.angularVelocity,.02),observed:`alpha=${b.angularAcceleration}, omega=${b.angularVelocity}`,expected:'2 rad/s², .02 rad/s'};});
  add('Translation responds to full composite mass',()=>{const d=build([{mass:2,x:1,y:0}]),b=createDistributedBody(d);b.force.x=12;stepRigidBody(b,.01);return {pass:close(b.acc.x,2)&&close(b.vel.x,.02),observed:`ax=${b.acc.x}, vx=${b.vel.x}`,expected:'2 m/s², .02 m/s'};});
  add('Translating reference origin preserves physics',()=>{const a=mass({substrate:base,inclusions:[{mass:2,x:1,y:.2}]}),b=mass({substrate:{...base,x:5,y:-3},inclusions:[{mass:2,x:6,y:-2.8}]});return {pass:close(a.mass,b.mass)&&close(a.inertia,b.inertia)&&close(b.com.x-a.com.x,5)&&close(b.com.y-a.com.y,-3),observed:`Ia=${a.inertia}, Ib=${b.inertia}`,expected:'Same I and m; COM shifted (5,-3)'};});
  add('Invalid negative mass rejected',()=>{let rejected=false;try{build([{mass:-1,x:0,y:0}]);}catch{rejected=true;}return {pass:rejected,observed:rejected,expected:'true'};});
  add('Invalid nonfinite position rejected',()=>{let rejected=false;try{build([{mass:1,x:Infinity,y:0}]);}catch{rejected=true;}return {pass:rejected,observed:rejected,expected:'true'};});
  add('Empty inclusion list remains compatible with uniform model',()=>{const d=build(),b=createDistributedBody(d);return {pass:close(b.inertia,4*5/12)&&close(b.m,4),observed:`I=${b.inertia}`,expected:'5/3 kg m²'};});
  return {passed:tests.filter(t=>t.pass).length,total:tests.length,tests};
}
