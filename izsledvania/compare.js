(()=>{
 const root=$('compare');
 const initial=()=>({dates:undefined,markers:null,sources:null,bySource:false,keyword:'',common:false});
 let state=initial();
 const sourceOf=r=>(r.source||'').trim();
 const sourceName=v=>v||'Без посочен източник';
 const button=(label,fn)=>{const b=E('button',label);b.type='button';b.onclick=fn;return b};
 const block=(cls,tag='div')=>{const el=E(tag);el.className=cls;return el};
 const markerLabel=k=>JSON.parse(k).filter(Boolean).join(' · ');
 const all=(set,k)=>set===null||set.has(k);
 window.resetComparison=()=>{state=initial();window.renderCompare()};
 window.renderCompare=()=>{
  root.replaceChildren();window.compareRows96=[];
  if(!data.length){if(allRows92.length)root.append(E('p','Няма съвпадения за избраните филтри.'));return}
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
  const activeDates=()=>window.compareDatesDefault96?.()===false?dates:dates.slice(-5);
  const filterBar=block('cmp-filter compare-tools');
  const common=E('input');common.type='checkbox';common.checked=state.common;
  const label=E('label','Само общите');label.prepend(common);label.title='Показатели с резултат на всяка избрана дата';

  const panel=block('cmp-panel');panel.hidden=true;
  const info=block('cmp-info','p');info.setAttribute('role','status');
  const wrap=block('scroll compare-results');wrap.tabIndex=0;
  const more=block('cmp-more','details'),extra=block('compare-tools');
  const keywordOK=r=>!$('keyword74').value||keywordIndex.get(r)?.has($('keyword74').value);
  extra.append(label);more.append(E('summary','Още филтри'),extra);
  filterBar.append(more);
  root.append(filterBar,panel,info,wrap);
  function popup(type){
   if(!panel.hidden&&panel.dataset.kind===type){panel.hidden=true;return}
   panel.dataset.kind=type;panel.hidden=false;panel.replaceChildren();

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
  const sourceBtn=button('Източници',()=>popup('sources'));
  const bySource=button('По източници',()=>{state.bySource=!state.bySource;drawTable()});
  extra.append(sourceBtn,bySource);
  common.onchange=()=>{state.common=common.checked;drawTable()};
  function drawTable(){
   const selected=activeDates(),set=new Set(selected),active=origins.filter(v=>all(state.sources,v));
   if(!panel.hidden&&panel.dataset.kind==='sources')more.open=true;
   sourceBtn.textContent=state.sources?'Източници · '+active.length:'Източници';
   bySource.setAttribute('aria-pressed',String(state.bySource));
   common.disabled=selected.length<2;
   wrap.replaceChildren();window.compareRows96=[];
   if(!selected.length||!active.length){info.textContent=!selected.length?'Изберете поне една дата.':'Изберете поне един източник.';return}
   const rows=[];
   for(const k of names){

    const days=new Map();
    for(const r of groups.get(k)){
     if(!keywordOK(r)||!set.has(r.day)||!all(state.sources,sourceOf(r)))continue;
     if(!days.has(r.day))days.set(r.day,[]);
     days.get(r.day).push(r);
    }
    if(!days.size||(state.common&&days.size!==selected.length))continue;
    rows.push({k,days});window.compareRows96.push(...[...days.values()].flat());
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
    title.tabIndex=0;title.setAttribute('role','button');title.onclick=()=>reports74.history(groups.get(k));title.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();title.click()}};if(unit)title.append(E('small',unit));
    const hide=button('Скрий',()=>{
     const index=tr.sectionRowIndex, left=wrap.scrollLeft, top=wrap.scrollTop;
     window.excludeMarker107(name);
     const nextWrap=root.querySelector('.compare-results');
     if(nextWrap){nextWrap.scrollLeft=left;nextWrap.scrollTop=top}
     const controls=root.querySelectorAll('.hide90');
     (controls[index]||controls[controls.length-1]||document.querySelector('#picks96 details:nth-of-type(2) summary')).focus({preventScroll:true});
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
     cell.append(result);
     if(visible('note')&&r.note)cell.append(E('small',r.note));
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
