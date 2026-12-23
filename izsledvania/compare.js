(()=>{
 const root=$('compare');
 const initial=()=>({dates:undefined,markers:null,sources:null,bySource:false,common:false});
 let state=initial();
 const sourceOf=r=>(r.source||'').trim();
 const sourceName=v=>v||'Без посочен източник';
 const button=(label,fn)=>{const b=E('button',label);b.type='button';b.onclick=fn;return b};
 const block=(cls,tag='div')=>{const el=E(tag);el.className=cls;return el};
 const markerLabel=k=>JSON.parse(k).filter(Boolean).join(' · ');
 const all=(set,k)=>set===null||set.has(k);
 window.resetComparison=()=>{state=initial();window.renderCompare()};
 window.renderCompare=()=>{
  root.replaceChildren();
  if(!data.length){root.append(E('h2','Сравни по дати'));return}
  $('status').textContent='';
  const dates=[...new Set(data.map(r=>r.day).filter(d=>mcDateText(d)))].sort((a,b)=>dateKey(a)-dateKey(b));
  if(!dates.length){root.append(E('p','Няма записи с валидна дата.'));return}
  const groups=new Map();
  for(const row of data){
   const key=pickKey(row);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row);
  }
  const names=[...groups.keys()].sort((a,b)=>alpha(markerLabel(a),markerLabel(b)));
  const origins=[...new Set(data.map(sourceOf))].sort((a,b)=>a&&b?alpha(a,b):a?-1:1);
  if(state.dates===undefined)state.dates=new Set(dates.slice(-2));
  const activeDates=()=>dates.filter(d=>all(state.dates,d));
  const bar=dayChoice(data,state.dates,next=>{state.dates=next;updateMarkerList?.();drawTable()},true);
  const filterBar=block('cmp-filter compare-tools');
  const common=E('input');common.type='checkbox';common.checked=state.common;
  const label=E('label','Само общите');label.prepend(common);label.title='Показатели с резултат на всяка избрана дата';
  const options=block('cmp-options compare-tools');
  const panel=block('cmp-panel');panel.hidden=true;
  const info=block('cmp-info','p');info.setAttribute('role','status');
  const wrap=block('scroll compare-results');wrap.tabIndex=0;
  const more=block('cmp-more','details'),extra=block('compare-tools');
  extra.append(label);more.append(E('summary','Още филтри'),extra);
  filterBar.append(options,more);
  root.append(bar,filterBar,panel,info,wrap);
  let updateMarkerList=null;
  function markerList(){
   const tools=block('compare-tools marker-tools'),list=block('marker-list'),info=block('marker-info','span');
   const search=E('input'),only=E('input'),label=E('label','Само избраните');
   search.type='search';search.placeholder='Търси показател…';search.setAttribute('aria-label','Търси в показателите');
   only.type='checkbox';label.prepend(only);
   info.setAttribute('role','status');
   list.setAttribute('role','group');list.setAttribute('aria-label','Показатели за сравнение');
   let totals=new Map();
   const available=()=>{
    const days=new Set(activeDates());
    totals=new Map(names.map(k=>[k,groups.get(k).filter(r=>days.has(r.day)&&all(state.sources,sourceOf(r))).length]));return names.filter(k=>totals.get(k));
   };
   const matches=k=>!search.value.trim()||normDict(markerLabel(k)).includes(normDict(search.value))||groups.get(k).some(r=>matchesSearch(r,search.value));
   const visible=items=>items.filter(k=>matches(k)&&(!only.checked||all(state.markers,k)));
   function count(items){
    info.textContent='Избрани: '+items.filter(k=>all(state.markers,k)).length+' от '+items.length;
   }
   function draw(){
    const items=available();
    list.replaceChildren();count(items);
    for(const k of visible(items)){
     const row=block('marker-line','label'),box=E('input');
     const [title,unit,material]=JSON.parse(k);
     box.type='checkbox';box.checked=all(state.markers,k);
     box.onchange=()=>{
      if(!state.markers)state.markers=new Set(names);
      if(box.checked)state.markers.add(k);else state.markers.delete(k);
      if(only.checked)draw();else count(items);
      drawTable();
     };
     row.append(box,E('span',title),E('small',[recordCount(totals.get(k)),unit,material].filter(Boolean).join(' · ')));
     list.append(row);
    }
    if(!list.children.length)list.append(E('p',!items.length?'Няма показатели за избраните дати и източници.':only.checked?'Няма избрани показатели в този списък.':'Няма съвпадения.'));
   }
   const select=button('Всички',()=>{
    if(!search.value.trim())state.markers=null;
    else if(state.markers)available().filter(matches).forEach(k=>state.markers.add(k));
    draw();drawTable();
   });
   search.oninput=()=>{select.textContent=search.value.trim()?'Добави намерените':'Всички';draw()};
   only.onchange=draw;
   tools.append(search,select,button('Изчисти',()=>{state.markers=new Set();only.checked=false;draw();drawTable()}),label,info,button('Готово',()=>{panel.hidden=true;markerBtn.focus()}));
   panel.append(tools,list);draw();
   updateMarkerList=draw;
  }
  function popup(type){
   if(!panel.hidden&&panel.dataset.kind===type){panel.hidden=true;return}
   panel.dataset.kind=type;panel.hidden=false;panel.replaceChildren();updateMarkerList=null;
   if(type==='markers')return markerList();
   const items=type==='dates'?[...dates].reverse():origins;
   const text=type==='sources'?sourceName:x=>x;
   const list=block('compare-pills compare-'+type),tools=block('compare-tools');
   const search=E('input');search.type='search';search.placeholder='Търси в списъка…';search.setAttribute('aria-label',search.placeholder);
   const filtered=()=>items.filter(k=>normDict(text(k)).includes(normDict(search.value)));
   const update=()=>{drawList();drawTable()};
   function drawList(){
    list.replaceChildren();
    for(const k of filtered()){
     const l=block('compare-choice','label'),check=E('input');check.type='checkbox';check.checked=all(state[type],k);
     check.onchange=()=>{
      if(!state[type])state[type]=new Set(items);
      if(check.checked)state[type].add(k);else state[type].delete(k);
      drawTable();
     };
     l.append(check,E('span',text(k)));list.append(l);
    }
    if(!list.children.length)list.append(E('p','Няма съвпадения.'));
   }
   search.oninput=drawList;
   tools.append(search,button('Всички',()=>{state[type]=search.value?new Set(filtered()):type==='dates'?new Set(items):null;update()}),
    button('Изчисти',()=>{state[type]=new Set();update()}),button('Готово',()=>{panel.hidden=true}));
   panel.append(tools,list);drawList();
  }
  const markerBtn=button('Показатели',()=>popup('markers')),sourceBtn=button('Източници',()=>popup('sources'));
  const bySource=button('По източници',()=>{state.bySource=!state.bySource;drawTable()});
  markerBtn.className='choose90';options.append(markerBtn);extra.append(sourceBtn,bySource);
  common.onchange=()=>{state.common=common.checked;drawTable()};
  function drawTable(){
   const selected=activeDates(),set=new Set(selected),active=origins.filter(v=>all(state.sources,v));
   if(!panel.hidden&&panel.dataset.kind==='sources')more.open=true;
   markerBtn.textContent=state.markers?'Показатели · '+names.filter(k=>state.markers.has(k)&&groups.get(k).some(r=>set.has(r.day)&&all(state.sources,sourceOf(r)))).length:'Показатели';
   sourceBtn.textContent=state.sources?'Източници · '+active.length:'Източници';
   bySource.setAttribute('aria-pressed',String(state.bySource));
   common.disabled=selected.length<2;
   wrap.replaceChildren();
   if(!selected.length||!active.length){info.textContent=!selected.length?'Изберете поне една дата.':'Изберете поне един източник.';return}
   const rows=[];
   for(const k of names){
    if(!all(state.markers,k))continue;
    const days=new Map();
    for(const r of groups.get(k)){
     if(!set.has(r.day)||!all(state.sources,sourceOf(r)))continue;
     if(!days.has(r.day))days.set(r.day,[]);
     days.get(r.day).push(r);
    }
    if(!days.size||(state.common&&days.size!==selected.length))continue;
    rows.push({k,days});
   }
   rows.sort((a,b)=>b.days.size-a.days.size);
   info.textContent=rows.length?'Показатели: '+rows.length+' · Дати: '+selected.length+(selected.length===1?' · Изберете още една дата за сравнение.':''):'Няма резултати. Отворете „Показатели“, за да промените избора.';
   if(!rows.length)return;
   const table=block('compare-table','table');if(state.bySource)table.classList.add('by-source');
   const head=table.createTHead().insertRow();
   for(const txt of state.bySource?['Показател','Дата',...active.map(sourceName)]:['Показател',...selected]){
    const th=E('th',txt);if(!state.bySource&&txt!=='Показател')th.append(E('small',recordCount(rows.reduce((n,x)=>n+(x.days.get(txt)?.length||0),0))));th.scope='col';head.append(th);
   }
   const body=table.createTBody();
   function rowFor(k,n){
    const tr=body.insertRow(),[name,unit]=JSON.parse(k),th=E('th');th.scope='row';
    const line=block('name90'),title=E('span',name);
    if(unit)title.append(E('small',unit));
    const hide=button('Скрий',()=>{
     const index=tr.sectionRowIndex, left=wrap.scrollLeft, top=wrap.scrollTop;
     if(!state.markers)state.markers=new Set(names);
     state.markers.delete(k);
     updateMarkerList?.();drawTable();
     wrap.scrollLeft=left;wrap.scrollTop=top;
     const controls=wrap.querySelectorAll('.hide90');
     (controls[index]||controls[controls.length-1]||markerBtn).focus({preventScroll:true});
    });
    hide.className='hide90';hide.setAttribute('aria-label','Скрий '+markerLabel(k)+' от сравнението');
    line.append(title,hide);th.append(line);tr.append(th);return tr;
   }
   function fill(cell,values=[]){
    if(!values.length){cell.textContent='—';return}
    if(values.length>1)cell.append(E('small',recordCount(values.length)));
    for(const r of values){
     const result=E('span',r.result);result.className='cmp-value '+gradeClass(r);
     result.tabIndex=0;hint85(result,r);if(r.doc)result.setAttribute('aria-description',r.doc);
     cell.append(printResult(result,r));if(visible("note")&&r.note)cell.append(E("small",r.note));
    }
   }
   for(const {k,days} of rows){
    if(!state.bySource){
     const tr=rowFor(k,[...days.values()].reduce((n,v)=>n+v.length,0));for(const d of selected)fill(tr.insertCell(),days.get(d));
    }else for(const d of selected){
     if(!days.has(d))continue;
     const tr=rowFor(k,days.get(d).length);tr.insertCell().textContent=d;
     for(const v of active)fill(tr.insertCell(),days.get(d).filter(r=>sourceOf(r)===v));
    }
   }
   wrap.append(table);
  }
  drawTable();
 };
 if(location.hash==='#compare')window.renderCompare();
})();
