// Common collapsible shell. Keep each report's selection independent.
const reportOpen=new Set(),extraChoices=new Map();
function reportPanel(id,...controls){
 const box=E('details'),head=E('summary','Филтри и показатели'),body=E('div'),done=E('button','Виж заредените');
 box.className='report-panel';body.className='report-body';done.className='report-go';done.type='button';
 box.open=reportOpen.has(id);
 box.ontoggle=()=>{if(box.open)reportOpen.add(id);else reportOpen.delete(id)};
 done.onclick=()=>{box.open=false;reportOpen.delete(id);head.focus({preventScroll:true});box.scrollIntoView({block:'start'})};
 body.append(...controls,done);box.append(head,body);return box;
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
   line.append(check,E('span',name));list.append(line);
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
function extraPanel(id,values,redraw){
 const items=[...new Set(values)].sort(alpha).map(v=>[v,v||'Без наименование']);
 const menu=reportList(items,extraChoices.get(id)??null,set=>{extraChoices.set(id,set);redraw()});
 return reportPanel(id,menu);
}
function extraMatch(id,name){const set=extraChoices.get(id);return !set||set.has(name)}
