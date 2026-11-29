/* Expanded time-history graph viewer. Never steps or modifies physics. */
(()=>{
 'use strict';
 function init(){
  const plot=document.querySelector('canvas#plot, canvas#graph, canvas#chart, canvas#history');
  if(!plot){return;} // Do not enlarge the scene when the user asked for the lower time-history graph.
  if(plot.dataset.expandedReady)return;plot.dataset.expandedReady='1';
  const button=document.createElement('button');button.type='button';button.textContent='⤢ Expand time-history graph';
  button.title='Open the graph below the simulation in a separate, larger window';
  button.style.cssText='cursor:pointer;color:#f4d18c;background:#193b43;border:1px solid #b59a60;border-radius:6px;padding:9px 13px;margin:8px 4px 10px 0;font:inherit;';
  plot.insertAdjacentElement('afterend',button);
  let popup=null;
  button.onclick=()=>{
   if(popup&&!popup.closed){popup.focus();return}
   popup=window.open('','burialshaft-time-history-'+(document.body.dataset.kind||document.body.dataset.demo||'lab'),'width=1180,height=760,resizable=yes,scrollbars=yes');
   if(!popup){alert('Allow pop-ups for 127.0.0.1 to use the expanded graph.');return}
   const d=popup.document;d.open();d.write(`<!doctype html><html><head><meta charset="utf-8"><title>Expanded Physics Time-History Graph</title><style>body{background:#09232d;color:#f6dfb3;font:16px system-ui;margin:0;padding:20px}header{display:flex;align-items:center;justify-content:space-between;gap:12px}h1{font-size:22px}button{background:#163943;color:#f6dfb3;border:1px solid #a98e57;padding:10px;border-radius:6px;cursor:pointer}canvas{display:block;width:100%;height:60vh;border:1px solid #648078;border-radius:8px;background:#09232d}p{color:#bfd2d1;font-size:14px}</style></head><body><header><h1>Time-history graph</h1><button id="close">Close</button></header><canvas id="copy"></canvas><p>Live enlargement of the plot below the original simulation. Use the original sliders and playback controls. Closing this window does not stop or alter the physics.</p></body></html>`);d.close();
   d.getElementById('close').onclick=()=>popup.close();const dest=d.getElementById('copy'),ctx=dest.getContext('2d');
   function paint(){if(!popup||popup.closed||!plot.isConnected)return;dest.width=plot.width;dest.height=plot.height;try{ctx.drawImage(plot,0,0)}catch{}popup.requestAnimationFrame(paint)}paint();
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
