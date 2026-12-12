'use strict';
(() => {
 const q=id=>document.getElementById(id), el=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const exams=[
 {label:'02.07.2026 · КТ',size:'18 cm',cm:18,necrosis:'Няма оригинален доклад',pleura:'—',suv:'—',response:'Сравнителна база'},
 {label:'04.09.2026 · PET/CT',size:'—',cm:null,necrosis:'Централна некроза; активна периферия според обобщението',pleura:'—',suv:'17,3',response:'Частичен смесен метаболитен отговор по обобщението'},
 {label:'21.09.2026 · ЯМР',size:'13 × 10 cm',cm:13,necrosis:'Ненатрупващи контраст участъци',pleura:'Малък вляво',suv:'—',response:'Анатомична регресия'},
 {label:'22.09.2026 · КТ',size:'12 mm в текста / 12 cm по анамнеза',cm:12,uncertain:true,necrosis:'Некроза и калцификати',pleura:'Няма в общия плеврален раздел',suv:'—',response:'Намаляване спрямо 02.07 според доклада'}
 ];
 const before=q('turkey-before'),after=q('turkey-after');
 for(const s of [before,after]) exams.forEach((e,i)=>{let o=el('option',e.label);o.value=i;s.append(o)});
 after.value='2';
 function compare(){const a=exams[before.value],b=exams[after.value],body=q('turkey-compare').tBodies[0];body.replaceChildren();for(const [k,label] of [['size','Размер'],['necrosis','Некроза'],['pleura','Плеврален излив'],['suv','SUVmax'],['response','Отговор']]){const row=el('tr');row.append(el('th',label),el('td',a[k]),el('td',b[k]));body.append(row);}}
 before.addEventListener('change',compare);after.addEventListener('change',compare);compare();
 const bars=el('div');bars.className='turkey-bars';
 exams.forEach(ex=>{const line=el('div'),track=el('div'),fill=el('span');track.className='turkey-bar-track';fill.className='turkey-bar-fill'+(ex.uncertain?' uncertain':'');fill.style.width=ex.cm==null?'0%':(ex.cm/20*100)+'%';track.append(fill);line.append(el('span',ex.label.replace('.2026','')),track,el('strong',ex.cm==null?'—':ex.cm+' cm'+(ex.uncertain?'*':'')));bars.append(line);});
 const heading=el('h3','Размер по изследвания');q('otgovor').insertBefore(heading,q('otgovor').querySelector('.turkey-compare-controls').previousElementSibling);heading.after(bars);
 const warning=el('p','* 12 cm е уточнение от пациента/семейството; в текста е 12 mm. За PET/CT няма потвърден съпоставим размер. Различни методики.');warning.className='turkey-note';bars.after(warning);
 const norm=x=>String(x??'').trim().toLowerCase(), iso=x=>{let s=String(x??'').trim(),m=s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):(/^\d{4}-\d\d-\d\d/.test(s)?s.slice(0,10):'');};
 const display=d=>d.split('-').reverse().join('.');
 const isTurkey=x=>/koç|koc|турция|istanbul|истанбул/.test(norm(x));
 const baseline=JSON.parse(q('turkey-baseline-data').textContent);
 function renderLabs(grid){
  const [header,...all]=grid; const key=(...names)=>header.findIndex(x=>names.includes(norm(x)));
  const date=key('дата'),marker=key('показател'),value=key('резултат'),unit=key('единица'),source=key('източник'),location=key('локация');
  if([date,marker,value,unit].includes(-1))return false;
  const rows=all.filter(r=>{const d=iso(r[date]);return d>='2026-03-01'&&d<='2026-09-30'&&(isTurkey(r[source])||isTurkey(r[location]));}).sort((a,b)=>iso(a[date]).localeCompare(iso(b[date])));
  if(!rows.length)return false;
  const t=el('table'),thead=el('thead'),tr=el('tr'),tbody=el('tbody');const visible=header.map((h,i)=>({h,i})).filter(({h})=>norm(h)&&norm(h)!=='вид');visible.forEach(({h})=>tr.append(el('th',h)));thead.append(tr);t.append(thead,tbody);
  rows.forEach(r=>{const tr=el('tr');visible.forEach(({i})=>tr.append(el('td',i===date?display(iso(r[i])):r[i]??'')));tbody.append(tr);});q('turkey-lab-data').replaceChildren(t);
  const target=q('turkey-trends');target.replaceChildren();
  const ns='http://www.w3.org/2000/svg';const svgEl=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  for(const name of ['Хемоглобин','Тромбоцити','CRP','Креатинин','Урея','eGFR','Калий','Левкоцити']){
   const groups=new Map();
   rows.filter(r=>norm(r[marker])===norm(name)).forEach(r=>{const key=String(r[unit]||'');if(!groups.has(key))groups.set(key,[]);const str=String(r[value]??'').trim(),v=Number(str.replace(',','.'));if(str&&Number.isFinite(v))groups.get(key).push([iso(r[date]),v]);});
   for(const [u,pts] of groups){if(new Set(pts.map(x=>x[0])).size<2)continue;const card=el('article');card.className='turkey-trend';card.append(el('h3',name+' · '+u));const svg=svgEl('svg',{viewBox:'0 0 280 120',role:'img','aria-label':name+' по дати'}); const vals=pts.map(p=>p[1]), min=Math.min(...vals),max=Math.max(...vals),x=d=>32+(Date.parse(d)-Date.parse(pts[0][0]))/(Date.parse(pts.at(-1)[0])-Date.parse(pts[0][0])||1)*230,y=v=>88-(v-min)/(max-min||1)*65;
    svg.append(svgEl('path',{d:'M32 12V88H262',stroke:'#c6dce7',fill:'none'}));const line=svgEl('polyline',{points:pts.map(p=>x(p[0])+','+y(p[1])).join(' '),fill:'none',stroke:'#267d96','stroke-width':2});svg.append(line);
    for(const [d,v] of pts){const dot=svgEl('circle',{cx:x(d),cy:y(v),r:3.5,fill:'#176f8b'});const title=svgEl('title');title.textContent=display(d)+' · '+v+' '+u;dot.append(title);svg.append(dot);}
    for(const [tx,ty,txt] of [[1,15,max],[1,88,min],[32,110,display(pts[0][0]).slice(0,5)],[230,110,display(pts.at(-1)[0]).slice(0,5)]]){const label=svgEl('text',{x:tx,y:ty,'font-size':10,fill:'#315675'});label.textContent=txt;svg.append(label);}
    card.append(svg,el('small',pts.length+' измервания · '+min+' – '+max+' '+u));target.append(card);
   }
  }
  if(target.childElementCount)q('turkey-labs').querySelector('.turkey-lab-grid').hidden=true;
  return true;
 }
 function timeline(snapshot){
  const target=q('turkey-sheet-timeline');target.replaceChildren();const gathered=[];
  for(const sheet of [snapshot.timeline,snapshot.imaging]){
   if(sheet?.status!=='OK'||!Array.isArray(sheet.grid)||sheet.grid.length<2)continue;
   const [head,...rows]=sheet.grid;const idx=head.findIndex(h=>norm(h)==='дата');if(idx<0)continue;
   for(const row of rows){const d=iso(row[idx]);if(d<'2026-03-01'||d>'2026-09-30')continue; if(!row.some(isTurkey)&&sheet!==snapshot.timeline)continue;const text=row.filter((v,i)=>i!==idx&&String(v??'').trim()).join(' · ');if(text)gathered.push([d,text]);}
  }
  if(Array.isArray(snapshot.grid)&&snapshot.grid.length>1){
   const [headers,...rows]=snapshot.grid, idx=headers.findIndex(h=>norm(h)==='дата'),src=headers.findIndex(h=>norm(h)==='източник'),loc=headers.findIndex(h=>norm(h)==='локация');
   const counts=new Map();
   if(idx>=0)for(const row of rows){const d=iso(row[idx]);if(d>='2026-03-01'&&d<='2026-09-30'&&(isTurkey(row[src])||isTurkey(row[loc])))counts.set(d,(counts.get(d)||0)+1);}
   for(const [d,n] of counts)gathered.push([d,'Лабораторни изследвания · '+n+' записа от Google Таблици']);
  }
  gathered.sort((a,b)=>a[0].localeCompare(b[0]));let month='';
  for(const [d,text] of gathered){if(d.slice(0,7)!==month){month=d.slice(0,7);const h=el('h3',new Intl.DateTimeFormat('bg',{month:'long',year:'numeric'}).format(new Date(d+'T12:00:00')));h.className='turkey-month';target.append(h);}const card=el('article');card.className='turkey-event';card.append(el('time',display(d)),el('p',text));target.append(card);}
  q('turkey-sheet-status').textContent=gathered.length?'Обновени '+gathered.length+' групирани събития и лабораторни дати от Google Таблици.':'Няма наличен регистър с турски събития в този отговор. Основната хронология е запазена.';
 }
 renderLabs(baseline);
 const refresh=q('turkey-refresh');
 async function sync(){refresh.disabled=true;q('turkey-lab-status').textContent='Зареждане…';try{const r=await fetch(refresh.dataset.endpoint,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error();const data=await r.json();const updated=Array.isArray(data.grid)&&renderLabs(data.grid);timeline(data);q('turkey-lab-status').textContent=updated?'Лабораторните записи са обновени.':'Наличните лабораторни записи са запазени.';}catch{q('turkey-lab-status').textContent='Google Таблици е недостъпен. Показани са наличните записи.';q('turkey-sheet-status').textContent='Няма връзка с Google Таблици. Основната хронология е запазена.';}finally{refresh.disabled=false;}}
 refresh.addEventListener('click',sync);sync();
})();
