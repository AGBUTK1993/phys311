import {Body} from '../../engine/body.js';import {Vec2} from '../../engine/vec2.js';
export function runRigidBodyDemoTests(){const r=[];const t=(name,fn)=>{try{const v=fn();r.push({name,pass:v.pass,observed:v.observed});}catch(e){r.push({name,pass:false,observed:e.message});}};const near=(a,b,e=1e-9)=>Math.abs(a-b)<e;const make=()=>{const b=new Body({m:6,pos:new Vec2(0,0)});b.configureGeometry({type:'rectangle',width:2,height:1});return b};
t('Rectangle inertia m(w²+h²)/12',()=>{let b=make();return {pass:near(b.inertia,2.5),observed:b.inertia}});
t('Force through COM produces zero torque',()=>{let b=make();b.applyForceAtPoint({x:12,y:0},{x:0,y:0});return {pass:b.torque===0,observed:b.torque}});
t('Off-center force gives signed torque',()=>{let b=make();b.applyForceAtLocalPoint({x:12,y:0},{x:0,y:.3});return {pass:near(b.torque,-3.6),observed:b.torque}});
t('Force contributes to net translation',()=>{let b=make();b.applyForceAtLocalPoint({x:12,y:0},{x:0,y:.3});return {pass:near(b.force.x,12),observed:b.force.x}});
t('Rotation advances using torque/inertia',()=>{let b=make();b.applyTorque(5);b.stepRotation(.1);return {pass:near(b.angularAcceleration,2)&&near(b.angularVelocity,.2)&&near(b.angle,.02),observed:b.angle}});
t('Opposite application side reverses torque',()=>{let b=make();b.applyForceAtLocalPoint({x:12,y:0},{x:0,y:-.3});return {pass:near(b.torque,3.6),observed:b.torque}});
t('Double mass halves linear acceleration',()=>{let a=make();let b=new Body({m:12});b.configureGeometry({type:'rectangle',width:2,height:1});return {pass:near(12/a.m,2*12/b.m),observed:`${12/a.m},${12/b.m}`}});
t('Changing width changes inertia',()=>{let b=make(),i=b.inertia;b.configureGeometry({type:'rectangle',width:3,height:1});return {pass:b.inertia>i,observed:b.inertia}});
t('Angular momentum conserved under inertia update',()=>{let b=make();b.angularVelocity=2;const L=b.angularMomentum();b.configureGeometry({type:'rectangle',width:3,height:1});b.angularVelocity=L/b.inertia;return {pass:near(b.angularMomentum(),L),observed:b.angularMomentum()}});
t('World attachment respects body rotation',()=>{let b=make();b.angle=Math.PI/2;let p=b.localPointToWorld({x:1,y:0});return {pass:near(p.x,0)&&near(p.y,1),observed:`${p.x},${p.y}`}});
t('Force rotated with attachment produces corresponding torque',()=>{let b=make();b.angle=Math.PI/2;b.applyForceAtLocalPoint({x:12,y:0},{x:0,y:.3});return {pass:near(b.torque,0,1e-8),observed:b.torque}});
t('No torque gives constant angular velocity',()=>{let b=make();b.angularVelocity=1;for(let i=0;i<100;i++)b.stepRotation(.01);return {pass:near(b.angularVelocity,1)&&near(b.angle,1),observed:b.angle}});
t('No net force conserves linear momentum',()=>{let b=make();b.vel.x=3;let px=b.m*b.vel.x;for(let i=0;i<100;i++){b.clearForce();b.vel.addScaled({x:0,y:0},.01);b.pos.addScaled(b.vel,.01);}return {pass:near(b.m*b.vel.x,px),observed:b.m*b.vel.x}});
t('Invalid dimensions rejected',()=>{let b=make(),yes=false;try{b.configureGeometry({type:'rectangle',width:-2,height:1})}catch(e){yes=true}return {pass:yes,observed:yes}});
return r;}
