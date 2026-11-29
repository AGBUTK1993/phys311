import {makeDistributedRope,stepDistributedRope,staticTension,distributedEnergy} from '../../engine/distributed-rope.js';
const $=id=>document.getElementById(id);
const canvas=$('view'),ctx=canvas.getContext('2d');
const ids=['segments','density','diameter','payload','wear','kick','damping'];
const values={segments:8,density:900,diameter:6,payload:4,wear:100,kick:0,damping:0.12};
let world=null,traces=[],playingLive=false,lastClock=0,accumulator=0,message='Set conditions and run the 2.0 s simulation.';
function settings(){for(const id of ids){values[id]=Number($(id).value);$(id+'Value').textContent={diameter:`${values[id]} mm`,payload:`${values[id]} kg`,density:`${values[id]} kg/m³`,wear:`${values[id]}%`,kick:`${values[id]} m/s`,damping:values[id].toFixed(2),segments:String(values[id])}[id];}}
function construct(){playingLive=false;world=makeDistributedRope({segments:values.segments,density:values.density,diameter:values.diameter/1000,payloadMass:values.payload,strengthFactor:values.wear/100,dampingRatio:values.damping,initialSpeed:values.kick,youngModulus:5e7,start:'equilibrium'});traces=[];message='Ready. Each segment has its own inertia and tension.';draw();}
function p(x,y){ctx.fillStyle=x;ctx.fillText(y,0,0)}
function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#071c23';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#214650';ctx.lineWidth=1;for(let x=40;x<canvas.width;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke();}for(let y=30;y<canvas.height;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke();}
ctx.font='13px system-ui';ctx.fillStyle='#e6c17d';ctx.fillText('Segmented rope (vertical 1-D physical model)',18,21);
if(!world)return;
const {segments,y,tensions,broken}=world;const physicalLength=Math.max(3.7,y[segments]+.5);const scale=Math.min(108,365/physicalLength);const startX=canvas.width*.28,startY=45;
ctx.strokeStyle='#74bec6';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(startX-42,startY);ctx.lineTo(startX+42,startY);ctx.stroke();
for(let j=0;j<segments;j++){const ay=startY+y[j]*scale,by=startY+y[j+1]*scale;ctx.strokeStyle=broken[j]?'#e46b63':`hsl(${Math.max(3,175-Math.min(1,tensions[j]/Math.max(1,world.materialRope.breakingStrength))*155)} 76% 65%)`;ctx.lineWidth=broken[j]?2:4;ctx.setLineDash(broken[j]?[4,8]:[]);ctx.beginPath();ctx.moveTo(startX,ay);ctx.lineTo(startX,by);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=broken[j]?'#eb7777':'#b8dedc';ctx.beginPath();ctx.arc(startX,by,3,0,Math.PI*2);ctx.fill();}
const py=Math.min(canvas.height-20,startY+y[segments]*scale);ctx.fillStyle='#ba9164';ctx.fillRect(startX-27,py,54,30);ctx.strokeStyle='#e1c68b';ctx.strokeRect(startX-27,py,54,30);
ctx.fillStyle='#cfe1df';ctx.fillText(`Top: ${tensions[0].toFixed(2)} N`,startX+55,startY+30);ctx.fillText(`Middle: ${tensions[Math.floor((segments-1)/2)].toFixed(2)} N`,startX+55,startY+53);ctx.fillText(`Bottom: ${tensions[segments-1].toFixed(2)} N`,startX+55,startY+76);
ctx.fillText(`Rope: ${world.ropeMass.toFixed(3)} kg`,startX+55,startY+110);ctx.fillText(`Payload: ${world.payloadMass.toFixed(2)} kg`,startX+55,startY+133);ctx.fillText(`Broken: ${broken.filter(Boolean).length}/${segments}`,startX+55,startY+156);
ctx.fillText(`t=${world.time.toFixed(2)} s · payload speed=${world.v[segments].toFixed(2)} m/s`,18,canvas.height-13);
const chartX=canvas.width*.56,chartY=251,cw=canvas.width*.4,ch=130;ctx.strokeStyle='#59828a';ctx.strokeRect(chartX,chartY,cw,ch);ctx.fillStyle='#f4d39b';ctx.fillText('Top / middle / bottom tension vs time',chartX,chartY-12);
const limit=Math.max(10,world.materialRope.breakingStrength,...traces.flatMap(t=>[t.a,t.b,t.c]));
for(const [key,color] of [['a','#f7ca68'],['b','#76d6d5'],['c','#c0a0f5']]){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();traces.forEach((t,i)=>{const xx=chartX+((t.time-Math.max(0,world.time-2))/2)*cw,yy=chartY+ch-(t[key]/limit)*ch;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)});ctx.stroke();}
}
function report(){if(!world)return;const upper=staticTension(world,0),lower=staticTension(world,world.segments-1);$('summary').innerHTML=`<strong>${world.broken.some(Boolean)?'ROPE FAILURE':'RUN COMPLETE'}</strong> · top static load ${upper.toFixed(2)} N · bottom static load ${lower.toFixed(2)} N · rope mass ${world.ropeMass.toFixed(3)} kg · events ${world.events.length}.`;}
function run(){construct();const duration=2,dt=.006,n=Math.round(duration/dt);for(let i=0;i<n;i++){stepDistributedRope(world,duration/n);if(i%3===0){const t=world.tensions;traces.push({time:world.time,a:t[0],b:t[Math.floor((world.segments-1)/2)],c:t[world.segments-1]});}}draw();report();}
for(const id of ids)$(id).addEventListener('input',()=>{settings();construct();report();});
$('run').onclick=run;
$('balanced').onclick=()=>{const v={segments:8,density:900,diameter:6,payload:4,wear:100,kick:0,damping:.12};for(const k in v)$(k).value=v[k];settings();construct();report()};
$('dense').onclick=()=>{$('density').value=1800;$('payload').value=4;settings();construct();run()};
$('kickPreset').onclick=()=>{$('kick').value=1.5;settings();construct();run()};
$('breakPreset').onclick=()=>{$('wear').value=8;$('payload').value=24;settings();construct();run()};
$('continuous').onclick=()=>{playingLive=true;lastClock=0;message='Running continuously';};
$('pauseLive').onclick=()=>{playingLive=false;lastClock=0;message='Paused';report();};
function liveFrame(now){if(playingLive){if(!lastClock)lastClock=now;accumulator+=Math.min(.05,(now-lastClock)/1000);lastClock=now;let i=0;while(accumulator>=.003&&i++<20){stepDistributedRope(world,.003);if(i%2===0){const t=world.tensions;traces.push({time:world.time,a:t[0],b:t[Math.floor((world.segments-1)/2)],c:t[world.segments-1]});}accumulator-=.003;}traces=traces.filter(p=>p.time>=world.time-2);draw();report();}requestAnimationFrame(liveFrame)}
settings();construct();report();requestAnimationFrame(liveFrame);
