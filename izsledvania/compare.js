(()=>{
 const root=$('compare'), chosen=new Set(), days=new Set();
 let initialized=false,from='',to='',query='',onlySelected=false;
 const sources=new Set();
 let bySource=false,allSources=true;
 const sourceOf=r=>(r.source||'').trim();
 const sourceName=s=>s||'Без посочен източник';
 const key=r=>JSON.stringify([r.marker,r.unit,r.mat]);
 const iso=d=>new Date(dateKey(d)).toISOString().slice(0,10);
 window.renderCompare=()=>{
  const origins=[...new Set(data.map(sourceOf))].sort((a,b)=>a&&b?alpha(a,b):a?-1:1);
  if(allSources)origins.forEach(v=>sources.add(v));
  const groups=new Map();
  for(const r of data){const k=key(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  const names=[...groups.keys()].sort((a,b)=>{const x=JSON.parse(a),y=JSON.parse(b);return alpha(x[0],y[0])||alpha(x[1],y[1])||alpha(x[2],y[2])});
  const dates=[...new Set(data.map(r=>r.day).filter(Boolean))].sort((a,b)=>dateKey(a)-dateKey(b));
  if(!initialized&&dates.length){initialized=true;dates.slice(-3).forEach(d=>days.add(d))}
  const openState=Object.fromEntries([...root.querySelectorAll('details[data-picker]')].map(d=>[d.dataset.picker,d.open]));
  root.replaceChildren(E('h2','Сравни периоди'));
  const tools=E('div');tools.className='compare-tools compare-period';
  for(const [label,v,set] of [['От',from,x=>from=x],['До',to,x=>to=x]]){
   const l=E('label',label),i=E('input');i.type='date';i.value=v;i.onchange=()=>set(i.value);l.append(i);tools.append(l);
  }
  const msg=E('span');msg.className='compare-message';msg.setAttribute('role','status');
  const add=E('button','Добави периода');add.type='button';add.onclick=()=>{
   if(from&&to&&from>to){msg.textContent='Началната дата трябва да е преди крайната.';return}
   const inRange=dates.filter(d=>(!from||iso(d)>=from)&&(!to||iso(d)<=to));
   inRange.forEach(d=>days.add(d));refreshDates();drawTable();msg.textContent=inRange.length?'Добавени дати: '+inRange.length:'Няма дати в периода.';
  };
  tools.append(add,msg);root.append(tools);
  const modes=E('div');modes.className='compare-tools source-modes';
  modes.setAttribute('role','group');modes.setAttribute('aria-label','Сравнение');
  for(const [name,value] of [['По дати',false],['По източници',true]]){
   const b=E('button',name);b.type='button';b.setAttribute('aria-pressed',String(bySource===value));
   b.onclick=()=>{
    bySource=value;
    for(const item of modes.children)item.setAttribute('aria-pressed',String(item===b));
    sourcePanel.open=bySource;
    drawTable();
   };
   modes.append(b);
  }
  root.append(modes);
  let refreshDates=()=>{},sourcePanel;
  for(const [title,items,set,type] of [['Дати',dates,days,'dates'],['Източници',origins,sources,'sources'],['Показатели',names,chosen,'markers']]){
   const details=E('details');details.dataset.picker=type;details.open=openState[type]??(type!=='sources'||bySource);
   if(type==='sources')sourcePanel=details;
   details.className='compare-picker';const summary=E('summary');details.append(summary);
   const bar=E('div');bar.className='compare-tools';
   const panel=E('div');panel.className='compare-pills compare-'+type;
   const label=k=>type==='dates'?k:JSON.parse(k).filter(Boolean).join(' · ');
   const searchMatches=()=>items.filter(k=>type!=='markers'||normDict(label(k)).includes(normDict(query)));
   const filtered=()=>searchMatches().filter(k=>type!=='markers'||!onlySelected||set.has(k));
   const updateCount=()=>{summary.textContent=title+' · '+items.filter(k=>set.has(k)).length+(type==='sources'?' от '+items.length:'')};
   const draw=()=>{
    panel.replaceChildren();
    for(const k of filtered()){
     const l=E('label');l.className='compare-choice';
     const c=E('input');c.type='checkbox';c.checked=set.has(k);
     const text=E('span');text.className='compare-choice-text';
     if(type==='sources')text.textContent=sourceName(k);else if(type==='dates')text.textContent=k;
     else{const [name,unit,mat]=JSON.parse(k);text.append(E('strong',name));const meta=E('small',[unit,mat].filter(Boolean).join(' · '));if(meta.textContent)text.append(meta)}
     c.onchange=()=>{c.checked?set.add(k):set.delete(k);if(type==='sources')allSources=items.every(x=>set.has(x));updateCount();if(onlySelected&&type==='markers'&&!c.checked)draw();drawTable()};
     l.append(c,text);panel.append(l);
    }
    if(!panel.children.length)panel.append(E('p','Няма съвпадения.'));
    updateCount();
   };
   if(type==='markers'){
    const q=E('input');q.type='search';q.placeholder='Търси показател…';q.setAttribute('aria-label','Търси показател');q.value=query;q.oninput=()=>{query=q.value;draw()};bar.append(q);
   }
   for(const [txt,fn] of [['Всички',()=>searchMatches().forEach(k=>set.add(k))],['Изчисти',()=>set.clear()]]){
    const b=E('button',txt);b.type='button';b.onclick=()=>{fn();if(type==='sources')allSources=items.every(x=>set.has(x));draw();drawTable()};bar.append(b);
   }
   if(type==='markers'){
    const l=E('label','Само избраните'),c=E('input');c.type='checkbox';c.checked=onlySelected;c.onchange=()=>{onlySelected=c.checked;draw()};l.prepend(c);bar.append(l);
   }
   details.append(bar,panel);root.append(details);draw();if(type==='dates')refreshDates=draw;
  }
  const wrap=E('div');wrap.className='scroll compare-results';root.append(wrap);
  function drawTable(){
   wrap.replaceChildren();
   const selected=dates.filter(d=>days.has(d)),selectedNames=names.filter(k=>chosen.has(k));
   if(!selected.length||!selectedNames.length){wrap.append(E('p','Изберете дати и показатели.'));return}
   const active=origins.filter(v=>sources.has(v));
   if(!active.length){wrap.append(E('p','Изберете източник.'));return}
   const table=E('table');table.className='compare-table';
   if(bySource)table.classList.add('by-source');
   const hr=table.createTHead().insertRow();
   for(const v of bySource?['Показател','Дата',...active.map(sourceName)]:['Показател',...selected]){
    const th=E('th',v);th.scope='col';hr.append(th);
   }
   const body=table.createTBody();
   function rowFor(k){
    const tr=body.insertRow(),th=E('th',JSON.parse(k).filter(Boolean).join(' · '));
    th.scope='row';tr.append(th);return tr;
   }
   function fill(cell,rows){
    cell.textContent=rows.map(r=>r.result).join(' / ')||'—';
    cell.title=rows.map(r=>[r.result,r.doc?'Документ: '+r.doc:'',sourceName(sourceOf(r))].filter(Boolean).join(' · ')).join('\n');
   }
   for(const k of selectedNames){
    const byDay=new Map();
    for(const r of groups.get(k)){
     if(!days.has(r.day)||!sources.has(sourceOf(r)))continue;
     if(!byDay.has(r.day))byDay.set(r.day,[]);
     byDay.get(r.day).push(r);
    }
    if(!bySource){
     const tr=rowFor(k);
     for(const d of selected)fill(tr.insertCell(),byDay.get(d)||[]);
     continue;
    }
    for(const d of selected){
     const rows=byDay.get(d);
     if(!rows)continue;
     const tr=rowFor(k);tr.insertCell().textContent=d;
     for(const v of active)fill(tr.insertCell(),rows.filter(r=>sourceOf(r)===v));
    }
   }
   if(!body.rows.length){wrap.append(E('p','Няма резултати за избраните дати, показатели и източници.'));return}
   wrap.append(table);
  }
  drawTable();
 };
 if(location.hash==='#compare')renderCompare();
})();
