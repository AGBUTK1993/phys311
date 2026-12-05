/* L02: constrained two-way board–cargo dynamics. SI units, y up.
 * Each retained jar has one sliding degree of freedom along the rotating board.
 * Reaction forces and torques are applied to the BOARD rigid body by Newton III.
 * Nonpenetration in the board-normal direction is enforced by the unilateral
 * contact normal; lift-off and jar–jar collisions are NOT modeled here.
 * The board accelerations used by the jar are from the preceding solver step:
 * explicit staggered coupling, with a convergence test required.
 */
const finite = v => Number.isFinite(v);
function sign(v) { return v>0?1:v<0?-1:0; }
export function stepCoupledCargo(board,cargo,dt,{gravity=9.81, rightEdgeJar=null, onRightEdge=null}={}) {
 if(!finite(dt)||dt<=0||dt>.02)throw Error('Invalid cargo coupling timestep');
 const th=board.angle, co=Math.cos(th), si=Math.sin(th);
 const tx=co,ty=si,nx=-si,ny=co;
 const omega=board.angularVelocity,alpha=board.angularAcceleration||0;
 const ax=board.acc.x||0,ay=board.acc.y||0;
 const tangentAcc=ax*tx+ay*ty,normalAcc=ax*nx+ay*ny;
 const edge=cargo.length/2-cargo.jarRadius;
 const results=[];
 for(const jar of cargo.jars){
  if(jar.fallen)continue;
  const y=cargo.thickness/2+jar.radius;
  const x=jar.x,v=jar.v;
  // a_point·n = a_board·n + alpha*x - omega²*y + 2 omega v
  const requiredNormal=gravity*co+normalAcc+alpha*x-omega*omega*y+2*omega*v;
  const N=Math.max(0,jar.mass*requiredNormal);
  // Unconstrained relative tangent acceleration (before friction).
  const drive=-gravity*si-tangentAcc+alpha*y+omega*omega*x;
  let friction=0,aRel=0;
  if(Math.abs(v)<1e-9 && Math.abs(jar.mass*drive)<=cargo.muStatic*N){
   jar.v=0;jar.mode='sticking';friction=-jar.mass*drive;
  }else{
   const direction=Math.abs(v)>1e-9?sign(v):sign(drive);
   friction=-cargo.muKinetic*N*direction;
   aRel=drive+friction/jar.mass;
   const nextV=v+aRel*dt;
   const canStick=Math.abs(jar.mass*drive)<=cargo.muStatic*N;
   if(Math.abs(v)>1e-9 && sign(nextV)!==sign(v) && canStick){
    const stopTime=Math.max(0,Math.min(dt,-v/aRel));
    jar.x+=v*stopTime+.5*aRel*stopTime*stopTime;
    jar.v=0;jar.mode='sticking';
    friction=-jar.mass*drive;
   }else{jar.v=nextV;jar.x+=nextV*dt;jar.mode='sliding';}
  }
  // The contact force acts on cargo as N*n + friction*t; board gets -force.
  const fx=-(N*nx+friction*tx),fy=-(N*ny+friction*ty);
  const rightSupport = jar === rightEdgeJar ? cargo.length / 2 : edge;
  const point=board.localPointToWorld({x:Math.max(-edge,Math.min(rightSupport,x)),y});
  board.applyForceAtPoint({x:fx,y:fy},point);
  results.push({name:jar.name,normal:N,friction,boardFx:fx,boardFy:fy,x:jar.x,v:jar.v,mode:jar.mode});
  // The opted-in right jar can travel to the corner before changing model.
  if (jar === rightEdgeJar && jar.x >= cargo.length / 2 && jar.v > 0) {
   onRightEdge(jar);
  } else if ((jar !== rightEdgeJar || jar.x < 0) && Math.abs(jar.x)>edge+1e-9){jar.fallen=true;jar.mode='fallen';cargo.events.push({type:'edge-loss',jar:jar.name,time:cargo.time+dt,x:jar.x});}
 }
 cargo.angle=board.angle;cargo.time+=dt;
 return results;
}
export function cargoReactionBalance(rows){
 return rows.reduce((acc,r)=>({x:acc.x+r.boardFx,y:acc.y+r.boardFy,normal:acc.normal+r.normal}),{x:0,y:0,normal:0});
}
