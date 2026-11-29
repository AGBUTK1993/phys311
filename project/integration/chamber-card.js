/* Chamber Select progress presentation. No effects on existing chamber handlers. */
import {loadDelivery} from './chamber-progress.js';
const badge=document.getElementById('integrated-chamber-progress');
const detail=document.getElementById('integrated-chamber-detail');
function update(){const record=loadDelivery();if(!badge||!detail)return;
 if(!record){badge.textContent='Available';detail.textContent='Deliver all four jars safely to earn a completion record.';return;}
 badge.textContent='Completed ✓';
 detail.textContent=`${record.completions} accepted ${record.completions===1?'delivery':'deliveries'} · Best impact exposure ${record.best.impactEnergy.toFixed(2)} J · ${record.best.impacts} impacts · ${record.best.time.toFixed(2)} s`;
}
window.addEventListener('pageshow',update);
window.addEventListener('focus',update);
update();
