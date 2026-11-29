/* L01 tests: physics of the moving distributed cable and its connections.
   Tests are deterministic and run without mutating any player saves. */
import {makeCoupledCable,stepCoupledCable} from '../engine/coupled-segment-rope.js';
import {createMaterialRope} from '../engine/material-rope.js';
import {createIntegratedRig,stepIntegratedRig,integratedSnapshot,INTEGRATED_DT} from '../engine/integrated-rig.js';
const tests=[];
const test=(name,fn)=>tests.push({name,fn});
const ok=(x,msg)=>{if(!x)throw Error(msg||'failed');};
const near=(a,b,tol)=>Math.abs(a-b)<=tol;
const advance=(s,n,command=0)=>{s.winch.command=command;for(let i=0;i<n;i++)stepIntegratedRig(s);return integratedSnapshot(s)};
const sampleMaterial=(sf=1)=>createMaterialRope({material:'flax',length:1.8,diameter:.006,
 youngModulus:8e7,tensileStrength:28e6,strengthFactor:sf,effectiveMass:12});
const cable=()=>makeCoupledCable(sampleMaterial(),{top:{x:0,y:2},bottom:{x:0,y:.105},segments:6});
test('L01: each rope has real moving internal masses',()=>{
 const s=createIntegratedRig();ok(s.cables.length===2,'two cables');
 const c=s.cables[0];ok(c.beadMass>0&&c.mass>0&&c.nodes.length===7,'bead geometry');
 return `${c.mass.toFixed(4)} kg / cable · ${c.nodes.length-2} moving beads`;
});
test('L01: mass is not counted as a fake endpoint force',()=>{
 const s=createIntegratedRig();const c=s.cables[0];ok(near(c.beadMass*(c.segments-1),c.mass,1e-12),'rope mass');
 return `${c.beadMass.toFixed(5)} kg per bead`;
});
test('L01: internal segment forces obey Newton third law',()=>{
 const p=sampleMaterial();
 const c=makeCoupledCable(p,{top:{x:0,y:2},bottom:{x:0,y:.105},segments:6,gravity:0});
 const v=stepCoupledCable(c,{top:c.top,bottom:c.bottom,dt:.001});
 ok(v.topTension>0&&v.bottomTension>0,'both endpoint forces');
 ok(near(v.topForce.x+v.bottomForce.x,0,1e-6) && near(v.topForce.y+v.bottomForce.y,0,1e-6), 'endpoint forces not opposite');
 return `top ${v.topTension.toFixed(1)} N, bottom ${v.bottomTension.toFixed(1)} N`;
});
test('L01: lower and upper endpoint forces differ under gravity',()=>{
 const s=createIntegratedRig(),o=advance(s,240);
 ok(o.topTensions.every((t,i)=>t>o.tensions[i]),`top ${o.topTensions} bottom ${o.tensions}`);
 return `${(o.topTensions[0]-o.tensions[0]).toFixed(3)} N difference`;
});
test('L01: rope beads respond dynamically when winch raises',()=>{
 const s=createIntegratedRig();const y0=s.cables[0].nodes[3].y;advance(s,240,1);
 const dy=s.cables[0].nodes[3].y-y0;
 ok(dy>.03,`bead moved ${dy}`);return `midpoint rose ${dy.toFixed(3)} m`;
});
test('L01: motor raises the load with bead inertia included',()=>{
 const s=createIntegratedRig(),y0=s.body.pos.y,o=advance(s,480,1);
 ok(o.y>y0+.15,`Δy=${o.y-y0}`);return `Δy ${(o.y-y0).toFixed(3)} m`;
});
test('L01: top-end force feeds generalized motor load',()=>{
 const s=createIntegratedRig(),o=advance(s,120);
 ok(o.drumLoads.every(x=>x>0),'drum load positive');
 ok(o.drumLoads.every((x,i)=>near(x,-s.cables[i].topForce.y,1e-7)),'projection');
 return `${o.drumLoads[0].toFixed(2)} N vertical reaction`;
});
test('L01: load-end force equals simulated cable force',()=>{
 const s=createIntegratedRig();advance(s,120);
 const c=s.cables[0],t=s.tensions[0];
 ok(near(t,Math.hypot(c.bottomForce.x,c.bottomForce.y),1e-8),'load force');
 return `${t.toFixed(2)} N`;
});
test('L01: a held drum does not freeze moving rope beads',()=>{
 const s=createIntegratedRig();advance(s,60);s.cables[0].nodes[3].vx=.3;
 const before=s.cables[0].nodes[3].x;advance(s,4);
 ok(Math.abs(s.cables[0].nodes[3].x-before)>1e-6,'bead should move');
 ok(Math.abs(s.winch.omega)<.01,'brake');return 'beads mobile, drum held';
});
test('L01: rope segment failure is irreversible',()=>{
 const s=createIntegratedRig({leftWear:.12});advance(s,90);
 ok(s.cables[0].broken.some(Boolean),'left cable broken');
 const bits=[...s.cables[0].broken];advance(s,120);
 ok(bits.every((x,i)=>!x||s.cables[0].broken[i]),'healed segment');
 return `${bits.filter(Boolean).length} broken left segments`;
});
test('L01: independent ropes do not automatically share failure',()=>{
 const s=createIntegratedRig({leftWear:.12});advance(s,90);const o=integratedSnapshot(s);
 ok(o.broken[0]&&!o.broken[1],o.broken.join('/'));return o.broken.join(' / ');
});
test('L01: full hold→raise→hold→lower cycle stays controllable',()=>{
 const s=createIntegratedRig();advance(s,180,1);const a=advance(s,100,0);
 const b=advance(s,160,1);const c=advance(s,140,0);const d=advance(s,140,-1);
 ok(b.y>a.y+.04,`raise ${(b.y-a.y).toFixed(3)}`);
 ok(d.y<c.y-.02,`lower ${(d.y-c.y).toFixed(3)}`);
 ok(Math.abs(c.motorOmega)<.01,'brake');return `raise ${(b.y-a.y).toFixed(2)} m, lower ${(c.y-d.y).toFixed(2)} m`;
});
test('L01: both rope models are selectable and preserved',()=>{
 const x=createIntegratedRig({ropeDynamics:'quasistatic'}),y=createIntegratedRig({ropeDynamics:'lumped'});
 ok(!x.cables&&y.cables.length===2,'mode');
 const a=advance(x,240),b=advance(y,240);
 ok(Math.abs(a.y-b.y)<.10,'models diverged in idle');
 return `baseline ${a.y.toFixed(3)} m vs. lumped ${b.y.toFixed(3)} m`;
});
test('L01: dynamic cable stores finite kinetic, elastic and gravitational energies',()=>{
 const s=createIntegratedRig(),o=advance(s,240,1);
 ok(o.cableEnergy.length===2,'two cable energies');
 ok(o.cableEnergy.every(e=>Object.values(e).every(Number.isFinite)&&e.elastic>=0&&e.kinetic>=0),'finite energy');
 return `Eelastic=${o.cableEnergy[0].elastic.toFixed(3)} J`;
});
test('L01: long dynamic hoist run remains finite',()=>{
 const s=createIntegratedRig();advance(s,1800,1);const o=integratedSnapshot(s);
 ok([o.y,o.angle,o.motorOmega,...o.tensions].every(Number.isFinite),'nonfinite');
 return `t=${o.time.toFixed(2)} s, y=${o.y.toFixed(3)} m`;
});
test('L01: invalid parameter and timestep are rejected',()=>{
 let caught=0;
 for(const action of [()=>createIntegratedRig({ropeDynamics:'phantom'}),()=>stepCoupledCable(cable(),{top:{x:0,y:2},bottom:{x:0,y:0},dt:-1})]){
 try{action()}catch{caught++}}
 ok(caught===2,`${caught} rejected`);return '2 invalid inputs rejected';
});
export function runLiftingCouplingChecks(){return tests.map(({name,fn})=>{try{return {name,pass:true,observed:String(fn())}}catch(e){return {name,pass:false,observed:String(e.message||e)}}});}
