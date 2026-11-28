(function(){
  const api=window.BurialAdvancedProgress;
  function makeStore(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),peek:()=>m};}
  function run(){const s=makeStore();const base={result:'accepted',preservation:90,time:15,impacts:1,grade:'Excellent'};
    const checks=[]; const check=(name,passed)=>checks.push({name,pass:!!passed});
    check('No save initially',api.read(s)===null);
    check('Not-ready does not save',!api.record({...base,result:'not-ready'},s).saved && api.read(s)===null);
    check('First accepted delivery saves',api.record(base,s).saved && api.read(s).completions===1);
    check('Correct advanced chamber ID',api.read(s).chamberId==='advanced-hoist');
    check('Best score retained after worse delivery',api.record({...base,preservation:80,grade:'Careful'},s).saved && api.read(s).best.preservation===90);
    check('Latest score reflects last delivery',api.read(s).latest.preservation===80);
    check('Better score replaces best',api.record({...base,preservation:95,grade:'Exceptional'},s).saved && api.read(s).best.preservation===95);
    check('Accepted delivery count accumulates',api.read(s).completions===3);
    const old=s.getItem(api.KEY);s.setItem(api.KEY,'not json');check('Corrupt storage handled safely',api.read(s)===null);s.setItem(api.KEY,old);
    const originalProgress='original four chamber progress';s.setItem('burial-original-progress',originalProgress);
    api.record(base,s);check('Other chamber storage keys untouched',s.getItem('burial-original-progress')===originalProgress);
    const text=checks.map(c=>(c.pass?'PASS':'FAIL')+'  '+c.name).join('\n');
    document.getElementById('report').textContent=`${checks.filter(c=>c.pass).length}/${checks.length} checks passed\n\n${text}\n\n${checks.every(c=>c.pass)?'BATCH PASS':'BATCH FAIL'}`;
  }
  document.getElementById('run').onclick=run;
})();