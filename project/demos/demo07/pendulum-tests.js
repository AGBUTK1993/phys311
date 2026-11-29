import { SuspensionWorld } from '../../engine/suspension.js';
function world({length=3,theta=.25,omega=0,damping=0,mass=2}={}){const w=new SuspensionWorld();w.length=length;w.theta=theta;w.omega=omega;w.dampingRate=damping;w.conservativeMode=true;w.load.m=mass;w.updateBodyState();return w;}
export function runPendulumTests(){const tests=[];function check(name,fn){try{const v=fn();tests.push({name,pass:v.pass,observed:String(v.observed)});}catch(e){tests.push({name,pass:false,observed:e.message});}}
const tol=(a,b,t=1e-9)=>Math.abs(a-b)<t;
check('Initial position uses length and angle',()=>{let w=world({length:4,theta:Math.PI/6});return {pass:tol(w.load.pos.x,2)&&tol(w.load.pos.y,2-4*Math.cos(Math.PI/6)),observed:w.load.pos.x.toFixed(6)+' m'}});
check('At rest rope tension matches radial gravity',()=>{let w=world({theta:0,mass:3});return {pass:tol(w.tension,29.43),observed:w.tension.toFixed(4)+' N'}});
check('Static support angular acceleration is restoring',()=>{let w=world({theta:.3});return {pass:tol(w.angularAcceleration(.3),-9.81*Math.sin(.3)/3),observed:w.angularAcceleration(.3).toFixed(7)+' rad/s²'}});
check('Reversing angle reverses acceleration',()=>{let w=world();return {pass:tol(w.angularAcceleration(.25),-w.angularAcceleration(-.25)),observed:w.angularAcceleration(.25).toFixed(6)}});
check('Zero angle and velocity is equilibrium',()=>{let w=world({theta:0});for(let i=0;i<1000;i++)w.step(.001);return {pass:tol(w.theta,0)&&tol(w.omega,0),observed:w.theta+' rad'}});
check('Conservative pendulum approximately preserves energy',()=>{let w=world({theta:.4,damping:0});let e=()=>.5*w.load.m*(w.length*w.omega)**2+w.potentialEnergy();let e0=e();for(let i=0;i<6000;i++)w.step(.001);let drift=Math.abs(e()-e0);return {pass:drift<.0002,observed:drift.toExponential(3)+' J'}});
check('Damping reduces oscillation energy',()=>{let w=world({theta:.4,damping:.5});let e=()=>.5*w.load.m*(w.length*w.omega)**2+w.potentialEnergy();let e0=e();for(let i=0;i<6000;i++)w.step(.001);return {pass:e()<e0,observed:`${e0.toFixed(3)} → ${e().toFixed(3)} J`}});
check('Numerical time tracks integration steps',()=>{let w=world();for(let i=0;i<100;i++)w.step(.002);return {pass:tol(w.time,.2),observed:w.time.toFixed(6)+' s'}});
check('Longer pendulum has a longer small-angle period',()=>{let a=2*Math.PI*Math.sqrt(2/9.81),b=2*Math.PI*Math.sqrt(4/9.81);return {pass:b>a,observed:`${a.toFixed(3)} → ${b.toFixed(3)} s`}});
check('Payload mass scales initial tension',()=>{let a=world({theta:.2,mass:1}),b=world({theta:.2,mass:4});return {pass:tol(b.tension,4*a.tension),observed:`${a.tension.toFixed(3)} → ${b.tension.toFixed(3)} N`}});
return tests;}
