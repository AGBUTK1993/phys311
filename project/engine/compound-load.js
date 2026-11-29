/* G02 — rigidly secured planar compound loads. SI units; design coordinates
   are body-fixed with x right, y up. Each component can be a uniform
   rectangle, disk, or point mass. Components do not move relative to one
   another; loose cargo, slip, contacts and impacts are reserved for G03+. */
import { Body } from './body.js';
const finite=(n,key)=>{if(!Number.isFinite(n))throw new Error(`${key} must be finite`);return n};
const positive=(n,key)=>{finite(n,key);if(n<=0)throw new Error(`${key} must be positive`);return n};
export function computeCompoundLoad(components){
  if(!Array.isArray(components)||components.length===0)throw new Error('Nonempty components array required');
  const parts=components.map((p,i)=>{
    if(!p||typeof p!=='object')throw new Error(`Component ${i} is missing`);
    const mass=positive(p.mass,`Component ${i} mass`),x=finite(p.x??0,`Component ${i} x`),y=finite(p.y??0,`Component ${i} y`);
    const angle=finite(p.angle??0,`Component ${i} angle`);
    const type=p.type??'point'; let intrinsicInertia;
    if(type==='point')intrinsicInertia=0;
    else if(type==='rectangle'){
      positive(p.width,`Component ${i} width`);positive(p.height,`Component ${i} height`);
      intrinsicInertia=mass*(p.width*p.width+p.height*p.height)/12;
    }else if(type==='disk'){
      positive(p.radius,`Component ${i} radius`);intrinsicInertia=mass*p.radius*p.radius/2;
    }else throw new Error(`Unsupported component type: ${type}`);
    return Object.freeze({name:String(p.name??`Component ${i+1}`),type,mass,x,y,angle,
      width:p.width,height:p.height,radius:p.radius,intrinsicInertia});
  });
  const mass=parts.reduce((s,p)=>s+p.mass,0);
  if(!Number.isFinite(mass)||mass<=0)throw new Error('Compound mass overflow');
  const cx=parts.reduce((s,p)=>s+p.mass*p.x,0)/mass,cy=parts.reduce((s,p)=>s+p.mass*p.y,0)/mass;
  finite(cx,'COM x');finite(cy,'COM y');
  const inertia=parts.reduce((s,p)=>s+p.intrinsicInertia+p.mass*((p.x-cx)**2+(p.y-cy)**2),0);
  positive(inertia,'Compound inertia');
  return Object.freeze({mass,com:Object.freeze({x:cx,y:cy}),inertia,
    inertiaAtOrigin:inertia+mass*(cx*cx+cy*cy),parts:Object.freeze(parts)});
}
export function createCompoundBody(result,{x=0,y=0,name='Compound artifact',width=2.4,height=1.2}={}){
  if(!result||!Number.isFinite(result.mass)||!Number.isFinite(result.inertia)||result.inertia<=0)throw new Error('Valid compound result required');
  positive(width,'Envelope width');positive(height,'Envelope height');
  const body=new Body({m:result.mass,name});
  // Envelope is an approximate collision shape ONLY: contacts for internal
  // off-center COM still require G03/G09 adaptation.
  body.configureGeometry({type:'rectangle',width,height});
  body.inertia=result.inertia;body.invInertia=1/body.inertia;
  body.pos.set(finite(x,'x'),finite(y,'y'));
  body.compoundLoad=result;
  return body;
}
export function compoundDesignPointToBodyLocal(result,point){
  if(!result?.com)throw new Error('Compound load required');
  return {x:finite(point.x,'point x')-result.com.x,y:finite(point.y,'point y')-result.com.y};
}
export function compoundDesignPointToWorld(body,point){
  if(!body.compoundLoad)throw new Error('Body has no compound load');
  return body.localPointToWorld(compoundDesignPointToBodyLocal(body.compoundLoad,point));
}
export function compoundForceTorque(result,{x,y},{x:fx,y:fy}){
  return (finite(x,'point x')-result.com.x)*finite(fy,'force y')-
    (finite(y,'point y')-result.com.y)*finite(fx,'force x');
}
