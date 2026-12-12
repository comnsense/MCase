'use strict';
(()=>{
 // Reuse the canonical laboratory data / most recently synchronized grid already
 // stored by izsledvania.html. No measurements are hardcoded or sent elsewhere.
 const origin=document.getElementById('stabilization-lab-origin'),target=document.getElementById('stabilization-labs');
 const fields=[['Хемоглобин',/^(хемоглобин|hb|hgb)$/i],['CRP',/^(crp|с-реактивен протеин)$/i],['Албумин',/^албумин$/i],['Креатинин',/^креатинин$/i],['Калий',/^(калий|k\+?)$/i],['Урея',/^урея$/i]];
 function dateISO(value){
  return String(value??'').trim().replace(/^(\d{4}-\d{2}-\d{2})T.+$/,'$1').replace(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/,(_,d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'));
 }
 function renderGrid(grid,sourceLabel){
  if(!Array.isArray(grid)||!Array.isArray(grid[0]))throw Error('Invalid grid');
  const head=grid[0].map(x=>String(x??'').trim().toLowerCase()),find=k=>head.indexOf(k);
  const date=find('дата'),marker=find('показател'),result=find('резултат'),unit=find('единица'),source=find('източник'),note=find('бележка');
  if([date,marker,result].some(i=>i<0))throw Error('Invalid columns');
  const rows=grid.slice(1).filter(row=>Array.isArray(row)&&/^\d{4}-\d{2}-\d{2}$/.test(dateISO(row[date]))&&String(row[result]??'').trim()!=='');
  origin.textContent=sourceLabel;
  target.replaceChildren();
  for(const [label,regex] of fields){
   const matches=rows.filter(row=>regex.test(String(row[marker]??'').trim())).sort((a,b)=>dateISO(b[date]).localeCompare(dateISO(a[date])));
   const card=document.createElement('article');const heading=document.createElement('h3');heading.textContent=label;card.append(heading);
   if(!matches.length){const p=document.createElement('p');p.textContent='Няма наличен запис';card.append(p)}
   else{
    const latest=dateISO(matches[0][date]),seen=new Set();
    for(const row of matches.filter(r=>dateISO(r[date])===latest)){
     const text=[String(row[result]??''),unit>=0?row[unit]:''].filter(Boolean).join(' ');
     const provenance=[latest.split('-').reverse().join('.'),source>=0?row[source]:'',note>=0?row[note]:''].filter(Boolean).join(' · ');
     const key=text+'|'+provenance;if(seen.has(key))continue;seen.add(key);
     const val=document.createElement('p');val.className='stabilization-lab-value';val.textContent=text;
     const small=document.createElement('small');small.textContent=provenance;
     card.append(val,small);
    }
   }
   target.append(card);
  }
 }
 async function loadLabs(){
  try{
   const cached=JSON.parse(localStorage.getItem('md-dos-labs-source-check-v2')||'null');
   if(cached?.grid){renderGrid(cached.grid,'Последна локална синхронизация от лабораторната страница'+(Number.isFinite(cached.time)?' · '+new Date(cached.time).toLocaleString('bg-BG'):''));return}
  }catch{}
  try{
   const response=await fetch('izsledvania.html',{credentials:'same-origin'});if(!response.ok)throw Error('Source unavailable');
   const doc=new DOMParser().parseFromString(await response.text(),'text/html');
   const db=JSON.parse(doc.getElementById('data').textContent);
   renderGrid(db['Резултати'],'Вграден лабораторен архив (наличните записани данни).');
  }catch{origin.textContent='Не може да се зареди лабораторната база автоматично. Отворете лабораторната страница; не се показват предположени стойности.'}
 }
 const panel=document.getElementById('stabilization-lab-context');
 panel.addEventListener('toggle',()=>{if(panel.open)loadLabs()});
 window.addEventListener('storage',e=>{if(e.key==='md-dos-labs-source-check-v2'&&panel.open)loadLabs()});
 if(panel.open)loadLabs();
})();

// The historical 02–04 December comparison reuses the canonical embedded archive.
// It is deliberately historical and does not change the transport confirmation state.
(async()=>{
 const cards=document.getElementById('tokuda-history-cards'),target=document.getElementById('tokuda-history-table');
 if(!cards||!target)return;
 const source='Токуда 02–05.12 · предоставен отказ от епикриза 05.12';
 const markers=['Креатинин','eGFR','Урея','Калий','Натрий','Хемоглобин','CRP','Албумин','Левкоцити'];
 const fmt=v=>v===undefined||v===null||v===''?'—':typeof v==='number'?v.toLocaleString('bg-BG',{maximumFractionDigits:3}):String(v);
 const date='2026-12-02',date2='2026-12-04';
 try{
  const res=await fetch('izsledvania.html',{credentials:'same-origin'});
  if(!res.ok)throw Error('Archive unavailable');
  const parsed=new DOMParser().parseFromString(await res.text(),'text/html');
  const grid=JSON.parse(parsed.getElementById('data').textContent)['Резултати'];
  const head=grid[0];const col=k=>head.indexOf(k);
  const iDate=col('Дата'),iMarker=col('Показател'),iVal=col('Резултат'),iUnit=col('Единица'),iRef=col('Референтни стойности'),iSource=col('Източник');
  const record=(marker,day)=>grid.slice(1).find(r=>r[iDate]===day&&r[iMarker]===marker&&(day===date||day===date2?r[iSource]===source:true));
  for(const [marker,day,previous] of [['Хемоглобин',date,'2026-11-29'],['CRP',date,'2026-11-29'],['Креатинин',date2,date],['Албумин',date,'2026-12-01']]){
   const row=record(marker,day),prior=record(marker,previous);
   const art=document.createElement('article'),h=document.createElement('h3'),v=document.createElement('p'),small=document.createElement('small');
   h.textContent=marker+' · '+day.slice(8)+'.'+day.slice(5,7);v.className='stabilization-lab-value';v.textContent=row?fmt(row[iVal])+' '+row[iUnit]:'—';
   small.textContent=marker==='Креатинин'||marker==='Албумин'?(prior?previous.slice(8)+'.'+previous.slice(5,7)+': '+fmt(prior[iVal])+' '+prior[iUnit]:'Няма предходен запис'):(row?'Реф. '+row[iRef]+' '+row[iUnit]:'');
   art.append(h,v,small);cards.append(art);
  }
  const tab=document.createElement('table'),thead=document.createElement('thead'),tr=document.createElement('tr'),tbody=document.createElement('tbody');
  for(const header of ['Показател','02.12','04.12','Референтни стойности']){const th=document.createElement('th');th.textContent=header;tr.append(th)}
  thead.append(tr);
  for(const marker of markers){
   const a=record(marker,date),b=record(marker,date2),r=a||b, row=document.createElement('tr');
   for(const text of [marker,fmt(a?.[iVal]),fmt(b?.[iVal]),r?r[iRef]+' '+r[iUnit]:'—']){const td=document.createElement('td');td.textContent=text;row.append(td)}
   tbody.append(row);
  }
  tab.append(thead,tbody);target.append(tab);
 }catch{target.textContent='Историческият архив не е достъпен автоматично. Отворете лабораторната страница.'}
})();
