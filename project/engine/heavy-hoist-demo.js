// G10: rigid rectangular artifact supported by two tension-only viscoelastic ropes.
// Reuses the existing Body force-at-attachment and rotation methods. No pulley coupling or collision here.
import {Body} from './body.js';import {Vec2} from './vec2.js';
export function makeHeavy(p={}){
 const {mass=120,width=2.4,height=.6,offset=0,leftHeight=3.5,rightHeight=3.5,stiffness=6000,damping=180,restLength=1.8,strength=2200,g=9.81}=p;
 if(![mass,width,height,offset,leftHeight,rightHeight,stiffness,damping,restLength,strength,g].every(Number.isFinite)||mass<=0||width<=0||height<=0||stiffness<=0||damping<0||restLength<=0||strength<=0||g<=0)throw Error('Invalid heavy hoist parameters');
 const b=new Body({m:mass,pos:new Vec2(offset,1.25),vel:new Vec2(0,0)});b.configureGeometry({type:'rectangle',width,height});
 const dx=.4*width;const ropes=[{anchor:{x:-dx,y:leftHeight},local:{x:-dx,y:height/2},broken:false,tension:0},{anchor:{x:dx,y:rightHeight},local:{x:dx,y:height/2},broken:false,tension:0}];
 return {p:{mass,width,height,offset,leftHeight,rightHeight,stiffness,damping,restLength,strength,g},body:b,ropes,time:0};
}
export function stepHeavy(s,dt){if(!Number.isFinite(dt)||dt<=0)throw Error('Invalid timestep');const b=s.body,p=s.p;b.clearForce();b.clearTorque();b.applyForceAtPoint({x:0,y:-p.mass*p.g},{x:b.pos.x,y:b.pos.y});
 for(const rope of s.ropes){rope.tension=0;if(rope.broken)continue;const pt=b.localPointToWorld(rope.local),rx=rope.anchor.x-pt.x,ry=rope.anchor.y-pt.y,length=Math.hypot(rx,ry);if(length<1e-9)continue;
  const ux=rx/length,uy=ry/length;const ox=pt.x-b.pos.x,oy=pt.y-b.pos.y;
  const vx=b.vel.x-b.angularVelocity*oy,vy=b.vel.y+b.angularVelocity*ox;
  const stretchRate=-(vx*ux+vy*uy);
  const tension=Math.max(0,p.stiffness*(length-p.restLength)+p.damping*stretchRate);
  if(tension>p.strength){rope.broken=true;continue;}rope.tension=tension;b.applyForceAtPoint({x:tension*ux,y:tension*uy},pt);
 }
 b.vel.x+=b.force.x/b.m*dt;b.vel.y+=b.force.y/b.m*dt;b.pos.x+=b.vel.x*dt;b.pos.y+=b.vel.y*dt;
 b.stepRotation(dt);s.time+=dt;return s;
}
