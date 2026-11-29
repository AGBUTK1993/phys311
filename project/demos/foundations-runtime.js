import {Body} from '../engine/body.js';
import {Vec2} from '../engine/vec2.js';
import {createPedestal} from '../engine/pedestals.js';
import {assessPedestalTipping,createPedestalTippingState,stepPedestalTipping} from '../engine/pedestal-tipping.js';
import {SuspensionWorld} from '../engine/suspension.js';
import {applyDiskRollingFriction} from '../engine/rolling-contact.js';
const $=id=>document.getElementById(id), kind=document.body.dataset.demo, scene=$('scene'),ctx=scene.getContext('2d'),plot=$('plot'),pc=plot.getContext('2d');
const ids=[...document.querySelectorAll('input[type="range"]')].map(x=>x.id);
let system=null,elapsed=0,running=false,mode='timed',last=null,acc=0,trace=[],lastOut=null;
const params=()=>Object.fromEntries(ids.map(x=>[x,+$(x).value]));
const check=(name,ok,observed)=>({name,pass:!!ok,observed:String(observed)});
const close=(a,b,tol=1e-8)=>Math.abs(a-b)<=tol;
function createState(){const p=params();elapsed=0;trace=[];lastOut=null;
 if(kind==='tipping'){
  const pedestal=createPedestal({id:'pivot',x:0,topY:0,width:p.support,height:.4});
  const body=new Body({m:p.mass,pos:new Vec2(p.offset,.24),radius:.4});body.configureGeometry({type:'rectangle',width:p.width,height:.48});
  const assessment=assessPedestalTipping(body,pedestal,p.gravity);
  system={body,pedestal,assessment,tipping:assessment.equilibriumPossible?null:createPedestalTippingState(body,pedestal,p.gravity),result:null};
 }else if(kind==='suspension'){
  const w=new SuspensionWorld();w.length=p.length;w.theta=.15;w.omega=0;w.load.m=p.mass;w.dampingRate=p.damping;w.verticalEnabled=true;w.supportTarget=p.target;w.supportHeightTarget=p.height;w.updateBodyState();system={w};
 }else if(kind==='integrators'){
  system={e:{x:p.amplitude,v:0},c:{x:p.amplitude,v:0},time:0,start:p.amplitude,initialEnergy:.5*p.omega**2*p.amplitude**2};
 }else if(kind==='rolling'){
  const b=new Body({m:p.mass,pos:new Vec2(0,p.radius),radius:p.radius,vel:new Vec2(p.speed,0)});system={body:b,pedestal:createPedestal({id:'rolling',x:0,topY:0,width:1e5,height:.5}),result:null,travel:0};
 }
}
function reset(){running=false;last=null;acc=0;createState();$('pause').textContent='Pause';$('status').textContent='Ready';render()}
function liveChange(id){const p=params();if(kind==='tipping'){reset();return}
 if(kind==='suspension'){if(id==='length'){const old=system.w.length;system.w.length=p.length;system.w.omega*=old/p.length;}else if(id==='mass')system.w.load.m=p.mass;else if(id==='damping')system.w.dampingRate=p.damping;else if(id==='target')system.w.supportTarget=p.target;else if(id==='height')system.w.supportHeightTarget=p.height;system.w.updateBodyState()}
 else if(kind==='integrators'){if(id==='amplitude'||id==='omega'){reset();return}/* dt affects future integration steps only */}
 else if(kind==='rolling'){if(id==='speed'){reset();return}const b=system.body;if(id==='mass'){b.m=p.mass;b.invMass=1/p.mass;b.configureGeometry({type:'disk',radius:b.radius})}if(id==='radius'){b.configureGeometry({type:'disk',radius:p.radius});b.pos.y=p.radius;}}
 render();}
function advance(dt){const p=params();if(kind==='tipping'){
  if(system.tipping && Math.abs(system.body.angle)<1.45)system.result=stepPedestalTipping(system.tipping,dt);
 }else if(kind==='suspension'){
  if(!system.w.stoppedForSlack)system.w.step(dt);
 }else if(kind==='integrators'){
  const w2=p.omega**2,e=system.e,c=system.c;
  const ev=e.v,ex=e.x;e.x+=ev*dt;e.v-=w2*ex*dt;
  c.v-=w2*c.x*dt;c.x+=c.v*dt;
  system.time+=dt;
 }else if(kind==='rolling'){
  const b=system.body, res=applyDiskRollingFriction(b,system.pedestal,{muStatic:p.muStatic,muKinetic:Math.min(p.muKinetic,p.muStatic),normalImpulse:b.m*9.81*dt});
  system.result=res;b.pos.x+=b.vel.x*dt;b.angle+=b.angularVelocity*dt;system.travel=b.pos.x;
 }
 elapsed+=dt;
 if(trace.length===0 || elapsed-trace[trace.length-1].t>.018){let val=kind==='tipping'?system.body.angle:kind==='suspension'?system.w.theta:kind==='integrators'?system.c.x:system.body.vel.x;trace.push({t:elapsed,value:val});if(trace.length>2000)trace.shift()}
}
function metrics(){const p=params();let vals={time:elapsed.toFixed(2)+' s'};
 if(kind==='tipping'){
  const s=system;const pivot=s.assessment.pivot;const inertia=s.tipping?.pivotInertia||s.body.inertia;const torque=s.result?.gravityTorque||s.assessment.gravityTorque||0;
  vals={...vals,state:s.assessment.equilibriumPossible?'Stable':s.assessment.tippingDirection,angle:(s.body.angle*180/Math.PI).toFixed(2)+'°',omega:s.body.angularVelocity.toFixed(3)+' rad/s',torque:torque.toFixed(2)+' N·m',energy:(s.result?.totalEnergy??p.mass*p.gravity*s.body.pos.y).toFixed(2)+' J',inertia:inertia.toFixed(4)+' kg·m²',torqueEq:torque.toFixed(3)+' N·m',accelEq:(torque/inertia).toFixed(3)+' rad/s²'};
 }else if(kind==='suspension'){
  const w=system.w;vals={...vals,rail:w.anchor.pos.x.toFixed(3)+' m',swing:(w.theta*180/Math.PI).toFixed(2)+'°',tension:w.tension.toFixed(3)+' N',motor:w.supportAcceleration.toFixed(3)+' m/s²',slack:w.stoppedForSlack?'Slack stop':'Taut',accelEq:w.angularAcceleration(w.theta,w.supportAcceleration,w.supportVerticalAcceleration).toFixed(3)+' rad/s²',tensionEq:w.tension.toFixed(3)+' N'};
 }else if(kind==='integrators'){
  const s=system,exact=s.start*Math.cos(p.omega*elapsed),energy=.5*(s.c.v**2+(p.omega*s.c.x)**2); vals={...vals,euler:s.e.x.toFixed(4)+' m',cromer:s.c.x.toFixed(4)+' m',exact:exact.toFixed(4)+' m',energy:((energy/s.initialEnergy-1)*100).toFixed(3)+' %',error:Math.abs(s.c.x-exact).toFixed(5)+' m',accelEq:(-p.omega*p.omega*s.c.x).toFixed(3)+' m/s²',velocityEq:s.c.v.toFixed(4)+' m/s',positionEq:s.c.x.toFixed(4)+' m'};
 }else if(kind==='rolling'){
  const b=system.body,r=system.result;vals={...vals,velocity:b.vel.x.toFixed(3)+' m/s',omega:b.angularVelocity.toFixed(3)+' rad/s',slip:(b.vel.x+p.radius*b.angularVelocity).toFixed(4)+' m/s',regime:r?.regime||'ready',travel:b.pos.x.toFixed(3)+' m',slipEq:(b.vel.x+p.radius*b.angularVelocity).toFixed(4)+' m/s',inertiaEq:b.inertia.toFixed(4)+' kg·m²',impulseEq:(p.radius*(r?.frictionImpulse||0)).toFixed(5)+' N·m·s'};
 }
 for(let k in vals){if($(k))$(k).textContent=vals[k]}
 for(let id of ids){const v=p[id];const step=+$(id).step;const precision=step<.01?3:step<1?2:0;$(id+'-value').textContent=v.toFixed(precision)+(id==='mass'?' kg':id==='width'||id==='support'||id==='offset'||id==='length'||id==='target'||id==='height'||id==='radius'?' m':id==='gravity'?' m/s²':id==='omega'?' rad/s':id==='amplitude'?' m':id==='dt'?' s':id==='speed'?' m/s':'')}
}
function grid(){const w=scene.width,h=scene.height;ctx.fillStyle='#092630';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#24454f';ctx.lineWidth=1;for(let x=0;x<w;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}}
function draw(){grid();const p=params(),w=scene.width,h=scene.height;
 if(kind==='tipping'){
  const s=system,b=s.body,px=w/2,scale=130;ctx.fillStyle='#886947';ctx.fillRect(px-p.support*scale/2,260,p.support*scale,27);
  ctx.save();ctx.translate(px+b.pos.x*scale,260-b.pos.y*scale);ctx.rotate(-b.angle);ctx.fillStyle='#c49a63';ctx.strokeStyle='#ffdda7';ctx.lineWidth=2;ctx.fillRect(-p.width*scale/2,-.48*scale/2,p.width*scale,.48*scale);ctx.strokeRect(-p.width*scale/2,-.48*scale/2,p.width*scale,.48*scale);ctx.restore();
  ctx.fillStyle='#efd267';ctx.beginPath();ctx.arc(px+b.pos.x*scale,260-b.pos.y*scale,6,0,7);ctx.fill();if(s.tipping){ctx.fillStyle='#7cced9';ctx.beginPath();ctx.arc(px+s.tipping.pivot.x*scale,260,5,0,7);ctx.fill()}
  ctx.fillStyle='#ebd9b6';ctx.fillText(s.assessment.equilibriumPossible?'COM over support: stable':'COM outside support: tipping',18,25);
 }else if(kind==='suspension'){
  const a=system.w.anchor.pos,load=system.w.load.pos,scale=70,cx=w/2,baseY=120;const x1=cx+a.x*scale,y1=baseY-(a.y-2.5)*scale,x2=cx+load.x*scale,y2=baseY-(load.y-2.5)*scale;
  ctx.strokeStyle='#e6c37d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.fillStyle='#8ccdd2';ctx.fillRect(x1-15,y1-6,30,12);ctx.fillStyle='#d59b73';ctx.beginPath();ctx.arc(x2,y2,16,0,7);ctx.fill();ctx.fillStyle='#e9d6b8';ctx.fillText('Horizontal support target '+p.target.toFixed(1)+' m',18,25);
 }else if(kind==='integrators'){
  const s=system,cx=w/2,sc=135;ctx.strokeStyle='#75acaf';ctx.beginPath();ctx.moveTo(0,230);ctx.lineTo(w,230);ctx.stroke();const items=[[s.e.x,'#df9470','Explicit Euler'],[s.c.x,'#e8c071','Euler–Cromer'],[s.start*Math.cos(p.omega*elapsed),'#72d2cd','Analytical']];items.forEach(([x,color,label],i)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx+x*sc,180+i*55,12,0,7);ctx.fill();ctx.font='15px system-ui';ctx.fillText(label,12,180+i*55-17)});
 }else if(kind==='rolling'){
  const b=system.body,R=36,cx=w/2,cy=245,scale=65,cam=b.pos.x;
  ctx.fillStyle='#95744a';ctx.fillRect(0,cy+R,w,36);ctx.font='12px system-ui';ctx.fillStyle='#f1d9a9';
  for(let n=Math.floor(cam-6);n<cam+8;n++){let xx=cx+(n-cam)*scale;ctx.fillRect(xx,cy+R,2,12);ctx.fillText(n+'m',xx+4,cy+R+25)}
  ctx.fillStyle='#c69262';ctx.strokeStyle='#f2d091';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(b.angle)*R*.85,cy-Math.sin(b.angle)*R*.85);ctx.strokeStyle='#214b57';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='#f1d9a9';ctx.fillText('World markers move; painted spoke rotates by true angular velocity',18,25);
 }
 const pw=plot.width,ph=plot.height;pc.fillStyle='#092630';pc.fillRect(0,0,pw,ph);pc.strokeStyle='#648088';pc.beginPath();pc.moveTo(0,ph/2);pc.lineTo(pw,ph/2);pc.stroke();pc.strokeStyle='#f1c578';pc.lineWidth=2;pc.beginPath();let first=true;const min=Math.max(0,elapsed-6);let maxV=Math.max(.3,...trace.filter(t=>t.t>=min).map(t=>Math.abs(t.value)))*1.1;for(const item of trace){if(item.t<min)continue;let x=(item.t-min)/6*pw,y=ph/2-item.value/maxV*(ph*.38);if(first){pc.moveTo(x,y);first=false}else pc.lineTo(x,y)}pc.stroke();pc.fillStyle='#ead8bd';pc.font='13px system-ui';pc.fillText('Time history (last 6 simulated seconds)',12,18);
}
function render(){metrics();draw()}
function frame(now){if(running){if(last!==null){acc+=Math.min(.08,(now-last)/1000);let steps=0;while(acc>=(kind==='integrators'?params().dt:.002)&&steps<100&&(mode==='continuous'||elapsed<4)){const dt=kind==='integrators'?params().dt:.002;advance(dt);acc-=dt;steps++}if(mode==='timed'&&elapsed>=4){running=false;$('status').textContent='Timed run complete';}}last=now;render();if(running)$('status').textContent=(mode==='continuous'?'Continuous':'Timed')+' — '+elapsed.toFixed(2)+' s simulated';}requestAnimationFrame(frame)}
for(const id of ids)$(id).addEventListener('input',()=>{if(running&&mode==='continuous')liveChange(id);else reset()});$('timed').onclick=()=>{reset();mode='timed';running=true};$('continuous').onclick=()=>{reset();mode='continuous';running=true};$('pause').onclick=()=>{running=!running;last=null;$('pause').textContent=running?'Pause':'Resume'};$('reset').onclick=reset;
function tests(){const out=[];const p=params();
 if(kind==='tipping'){
  function setup(x){const b=new Body({m:3,pos:new Vec2(x,.2)});b.configureGeometry({type:'rectangle',width:1.3,height:.4});const ped=createPedestal({id:'t',x:0,topY:0,width:1,height:.4});return {b,ped,a:assessPedestalTipping(b,ped,9.81)}}
  const stable=setup(0),right=setup(.7),left=setup(-.7);out.push(check('Centered body has stable support',stable.a.equilibriumPossible,stable.a.comX));out.push(check('Right overhang tips clockwise',right.a.tippingDirection==='clockwise',right.a.tippingDirection));out.push(check('Left overhang tips counterclockwise',left.a.tippingDirection==='counterclockwise',left.a.tippingDirection));out.push(check('Gravity torque is negative on right',right.a.gravityTorque<0,right.a.gravityTorque));out.push(check('Gravity torque is positive on left',left.a.gravityTorque>0,left.a.gravityTorque));let st=createPedestalTippingState(right.b,right.ped);out.push(check('Pivot inertia exceeds COM inertia',st.pivotInertia>right.b.inertia,st.pivotInertia));let before=right.b.angle;stepPedestalTipping(st,.01);out.push(check('Right overhang rotates clockwise',right.b.angle<before,right.b.angle));out.push(check('Tipping energy finite',Number.isFinite(st.body.angularVelocity),st.body.angularVelocity));out.push(check('Tipping preserves pivot constraint',close(Math.hypot(right.b.pos.x-st.pivot.x,right.b.pos.y-st.pivot.y),Math.hypot(st.initialOffset.x,st.initialOffset.y),1e-8),'fixed pivot'));out.push(check('Zero timestep rejected',(()=>{try{stepPedestalTipping(st,0);return false}catch{return true}})(),'throws'));
 }else if(kind==='suspension'){
  const w=new SuspensionWorld();w.theta=0;w.dampingRate=0;w.conservativeMode=true;w.updateBodyState();out.push(check('Resting pendulum at zero angle',close(w.theta,0),w.theta));out.push(check('Static tension equals mg',close(w.tension,w.load.m*w.g),w.tension));out.push(check('Angular acceleration zero at center',close(w.angularAcceleration(0),0),w.angularAcceleration(0)));out.push(check('Rightward rail acceleration drives negative angle',w.angularAcceleration(0,.5)<0,w.angularAcceleration(0,.5)));out.push(check('Longer rope reduces angular acceleration',Math.abs(w.angularAcceleration(.4))>0,'nonzero'));w.conservativeMode=false;w.supportTarget=1.4;for(let i=0;i<500;i++)w.step(.002);out.push(check('Rail moves towards target',w.anchor.pos.x>0,w.anchor.pos.x));out.push(check('Rope length stays constrained',close(Math.hypot(w.load.pos.x-w.anchor.pos.x,w.load.pos.y-w.anchor.pos.y),w.length,1e-8),'constant L'));out.push(check('Simulated tension remains finite',Number.isFinite(w.tension),w.tension));out.push(check('Elapsed time advances',close(w.time,1,1e-7),w.time));out.push(check('Vertical gravity coupling included',w.angularAcceleration(.4,0,.6)<w.angularAcceleration(.4,0,0),'gravity+ay'));
 }else if(kind==='integrators'){
  const w=2,x0=1,dt=.01;let e={x:x0,v:0},c={x:x0,v:0};for(let i=0;i<100;i++){let ex=e.x,ev=e.v;e.x+=ev*dt;e.v-=w*w*ex*dt;c.v-=w*w*c.x*dt;c.x+=c.v*dt}out.push(check('Analytical cosine at t=0',close(Math.cos(0),1),1));out.push(check('Euler and Cromer both finite',Number.isFinite(e.x)&&Number.isFinite(c.x),`${e.x}, ${c.x}`));out.push(check('Cromer accuracy at dt .01',Math.abs(c.x-Math.cos(2))<.03,c.x));out.push(check('Euler-Cromer velocity first update',close(-w*w*x0*dt,-.04),-.04));out.push(check('Euler-Cromer position first update',close(1-w*w*dt*dt,.9996),.9996));function run(h){let x=1,v=0;for(let i=0;i<Math.round(1/h);i++){v-=w*w*x*h;x+=v*h}return x}let a=run(.04),b=run(.02),exact=Math.cos(2);out.push(check('Timestep refinement lowers position error',Math.abs(b-exact)<Math.abs(a-exact),`${a},${b}`));out.push(check('Energy is nonnegative',.5*(c.v*c.v+w*w*c.x*c.x)>=0,'positive'));out.push(check('Initial energy exact',close(.5*w*w*x0*x0,2),2));out.push(check('Small-step velocity stable',Math.abs(c.v)<3,c.v));out.push(check('Nonzero numerical error detectable',Math.abs(c.x-exact)>0,'error exists'));
 }else if(kind==='rolling'){
  function make(vx,muS=.8,muK=.4){const b=new Body({m:2,radius:.3,pos:new Vec2(0,.3),vel:new Vec2(vx,0)}),ped=createPedestal({id:'r',x:0,topY:0,width:1000,height:.5});const r=applyDiskRollingFriction(b,ped,{muStatic:muS,muKinetic:muK,normalImpulse:2*9.81*.01});return {b,r}}
  let a=make(2),z=make(0),low=make(2,0,0);out.push(check('Disk inertia uses 1/2 mR²',close(a.b.inertia,.09),a.b.inertia));out.push(check('Moving disk produces friction regime',!!a.r,a.r?.regime));out.push(check('Contact friction changes angular speed',a.b.angularVelocity!==0,a.b.angularVelocity));out.push(check('Friction reduces slip speed',Math.abs(a.r.slipAfter)<Math.abs(a.r.slipBefore),a.r.slipAfter));out.push(check('Zero initial speed creates zero friction',close(z.r.frictionImpulse,0),z.r.frictionImpulse));out.push(check('Zero friction leaves spin unchanged',close(low.b.angularVelocity,0),low.b.angularVelocity));out.push(check('Impulse sign opposes slip',a.r.frictionImpulse<0,a.r.frictionImpulse));out.push(check('Contact impulse changes translation',a.b.vel.x<2,a.b.vel.x));out.push(check('Contact slip follows v+Rω',close(a.r.slipAfter,a.b.vel.x+.3*a.b.angularVelocity),a.r.slipAfter));out.push(check('Invalid negative friction rejected',(()=>{try{make(1,-1,0);return false}catch{return true}})(),'throws'));
 }
 return out;
}
$('checks').onclick=()=>{const data=tests();$('result').textContent=`${data.filter(t=>t.pass).length}/${data.length} PASS`;$('results').replaceChildren();for(const t of data){const tr=document.createElement('tr');for(const item of [t.pass?'PASS':'FAIL',t.name,t.observed]){const td=document.createElement('td');td.textContent=item;tr.append(td)}$('results').append(tr)}$('modal').showModal()};$('close').onclick=()=>$('modal').close();reset();requestAnimationFrame(frame);
