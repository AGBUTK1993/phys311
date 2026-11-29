import {Body} from '../../engine/body.js';
import {Vec2} from '../../engine/vec2.js';
import {createPedestal} from '../../engine/pedestals.js';
import {applyPedestalSlidingFriction} from '../../engine/contact-friction.js';
import {runFrictionTests} from './friction-tests.js';
const $=id=>document.getElementById(id), ids=['mass','force','muStatic','muKinetic','initialSpeed'];
const canvas=$('scene'),ctx=canvas.getContext('2d'),plot=$('plot'),pc=plot.getContext('2d');
const pedestal=createPedestal({id:'friction-lab',x:0,topY:0,width:100000,height:.5});
let body,elapsed,playing=false,mode='timed',last=null,acc=0,lastResult=null,history=[];
const values=()=>Object.fromEntries(ids.map(id=>[id, +$(id).value]));
function reset(){const v=values();body=new Body({m:v.mass,radius:.24,pos:new Vec2(0,.24),vel:new Vec2(v.initialSpeed,0)});elapsed=0;playing=false;last=null;acc=0;lastResult=null;history=[];$('pause').textContent='Pause';$('status').textContent='Ready';render();}
function slider(id){const v=values();if(v.muKinetic>v.muStatic){if(id==='muStatic')$('muKinetic').value=v.muStatic;else $('muStatic').value=v.muKinetic;}
 if(playing&&mode==='continuous'&&id!=='initialSpeed'){if(id==='mass'){body.m=values().mass;body.invMass=1/body.m;body.configureGeometry({type:'disk',radius:body.radius});}render();}else reset();}
function step(dt){const v=values();body.force.set(v.force,0);const normal=body.m*9.81;lastResult=applyPedestalSlidingFriction(body,pedestal,{muStatic:v.muStatic,muKinetic:v.muKinetic,normalForce:normal,dt});const ax=body.force.x/body.m;body.vel.x+=ax*dt;body.pos.x+=body.vel.x*dt;elapsed+=dt;if(!history.length||elapsed-history[history.length-1].t>=.015){history.push({t:elapsed,v:body.vel.x});if(history.length>900)history.shift();}}
function render(){const v=values();const units={mass:' kg',force:' N',muStatic:'',muKinetic:'',initialSpeed:' m/s'};for(const id of ids)$(id+'-value').textContent=v[id].toFixed(id==='force'?0:2)+units[id];$('time').textContent=elapsed.toFixed(2)+' s';$('speed').textContent=body.vel.x.toFixed(3)+' m/s';$('travel').textContent=body.pos.x.toFixed(3)+' m';$('regime').textContent=lastResult?.regime||'ready';$('friction').textContent=(lastResult?.frictionFx||0).toFixed(2)+' N';$('acceleration').textContent=((lastResult?.netFx||0)/body.m).toFixed(3)+' m/s²';$('static-limit').textContent=(v.muStatic*v.mass*9.81).toFixed(2)+' N';$('kinetic-limit').textContent=(v.muKinetic*v.mass*9.81).toFixed(2)+' N';$('net-accel').textContent=((lastResult?.netFx||0)/body.m).toFixed(3)+' m/s²';
const w=canvas.width,h=canvas.height;ctx.fillStyle='#092630';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#234954';for(let x=0;x<w;x+=38){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
// The camera tracks the disk, but world-fixed milestones move relative to it.
// This is translation, not simulated angular rolling.
const pixelsPerMeter=48, cameraX=body.pos.x;
const by=h*.7,r=27,bx=w/2;
ctx.fillStyle='#b6905b';ctx.fillRect(0,by+r,w,32);
const firstMarker=Math.floor((cameraX-w/(2*pixelsPerMeter))/1);
ctx.lineWidth=2;ctx.strokeStyle='#e5cf9d';ctx.fillStyle='#e5cf9d';ctx.font='12px system-ui';
for(let n=firstMarker;n<firstMarker+Math.ceil(w/pixelsPerMeter)+3;n++){
 const screenX=bx+(n-cameraX)*pixelsPerMeter;
 ctx.beginPath();ctx.moveTo(screenX,by+r);ctx.lineTo(screenX,by+r+14);ctx.stroke();
 if(n%2===0)ctx.fillText(n+'m',screenX+3,by+r+27);
}
ctx.setLineDash([5,4]);ctx.strokeStyle='#85aab0';ctx.beginPath();
const zeroX=bx-cameraX*pixelsPerMeter;
if(zeroX>=0&&zeroX<=w){ctx.moveTo(zeroX,0);ctx.lineTo(zeroX,by+r);}ctx.stroke();ctx.setLineDash([]);
// Paint a disk stripe fixed to screen orientation: G10 has no angular velocity.
ctx.fillStyle='#c89969';ctx.strokeStyle='#f4cf93';ctx.lineWidth=3;ctx.beginPath();ctx.arc(bx,by,r,0,2*Math.PI);ctx.fill();ctx.stroke();
function arrow(y,f,color){if(Math.abs(f)<.02)return;let dx=Math.sign(f)*Math.min(150,Math.abs(f)*7);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(bx,y);ctx.lineTo(bx+dx,y);ctx.stroke();ctx.beginPath();ctx.moveTo(bx+dx,y);ctx.lineTo(bx+dx-Math.sign(f)*10,y-6);ctx.lineTo(bx+dx-Math.sign(f)*10,y+6);ctx.closePath();ctx.fill();}
arrow(by-40,v.force,'#82d4e3');arrow(by+43,lastResult?.frictionFx||0,'#f1bf65');ctx.fillStyle='#e3d7b6';ctx.font='15px system-ui';ctx.fillText('Disk slides (no rotation modeled) · x = '+body.pos.x.toFixed(2)+' m',14,24);
const pw=plot.width,ph=plot.height;pc.fillStyle='#092630';pc.fillRect(0,0,pw,ph);pc.fillStyle='#ead3a7';pc.font='13px system-ui';pc.fillText('Horizontal speed vs time (recent 6 seconds)',12,20);const tmin=Math.max(0,elapsed-6);pc.strokeStyle='#e5bf76';pc.lineWidth=2;pc.beginPath();let first=true;for(let item of history){if(item.t<tmin)continue;let x=(item.t-tmin)/6*pw;let y=ph/2-item.v/7*(ph*.8);if(first){pc.moveTo(x,y);first=false}else pc.lineTo(x,y)}pc.stroke();}
function frame(now){if(playing){if(last!==null){acc+=Math.min((now-last)/1000,.06);let n=0;while(acc>=.002&&n<60&&(mode==='continuous'||elapsed<4)){step(.002);acc-=.002;n++;}if(mode==='timed'&&elapsed>=4){playing=false;$('status').textContent='Timed run complete';}}last=now;render();if(playing)$('status').textContent=mode==='continuous'?`Continuous simulation — ${elapsed.toFixed(2)} s`:`Timed demonstration — ${elapsed.toFixed(2)} / 4.00 s`;}requestAnimationFrame(frame)}
for(const id of ids)$(id).addEventListener('input',()=>slider(id));$('timed').onclick=()=>{reset();mode='timed';playing=true};$('continuous').onclick=()=>{reset();mode='continuous';playing=true};$('pause').onclick=()=>{playing=!playing;last=null;$('pause').textContent=playing?'Pause':'Resume'};$('reset').onclick=reset;
$('checks').onclick=()=>{let r=runFrictionTests();$('result').textContent=`${r.filter(x=>x.pass).length}/${r.length} PASS`;$('results').replaceChildren();for(let x of r){let row=document.createElement('tr');for(let s of [x.pass?'PASS':'FAIL',x.name,x.observed]){let cell=document.createElement('td');cell.textContent=s;row.append(cell)}$('results').append(row)}$('modal').showModal()};$('close').onclick=()=>$('modal').close();reset();requestAnimationFrame(frame);
