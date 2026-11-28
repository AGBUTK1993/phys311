/* Phase 5E.6-C — Advanced physics hosted inside the game shell.
 * Existing physics, contact, rope, preservation and scoring modules are unchanged.
 */
(() => {
  'use strict';
  const shell=document.getElementById('advanced-game-shell');
  const frame=document.getElementById('advanced-game-frame');
  const returnButton=document.getElementById('advanced-game-return');
  const status=document.getElementById('advanced-game-save-status');
  const card=document.getElementById('advanced-chamber-button');
  if(!shell || !frame || !returnButton || !card) return;
  let open=false;
  let previousFocus=null;
  let completedWhileOpen=false;
  const url='./experimental-chamber.html?embedded=1';
  function openAdvanced(){
    if(open) return;
    previousFocus=document.activeElement;
    completedWhileOpen=false;
    status.textContent='Two-rope rigid-body chamber';
    shell.hidden=false; open=true;
    frame.src=url;
    document.body.style.overflow='hidden';
    returnButton.focus({preventScroll:true});
    window.dispatchEvent(new Event('burial:advanced-opened'));
  }
  function closeAdvanced(){
    if(!open) return;
    open=false;
    // Remove the document to stop its requestAnimationFrame loop completely.
    frame.removeAttribute('src');
    shell.hidden=true;
    document.body.style.overflow='';
    window.dispatchEvent(new Event('burial:advanced-progress-changed'));
    // The existing level-select overlay stays active; never resume the old simulation.
    (card.isConnected ? card : previousFocus)?.focus({preventScroll:true});
    window.dispatchEvent(new Event('burial:advanced-closed'));
  }
  window.addEventListener('burial:open-advanced-chamber',openAdvanced);
  returnButton.addEventListener('click',closeAdvanced);
  window.addEventListener('message',event=>{
    if(!open || event.origin!==window.location.origin || event.source!==frame.contentWindow) return;
    if(event.data?.version!==1) return;
    if(event.data.type==='burial:advanced-return') closeAdvanced();
    if(event.data.type==='burial:advanced-delivery-saved') {
      completedWhileOpen=true;
      // Read the saved result ourselves; never trust score values from frame messages.
      const saved=window.BurialAdvancedProgress?.load();
      status.textContent=saved
        ? `Saved: ${saved.best.preservation.toFixed(1)}% best · ${saved.completions} deliveries`
        : 'Delivery received; progress storage unavailable';
      window.dispatchEvent(new Event('burial:advanced-progress-changed'));
    }
  });
  // Provide a small diagnostic interface for non-destructive integration tests.
  window.BurialAdvancedShell=Object.freeze({
    open:openAdvanced, close:closeAdvanced,
    getState:()=>Object.freeze({open,completedWhileOpen,frameLoaded:open&&Boolean(frame.getAttribute('src'))})
  });
})();
