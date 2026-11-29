// G09: supported flat rectangle -> fixed-edge pivot tipping -> ballistic free body after a defined release angle.
// This deliberately models the loss of support as an explicit transition; no universal multi-contact collision solver.
import {Body} from './body.js';import {Vec2} from './vec2.js';import {createPedestal} from './pedestals.js';
import {assessPedestalTipping,createPedestalTippingState,stepPedestalTipping} from './pedestal-tipping.js';
export function makeTipping(p={}){
 const {mass=5,width=1.2,height=.4,support=.65,offset=.55,g=9.81,releaseAngle=.8}=p;
 if(![mass,width,height,support,offset,g,releaseAngle].every(Number.isFinite)||mass<=0||width<=0||height<=0||support<=0||g<=0||releaseAngle<=0||releaseAngle>=Math.PI/2)throw Error('Invalid tipping parameters');
 const b=new Body({m:mass,pos:new Vec2(offset,height/2)});b.configureGeometry({type:'rectangle',width,height});const pedestal=createPedestal({id:'support',x:0,topY:0,width:support,height:.5});
 const assessment=assessPedestalTipping(b,pedestal,g);return {p:{mass,width,height,support,offset,g,releaseAngle},body:b,pedestal,assessment,phase:assessment.equilibriumPossible?'supported':assessment.touching?'pivot':'uncontacted',pivot:assessment.touching&&!assessment.equilibriumPossible?createPedestalTippingState(b,pedestal,g):null,time:0};
}
export function stepTipping(s,dt){if(!Number.isFinite(dt)||dt<=0)throw Error('Invalid timestep');const b=s.body;
 if(s.phase==='pivot'){
  stepPedestalTipping(s.pivot,dt);
  if(Math.abs(b.angle)>=s.p.releaseAngle){s.phase='flight';const ox=b.pos.x-s.pivot.pivot.x,oy=b.pos.y-s.pivot.pivot.y;
   // Rigid pivot release velocity v=omega cross r.
   b.vel.x=-b.angularVelocity*oy;b.vel.y=b.angularVelocity*ox;}
 }else if(s.phase==='flight'){
  b.vel.y-=s.p.g*dt;b.pos.x+=b.vel.x*dt;b.pos.y+=b.vel.y*dt;b.angle+=b.angularVelocity*dt;
  if(b.pos.y<-1){s.phase='below-ground';}
 }
 s.time+=dt;return s;
}
