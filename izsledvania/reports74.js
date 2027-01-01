const reports74=(()=>{
 const by=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const iso=r=>/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(r.day)&&dateKey(r.day)?new Date(dateKey(r.day)).toISOString().slice(0,10):'';
 const fmt=v=>v.toLocaleString('bg-BG',{maximumFractionDigits:4});
 const pctNumber=v=>v.toLocaleString('bg-BG',{maximumFractionDigits:2});
 const percent=v=>Math.abs(v)<0.005?'0%':(v>0?'+':'')+pctNumber(v)+'%';
 const signed=v=>(v>0?'+':'')+fmt(v);
 const val=r=>r?r.result:'—';
 const ref=r=>r.min&&r.max?r.min+' – '+r.max:r.min?'мин. '+r.min:r.max?'макс. '+r.max:'Няма граници';
 function deviation(r){
  const n=num(r.result),lo=num(r.min),hi=num(r.max);
  const flag=['low','high','out'].includes(gradeClass(r));
  if(!Number.isFinite(n)||lo>hi)return {out:flag,p:null};
  if(String(r.grade||'').trim()&&gradeClass(r)==='normal'&&(n<lo||n>hi))return {out:false,p:null,conflict:true};
  const bound=n<lo?lo:n>hi?hi:null;
  if(bound===null)return {out:flag,p:null};
  return {out:true,p:bound===0?null:100*(n-bound)/Math.abs(bound),bound};
 }
 const pct=d=>d.p==null?(d.out?'Извън норма':'—'):percent(d.p);
 function collect(rows,range,source,mat,q){
  const groups=new Map();
  for(const r of rows){
   const day=iso(r);
   if(!day||source&&source!==(r.source||'Без източник')||mat&&mat!==r.mat||q&&!matchesSearch(r,q))continue;
   const a=day>=range[0]&&day<=range[1],b=day>=range[2]&&day<=range[3];
   if(!a&&!b)continue;
   const key=JSON.stringify([r.marker,r.unit,r.mat,r.kind]);
   if(!groups.has(key))groups.set(key,{marker:r.marker,unit:r.unit,mat:r.mat,kind:r.kind,rows:[],a:[],b:[]});
   const g=groups.get(key),x={r,d:deviation(r),period:a&&b?'А и Б':a?'А':'Б'};
   g.rows.push(x);if(a)g.a.push(r);if(b)g.b.push(r);
  }
  return [...groups.values()].map(g=>{
   g.rows.sort((x,y)=>newestFirst(x.r,y.r));
   g.left=g.a.sort(newestFirst)[0];g.right=g.b.sort(newestFirst)[0];
   const start=num(g.left?.result),end=num(g.right?.result);
   g.delta=Number.isFinite(start)&&Number.isFinite(end)?end-start:null;
   g.peak=g.rows.filter(x=>x.d.out).sort((x,y)=>(y.d.p===null?-1:Math.abs(y.d.p))-(x.d.p===null?-1:Math.abs(x.d.p)))[0];
   g.rank=g.peak?(g.peak.d.p===null?0:Math.abs(g.peak.d.p)):-1;
   return g;
  });
 }
 let previous,shown=[];
 const ids=['aFrom74','aTo74','bFrom74','bTo74'];
 const contextRows=()=>data.filter(r=>['period','hospital'].every(k=>!by(k+'101').value||r[k]===by(k+'101').value)&&(!by('blood101').dataset.value||r.transfusion===by('blood101').dataset.value));
 const dates=()=>[...new Set(contextRows().map(iso).filter(Boolean))].sort();
 function preset(mode){
  const days=dates();if(!days.length)return;
  const last=days.at(-1),earlier=days.at(-2)||last;
  const shift=n=>new Date(Date.parse(last)-n*86400000).toISOString().slice(0,10);
  let range=[earlier,earlier,last,last];
  if(mode==='month'){
   const months=[...new Set(days.map(x=>x.slice(0,7)))];
   const first=months.at(-2)||months[0];
   range=[days.find(d=>d.startsWith(first)),days.filter(d=>d.startsWith(first)).at(-1),days.find(d=>d.startsWith(months.at(-1))),last];
  }
  if(mode==='weeks')range=[shift(13),shift(7),shift(6),last];
  if(mode==='all'){const middle=days[Math.max(0,Math.ceil(days.length/2)-1)];range=[days[0],middle,days.find(d=>d>middle)||last,last]}
  ids.forEach((id,i)=>by(id).value=range[i]);by('preset74').value=mode;
 }
 function reset(){
  for(const id of ['symptom160','keyword74','source74','mat74','query74','mode74','sort74'])by(id).value='';
  by('period101').value=by('hospital101').value=by('blood101').dataset.value='';window.syncBlood101?.();preset('month');draw();
 }
 function options(id,values,title){
  const node=by(id),val=node.value;
  node.replaceChildren(new Option(title,''),...[...new Set(values.filter(Boolean))].sort(alpha).map(v=>new Option(v,v)));
  node.value=values.includes(val)?val:'';
 }
 function detail(g){
  const full=(g.selectedOnly?g.rows.map(x=>x.r):allRows92.filter(r=>pickKey(r)===pickKey(g.rows[0].r)&&(g.history||r.kind===g.kind))).sort(newestFirst);g={...g,history:true,rows:full.map(r=>({r,d:deviation(r),period:[r.mat,r.kind].filter(Boolean).join(' · ')}))};
  window.profileControls96(full,(filtered,notes,extra,graph)=>{
  const host=by('readings74');host.replaceChildren();
  if(!filtered.length){by('title74').textContent=g.marker;by('summary96').replaceChildren();host.textContent='Няма измервания за този избор.';return}
  by('title74').textContent=[g.marker,g.unit,g.mat,g.kind].filter(Boolean).join(' · ');
  const table=el('table'),head=table.createTHead().insertRow(),body=table.createTBody();
  table.setAttribute('aria-labelledby','title74');
  const selected=new Set(filtered);
  const items=g.rows.filter(x=>selected.has(x.r));
  const hasPct=items.some(x=>Number.isFinite(x.d.p));
  const titles=['Дата','Резултат',...(hasPct?['Отклонение']:[]),'Оценка',...(extra?['Източник','Документ']:[]),...(notes?['Бележка']:[])];
  for(const title of titles){const th=el('th',title);th.scope='col';head.append(th)}
  for(const {r,d} of items){
   const grade=d.conflict?[r.grade,'Оценката и границите в записа се разминават.'].filter(Boolean).join(' · '):r.grade;
   const tr=body.insertRow(),values=[r.day,[r.result,r.unit].filter(Boolean).join(' '),...(hasPct?[Number.isFinite(d.p)?pct(d):'']:[]),grade,...(extra?[r.source,r.doc]:[]),...(notes?[r.note]:[])];
   values.forEach((v,i)=>{
    const td=tr.insertCell();if(i===1)printResult95(td,r);
    if(titles[i]==='Документ'&&/^https:\/\/[^\s]+$/i.test(v)){
     const a=el('a','Отвори');a.href=v;a.target='_blank';a.rel='noopener noreferrer';td.append(a)
    }else td.textContent=titles[i]==='Отклонение'?v:v||'—';
   });
  }
  host.append(table);window.profile96(filtered,ref,pct,graph);host.tabIndex=0;host.scrollTop=0;host.scrollLeft=0;
  },!g.selectedOnly);document.body.append(by('detail74'));by('detail74').showModal();by('detail74').scrollTop=0;
 }
 function spark(g){
  const points=g.rows.map(x=>x.r).reverse().filter(r=>Number.isFinite(num(r.result)));
  if(points.length<2&&!(g.allowSingle&&points.length))return el('small',points.length?'Един резултат':'Без графика');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 124 40');svg.setAttribute('aria-hidden','true');
  const vals=points.map(r=>num(r.result)),times=points.map(r=>dateKey(r.day)),lo=Math.min(...vals),hi=Math.max(...vals);
  const xy=vals.map((v,i)=>[times.at(-1)===times[0]?62:5+114*(times[i]-times[0])/(times.at(-1)-times[0]),hi===lo?20:34-28*(v-lo)/(hi-lo)]);
  function add(tag,attrs){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n)}
  add('polyline',{pathLength:1,points:xy.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#143965','stroke-width':2.2,'stroke-linejoin':'round'});
  xy.forEach(([cx,cy],i)=>{
   const out=deviation(points[i]).out;
   add('circle',{cx,cy,r:out?3.7:3.2,fill:out?'#fff':'#143965',stroke:out?'#143965':'#fff','stroke-width':out?1.9:1.2});
   hint85(svg.lastChild,points[i]);
  });return svg
 }
 function row(g){
  const b=el('button',null,'series74');b.type='button';b.onclick=()=>detail(g);
  const item=(text,sub,cls='')=>{const cell=el('span',null,cls);cell.append(el('strong',text),el('small',sub));b.append(cell);return cell};
  item(g.marker,[g.unit,g.mat,g.kind,recordCount(g.rows.length)].filter(Boolean).join(' · '),'name74');
  if(by('trend83').checked)b.append(spark(g));
  for(const [letter,r] of [['А',g.left],['Б',g.right]]){const cell=item(val(r),[letter,r?.day||'Няма запис',visible('note')?r?.note:''].filter(Boolean).join(' · '));if(r){hint85(cell,r);cell.dataset.grade=gradeClass(r)}}
  item(g.delta===null?'—':signed(g.delta),g.delta===null?'':g.unit,'diff74');
  const x=g.peak;
  item(x?pct(x.d):'—',x?[x.r.day,x.r.source||'Без източник',x.r.doc].filter(Boolean).join(' · '):g.rows.some(v=>v.d.conflict)?'Провери границите':'Виж пробите',x?'peak74 out74':'peak74');
  return b
 }
 function draw(){
  const symptom=MCaseSymptoms.presets[by('symptom160').value];
  const explain=rows=>MCaseSymptoms.describe(by('symInfo160'),symptom,rows);
  explain();
  const table=by('series74'),msg=by('notice74'),range=ids.map(id=>by(id).value);
  by('out74').setAttribute('aria-pressed',String(by('mode74').value==='out'));
  const activeFilters=['source74','mat74','mode74'].filter(id=>by(id).value&&by(id).value!=='out').map(id=>by(id).selectedOptions[0]?.text);
  by('more74').querySelector('summary').textContent=['Още филтри',...activeFilters].join(' · ');
  shown=[];table.replaceChildren();by('totals74').replaceChildren();by('export74').disabled=true;
  msg.textContent='';
  if(!data.length){if(allRows92.length)msg.textContent='Няма налични резултати за този избор.';return}
  if(!contextRows().length){msg.textContent='Няма записи за тази комбинация от филтри.';return}
  if(!dates().length){msg.textContent='Няма записи с точна дата за сравнение.';return}
  if(range.some(x=>!x)||range[0]>range[1]||range[2]>range[3]){msg.textContent='Изберете начална и крайна дата в правилен ред за двата периода.';return}
  const missing=contextRows().filter(r=>!iso(r)).length;
  msg.textContent=[range[0]<=range[3]&&range[2]>=range[1]?'Периодите се застъпват. Общите записи участват и в двата периода.':'',missing?recordCount(missing)+' без точна дата са извън справката.':''].filter(Boolean).join(' ');
  const mode=by('mode74').value,order=by('sort74').value;
  shown=collect(contextRows().filter(r=>!symptom||symptom.groups.some(g=>MCaseSymptoms.matches(r,g))).filter(r=>!by('keyword74').value||keywordIndex.get(r)?.has(by('keyword74').value)),range,by('source74').value,by('mat74').value,by('query74').value.trim()).filter(g=>mode==='out'?g.peak:mode==='paired'?g.left&&g.right:mode==='up'?g.delta>0:mode==='down'?g.delta<0:true);
  const score=g=>order==='delta'?(g.delta===null?-1:Math.abs(g.delta)):order==='name'?0:g.rank;
  shown.sort((a,b)=>score(b)-score(a)||alpha(a.marker,b.marker));
  const entries=shown.flatMap(g=>g.rows);
  explain(entries.map(x=>x.r));
  const summary=[[shown.length,'Показатели'],[entries.length,'Записи'],[shown.filter(g=>g.peak).length,'С отклонение'],[shown.filter(g=>g.left&&g.right).length,'В двата периода']];
  for(const [n,title] of summary){const cell=el('div');cell.append(el('strong',n),el('span',title));by('totals74').append(cell)}
  if(!shown.length){table.append(el('p','Няма резултати за този избор. Променете периода или филтрите.'));return}
  by('export74').disabled=false;
  const head=el('div',null,'head74');for(const t of ['Показател','Динамика','Период А','Период Б','Разлика (Б − А)','Най-голямо отклонение'])if(t!=='Динамика'||by('trend83').checked)head.append(el('span',t));
  table.append(head,...shown.map(row))
 }
 function init(){
  by('trend83').onchange=()=>draw();
  if(previous!==data){
   for(const k of ['period','hospital']){
    options(k+'101',allRows92.map(r=>r[k]),contextFields[k]+' · Всички');
    by(k+'101').disabled=by(k).disabled
   }
   window.syncBlood101?.();
   options('source74',data.map(r=>r.source||'Без източник'),'Всички източници');
   options('mat74',data.map(r=>r.mat),'Всички материали');
   if(!previous?.length)preset('month');else if(by('preset74').value!=='custom')preset(by('preset74').value);previous=data;
  }
  draw()
 }
 function bind(){
  MCaseSymptoms.presets.forEach((p,i)=>by('symptom160').append(new Option(p.name,String(i))));
  const bar=document.querySelector('.module-bar');
  const syncBar=()=>document.documentElement.style.setProperty('--report-bar',(by('dock101')||bar).offsetHeight+'px');
  syncBar();
  if(window.ResizeObserver)new ResizeObserver(syncBar).observe(bar);
  else window.addEventListener('resize',syncBar);
  ids.forEach(id=>by(id).onchange=()=>{by('preset74').value='custom';draw()});
  by('preset74').onchange=e=>{if(e.target.value!=='custom')preset(e.target.value);draw()};
  for(const id of ['symptom160','keyword74','source74','mat74','mode74','sort74'])by(id).onchange=draw;
  const contextChange=()=>{const mode=by('preset74').value;if(mode!=='custom')preset(mode);draw()};
  for(const id of ['period101','hospital101','blood101'])by(id).onchange=contextChange;
  by('query74').oninput=draw;
  by('out74').onclick=()=>{by('mode74').value=by('mode74').value==='out'?'':'out';draw()};
  by('export74').onclick=()=>{
   const out=[['Период','Показател','Материал','Вид','Единица','Последен А','Последен Б','Разлика','Дата','Резултат','MIN','MAX','Отклонение %','Оценка','Източник','Документ',...(visible('note')?['Бележка']:[]),'От А','До А','От Б','До Б']];
   for(const g of shown)for(const {period,r,d} of g.rows)out.push([period,r.marker,r.mat,r.kind,r.unit,g.left?.result,g.right?.result,g.delta===null?'':fmt(g.delta),r.day,r.result,r.min,r.max,d.p===null?'':pctNumber(d.p),r.grade,r.source,r.doc,...(visible('note')?[r.note]:[]),...ids.map(id=>by(id).value)]);
   saveTSV96(out,'MCase-periods');
  }
 }
 function history(rows,selectedOnly=false){
  const first=rows[0];detail({...first,history:true,selectedOnly,rows:[...rows].sort(newestFirst).map(r=>({r,d:deviation(r),period:r.mat||r.kind||'Резултат'}))});
 }
 return {init,reset,bind,collect,deviation,history,spark}
})();
