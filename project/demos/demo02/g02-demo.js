import {computeCompoundLoad,createCompoundBody,compoundDesignPointToBodyLocal,compoundForceTorque} from '../../engine/compound-load.js';
import {stepRigidBody} from '../../engine/rigid-body-integrator.js';
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d');
const base={type:'rectangle',name:'Carrying board',mass:4,width:2.4,height:.28,x:0,y:0};
const positions=[-.9,-.3,.3,.9],controls=$('controls');
for(let i=0;i<4;i++){
  const line=document.createElement('div');line.className='jar';
  const label=document.createElement('label');label.htmlFor=`jar${i}`;label.textContent=`Jar ${i+1} position`;
  const val=document.createElement('strong');val.id=`jval${i}`;label.append(val);
  const slider=document.createElement('input');slider.type='range';slider.min=-1;slider.max=1;slider.step=.05;slider.value=positions[i];slider.id=`jar${i}`;
  slider.addEventListener('input',()=>rebuild(true));line.append(label,slider);controls.append(line);
}
const jarColors=['#c88458','#d5a66d','#9eb5b2','#d1a5aa'];
let distribution,body,t=0,playing=false,prev=0,acc=0,continuous=false;
const dt=1/240,fmt=(n,d=3)=>Number(n).toFixed(d);
function components(){return [base,...Array.from({length:4},(_,i)=>({name:`Jar ${i+1}`,type:'disk',mass:1,radius:.12,x:Number($(`jar${i}`).value),y:.18}))];}
function rebuild(preserve=false){
  const former=preserve&&continuous&&body?{body,distribution,t,playing,continuous}:null;
  for(let i=0;i<4;i++)$(`jval${i}`).textContent=`${fmt($(`jar${i}`).value,2)} m`;
  distribution=computeCompoundLoad(components());body=createCompoundBody(distribution,{width:2.4,height:.55});t=0;acc=0;playing=false;continuous=false;
  if(former){
    const old=former.body,dx=distribution.com.x-former.distribution.com.x,dy=distribution.com.y-former.distribution.com.y;
    body.pos.x=old.pos.x+Math.cos(old.angle)*dx-Math.sin(old.angle)*dy;
    body.pos.y=old.pos.y+Math.sin(old.angle)*dx+Math.cos(old.angle)*dy;
    body.vel.x=old.vel.x*former.distribution.mass/distribution.mass;
    body.vel.y=old.vel.y*former.distribution.mass/distribution.mass;
    body.angle=old.angle;body.angularVelocity=old.angularVelocity*former.distribution.inertia/distribution.inertia;
    t=former.t;playing=former.playing;continuous=former.continuous;
  }
  const tau=compoundForceTorque(distribution,{x:0,y:0},{x:0,y:12});
  $('total').textContent=`${fmt(distribution.mass,2)} kg`;
  $('com').textContent=`(${fmt(distribution.com.x,3)}, ${fmt(distribution.com.y,3)}) m`;
  $('inertia').textContent=`${fmt(distribution.inertia,3)} kg·m²`;
  $('torque').textContent=`${fmt(tau,3)} N·m`;
  $('alpha').textContent=`${fmt(tau/distribution.inertia,3)} rad/s²`;
  $('run').textContent='Run 1.5 s demonstration';$('status').textContent=continuous?'Continuous playback — cargo arrangement adjusted':'Ready: rearrange jars or choose a preset, then run.';draw();
}
function draw(){
  const W=canvas.width,H=canvas.height;ctx.clearRect(0,0,W,H);ctx.fillStyle='#091c22';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#25434b';ctx.lineWidth=1;for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  // Camera follows the compound COM vertically (and clamps pose scale), so
  // the complete 1.5 s trajectory stays visible for all arrangements.
  const S=105,cx=W/2+body.pos.x*S,cy=H*.62-(continuous?0:Math.min(1.35,body.pos.y))*S;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-body.angle);
  const originX=-distribution.com.x*S,originY=distribution.com.y*S;
  ctx.fillStyle='#ab8754';ctx.strokeStyle='#e2c18b';ctx.lineWidth=3;
  ctx.fillRect(originX-1.2*S,originY-.14*S,2.4*S,.28*S);
  ctx.strokeRect(originX-1.2*S,originY-.14*S,2.4*S,.28*S);
  for(let i=0;i<4;i++){
    const x=originX+Number($(`jar${i}`).value)*S,y=originY-.18*S;
    ctx.beginPath();ctx.arc(x,y,.12*S,0,Math.PI*2);ctx.fillStyle=jarColors[i];ctx.fill();ctx.strokeStyle='#f5d49c';ctx.stroke();
    ctx.fillStyle='#132c34';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`${i+1}`,x,y);
  }
  ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fillStyle='#f0c65f';ctx.fill();
  ctx.beginPath();ctx.arc(originX,originY,5,0,Math.PI*2);ctx.fillStyle='#84dbe7';ctx.fill();
  ctx.restore();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font='14px system-ui';ctx.fillStyle='#f0c65f';ctx.fillText('● Combined center of mass',18,25);ctx.fillStyle='#84dbe7';ctx.fillText('● Board center / 12 N force point',18,46);
  ctx.fillStyle='#e5d5b2';ctx.fillText(`Time ${fmt(t,2)} s   Height ${fmt(body.pos.y,2)} m   Rotation ${fmt(body.angle*180/Math.PI,2)}°`,18,H-20);
}
function advance(){if(!playing)return;body.applyForceAtLocalPoint({x:0,y:12},compoundDesignPointToBodyLocal(distribution,{x:0,y:0}));stepRigidBody(body,dt);t+=dt;
  if(!continuous&&t>=1.5-1e-8){playing=false;$('run').textContent='Run again';$('status').textContent=`Finished: angle ${fmt(body.angle*180/Math.PI,2)}°, COM x ${fmt(distribution.com.x,3)} m, same 12 N applied.`;}}
function frame(now){if(!prev)prev=now;const e=Math.min(.05,(now-prev)/1000);prev=now;if(playing){acc+=e;let n=0;while(acc>=dt&&n<15){advance();acc-=dt;n++;}}draw();requestAnimationFrame(frame);}
function preset(arr){arr.forEach((v,i)=>$(`jar${i}`).value=v);rebuild();}
$('balanced').onclick=()=>preset([-.9,-.3,.3,.9]);
$('right').onclick=()=>preset([0,.3,.65,.95]);
$('left').onclick=()=>preset([-.95,-.65,-.3,0]);
$('run').onclick=()=>{rebuild();playing=true;continuous=false;$('run').textContent='Restart demo';$('status').textContent='Running 1.5 s free-body demonstration';};
$('continuous').onclick=()=>{if(t>=1.5&&!continuous)rebuild();continuous=true;playing=true;$('status').textContent='Continuous physics — camera tracks the rising center of mass';};
$('pauseLive').onclick=()=>{playing=false;$('status').textContent=`Paused at ${fmt(t,2)} s`;};
rebuild();requestAnimationFrame(frame);
