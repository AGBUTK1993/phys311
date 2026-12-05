const catalogResponse = await fetch('./demo-catalog.json', {cache:'no-store'});
const catalog = await catalogResponse.json();
const holder=document.querySelector('#gallery');const chamber=document.querySelector('#chamber'),taylor=document.querySelector('#taylor');
let selectedTag='All topics';
const topicSet=[...new Set(catalog.flatMap(x=>x.tags||[]))].sort();
const tagSelector=document.createElement('select');tagSelector.setAttribute('aria-label','Filter by physics topic');tagSelector.style.cssText='background:#193943;color:#eadfc7;border:1px solid #75918b;border-radius:8px;padding:11px 14px;margin-left:8px;font:inherit;max-width:100%';
for(const label of ['All topics',...topicSet]){const op=document.createElement('option');op.value=label;op.textContent=label;tagSelector.append(op)}
document.querySelector('.tabs').append(tagSelector);
let activeMode='chamber';tagSelector.addEventListener('change',()=>{selectedTag=tagSelector.value;render(activeMode)});
const chapterLabels={1:"Newton's Laws",3:"Momentum and Angular Momentum",4:"Energy",5:"Oscillations",10:"Rigid Body Rotation",16:"Continuum Mechanics"};
function card(x){
 const a=document.createElement('a');a.href=x.url;a.className='card';
 const visual=document.createElement('div');visual.className='visual';visual.setAttribute('aria-hidden','true');
 const icon=document.createElement('span');
 icon.className='visual-icon';
 icon.textContent=x.symbol;
 if (!x.symbol?.includes('🏺')) icon.classList.add('visual-icon--firelit');
 visual.append(icon);
 const details=document.createElement('div');details.className='details';
 const title=document.createElement('strong');title.textContent=x.title;
 const meta=document.createElement('div');meta.className='card-meta';
 const tag=document.createElement('span');tag.className='category-tag';tag.textContent=x.type || (x.id>='demo07'?'Foundational':'Advanced');
 meta.append(tag); for(const item of (x.tags||[])){const label=document.createElement('span');label.className='topic-tag';label.textContent=item;meta.append(label)}
 const description=document.createElement('p');description.textContent=x.description;
 const action=document.createElement('small');action.textContent='Open experiment & live checks';
 details.append(title,meta,description,action);a.append(visual,details);return a;
}
function group(title,items){if(!items.length)return;const h=document.createElement('h2');h.className='group';h.textContent=title;const g=document.createElement('div');g.className='grid';for(const x of items)g.append(card(x));holder.append(h,g)}
function render(mode){activeMode=mode;const source=catalog.filter(x=>selectedTag==='All topics'||(x.tags||[]).includes(selectedTag));holder.replaceChildren();chamber.setAttribute('aria-pressed',String(mode==='chamber'));taylor.setAttribute('aria-pressed',String(mode==='taylor'));if(mode==='chamber'){let shown=new Set();for(let n=1;n<=5;n++){const items=source.filter(x=>x.chambers.includes(n)&&!shown.has(x.id));items.forEach(x=>shown.add(x.id));group(`Chamber ${String(n).padStart(2,'0')} — introduced physics`,items)}group('Advanced laboratory experiments',source.filter(x=>!shown.has(x.id)));}else{for(const num of [...new Set(source.map(x=>x.chapter))].sort((a,b)=>a-b)){group(`Taylor, Chapter ${num}: ${chapterLabels[num]??'Related concepts'}`,source.filter(x=>x.chapter===num))}}if(!holder.children.length){const p=document.createElement('p');p.textContent='No demonstrations match this topic in the selected view.';holder.append(p)}}
chamber.addEventListener('click',()=>render('chamber'));taylor.addEventListener('click',()=>render('taylor'));render('chamber');