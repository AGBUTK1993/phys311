import {Body} from '../../engine/body.js';
import {Vec2} from '../../engine/vec2.js';
import {createPedestal} from '../../engine/pedestals.js';
import {applyPedestalSlidingFriction as friction} from '../../engine/contact-friction.js';
const near=(a,b,t=1e-8)=>Math.abs(a-b)<=t;
export function runFrictionTests(){
 const rows=[]; const run=(name,fn)=>{try{let r=fn();rows.push({name,pass:r.pass,observed:String(r.observed)})}catch(e){rows.push({name,pass:false,observed:e.message})}};
 const build=(f=0,v=0,x=0)=>{let b=new Body({m:2,radius:.2,pos:new Vec2(x,.2),vel:new Vec2(v,0)});b.force.x=f;return b};
 const p=createPedestal({id:'flat',x:0,topY:0,width:6,height:.5});
 const call=(b,ms=.5,mk=.3,dt=.01)=>friction(b,p,{muStatic:ms,muKinetic:mk,normalForce:2*9.81,dt});
 run('Static friction balances a subthreshold force',()=>{let b=build(4),r=call(b);return {pass:r.regime==='static'&&near(b.force.x,0)&&near(r.frictionFx,-4),observed:`${r.regime}: ${r.frictionFx} N`}});
 run('Static threshold holds at equality',()=>{let b=build(9.81),r=call(b);return {pass:r.regime==='static'&&near(b.force.x,0),observed:r.regime}});
 run('Above threshold enters kinetic regime',()=>{let b=build(12),r=call(b);return {pass:r.regime==='kinetic'&&near(r.frictionFx,-.3*19.62),observed:`${r.regime}: ${r.frictionFx} N`}});
 run('Sliding right produces leftward friction',()=>{let r=call(build(0,1));return {pass:r.frictionFx<0,observed:r.frictionFx}});
 run('Sliding left produces rightward friction',()=>{let r=call(build(0,-1));return {pass:r.frictionFx>0,observed:r.frictionFx}});
 run('Kinetic friction scales with normal force',()=>{let a=call(build(0,2),.5,.2),b=call(build(0,2),.5,.4);return {pass:near(b.frictionFx,2*a.frictionFx),observed:`${a.frictionFx}, ${b.frictionFx}`}});
 run('No friction when both coefficients zero',()=>{let r=call(build(4,2),0,0);return {pass:near(r.frictionFx,0),observed:r.frictionFx}});
 run('Stopping rule prevents timestep reversal',()=>{let b=build(0,.003),r=call(b,.5,.3,.01);let next=b.vel.x+b.force.x/b.m*.01;return {pass:r.regime==='stopping'&&near(next,0),observed:`${r.regime}, vnext=${next}`}});
 run('Static hold after velocity becomes zero',()=>{let b=build(1,0),r=call(b);return {pass:r.regime==='static',observed:r.regime}});
 run('No contact above surface',()=>{let b=build(3);b.pos.y=1;return {pass:call(b)===null&&near(b.force.x,3),observed:'none'}});
 run('No contact beyond pedestal',()=>{let b=build(3,0,4);return {pass:call(b)===null,observed:'none'}});
 run('Rotation is rejected in translation-only model',()=>{let b=build(0);b.angularVelocity=1;let ok=false;try{call(b)}catch{ok=true}return {pass:ok,observed:ok}});
 run('Invalid friction ordering rejected',()=>{let ok=false;try{call(build(0),.2,.5)}catch{ok=true}return {pass:ok,observed:ok}});
 run('Invalid timestep rejected',()=>{let ok=false;try{call(build(0),.5,.3,0)}catch{ok=true}return {pass:ok,observed:ok}});
 run('Doubling mass doubles static limit',()=>{let b=build(10);b.m=4;b.invMass=.25;let r=friction(b,p,{muStatic:.5,muKinetic:.3,normalForce:4*9.81,dt:.01});return {pass:r.regime==='static'&&near(r.staticLimit,19.62),observed:r.staticLimit}});
 run('Force response obeys F=ma',()=>{let b=build(12),r=call(b);return {pass:near(b.force.x/b.m,(12-.3*19.62)/2),observed:b.force.x/b.m}});
 return rows;
}
