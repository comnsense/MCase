(()=>{
 const root=$('compare');
 const initial=()=>({carry:false});
 let state=initial();
 const button=(label,fn)=>{const b=E('button',label);b.type='button';b.onclick=fn;return b};
 const block=(cls,tag='div')=>{const el=E(tag);el.className=cls;return el};
 const markerLabel=k=>JSON.parse(k).filter(Boolean).join(' · ');
 window.resetComparison=()=>{state=initial();window.renderCompare()};
 window.renderCompare=()=>{
  root.replaceChildren();window.compareRows96=[];
  if(!data.length){if(allRows92.length)root.append(E('p','Няма съвпадения за избраните филтри.'));return}
  $('status').textContent='';
  const current=filteredRows().filter(r=>!picked||picked.has(pickKey(r)));
  const dates=[...new Set(current.map(r=>r.day).filter(d=>mcDateText(d)))].sort((a,b)=>dateKey(a)-dateKey(b));
  if(!dates.length){root.append(E('p','Няма записи с валидна дата.'));return}
  const groups=new Map();
  for(const row of current){
   const key=pickKey(row);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row);
  }
  const history=new Map();
  for(const r of allRows92){
   if(!mcDateText(r.day)||!inScope92(r.day))continue;
   const key=pickKey(r);
   if(!history.has(key))history.set(key,new Map());
   const bucket=history.get(key);
   if(!bucket.has(r.day))bucket.set(r.day,[]);
   bucket.get(r.day).push(r);
  }
  const timelines=new Map([...history].map(([key,bucket])=>[key,[...bucket.keys()].sort((a,b)=>dateKey(b)-dateKey(a))]));
  const names=[...groups.keys()].sort((a,b)=>alpha(markerLabel(a),markerLabel(b)));
  const selected=window.compareDatesDefault96?.()===false?dates:dates.slice(-5);
  window.setCompareDates171?.(selected);
  const filterBar=block('cmp-filter compare-tools');
  const info=block('cmp-info','p');info.setAttribute('role','status');
  const wrap=block('scroll compare-results');wrap.tabIndex=0;
  const carry=E('input'),carryLabel=E('label','Предишна стойност до 30 дни');
  carry.type='checkbox';carry.checked=state.carry;carryLabel.prepend(carry);
  carryLabel.title='Само за справка. Предишните резултати не се броят като нови измервания.';
  carry.onchange=()=>{state.carry=carry.checked;drawTable()};
  const help=$('carryHelp180');
  const more=button('?',()=>help.showModal());
  more.id='carryInfo180';
  more.setAttribute('aria-label','Как работи предишната стойност до 30 дни?');
  more.setAttribute('aria-haspopup','dialog');
  more.setAttribute('aria-controls',help.id);
  more.title='Как работи тази опция?';
  filterBar.append(carryLabel,more);
  root.append(filterBar,info,wrap);
  function drawTable(){
   wrap.replaceChildren();window.compareRows96=[];
   const rows=[];

   function previous(k,d){
    const bucket=history.get(k);
    if(!bucket||bucket.has(d))return null;
    const t=dateKey(d),day=timelines.get(k).find(v=>dateKey(v)<t);
    if(!day||t-dateKey(day)>30*86400000)return null;
    const list=bucket.get(day).filter(r=>String(r.result??'').trim()&&window.allowPast161?.(r));
    return list.length?{day,list,age:(t-dateKey(day))/86400000}:null;
   }
   const withPast=state.carry;
   const keys=withPast?[...history.keys()].sort((a,b)=>alpha(markerLabel(a),markerLabel(b))):names;
   for(const k of keys){

    const days=new Map();
    for(const r of groups.get(k)||[]){
     if(!selected.includes(r.day))continue;
     if(!days.has(r.day))days.set(r.day,[]);
     days.get(r.day).push(r);
    }

    if(!days.size&&!(withPast&&selected.some(d=>previous(k,d))))continue;
    rows.push({k,days});window.compareRows96.push(...[...days.values()].flat());
   }
   rows.sort((a,b)=>b.days.size-a.days.size);
   info.textContent=rows.length?'Показатели: '+rows.length+' · Дати: '+selected.length+(selected.length===1?' · Изберете още една дата за сравнение.':''):'Няма резултати. Отворете „Показатели“, за да промените избора.';
   if(!rows.length)return;
   const table=block('compare-table','table');
   const head=table.createTHead().insertRow();
   for(const txt of ['Показател',...selected]){
    const th=E('th',txt);if(txt!=='Показател')th.append(E('small',recordCount(rows.reduce((n,x)=>n+(x.days.get(txt)?.length||0),0))));th.scope='col';head.append(th);
   }
   const body=table.createTBody();
   function rowFor(k,n){
    const tr=body.insertRow(),[name,unit]=JSON.parse(k),th=E('th');th.scope='row';
    const line=block('name90'),title=E('span',name+' ('+n+')');
    title.tabIndex=0;title.setAttribute('role','button');title.onclick=()=>reports74.history(groups.get(k)||[...history.get(k).values()][0]);title.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();title.click()}};if(unit)title.append(E('small',unit));
    const hide=button('Скрий',()=>{
     const index=tr.sectionRowIndex, left=wrap.scrollLeft, top=wrap.scrollTop;
     window.excludeMarker107(name);
     const nextWrap=root.querySelector('.compare-results');
     if(nextWrap){nextWrap.scrollLeft=left;nextWrap.scrollTop=top}
     const controls=root.querySelectorAll('.hide90');
     (controls[index]||controls[controls.length-1]||document.querySelector('#markers163 summary')).focus({preventScroll:true});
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

     const tr=rowFor(k,[...days.values()].reduce((n,v)=>n+v.length,0));for(const d of selected){
      const cell=tr.insertCell(),past=withPast&&!days.has(d)&&previous(k,d);
      if(!past){fill(cell,days.get(d));continue}
      const span=block('past161','span');span.textContent=past.list.map(r=>r.result).join(' / ');
      span.append(E('small','от '+past.day+' · '+past.age+(past.age===1?' ден':' дни')));
      span.title='Предишно измерване, без нов резултат на тази дата';cell.append(span)
     }
   }
   wrap.append(table);wrap.scrollLeft=wrap.scrollWidth;
  }
  drawTable();
 };
 if(location.hash==='#compare')window.renderCompare();
})();
