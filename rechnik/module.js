(function(global){
'use strict';
const data=global.MCasePublicReferenceData;
const countUnit=u=>({'10^9/L':'G/L','10*9/L':'G/L','10^12/L':'T/L','10*12/L':'T/L'})[u]||u;
if(!data){global.MCaseReference={mount(root){root.textContent='Липсва файлът data.js. Изпълнете build-data.py.'}};return;}
const norm=v=>String(v??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const num=v=>{const s=String(v??'').trim().replace(',','.');return /^[-+]?\d+(?:\.\d+)?$/.test(s)&&Number.isFinite(Number(s))?Number(s):null};
const fmt=v=>v===null?'—':Number(v).toLocaleString('bg-BG',{maximumFractionDigits:8});
const byCode=new Map(data.registry.map(r=>[r.CL024,r])), aliasByCode=new Map(), nameToCodes=new Map(), rangesByCode=new Map(), dictByName=new Map();
const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
for(const a of data.aliases){if(byCode.has(a.CL024)){add(aliasByCode,a.CL024,a.Показател);add(nameToCodes,norm(a.Показател),a.CL024)}}
for(const r of data.registry){add(nameToCodes,norm(r.Наименование),r.CL024);add(nameToCodes,norm(r.CL024),r.CL024)}
for(const r of data.ranges)add(rangesByCode,r.CL024,r);
for(const r of data.dictionary)dictByName.set(norm(r.Показател),r);
function explain(code){const aliases=aliasByCode.get(code)||[];return aliases.map(a=>dictByName.get(norm(a))).find(Boolean)||null}
function preferred(r){return (aliasByCode.get(r.CL024)||[])[0]||r.Наименование.replace(/^Резултат от (?:изследване на |изследвания на кръв - |клинично-химични изследвания за )?/i,'')||r.Наименование}
function status(r){return {'ЧИСЛОВИ_ИЗТОЧНИЦИ_НАЛИЧНИ':'Налични диапазони','ИЗТОЧНИК_ЗА_ПРОВЕРКА':'За проверка','ТЪРСИ_ДИАПАЗОН':'Търси диапазон','БЕЗ_ЧИСЛОВА_ЕДИНИЦА_В_CL024':'Без числова единица в CL024','НЕ_ЛАБОРАТОРЕН_ИНТЕРВАЛ':'Друг медицински резултат'}[r.Статус]||r.Статус}
function exactCode(s){const c=[...new Set(nameToCodes.get(norm(s))||[])];return c.length===1?c[0]:null}
function safeUrl(s){try{let u=new URL(s);return u.protocol==='https:'&&['wiki.cibalab.com','ramuslab.com','www.ramuslab.com'].includes(u.hostname)?u.href:null}catch{return null}}
function sourceLink(r){let a=el('a','mc-sourcelink',r.Източник||'Източник');let u=safeUrl(r.URL);if(u){a.href=u;a.target='_blank';a.rel='noopener noreferrer'}return a}
function rangeSafe(r){return r&&['ЧИСЛОВА_ГРАНИЦА'].includes(r.Статус)&&['СЪВПАДА','ЕКВИВАЛЕНТНА_ПРОВЕРИ','НУЖНО_ПРЕОБРАЗУВАНЕ'].includes(r['Съвместимост единици'])&&(num(r.MIN)!==null||num(r.MAX)!==null)}
function knownOp(op,side){let v=norm(op);if(!v)return 'inclusive';if(side==='lo'){if(['>','над'].includes(v))return 'strict';if(['>=','≥'].includes(v))return 'inclusive'}else{if(['<','под'].includes(v))return 'strict';if(['<=','≤','до'].includes(v))return 'inclusive'}return 'unknown'}
function compare(value,r){
 const v=num(value),lo=num(r?.MIN),hi=num(r?.MAX),l=knownOp(r?.['Оператор MIN'],'lo'),h=knownOp(r?.['Оператор MAX'],'hi');
 if(!rangeSafe(r)||v===null||(lo!==null&&hi!==null&&lo>hi)||l==='unknown'||h==='unknown')return {state:'unknown',text:'Няма достатъчно съвместими данни за сравнение.'};
 if(lo!==null&&(v<lo||(l==='strict'&&v===lo)))return {state:'low',pct:lo===0?null:(v-lo)/Math.abs(lo)*100,text:'Под долната граница или на изключения праг'};
 if(hi!==null&&(v>hi||(h==='strict'&&v===hi)))return {state:'high',pct:hi===0?null:(v-hi)/Math.abs(hi)*100,text:'Над горната граница или на изключения праг'};
 return {state:'within',pct:0,text:'В рамките на избрания публикуван диапазон'};
}
function applyAllowed(r){return rangeSafe(r)&&num(r.MIN)!==null&&num(r.MAX)!==null&&num(r.MIN)<=num(r.MAX)&&knownOp(r['Оператор MIN'],'lo')==='inclusive'&&knownOp(r['Оператор MAX'],'hi')==='inclusive'&&r['Вид диапазон']==='ПУБЛИКУВАН_ИНТЕРВАЛ'&&!!r['Единица източник']}
const searchIndex=data.registry.map(r=>({r,hay:norm([r.CL024,r.Наименование,r.DescriptionEn,r.LOINC,r.UCUM,countUnit(r.UCUM),...(aliasByCode.get(r.CL024)||[]),...((aliasByCode.get(r.CL024)||[]).map(a=>dictByName.get(norm(a))?.Keywords||'')),...(rangesByCode.get(r.CL024)||[]).map(a=>a['Показател източник'])].join(' '))}));
function search(query,filter='all'){
 const terms=norm(query).split(' ').filter(Boolean);
 const exact=exactCode(query);
 return searchIndex.filter(({r,hay})=>(filter==='all'||(filter==='available'?r['Брой записи източник']>0:filter==='pending'?['ТЪРСИ_ДИАПАЗОН','ИЗТОЧНИК_ЗА_ПРОВЕРКА'].includes(r.Статус):r.Статус===filter))&&terms.every(t=>hay.includes(t))).map(x=>x.r).sort((a,b)=>(a.CL024===exact?-1:b.CL024===exact?1:0));
}
const publicRanges=new Map([...rangesByCode].map(([key,rows])=>[key,rows.filter(rangeSafe)]));
function mount(root,opts={}){
 if(!root)return;
 const compact=!!opts.compact;
 root.classList.add('mc-ref');if(compact)root.classList.add('mc-compact');
 root.replaceChildren();
 let query=opts.initialQuery||'',filter=compact?'available':'all',page=0,selected=exactCode(query)||(!compact?'01-000-02':null),chosen=null,rangeSource='',sex='',sampleValue='';
 const head=el('div','mc-head'),h=el(compact?'h3':'h1','',compact?'Речник и референтни стойности':'Речник и референтни стойности');head.append(h,el('div','mc-muted',compact?'Избери показател, след това диапазон. Не се променят въведени оригинални граници.':'Номенклатура CL024 · публични каталози · справочни диапазони, не универсални медицински норми.'));if(!compact)root.append(head);
 if(!compact){const stats=el('div','mc-counts');for(const [n,t] of [[data.registry.length,'Кодове НЗИС'],[rangesByCode.size,'С публични данни'],[data.ranges.length,'Публикувани записи'],[data.registry.filter(r=>r.Статус==='ТЪРСИ_ДИАПАЗОН'||r.Статус==='ИЗТОЧНИК_ЗА_ПРОВЕРКА').length,'За допълване/проверка']]){let box=el('div','mc-stat');box.append(el('strong','',n.toLocaleString('bg-BG')),el('span','mc-muted',t));stats.append(box)}root.append(stats)}
 const toolbar=el('div','mc-toolbar'),q=el('input');q.type='search';q.placeholder='Показател, код CL024, LOINC…';q.setAttribute('aria-label','Търсене в речника');q.value=query;
 const fs=el('select');fs.setAttribute('aria-label','Филтър по покритие');
 for(const [v,t] of [['all','Всички показатели'],['available','С публични диапазони'],['pending','За допълване / проверка'],['БЕЗ_ЧИСЛОВА_ЕДИНИЦА_В_CL024','Без числова единица'],['НЕ_ЛАБОРАТОРЕН_ИНТЕРВАЛ','Други медицински резултати']]){const o=el('option','',t);o.value=v;fs.append(o)}
 if(compact){q.placeholder='Търси показател с публични диапазони';toolbar.append(q)}else toolbar.append(q,fs);root.append(toolbar);
 const cols=el('div','mc-cols'),list=el('div','mc-list'),details=el('div','mc-detail');const results=el('select');
 if(compact)cols.append(list);
 else{
  cols.style.gridTemplateColumns='minmax(0,1fr)';
  results.setAttribute('aria-label','Съвпадения в речника');
  results.style.gridColumn='1/-1';
  results.onchange=()=>pick(results.value,true);
  toolbar.append(results);
 }
 cols.append(details);root.append(cols);
 const size=compact?5:12;
 function drawList(){
  const found=search(query,filter).filter(r=>!compact||publicRanges.get(r.CL024)?.length);
  if(!compact){
   const active=query.trim()!==''||filter!=='all';
   results.style.display=active&&found.length>1?'block':'none';
   results.replaceChildren();
   if(active){
    if(!found.some(r=>r.CL024===selected))selected=found[0]?.CL024||null;
    if(found.length>1){
     for(const r of found)results.append(new Option(preferred(r)+' · '+r.CL024,r.CL024));
     results.value=selected;
    }
   }
   return;
  }
  if(compact&&selected&&!found.some(r=>r.CL024===selected)){selected=null;chosen=null;drawDetail()}let max=Math.max(0,Math.ceil(found.length/size)-1);page=Math.max(0,Math.min(max,page));list.replaceChildren();
  if(!found.length)list.append(el('div','mc-empty','Няма съвпадения.'));
  for(const r of found.slice(page*size,(page+1)*size)){let b=el('button','mc-list-item');b.type='button';b.setAttribute('aria-pressed',String(selected===r.CL024));b.append(el('strong','',preferred(r)));if(!compact)b.append(el('span','mc-muted',r.CL024+' · '+status(r)));b.addEventListener('click',()=>pick(r.CL024,true));list.append(b)}
  if(compact&&!max)return;const pg=el('div','mc-pagebar'),prev=el('button','','‹'),next=el('button','','›');prev.type=next.type='button';prev.disabled=page===0;next.disabled=page===max;prev.setAttribute('aria-label','Предишна страница');next.setAttribute('aria-label','Следваща страница');prev.onclick=()=>{page--;drawList()};next.onclick=()=>{page++;drawList()};pg.append(prev,el('span','mc-muted',found.length?((page*size+1)+'–'+Math.min((page+1)*size,found.length)+' от '+found.length):'0'),next);list.append(pg)
 }
 function pick(code,user){selected=code;chosen=null;rangeSource='';sex='';sampleValue='';if(user&&opts.onSelect){let r=byCode.get(code);opts.onSelect({code,name:preferred(r),officialName:r.Наименование,dictionary:explain(code)})}drawList();drawDetail()}
 function drawDetail(){
  details.replaceChildren();let r=byCode.get(selected);if(!r){if(compact)return;details.append(el('div','mc-empty','Няма съвпадения.'));return}
  let dict=explain(selected),rs=(compact?publicRanges:rangesByCode).get(selected)||[];
  if(compact){
   if(!rs.length)return;
   details.append(el('h3','',preferred(r)),el('div','mc-text',dict?.Обяснение||r.Наименование));
  }else{
  details.append(el('div','mc-detail-name',preferred(r)),el('div','mc-muted',r.Наименование));
  const tags=el('div','mc-tags');for(const t of ['CL024: '+r.CL024,r.LOINC?'LOINC: '+r.LOINC:'',r.UCUM&&r.UCUM!=='---'?'Единица: '+countUnit(r.UCUM):'',dict?.Материал||'',dict?.Вид||''])if(t)tags.append(el('span','mc-tag',t));details.append(tags);
  details.append(el('div','mc-text',dict?.Обяснение||'За този код няма отделно обяснение в речника. Официалното наименование е налично.'));
  }details.append(el('div','mc-divider'));let rh=el('div','mc-range-head');rh.append(el('h3','','Референтни стойности'),el('span','mc-muted',rs.length+' публикувани записи'));details.append(rh);
  if(!rs.length){details.append(el('div','mc-warning','Няма намерен публикуван диапазон. MIN и MAX остават празни.'));return}
  const fl=el('div','mc-filters'),src=el('select'),sx=el('select');src.setAttribute('aria-label','Източник');sx.setAttribute('aria-label','Пол');
  for(const [v,t] of [['','Всички източници'],...[...new Set(rs.map(x=>x.Източник))].sort().map(x=>[x,x])]){let o=el('option','',t);o.value=v;src.append(o)}
  for(const [v,t] of [['','Всички полове'],['М','Мъж и приложими общи'],['Ж','Жена и приложими общи']]){let o=el('option','',t);o.value=v;sx.append(o)}
  src.value=rangeSource;sx.value=sex;
  src.onchange=()=>{rangeSource=src.value;chosen=null;drawDetail()};sx.onchange=()=>{sex=sx.value;chosen=null;drawDetail()};fl.append(src,sx);details.append(fl);
  let wrap=el('div','mc-table-wrap'),table=el('table'),thead=el('thead'),tr=el('tr');
  for(const x of ['','Източник / условия','MIN','MAX','Единица'])tr.append(el('th','',x));thead.append(tr);table.append(thead);let body=el('tbody');const group='ref-'+Math.random().toString(36).slice(2);
  const out=rs.filter(x=>(!rangeSource||x.Източник===rangeSource)&&(!sex||!x.Пол||x.Пол==='М/Ж'||x.Пол===sex));
  for(const x of out){let row=el('tr',chosen===x?'mc-chosen':''),sel=el('td'),radio=el('input');radio.type='radio';radio.name=group;radio.checked=chosen===x;radio.setAttribute('aria-label','Избери диапазон '+x.Източник+' '+x['Възраст/условие']+' '+x['Оригинален диапазон']);radio.onchange=()=>{chosen=x;drawDetail()};sel.append(radio);row.append(sel);let context=el('td');context.append(sourceLink(x),el('div','mc-muted',[x.Пол,x['Възраст/условие']].filter(Boolean).join(' · ')||'Пол / възраст не са посочени'),el('div','mc-muted',x.Статус==='ЧИСЛОВА_ГРАНИЦА'?'':x.Статус.replaceAll('_',' ').toLowerCase()));row.append(context);row.append(el('td','',[(x['Оператор MIN']||''),x.MIN||'—'].join(' ').trim()),el('td','',[(x['Оператор MAX']||''),x.MAX||'—'].join(' ').trim()),el('td','',countUnit(x['Единица източник'])||'—'));body.append(row)}
  if(!out.length){let row=el('tr'),cell=el('td','mc-empty','Няма диапазони за този филтър.');cell.colSpan=5;row.append(cell);body.append(row)}
  table.append(body);wrap.append(table);details.append(wrap);
  if(!chosen){if(compact)return;details.append(el('p','mc-muted','Избери конкретен ред според лаборатория, метод, възраст, пол и мерна единица.'));return}
  let x=chosen,info=el('div','mc-range-info');info.append(el('strong','',x['Оригинален диапазон']||'Няма числова граница'),el('div','',([x['Показател източник'],x['Материал източник'],x.Метод].filter(Boolean)).join(' · ')),el('div','',x['Съвместимост единици'].replaceAll('_',' ').toLowerCase()),el('div','',x['Вид диапазон'].replaceAll('_',' ').toLowerCase()),sourceLink(x));if(x.Бележка)info.append(el('div','mc-muted',x.Бележка));details.append(info);
  if(!rangeSafe(x)){details.append(el('div','mc-warning','Диапазонът има непълни данни или изисква проверка. Няма автоматично сравнение или попълване.'));return}
  if(!compact){let lbl=el('label','','Примерен резултат в '+(countUnit(x['Единица източник'])||'единицата на източника')),inp=el('input');inp.inputMode='decimal';inp.placeholder='Въведи число';inp.value=sampleValue;lbl.append(inp);details.append(el('div','mc-divider'),el('h3','','Проверка на стойност'),lbl);let result=el('div','mc-result','Въведи стойност за математическо сравнение.');details.append(result);function update(){sampleValue=inp.value;let a=compare(sampleValue,x);result.dataset.tone=a.state==='within'?'ok':a.state==='unknown'?'':'bad';result.textContent=sampleValue.trim()?a.text+(a.pct===null||a.pct===undefined?'':(' · '+fmt(a.pct)+'% отклонение')):'Въведи стойност за математическо сравнение.'}inp.oninput=update;update()}
  if(opts.onApply){let alert=el('div','mc-muted','');const actions=el('div','mc-actions'),btn=el('button','mc-primary','Предложи MIN / MAX във формата');btn.type='button';btn.disabled=!applyAllowed(x);btn.onclick=()=>{const res=opts.onApply({code:r.CL024,name:preferred(r),range:x});alert.textContent=typeof res==='string'?res:'Проверете формата.'};actions.append(btn);details.append(actions,alert);if(btn.disabled)details.append(el('div','mc-warning','Тази граница не се прехвърля автоматично: текущата форма поддържа само двустранни числови интервали с включени краища.'))}
 }
 q.addEventListener('input',()=>{query=q.value;page=0;pick(exactCode(query)||(!compact&&!query.trim()?selected:null),false)});fs.addEventListener('change',()=>{filter=fs.value;page=0;pick(selected,false)});
 drawList();drawDetail();
 return {search(value){q.value=value||'';query=q.value;page=0;const code=exactCode(query);if(code){pick(code,false)}else pick(null,false)},select(code){if(byCode.has(code))pick(code,false)},destroy(){root.replaceChildren()}};
}
global.MCaseReference={mount,search,exactCode,compare,applyAllowed,preferred,get(code){return byCode.get(code)},ranges(code){return rangesByCode.get(code)||[]}};
})(window);
