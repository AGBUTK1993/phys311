import {createIntegratedRig,stepIntegratedRig,integratedSnapshot,INTEGRATED_DT} from '../engine/integrated-rig.js';
import {computeCompoundLoad} from '../engine/compound-load.js';
import {createMaterialRope} from '../engine/material-rope.js';
const tests=[];
const add=(name,fn)=>tests.push({name,fn});
const advance=(s,n)=>{for(let i=0;i<n;i++)stepIntegratedRig(s);return integratedSnapshot(s)};
const near=(a,b,eps=1e-5)=>Math.abs(a-b)<=eps;
const requireThat=(cond,detail)=>{if(!cond)throw Error(String(detail));};
add('I01: single fixed simulation timestep',()=>{requireThat(near(INTEGRATED_DT,1/240),INTEGRATED_DT);return INTEGRATED_DT});
add('I01: load and geometry finite at initialization',()=>{const s=createIntegratedRig(),x=integratedSnapshot(s);requireThat([x.mass,x.inertia,x.y].every(Number.isFinite),x);return `${x.mass} kg, I=${x.inertia.toFixed(3)}`});
add('I01: composite cargo contributes mass',()=>{const s=createIntegratedRig();requireThat(s.body.m===24,s.body.m);return s.body.m});
add('I01: independent model states',()=>{const a=createIntegratedRig(),b=createIntegratedRig();advance(a,20);requireThat(b.time===0,b.time);return 'isolated'});
add('I02: material parameters supply actual rope stiffness',()=>{const s=createIntegratedRig();const expected=createMaterialRope({material:'flax',length:1.8,diameter:.006,youngModulus:8e7,tensileStrength:28e6,effectiveMass:12,strengthFactor:.65});requireThat(near(s.ropes[0].stiffness,expected.stiffness),s.ropes[0].stiffness);return expected.stiffness.toFixed(2)});
add('I02: two rope tensions bear suspended load',()=>{const s=createIntegratedRig(),o=advance(s,120);requireThat(o.tensions.every(t=>t>75&&t<180),o.tensions);return o.tensions.map(x=>x.toFixed(1)).join(' / ')});
add('I02: upper support carries additional rope weight',()=>{const s=createIntegratedRig(),o=advance(s,40);requireThat(o.topTensions.every((t,i)=>t>o.tensions[i]),o);return o.topTensions.map(x=>x.toFixed(2)).join(' / ')});
add('I02: motor idle brake holds near equilibrium',()=>{const s=createIntegratedRig(),o=advance(s,240);requireThat(Math.abs(o.railY-3.5)<1e-4&&Math.abs(o.y-s.initialY)<.03,o);return `rail=${o.railY.toFixed(3)} y=${o.y.toFixed(3)}`});
add('I02: upward motor input raises load',()=>{const s=createIntegratedRig();s.winch.command=1;const o=advance(s,480);requireThat(o.y>s.initialY+.15,o.y);return o.y.toFixed(3)});
add('I02: downward motor input lowers load',()=>{const s=createIntegratedRig();s.winch.command=-1;const o=advance(s,480);requireThat(o.y<s.initialY-.25,o.y);return o.y.toFixed(3)});
add('I02: lower strength breaks ropes irreversibly',()=>{const s=createIntegratedRig({strengthFactor:.15});s.winch.command=1;advance(s,240);const o=integratedSnapshot(s);requireThat(o.broken.some(Boolean),o.broken);const broken=o.broken.map(Boolean);advance(s,100);requireThat(broken.every((b,i)=>!b||s.ropes[i].broken),s.ropes);return broken.join(' / ')});
add('I02: worn left rope fails without forcing right rope failure',()=>{const s=createIntegratedRig({leftWear:.15});advance(s,80);const o=integratedSnapshot(s);requireThat(o.broken[0]&&!o.broken[1],o.broken);return o.broken.join(' / ')});
add('I03: cargo platform reports four retained jars',()=>{const s=createIntegratedRig(),o=integratedSnapshot(s);requireThat(o.retained===4,o);return o.retained});
add('I03: cargo COM and inertia remain finite',()=>{const s=createIntegratedRig();advance(s,240);const o=integratedSnapshot(s);requireThat(o.mass>0&&o.inertia>0,o);return o.inertia.toFixed(3)});
add('I03: lowered load reaches real pedestal contact',()=>{const s=createIntegratedRig();s.winch.command=-1;advance(s,600);const o=integratedSnapshot(s);requireThat(o.impactCount>0&&o.groundReaction>0,o);return `impacts=${o.impactCount} reaction=${o.groundReaction.toFixed(2)} N`});
add('I03: constrained cargo slips if board is tilted',()=>{const s=createIntegratedRig({muStatic:.05,muKinetic:0});s.body.angle=.38;s.body.angularVelocity=0;const x0=s.cargo.jars[0].x;advance(s,50);const delta=s.cargo.jars[0].x-x0;requireThat(Math.abs(delta)>.001,delta);return delta.toFixed(4)});
add('I04: snapshot immutable copy of event list',()=>{const s=createIntegratedRig();const a=integratedSnapshot(s);a.events.push({type:'external'});requireThat(s.events.length===0,s.events);return 'isolated'});
add('I04: invalid time steps rejected',()=>{const s=createIntegratedRig();let rejected=0;for(const v of [0,-1,NaN,.03]){try{stepIntegratedRig(s,v)}catch{rejected++}}requireThat(rejected===4,rejected);return rejected});
add('I04: integration numerical state stays finite',()=>{const s=createIntegratedRig();s.winch.command=1;const o=advance(s,2400);requireThat([o.x,o.y,o.angle,o.omega,o.motorOmega,...o.tensions].every(Number.isFinite),o);return `t=${o.time.toFixed(2)} s`});
add('I04: original standalone modules are imported, not replaced',()=>{const s=createIntegratedRig();const c=computeCompoundLoad([{mass:2,type:'disk',radius:.12,x:0}]);requireThat(c.mass===2&&s.ropes[0].material==='flax',c);return 'shared modules'});
// Control-transition regressions for the playable integration trial.
add('I04: raise → hold → raise retains height',()=>{
 const s=createIntegratedRig();s.winch.command=1;advance(s,240);
 s.winch.command=0;const held=advance(s,120);const before=held.y;
 s.winch.command=1;const resumed=advance(s,120);
 requireThat(Math.abs(held.motorOmega)<.01 && resumed.y>before+.03,
   `held ω=${held.motorOmega.toFixed(3)}, Δy=${(resumed.y-before).toFixed(3)}`);
 return `held y=${before.toFixed(3)} → raised y=${resumed.y.toFixed(3)}`;
});
add('I04: lower → hold stops unwinding',()=>{
 const s=createIntegratedRig();s.winch.command=1;advance(s,180);
 s.winch.command=-1;advance(s,120);s.winch.command=0;
 const before=integratedSnapshot(s),held=advance(s,120);
 requireThat(Math.abs(held.railY-before.railY)<.06 && Math.abs(held.motorOmega)<.01,
   `Δrail=${(held.railY-before.railY).toFixed(3)}, ω=${held.motorOmega.toFixed(3)}`);
 return `rail change ${(held.railY-before.railY).toFixed(4)} m`;
});
add('I04: downward command controls drum speed',()=>{
 const s=createIntegratedRig();s.winch.command=-1;
 let peak=0;for(let i=0;i<360;i++){stepIntegratedRig(s);peak=Math.max(peak,Math.abs(s.winch.omega));}
 requireThat(peak<=s.winch.descentSpeed+.02,`peak=${peak}`);
 return `peak ${peak.toFixed(3)} rad/s`;
});
add('I04: hold does not freeze artifact motion or falsify forces',()=>{
 const s=createIntegratedRig();s.body.vel.x=.3;s.winch.command=0;
 const x=s.body.pos.x;advance(s,20);
 requireThat(s.body.pos.x>x && Math.abs(s.winch.omega)<.01,
   `x=${s.body.pos.x}, ω=${s.winch.omega}`);
 return `body Δx=${(s.body.pos.x-x).toFixed(4)} m`;
});
export function runIntegrationChecks(){return tests.map(({name,fn})=>{try{return {name,pass:true,observed:String(fn())}}catch(err){return {name,pass:false,observed:String(err?.message||err)}}});}
