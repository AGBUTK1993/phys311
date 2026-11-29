import {computeMassDistribution,createDistributedBody,designPointToBodyLocal} from '../../engine/mass-distribution.js';
import {stepRigidBody} from '../../engine/rigid-body-integrator.js';
const $=id=>document.getElementById(id);
const cvs=$('scene'),ctx=cvs.getContext('2d'),massInput=$('mass'),xInput=$('xpos');
let data,body,t=0,playing=false,prev=0,acc=0,continuous=false;
const fixedDt=1/240;
function fmt(n,d=3){return Number(n).toFixed(d);}
function renderData(preserve=false){
  const former=preserve&&continuous&&body?{body,data,t,playing,continuous}:null;
  data=computeMassDistribution({substrate:{width:2,height:1,mass:4},inclusions:Number(massInput.value)>0?[{name:'Denser inclusion',mass:Number(massInput.value),x:Number(xInput.value),y:0}]:[]});
  body=createDistributedBody(data,{x:0,y:0,name:'Demonstration artifact'});
  t=0;acc=0;playing=false;continuous=false;
  if(former){
    const old=former.body, dx=data.com.x-former.data.com.x,dy=data.com.y-former.data.com.y;
    body.pos.x=old.pos.x+Math.cos(old.angle)*dx-Math.sin(old.angle)*dy;
    body.pos.y=old.pos.y+Math.sin(old.angle)*dx+Math.cos(old.angle)*dy;
    body.vel.x=old.vel.x*former.data.mass/data.mass;
    body.vel.y=old.vel.y*former.data.mass/data.mass;
    body.angle=old.angle;
    body.angularVelocity=old.angularVelocity*former.data.inertia/data.inertia;
    t=former.t;playing=former.playing;continuous=former.continuous;
  }
  $('loadmass').textContent=fmt(massInput.value,1)+' kg';$('loadx').textContent=fmt(xInput.value,2)+' m';
  $('total').textContent=fmt(data.mass,2)+' kg';$('com').textContent=fmt(data.com.x,3)+' m';
  $('moment').textContent=fmt(data.inertia,3)+' kg·m²';
  const torque=-data.com.x*12;
  $('torque').textContent=fmt(torque,3)+' N·m';
  $('alpha').textContent=fmt(torque/data.inertia,3)+' rad/s²';
  $('status').textContent=continuous?'Continuous playback — mass distribution adjusted':'Ready — 12 N upward force at geometric centre, zero gravity';
  $('run').textContent='Run 1.5 s demonstration';
  paint();
}
function paint(){
  const w=cvs.width,h=cvs.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#091c22';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#284850';ctx.lineWidth=1;
  for(let x=0;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for(let y=0;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  // Keep the full 1.5 s vertical trajectory within the 410 px demonstration canvas.
  // Uniform 4 kg artifact rises 2.25 m under 12 N: at 80 px/m that is 180 px.
  const scale=80,cx=w/2+body.pos.x*scale,cy=h*0.75-(continuous?0:body.pos.y)*scale;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-body.angle);
  const originX=-data.com.x*scale;
  ctx.fillStyle='#b7a073';ctx.strokeStyle='#f5d9a1';ctx.lineWidth=3;
  ctx.fillRect(originX-scale,-scale/2,2*scale,scale);ctx.strokeRect(originX-scale,-scale/2,2*scale,scale);
  ctx.strokeStyle='#856f44';ctx.lineWidth=2;for(let x=-.9;x<=.9;x+=.3){ctx.beginPath();ctx.moveTo(originX+x*scale,-scale/2);ctx.lineTo(originX+x*scale,scale/2);ctx.stroke();}
  const loadX=originX+Number(xInput.value)*scale;
  if(Number(massInput.value)>0){ctx.fillStyle='#d07343';ctx.fillRect(loadX-14,-14,28,28);ctx.strokeStyle='#ffd2af';ctx.strokeRect(loadX-14,-14,28,28);}
  ctx.fillStyle='#edc85a';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8ad7df';ctx.beginPath();ctx.arc(originX,0,5,0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.font='14px system-ui';ctx.fillStyle='#edc85a';ctx.fillText('● Center of mass',18,25);ctx.fillStyle='#8ad7df';ctx.fillText('● Geometric centre / force point',18,48);
  ctx.fillStyle='#e5d5b2';ctx.fillText(`Time: ${fmt(t,2)} s    Height: ${fmt(body.pos.y,2)} m    Angle: ${fmt(body.angle*180/Math.PI,2)}°    ω: ${fmt(body.angularVelocity,3)} rad/s`,18,h-18);
}
function advance(){
  if(!playing)return;
  body.applyForceAtLocalPoint({x:0,y:12},designPointToBodyLocal(data,{x:0,y:0}));
  stepRigidBody(body,fixedDt);t+=fixedDt;
  if(!continuous&&t>=1.5-1e-8){playing=false;$('run').textContent='Run again';$('status').textContent=`Finished: rotation ${fmt(body.angle*180/Math.PI,2)}°, same force applied to this distribution`;}
}
function frame(now){if(!prev)prev=now;const elapsed=Math.min((now-prev)/1000,.05);prev=now;
  if(playing){acc+=elapsed;let n=0;while(acc>=fixedDt&&n<15){advance();acc-=fixedDt;n++;}}paint();requestAnimationFrame(frame);}
for(const el of [massInput,xInput])el.addEventListener('input',()=>renderData(true));
$('run').addEventListener('click',()=>{renderData();playing=true;continuous=false;$('run').textContent='Restart demonstration';$('status').textContent='Running';});
$('balanced').addEventListener('click',()=>{massInput.value=0;xInput.value=0;renderData();});
$('right').addEventListener('click',()=>{massInput.value=2;xInput.value=.8;renderData();});
$('left').addEventListener('click',()=>{massInput.value=2;xInput.value=-.8;renderData();});
$('continuous').onclick=()=>{if(t>=1.5&&!continuous)renderData();continuous=true;playing=true;$('status').textContent='Continuous physics: free body, camera follows vertical translation';};
$('pauseLive').onclick=()=>{playing=false;$('status').textContent=`Paused at ${fmt(t,2)} s`;};
renderData();requestAnimationFrame(frame);
