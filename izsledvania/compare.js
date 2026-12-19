(()=>{
 const root=$('compare'), chosen=new Set(), days=new Set();
 let initialized=false,from='',to='',query='',onlySelected=false;
 const key=r=>JSON.stringify([r.marker,r.unit,r.mat]);
 const iso=d=>new Date(dateKey(d)).toISOString().slice(0,10);
 window.renderCompare=()=>{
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
  let refreshDates=()=>{};
  for(const [title,items,set,type] of [['Дати',dates,days,'dates'],['Показатели',names,chosen,'markers']]){
   const details=E('details');details.dataset.picker=type;details.open=openState[type]??true;
   details.className='compare-picker';const summary=E('summary');details.append(summary);
   const bar=E('div');bar.className='compare-tools';
   const panel=E('div');panel.className='compare-pills compare-'+type;
   const label=k=>type==='dates'?k:JSON.parse(k).filter(Boolean).join(' · ');
   const searchMatches=()=>items.filter(k=>type==='dates'||normDict(label(k)).includes(normDict(query)));
   const filtered=()=>searchMatches().filter(k=>type==='dates'||!onlySelected||set.has(k));
   const updateCount=()=>{summary.textContent=title+' · '+items.filter(k=>set.has(k)).length};
   const draw=()=>{
    panel.replaceChildren();
    for(const k of filtered()){
     const l=E('label');l.className='compare-choice';
     const c=E('input');c.type='checkbox';c.checked=set.has(k);
     const text=E('span');text.className='compare-choice-text';
     if(type==='dates')text.textContent=k;
     else{const [name,unit,mat]=JSON.parse(k);text.append(E('strong',name));const meta=E('small',[unit,mat].filter(Boolean).join(' · '));if(meta.textContent)text.append(meta)}
     c.onchange=()=>{c.checked?set.add(k):set.delete(k);updateCount();if(onlySelected&&type==='markers'&&!c.checked)draw();drawTable()};
     l.append(c,text);panel.append(l);
    }
    if(!panel.children.length)panel.append(E('p','Няма съвпадения.'));
    updateCount();
   };
   if(type==='markers'){
    const q=E('input');q.type='search';q.placeholder='Търси показател…';q.setAttribute('aria-label','Търси показател');q.value=query;q.oninput=()=>{query=q.value;draw()};bar.append(q);
   }
   for(const [txt,fn] of [['Всички',()=>searchMatches().forEach(k=>set.add(k))],['Изчисти',()=>set.clear()]]){
    const b=E('button',txt);b.type='button';b.onclick=()=>{fn();draw();drawTable()};bar.append(b);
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
   const table=E('table');table.className='compare-table';const hr=table.createTHead().insertRow();
   for(const v of ['Показател',...selected])hr.append(E('th',v));
   const body=table.createTBody();
   for(const k of selectedNames){
    const tr=body.insertRow();tr.append(E('th',JSON.parse(k).filter(Boolean).join(' · ')));
    for(const d of selected){const rows=groups.get(k).filter(r=>r.day===d),cell=tr.insertCell();cell.textContent=rows.map(r=>r.result).join(' / ')||'—';cell.title=rows.map(r=>[r.result,r.doc?'Документ: '+r.doc:'',r.source].filter(Boolean).join(' · ')).join('\n')}
   }
   wrap.append(table);
  }
  drawTable();
 };
 if(location.hash==='#compare')renderCompare();
})();
