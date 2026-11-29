// Assignment 13 supplemental reproducible measurements.
// Run: node project/final-validation-headless.js
import { SuspensionWorld } from './engine/suspension.js';
const DT=1/240, M=2, L=3,G=9.81;
const energy=w=>.5*w.load.m*(w.length*w.omega)**2+w.load.m*w.g*w.length*(1-Math.cos(w.theta));
function run(damping,tEnd=60,theta0=.2){
 let w=new SuspensionWorld();w.conservativeMode=true;w.dampingRate=damping;w.theta=theta0;w.omega=0;w.updateBodyState();
 const e0=energy(w); let maxDrift=0,loss=0,crossings=[];
 for(let i=0;i<Math.round(tEnd/DT);i++){
  const prev=w.theta,t=w.time,omegaOld=w.omega;
  w.step(DT);
  if(w.stoppedForSlack)throw Error('slack');
  maxDrift=Math.max(maxDrift,Math.abs(energy(w)-e0)/Math.max(e0,1e-30));
  loss+=M*L*L*damping*(.5*(omegaOld**2+w.omega**2))*DT;
  if(prev>0&&w.theta<=0)crossings.push(t+DT*prev/(prev-w.theta));
 }
 const per=(crossings.at(-1)-crossings[0])/(crossings.length-1);
 return {initialEnergy:e0,finalEnergy:energy(w),maxDriftPercent:100*maxDrift,period:per,crossings:crossings.length,integratedDissipation:loss,energyLost:e0-energy(w),ledgerResidual:e0-energy(w)-loss};
}
const conservative=run(0,60,.05), damped=run(.35,60,.2), stressed=run(0,60,1.2);
const prediction=2*Math.PI*Math.sqrt(L/G);
console.log(JSON.stringify({configuration:'fixed support; dt=1/240 s; model angular step; 60 simulated s',conservative,analytic:{smallAnglePeriod:prediction,measured:conservative.period,relativeErrorPercent:100*Math.abs(conservative.period-prediction)/prediction},damped,stressLargeAngle:stressed},null,2));
