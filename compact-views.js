'use strict';
(()=>{
const $=id=>document.getElementById(id), kind=document.body.dataset.view;
const labCache='md-dos-labs-source-check-v2', imageCache='mcase-imaging-cache-v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let archive, rows=[], imageGrid=[], supplementGrid=[];
const status=t=>{$('study-status').textContent=t};
const stamp=t=>Number.isFinite(t)?' · '+new Date(t).toLocaleString('bg-BG'):'';
function options(id,values){const e=$(id),previous=e.value;e.replaceChildren(new Option('Всички',''),...Array.from(new Set(values.filter(Boolean))).sort((a,b)=>(id==='simple-marker'?values.filter(x=>x===b).length-values.filter(x=>x===a).length:0)||a.localeCompare(b,'bg')).map(v=>new Option(v,v)));if([...e.options].some(o=>o.value===previous))e.value=previous}
function useLabs(grid,label){const next=groupRows(normalize(grid));if(!next.length)throw Error('No records');rows=next;options('simple-report',rows.flatMap(r=>metadataTokens(r,'combination')));options('simple-marker',rows.map(r=>String(r[2])));options('simple-material',rows.map(r=>String(r[1])));status(label+' · '+rows.length+' записа');renderLabs()}
function grade(r){let k=labReference(r);return '<span class="study-grade grade-'+k+'">'+esc(refPresentation[k].short)+'</span>'}
function miniChart(points){
 const values=points.filter(r=>Number.isFinite(r[3])&&/^\d{4}-\d{2}-\d{2}$/.test(r[0])&&Number.isFinite(Date.parse(r[0])));
 if(!values.length)return '';
 const lo=Math.min(...values.map(r=>r[3])),hi=Math.max(...values.map(r=>r[3])),a=Date.parse(values[0][0]),b=Date.parse(values.at(-1)[0]);
 if(values.length===1||a===b)return '';
 const x=r=>34+306*(Date.parse(r[0])-a)/(b-a),y=r=>9+69*(hi===lo?.5:(hi-r[3])/(hi-lo));
 const pts=values.map(r=>x(r).toFixed(1)+','+y(r).toFixed(1)).join(' ');
 return '<svg class="study-chart" viewBox="0 0 360 100" role="img" aria-label="Динамика по дата"><line x1="34" y1="78" x2="340" y2="78" stroke="#c8dce8"/><polyline points="'+pts+'" fill="none" stroke="#367d9b" stroke-width="1.8"/>'+values.map(r=>'<circle cx="'+x(r).toFixed(1)+'" cy="'+y(r).toFixed(1)+'" r="2.8" fill="'+(labReference(r)==='deviation'?'#a92c47':'#367d9b')+'"><title>'+esc(date(r[0])+' · '+num(r[3])+' '+r[4])+'</title></circle>').join('')+'<text x="34" y="95">'+esc(date(values[0][0]))+'</text><text x="340" y="95" text-anchor="end">'+esc(date(values.at(-1)[0]))+'</text></svg>';
}
function resultTable(points,notes){
 return '<table class="study-result-table"><thead><tr><th>Дата</th><th>Резултат</th><th>Оценка</th></tr></thead><tbody>'+points.map(r=>'<tr'+(labReference(r)==='deviation'?' class="study-deviation-row"':'')+'><td>'+esc(date(r[0]))+'</td><td><strong>'+esc(num(r[3]))+'</strong>'+(notes&&r[7]?'<small>'+esc(r[7])+'</small>':'')+'</td><td>'+grade(r)+'</td></tr>').join('')+'</tbody></table>'
}
function renderLabs(){
 const report=$('simple-report').value,marker=$('simple-marker').value,material=$('simple-material').value,g=new Set([...$('simple-grade').querySelectorAll('input:checked')].map(input=>input.value)),from=$('simple-from').value,to=$('simple-to').value,mode=$('simple-mode').value,notes=$('simple-note').checked;
 const candidates=rows.filter(r=>(!report||metadataTokens(r,'combination').includes(report))&&(!marker||r[2]===marker)&&(!material||r[1]===material)&&(!from||r[0]>=from)&&(!to||r[0]<=to));
 const filtered=$('simple-latest-grade').checked?gradeByLatest(candidates,g):candidates.filter(r=>!g.size||g.has(labReference(r)));
 const groups=new Map();for(const r of filtered){const key=JSON.stringify([r[1],r[2],r[4]]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 const sorted=[...groups.values()].sort(byMarker);
 $('study-summary').textContent=sorted.length+' показателя · '+filtered.length+' записа';
 $('study-output').className='study-grid '+(mode==='records'?'study-records':'');
 $('study-output').innerHTML=sorted.map(points=>{
 points.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));const last=points.at(-1),chart=miniChart(points),heading=[last[2],last[4]].filter(Boolean).join(' · '),one=points.length===1;
 return '<article class="study-card'+(labReference(last)==='deviation'?' study-deviation-card':'')+'"><h2>'+esc(heading)+'</h2>'+(last[1]!=='Кръв'?'<p class="study-material">'+esc(last[1])+'</p>':'')+(mode!=='records'&&chart?'<details class="study-graph" open><summary>Графика</summary>'+chart+'</details>':'')+(mode==='charts'&&!one&&chart?'<p class="study-last"><time>'+esc(date(last[0]))+'</time> <strong>'+esc(num(last[3]))+'</strong> '+grade(last)+'</p>':resultTable(points,notes))+'</article>';
 }).join('')||'<p>Няма резултати за избраните филтри.</p>';
}
function renderImages(){
 if(!imageGrid.length)return;
 const query=$('imaging-search').value.trim().toLocaleLowerCase('bg');
 let total=0;
 function renderGrid(grid){
 if(!grid.length)return '';
 const [head,...records]=grid;
 const norm=x=>String(x??'').trim().toLowerCase(), idx=(pattern)=>head.findIndex(h=>pattern.test(norm(h)));
 const iDate=idx(/дата|период/),iTest=idx(/изследване|метод/),iFinding=idx(/находка|описание|резултат|заключение/),iSize=idx(/дълга ос|размер/),iSource=idx(/източник/);
 const filtered=records.filter(r=>!query||r.map(v=>String(v??'')).join(' ').toLocaleLowerCase('bg').includes(query));
 total+=filtered.length;
 const val=(r,i)=>i<0?'':String(r[i]??'');
 return filtered.map(r=>{
 const extra=head.map((h,i)=>[h,i]).filter(([h,i])=>![iDate,iTest,iFinding,iSize,iSource].includes(i)&&val(r,i)).map(([h,i])=>'<small>'+esc(h)+': '+esc(val(r,i))+'</small>').join('');
 return '<article class="imaging-card"><h3>'+esc(val(r,iDate))+' · '+esc(val(r,iTest))+'</h3><p>'+esc(val(r,iFinding))+'</p>'+((val(r,iSize)&&val(r,iSize)!=='—')?'<p><strong>Размер:</strong> '+esc(val(r,iSize))+'</p>':'')+(val(r,iSource)?'<small class="imaging-source">'+esc(val(r,iSource))+'</small>':'')+extra+'</article>';
 }).join('');
 }
 const main=renderGrid(imageGrid),supplement=renderGrid(supplementGrid);
 $('study-summary').textContent=total+' изследвания';
 $('imaging').innerHTML='<h2>Образни находки</h2>'+main+(supplement?'<h2>Допълнение от епикризата · Токуда</h2>'+supplement:'')+(!total?'<p>Няма съвпадащи изследвания.</p>':'');
}
function useImaging(grid,label){if(!Array.isArray(grid?.[0])||grid.length<2)throw Error('Invalid imaging grid');
 const old=archive?.['Образни изследвания']||[],[head,...rs]=grid;
 // Keep supplemental documented records from the embedded archive, as before.
 const sameHead=old[0]&&head.map(String).join('|')===old[0].map(String).join('|');
 const existing=new Set(rs.map(r=>r.map(v=>String(v??'').trim()).join('|')));
 const extra=old.slice(1).filter(r=>String(r.at(-1)).includes('ИЗ № 45712')&&!existing.has(r.map(v=>String(v??'').trim()).join('|')));
 if(sameHead){imageGrid=[head,...rs,...extra];supplementGrid=[];}
 else{imageGrid=grid;supplementGrid=extra.length?[old[0],...extra]:[];}
 status(label+' · '+(imageGrid.length-1+Math.max(0,supplementGrid.length-1))+' записа');renderImages()
}
async function load(){
 try{const response=await fetch('izsledvania.html',{credentials:'same-origin'});if(!response.ok)throw Error('Archive unavailable');const doc=new DOMParser().parseFromString(await response.text(),'text/html');archive=JSON.parse(doc.getElementById('data').textContent)}catch{}
 const cached=read(kind==='labs'?labCache:imageCache);
 try{if(cached?.grid){if(kind==='labs')useLabs(cached.grid,'Последно обновени данни'+stamp(cached.time));else useImaging(cached.grid,'Последно обновени данни'+stamp(cached.time));return}}catch{}
 try{if(kind==='labs')useLabs(archive['Резултати'],'Вграден лабораторен архив');else useImaging(archive['Образни изследвания'],'Вграден архив на образните изследвания')}catch{status('Данните не са достъпни. Опитайте „Обнови данните“.')}
}
async function refresh(){
 const btn=$('study-refresh');btn.disabled=true;status('Обновяване…');
 try{const resp=await fetch(document.body.dataset.endpoint,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});if(!resp.ok)throw Error();const snap=await resp.json(),now=Date.now();
 if(kind==='labs'){if(snap.status!=='OK')throw Error();useLabs(snap.grid,'Обновено от Google Таблици'+stamp(now));save(labCache,{grid:snap.grid,time:now,origin:'Обновено от Google Sheets'});if(snap.imaging?.status==='OK'&&snap.imaging.grid?.length>1)save(imageCache,{grid:snap.imaging.grid,time:now})}
 else{if(snap.imaging?.status!=='OK')throw Error();useImaging(snap.imaging.grid,'Обновено от Google Таблици'+stamp(now));save(imageCache,{grid:snap.imaging.grid,time:now})}
 }catch{status('Неуспешно обновяване. Наличните данни са запазени.')}finally{btn.disabled=false}
}
$('study-print').addEventListener('click',()=>window.print());$('study-refresh').addEventListener('click',refresh);
if(kind==='labs'){
 for(const id of ['simple-report','simple-marker','simple-material','simple-grade','simple-from','simple-to','simple-mode','simple-note','simple-latest-grade'])$(id).addEventListener('change',renderLabs);
 $('simple-clear').addEventListener('click',()=>{for(const id of ['simple-report','simple-marker','simple-material','simple-from','simple-to'])$(id).value='';$('simple-grade').querySelectorAll('input').forEach(input=>input.checked=false);$('simple-note').checked=false;$('simple-latest-grade').checked=true;renderLabs()});
}else $('imaging-search').addEventListener('input',renderImages);
let printClosed=[];
window.addEventListener('beforeprint',()=>{printClosed=[...document.querySelectorAll('details.study-graph:not([open])')];printClosed.forEach(e=>e.open=true)});
window.addEventListener('afterprint',()=>{printClosed.forEach(e=>e.open=false);printClosed=[]});
window.addEventListener('storage',e=>{if(e.key===(kind==='labs'?labCache:imageCache))load()});
load();
})();
