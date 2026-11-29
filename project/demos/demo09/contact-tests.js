import {Body} from '../../engine/body.js';
import {Vec2} from '../../engine/vec2.js';
import {createPedestal} from '../../engine/pedestals.js';
import {detectCirclePedestalContact} from '../../engine/contact-geometry.js';
import {resolveCirclePedestalContact} from '../../engine/contact-response.js';

const near=(a,b,tol=1e-8)=>Math.abs(a-b)<=tol;
export function runContactDemoTests(){
 const out=[];
 function t(name,fn){try{const v=fn();out.push({name,pass:!!v.pass,observed:String(v.observed)});}catch(e){out.push({name,pass:false,observed:e.message});}}
 const pedestal=()=>createPedestal({id:'lab',x:0,topY:0,width:4,height:.5});
 const ball=(y=.15,vy=-2,m=2,r=.2)=>new Body({m,pos:new Vec2(0,y),vel:new Vec2(0,vy),radius:r});
 t('Pedestal top and horizontal bounds',()=>{let p=pedestal();return {pass:near(p.topY,0)&&near(p.xMin,-2)&&near(p.xMax,2),observed:`${p.xMin} to ${p.xMax}`};});
 t('No contact above top with clearance',()=>{let b=ball(1);return {pass:detectCirclePedestalContact(b,pedestal())===null,observed:'clearance'};});
 t('Tangency does not cause penetration',()=>{let b=ball(.2);return {pass:detectCirclePedestalContact(b,pedestal())===null,observed:'tangent'};});
 t('Penetration depth resolved',()=>{let b=ball(.15);let r=resolveCirclePedestalContact(b,pedestal());return {pass:near(r.penetration,.05)&&near(b.pos.y,.2),observed:`penetration=${r.penetration},y=${b.pos.y}`};});
 t('Contact normal is upward at center',()=>{let b=ball(.15);let c=detectCirclePedestalContact(b,pedestal());return {pass:near(c.normal.x,0)&&near(c.normal.y,1),observed:JSON.stringify(c.normal)};});
 t('Elastic bounce reverses normal speed',()=>{let b=ball();let r=resolveCirclePedestalContact(b,pedestal(),{restitution:1});return {pass:near(b.vel.y,2)&&near(r.normalImpulse,8),observed:`v=${b.vel.y},J=${r.normalImpulse}`};});
 t('Inelastic impact removes vertical speed',()=>{let b=ball();resolveCirclePedestalContact(b,pedestal(),{restitution:0});return {pass:near(b.vel.y,0),observed:b.vel.y};});
 t('Intermediate restitution scales rebound',()=>{let b=ball();resolveCirclePedestalContact(b,pedestal(),{restitution:.6});return {pass:near(b.vel.y,1.2),observed:b.vel.y};});
 t('Impulse scales with mass',()=>{let b=ball(.15,-2,4);let r=resolveCirclePedestalContact(b,pedestal(),{restitution:.5});return {pass:near(r.normalImpulse,12),observed:r.normalImpulse};});
 t('Energy retention fraction is e squared',()=>{let b=ball();const e=.6,initial=.5*b.m*b.vel.y**2;resolveCirclePedestalContact(b,pedestal(),{restitution:e});const ratio=(.5*b.m*b.vel.y**2)/initial;return {pass:near(ratio,e*e),observed:ratio};});
 t('Separating contact does not apply impulse',()=>{let b=ball(.15,1);let r=resolveCirclePedestalContact(b,pedestal(),{restitution:1});return {pass:near(r.normalImpulse,0)&&near(b.vel.y,1),observed:r.normalImpulse};});
 t('Outside finite pedestal no contact',()=>{let b=ball(.15);b.pos.x=3;return {pass:detectCirclePedestalContact(b,pedestal())===null,observed:'no contact'};});
 t('Corner contact normal has lateral component',()=>{let b=ball(.15);b.pos.x=2.12;let r=detectCirclePedestalContact(b,pedestal());return {pass:!!r&&r.normal.x>0&&r.normal.y>0,observed:r?JSON.stringify(r.normal):'none'};});
 t('Invalid restitution rejected',()=>{let ok=false;try{resolveCirclePedestalContact(ball(),pedestal(),{restitution:1.1});}catch{ok=true}return {pass:ok,observed:ok};});
 t('Static bodies receive no impulse',()=>{let b=ball();b.isStatic=true;b.invMass=0;let r=resolveCirclePedestalContact(b,pedestal());return {pass:r===null,observed:'null'};});
 t('Impact is repeatable from same initial state',()=>{let arr=[ball(),ball()];let res=arr.map(b=>resolveCirclePedestalContact(b,pedestal(),{restitution:.7}));return {pass:near(arr[0].vel.y,arr[1].vel.y)&&near(res[0].normalImpulse,res[1].normalImpulse),observed:arr[0].vel.y};});
 return out;
}
