(()=>{
 const digest=$('digest97'),sheets=$('sheets97'),find=$('find96');
 const grades={high:'Над норма',low:'Под норма',out:'Извън норма',normal:'В норма',unknown:'Без оценка'};
 const abnormal=r=>['high','low','out'].includes(gradeClass(r));
 const id=r=>JSON.stringify([r.doc,r.source]);
 const reading=r=>[r.result,r.unit].filter(Boolean).join(' ');
 const bounds=r=>r.min&&r.max?r.min+' – '+r.max:r.min?'MIN '+r.min:r.max?'MAX '+r.max:'—';
 const prevKey=r=>JSON.stringify([r.marker,r.mat,r.unit,r.kind]);
 function row(body,r,series){
  const tr=body.insertRow(),grade=gradeClass(r);
  const cell=(label,text)=>{const td=tr.insertCell();td.dataset.label=label;td.textContent=text;return td};
  const link=E('button',r.marker);link.onclick=()=>reports74.history([r]);link.title='Отвори картон на показателя';
  const label=cell('Показател','');label.append(link);if(r.mat)label.append(E('small',r.mat));
  const result=cell('Резултат',reading(r));printResult95(result,r);
  const assessment=cell('Оценка',grades[grade]);if(abnormal(r))assessment.className='out97';
  cell('Граници',bounds(r));
  const previous=series.find(x=>dateKey(x.day)<dateKey(r.day));
  const before=cell('Предишен',previous?reading(previous):'—');
  if(previous)before.append(E('small',previous.day));
  const diff=num(r.result)-num(previous?.result);
  cell('Разлика',Number.isFinite(diff)?(diff>0?'+':'')+diff.toLocaleString('bg-BG',{maximumFractionDigits:6}):'—');
  const chart=cell('Динамика','');
  const eligible=series.filter(x=>dateKey(x.day)<=dateKey(r.day)&&Number.isFinite(num(x.result)));
  const samples=eligible;
  if(samples.length>1){
   const b=E('button');b.setAttribute('aria-label','Динамика · '+r.marker);b.onclick=link.onclick;
   b.append(reports74.spark({rows:samples.map(r=>({r}))}));chart.append(b)
  }else chart.textContent='—';
 }
 function draw(){
  if(view!=='overview')return;
  digest.replaceChildren();sheets.replaceChildren();
  const search=!!find.value.trim();
  const all=allRows92.filter(r=>mcDateText(r.day)).sort(newestFirst);
  const matching=search?data.filter(r=>mcDateText(r.day)).sort(newestFirst):all;
  if(!matching.length){
   const msg=$('status').textContent;
   digest.append(E('p',allRows92.length?(search?'Няма съвпадения с точна дата.':'Няма резултати с точна дата.'):mcSnapshot?'Няма лабораторни резултати.':/Грешка|Няма връзка|не отговори|не беше/.test(msg)?msg:'Зареждане на лабораторните резултати…'));return
  }
  const day=matching[0].day;
  const rows=matching.filter(r=>r.day===day),docs=new Map(),history=new Map();
  for(const r of rows){const key=id(r);if(!docs.has(key))docs.set(key,[]);docs.get(key).push(r)}
  for(const r of all){const k=prevKey(r);if(!history.has(k))history.set(k,[]);history.get(k).push(r)}
  const heading=E('div'),title=E('h2',(search?'Последни съвпадения':'Лабораторни резултати')+' · '+day);
  const titleRow=E('div');titleRow.className='overview-extrema-heading';titleRow.append(title);
  heading.append(titleRow);
  if(!mcSnapshot)heading.append(E('small','Локално копие · '+$('stamp96').textContent.replace('Локално копие · ','')));
  if(search)heading.append(E('small','Общо съвпадения за всички включени дати: '+matching.length));
  const stats=E('div');stats.className='stats97';
  const normal=rows.filter(r=>gradeClass(r)==='normal').length,out=rows.filter(abnormal).length;
  for(const [name,n] of [['Резултати',rows.length],['Извън норма',out],['В норма',normal],['Без оценка',rows.length-out-normal]]){
   const item=E('div');item.append(E('strong',n),E('span',name));if(name==='Извън норма'&&n)item.className='out97';stats.append(item)
  }
  digest.append(heading,stats);window.drawMedicalPresets?.(digest,matching);
  for(const group of docs.values()){
   const first=group[0],block=E('article'),table=E('table'),h=table.createTHead().insertRow(),body=table.createTBody();
   block.append(E('h3',[first.source||'Лабораторен лист',first.doc?'№ '+first.doc:'Без номер на документ'].join(' · ')));
   for(const text of ['Показател','Резултат','Оценка','Граници','Предишен','Разлика','Динамика'])h.append(E('th',text));
   group.sort((a,b)=>Number(abnormal(b))-Number(abnormal(a))||alpha(a.marker,b.marker));
   for(const r of group)row(body,r,history.get(prevKey(r)));
   block.append(table);sheets.append(block)
  }
 }
 window.draw97=draw;
 new MutationObserver(()=>{if(!allRows92.length)draw()}).observe($('status'),{childList:true});
 draw()
})();
