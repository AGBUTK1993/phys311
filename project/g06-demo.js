import {makeWinch,stepWinch} from './engine/dynamic-winch.js';
const $=s=>document.querySelector(s);let frames=[],frame=0,playing=false,lastClock=0;const ids=['radius','drumMass','mass','torque','friction','command'];const C=$('#scene'),ctx=C.getContext('2d'),P=$('#plot'),pc=P.getContext('2d');
let displayTop=3;
const p=v=>Number($(v).value);const fmt=(v,n=2)=>Number(v).toFixed(n);
function options(){return {drumRadius:p('#radius'),drumMass:p('#drumMass'),loadMass:p('#mass'),stallTorque:Math.max(.01,p('#torque')),bearingFriction:p('#friction'),command:p('#command'),initialHeight:1.5};}
function rebuild(){playing=false;const w=makeWinch(options());frames=[{time:0,theta:0,omega:0,height:w.initialHeight,velocity:0,forces:{motor:0,gravity:-w.loadMass*w.gravity*w.drumRadius,net:0},energy:{kinetic:0,potential:w.loadMass*w.gravity*w.initialHeight,total:w.loadMass*w.gravity*w.initialHeight}}];
 for(let i=0;i<750;i++){const r=stepWinch(w,.004);frames.push(r)}
 displayTop=Math.max(3,...frames.map(s=>s.height))*1.05;
 frame=0;update();$('#status').textContent='Ready: click ▶ Play 3.0 s';}
const color=(c)=>{ctx.fillStyle=c;ctx.strokeStyle=c;};
function scene(s){const w=C.width,h=C.height;ctx.clearRect(0,0,w,h);ctx.lineWidth=1;ctx.strokeStyle='#24464f';for(let x=0;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
const base=365, outlineTop=126;
const y=base-s.height*(base-outlineTop)/displayTop;
const inView=y>=outlineTop;
ctx.strokeStyle='#e3cba0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(86,80);ctx.lineTo(450,80);ctx.stroke();const rx=270,ry=110,r=46;ctx.save();ctx.translate(rx,ry);ctx.rotate(-s.theta);ctx.fillStyle='#ac7e48';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e5bd70';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r);ctx.lineTo(0,r);ctx.stroke();ctx.restore();if(inView){ctx.strokeStyle='#68c5d3';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(rx+r,110);ctx.lineTo(rx+r,y);ctx.stroke();ctx.fillStyle='#b88e5b';ctx.fillRect(rx+r-29,y,58,33);ctx.strokeStyle='#e6cfa7';ctx.strokeRect(rx+r-29,y,58,33);}
ctx.font='16px system-ui';ctx.fillStyle='#e4cf9a';ctx.fillText('DRUM',225,190);if(inView)ctx.fillText('PAYLOAD',345,y+18);else ctx.fillText('Payload above display range',345,150);ctx.fillText(`t = ${fmt(s.time)} s`,28,40);ctx.fillText(`height = ${fmt(s.height)} m`,28,64);ctx.fillText(`ω = ${fmt(s.omega)} rad/s`,28,90);if(s.height<=0)ctx.fillText('FLOOR LIMIT',450,380);
}
function graph(){const c=pc,W=P.width,H=P.height;c.clearRect(0,0,W,H);c.strokeStyle='#264650';c.lineWidth=1;for(let i=0;i<=6;i++){let x=45+(W-75)*i/6;c.beginPath();c.moveTo(x,16);c.lineTo(x,H-30);c.stroke();c.fillStyle='#bdcdd0';c.fillText(`${fmt(i*.5,1)}s`,x-10,H-9)}
const samples=frames;const max=Math.max(1,...samples.map(s=>Math.abs(s.omega)));function line(color,get){c.strokeStyle=color;c.lineWidth=2;c.beginPath();for(let i=0;i<=frame;i++){const x=45+(W-75)*i/(samples.length-1),y=(H-30)/2-(get(samples[i])/max)*(H-60)/2;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();}line('#efc679',s=>s.omega);c.fillStyle='#efc679';c.fillText('Angular velocity ω (rad/s)',48,13);}
function update(){const s=frames[frame];scene(s);graph();$('#stats').innerHTML=[['Time',`${fmt(s.time)} s`],['Height',`${fmt(s.height)} m`],['Speed',`${fmt(s.velocity)} m/s`],['Angular speed',`${fmt(s.omega)} rad/s`],['Motor torque',`${fmt(s.forces.motor)} N·m`],['Net torque',`${fmt(s.forces.net)} N·m`],['Kinetic energy',`${fmt(s.energy.kinetic)} J`],['Potential energy',`${fmt(s.energy.potential)} J`]].map(([a,b])=>`<div class="stat"><small>${a}</small><div><strong>${b}</strong></div></div>`).join('');for(let [a,b] of [['#rv',`${fmt(p('#radius'))} m`],['#dv',`${p('#drumMass')} kg`],['#mv',`${p('#mass')} kg`],['#tv',`${p('#torque')} N·m`],['#fv',`${fmt(p('#friction'))} N·m`],['#cv',fmt(p('#command'),1)]])$(a).textContent=b;}
function animate(now){if(playing){if(!lastClock)lastClock=now;const dt=Math.max(0,Math.min(.1,(now-lastClock)/1000));lastClock=now;frame=Math.min(frames.length-1,frame+Math.max(1,Math.round(dt/.004)));update();if(frame>=frames.length-1){playing=false;$('#status').textContent='RUN COMPLETE — 3.00 s simulated'}}requestAnimationFrame(animate)}
$('#play').onclick=()=>{if(frame>=frames.length-1)frame=0;playing=true;lastClock=0;$('#status').textContent='Playing motion and graph...'};
$('#pause').onclick=()=>{playing=false;lastClock=0;$('#status').textContent=`Paused at ${fmt(frames[frame].time)} s`};$('#reset').onclick=rebuild;
for(let id of ids)$('#'+id).addEventListener('input',rebuild);
for(let b of document.querySelectorAll('[data-preset]'))b.onclick=()=>{const mode=b.dataset.preset;const settings=mode==='light'?{mass:3,torque:50,command:1}:mode==='heavy'?{mass:20,torque:35,command:1}:{mass:6,torque:15,command:-1};for(let [k,v] of Object.entries(settings))$('#'+k).value=v;rebuild();};
rebuild();requestAnimationFrame(animate);
