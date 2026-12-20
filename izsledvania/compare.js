(()=>{
 const root=$('compare');
 const initial=()=>({mode:'pair',pair:[],range:[],dates:null,markers:null,sources:null,bySource:false,query:'',common:false});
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
  if(!data.length){root.append(E('h2','Сравни периоди'));return}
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
  const recent=dates.slice(-2);
  const bar=block('cmp-bar compare-tools');
  const mode=E('select');mode.setAttribute('aria-label','Начин на сравнение');
  for(const [k,v] of [['pair','Две дати'],['range','Период'],['dates','Избрани дати']])mode.add(new Option(v,k));
  mode.value=state.mode;
  const datesUI=block('cmp-dates');
  bar.append(mode,datesUI);
  const filterBar=block('cmp-filter compare-tools');
  const q=E('input');q.type='search';q.value=state.query;q.placeholder='Търси показател или тема…';q.setAttribute('aria-label','Търси показател или тема');
  const common=E('input');common.type='checkbox';common.checked=state.common;
  const label=E('label','Само общите');label.prepend(common);label.title='Показатели с резултат на всяка избрана дата';
  const options=block('cmp-options compare-tools');
  const panel=block('cmp-panel');panel.hidden=true;
  const info=block('cmp-info','p');info.setAttribute('role','status');
  const wrap=block('scroll compare-results');wrap.tabIndex=0;
  filterBar.append(q,label,options);
  root.append(bar,filterBar,panel,info,wrap);
  const activeDates=()=>{
   if(state.mode==='dates')return dates.filter(d=>all(state.dates,d));
   if(state.mode==='range')return dates.filter(d=>dateKey(d)>=dateKey(state.range[0])&&dateKey(d)<=dateKey(state.range[1]));
   return dates.filter(d=>(state.pair.length?state.pair:recent).includes(d));
  };
  function drawDates(){
   datesUI.replaceChildren();
   if(state.mode==='dates'){
    datesUI.append(button('Избери дати',()=>popup('dates')));
    return;
   }
   const range=state.mode==='range';
   const span=range?state.range:state.pair;
   const defaults=range?[dates[0],dates.at(-1)]:[recent[0],recent.at(-1)];
   const values=span.length&&span.every(d=>dates.includes(d))?span:defaults;
   if(!range&&span.length&&values===defaults)state.pair=[];
   if(range)state.range=values;
   for(let i=0;i<2;i++){
    const select=E('select');select.setAttribute('aria-label',i?'До':'От');
    for(const d of [...dates].reverse()){
     const opt=new Option(d,d);opt.disabled=!range&&dates.length>1&&d===values[1-i];select.add(opt);
    }
    select.value=values[i];
    select.onchange=()=>{
     const updated=values.slice();updated[i]=select.value;
     updated.sort((a,b)=>dateKey(a)-dateKey(b));
     state[state.mode]=updated;drawDates();updateMarkerList?.();drawTable();
    };
    if(i)datesUI.append(E('span','→'));
    datesUI.append(select);
   }
   if(range){
    for(const n of [7,30])datesUI.append(button(n+' дни',()=>{
     const last=dates.at(-1);
     state.range=[dates.find(d=>dateKey(d)>=dateKey(last)-(n-1)*86400000),last];
     drawDates();updateMarkerList?.();drawTable();
    }));
   }else if(state.pair.length)datesUI.append(button('Последните две',()=>{state.pair=[];drawDates();updateMarkerList?.();drawTable()}));
  }
  mode.onchange=()=>{
   if(mode.value==='dates'&&!state.dates)state.dates=new Set(activeDates());
   state.mode=mode.value;panel.hidden=true;drawDates();drawTable();
   if(state.mode==='dates')popup('dates');
  };
  let updateMarkerList=null;
  function markerList(){
   const tools=block('compare-tools marker-tools'),list=block('marker-list'),info=block('marker-info','span');
   const search=E('input'),only=E('input'),label=E('label','Само избраните');
   search.type='search';search.placeholder='Търси показател…';search.setAttribute('aria-label','Търси в показателите');
   only.type='checkbox';label.prepend(only);
   info.setAttribute('role','status');
   list.setAttribute('role','group');list.setAttribute('aria-label','Показатели за сравнение');
   const available=()=>{
    const days=new Set(activeDates());
    return names.filter(k=>groups.get(k).some(r=>days.has(r.day)&&all(state.sources,sourceOf(r))));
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
     row.append(box,E('span',title),E('small',[unit,material].filter(Boolean).join(' · ')));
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
  options.append(markerBtn,sourceBtn,bySource);
  q.oninput=()=>{state.query=q.value;drawTable()};
  common.onchange=()=>{state.common=common.checked;drawTable()};
  function drawTable(){
   const selected=activeDates(),set=new Set(selected),active=origins.filter(v=>all(state.sources,v));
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
    if(state.query.trim()&&!Array.from(days.values()).flat().some(r=>matchesSearch(r,state.query)))continue;
    rows.push({k,days});
   }
   rows.sort((a,b)=>b.days.size-a.days.size);
   info.textContent=rows.length?'Показатели: '+rows.length+' · Дати: '+selected.length+(selected.length===1?' · Изберете още една дата за сравнение.':''):'Няма съвпадащи резултати. Променете избора или натиснете „Изчисти“.';
   if(!rows.length)return;
   const table=block('compare-table','table');if(state.bySource)table.classList.add('by-source');
   const head=table.createTHead().insertRow();
   for(const txt of state.bySource?['Показател','Дата',...active.map(sourceName)]:['Показател',...selected]){
    const th=E('th',txt);th.scope='col';head.append(th);
   }
   const body=table.createTBody();
   function rowFor(k){
    const tr=body.insertRow(),[name,unit,mat]=JSON.parse(k),th=E('th',name);th.scope='row';
    th.append(E('small',[unit,mat].filter(Boolean).join(' · ')));tr.append(th);return tr;
   }
   function fill(cell,values=[]){
    if(!values.length){cell.textContent='—';return}
    for(const r of values){
     const result=E('span',r.result);result.className='cmp-value '+gradeClass(r);
     result.title=[r.grade,r.doc,sourceName(sourceOf(r))].filter(Boolean).join(' · ');
     cell.append(result);
    }
   }
   for(const {k,days} of rows){
    if(!state.bySource){
     const tr=rowFor(k);for(const d of selected)fill(tr.insertCell(),days.get(d));
    }else for(const d of selected){
     if(!days.has(d))continue;
     const tr=rowFor(k);tr.insertCell().textContent=d;
     for(const v of active)fill(tr.insertCell(),days.get(d).filter(r=>sourceOf(r)===v));
    }
   }
   wrap.append(table);
  }
  drawDates();drawTable();
 };
 if(location.hash==='#compare')window.renderCompare();
})();
