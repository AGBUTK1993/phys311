/* L01: distributed-mass, tension-only cable with moving, two-way force ports.
   Units SI; world y points upward. Internal beads are truly dynamic, with
   no quasi-static self-weight correction. Endpoints are prescribed by the
   winch/rigid body for each macro step; their equal/opposite forces enter
   the same engine step (staggered coupling, first order in macro dt).
   This is not a full bending/contact/reeving solver; rope can sag in 2D.
*/
const valid=v=>Number.isFinite(v);
const len=(x,y)=>Math.hypot(x,y);
export function makeCoupledCable(material,{top,bottom,segments=6,density=900,gravity=9.81}={}){
 if(!material||!valid(material.length)||!top||!bottom||!Number.isInteger(segments)||segments<2||segments>32)throw Error('Invalid coupled cable');
 const mass=density*material.area*material.length;
 const beadMass=mass/(segments-1); // interior lumped mass; total mass exactly mass
 const nodes=Array.from({length:segments+1},(_,i)=>({
   x:top.x+(bottom.x-top.x)*i/segments,
   y:top.y+(bottom.y-top.y)*i/segments,vx:0,vy:0
 }));
 return {material,segments,density,gravity,mass,beadMass,nodes,rest:material.length/segments,
   k:material.youngModulus*material.area/(material.length/segments),
   c:2*material.dampingRatio*Math.sqrt(material.youngModulus*material.area/(material.length/segments)*beadMass),
   broken:Array(segments).fill(false),peak:Array(segments).fill(0),tensions:Array(segments).fill(0),
   topForce:{x:0,y:0},bottomForce:{x:0,y:0},top:{...top},bottom:{...bottom},
   events:[],time:0,energy:{kinetic:0,elastic:0,gravitational:0}};
}
function forces(s,time,allowBreaking){
 const f=Array.from({length:s.segments+1},(_,i)=>({x:0,y:i===0||i===s.segments?0:-s.beadMass*s.gravity}));
 const tensions=Array(s.segments).fill(0);let elastic=0;
 for(let i=0;i<s.segments;i++){
  if(s.broken[i])continue;
  const a=s.nodes[i],b=s.nodes[i+1],dx=b.x-a.x,dy=b.y-a.y,L=len(dx,dy);
  if(L<1e-9)continue;
  const stretch=L-s.rest;
  if(stretch<=0)continue;
  const ux=dx/L,uy=dy/L;
  const speed=(b.vx-a.vx)*ux+(b.vy-a.vy)*uy;
  const candidate=Math.max(0,s.k*stretch+s.c*speed);
  s.peak[i]=Math.max(s.peak[i],candidate);
  if(allowBreaking&&(candidate>s.material.breakingStrength||stretch/s.rest>s.material.failureStrain)){
   s.broken[i]=true;
   s.events.push({type:'segment-failure',segment:i,time,reason:candidate>s.material.breakingStrength?'stress':'strain',peak:candidate});
   continue;
  }
  tensions[i]=candidate;elastic+=0.5*s.k*stretch*stretch;
  f[i].x+=candidate*ux; f[i].y+=candidate*uy;
  f[i+1].x-=candidate*ux;f[i+1].y-=candidate*uy;
 }
 return {f,tensions,elastic};
}
export function stepCoupledCable(s,{top,bottom,topVelocity={x:0,y:0},bottomVelocity={x:0,y:0},dt,time=0}){
 if(!valid(dt)||dt<=0||dt>.02)throw Error('Invalid coupled-cable dt');
 const initialTop={...s.top}, initialBottom={...s.bottom};
 // Explicit substeps are bounded using the highest internal spring frequency.
 const safe=Math.min(.00055, .13*Math.sqrt(s.beadMass/(2*s.k)));
 const n=Math.ceil(dt/safe); if(n>5000)throw Error('Excessive rope substeps');
 const h=dt/n;
 let ff;
 for(let z=1;z<=n;z++){
  const fraction=z/n,prev=(z-1)/n;
  const a=s.nodes[0],b=s.nodes[s.segments];
  a.x=initialTop.x+(top.x-initialTop.x)*fraction;
  a.y=initialTop.y+(top.y-initialTop.y)*fraction;
  b.x=initialBottom.x+(bottom.x-initialBottom.x)*fraction;
  b.y=initialBottom.y+(bottom.y-initialBottom.y)*fraction;
  a.vx=topVelocity.x;a.vy=topVelocity.y;
  b.vx=bottomVelocity.x;b.vy=bottomVelocity.y;
  ff=forces(s,time+fraction*dt,true);
  for(let i=1;i<s.segments;i++){
    const p=s.nodes[i],force=ff.f[i];
    p.vx+=h*force.x/s.beadMass;
    p.vy+=h*force.y/s.beadMass;
    p.x+=h*p.vx;p.y+=h*p.vy;
    if(![p.x,p.y,p.vx,p.vy].every(valid))throw Error('Nonfinite distributed cable state');
  }
 }
 ff=forces(s,time+dt,true);
 s.tensions=ff.tensions;
 s.topForce={...ff.f[0]};
 s.bottomForce={...ff.f[s.segments]};
 s.top={...top};s.bottom={...bottom};s.time=time+dt;
 let kinetic=0,gravitational=0;
 for(let i=1;i<s.segments;i++){
  kinetic+=.5*s.beadMass*(s.nodes[i].vx**2+s.nodes[i].vy**2);
  gravitational+=s.beadMass*s.gravity*s.nodes[i].y;
 }
 s.energy={kinetic,gravitational,elastic:ff.elastic};
 return {topForce:s.topForce,bottomForce:s.bottomForce,
   topTension:len(s.topForce.x,s.topForce.y),bottomTension:len(s.bottomForce.x,s.bottomForce.y),
   tensions:[...ff.tensions],broken:s.broken.some(Boolean),energy:{...s.energy}};
}
export function coupledCableSnapshot(s){return {nodes:s.nodes.map(p=>({...p})),tensions:[...s.tensions],broken:[...s.broken],mass:s.mass,energy:{...s.energy},events:s.events.map(e=>({...e}))};}
