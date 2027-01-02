const Entry91=(()=>{
 const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 const unit=d=>/^(качествен тест|тест-лента)$/i.test(d[10])?'':d[10].split(' · ')[0];
 const material=d=>{const sample=d[10].split(' · ')[1];return sample?.endsWith('кръв')?sample[0].toUpperCase()+sample.slice(1):d[3]};
 function countUnit(v){
  const u=String(v??'').trim();
  if(/^10\s*[*^]\s*9\s*\/\s*L$/i.test(u)||/^10⁹\/L$/i.test(u))return 'G/L';
  if(/^10\s*[*^]\s*12\s*\/\s*L$/i.test(u)||/^10¹²\/L$/i.test(u))return 'T/L';
  return u;
 }
 function find(list,text){
  const n=norm(text);if(!n)return [];
  const exact=list.filter(d=>norm(d[0])===n);
  if(n==='протромбинов индекс')return list.filter(d=>exact.includes(d)||d[0]==='Протромбин %');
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
 function compatible(list,r){
  const mat=norm(r.mat)==='кръв'&&/^(артериална|венозна) кръв$/.test(norm(r.kind))?r.kind:r.mat;
  return find(list,r.marker).filter(d=>{
   if(/^(ig[agm]|c3[cd])$/.test(norm(r.marker))&&d[4]==='Имунохематология'&&
      (norm(r.kind)!=='имунохематология'||norm(r.unit)||/^[-+]?\d+([.,]\d+)?$/.test(norm(r.result))))return false;
   if(mat&&d[3]&&![material(d),d[3]].some(m=>norm(m)===norm(mat)))return false;
   const source=countUnit(r.unit),expected=unit(d);
   if(!source||!expected)return true;
   // A protein measurement is not a cell count. Keep the written unit for review.
   if(source==='G/L'&&d[0]==='Общ белтък')return r.unit==='G/L';
   if(expected==='G/L'||source==='G/L')return expected===source;
   return norm(expected)===norm(source);
  });
 }
 return {countUnit,find,compatible,unit,material,bounds,grade,norm};
})();
function entryChoices164(rows,dictionary){
 const {norm,material,unit}=Entry91;
 const split=v=>String(v||'').split(/[;|\n]/).map(s=>s.trim()).filter(Boolean);
 const latest=new Map(),claimed=new Set();
 const key=r=>JSON.stringify([norm(r.marker),norm(r.mat),countUnit(r.unit)]);
 for(const r of rows){
  if(!r.marker||!dateKey(r.day))continue;
  const id=key(r);
  if(!latest.has(id)||newestFirst(r,latest.get(id).r)<0)latest.set(id,{r,terms:new Set()});
 }
 for(const r of rows)if(latest.has(key(r)))for(const t of split(r.keywords))latest.get(key(r)).terms.add(t);
 const choices=[];
 function option(r,d,terms,last){
  const aliases=[r.marker,...(d?[d[0],...split(d[2]),d[9]]:[])].filter(Boolean);
  for(const word of [...aliases,...(d?split(d[7]):[]),...MCaseCategories.classify(r)])terms.add(word);
  choices.push({r,d,last,terms,aliases})
 }
 for(const {r,terms} of latest.values()){
  const matches=Entry91.compatible(dictionary,r);
  const d=matches.length===1?matches[0]:null;
  if(d)claimed.add(d);
  option(r,d,terms,true)
 }
 for(const d of dictionary)if(!claimed.has(d)){
  const r={marker:d[0],mat:material(d),unit:unit(d),kind:d[4]};
  if(!latest.has(key(r)))option(r,d,new Set(),false)
 }
 return choices.sort((a,b)=>Number(b.last)-Number(a.last)||alpha(a.r.marker,b.r.marker)||alpha(a.r.mat,b.r.mat))
}
function initRecord91(editing){
 const form=$('recordForm'),fields=$('fields');
 form._entry91?.abort();form._entry91=new AbortController();
 const on=(el,event,handler)=>el.addEventListener(event,handler,{signal:form._entry91.signal});
 const filter=$('entryKeyword'),variant=$('entryVariant'),hint=$('entryHint');
 const input=k=>formField(k),read=k=>input(k).value.trim(),put=(k,v)=>input(k).value=v??'';
 const label=k=>input(k).parentElement;
 const marker=input('marker'),norm=Entry91.norm;
 let more=$('entryMore164');
 if(!more){
  more=E('details');more.id='entryMore164';more.className='mc-entry-wide';
  const inner=E('div');inner.id='entryFields164';
  more.append(E('summary','Допълнителни данни'),inner);
  for(const k of ['kind','mat','unit','grade','min','max','source','doc'])inner.append(label(k));
  inner.append($('notePanel'),label('keywords'));
  fields.prepend(filter.parentElement,variant.parentElement,label('marker'),hint,label('day'),label('result'),more);
  variant.parentElement.firstChild.textContent='Съвместими показатели';
  label('marker').firstChild.textContent='Показател *';
  filter.parentElement.firstChild.textContent='Филтър за избор на показател';
 }
 label('marker').hidden=false;more.open=editing;form.classList.toggle('quick164',!editing);
 hint.textContent='';variant.required=false;variant.setCustomValidity('');
 filter.parentElement.hidden=variant.parentElement.hidden=editing;
 if(editing)return;
 const all=entryChoices164(allRows92,dictEntries()),words=new Map();
 for(const c of all)for(const t of c.terms)if(t&&!words.has(norm(t)))words.set(norm(t),t);
 filter.replaceChildren(new Option('Всички ключови думи',''),...[...words.values()].sort(alpha).map(v=>new Option(v,v)));
 const canKeywords=mcSnapshot?.writeProtocol==='mc13-v3'&&mcSnapshot.grid[0].some(h=>['keywords','keywords -hidden','keywords - hidden','ключови думи'].includes(normDict(h)));
 let choices=[],selected=null,op='',manual=false;
 const evaluate=()=>{
  if(!manual)put('grade',Entry91.grade(read('result'),read('min'),read('max'),op));
  const bounds=[read('min')||'…',read('max')||'…'].join(' – ');
  if(selected)hint.textContent=[selected.last?'По запис от '+selected.r.day:'По речник',read('kind'),read('mat'),read('unit'),read('source'),read('min')||read('max')?'Граници '+bounds:'Без граници',read('grade')].filter(Boolean).join(' · ')+(selected.d?.[1]?' — '+selected.d[1]:'')
 };
 function clear(){
  label('marker').hidden=false;selected=null;manual=false;op='';variant.value='';variant.required=false;hint.textContent='';
  for(const k of ['mat','kind','unit','min','max','grade','source','doc','note','keywords'])put(k,'');
  input('keywords').defaultValue='';
 }
 function use(c,fromList=false){
  clear();selected=c;label('marker').hidden=fromList;variant.value=String(choices.indexOf(c));
  const {r,d,last}=c;
  put('marker',r.marker);
  for(const k of ['mat','kind','unit','source','min','max'])put(k,r[k]);
  if(!last&&d){const [lo,hi,operator]=Entry91.bounds(d[11]);op=operator;put('min',lo);put('max',hi)}
  if(canKeywords)input('keywords').defaultValue=input('keywords').value=r.keywords||'';
  more.open=false;evaluate();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   hint.animate?.([{backgroundColor:'#c6ecdf',opacity:.65},{backgroundColor:'#edf6fb',opacity:1}],{duration:480})
 }
 function rebuild(){
  const word=norm(filter.value);
  choices=all.filter(c=>!word||[...c.terms].some(t=>norm(t)===word));
  variant.replaceChildren(new Option('Избери показател ('+choices.length+')',''));
  for(const last of [true,false]){
   const group=E('optgroup');group.label=last?'От последните записи':'От речника';
   choices.forEach(({r,last:fromHistory},i)=>{
    if(last===fromHistory)group.append(new Option([r.marker,r.mat,r.unit,r.day].filter(Boolean).join(' · '),String(i)))
   });
   if(group.children.length)variant.append(group)
  }
  $('recordMarkers').replaceChildren(...[...new Set(choices.map(c=>c.r.marker))].sort(alpha).map(v=>new Option(v,v)));
  clear();put('marker','');more.open=false;
  if(word&&choices.length===1)use(choices[0],true);
  else if(word){variant.required=true;hint.textContent='Изберете от съвместимите показатели.'}
 }
 function choose(){
  const name=norm(read('marker'));
  if(selected&&norm(selected.r.marker)===name)return;
  clear();if(!name){variant.required=!!filter.value;return}
  let matches=choices.filter(c=>norm(c.r.marker)===name);
  if(!matches.length)matches=choices.filter(c=>c.aliases.some(a=>norm(a)===name));
  const prior=matches.filter(c=>c.last);
  if(prior.length)matches=prior;
  if(matches.length===1){const typed=marker.value;use(matches[0]);marker.value=typed;return}
  variant.required=matches.length>1||!!filter.value;
  hint.textContent=matches.length?'Изберете единица и материал от списъка.':filter.value?'Изберете съвместим показател или изчистете филтъра.':'Нов показател. Попълнете допълнителните данни.';
  more.open=!variant.required
 }
 rebuild();
 on(filter,'change',()=>{put('result','');rebuild()});
 on(variant,'change',()=>{if(!variant.value){put('result','');clear();put('marker','');variant.required=!!filter.value;return}put('result','');use(choices[+variant.value],true);input('result').focus()});
 on(marker,'input',choose);
 on(marker,'change',()=>{choose();if(selected)marker.value=selected.r.marker});
 for(const k of ['unit','mat','kind'])on(input(k),'input',()=>{
  op='';manual=false;for(const field of ['grade','min','max'])put(field,'');
  selected=null;hint.textContent='Проверете границите за новата единица и проба.'
 });
 for(const k of ['min','max'])on(input(k),'input',()=>{op='';manual=false;evaluate()});
 on(input('result'),'input',()=>{manual=false;evaluate()});
 on(input('grade'),'input',()=>manual=true);
}
