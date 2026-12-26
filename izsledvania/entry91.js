const Entry91=(()=>{
 const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 const unit=d=>/^(качествен тест|тест-лента)$/i.test(d[10])?'':d[10].split(' · ')[0];
 const material=d=>{const sample=d[10].split(' · ')[1];return sample?.endsWith('кръв')?sample[0].toUpperCase()+sample.slice(1):d[3]};
 function find(list,text){
  const n=norm(text);if(!n)return [];
  const exact=list.filter(d=>norm(d[0])===n);
  return exact.length?exact:list.filter(d=>d[2].split(';').some(a=>norm(a)===n));
 }
 function bounds(text){
  const raw=text.trim().replace(/,/g,'.');
  const s=raw.replace(/\s*\(.*\)$/,'').trim();
  let m=s.match(/^(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)$/);
  if(m&&+m[1]<=+m[2])return [m[1],m[2],''];
  m=s.match(/^(≤|≥|<|>)\s*(\d+(?:\.\d+)?)$/);
  if(m)return '<≤'.includes(m[1])?['',m[2],m[1]]:[m[2],'',m[1]];
  if(s==='0')return ['0','0',''];
  return ['','',''];
 }
 function grade(result,min,max,op=''){
  const parse=v=>/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(v.trim())?Number(v.trim().replace(',','.')):NaN;
  const n=parse(result),lo=parse(min),hi=parse(max);
  if(!Number.isFinite(n)||min&&!Number.isFinite(lo)||max&&!Number.isFinite(hi)||lo>hi||(!min&&!max))return '';
  return n<lo||n===lo&&op==='>'?'понижен':n>hi||n===hi&&op==='<'?'завишен':'нормален';
 }
 return {find,unit,material,bounds,grade,norm};
})();
function initRecord91(editing){
 const form=$('recordForm');
 form._entry91?.abort();form._entry91=new AbortController();
 const on=(el,event,handler)=>el.addEventListener(event,handler,{signal:form._entry91.signal});
 const list=dictEntries(),filter=$('entryKeyword'),variant=$('entryVariant'),hint=$('entryHint');
 const input=k=>formField(k),read=k=>input(k).value.trim(),put=(k,v)=>input(k).value=v;
 const toggle=(el,show)=>el.parentElement.hidden=!show;
 hint.textContent='';toggle(variant,false);toggle(filter,!editing);
 if(editing)return;
 const terms=new Set(list.flatMap(d=>d[7].split(';').map(t=>t.trim()).filter(Boolean)));
 filter.replaceChildren(new Option('Всички ключови думи',''),...[...terms].sort(alpha).map(v=>new Option(v,v)));
 const suggestions=()=>{
  const keys=new Set(list.filter(d=>!filter.value||d[7].split(';').some(t=>t.trim()===filter.value)).map(d=>d[0]));
  for(const r of data)if(!filter.value||keywordIndex.get(r)?.has(normDict(filter.value)))keys.add(r.marker);
  $('recordMarkers').replaceChildren(...[...keys].sort(alpha).map(v=>new Option(v,v)));
 };
 suggestions();on(filter,'change',suggestions);
 let selected=null,options=[],op='',manual=false,last='';
 const evaluate=()=>{if(!manual)put('grade',Entry91.grade(read('result'),read('min'),read('max'),op))};
 function clear(){
  op='';manual=false;
  for(const key of ['min','max','grade'])put(key,'');
 }
 function use(d){
  clear();selected=d;
  if(!d){hint.textContent=options.length?'Изберете единица и проба.':'Няма еднозначна справка. Въведете данните от лабораторията.';return}
  put('mat',Entry91.material(d));put('kind',d[4]);put('unit',Entry91.unit(d));
  const [lo,hi,operator]=Entry91.bounds(d[11]);op=operator;
  put('min',lo);put('max',hi);
  hint.textContent=(d[10]?d[10]+' · ':'')+(d[11]||'Няма зададени граници.')+' '+(lo||hi?'Сверете с лабораторния документ.':'Въведете границите или оценката от документа.');
  evaluate();
 }
 function choose(){
  const name=read('marker');if(last===name)return;last=name;
  if(selected){for(const k of ['mat','kind','unit'])put(k,'')}
  options=Entry91.find(list,name);
  variant.replaceChildren(new Option('Изберете вариант',''),...options.map((d,i)=>new Option([d[10],d[3],d[4]].filter(Boolean).join(' · '),String(i))));
  toggle(variant,options.length>1);
  use(options.length===1?options[0]:null);
  if(!name)hint.textContent='';
 }
 if(read('marker')&&!['unit','min','max','grade'].some(read))choose();
 on(input('marker'),'input',choose);on(input('marker'),'change',choose);
 on(variant,'change',()=>{if(variant.value==='')for(const k of ['mat','kind','unit'])put(k,'');use(options[variant.value])});
 for(const k of ['unit','mat','kind'])on(input(k),'input',()=>{
  clear();variant.value='';selected=null;hint.textContent='Проверете границите за новата единица и проба.';
 });
 for(const k of ['min','max'])on(input(k),'input',()=>{op='';manual=false;hint.textContent='Ръчно зададени граници.';evaluate()});
 on(input('result'),'input',()=>{manual=false;evaluate()});
 on(input('grade'),'input',()=>manual=true);
}
