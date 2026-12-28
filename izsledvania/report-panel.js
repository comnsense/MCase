// Common collapsible shell. Keep each report's selection independent.
const reportOpen=new Set(),extraChoices=new Map();
function reportPanel(id,...controls){
 const box=E('details'),head=E('summary','Филтри и показатели'),body=E('div');
 box.className='report-panel';body.className='report-body';
 box.open=reportOpen.has(id);
 box.ontoggle=()=>{if(box.open)reportOpen.add(id);else reportOpen.delete(id)};
 body.append(...controls);box.append(head,body);return box;
}
function reportList(items,selection,apply,single=false,placeholder='Търси показател…'){
 const wrap=E('div'),tools=E('div'),search=E('input'),list=E('div'),count=E('span');
 tools.className='report-tools';list.className='report-list';wrap.className='report-options';
 search.type='search';search.placeholder=placeholder;search.setAttribute('aria-label',search.placeholder);
 const only=E('input'),label=E('label','Само избраните');only.type='checkbox';label.prepend(only);
 const selected=k=>selection===null||selection.has(k);
 function draw(){
  list.replaceChildren();
  count.textContent='Избрани '+items.filter(([k])=>selected(k)).length+' от '+items.length;
  for(const [k,name] of items){
   if((only.checked&&!selected(k))||!normDict(name).includes(normDict(search.value)))continue;
   const line=E('label'),check=E('input');check.type=single?'radio':'checkbox';if(single)check.name='series-key';
   check.checked=selected(k);
   check.onchange=()=>{
    if(single)selection=new Set([k]);
    else{
     if(!selection)selection=new Set(items.map(([v])=>v));
     if(check.checked)selection.add(k);else selection.delete(k);
    }
    apply(selection);draw();
   };
   const split=name.match(/^(.*) · (\d+) записа?$/);
   if(split)line.append(check,E('span',split[1]),E('small',split[2]));
   else line.append(check,E('span',name));
   list.append(line);
  }
  if(!list.children.length)list.append(E('p','Няма съвпадения.'));
 }
 tools.append(search);
 if(!single){
  for(const [name,value] of [['Всички',null],['Изчисти',new Set()]]){
   const b=E('button',name);b.type='button';b.onclick=()=>{selection=value===null?null:new Set();only.checked=false;apply(selection);draw()};tools.append(b);
  }
  tools.append(label);
 }
 tools.append(count);search.oninput=only.onchange=draw;wrap.append(tools,list);draw();return wrap;
}
const extraKeywords=new Map(),extraMatches=new Map();
function extraPanel(id,values,redraw,rowCategories){
 const items=[...new Set(values)].sort(alpha).map(v=>[v,v||'Без наименование']);
 const terms=new Map(),entries=dictEntries();
 for(const [key] of items){
  for(const raw of rowCategories?[...(rowCategories.get(key)||[])]:Entry91.find(entries,key).flatMap(d=>d[7].split(';'))){
   const term=raw.trim();if(!term)continue;
   if(!terms.has(term))terms.set(term,new Set());
   terms.get(term).add(key);
  }
 }
 const select=E('select');select.setAttribute('aria-label',rowCategories?'Категории':'Ключови думи');
 select.append(new Option(rowCategories?'Категории · Всички':'Ключови думи · Всички',''),...[...terms.keys()].sort(alpha).map(t=>new Option(t,t)));
 select.value=terms.has(extraKeywords.get(id))?extraKeywords.get(id):'';extraKeywords.set(id,select.value);
 select.onchange=()=>{extraKeywords.set(id,select.value);redraw()};
 extraMatches.set(id,terms.get(select.value));
 const menu=reportList(items.filter(([k])=>!select.value||terms.get(select.value).has(k)),extraChoices.get(id)??null,set=>{extraChoices.set(id,set);redraw()});
 return terms.size?reportPanel(id,select,menu):reportPanel(id,menu);
}
function extraMatch(id,name){
 const set=extraChoices.get(id),matches=extraMatches.get(id);
 return (!matches||matches.has(name))&&(!set||set.has(name));
}

function recordCount(n){return n+' '+(n===1?'запис':'записа')}
function dayChoice(rows,selected,change,compare=false){
 const counts=new Map();
 for(const {day} of rows)if(mcDateText(day))counts.set(day,(counts.get(day)||0)+1);
 const days=[...counts.keys()].sort((a,b)=>dateKey(b)-dateKey(a));
 const box=E('details'),head=E('summary'),bar=E('div'),list=E('div'),checks=new Map();
 box.className='day-choice';bar.className='day-tools';list.className='day-list';
 function sync(){
  const active=days.filter(d=>selected===null||selected.has(d));
  head.textContent='Дати · '+(!active.length?'Избери':active.length<=2?active.slice().reverse().join(' и '):active.length===days.length?'Всички ('+active.length+')':active.length+' от '+days.length);
  for(const [d,c] of checks)c.checked=selected===null||selected.has(d);
 }
 function update(value){selected=value;sync();change(selected)}
 function button(text,fn){const b=E('button',text);b.type='button';b.onclick=fn;bar.append(b)}
 button('Всички',()=>update(null));button('Нито една',()=>update(new Set()));
 if(compare)button('Последните две',()=>update(new Set(days.slice(0,2))));
 button('Готово',()=>{box.open=false;head.focus()});
 for(const d of days){
  const line=E('label'),c=E('input');c.type='checkbox';checks.set(d,c);
  c.onchange=()=>{
   const next=new Set(selected??days);
   if(c.checked)next.add(d);else next.delete(d);
   update(next);
  };
  line.append(c,E('span',d),E('small',recordCount(counts.get(d))));list.append(line);
 }
 box.append(head,bar);
 if(compare){
  const period=E('details'),line=E('div'),fields=[];
  line.className='day-tools';
  for(const name of ['От','До']){
   const label=E('label',name),field=E('input');field.type='date';label.append(field);fields.push(field);line.append(label);
  }
  const apply=E('button','Избери периода'),error=E('span');apply.type='button';error.setAttribute('role','alert');
  apply.onclick=()=>{
   const [start,end]=fields.map(f=>f.valueAsNumber);
   if(start>end){error.textContent='Провери реда на датите.';return}
   error.textContent='';
   update(new Set(days.filter(d=>(isNaN(start)||dateKey(d)>=start)&&(isNaN(end)||dateKey(d)<=end))));
   period.open=false;
  };
  line.append(apply,error);period.append(E('summary','Избор по период'),line);box.append(period);
 }
 box.append(list);sync();return box;
}
