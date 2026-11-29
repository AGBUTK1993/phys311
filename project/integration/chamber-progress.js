/* The Burial Shaft · Integrated Hoist completion records.
 * Separate from all tutorial and Advanced Hoist saves.
 * This module contains no DOM or simulation code and is independently testable.
 */
export const INTEGRATED_PROGRESS_KEY = 'burial-shaft:integrated-hoist:v1';
const id = 'integrated-hoist';
const finite = Number.isFinite;
export function evaluateDelivery({time,boardY,boardHalfHeight,pedestalTop,verticalSpeed,angularSpeed,retained,broken,fallen} = {}) {
 const landed=[boardY,boardHalfHeight,pedestalTop].every(finite) && boardY-boardHalfHeight<=pedestalTop+0.06;
 const settled=finite(verticalSpeed)&&finite(angularSpeed)&&Math.abs(verticalSpeed)<0.06&&Math.abs(angularSpeed)<0.05;
 const allJars=retained===4&&fallen===0;
 const safeRopes=Array.isArray(broken)&&broken.length===2&&broken.every(b=>b===false);
 const eligible=finite(time)&&time>=0.25&&landed&&settled&&allJars&&safeRopes;
 return {eligible,landed,settled,allJars,safeRopes};
}
export function makeAcceptedAttempt(input) {
 const result=evaluateDelivery(input);
 if (!result.eligible) return null;
 const impactCount=input.impactCount, impactEnergy=input.impactEnergy;
 if(!Number.isInteger(impactCount)||impactCount<0||!finite(impactEnergy)||impactEnergy<0)return null;
 // Descriptive measurements, NOT a material fracture/preservation prediction.
 return Object.freeze({time:Number(input.time.toFixed(3)),impacts:impactCount,impactEnergy:Number(impactEnergy.toFixed(4)),jars:4});
}
function validAttempt(a){return !!a&&finite(a.time)&&a.time>=.25&&Number.isInteger(a.impacts)&&a.impacts>=0&&finite(a.impactEnergy)&&a.impactEnergy>=0&&a.jars===4;}
export function preferAttempt(a,b){return a.impactEnergy<b.impactEnergy ||(a.impactEnergy===b.impactEnergy&&(a.impacts<b.impacts||(a.impacts===b.impacts&&a.time<b.time)));}
export function readProgress(storage){try{
 const x=JSON.parse(storage.getItem(INTEGRATED_PROGRESS_KEY));
 if(!x||x.version!==1||x.chamberId!==id||!Number.isInteger(x.completions)||x.completions<1||!validAttempt(x.best)||!validAttempt(x.latest))return null;
 return {version:1,chamberId:id,completions:x.completions,best:{...x.best},latest:{...x.latest}};
 }catch{return null;}}
export function recordDelivery(storage,attempt){if(!validAttempt(attempt))return {saved:false,reason:'invalid-attempt'};
 const previous=readProgress(storage),next={version:1,chamberId:id,completions:(previous?.completions||0)+1,best:previous&&!preferAttempt(attempt,previous.best)?previous.best:{...attempt},latest:{...attempt}};
 try{storage.setItem(INTEGRATED_PROGRESS_KEY,JSON.stringify(next));return {saved:true,record:next};}catch{return {saved:false,reason:'storage-unavailable'};}
}
export function browserStorage(){try{return window.localStorage;}catch{return null;}}
export function loadDelivery(){const s=browserStorage();return s?readProgress(s):null;}
export function saveDelivery(attempt){const s=browserStorage();return s?recordDelivery(s,attempt):{saved:false,reason:'storage-unavailable'};}
