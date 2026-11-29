import {Body} from '../../engine/body.js';
import {Vec2} from '../../engine/vec2.js';
import {createPedestal} from '../../engine/pedestals.js';
import {resolveCirclePedestalContact} from '../../engine/contact-response.js';
import {runContactDemoTests} from './contact-tests.js';
const $=id=>document.getElementById(id);
const ids=['mass','radius','drop','gravity','restitution'];
const canvas=$('scene'),ctx=canvas.getContext('2d'),plot=$('plot'),p=plot.getContext('2d');
const surface=createPedestal({id:'contact-demo',x:0,topY:0,width:3.6,height:.38});
let body,elapsed=0,playing=false,mode='timed',last=null,acc=0,impacts=0,lastImpulse=0,lastLoss=0,history=[];
const vals=()=>Object.fromEntries(ids.map(id=>[id,+$(id).value]));
function reset(){const v=vals();body=new Body({m:v.mass,pos:new Vec2(0,v.drop),vel:new Vec2(0,0),radius:v.radius});elapsed=0;playing=false;last=null;acc=0;impacts=0;lastImpulse=0;lastLoss=0;history=[];$('pause').textContent='Pause';$('status').textContent='Ready';render();}
function handleSlider(id){if(playing&&mode==='continuous'&&id!=='drop'){const v=vals();if(id==='mass'){body.m=v.mass;body.invMass=1/v.mass;body.configureGeometry({type:'disk',radius:body.radius});}if(id==='radius'){body.configureGeometry({type:'disk',radius:v.radius});body.pos.y=Math.max(body.pos.y,v.radius);}render();}else reset();}
function step(dt){const v=vals();const gy=v.gravity;
 // The free-fall integration is semi-implicit Euler. Contact solver handles normal impulse.
 if(body.pos.y<=body.radius+1e-9 && Math.abs(body.vel.y)<gy*dt*2){body.pos.y=body.radius;body.vel.y=0;}
 else{body.vel.y-=gy*dt;body.pos.y+=body.vel.y*dt;
 const before=body.vel.y;if(body.pos.y<body.radius){const r=resolveCirclePedestalContact(body,surface,{restitution:v.restitution});if(r&&r.normalImpulse>0){impacts++;lastImpulse=r.normalImpulse;lastLoss=Math.max(0,.5*body.m*(before**2-body.vel.y**2));}}}
 elapsed+=dt;if(!history.length||elapsed-history[history.length-1].t>.012){history.push({t:elapsed,y:body.pos.y,vy:body.vel.y});if(history.length>850)history.shift();}
}
function render(){const v=vals();const units={mass:' kg',radius:' m',drop:' m',gravity:' m/s²',restitution:''};for(const id of ids)$(id+'-value').textContent=v[id].toFixed(id==='mass'?1:2)+units[id];$('time').textContent=elapsed.toFixed(2)+' s';$('height-value').textContent=Math.max(0,body.pos.y-body.radius).toFixed(3)+' m';$('speed').textContent=body.vel.y.toFixed(3)+' m/s';$('impacts').textContent=String(impacts);$('impulse').textContent=lastImpulse.toFixed(2)+' N·s';$('loss').textContent=lastLoss.toFixed(2)+' J';const speed=Math.sqrt(2*v.gravity*Math.max(0,v.drop-v.radius));$('impact-prediction').textContent=speed.toFixed(3)+' m/s';$('rebound-prediction').textContent=(v.restitution*speed).toFixed(3)+' m/s';$('impulse-prediction').textContent=(v.mass*(1+v.restitution)*speed).toFixed(3)+' N·s';$('energy-ratio').textContent=(100*v.restitution**2).toFixed(1)+'%';
 let W=canvas.width,H=canvas.height;ctx.fillStyle='#092630';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#254a55';ctx.lineWidth=1;for(let x=0;x<W;x+=38){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 const scale=105,baseY=H-48;const sx=W/2,sy=baseY-body.pos.y*scale;ctx.fillStyle='#ad885b';ctx.strokeStyle='#e4bd73';ctx.lineWidth=3;ctx.fillRect(sx-surface.width*scale/2,baseY,surface.width*scale,.38*scale);ctx.strokeRect(sx-surface.width*scale/2,baseY,surface.width*scale,.38*scale);ctx.fillStyle='#c89969';ctx.strokeStyle='#f4cf93';ctx.beginPath();ctx.arc(sx,sy,body.radius*scale,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#f4cc6a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(sx+body.radius*scale+14,sy);ctx.lineTo(sx+body.radius*scale+14,sy-body.vel.y*18);ctx.stroke();ctx.fillStyle='#e8dbba';ctx.font='14px system-ui';ctx.fillText('Surface y = 0 · frictionless normal impact',16,25);
 const pw=plot.width,ph=plot.height;p.fillStyle='#092630';p.fillRect(0,0,pw,ph);p.fillStyle='#ead3a7';p.font='13px system-ui';p.fillText('Center height vs time (most recent 6 seconds)',12,21);const min=Math.max(0,elapsed-6);p.strokeStyle='#e4bd73';p.lineWidth=2;p.beginPath();let first=true;for(const h of history){if(h.t<min)continue;const x=(h.t-min)/6*pw,y=ph-17-h.y/3.6*(ph-43);if(first){p.moveTo(x,y);first=false;}else p.lineTo(x,y);}p.stroke();}
function frame(now){if(playing){if(last!==null){acc+=Math.min((now-last)/1000,.06);let n=0;while(acc>=.002&&n<60&&(mode==='continuous'||elapsed<4)){step(.002);acc-=.002;n++;}if(mode==='timed'&&elapsed>=4){playing=false;$('status').textContent='Timed run complete';}}last=now;render();if(playing)$('status').textContent=mode==='continuous'?`Continuous simulation — ${elapsed.toFixed(2)} s`:`Timed demonstration — ${elapsed.toFixed(2)} / 4.00 s`;}requestAnimationFrame(frame);}
for(const id of ids)$(id).addEventListener('input',()=>handleSlider(id));
$('timed').onclick=()=>{reset();mode='timed';playing=true;};$('continuous').onclick=()=>{reset();mode='continuous';playing=true;};
$('pause').onclick=()=>{playing=!playing;last=null;$('pause').textContent=playing?'Pause':'Resume';};$('reset').onclick=reset;
$('checks').onclick=()=>{const r=runContactDemoTests();$('result').textContent=`${r.filter(x=>x.pass).length}/${r.length} PASS`;$('results').replaceChildren();for(const x of r){let tr=document.createElement('tr');for(const item of [x.pass?'PASS':'FAIL',x.name,x.observed]){let td=document.createElement('td');td.textContent=item;tr.append(td)}$('results').append(tr);}$('modal').showModal();};$('close').onclick=()=>$('modal').close();
reset();requestAnimationFrame(frame);
