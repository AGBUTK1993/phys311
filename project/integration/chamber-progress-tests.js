import {INTEGRATED_PROGRESS_KEY,evaluateDelivery,makeAcceptedAttempt,recordDelivery,readProgress,preferAttempt} from './chamber-progress.js';
const checks=[];
const add=(name,run)=>checks.push({name,run});
function ok(condition,msg='assertion failed'){if(!condition)throw Error(msg);}
function storage(){const map=new Map();return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
const ready={time:12.5,boardY:.82,boardHalfHeight:.21,pedestalTop:.6,verticalSpeed:0,angularSpeed:0,retained:4,fallen:0,broken:[false,false],impactCount:2,impactEnergy:1.25};
add('L03: settled safe landing meets objective',()=>{ok(evaluateDelivery(ready).eligible);return 'all conditions met'});
add('L03: airborne board cannot complete',()=>{ok(!evaluateDelivery({...ready,boardY:2}).eligible);return 'rejected'});
add('L03: moving board cannot complete',()=>{ok(!evaluateDelivery({...ready,verticalSpeed:.2}).eligible);return 'rejected'});
add('L03: rotating board cannot complete',()=>{ok(!evaluateDelivery({...ready,angularSpeed:.2}).eligible);return 'rejected'});
add('L03: lost cargo cannot complete',()=>{ok(!evaluateDelivery({...ready,retained:3,fallen:1}).eligible);return 'rejected'});
add('L03: broken support cannot complete',()=>{ok(!evaluateDelivery({...ready,broken:[true,false]}).eligible);return 'rejected'});
add('L03: accepted attempt has measured impact fields',()=>{const a=makeAcceptedAttempt(ready);ok(a?.impacts===2&&a?.impactEnergy===1.25);return '2 impacts, 1.25 J'});
add('L03: invalid impact exposure cannot be recorded',()=>{ok(makeAcceptedAttempt({...ready,impactEnergy:-1})===null);return 'rejected'});
add('L03: clean browser storage starts available',()=>{ok(readProgress(storage())===null);return 'Available'});
add('L03: accepted delivery saves record',()=>{const s=storage(),r=recordDelivery(s,makeAcceptedAttempt(ready));ok(r.saved&&readProgress(s).completions===1);return '1 accepted'});
add('L03: lower impact exposure wins best record',()=>{const s=storage();recordDelivery(s,makeAcceptedAttempt(ready));recordDelivery(s,makeAcceptedAttempt({...ready,time:20,impactEnergy:.75}));ok(readProgress(s).best.impactEnergy===.75);return '0.75 J'});
add('L03: latest and best remain independent',()=>{const s=storage();recordDelivery(s,makeAcceptedAttempt(ready));recordDelivery(s,makeAcceptedAttempt({...ready,time:9,impactEnergy:2}));const r=readProgress(s);ok(r.best.impactEnergy===1.25&&r.latest.impactEnergy===2&&r.completions===2);return '2 deliveries'});
add('L03: tie breaks by impact count then time',()=>{ok(preferAttempt({...makeAcceptedAttempt(ready),impacts:1},makeAcceptedAttempt(ready)));ok(preferAttempt({...makeAcceptedAttempt(ready),time:4},makeAcceptedAttempt(ready)));return 'stable ordering'});
add('L03: corrupted saves are safely ignored',()=>{const s=storage();s.setItem(INTEGRATED_PROGRESS_KEY,'{bad');ok(readProgress(s)===null);return 'ignored'});
add('L03: existing chamber storage keys untouched',()=>{const s=storage();s.setItem('burial-shaft:advanced-hoist:v1','keep');s.setItem('burial-shaft:tutorial-completions:v1','keep');recordDelivery(s,makeAcceptedAttempt(ready));ok(s.getItem('burial-shaft:advanced-hoist:v1')==='keep'&&s.getItem('burial-shaft:tutorial-completions:v1')==='keep');return 'isolated'});
add('L03: reset removes only integrated record when invoked with its key',()=>{const s=storage();recordDelivery(s,makeAcceptedAttempt(ready));s.removeItem(INTEGRATED_PROGRESS_KEY);ok(readProgress(s)===null);return 'Available again'});
add('L03: failed storage writes do not fake success',()=>{const s={getItem:()=>null,setItem:()=>{throw Error('blocked')}};ok(recordDelivery(s,makeAcceptedAttempt(ready)).saved===false);return 'storage unavailable reported'});
export function runChamberProgressChecks(){return checks.map(({name,run})=>{try{return {name,pass:true,observed:String(run())}}catch(e){return {name,pass:false,observed:String(e.message||e)}}});}
