if(!location.hash)history.replaceState(null,'',location.pathname+location.search+'#charts');
const SHEETS={laboratory:1147732343,imaging:1488035205,other:427727208};

const $=id=>document.getElementById(id), E=(tag,t)=>{const e=document.createElement(tag);e.textContent=t??'';return e};let data=[],view=['','#charts','#dynamics','#records'].includes(location.hash)?'charts':'records';const contextFields={transfusion:'Кръвопреливане',period:'Период',hospital:'Хоспитализация'};const fields={...contextFields,'day': 'Дата', 'kind': 'Вид', 'mat': 'Материал', 'marker': 'Показател', 'unit': 'Единица', 'result': 'Резултат', 'grade': 'Оценка', 'min': 'MIN', 'max': 'MAX', 'doc': 'Документ', 'source': 'Източник', 'note': 'Бележка'};const filterKeys=[...Object.keys(contextFields),'day','marker','grade','doc','source','note'];const typedFilters=new Set(['note']);let mcSnapshot=null;
// Resolve old rows with Date and Material reversed; preserve the raw Sheets row for editing.
function mcDateText(value){
 const t=String(value??'').trim(), iso=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), bg=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
 if(!iso&&!bg)return '';
 const [y,m,d]=iso?[+iso[1],+iso[2],+iso[3]]:[+bg[3],+bg[2],+bg[1]];
 const dt=new Date(Date.UTC(y,m-1,d));
 return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?[String(d).padStart(2,'0'),String(m).padStart(2,'0'),y].join('.'):'';
}
let mcSwapped=0,allRows92=[];
const cutoff92=$('hideEarly92');
function inScope92(value){
 if(!cutoff92.checked)return true;
 const text=String(value??'').trim();
 const month=text.match(/^(0?[1-9]|1[012])\.(\d{4})$/);
 const day=mcDateText(text);
 if(!day&&!month)return true;
 return dateKey(day||text)>=Date.UTC(2026,9,1);
}
function applyCutoff92(){
 data=cutoff92.checked?allRows92.filter(r=>inScope92(r.day)):allRows92;
 window.filter96?.();refreshKeywords();refreshDays();render();
 if($('lex72').open&&view!=='reports')renderDictionary();
}
cutoff92.onchange=applyCutoff92;

function normalizeMCRow(r){
 const inDate=mcDateText(r.day),inMaterial=mcDateText(r.mat);
 if(!inDate&&inMaterial&&!/[0-9]/.test(r.day)){[r.day,r.mat]=[inMaterial,r.day];mcSwapped++}
 else if(inDate)r.day=inDate;
 const shownUnit=Entry91.countUnit(r.unit);
 if(shownUnit!==r.unit){r.originalUnit=r.unit;r.unit=shownUnit}
 return r;
}
function parse(grid){if(!Array.isArray(grid)||!Array.isArray(grid[0]))throw Error('Празна таблица');let h=grid[0].map(x=>String(x??'').replace(/^\uFEFF/,'').trim().toLowerCase());let ix=(...names)=>names.map(n=>h.indexOf(n)).find(i=>i>=0)??-1;let map={phase:ix('фаза','фаза на диализа','диализна фаза','контекст на пробата'),dialysisId:ix('id на диализа','диализа id','идентификатор на диализна процедура','dialysisid','dialysis session id'),sampleId:ix('проба id','id на проба','sampleid'),time:ix('час','час на пробовземане'),transfusion:ix('кръвопреливане'),period:ix('период'),hospital:ix('хоспитализация'),serial:ix('№','номер','no'),doc:ix('документ','№ резултат','номер на резултат','№ на резултат'),day:ix('дата'),mat:ix('материал'),kind:ix('вид'),marker:ix('показател'),result:ix('резултат'),unit:ix('единица'),grade:ix('оценка'),source:ix('източник'),min:ix('min','референтни стойности min'),max:ix('max','референтни стойности max'),note:ix('бележка'),keywords:ix('keywords','keywords -hidden','keywords - hidden','ключови думи')};if(map.marker<0||map.result<0||map.day<0)throw Error('Липсват заглавия Показател и Резултат');mcSwapped=0;allRows92=grid.slice(1).map((r,i)=>({...Object.fromEntries(Object.entries(map).map(([k,j])=>[k,String(r[j]??'').trim()])),_pos:i+1})).map(normalizeMCRow).filter(r=>r.marker&&r.result&&!(normDict(r.marker)==='показател'&&normDict(r.day)==='дата'));for(const k of Object.keys(contextFields)){
 const el=$(k);
 el.disabled=map[k]<0;
 el.title=el.disabled?'Липсва колона „'+contextFields[k]+'“ в Google Sheets':contextFields[k];
 if(el.disabled)continue;
 for(const r of allRows92){
  const value=r[k];
  r[k]=!value?'Без данни':/^true$/i.test(value)?'Да':/^false$/i.test(value)?'Не':value;
 }
}
data=allRows92;for(const [k,label] of Object.entries(fields)){if(!filterKeys.includes(k)||typedFilters.has(k))continue;let s=$(k),previous=s.value;s.replaceChildren(new Option(label+' · Всички',''),...[...new Set(data.map(r=>r[k]).filter(Boolean))].sort((a,b)=>k==='day'?dateKey(a)-dateKey(b):alpha(a,b)).map(v=>new Option(v,v)));if([...s.options].some(o=>o.value===previous))s.value=previous}applyCutoff92()}
const initialGrade=new URLSearchParams(location.search).get('grade');
let gradeMode=['normal','out'].includes(initialGrade)?initialGrade:'all';
// Preserve the laboratory's explicit assessment. Use numerical limits only when
// the assessment is absent or unrecognized, never invent a reference interval.
function gradeClass(r){
 const g=String(r.grade??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 const v=num(r.result), lo=num(r.min), hi=num(r.max);
 const validBounds=!(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>hi);
 const numeric=()=>{
   if(!Number.isFinite(v)||!validBounds)return 'unknown';
   if(Number.isFinite(lo)&&v<lo)return 'low';
   if(Number.isFinite(hi)&&v>hi)return 'high';
   if(Number.isFinite(lo)&&Number.isFinite(hi))return 'normal';
   return 'unknown';
 };
 if(/^(?:без (?:отклонение|отклонения)|без патологични отклонения|в норма|норма|нормал(?:ен|на|но|ни)|норм\.?|normal|within range|в референтни(?:те)? (?:граници|стойности))$/.test(g))return 'normal';
 if(/пониж|под (?:норм|реф)|нисък|ниска|ниско|ниски|намален|^low$|^l$|↓/.test(g))return 'low';
 if(/завиш|повиш|над (?:норм|реф)|висок|висока|високо|високи|^high$|^h$|↑/.test(g))return 'high';
 if(/извън|отклонение|отклонения|ненорм|абнорм|abnormal|out of range|^патологич|не (?:е )?в норма/.test(g)){
   const n=numeric();return n==='low'||n==='high'?n:'out';
 }
 return numeric();
}
function matchesGrade(r){
 const c=gradeClass(r);
 return gradeMode==='all'||(gradeMode==='normal'?c==='normal':['low','high','out'].includes(c));
}
function syncGradePills(){document.querySelectorAll('#gradePills button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===gradeMode)));}
const alpha=(a,b)=>String(a).localeCompare(String(b),'bg',{numeric:true,sensitivity:'base'});const visible=k=>!['source','note'].includes(k)||$(k==='source'?'showSource':'showNote').checked;const optional=(r,k)=>visible(k)?E('div',r[k]||'—'):document.createDocumentFragment();const pickKey=r=>JSON.stringify([r.marker,r.unit,r.mat]);let picked=null;
function updatePicker(rows){
 const host=$('labChoices');
 const totals=new Map();
 for(const r of rows){const k=pickKey(r);totals.set(k,(totals.get(k)||0)+1)}
 const items=[...totals].map(([k,n])=>[k,JSON.parse(k).filter(Boolean).join(' · ')+' · '+recordCount(n)]).sort((a,b)=>alpha(a[1],b[1]));
 const updateCount=()=>{
  const n=items.filter(([k])=>picked===null||picked.has(k)).length;
  markerHeading.textContent='Показатели · '+(n===items.length?'Всички ('+n+')':n+' от '+items.length);
 };
 updateCount();
 const menu=reportList(items,picked,set=>{picked=set;updateCount();render(true)});
 host.replaceChildren(menu);
}
function matchesSearch(r,q){if(!q)return true;
 const words=normDict([...Object.keys(fields).map(k=>r[k]),...MCaseCategories.classify(r),...(dictMatch(r)||[])].join(' '));
 return normDict(q).split(' ').every(word=>words.includes(word));}
function newestFirst(a,b){
 return dateKey(b.day)-dateKey(a.day)||(b._pos||0)-(a._pos||0);
}
let selectedDays=null;
function refreshDays(){
 const host=$('dayMenu');
 const box=dayChoice(data,selectedDays,next=>{selectedDays=next;render()});

 box.open=host.querySelector('details')?.open??matchMedia('(min-width:851px)').matches;
 host.replaceChildren(box);
}
function clearPeriod(){selectedDays=null}
function filteredRows(){

 const q=$('q').value.trim().toLowerCase();
 const tests=filterKeys.filter(k=>$(k).value.trim()).map(k=>{
  const v=$(k).value.trim();
  if(!typedFilters.has(k))return r=>r[k]===v;
  return r=>normDict(r[k]).includes(normDict(v));
 });
 const keyword=$('keyword74').value||keywordList.value;
 const rows=data.filter(r=>(!window.match161||window.match161(r))&&(!keyword||keywordIndex.get(r)?.has(keyword))&&(!selectedDays||selectedDays.has(r.day))&&tests.every(test=>test(r))&&matchesSearch(r,q));
 if(gradeMode==='all')return rows;
 // Select whole series by the latest dated result within the current filters.
 const latest=new Map();
 for(const row of rows){
   const key=pickKey(row);
   if(!dateKey(row.day))continue;
   if(!latest.has(key)||newestFirst(row,latest.get(key))<0)latest.set(key,row);
 }
 const allowed=new Set();
 for(const [key,row] of latest)if(matchesGrade(row))allowed.add(key);
 return rows.filter(row=>allowed.has(pickKey(row)));
}
function render(keepList=false){window.syncBlood101?.();if(view==='overview'){window.draw97?.();return}if(view==='reports'){if(data.length)$('status').textContent=recordCount(data.length)+' в Google Sheets';reports74.init();if($('lex72').open)renderDictionary();return}let rs=filteredRows();if(keepList!==true)updatePicker(rs);rs=rs.filter(r=>picked===null||picked.has(pickKey(r)));const allSelectedRows=rs;if(view==='charts'&&layout71==='compact')rs=displayRows148(rs);if($('csv69')){csv69.disabled=!rs.length;chipsFor70(rs)}if(view==='imaging')return renderImaging();if(view==='other')return renderOther();if(view==='records')renderRecords(rs);if(data.length)$('status').textContent=rs.length+' / '+data.length+' записа'+(mcSwapped?' · '+mcSwapped+' реда с разменени дата и материал (поправени при показване)':'');if(view==='charts')renderCharts(rs,allSelectedRows);if($('lex72').open)renderDictionary();if(view==='compare')window.renderCompare?.()}
for(const k of filterKeys)$(k)[typedFilters.has(k)?'oninput':'onchange']=render;$('day').onchange=()=>{clearPeriod();render()};$('q').oninput=render;$('reset').onclick=()=>{if(!cutoff92.checked){cutoff92.checked=true;applyCutoff92()}if(view==='reports')return reports74.reset();if(view==='compare')return window.resetComparison();if(view==='imaging'||view==='other'){extraChoices.delete(view);extraKeywords.delete(view);return view==='other'?renderOther():renderImaging()}if(view==='dictionary')return clear.click();clearKeyword();clearPeriod();refreshDays();gradeMode='all';syncGradePills();$('q').value='';$('dictSearch').value='';picked=null;for(const k of filterKeys)$(k).value='';render()};

function dateKey(s){if(/^\d{1,2}\.\d{4}$/.test(s)){const [m,y]=s.split('.');return Date.UTC(+y,+m-1,1)}const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?Date.UTC(+m[3],+m[2]-1,+m[1]):Date.parse(s)||0}
function num(s){const t=String(s??'').trim();return /^[-+]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):NaN}
function printResult95(node,r){
 if(['low','high','out'].includes(gradeClass(r)))node.dataset.outside95='true';
 return node;
}
function badge(r){
 const c=gradeClass(r),labels={normal:'В норма',low:'Под нормата',high:'Над нормата',out:'Извън норма',unknown:'Без оценка'};
 const b=E('span',labels[c]);b.className='badge '+c;
 if(r.grade)b.title='Оценка в източника: '+r.grade;
 return b;
}

function reading85(r){
 const grade={low:'Под нормата',high:'Над нормата',out:'Извън норма',normal:'В норма',unknown:'Без оценка'}[gradeClass(r)];
 return [r.day||'Без дата',r.result+' '+(r.unit||'· без единица'),r.source||'Без посочен източник',reports74.deviation(r).conflict?'Провери границите':grade].join(' · ');
}
function hint85(node,r){
 const text=reading85(r);
 node.setAttribute('aria-label',text);
 if(node.tagName.toLowerCase()==='circle'){
  const out=['high','low','out'].includes(gradeClass(r));
  node.setAttribute('fill',out?'#fff':'#143965');
  node.setAttribute('stroke',out?'#ad3246':'#fff');
  node.setAttribute('stroke-width',out?'2':'1');
 }
 function hide(){document.getElementById('hint85')?.remove()}
 function show(){
  hide();
  const panel=E('div',text);panel.id='hint85';panel.setAttribute('role','tooltip');
  (node.closest('dialog')||document.body).append(panel);
  const box=node.getBoundingClientRect();
  panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,box.left+(box.width-panel.offsetWidth)/2))+'px';
  panel.style.top=(box.top>panel.offsetHeight+12?box.top-panel.offsetHeight-9:box.bottom+8)+'px';
 }
 node.addEventListener('pointerenter',show);node.addEventListener('focus',show);
 for(const event of ['pointerleave','blur','click','pointercancel'])node.addEventListener(event,hide);
}
for(const event of ['scroll','resize','close','hashchange'])window.addEventListener(event,()=>document.getElementById('hint85')?.remove(),true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('hint85')?.remove()});
let chartId=0;
function fullChartRows(rows){
 const key=pickKey(rows[0]);
 return allRows92.filter(row=>pickKey(row)===key).sort(newestFirst);
}
function openChartHistory(rows){
 // Pass the complete series and start the card with its date cutoff off.
 reports74.history(fullChartRows(rows),true);
}
function makeCard(rows,zoom=false,profile=false){
 const a=E('article');a.className='chartcard';
 const top=E('div');top.className='top';top.append(E('h3',rows[0].marker),dictButton(rows[0]));
 if(!zoom&&rows.length>=2){const b=E('button','Увеличи');b.className='chart-zoom';b.onclick=()=>{$('zoomContent').replaceChildren(makeCard(fullChartRows(rows).reverse(),true));$('zoomDialog').showModal()};top.append(b)}
 if(!zoom){const b=E('button','Картон');b.onclick=()=>openChartHistory(rows);top.append(b)}a.append(top);
 const last=rows.at(-1),v=E('div',last.result+' '+last.unit);v.className='latest';printResult95(v,last);

 const result=E('div');result.className='chart-result';
 const stamp=E('div');stamp.className='chart-stamp';stamp.append(E('small',last.day+' '),badge(last),deviation(last));result.append(v,stamp);a.append(result);
 const pts=rows.filter(r=>Number.isFinite(num(r.result))&&dateKey(r.day));
 if((zoom||$('showGraph').checked) && pts.length>(profile?0:1)){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
   svg.classList.add('chart-plot');svg.setAttribute('viewBox','0 0 440 184');
   svg.setAttribute('role','group');svg.setAttribute('aria-label',rows[0].marker+' – графика на измерванията. Само точките са измервания.');
   const vals=pts.map(r=>num(r.result)),bounds=profile||$('showRefs').checked?[num(last.min),num(last.max)].filter(Number.isFinite):[];
   let lo=Math.min(...vals,...bounds),hi=Math.max(...vals,...bounds);
   const pad=(hi-lo)*.08||Math.max(Math.abs(hi)*.08,1);lo-=pad;hi+=pad;
   const times=pts.map(r=>dateKey(r.day)),t0=Math.min(...times),t1=Math.max(...times);
   const L=49,R=427,T=14,B=151, Y=v=>T+(B-T)*(hi-v)/(hi-lo);
   const xy=pts.map((r,i)=>[L+(R-L)*(t1===t0?.5:(times[i]-t0)/(t1-t0)),Y(vals[i])]);
   function el(tag,attrs,t,parent=svg){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(t!==undefined)n.textContent=t;parent.append(n);return n}
   const fmt=v=>v.toLocaleString('bg-BG',{maximumFractionDigits:2});
   const id='mcChartFill'+(++chartId),defs=el('defs',{}),grad=el('linearGradient',{id,x1:'0',x2:'0',y1:'0',y2:'1'},undefined,defs);
   el('stop',{offset:'0%','stop-color':'#1593a8','stop-opacity':'.18'},undefined,grad);
   el('stop',{offset:'100%','stop-color':'#1593a8','stop-opacity':'.015'},undefined,grad);
   for(let i=0;i<5;i++){const value=hi-(hi-lo)*i/4,y=Y(value);el('line',{x1:L,x2:R,y1:y,y2:y,stroke:'#e1e9ed','stroke-dasharray':'3 4','stroke-width':'.8'});el('text',{x:L-6,y:y+3,'font-size':9,fill:'#667984','text-anchor':'end'},fmt(value))}
   const path='M'+xy.map(p=>p.join(' ')).join(' L');
   if(t1!==t0)el('path',{d:path+' L'+xy.at(-1)[0]+' '+B+' L'+xy[0][0]+' '+B+' Z',fill:'url(#'+id+')',stroke:'none'});
   for(const bound of bounds){const y=Y(bound);el('line',{x1:L,x2:R,y1:y,y2:y,stroke:'#6f9c86','stroke-dasharray':'4 3','stroke-width':'.9'})}
   el('path',{d:path,stroke:'#143965','stroke-width':2,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
   const detail=E('div');detail.className='pointdetail';detail.hidden=true;const dots=[];
   xy.forEach((p,i)=>{
     const r=pts[i],c=el('circle',{cx:p[0],cy:p[1],r:labPhone.matches?4:zoom?3.2:2.6,stroke:'#fff','stroke-width':'.9',fill:({low:'#285c91',high:'#b54462',normal:'#08735b',out:'#b54462',unknown:'#607985'})[gradeClass(r)]});
     hint85(c,r);dots.push(c);c.setAttribute('role','button');c.setAttribute('tabindex','0');
     const choose=()=>{dots.forEach(d=>d.setAttribute('aria-pressed',String(d===c)));detail.hidden=false;detail.replaceChildren(E('strong',r.day+' · '+r.result+' '+r.unit),E('span',r.source||'Без посочен източник'),badge(r),deviation(r),optional(r,'note'))};
     c.onclick=choose;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}};
   });
   const showDate=t=>new Date(t).toLocaleDateString('bg-BG',{day:'2-digit',month:'2-digit',timeZone:'UTC'}).replace(/\.$/,'');
   const ticks=t0===t1?[[L+(R-L)/2,t0,'middle']]:[[L,t0,'start'],[R,t1,'end']];
   for(const [x,t,anchor] of ticks)el('text',{x,y:174,'font-size':10,fill:'#667984','text-anchor':anchor},showDate(t));
   a.append(svg,detail);
 }
if(profile)return a;const compact=!zoom&&labPhone.matches;const wrap=E('div');wrap.className='mini';const table=E('table'),head=table.createTHead().insertRow();for(const t of (zoom?['Дата','Показател','Резултат','Ед.','Оценка','Източник','Бележка']:compact?['Дата','Резултат','Оценка','Източник','Бележка']:['Дата','Резултат','Ед.','Оценка','Източник','Материал','Бележка']).filter(t=>t!=='Източник'||visible('source')).filter(t=>t!=='Бележка'||visible('note')))head.append(E('th',t));const body=table.createTBody();for(const r of rows){const tr=body.insertRow();for(const k of (zoom?['day','marker','result','unit','grade','source','note']:compact?['day','result','grade','source','note']:['day','result','unit','grade','source','mat','note']).filter(visible)){const td=tr.insertCell();if(k==='result')printResult95(td,r);if(k==='grade')td.append(badge(r));else td.textContent=r[k]||'—'}}wrap.append(table);if(zoom||$('showTable').checked){
 if(!zoom&&labPhone.matches){
  const readings=E('details');readings.className='phone-readings';
  readings.append(E('summary','Резултати по дати'+(last.unit?' · '+last.unit:'')+' · '+recordCount(rows.length)),wrap);a.append(readings);
 }else a.append(wrap);
}const refs=E('div');refs.className='refs';refs.append(E('strong','Референтни стойности'));if(last.min||last.max)refs.append(E('span',' · '+(last.min||'—')+' – '+(last.max||'—')+' '+last.unit+' · '+last.day));if((zoom||$('showRefs').checked) && refs.children.length>1)a.append(refs);return a}
function deviation(r){const v=num(r.result),lo=num(r.min),hi=num(r.max);let b=E('small');b.className='deviation';if(Number.isFinite(v)){if(Number.isFinite(lo)&&v<lo&&lo!==0)b.textContent=' ↓ '+((lo-v)/Math.abs(lo)*100).toLocaleString('bg-BG',{maximumFractionDigits:1})+'% под MIN';else if(Number.isFinite(hi)&&v>hi&&hi!==0)b.textContent=' ↑ '+((v-hi)/Math.abs(hi)*100).toLocaleString('bg-BG',{maximumFractionDigits:1})+'% над MAX';}return b}function groupAllowed(g){return view!=='charts'||$('groupMode').checked||g.length>=2}
function renderRecords(rs){
 if($('recordGroup').value==='date'){const groups=new Map();for(const r of rs){if(!groups.has(r.day))groups.set(r.day,[]);groups.get(r.day).push(r)}$('records').replaceChildren(...[...groups].sort((a,b)=>dateKey(b[0])-dateKey(a[0])).map(([day,g])=>{const a=E('article');a.className='recordcard';a.append(E('h3',day));const w=E('div');w.className='mini';const t=E('table');const h=t.createTHead().insertRow();for(const k of ['Показател','Резултат','Оценка',...(visible('source')?['Източник']:[]),...(visible('note')?['Бележка']:[]),'Документ',''])h.append(E('th',k));for(const r of g.sort((a,b)=>alpha(a.marker,b.marker))){const tr=t.insertRow();tr.insertCell().append(E('span',r.marker),dictButton(r));printResult95(tr.insertCell(),r).textContent=r.result+' '+r.unit;tr.insertCell().append(badge(r),deviation(r));if(visible('source'))tr.insertCell().textContent=r.source;if(visible('note'))tr.insertCell().textContent=r.note;tr.insertCell().textContent=r.doc||'—';tr.insertCell().append(editRecordButton(r))}w.append(t);a.append(w);return a}));return;}

 const groups=new Map();for(const r of rs){const key=JSON.stringify([r.marker,r.unit,r.mat]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 const singles=[...groups.values()].filter(g=>g.length===1).sort((a,b)=>alpha(a[0].marker,b[0].marker));
 const cards=[...groups.values()].filter(g=>g.length>1).sort((a,b)=>a[0].marker.localeCompare(b[0].marker,'bg')).map(g=>{g.sort(newestFirst);const a=E('article');a.className='recordcard';const top=E('div');top.className='top';top.append(E('h3',g[0].marker),dictButton(g[0]),E('small',g.length+' записа · '+[g[0].unit,g[0].mat].filter(Boolean).join(' · ')));{const b=E('button','Картон');b.onclick=()=>openChartHistory(g);top.append(b)}a.append(top);const wrap=E('div');wrap.className='mini';const table=E('table'),head=table.createTHead().insertRow();for(const t of ['Дата','Резултат','Оценка',...(visible('source')?['Източник']:[]),...(visible('note')?['Бележка']:[]),'Документ','Инфо',''])head.append(E('th',t));const body=table.createTBody();for(const r of g){const tr=body.insertRow();for(const k of ['day','result','grade','source','note'].filter(visible)){const td=tr.insertCell();if(k==='result')printResult95(td,r);if(k==='grade')td.append(badge(r));else td.textContent=r[k]||'—'}tr.insertCell().textContent=r.doc||'—';const b=E('button','Виж');b.className='info';b.onclick=()=>{$('details').replaceChildren(E('h2',r.marker),...['Дата: '+r.day,'Резултат: '+r.result+' '+r.unit,'Референтни стойности: '+(r.min||'—')+' – '+(r.max||'—'),'Документ: '+(r.doc||'—'),...(visible('note')&&r.note?['Бележка: '+r.note]:[]),...(visible('source')?['Източник: '+(r.source||'—')]:[])].map(t=>E('p',t)));printResult95($('details').querySelectorAll('p')[1],r);$('detail').showModal()};tr.insertCell().append(b);tr.insertCell().append(editRecordButton(r))}wrap.append(table);a.append(wrap);const last=g[0];if($('showRefs').checked&&(last.min||last.max)){const ref=E('div','Референтни стойности · '+(last.min||'—')+' – '+(last.max||'—')+' '+last.unit+' · '+last.day);ref.className='refs';a.append(ref)}a.append(deviation(last));return a});if(singles.length)cards.unshift(singleTable(singles));$('records').replaceChildren(...cards);if(!cards.length)$('records').append(E('p','Няма записи по избраните филтри.'));
}
function singleTable(groups){
 const block=E('article');block.className='recordcard combined';
 const wrap=E('div');wrap.className='mini';wrap.tabIndex=0;
 const table=E('table'),head=table.createTHead().insertRow(),body=table.createTBody();
 const columns=['Показател','Дата','Резултат','Оценка'];
 if($('showRefs').checked)columns.push('Референтни стойности');
 if(visible('source'))columns.push('Източник');
 if(visible('note'))columns.push('Бележки');
 columns.push('Документ','Действие');
 const rowMap=new Map();
 const values={
  'Показател':r=>r.marker,'Дата':r=>dateKey(r.day),'Резултат':r=>Number.isFinite(num(r.result))?num(r.result):r.result,
  'Оценка':r=>badge(r).textContent,'Референтни стойности':r=>[r.min,r.max,r.unit].join(' '),
  'Източник':r=>r.source,'Бележки':r=>r.note,'Документ':r=>r.doc
 };
 for(const name of columns){
  const th=E('th',name);head.append(th);th.scope='col';
  if(!values[name])continue;
  const sort=E('button',name);sort.type='button';sort.className='sort98';
  sort.title='Сортирай по '+name.toLowerCase();th.replaceChildren(sort);
  sort.onclick=()=>{
   const dir=th.getAttribute('aria-sort')==='ascending'?-1:1;
   for(const h of head.cells)h.removeAttribute('aria-sort');
   th.setAttribute('aria-sort',dir===1?'ascending':'descending');
   const ordered=[...body.rows].map(tr=>({tr,v:values[name](rowMap.get(tr))}));
   ordered.sort(({v:a},{v:b})=>{
    if(a===''||b==='')return Number(a==='')-Number(b==='');
    if(typeof a!==typeof b)return typeof a==='number'?-1:1;
    return dir*(typeof a==='number'?a-b:alpha(a,b))
   });
   body.append(...ordered.map(item=>item.tr));
  };
 }
 const counts161=new Map();for(const [r] of groups)counts161.set(pickKey(r),(counts161.get(pickKey(r))||0)+1);
 for(const [r] of groups){
  const row=body.insertRow();
  rowMap.set(row,r);
  row.onclick=e=>{if(!e.target.closest('button,a,input,select')&&!window.getSelection()?.toString())openRecord(r)};
  const marker=row.insertCell();const link=E('button',r.marker+' ('+counts161.get(pickKey(r))+')');link.className='marker161';link.onclick=()=>reports74.history([r]);marker.append(link,E('small',[r.mat,r.kind].filter(Boolean).join(' · ')));
  row.insertCell().textContent=r.day;
  printResult95(row.insertCell(),r).textContent=[r.result,r.unit].filter(Boolean).join(' ');
  row.insertCell().append(badge(r));
  if($('showRefs').checked)row.insertCell().textContent=(r.min||r.max)?(r.min||'—')+' – '+(r.max||'—')+' '+r.unit:'—';
  for(const key of ['source','note'])if(visible(key))row.insertCell().textContent=r[key]||'—';
  row.insertCell().textContent=r.doc||'—';row.insertCell().append(editRecordButton(r));
 }
 wrap.append(table);block.append(E('h2','Единични записи · '+groups.length),wrap);return block;
}
let displayPoints148='extrema';
function pointSelection148(rows){
 const sorted=[...rows].sort(newestFirst);
 if(displayPoints148==='all')return sorted;
 const dated=sorted.filter(r=>mcDateText(r.day));
 if(!dated.length)return [];
 const last=dated[0];
 if(displayPoints148==='lastPrevious'){
  const previous=dated.find(r=>dateKey(r.day)<dateKey(last.day));
  return previous?[last,previous]:[last];
 }
 const numeric=dated.filter(r=>Number.isFinite(num(r.result)));
 if(!numeric.length)return [last];
 let min=numeric[0],max=min;
 for(const r of numeric){
  if(num(r.result)<num(min.result))min=r;
  if(num(r.result)>num(max.result))max=r;
 }
 return [...new Set([last,min,max])].sort(newestFirst);
}
function displayRows148(rows){
 if(displayPoints148==='all')return rows;
 const groups=new Map();
 for(const r of rows){const k=pickKey(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 return [...groups.values()].flatMap(pointSelection148);
}
function pointModeControls148(){
 const box=E('div');box.className='points-mode148';box.setAttribute('role','group');box.setAttribute('aria-label','Избор на измервания');
 for(const [mode,label,help] of [['all','Всички','Всички налични измервания'],['extrema','Крайни точки','Минимална, максимална и последна измерена стойност'],['lastPrevious','Последна и предишна','Последна и предишна дата с измерване']]){
  const b=E('button',label);b.type='button';b.dataset.pointMode=mode;b.title=help;b.setAttribute('aria-pressed',String(displayPoints148===mode));
  b.onclick=()=>{displayPoints148=mode;syncPointMode148();render(true);if(view==='overview')$('digest97').querySelector('[data-point-mode="'+mode+'"]')?.focus()};
  box.append(b)
 }
 return box;
}
function syncPointMode148(){document.querySelectorAll('[data-point-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pointMode===displayPoints148)))}
let layout71=location.hash==='#dynamics'?'compact':'table';
function tile71(rows,count=rows.length){
 const card=E('article'),title=E('button'),r=rows[0];card.className='tile71';
 title.textContent=r.marker+' ('+count+')'+(r.unit&&!(r.unit==='%'&&r.marker.endsWith('%'))?' · '+r.unit:'');
 title.title='Увеличи графиката и виж резултатите';
 title.onclick=()=>openChartHistory(rows);
 card.append(title);
 const last74=rows.at(-1),line74=E('div'),tools74=E('div'),history74=E('button','История'),bounds74=E('button','Граници'),limits74=E('div');
 line74.className='value74';tools74.className='tools74';limits74.className='limits74';
 line74.append(E('strong',last74.result+' '+last74.unit),E('small',last74.day),E('span',last74.grade||({normal:'В норма',low:'Под нормата',high:'Над нормата',out:'Извън норма'})[gradeClass(last74)]||'Без оценка'));
 if(visible('note')&&last74.note)line74.append(E('small',last74.note));
 line74.dataset.grade=gradeClass(last74);hint85(line74,last74);
 history74.onclick=()=>{openChartHistory(rows)};
 limits74.hidden=true;limits74.textContent=last74.min||last74.max?'За '+last74.day+' · '+(last74.min?'MIN '+last74.min+' ':'')+(last74.max?'MAX '+last74.max:'')+' '+last74.unit:'Няма посочени граници за последния резултат.';
 bounds74.setAttribute('aria-expanded','false');
 bounds74.onclick=()=>{limits74.hidden=!limits74.hidden;bounds74.setAttribute('aria-expanded',String(!limits74.hidden))};
 tools74.append(history74,bounds74);card.append(line74,tools74,limits74);
 const points=rows.filter(x=>Number.isFinite(num(x.result))&&dateKey(x.day));
 if(points.length<(displayPoints148==='all'?2:1)||!$('showGraph').checked){
  return card;
 }
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 270 94');svg.setAttribute('aria-label',title.textContent);
 const add=(tag,attrs,text)=>{
  const e=document.createElementNS(svg.namespaceURI,tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  if(text!==undefined)e.textContent=text;svg.append(e);return e
 };
 const vals=points.map(p=>num(p.result)),lo=Math.min(...vals),hi=Math.max(...vals);
 const t=points.map(p=>dateKey(p.day)),start=t[0],end=t.at(-1);
 const x=i=>start===end?148:47+202*(t[i]-start)/(end-start);
 const y=v=>lo===hi?40:13+54*(hi-v)/(hi-lo);
 const label=(x,y,v,anchor)=>add('text',{x,y,fill:'#38556a','font-size':11,'text-anchor':anchor},v);
 for(const v of new Set([hi,lo])){
  add('line',{x1:47,x2:249,y1:y(v),y2:y(v),stroke:'#d6e5ec'});
  label(42,y(v)+4,v.toLocaleString('bg-BG',{maximumFractionDigits:4}),'end');
 }
 label(47,87,points[0].day.slice(0,5),'start');
 if(start!==end)label(249,87,points.at(-1).day.slice(0,5),'end');
 add('polyline',{pathLength:1,points:vals.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'#143965','stroke-width':1.9});
 const info=E('div');info.hidden=true;info.setAttribute('role','status');
 points.forEach((p,i)=>{
  const text=reading85(p);
  const dot=add('circle',{cx:x(i),cy:y(vals[i]),r:3.5,fill:({normal:'#18694f',low:'#3057a0',high:'#a1364c',out:'#a1364c'})[gradeClass(p)]||'#64798c',role:'button',tabindex:0,'aria-label':text});
  hint85(dot,p);dot.onclick=()=>{info.hidden=false;info.textContent=text};
  dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dot.onclick()}};
 });
 svg.onclick=e=>{if(e.target.localName!=='circle')openChartHistory(rows)};tools74.before(svg,info);return card;
}
function chartGroups155(rows,allSelectedRows=rows){
 const counts=new Map(),groups=new Map();
 for(const r of allSelectedRows){const key=pickKey(r);counts.set(key,(counts.get(key)||0)+1)}
 for(const r of rows){const key=pickKey(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 return [...groups.values()].sort((a,b)=>(counts.get(pickKey(b[0]))||0)-(counts.get(pickKey(a[0]))||0)||alpha(a[0].marker,b[0].marker));
}
function renderCharts(rs,allSelectedRows=rs){
 const area=$('charts'),picker83=$('cols').parentElement;area.replaceChildren();
 const tabs=E('div');tabs.className='layouts71';
 for(const [id,title] of [['table','Таблица'],['compact','Компактен изглед']]){
  const b=E('button',title);b.setAttribute('aria-pressed',String(layout71===id));
  b.onclick=()=>{layout71=id;render()};tabs.append(b);
 }
 const label=picker83;
 label.className='chartCount83';label.firstChild.textContent='Графики на ред ';
 label.hidden=layout71==='table';tabs.append(label);area.append(tabs);
 area.dataset.layout=layout71;
 if(layout71==='table'){
  if(!rs.length){area.append(E('p','Няма резултати по избраните филтри.'));return}
  const list=singleTable([...rs].sort(newestFirst).map(r=>[r]));list.querySelector('h2').textContent='Лабораторни резултати';area.append(list);return;
 }

 const ordered=chartGroups155(rs,allSelectedRows);const counts=new Map();for(const r of allSelectedRows)counts.set(pickKey(r),(counts.get(pickKey(r))||0)+1);
 const root=$('charts');
 if(layout71==='compact' && ordered.length){
  const section=E('section'),grid=E('div');
  section.className='period71';grid.className='tiles71';
  for(const g of ordered){
   grid.append(tile71(g.sort((a,b)=>newestFirst(b,a)),counts.get(pickKey(g[0]))));
  }
  section.append(grid);
  if($('showTable').checked||!grid.children.length){
   const fold=E('details');fold.open=!grid.children.length;
   fold.append(E('summary','Записи по дати ('+rs.length+')'));
   const showRows=()=>{
    if(!fold.open||fold.children.length>1)return;
    const table=singleTable([...rs].sort(newestFirst).map(r=>[r]));
    fold.append(table.querySelector('.mini'));
   };
   fold.ontoggle=showRows;showRows();section.append(fold);
  }
  root.append(section);return;
 }
 root.append(E('p','Няма резултати по избраните филтри.'));
}

const printSettings={overview:'100',reports:'100',records:'100',charts:'100',imaging:'100',other:'100',dictionary:'100',compare:'100'};
function match107(text){
 const q=normDict($('find96')?.value||'').trim();
 return !q||q.split(/\s+/).every(w=>normDict(text).includes(w))
}
let imagingRows=[];function renderImaging(){const root=$('imaging');root.replaceChildren();root.append(extraPanel('imaging',imagingRows.filter(r=>inScope92(r.day)).map(r=>r.kind),renderImaging));if(!imagingRows.length){root.append(E('p','Няма заредени образни изследвания. Необходим е отговор от Google Sheets с листа „Образни изследвания“.'));return;}for(const r of imagingRows.filter(r=>inScope92(r.day)&&extraMatch("imaging",r.kind)&&match107([r.day,r.kind,r.source,r.finding,visible("note")?r.note:""].join(" "))).sort((a,b)=>dateKey(b.day)-dateKey(a.day))){const a=E('article');a.className='timeline';a.append(E('small',r.day+' · '+r.source),E('h3',r.kind),E('p',r.finding));if(visible('note')&&r.note)a.append(E('small',r.note));if(r.size)a.append(E('small','Дълга ос: '+r.size+' cm'));root.append(a)}}
function parseImaging(grid){if(!Array.isArray(grid)||!Array.isArray(grid[0]))return;const h=grid[0].map(x=>String(x).trim().toLowerCase());const ix=(...n)=>n.map(x=>h.indexOf(x)).find(x=>x>=0)??-1;imagingRows=grid.slice(1).map(r=>Object.fromEntries(Object.entries({day:ix('дата или период','дата'),kind:ix('изследване','вид'),finding:ix('описана находка','находка'),note:ix('бележка','бележки'),source:ix('източник'),size:ix('дълга ос (cm)')}).map(([k,i])=>[k,String(r[i]??'')]))).filter(r=>r.day||r.kind);renderImaging()}

let otherSheets=[];function renderOther(){const root=$('other');root.replaceChildren();
 const markerIndex=g=>g[0].findIndex(x=>String(x).trim().toLowerCase()==='показател');
 const otherKey=(name,r,i)=>String(r[i]||name);
 const scoped=otherSheets.map(([name,grid])=>{
  const col=grid[0].findIndex(x=>['дата','дата или период'].includes(String(x).trim().toLowerCase()));
  const note=grid[0].findIndex(x=>String(x).trim().toLowerCase()==='бележка');
  return [name,[grid[0],...grid.slice(1).filter(row=>(col<0||inScope92(row[col]))&&match107(name+' '+row.filter((_,i)=>i!==note||visible('note')).join(' ')))]];
 });
 const catMap=new Map();
 for(const [name,g] of scoped)for(const r of g.slice(1)){
  const key=otherKey(name,r,markerIndex(g));
  if(!catMap.has(key))catMap.set(key,new Set());
  for(const cat of MCaseCategories.classify(MCaseCategories.rawRow(g[0],r,name)))catMap.get(key).add(cat);
 }
 root.append(extraPanel('other',[...catMap.keys()],renderOther,catMap));
 if(!otherSheets.length){root.append(E('p','Няма заредени други изследвания.'));return}const cols=['Дата','Показател','Резултат','Единица','Оценка','MIN','MAX','Източник','Бележка','Локация','№ Резултат'];const aliases={'Дата':['дата или период'],'MIN':['референтни стойности min'],'MAX':['референтни стойности max'],'№ Резултат':['номер на резултат','№ резултат','№ на резултат']};const norm=x=>String(x??'').replace(/^\uFEFF/,'').trim().toLowerCase().replace(/\s+/g,' ');for(const [name,grid] of scoped){const a=E('article');a.className='extra-table';a.append(E('h3',name));const headers=grid[0].map(norm);const indices=cols.map(c=>[c,...(aliases[c]||[])].map(x=>headers.indexOf(norm(x))).find(i=>i>=0)??-1);const t=E('table'),h=t.createTHead().insertRow();for(const c of cols.filter(c=>c!=='Източник'||visible('source')).filter(c=>c!=='Бележка'||visible('note')))h.append(E('th',c));const body=t.createTBody();for(const r of grid.slice(1).filter(r=>extraMatch('other',otherKey(name,r,indices[1]))&&(!extraKeywords.get('other')||MCaseCategories.classify(MCaseCategories.rawRow(grid[0],r,name)).includes(extraKeywords.get('other')))).sort((a,b)=>alpha(a[indices[1]],b[indices[1]])||dateKey(String(a[indices[0]]))-dateKey(String(b[indices[0]])))){if(!r.some(c=>String(c??'').trim()))continue;const tr=body.insertRow();for(const [j,i] of indices.entries()){if(cols[j]==='Източник'&&!visible('source')||cols[j]==='Бележка'&&!visible('note'))continue;const cell=tr.insertCell();cell.textContent=i<0?'':r[i]??'';if(j===2)printResult95(cell,{result:r[i],grade:r[indices[4]],min:r[indices[5]],max:r[indices[6]]})}}if(!body.children.length)continue;const w=E('div');w.className='mcase-table-scroll';w.append(t);a.append(w);root.append(a)}}
function parseOther(value){const entries=Object.entries(value.sheets||{}).filter(([n])=>/други|микробиолог|хистолог|генетич|молекуляр/i.test(n));if(value.other)entries.push(['Други',value.other]);if(value.microbiology)entries.push(['Микробиология',value.microbiology]);otherSheets=entries.map(([n,v])=>[n,v?.grid||v]).filter(([n,g])=>Array.isArray(g)&&Array.isArray(g[0]));renderOther()}
let dictionaryGrid=null, dictionaryLoading=false;
const normDict=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('bg').trim().replace(/\s+/g,' ');
function dictEntries(){return (dictionaryGrid||[]).slice(1).filter(r=>r[0]).sort((a,b)=>alpha(a[0],b[0]));}
const dictCache=new Map();function dictMatch(r){const k=pickKey(r)+':'+r.kind+(/^(ig[agm]|c3[cd])$/i.test(r.marker)?':'+r.result:'');if(dictCache.has(k))return dictCache.get(k);const v=findDict(r);dictCache.set(k,v);return v;}function findDict(r){
 const compatible=Entry91.compatible(dictionaryGrid?.slice(1)||[],r);
 if(compatible.length===1)return compatible[0];
 const exact=compatible.filter(d=>r.unit&&normDict(Entry91.unit(d))===normDict(r.unit));
 return exact.length===1?exact[0]:null;
}
function dictButton(){return document.createDocumentFragment();}
function openDictRecords(d,hash){$('lex72').close();gradeMode='all';syncGradePills();clearPeriod();refreshDays();clearKeyword();$('q').value='';$('dictSearch').value='';for(const k of filterKeys)$(k).value='';picked=new Set(data.filter(r=>dictMatch(r)===d).map(pickKey));$('groupMode').checked=true;location.hash=hash;switchView();}
function auditDictionary101(mode,root,q){
 if(!allRows92.length){$('dictStatus').textContent='Изчакват се лабораторните записи.';return}
 const groups=new Map(),used=new Set();
 for(const row of allRows92){
  const d=dictMatch(row);
  if(d)used.add(d);
  if(mode==='missing'&&d)continue;
  const name=d?.[0]||row.marker,key=normDict(name);
  if(!groups.has(key))groups.set(key,{name,units:new Map(),rows:[],terms:new Set()});
  const group=groups.get(key);
  group.rows.push(row);
  for(const term of [row.marker,...MCaseCategories.classify(row),d?.[2]])if(term)group.terms.add(term);
  const unit=row.unit.trim();
  if(!unit&&mode==='multi')continue;
  const k=Entry91.countUnit(unit).normalize('NFKC').replaceAll('10*','10^').replace(/^u(?=mol\/)/,'μ').replace(/\s/g,'');
  if(!group.units.has(k))group.units.set(k,{label:unit||'Без единица',series:new Map()});
  const set=group.units.get(k).series;
  if(!set.has(pickKey(row)))set.set(pickKey(row),[]);
  set.get(pickKey(row)).push(row)
 }
 const matches=(text,terms)=>normDict(text).includes(q)&&(!$('dictCat').value||terms.split(/[;,|]/).some(v=>normDict(v)===normDict($('dictCat').value)));
 const entries=[...groups.values()].filter(g=>(mode!=='multi'||g.units.size>1)&&matches([g.name,...g.terms].join(' '),[...g.terms].join(';'))).sort((a,b)=>alpha(a.name,b.name));
 const unused=mode==='missing'?dictEntries().filter(d=>!used.has(d)&&matches(d.join(' '),MCaseCategories.classify({marker:d[0],mat:d[3],kind:d[4]}).join(';'))):[];
 if(entries.length)root.append(E('h3',mode==='multi'?'Различни единици в лабораторните записи':'Без еднозначно съвпадение в речника'));
 for(const group of entries){
  const card=E('article');card.className='dict-card';card.append(E('h3',group.name));
  const links=E('div');links.className='dict-actions';
  for(const unit of group.units.values())for(const rows of unit.series.values()){
   const b=E('button',[rows[0].unit||unit.label,rows[0].mat,recordCount(rows.length)].filter(Boolean).join(' · '));
   b.onclick=()=>reports74.history(rows);links.append(b)
  }
  card.append(links);root.append(card)
 }
 if(unused.length)root.append(E('h3','В речника без съответстващи измервания'));
 for(const d of unused){
  const card=E('article');card.className='dict-card';card.append(E('h3',d[0]),E('p',d[1]),E('small',d[10]||d[3]));root.append(card)
 }
 $('dictStatus').textContent=mode==='multi'?'С няколко единици · '+entries.length:'Без съвпадение · '+entries.length+' / Без измервания · '+unused.length;
 if(!entries.length&&!unused.length)root.append(E('p','Няма съвпадения.'))
}
function renderDictionary(){document.querySelectorAll('.quick-filters [data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===$('dictHas').value)));const root=$('dictTable');root.replaceChildren();if(!dictionaryGrid?.length)return;const q=normDict(Entry91.countUnit($('dictSearch').value));if($('dictHas').value)return auditDictionary101($('dictHas').value,root,q);let count=0;for(const d of dictEntries()){const matches=data.filter(r=>dictMatch(r)===d);if(($('dictCat').value&&!MCaseCategories.classify({marker:d[0],mat:d[3],kind:d[4]}).includes($('dictCat').value))||!normDict(d.join(' ')).includes(q))continue;const card=E('article');card.className='dict-card';const meta=E('div',[...new Set([d[3],d[4],...MCaseCategories.classify({marker:d[0],mat:d[3],kind:d[4]})].filter(Boolean))].join(' · '));meta.className='dict-meta';card.append(meta,E('h3',d[0]),E('p',d[1]),E('small',[d[10],d[11]].filter(Boolean).join(' · ')));if(d[6]?.trim()){const note=E('div');note.className='caseNote86';note.append(E('strong','За случая'),E('p',d[6].trim()));card.append(note)}
const actions=E('div');actions.className='dict-actions';const n=E('small',matches.length+' записа');actions.append(n);const ref=E('a','Референтни стойности');ref.className='dict-action-reference';ref.href='../rechnik/?q='+encodeURIComponent(d[0]);actions.append(ref);if(matches.length)for(const [label,hash] of [['Динамика','dynamics']]){const btn=E('button',label);btn.className='dict-action-'+hash;btn.onclick=()=>openDictRecords(d,hash);actions.append(btn)}card.append(actions);root.append(card);count++}$('dictStatus').textContent=count+' / '+dictEntries().length+' показателя · '+(data.length?'съпоставка със заредените записи':'лабораторните записи още не са заредени');if(!count)root.append(E('p','Няма съвпадения.'));}
function setupDictFilters(){
 const labels=[...new Set(dictEntries().flatMap(d=>MCaseCategories.classify({marker:d[0],mat:d[3],kind:d[4]})))].sort(alpha);
 $('dictCat').replaceChildren(new Option('Категории',''),...labels.map(v=>new Option(v,v)));
}
async function loadDictionary(){if(dictionaryGrid){renderDictionary();return}if(dictionaryLoading)return;dictionaryLoading=true;$('dictStatus').textContent='Зареждане…';try{let raw='';for(const url of ['../rechnik/rechnik.tsv?v=181','./rechnik.tsv?v=181']){try{const response=await fetch(url,{cache:'no-cache'});if(!response.ok)continue;const candidate=await response.text();if(!/^\s*</.test(candidate)&&candidate.includes('\t')){raw=candidate;break}}catch{}}if(!raw)throw Error('Очаква се TSV');dictionaryGrid=raw.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).map(line=>line.split('\t'));if(dictionaryGrid[0][2]==='Материал')dictionaryGrid=dictionaryGrid.map(r=>[r[0],r[1],r[4],r[2],r[3],'']);dictCache.clear();refreshKeywords();setupDictFilters();if($('recordDialog').open&&!mcEditing&&!formField('marker').value&&!formField('result').value&&!$('entryKeyword').value)initRecord91(false);if($('lex72').open)renderDictionary();if(['reports','records','charts','compare','other','imaging'].includes(view))render()}catch(e){$('dictStatus').textContent='Речникът не е зареден. Проверете ../rechnik/rechnik.tsv. '+e.message}finally{dictionaryLoading=false}}
const df=E('div');df.id='dictFilters';for(const id of ['dictCat','dictHas']){const sel=E('select');sel.id=id;sel.setAttribute('aria-label',({'dictMat':'Материал','dictKind':'Вид','dictCat':'Категории','dictHas':'Наличие на записи'})[id]);sel.onchange=renderDictionary;sel.hidden=id==='dictHas';df.append(sel)}$('dictSearch').after(df);$('dictHas').replaceChildren(new Option('Всички показатели',''),new Option('Липсващи','missing'),new Option('Показатели с няколко единици','multi'));$('dictSearch').oninput=renderDictionary;$('q').oninput=()=>{picked=null;render()};
const quick=E('div');quick.className='quick-filters';for(const [label,val] of [['Липсващи','missing'],['Показатели с няколко единици','multi']]){const b=E('button',label);b.type='button';b.dataset.filter=val;b.onclick=()=>{$('dictHas').value=$('dictHas').value===val?'':val;renderDictionary()};quick.append(b)}df.after(quick);const clear=E('button','Изчисти');clear.className='clear-search';clear.onclick=()=>{$('dictSearch').value='';for(const id of ['dictCat','dictHas'])$(id).value='';renderDictionary()};
const dictPanel=E('div');dictPanel.className='lexFilters72';
dictPanel.append($('dictSearch'),df,quick);
const initialLex72=location.hash==='#dictionary';
if(initialLex72)history.replaceState(null,'','#charts');
function openLex72(){
 const dialog=$('lex72');
 if(!dialog.open)dialog.showModal();
 loadDictionary();$('dictSearch').focus();
}
$('lex72').querySelector('.lexClose72').onclick=()=>$('lex72').close();
$('lex72').onclick=e=>{
 if(e.target!==$('lex72'))return;
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
};
$('dictionaryBtn').onclick=e=>{e.preventDefault();openLex72()};
const marker72=new URLSearchParams(location.search).get('marker');
if(marker72)$('q').value=marker72;
$('dictStatus').before(dictPanel);
const dayMenu=E('div');dayMenu.id='dayMenu';$('day').hidden=true;
$('mcGroupPanel').append(dayMenu);
const markerMenu=E('details'),markerHeading=E('summary','Показатели');
markerMenu.open=matchMedia('(min-width:851px)').matches;markerMenu.id='markerMenu';markerMenu.className='day-choice';
markerMenu.append(markerHeading,$('labChoices'));
dayMenu.after(markerMenu);
function filterFold(title,content){
 const group=E('details');group.className='filter-fold69';
 group.append(E('summary',title),content);return group;
}
const labBox=E('section'),cmd70=E('div'),chips70=E('div'),settings70=E('button','Още настройки');
labBox.id='compact70';cmd70.className='cmd70';chips70.className='chips70';

const count70=E('span');
settings70.setAttribute('aria-controls','mcViewPanel');
settings70.setAttribute('aria-expanded','false');
$('mcViewPanel').hidden=true;
settings70.onclick=()=>{
 const panel=$('mcViewPanel');panel.hidden=!panel.hidden;
 settings70.setAttribute('aria-expanded',String(!panel.hidden));
};
$('q').placeholder='Търси показател…';
$('gradePills').title='Според последния резултат за избрания период';
cmd70.append($('gradePills'),$('q'),settings70);
const adv70=filterFold('Разширени филтри',$('mcFilterPanel'));
const dates70=E('div');dates70.id='dates70';
dates70.append(dayMenu,markerMenu);
const links70=E('div');links70.className='foot70';
links70.append(count70);
const pointModes158=pointModeControls148();
pointModes158.id='headerPoints158';
$('newRecord').after(pointModes158);
labBox.append(adv70,cmd70,chips70,$('mcGroupPanel'),$('mcViewPanel'),dates70,links70);
$('mcDisclosureBar').hidden=true;
function chipsFor70(rows){
 chips70.replaceChildren();
 const chip=(name,action)=>{
  const b=E('button',name+' ×');b.type='button';b.setAttribute('aria-label','Премахни филтъра '+name);
  b.onclick=()=>{action();render()};chips70.append(b);
 };
 const d=new Set(data.map(r=>r.day).filter(x=>mcDateText(x)));
 const n=selectedDays?[...d].filter(x=>selectedDays.has(x)).length:d.size;
 count70.textContent=recordCount(rows.length);
 if(selectedDays)chip(selectedDays.size<=2&&selectedDays.size?[...selectedDays].join(', '):n+' дати',()=>{selectedDays=null;refreshDays()});
 if(gradeMode!=='all')chip(gradeMode==='normal'?'В норма':'Извън норма',()=>{gradeMode='all';syncGradePills()});
 if($('q').value.trim())chip($('q').value,()=>{$('q').value=''});
 if(picked)chip('Показатели · '+picked.size,()=>{picked=null});
 for(const k of filterKeys)if($(k).value)chip(fields[k]+' · '+$(k).value,()=>{$(k).value=''});
 if(keywordList.value)chip(keywordList.selectedOptions[0].text,clearKeyword);
}
$('saveStatus').before(labBox);
const csv69=E('button','Експорт на избраните записи (TSV)');
csv69.type='button';csv69.id='csv69';csv69.disabled=!data.length;
csv69.onclick=()=>{
 const raw=filteredRows().filter(r=>picked===null||picked.has(pickKey(r)));const rows=layout71==='table'?raw:displayRows148(raw);
 if(!rows.length)return;
 saveTSV96(exportRecords96(rows,visible('note')),'MCase-'+rows.length);
};
csv69.textContent='Експорт TSV';links70.append(csv69);
function syncDisclosure(){
 labBox.hidden=!['records','charts'].includes(view);
 pointModes158.hidden=location.hash!=='#dynamics';
 $('mcGroupPanel').hidden=view!=='records';
 $('mcFilterPanel').hidden=!['records','charts'].includes(view);
}
const keywordList=$('keywordFilter');
const keywordIndex=new WeakMap();
function refreshKeywords(){
 const previous=keywordList.value, terms=new Map();
 for(const row of data){
  const labels=MCaseCategories.classify(row),keys=new Set(labels.map(normDict));
  for(const label of labels)terms.set(normDict(label),label);
  keywordIndex.set(row,keys);
 }
 // Always offer the review status; it can have zero entries.
 terms.set(normDict(MCaseCategories.review),MCaseCategories.review);
 const seen=new Set(terms.keys());
 keywordList.replaceChildren(new Option('Категории',''),...[...terms].sort((a,b)=>alpha(a[1],b[1])).map(([k,v])=>new Option(v,k)));
 const extra=$('keyword74'),old=extra.value;
 extra.replaceChildren(...Array.from(keywordList.children,n=>n.cloneNode(true)));
 extra.value=seen.has(old)?old:'';
 keywordList.disabled=!data.length;keywordList.value=seen.has(previous)?previous:'';syncKeywordLabel();
}
function syncKeywordLabel(){
 const selected=keywordList.selectedOptions[0];
 adv70.querySelector('summary').textContent='Разширени филтри'+(keywordList.value&&selected?' · '+selected.text:'');
}
function clearKeyword(){$('keyword74').value='';keywordList.value='';syncKeywordLabel()}
keywordList.onchange=()=>{syncKeywordLabel();render()};
const labPhone=matchMedia('(max-width:960px)');
const labSection=$('labSection');

for(const b of document.querySelectorAll('.views button:not(#reportsBtn)')){
 labSection.add(new Option(b.textContent,b.id.slice(0,-3)));
}
labSection.add(new Option('Речник','dictionary'));
labSection.onchange=()=>$(labSection.value+'Btn').click();
reports74.bind();
function switchView(){
 if(location.hash==='#reports')history.replaceState(null,'',location.pathname+location.search+'#charts');
 if(location.hash==='#dictionary'){
  history.replaceState(null,'','#'+(view==='charts'&&layout71==='compact'?'dynamics':view));
  openLex72();return
 }
 layout71=location.hash==='#dynamics'?'compact':'table';window.syncTabs161?.();
 if(location.hash==='#compare-graphs')history.replaceState(null,'','#compare');
 view=location.hash==='#overview'?'overview':location.hash==='#reports'?'reports':['#compare','#compare-graphs'].includes(location.hash)?'compare':location.hash==='#other'?'other':location.hash==='#imaging'?'imaging':['','#charts','#dynamics','#records'].includes(location.hash)?'charts':'records';labSection.value=view;
 $('reset').hidden=view==='reports';
 if(labPhone.matches){$('mcViewPanel').hidden=true;settings70.setAttribute('aria-expanded','false')}
 document.body.classList.toggle('home97',view==='overview');for(const id of ['overview','reports','records','charts','imaging','other','compare'])$(id).hidden=view!==id;for(const [id,v] of [['overviewBtn','overview'],['reportsBtn','reports'],['chartsBtn','charts'],['imagingBtn','imaging'],['otherBtn','other'],['compareBtn','compare']])$(id).setAttribute('aria-pressed',String(view===v));$('status').hidden=!['reports','records','charts','compare'].includes(view);$('groupLabel').hidden=view!=='records';document.querySelector('.primary-record-filters').hidden=!['records','charts'].includes(view);document.querySelector('.display-controls').hidden=!['records','charts'].includes(view);document.querySelector('.filters').hidden=['overview','imaging','other','dictionary','compare'].includes(view);$('printScale').value=printSettings[view];document.documentElement.style.setProperty('--print-scale',Number(printSettings[view])/100);for(const id of ['showGraph','showTable','cols','groupMode'])$(id).closest('label').hidden=view!=='charts';if(view==='imaging')renderImaging();else if(view==='other')renderOther();else if(view==='dictionary')loadDictionary();else if(view==='compare')window.renderCompare?.();else render();syncDisclosure()}
for(const [id,hash] of [['overviewBtn','overview'],['reportsBtn','reports'],['chartsBtn','dynamics'],['imagingBtn','imaging'],['otherBtn','other'],['compareBtn','compare']])$(id).onclick=()=>{location.hash=hash;switchView()};window.addEventListener('hashchange',switchView);for(const id of ['groupMode','showGraph','showTable','showRefs','cols','recordGroup'])$(id).addEventListener('change',()=>{document.documentElement.style.setProperty('--cols',$('cols').value);render()});$('printScale').onchange=()=>{printSettings[view]=$('printScale').value;document.documentElement.style.setProperty('--print-scale',Number(printSettings[view])/100)};switchView();
const BRIDGE_URL='https://script.google.com/macros/s/AKfycbwFtV1chz3XA_Pzfhimsfofxs6UYAXSDIG3Ntcw2n09EtwzL_S9A1ILLYWT5tUh-Hob1w/exec';
const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
let frame, peer, peerOrigin, ready=false, pending=null, nextId=1;
let connectionTimer85;
function loading85(active){
 const refresh=$('refresh');
 refresh.disabled=active;
 refresh.setAttribute('aria-busy',String(active));
 $('progress85').hidden=!active;
}
function connect85(){
 clearTimeout(connectionTimer85);
 loading85(true);
 connectionTimer85=setTimeout(()=>{
  if(ready)return;if($('stamp96')&&!allRows92.length)$('stamp96').textContent='Няма връзка с Google Sheets';
  loading85(false);
  $('status').textContent='Няма връзка с Google Sheets. Натисни „Обнови данните“, за да опиташ отново.';
 },30000);
 frame.src=BRIDGE_URL+'?mcbridge='+encodeURIComponent(token);
}
function load(){
 if(!ready){$('status').textContent='Изчакване на Google…';return;}
 if(pending)return;
 clearTimeout(connectionTimer85);
 const id=nextId++;
 loading85(true);
 $('status').textContent='Обновяване…';
 pending={id,op:'read',timer:setTimeout(()=>{
  if(pending?.id!==id)return;
  pending=null;loading85(false);
  $('status').textContent='Google не отговори. Опитайте отново.';
 },15000)};
 try{
  (peer||frame.contentWindow).postMessage({token,id,op:'read',args:{version:'',gids:SHEETS}},peerOrigin||'*');
 }catch(err){
  clearTimeout(pending.timer);pending=null;loading85(false);
  $('status').textContent='Заявката не беше изпратена. Опитайте отново.';
 }
}
window.addEventListener('message',e=>{
 let m=e.data;
 if(!frame||!m||m.token!==token)return;
 if(!/^https:\/\/(?:script\.google\.com|[a-z0-9-]+(?:-script)?\.googleusercontent\.com)$/i.test(e.origin))return;
 if(m.hello){let w=e.source;for(let i=0;i<8&&w&&w!==frame.contentWindow;i++){const next=w.parent;if(next===w)break;w=next}if(w!==frame.contentWindow)return;peer=e.source;peerOrigin=e.origin;ready=true;load();return;}
 if(e.source!==peer)return;
 if(!pending||m.id!==pending.id)return;
 if(typeof m.error==='string' && /профилът на собственика|като собственик на таблицата/i.test(m.error)){
   m={...m,error:'Google Sheets използва стара версия на MCase. Нужно е обновяване на Google Apps Script до версия 49. Вход от посетителя не е нужен.'};
 }
 const reply=pending;clearTimeout(reply.timer);pending=null;
 if(reply.op==='write'){if(m.error)reply.reject(Error(m.error));else if(m.value!==true)reply.reject(Error(m.value?.message||'Записът не е потвърден.'));else reply.resolve(true);return;}
 try{if(m.error)throw Error(m.error);if(!Array.isArray(m.value?.grid))throw Error('Липсва grid в отговора.');parseOther(m.value);parseImaging(m.value.imaging?.grid||m.value.imaging||m.value.sheets?.["Образни изследвания"]?.grid||m.value.sheets?.["Образни изследвания"]);mcSnapshot=m.value;parse(m.value.grid);window.synced96?.(m.value.grid)}catch(err){$('status').textContent='Грешка: '+err.message}finally{loading85(false)}
});
frame=document.createElement('iframe');frame.style.display='none';frame.setAttribute('aria-hidden','true');
$('refresh').onclick=()=>{if(ready)load();else{$('status').textContent='Повторно свързване…';connect85()}};
$('status').textContent='Свързване с Google Sheets…';
connect85();document.body.append(frame);

const topNav=document.getElementById('top');const syncNav=()=>document.documentElement.style.setProperty('--nav-height',topNav.getBoundingClientRect().height+'px');syncNav();if(window.ResizeObserver)new ResizeObserver(syncNav).observe(topNav);const menus=[...topNav.querySelectorAll('details')];menus.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)menus.filter(x=>x!==d).forEach(x=>x.open=false)}));document.addEventListener('click',e=>{if(!topNav.contains(e.target))menus.forEach(d=>d.open=false)});
function syncSheetLink(){const a=document.querySelector('.google-records-link');if(!a)return;const gid=SHEETS[view]||SHEETS.laboratory;a.href='https://docs.google.com/spreadsheets/d/1e3NcWBTOAD7Ss1rET0ZYIfrqO8aTO37-B5RNR8FcCFI/edit?gid='+gid+'#gid='+gid;a.textContent='Google Sheets';}window.addEventListener('hashchange',syncSheetLink);syncSheetLink();

$('showNote').checked=false;
$('showNote').onchange=()=>render();
for(const id of ['showSource']){try{$(id).checked=localStorage.getItem('mc-'+id)==='true'}catch{}$(id).onchange=()=>{try{localStorage.setItem('mc-'+id,String($(id).checked))}catch{}render()}}document.documentElement.style.setProperty('--cols',$('cols').value);

const MC13_FIELDS=['day','kind','mat','marker','result','unit','grade','min','max','doc','source','note','keywords'];
const MC13_HEADER=MC13_FIELDS.map(k=>k==='keywords'?'Keywords':fields[k]);
function exportRecords96(rows,notes){
 return [MC13_HEADER,...rows.map(r=>MC13_FIELDS.map(k=>k==='note'&&!notes?'':r[k]??''))];
}
function encode96(values,snapshot,edit){
 const [day,kind,mat,marker,result,unit,grade,min,max,doc,source,note,keywords]=values;
 if(!day||!marker||!result)throw Error('Попълнете Дата, Показател и Резултат.');
 if(!mcDateText(day))throw Error('Невалидна дата. Използвайте ДД.ММ.ГГГГ.');
 const header=snapshot.grid[0].map(x=>normDict(x));
 const kw=header.findIndex(x=>['keywords','keywords -hidden','keywords - hidden','ключови думи'].includes(x));
 if(snapshot.writeProtocol==='mc13-v3'){
  if(kw<0&&keywords)throw Error('Добавете колона Keywords в Google Sheets и обновете данните.');
  return {values,edit,schema:'mc13-v3'};
 }
 const prior=kw>=0?String(edit?.cells?.[kw]??'').trim():'';
 if(keywords!==prior)throw Error('За промяна на Keywords е нужно обновяване на Google Apps Script. Записът не е изпратен.');
 if(snapshot.writeProtocol==='mc13-v2')return {values:['',mat,kind,day,marker,result,unit,grade,min,max,doc,source,note],edit};
 if(edit||header.includes('документ')||header.includes('№')||header.length<17)
  throw Error('Обновете Google Apps Script. Записът не е изпратен.');
 return {values:[mat,kind,'','',day,marker,'','',result,unit,grade,min,max,source,note,'',doc],edit};
}
let mcEditing=null,mcWriting=false,mcRefLoading=null,mcSaveTimer=null;
function editRecordButton(r){const b=E('button','Редактирай');b.type='button';b.className='mc-edit-record';b.onclick=()=>openRecord(r);return b}
function formField(k){return $('recordForm').elements.namedItem(k==='min'?'lo':k==='max'?'hi':k)}
function openRecord(r=null){
 if(!mcSnapshot||!ready){$('status').textContent='Първо обновете данните от Google Sheets.';return}
 const form=$('recordForm');form._mcReferenceAbort?.abort();form.reset();$('notePanel').open=false;$('mc-reference-panel')?.remove();$('recordError').textContent='';
 mcEditing=r?{sid:mcSnapshot.sid,row:mcSnapshot.start+r._pos,head:mcSnapshot.grid[0],cells:mcSnapshot.grid[r._pos]}:null;
 for(const k of MC13_FIELDS){const f=formField(k);f.value=(k==='unit'&&r?.originalUnit)||r?.[k]||'';if(k==='day'&&!r){const now=new Date();f.value=[String(now.getDate()).padStart(2,'0'),String(now.getMonth()+1).padStart(2,'0'),now.getFullYear()].join('.')}}
 const terms=new Set(allRows92.flatMap(x=>String(x.keywords||'').split(/[;,|\n]/).map(t=>t.trim()).filter(Boolean)));
 $('recordKeywords').replaceChildren(...[...terms].sort(alpha).map(v=>new Option(v,v)));
 const canWriteKeywords=mcSnapshot.writeProtocol==='mc13-v3'&&mcSnapshot.grid[0].some(x=>['keywords','keywords -hidden','keywords - hidden','ключови думи'].includes(normDict(x)));
 formField('keywords').readOnly=true;
 formField('keywords').defaultValue=r?.keywords||'';
 $('keywordHelp96').textContent='Архивни Keywords. Категориите се определят автоматично от показателя.';
 $('recordTitle').textContent=r?'Редактиране на запис':'Нов запис';$('recordRef').hidden=!!r;
 for(const [id,k] of [['recordMarkers','marker'],['recordMaterials','mat'],['recordTypes','kind'],['recordUnits','unit'],['recordSources','source']]){
 const list=$(id);list.replaceChildren(...[...new Set(allRows92.map(x=>x[k]).filter(Boolean))].sort(alpha).map(v=>new Option(v,v)))}
 initRecord91(!!r);$('recordDialog').showModal();formField('marker').focus();
}
function writeRecord(values,edit){
 const args=encode96(values,mcSnapshot,edit);
 if(!ready||!peer||pending)return Promise.reject(Error('Връзката е заета или не е готова. Обновете.'));
 const id=nextId++;
 return new Promise((resolve,reject)=>{
 pending={id,op:'write',resolve,reject,timer:setTimeout(()=>{pending=null;reject(Error('Няма потвърждение от Google. Обновете и проверете дали записът е добавен преди повторен опит.'))},45000)};
 peer.postMessage({token,id,op:'write',args},peerOrigin)
 })
}
function lazyRef(){
 if(window.MCaseReferenceIntegration&&window.MCaseReference?.exactCode)return Promise.resolve();
 if(!mcRefLoading){const script=src=>new Promise((resolve,reject)=>{const t=document.createElement('script');t.src=src;t.onload=resolve;t.onerror=()=>reject(Error('Речникът не е зареден.'));document.head.append(t)});
 mcRefLoading=script('../rechnik/data.js?v=173').then(()=>script('../rechnik/module.js?v=181')).then(()=>script('../rechnik/integration.js?v=181')).catch(e=>{mcRefLoading=null;throw e})}
 return mcRefLoading
}
$('recordRef').onclick=async()=>{const btn=$('recordRef');btn.disabled=true;try{await lazyRef();if($('recordDialog').open&&!mcEditing){window.MCaseReferenceIntegration.mount($('recordForm'),{editing:false});const panel=$('mc-reference-panel');if(panel)panel.open=true;btn.hidden=true}}catch(e){$('recordError').textContent=e.message}finally{btn.disabled=false}};
$('newRecord').onclick=()=>openRecord();
$('recordCancel').onclick=()=>{if(!mcWriting)$('recordDialog').close()};
$('recordDialog').addEventListener('cancel',e=>{if(mcWriting)e.preventDefault()});
$('recordForm').onsubmit=async e=>{
 e.preventDefault();if(mcWriting)return;
 const values=MC13_FIELDS.map(k=>k==='keywords'&&formField(k).readOnly?formField(k).defaultValue:formField(k).value.trim());mcWriting=true;$('recordSave').disabled=true;$('recordCancel').disabled=true;
 $('recordError').textContent='Записване в Google Sheets…';
 try{await writeRecord(values,mcEditing);$('recordDialog').close();$('saveStatus').textContent='Запазено в Google Sheets.';$('saveStatus').hidden=false;clearTimeout(mcSaveTimer);mcSaveTimer=setTimeout(()=>$('saveStatus').hidden=true,7000);load()}
 catch(err){$('recordError').textContent='Не е потвърдено: '+err.message}
 finally{mcWriting=false;$('recordSave').disabled=false;$('recordCancel').disabled=false}
};

syncDisclosure();

if(initialLex72)openLex72();else loadDictionary();
