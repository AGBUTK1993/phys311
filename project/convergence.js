// Assignment 13: headless, fixed-duration convergence study of the actual
// playable suspension model. Run: node project/convergence.js
import { SuspensionWorld } from './engine/suspension.js';

const T_END = 10; // seconds; support fixed, damping absent
const STEP_COUNTS = [600,1200,2400,4800,9600];
const run = (n) => {
  const w = new SuspensionWorld();
  w.conservativeMode=true; w.dampingRate=0;
  w.theta=0.2; w.omega=0; w.supportTarget=w.anchor.pos.x;
  w.updateBodyState();
  const dt=T_END/n;
  for(let k=0;k<n;k++) w.step(dt);
  if(w.stoppedForSlack || !Number.isFinite(w.theta)) throw new Error('Invalid suspension state');
  return {dt, theta:w.theta, omega:w.omega, energy:0.5*w.load.m*(w.length*w.omega)**2+w.load.m*w.g*w.length*(1-Math.cos(w.theta))};
};
const rows=STEP_COUNTS.map(run);
const ref=rows.at(-1).theta;
console.log('Convergence of suspension angle theta at t =',T_END,'s (fixed support, no damping, Velocity-Verlet-like angular step)');
console.log('dt(s)\ttheta(rad)\t|theta-theta_ref|(rad)\terror ratio to previous');
for(let i=0;i<rows.length;i++) {
 const r=rows[i], error=Math.abs(r.theta-ref);
 const previous=i?Math.abs(rows[i-1].theta-ref):NaN;
 const ratio= i&&error>0?previous/error:NaN;
 console.log([r.dt.toPrecision(9),r.theta.toPrecision(13),error.toExponential(8),Number.isFinite(ratio)?ratio.toFixed(6):'—'].join('\t'));
}
const e0=0.5*2*(3*0)**2+2*9.81*3*(1-Math.cos(0.2));
console.log('Relative final energy error, finest dt (%):', (100*Math.abs(rows.at(-1).energy-e0)/e0).toPrecision(9));
console.log('Estimated order from first three coarse errors: ',Math.log2(Math.abs(rows[0].theta-ref)/Math.abs(rows[1].theta-ref)).toPrecision(8));
