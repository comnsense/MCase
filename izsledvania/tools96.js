function saveTSV96(lines,name){
 const field=v=>{
  const s=String(v??'').replace(/[\r\n\t]+/g,' ');
  return /^\s*[=+@-]/.test(s)&&!/^[-+]\d+([.,]\d+)?$/.test(s)?"'"+s:s
 };
 const file=new Blob(['\uFEFF',lines.map(row=>row.map(field).join('\t')).join('\r\n')],{type:'text/tab-separated-values;charset=utf-8'});
 const a=E('a');a.download=name+'.tsv';a.href=URL.createObjectURL(file);
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
(()=>{
 const area=E('section');area.id='tools96';document.querySelector('.module-bar').after(area);
 area.innerHTML=`<div class="row96"><div class="lookup96"><input id="find96" type="search" autocomplete="off" placeholder="Търси показател, дата, документ, източник…" aria-label="Търсене в лабораторните записи" aria-controls="hits96" aria-expanded="false" role="combobox"><div id="hits96" role="listbox" hidden></div></div>
 <div class="menu96"><button id="open96" aria-haspopup="menu" aria-expanded="false" aria-controls="actions96">Действия ▾</button><div id="actions96" role="menu" hidden></div></div></div>
 <div class="row96" id="picks96"><details><summary>Дати</summary></details><details><summary>Показатели</summary></details></div>
 <div class="row96"><span id="stamp96" role="status">Изчаква се Google Sheets</span><button hidden id="undo96">Изчисти избора ×</button></div>`;
 const search=$('find96'),hits=$('hits96'),menu=$('actions96'),open=$('open96'),stamp=$('stamp96');
 const picks=[...$('picks96').children], selected=[null,null],keys=['day','marker'];
 const scoped=()=>allRows92.filter(r=>inScope92(r.day));
 const labels={marker:'Показател',day:'Дата',keywords:'Категории',source:'Източник',doc:'Документ',note:'Бележка'};
 let exact=null,active=-1,dateTouched=false;
 let latestFive=null;
 window.compareDatesDefault96=()=>!dateTouched&&selected[0]===null;
 window.setCompareDates171=dates=>{
  latestFive=new Set(dates);
  if(view==='compare'&&window.compareDatesDefault96())picks[0].syncDates?.();
 };
 function resetDates171(){
  dateTouched=false;selected[0]=null;latestFive=null;clearPeriod();$('day').value='';
  const scope=$('scope161');if(scope?.value.startsWith('day:'))scope.value='';
 }
 $('compareBtn').addEventListener('click',()=>{
  resetDates171();
  if(view==='compare'){pickLists();apply()}
 },true);
 const terms=(r,k)=>k==='keywords'?MCaseCategories.classify(r):[r[k]];
 const columns=()=>Object.keys(labels).filter(k=>k!=='note'||visible(k));
 function pickLists(){
  const rows=scoped();const totals161=new Map();for(const r of rows)totals161.set(r.marker,(totals161.get(r.marker)||0)+1);
  picks.forEach((box,i)=>{
   const list=E('div'),tools=E('div'),filter=E('input'),summary=box.querySelector('summary');
   tools.className='row96';list.className='list96';filter.type='search';filter.placeholder=i?'Търси показател':'Търси дата';filter.setAttribute('aria-label',filter.placeholder);
   const values=[...new Set(rows.map(r=>r[keys[i]]).filter(Boolean))].sort(i?alpha:(a,b)=>dateKey(b)-dateKey(a));
   const defaultDates=()=>i===0&&view==='compare'&&window.compareDatesDefault96()?(latestFive||new Set(values.filter(mcDateText).slice(0,5))):null;
   const sync=()=>{
    const effective=selected[i]||defaultDates();
    summary.textContent=(i?'Показатели':'Дати')+' · '+(effective===null?values.length:values.filter(v=>effective.has(v)).length)+' от '+values.length;
    for(const input of list.querySelectorAll('input'))input.checked=effective===null||effective.has(input.value)
   };
   for(const name of ['Всички','Изчисти']){
    const b=E('button',name);b.onclick=()=>{if(i===0)dateTouched=true;selected[i]=name==='Всички'?null:new Set();sync();apply()};tools.append(b)
   }
   for(const v of values){
    const l=E('label',i?v+' ('+totals161.get(v)+')':v),c=E('input');c.type='checkbox';c.value=v;l.prepend(c);list.append(l);
    if(i){
     const link=E('button','Картон');link.type='button';link.className='profileLink161';
     link.onclick=e=>{e.preventDefault();const hits=rows.filter(r=>r.marker===v).sort(newestFirst);if(hits.length)reports74.history(hits)};
     l.append(link)
    }
    c.onchange=()=>{selected[i]??=defaultDates()||new Set(values);if(i===0)dateTouched=true;if(c.checked)selected[i].add(v);else selected[i].delete(v);sync();apply()}
   }
   filter.oninput=()=>{for(const l of list.children)l.hidden=!normDict(l.querySelector('input').value).includes(normDict(filter.value))};
   const content=E('div');content.className='options101';content.append(tools,filter,list);box.replaceChildren(summary,content);if(!i)box.syncDates=sync;sync()
  })
 }
 window.excludeMarker107=name=>{
   selected[1]??=new Set(scoped().map(r=>r.marker));
   selected[1].delete(name);
   pickLists();apply();
 };
 window.filter96=()=>{
  const words=normDict(search.value).split(/\s+/).filter(Boolean);
  if(!visible('note')&&exact?.[0]==='note'){search.value='';exact=null;words.length=0}
  $('undo96').hidden=!words.length&&selected.every(s=>s===null);
  window.priorAllowed161=r=>(!selected[1]||selected[1].has(r.marker))&&(exact?terms(r,exact[0]).includes(exact[1]):words.every(w=>normDict(columns().flatMap(k=>terms(r,k)).join(' ')).includes(w)));
  if(!words.length&&$('undo96').hidden)return;
  data=data.filter(r=>{
   if(view!=='overview'&&!keys.every((k,i)=>!selected[i]||selected[i].has(r[k])))return false;
   if(exact)return terms(r,exact[0]).includes(exact[1]);
   const text=normDict(columns().flatMap(k=>terms(r,k)).join(' '));
   return words.every(w=>text.includes(w))
  })
 };
 function apply(){
  if(view==='compare')window.autoDates96=true;
  if(!allRows92.length&&!mcSnapshot){if(view==='imaging')renderImaging();if(view==='other')renderOther();return}
  applyCutoff92();if(!data.length)$('status').textContent='Няма съвпадения.';
 }
 const closeHits=()=>{hits.hidden=true;active=-1;search.setAttribute('aria-expanded','false');search.removeAttribute('aria-activedescendant')};
 function suggest(){
  closeHits();hits.replaceChildren();if(['imaging','other'].includes(view))return;const q=normDict(search.value);if(!q)return;
  const seen=new Set();
  for(const k of columns())for(const r of data)for(const value of terms(r,k)){
   if(!value||!normDict(value).includes(q)||seen.has(k+value))continue;
   seen.add(k+value);
   const b=E('button',labels[k]+' · '+value);b.id='hit96-'+seen.size;b.setAttribute('role','option');b.tabIndex=-1;
   b.onclick=()=>{search.value=value;exact=[k,value];closeHits();apply();search.focus()};
   hits.append(b);hits.hidden=false;search.setAttribute('aria-expanded','true');if(seen.size===8)return
  }
 }
 search.oninput=()=>{exact=null;apply();suggest()};
 search.onkeydown=e=>{
  if(hits.hidden)return;
  if(e.key==='Enter'){e.preventDefault();hits.children[active]?.click();closeHits();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();
  active=(active+(e.key==='ArrowDown'?1:-1)+hits.children.length)%hits.children.length;
  for(const b of hits.children)b.setAttribute('aria-selected',String(b===hits.children[active]));
  search.setAttribute('aria-activedescendant',hits.children[active].id);hits.children[active].scrollIntoView({block:'nearest'})
 };
 function reset(){$('keyword74').value='';search.value='';exact=null;selected.fill(null);dateTouched=false;closeHits();pickLists();apply()}
 $('undo96').onclick=reset;$('reset').addEventListener('click',reset,true);
 cutoff92.addEventListener('change',pickLists);$('showNote').addEventListener('change',()=>{closeHits();apply()});
 function syncView(){area.hidden=['imaging','other'].includes(view);const visible=['reports','charts','records','compare'].includes(view);$('picks96').hidden=!visible;adv70.hidden=!visible;adv70.classList.toggle('compare-fixed158',view==='compare');adv70.open=true;search.parentElement.hidden=false;if(area.hidden)closeHits()}
 adv70.querySelector('summary').addEventListener('click',e=>{if(view==='compare')e.preventDefault()});
 adv70.addEventListener('toggle',()=>{if(view==='compare'&&!adv70.open)adv70.open=true});
 addEventListener('hashchange',()=>{if(view==='compare')resetDates171();syncView();pickLists();apply()});syncView();
 $('picks96').prepend($('keyword74'));cmd70.after(keywordList);
 $('query74').hidden=true;
 $('keyword74').addEventListener('change',()=>{
   if(view!=='reports')render()
 });
 if($('keywordFilter'))$('keywordFilter').hidden=true;
 $('reset').addEventListener('click',reset);
 const modal=E('dialog');modal.id='records96';modal.setAttribute('aria-labelledby','caption96');
 modal.innerHTML=`<div class="row96"><h2 id="caption96"></h2><button aria-label="Затвори" id="exit96">×</button></div>
 <div class="row96"><select id="group96"></select><button id="download96">Експорт TSV</button><button id="print96">Печат / PDF</button></div>
 <details id="settings96"><summary>Настройки на колони</summary><div id="cols96"></div><label><input id="cache96" type="checkbox"> Запази лабораторните данни на това устройство за повторно отваряне. Само за личен компютър.</label></details>
 <div id="recordFilters96" class="row96"></div><p id="total96"></p><div class="grid96"></div>`;document.body.append(modal);
 $('exit96').onclick=()=>modal.close();$('print96').onclick=()=>print();
 for(const d of [modal,$('detail74')])d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
 const group=$('group96'),cache=$('cache96'),storage='mcase:lab96';
 let latest=null,added=[],base=[],mode=2,previous=null;
 const signature=r=>JSON.stringify(MC13_FIELDS.map(k=>r[k]));
 function store(){
  try{if(cache.checked&&latest)localStorage.setItem(storage,JSON.stringify(latest));else localStorage.removeItem(storage)}
  catch{cache.checked=false;stamp.textContent='Локалното съхранение е недостъпно.'}
 }
 cache.onchange=store;
 window.synced96=grid=>{
  const counts=new Map();
  for(const k of previous||[])counts.set(k,(counts.get(k)||0)+1);
  added=previous?allRows92.filter(r=>{const k=signature(r);if(!counts.get(k))return true;counts.set(k,counts.get(k)-1);return false}):[];
  previous=allRows92.map(signature);latest={grid,time:new Date().toLocaleString('bg-BG',{dateStyle:'short',timeStyle:'short'})};
  stamp.textContent='Обновено · '+latest.time+(added.length?' · Нови или променени: '+added.length:'');pickLists();store();recent();window.draw97?.();
  if(modal.open)show(mode)
 };
 function controls(host,rows,profile,update,defaultEarly=true){
  host.replaceChildren();
  const flags={},excluded={day:new Set(),marker:new Set()};
  function toggleField(key,text,on){
   const label=E('label',text),c=E('input');c.type='checkbox';c.checked=on;flags[key]=c;
   c.onchange=()=>{if(key==='early')lists();run()};label.prepend(c);host.append(label)
  }
  const eligible=()=>rows.filter(r=>!flags.early.checked||!dateKey(r.day)||dateKey(r.day)>=Date.UTC(2026,9,1));
  function run(){
   const subset=eligible().filter(r=>!excluded.day.has(r.day)&&!excluded.marker.has(r.marker));
   update(subset,flags.notes.checked,flags.extra?.checked,flags.graph.checked)
  }
  toggleField('early','Скрий преди 01.10.2026',defaultEarly);
  toggleField('notes','Бележки',false);
  toggleField('graph','Динамика',profile);
  if(profile)toggleField('extra','Допълнителна информация',false);
  function lists(){
   host.querySelectorAll('details').forEach(n=>n.remove());
   for(const k of profile?[]:['day','marker']){
    const box=E('details'),head=E('summary'),list=E('div'),values=[...new Set(eligible().map(r=>r[k]))].sort(k==='day'?(a,b)=>dateKey(b)-dateKey(a):alpha);
    list.className='list96';
    const sync=()=>head.textContent=(k==='day'?'Дати':'Показатели')+' · '+values.filter(v=>!excluded[k].has(v)).length+' от '+values.length;
    box.append(head);
    for(const text of ['Всички','Изчисти','Свий']){
     const b=E('button',text);b.onclick=()=>{if(text==='Свий'){box.open=false;return}
      excluded[k]=new Set(text==='Всички'?[]:values);list.querySelectorAll('input').forEach(c=>c.checked=text==='Всички');sync();run()};box.append(b)
    }
    for(const value of values){
     const label=E('label',value||'Без дата'),c=E('input');c.type='checkbox';c.checked=!excluded[k].has(value);
     c.onchange=()=>{if(c.checked)excluded[k].delete(value);else excluded[k].add(value);sync();run()};
     label.prepend(c);list.append(label)
    }
    sync();box.append(list);host.append(box)
   }
  }
  lists();run()
 }
 window.profileControls96=(rows,update,defaultEarly=true)=>controls($('profileFilters96'),rows,true,update,defaultEarly);
 const lastBtn=E('button','Последни лабораторни листове');area.prepend(stamp.parentElement);lastBtn.id='latest96';lastBtn.hidden=true;stamp.before(lastBtn);const resetButton=$('reset');const placeholder=document.createComment('reset position');resetButton.before(placeholder);lastBtn.before(resetButton);placeholder.replaceWith(lastBtn);
 let latestRows=[],filtered=[],notes=false,graph=false;
 const docKey=r=>JSON.stringify([r.day,r.doc,r.source]);
 function recent(){
  const newest=allRows92.filter(r=>mcDateText(r.day)).sort(newestFirst)[0];
  const candidates=allRows92.filter(r=>r.day===newest?.day);
  const documents=new Set(candidates.map(docKey));
  latestRows=allRows92.filter(r=>documents.has(docKey(r))).sort(newestFirst);
  lastBtn.hidden=!latestRows.length;
  lastBtn.textContent=('Последни лабораторни листове · '+(newest?.day||'—'))+' · '+documents.size+' '+(documents.size===1?'лист':'листа')+' →';
  lastBtn.onclick=()=>{toggle(false);show(8)};lastBtn.title='Виж всички резултати от тези документи';$('action96-4').hidden=!added.length;$('action96-4').textContent=added.length?'Нови и променени записи ('+added.length+')':'Последни лабораторни листове'
 }
 const names=['Записи по номер на документ','Записи по дата','Всички записи','Само с отклонения','Нови записи','Експорт TSV','Печат / PDF','Настройки на колони'];
 const shownCols=new Set(MC13_FIELDS.filter(k=>!['mat','kind','keywords'].includes(k)));
 const cols=()=>MC13_FIELDS.filter(k=>k==='note'?notes:shownCols.has(k));
 const records=()=>filtered;
 const matrix=rows=>[cols().map(k=>MC13_HEADER[MC13_FIELDS.indexOf(k)]),...rows.map(r=>cols().map(k=>r[k]))];
 function draw(){
  const rows=records(),container=modal.querySelector('.grid96');container.replaceChildren();
  const sets=new Map();
  for(const r of rows){
   const key=mode===8||mode<2?docKey(r):'all';
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(r)
  }
  const histories=new Map();
  if(graph)for(const r of allRows92){
   if($('recordFilters96').querySelector('input').checked&&dateKey(r.day)<Date.UTC(2026,9,1))continue;
   const key=pickKey(r);if(!histories.has(key))histories.set(key,[]);histories.get(key).push(r)
  }
  for(const [key,items] of sets){
   if(key!=='all')container.append(E('h3',[items[0].day,items[0].doc?'№ '+items[0].doc:'Без номер',items[0].source].filter(Boolean).join(' · ')));
   const table=E('table'),h=table.createTHead().insertRow(),body=table.createTBody();
   for(const name of matrix([])[0])h.append(E('th',name));
   if(graph)h.append(E('th','Динамика'));
   for(const r of items){
    const tr=body.insertRow(),openCard=e=>{e.preventDefault();reports74.history([r])};
    for(const k of cols()){const cell=tr.insertCell();if(k==='marker'){const b=E('a',r.marker);b.href='#';b.onclick=openCard;cell.append(b)}else cell.textContent=r[k]||'—';if(k==='result')printResult95(cell,r)}
    if(graph){
     const a=E('a');a.href='#';a.setAttribute('aria-label','Динамика · '+r.marker);a.onclick=openCard;
     a.append(reports74.spark({rows:(histories.get(pickKey(r))||[]).slice().sort(newestFirst).map(r=>({r}))}));tr.insertCell().append(a)
    }
   }
   container.append(table)
  }
  $('total96').textContent=rows.length?recordCount(rows.length):'Няма записи за този избор.';
  $('download96').disabled=$('print96').disabled=!rows.length;modal.querySelector('.grid96').scrollTop=0
 }
 function updateControls(){
  const rows=base.filter(r=>mode>1||r[mode?'day':'doc']===group.value);
  controls($('recordFilters96'),rows,false,(rs,n,extra,g)=>{filtered=rs;notes=n;graph=g;draw()})
 }
 group.onchange=updateControls;
$('download96').onclick=()=>saveTSV96(matrix(records()),'MCase-records');
 function show(i){
  mode=i;$('caption96').textContent=i===8?'Последни лабораторни листове':names[i===7?2:i];
  base=[...(i===8?latestRows:i===2||i===7?allRows92:i===4?added:i===3?data.filter(r=>['low','high','out'].includes(gradeClass(r))):data)].sort(newestFirst);
  group.hidden=i>1;group.setAttribute('aria-label',names[i]);group.replaceChildren();
  if(i<2){const field=i?'day':'doc';base=base.filter(r=>r[field]);for(const v of new Set(base.map(r=>r[field])))group.add(new Option(v,v))}
  $('settings96').open=i===7;$('cols96').replaceChildren();
  MC13_FIELDS.forEach((k,j)=>{
   if(k==='note')return;const l=E('label',MC13_HEADER[j]),c=E('input');c.type='checkbox';c.checked=shownCols.has(k);c.disabled=['marker','day','result'].includes(k);
   c.onchange=()=>{if(c.checked)shownCols.add(k);else shownCols.delete(k);draw()};l.prepend(c);$('cols96').append(l)
  });
  updateControls();if(!modal.open)modal.showModal()
 }
 const toggle=on=>{menu.hidden=!on;open.setAttribute('aria-expanded',String(on));if(on)menu.querySelector('button:not([hidden])')?.focus()};
 names.forEach((name,i)=>{
  const b=E('button',name);b.id='action96-'+i;b.setAttribute('role','menuitem');b.tabIndex=-1;
  b.onclick=()=>{toggle(false);open.focus();if(i===4&&!added.length)return show(8);if(i===6)return print();if(i===5){
   if(view==='reports')return $('export74').click();
   if(view==='compare')return saveTSV96(exportRecords96(window.compareRows96||[],visible('note')),'MCase-dates');
   return csv69.click()
  }show(i)};menu.append(b)
 });
 open.onclick=()=>toggle(menu.hidden);open.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();toggle(true)}};
 menu.onkeydown=e=>{
  const items=[...menu.children].filter(b=>!b.hidden),n=items.length,i=items.indexOf(document.activeElement);
  const target={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key];
  if(target!=null){e.preventDefault();items[target].focus()}
  if(e.key==='Tab')toggle(false)
 };
 document.addEventListener('click',e=>{if(!e.target.closest('.menu96'))toggle(false);if(!e.target.closest('.lookup96'))closeHits()});
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||area.hidden)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search.focus();search.select()}
  if(e.key==='Escape'){if(!menu.hidden){toggle(false);open.focus()}else if(search.value){e.preventDefault();search.value='';search.oninput()}}
 });
 window.profile96=(rows,ref,pct,graph)=>{
  const last=rows[0],root=$('summary96'),grid=E('div'),values=rows.filter(r=>Number.isFinite(num(r.result))).sort((a,b)=>num(a.result)-num(b.result));
  $('title74').textContent=last.marker+' · '+last.day;
  const describe=(title,r)=>{const box=E('section');box.append(E('small',title),E('strong',r.result+' '+r.unit),E('span',r.day+' · '+(r.doc||'Без № на документ')));grid.append(box)};
  describe('Последен резултат',last);if(values.length){describe('MIN',values[0]);describe('MAX',values.at(-1))}
  const info=E('p',[last.grade||({normal:'В норма',low:'Под нормата',high:'Над нормата',out:'Извън норма'})[gradeClass(last)]||'Без оценка','Референтни стойности: '+ref(last),Number.isFinite(reports74.deviation(last).p)?'Отклонение: '+pct(reports74.deviation(last)):''].filter(Boolean).join(' · '));
  const card=makeCard([...rows].reverse(),true,true),plot=card.querySelector('svg.chart-plot'),explanation=E('p'),link=E('button','Отвори в речника →');
  link.onclick=()=>{for(const id of ['dictCat','dictHas'])$(id).value='';$('dictSearch').value=dictMatch(last)?.[0]||last.marker;openLex72();renderDictionary()};
  root.replaceChildren(grid,info);if(plot&&graph)root.append(plot,card.querySelector('.pointdetail'));root.append(explanation,link,E('h3','Хронология · '+recordCount(rows.length)));
  explanation.hidden=true;const meaning=E('button','Значение');meaning.onclick=()=>explanation.hidden=!explanation.hidden;explanation.before(meaning);const explain=()=>{explanation.textContent=dictMatch(last)?.[1]||'Няма еднозначно съвпадение в речника.'};
  if(dictionaryGrid)explain();else loadDictionary().then(explain)
 };
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  if(saved?.grid&&!mcSnapshot){cache.checked=true;latest=saved;parse(saved.grid);previous=allRows92.map(signature);recent();stamp.textContent='Локално копие · '+saved.time;pickLists()}
 }catch{stamp.textContent='Локалното копие е недостъпно.'}
 if(mcSnapshot)window.synced96(mcSnapshot.grid);else pickLists();
})();
(()=>{
 const bar=document.querySelector('.module-bar'),heading=document.querySelector('.module-heading');
 const dock=E('div');dock.id='dock101';heading.before(dock);
 adv70.id='advanced152';
 adv70.querySelector('summary').after($('picks96'));
 dock.append(heading,bar,adv70);
 heading.querySelector('.app-tools56').before($('find96').parentElement);
 // Swap the complete controls, retaining their IDs, handlers and menu structure.
 const recordSlot=$('labPrint'),actionSlot=$('open96').closest('.menu96');
 heading.querySelector('h1').replaceWith(actionSlot);heading.append(recordSlot);

 const closeLists=except=>{for(const panel of $('picks96').querySelectorAll('details[open]'))if(panel!==except&&panel.id!=='markers163')panel.open=false};
 for(const panel of $('picks96').querySelectorAll('details')){
  panel.addEventListener('toggle',()=>{if(panel.open&&panel.id!=='markers163')closeLists(panel)});
 }
 document.addEventListener('click',e=>{if(!e.target.closest('#drawer161,#quick161,#rail161'))closeLists()});
 dock.addEventListener('keydown',e=>{if(e.key==='Escape'){const opened=$('picks96').querySelector('details[open]');if(opened){closeLists();opened.querySelector('summary').focus()}else if(adv70.open&&view!=='compare'){adv70.open=false;adv70.querySelector('summary').focus()}}});
 const measure=()=>document.documentElement.style.setProperty('--report-bar',dock.offsetHeight+'px');
 if(window.ResizeObserver)new ResizeObserver(measure).observe(dock);measure();
 const src=$('transfusion');src.hidden=true;
 const items=[$('blood101')];
 for(const group of items){
  group.className='blood101';group.setAttribute('role','group');group.setAttribute('aria-label','Кръвопреливане');
  group.append(E('strong','Кръвопреливане'));
  for(const val of ['Да','Не','Без данни']){
   const b=E('button',val);b.type='button';b.dataset.choice=val;
   b.onclick=()=>{
    group.dataset.value=group.dataset.value===val?'':val;group.dispatchEvent(new Event('change'))
    window.syncBlood101()
   };
   group.append(b)
  }
 }
 window.syncBlood101=()=>{
  for(const g of items){
   const value=g.dataset.value;
   for(const b of g.querySelectorAll('button')){
    b.disabled=src.disabled||![...src.options].some(o=>o.value===b.dataset.choice);
    b.setAttribute('aria-pressed',String(value===b.dataset.choice));
   }
  }
 };
 window.syncBlood101();
})();

if(new URLSearchParams(location.search).get('actions')==='1'){const open=()=>{const b=document.getElementById('open96');if(b&&b.getAttribute('aria-expanded')!=='true')b.click();};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});else open();}

// Dossier shortcut: invoke the same existing action, only after the data is available.
(()=>{const params=new URLSearchParams(location.search),value=params.get('action');if(value===null||!/^([0-7])$/.test(value))return;let done=false;const invoke=()=>{if(done||!allRows92.length)return;const item=document.getElementById(value==='4'?'latest96':'action96-'+value);if(!item)return;done=true;params.delete('action');history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():'')+location.hash);item.click()};const sync=window.synced96;window.synced96=(...args)=>{sync?.(...args);invoke()};if(allRows92.length)invoke();else document.getElementById('open96')?.click()})();
