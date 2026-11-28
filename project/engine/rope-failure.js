/* Independent, tension-only rope failure for each rigid-body attachment.
 * SI units: newtons, metres. Once broken, a rope cannot transmit force.
 */
import {applyAttachmentSpring} from './attachment-spring.js';

export function createRopeFailureState(breakingStrength=32) {
  if (!Number.isFinite(breakingStrength)||breakingStrength<=0) throw new Error('Invalid rope breaking strength');
  return {breakingStrength,broken:false,peakTension:0,breakTime:null};
}

export function applyBreakableAttachment(body,localPoint,anchor,rope,{stiffness,restLength,time}) {
  if (!rope || !Number.isFinite(rope.breakingStrength)||rope.breakingStrength<=0 ||
      !Number.isFinite(stiffness)||stiffness<=0||!Number.isFinite(restLength)||restLength<=0||
      !Number.isFinite(time)||time<0) throw new Error('Invalid breakable rope inputs');
  if(rope.broken) return Object.freeze({tension:0,candidateTension:0,broken:true,justBroke:false});
  const point=body.localPointToWorld(localPoint);
  const length=Math.hypot(anchor.x-point.x,anchor.y-point.y);
  if(!Number.isFinite(length)) throw new Error('Non-finite rope length');
  const candidateTension=stiffness*Math.max(0,length-restLength);
  rope.peakTension=Math.max(rope.peakTension,candidateTension);
  // Compare predicted tension before applying force: a failed rope contributes zero force.
  if(candidateTension>rope.breakingStrength){
    rope.broken=true;rope.breakTime=time;
    return Object.freeze({tension:0,candidateTension,broken:true,justBroke:true});
  }
  const response=applyAttachmentSpring(body,localPoint,anchor,{stiffness,restLength});
  return Object.freeze({tension:response.tension,candidateTension,broken:false,justBroke:false});
}
