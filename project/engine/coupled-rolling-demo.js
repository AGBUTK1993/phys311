// G08: disk on a level prescribed support; horizontal force and the actual existing rolling-contact impulse solver.
import {Body} from './body.js';import {Vec2} from './vec2.js';import {createPedestal} from './pedestals.js';import {applyDiskRollingFriction} from './rolling-contact.js';
export function makeRolling(p={}){const {mass=3,radius=.3,muStatic=.7,muKinetic=.3,force=6,g=9.81,initialSpeed=0}=p;
 if(![mass,radius,muStatic,muKinetic,force,g,initialSpeed].every(Number.isFinite)||mass<=0||radius<=0||muStatic<muKinetic||muKinetic<0||g<0)throw Error('Invalid rolling parameters');
 const b=new Body({m:mass,pos:new Vec2(0,radius),vel:new Vec2(initialSpeed,0),radius});
 return {p:{mass,radius,muStatic,muKinetic,force,g,initialSpeed},body:b,pedestal:createPedestal({id:'demo',x:0,topY:0,width:1e6,height:.5}),time:0,contact:null};}
export function stepRolling(s,dt){if(!Number.isFinite(dt)||dt<=0)throw Error('Invalid timestep');const {body:b,p}=s;
 // Force impulse, then contact friction impulse; only on the supported, level surface.
 b.vel.x+=p.force/b.m*dt;
 s.contact=applyDiskRollingFriction(b,s.pedestal,{muStatic:p.muStatic,muKinetic:p.muKinetic,normalImpulse:b.m*p.g*dt});
 b.pos.x+=b.vel.x*dt;b.angle+=b.angularVelocity*dt;s.time+=dt;return s;}
export function rollingSlip(s){return s.body.vel.x+s.body.radius*s.body.angularVelocity;}
