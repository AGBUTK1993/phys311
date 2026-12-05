import { createRig, stepRig, toggleLatch, cargoHeight, floor } from './physics.js';

const id = name => document.getElementById(name);
const trolley = id('trolley'), length = id('length'), latch = id('latch');
const canvas = id('scene'), ctx = canvas.getContext('2d');
let rig = createRig(), last = null, remainder = 0;
const dt = 1 / 240;
const x = value => 40 + 105 * value;
const y = value => 443 - 105 * value;
const line = (points, color, width) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    points.forEach(([px,py], i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
    ctx.stroke();
};

function draw() {
    const { anchor, hook, cargo, offset, tension } = rig;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let col = 40; col <= 690; col += 35) line([[col,0],[col,460]],'#ffffff16',1);
    for (let row = 23; row <= 460; row += 35) line([[0,row],[720,row]],'#ffffff16',1);
    line([[35,y(anchor.y)],[680,y(anchor.y)]],'#a0b9bf',7);
    line([[35,y(floor)+12],[680,y(floor)+12]],'#bd9060',6);
    const hx = x(hook.x), hy = y(hook.y);
    line([[x(anchor.x),y(anchor.y)],[hx,hy]],tension > 0 ? '#f7cf86' : '#b0997c',3);
    ctx.fillStyle = '#ca925e';
    ctx.fillRect(x(cargo.x)-22,y(cargo.y)-24,44,36);
    ctx.beginPath();
    ctx.strokeStyle = '#f4cd82';
    ctx.lineWidth = 2;
    ctx.arc(x(cargo.x),y(cargo.y+cargoHeight),5,0,Math.PI*2);
    ctx.stroke();
    const span = offset ? 3 : 11;
    line([[hx-11,hy-8],[hx-11,hy+5],[hx-span,hy+11]],'#91ced4',4);
    line([[hx+11,hy-8],[hx+11,hy+5],[hx+span,hy+11]],'#91ced4',4);
    line([[hx-11,hy-8],[hx+11,hy-8]],'#91ced4',4);
    id('trolley-value').value = Number(trolley.value).toFixed(2) + ' m';
    id('length-value').value = Number(length.value).toFixed(2) + ' m';
    id('tension').value = tension.toFixed(2) + ' N';
    id('distance').value = Math.hypot(hook.x-cargo.x,hook.y-cargo.y-cargoHeight).toFixed(2) + ' m';
}
function frame(now) {
    if (last !== null) remainder += Math.min(.05, (now-last)/1000);
    last = now;
    while (remainder >= dt) {
        stepRig(rig, Number(trolley.value), Number(length.value), dt);
        remainder -= dt;
    }
    draw();
    requestAnimationFrame(frame);
}
latch.onclick = () => {
    id('status').textContent = toggleLatch(rig);
    latch.textContent = rig.offset ? 'Release cargo' : 'Close claw';
};
id('reset').onclick = () => {
    rig = createRig();
    trolley.value = rig.anchor.x;
    length.value = rig.paidOut;
    latch.textContent = 'Close claw';
    id('status').textContent = 'Move the claw to the cargo eye.';
    draw();
};
draw();
requestAnimationFrame(frame);
