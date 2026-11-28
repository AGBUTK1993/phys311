/* Isolated PHYS 311 / Phase 5E.5 prototype. SI units, y positive upward.
 * This module deliberately does NOT import the playable suspension world.
 * Rope model: ideal, massless, tension-only linear springs.
 * Surface model: immovable, horizontal, frictionless, discrete contacts.
 */
import { Body } from './engine/body.js';
import { createPedestal } from './engine/pedestals.js';
import { createRopeFailureState,applyBreakableAttachment } from './engine/rope-failure.js';
import { stepRigidBody } from './engine/rigid-body-integrator.js';
import { sampleRectanglePedestalContacts } from './engine/rectangle-contact-geometry.js';
import { resolveRectangleActiveContacts } from './engine/rectangle-contact-active-set.js';
import { correctRectanglePedestalPenetration } from './engine/rectangle-support-correction.js';
import {createPreservationState,updatePreservationState,preservationSnapshot,evaluateExperimentalDelivery} from './experimental-chamber-preservation.js';

export const EXP_DT = 1 / 240;
// Demonstration rig: shorter rope and supported starting equilibrium.
export const EXP_ROPE_REST_LENGTH = 1.25;
export const EXP_G = 9.81;
export const EXP_GEARS = Object.freeze([
  Object.freeze({id:'fine',label:'Fine',horizontal:0.28,vertical:0.22,accel:1.1}),
  Object.freeze({id:'normal',label:'Normal',horizontal:0.65,vertical:0.50,accel:2.8}),
  Object.freeze({id:'fast',label:'Fast',horizontal:1.00,vertical:0.78,accel:4.8})
]);
export const EXP_ATTACHMENTS = Object.freeze([{x: -0.4, y: 0}, {x: 0.4, y: 0}]);
const bounded = (v,a,b) => Math.max(a, Math.min(b,v));

export function createExperimentalState({narrow=false,artifactProfile='stone'}={}) {
  const body = new Body({m:2, name:'Experimental stone crate'});
  body.configureGeometry({type:'rectangle',width:1.2,height:0.25});
  // Static equilibrium for the symmetric, level two-rope suspension:
  // 2*k*(railY - bodyY - restLength) = m*g.
  // Starting at equilibrium avoids a drop onto the pedestal on Start.
  const startRailY=3;
  const startBodyY=startRailY-EXP_ROPE_REST_LENGTH-(body.m*EXP_G)/(2*24);
  body.pos.set(0,startBodyY);
  const pedestal = createPedestal({id:'experiment-pedestal',x:0,topY:0.6,width:narrow?0.6:2,height:0.4});
  return {
    body,pedestal,narrow, time:0,steps:0, paused:true,error:null,
    railX:0, railY:3, railVx:0, railVy:0, gear:'normal', rightOffset:0, tensions:[0,0], ropes:[createRopeFailureState(32),createRopeFailureState(32)], contactSteps:0,
    lastReaction:0, impacts:0, wasInContact:false, maxPenetration:0,
    preservation:createPreservationState(artifactProfile),
    controls:{left:false,right:false,up:false,down:false}
  };
}

export function stepExperimentalState(s,dt=EXP_DT) {
  if (!Number.isFinite(dt)||dt<=0) throw new Error('Invalid experimental timestep');
  const b=s.body;
  const gear=EXP_GEARS.find(g=>g.id===s.gear) || EXP_GEARS[1];
  const targetVx=(Number(s.controls.right)-Number(s.controls.left))*gear.horizontal;
  const targetVy=(Number(s.controls.up)-Number(s.controls.down))*gear.vertical;
  const approach=(current,target,limit)=>current+bounded(target-current,-limit,limit);
  s.railVx=approach(s.railVx,targetVx,gear.accel*dt);
  s.railVy=approach(s.railVy,targetVy,gear.accel*dt);
  const oldX=s.railX, oldY=s.railY;
  s.railX=bounded(s.railX+s.railVx*dt,-2.2,2.2);
  s.railY=bounded(s.railY+s.railVy*dt,2.35,3.5);
  if(s.railX===oldX && Math.abs(s.railX)>=2.2-1e-10)s.railVx=0;
  if(s.railY===oldY && (s.railY<=2.35+1e-10 || s.railY>=3.5-1e-10))s.railVy=0;
  b.force.y-=b.m*EXP_G;
  // Mild viscous air damping; prevents endless spring oscillation.
  b.force.x-=2.5*b.vel.x;
  b.force.y-=2.5*b.vel.y;
  b.applyTorque(-0.7*b.angularVelocity);
  const anchors=EXP_ATTACHMENTS.map((p,i)=>({x:s.railX+p.x,y:s.railY+(i===1?s.rightOffset:0)}));
  s.tensions=EXP_ATTACHMENTS.map((p,i)=>applyBreakableAttachment(b,p,anchors[i],s.ropes[i],{
    stiffness:24,restLength:EXP_ROPE_REST_LENGTH,time:s.time+dt
  }).tension);
  stepRigidBody(b,dt);
  const contacts=sampleRectanglePedestalContacts(b,s.pedestal);
  const touching=contacts.length>0;
  const incomingSpeed=touching?Math.min(...contacts.map(c=>c.normalSpeed)):0;
  s.lastReaction=0;
  let impulse=0;
  if(touching){
    const collision=resolveRectangleActiveContacts(b,contacts,{restitution:0});
    impulse=collision.totalNormalImpulse;
    s.lastReaction=impulse/dt;
    const correction=correctRectanglePedestalPenetration(b,s.pedestal);
    s.maxPenetration=Math.max(s.maxPenetration,correction.remainingMaximumPenetration);
    s.contactSteps++;
    if(!s.wasInContact && contacts.some(c=>c.normalSpeed< -0.1)) s.impacts++;
  }
  // Use geometric separation with hysteresis to avoid re-counting resting contact.
  const halfHeight=b.geometry.height/2;
  const angularExtent=Math.abs(Math.sin(b.angle))*b.geometry.width/2+Math.abs(Math.cos(b.angle))*halfHeight;
  const withinX=b.pos.x+0.6>=s.pedestal.xMin && b.pos.x-0.6<=s.pedestal.xMax;
  const gap=withinX ? b.pos.y-angularExtent-s.pedestal.topY : 1;
  updatePreservationState(s.preservation,{time:s.time+dt,
    separation:touching?-Math.max(0,...contacts.map(c=>c.penetration)):Math.max(0,gap),
    normalSpeed:touching?incomingSpeed:0,normalImpulse:impulse,mass:b.m});
  s.wasInContact=touching;
  s.time+=dt;s.steps++;
  if(![b.pos.x,b.pos.y,b.vel.x,b.vel.y,b.angle,b.angularVelocity,s.lastReaction,...s.tensions].every(Number.isFinite)){
    throw new Error('Non-finite experimental dynamics');
  }
  return s;
}

export function experimentalSnapshot(s){
  const b=s.body;
  return Object.freeze({time:s.time,x:b.pos.x,y:b.pos.y,vx:b.vel.x,vy:b.vel.y,
    angle:b.angle,omega:b.angularVelocity,railX:s.railX,railY:s.railY,
    railVx:s.railVx,railVy:s.railVy,gear:s.gear,rightOffset:s.rightOffset,
    tensionLeft:s.tensions[0],tensionRight:s.tensions[1],
    ropes:Object.freeze(s.ropes.map(r=>Object.freeze({broken:r.broken,breakTime:r.breakTime,peakTension:r.peakTension,breakingStrength:r.breakingStrength}))),
    ropeFailure:s.ropes.some(r=>r.broken),
    contactSteps:s.contactSteps,impacts:s.impacts,reaction:s.lastReaction,
    maxPenetration:s.maxPenetration,narrow:s.narrow,error:s.error,
    preservation:preservationSnapshot(s.preservation),
    delivery:evaluateExperimentalDelivery(s.preservation,{body:b,pedestal:s.pedestal,ropeTensions:s.tensions})});
}
