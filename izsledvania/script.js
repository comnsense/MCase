if(!location.hash)history.replaceState(null,'',location.pathname+location.search+'#dynamics');
const SHEETS={laboratory:1147732343,imaging:1488035205,other:427727208};

const $=id=>document.getElementById(id), E=(tag,t)=>{const e=document.createElement(tag);e.textContent=t??'';return e};let data=[],view=['#charts','#dynamics'].includes(location.hash)?'charts':'records';const fields={'day': 'Дата', 'kind': 'Вид', 'mat': 'Материал', 'marker': 'Показател', 'unit': 'Единица', 'result': 'Резултат', 'grade': 'Оценка', 'min': 'MIN', 'max': 'MAX', 'doc': 'Документ', 'source': 'Източник', 'note': 'Бележка'};const typedFilters=new Set(['result','min','max','doc','note']);let mcSnapshot=null;
// Resolve old rows with Date and Material reversed; preserve the raw Sheets row for editing.
function mcDateText(value){
 const t=String(value??'').trim(), iso=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), bg=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
 if(!iso&&!bg)return '';
 const [y,m,d]=iso?[+iso[1],+iso[2],+iso[3]]:[+bg[3],+bg[2],+bg[1]];
 const dt=new Date(Date.UTC(y,m-1,d));
 return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?[String(d).padStart(2,'0'),String(m).padStart(2,'0'),y].join('.'):'';
}
let mcSwapped=0;
function normalizeMCRow(r){
 const inDate=mcDateText(r.day),inMaterial=mcDateText(r.mat);
 if(!inDate&&inMaterial&&!/[0-9]/.test(r.day)){[r.day,r.mat]=[inMaterial,r.day];mcSwapped++}
 else if(inDate)r.day=inDate;
 return r;
}
function parse(grid){if(!Array.isArray(grid)||!Array.isArray(grid[0]))throw Error('Празна таблица');let h=grid[0].map(x=>String(x??'').replace(/^\uFEFF/,'').trim().toLowerCase());let ix=(...names)=>names.map(n=>h.indexOf(n)).find(i=>i>=0)??-1;let map={serial:ix('№','номер','no'),doc:ix('документ','№ резултат','номер на резултат','№ на резултат'),day:ix('дата'),mat:ix('материал'),kind:ix('вид'),marker:ix('показател'),result:ix('резултат'),unit:ix('единица'),grade:ix('оценка'),source:ix('източник'),min:ix('min','референтни стойности min'),max:ix('max','референтни стойности max'),note:ix('бележка'),keywords:ix('keywords','keywords -hidden','keywords - hidden','ключови думи')};if(map.marker<0||map.result<0||map.day<0)throw Error('Липсват заглавия Показател и Резултат');bloodLoaded=true;mcSwapped=0;data=grid.slice(1).map((r,i)=>({...Object.fromEntries(Object.entries(map).map(([k,j])=>[k,String(r[j]??'').trim()])),_pos:i+1})).map(normalizeMCRow).filter(r=>r.marker&&r.result);for(const [k,label] of Object.entries(fields)){if(typedFilters.has(k))continue;let s=$(k),previous=s.value;s.replaceChildren(new Option(label+' · Всички',''),...[...new Set(data.map(r=>r[k]).filter(Boolean))].sort((a,b)=>k==='day'?dateKey(a)-dateKey(b):alpha(a,b)).map(v=>new Option(v,v)));if([...s.options].some(o=>o.value===previous))s.value=previous}render()}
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
 const groups=new Map(), query=$('pickSearch').value.trim().toLowerCase();
 for(const r of rows){
   const name=r.marker, key=pickKey(r);
   if(!groups.has(name))groups.set(name,{keys:new Set(),count:0,match:false});
   const g=groups.get(name);g.keys.add(key);g.count++;
   if(!query||matchesSearch(r,query))g.match=true;
 }
 const list=$('pickList'), fragment=document.createDocumentFragment();
 for(const [name,g] of [...groups].sort(([a],[b])=>alpha(a,b))){
   const keys=[...g.keys], selected=keys.filter(k=>picked===null||picked.has(k)).length;
   if(!g.match||($('pickOnly').checked&&!selected))continue;
   const label=E('label');label.className='marker-pill';
   const c=E('input');c.type='checkbox';c.checked=selected===keys.length;c.indeterminate=selected>0&&selected<keys.length;
   c.onchange=()=>{
     if(picked===null)picked=new Set(data.map(pickKey));
     for(const r of data)if(r.marker===name){if(c.checked)picked.add(pickKey(r));else picked.delete(pickKey(r))}
     render();
   };
   const title=E('span',name), count=E('small',String(g.count));
   count.className='marker-count';label.title=name+' · '+g.count+' записа';
   label.append(c,title,count);fragment.append(label);
 }
 list.replaceChildren(fragment);
 if(!list.children.length)list.append(E('p','Няма съвпадащи показатели.'));
}

$('pickSearch').oninput=()=>updatePicker(filteredRows());$('pickOnly').onchange=()=>updatePicker(filteredRows());$('pickAll').onclick=()=>{picked=null;render()};$('pickNone').onclick=()=>{picked=new Set();render()};$('pickApply').onclick=()=>{$('picker').open=false;render()};
function matchesSearch(r,q){if(!q)return true;
 const words=normDict([...Object.keys(fields).map(k=>r[k]),r.keywords,...(dictMatch(r)||[])].join(' '));
 return normDict(q).split(' ').every(word=>words.includes(word));}
function newestFirst(a,b){
 return dateKey(b.day)-dateKey(a.day)||(b._pos||0)-(a._pos||0);
}
function reportPeriod(){
 const from=$('reportFrom').valueAsNumber,to=$('reportTo').valueAsNumber;
 const invalid=from>to;
 $('reportError').textContent=invalid?'Началната дата е след крайната.':'';
 if(invalid)return ()=>false;
 if(isNaN(from)&&isNaN(to))return ()=>true;
 return row=>{
   const day=dateKey(row.day);
   return !!day&&(isNaN(from)||day>=from)&&(isNaN(to)||day<=to);
 };
}
function clearPeriod(){ $('reportFrom').value=$('reportTo').value=''; }
for(const id of ['reportFrom','reportTo'])$(id).onchange=()=>{$('day').value='';render()};
$('reportAll').onclick=()=>{clearPeriod();$('day').value='';render()};
function filteredRows(){
 const inPeriod=reportPeriod();
 const q=$('q').value.trim().toLowerCase();
 const tests=Object.keys(fields).filter(k=>$(k).value.trim()).map(k=>{
  const v=$(k).value.trim();
  if(!typedFilters.has(k))return r=>r[k]===v;
  if(['result','min','max'].includes(k)){
   const decimal=x=>String(x).trim().replace(',','.');
   const num=decimal(v);
   return r=>!!r[k]&&(decimal(r[k])===num||(Number.isFinite(Number(num))&&Number(decimal(r[k]))===Number(num)));
  }
  return r=>normDict(r[k]).includes(normDict(v));
 });
 const rows=data.filter(r=>inPeriod(r)&&tests.every(test=>test(r))&&matchesSearch(r,q));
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
function render(){if(view==='blood')return renderBlood();let rs=filteredRows();updatePicker(rs);rs=rs.filter(r=>picked===null||picked.has(pickKey(r)));if(view==='records')renderRecords(rs);if(data.length)$('status').textContent=rs.length+' / '+data.length+' записа'+(mcSwapped?' · '+mcSwapped+' реда с разменени дата и материал (поправени при показване)':'');if(view==='charts')renderCharts(rs);if(view==='dictionary')renderDictionary();if(view==='compare')window.renderCompare?.()}
for(const k of Object.keys(fields))$(k)[typedFilters.has(k)?'oninput':'onchange']=render;$('day').onchange=()=>{clearPeriod();render()};$('q').oninput=render;$('reset').onclick=()=>{$('bloodDay').value='';clearPeriod();gradeMode='all';syncGradePills();$('q').value='';$('dictSearch').value='';picked=null;$('pickSearch').value='';$('pickOnly').checked=false;for(const k of Object.keys(fields))$(k).value='';render()};

function dateKey(s){if(/^\d{1,2}\.\d{4}$/.test(s)){const [m,y]=s.split('.');return Date.UTC(+y,+m-1,1)}const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?Date.UTC(+m[3],+m[2]-1,+m[1]):Date.parse(s)||0}
function num(s){const t=String(s??'').trim();return /^[-+]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):NaN}
function badge(r){
 const c=gradeClass(r),labels={normal:'В норма',low:'Под нормата',high:'Над нормата',out:'Извън норма',unknown:'Без оценка'};
 const b=E('span',labels[c]);b.className='badge '+c;
 if(r.grade)b.title='Оценка в източника: '+r.grade;
 return b;
}
// Shape-preserving cubic interpolation: no artificial extrema between measurements.
function smoothChartPath(points){
 if(!points.length)return '';
 let path='M'+points[0].join(' ');
 const slopes=points.slice(1).map((p,i)=>{const dx=p[0]-points[i][0];return dx>0?(p[1]-points[i][1])/dx:null});
 const tangents=points.map((_,i)=>{
   if(i===0)return slopes[0]??0;
   if(i===points.length-1)return slopes[i-1]??0;
   const a=slopes[i-1],b=slopes[i];
   if(a===null||b===null||a*b<=0)return 0;
   return 2*a*b/(a+b);
 });
 for(let i=0;i<points.length-1;i++){
   const [x,y]=points[i], [nx,ny]=points[i+1], dx=nx-x, slope=slopes[i];
   if(!dx||slope===null||!slope){path+=' L'+nx+' '+ny;continue}
   let m=tangents[i], n=tangents[i+1];
   const norm=Math.hypot(m/slope,n/slope);
   if(norm>3){m*=3/norm;n*=3/norm}
   const clamp=v=>Math.max(Math.min(y,ny),Math.min(Math.max(y,ny),v));
   path+=' C'+[x+dx/3,clamp(y+m*dx/3),nx-dx/3,clamp(ny-n*dx/3),nx,ny].join(' ');
 }
 return path;
}
let chartId=0;
function makeCard(rows,zoom=false){
 const a=E('article');a.className='chartcard';
 const top=E('div');top.className='top';top.append(E('h3',rows[0].marker),dictButton(rows[0]));
 if(!zoom&&rows.length>=2){const b=E('button','Увеличи');b.className='chart-zoom';b.onclick=()=>{$('zoomContent').replaceChildren(makeCard(rows,true));$('zoomDialog').showModal()};top.append(b)}
 a.append(top);
 const last=rows.at(-1),v=E('div',last.result+' '+last.unit);v.className='latest';
 const meta=E('div',[last.mat,last.kind].filter(Boolean).join(' · '));meta.className='chart-meta';
 const result=E('div');result.className='chart-result';
 const stamp=E('div');stamp.className='chart-stamp';stamp.append(E('small',last.day+' '),badge(last),deviation(last));result.append(v,stamp);a.append(meta,result);
 const pts=rows.filter(r=>Number.isFinite(num(r.result)));
 if((zoom||$('showGraph').checked) && pts.length>1){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
   svg.classList.add('chart-plot');svg.setAttribute('viewBox','0 0 440 184');
   svg.setAttribute('role','group');svg.setAttribute('aria-label',rows[0].marker+' – графика на измерванията. Линията е интерполация между точките.');
   const vals=pts.map(r=>num(r.result)),bounds=$('showRefs').checked?[num(last.min),num(last.max)].filter(Number.isFinite):[];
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
   const path=smoothChartPath(xy);
   if(t1!==t0)el('path',{d:path+' L'+xy.at(-1)[0]+' '+B+' L'+xy[0][0]+' '+B+' Z',fill:'url(#'+id+')',stroke:'none'});
   for(const bound of bounds){const y=Y(bound);el('line',{x1:L,x2:R,y1:y,y2:y,stroke:'#6f9c86','stroke-dasharray':'4 3','stroke-width':'.9'})}
   el('path',{d:path,stroke:'#187e94','stroke-width':2,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
   const detail=E('div');detail.className='pointdetail';detail.hidden=true;const dots=[];
   xy.forEach((p,i)=>{
     const r=pts[i],c=el('circle',{cx:p[0],cy:p[1],r:zoom?3.2:2.6,stroke:'#fff','stroke-width':'.9',fill:({low:'#285c91',high:'#b54462',normal:'#08735b',out:'#b54462',unknown:'#607985'})[gradeClass(r)]});
     const title=el('title',{},r.day+': '+r.result+' '+r.unit,c);dots.push(c);c.setAttribute('role','button');c.setAttribute('tabindex','0');c.setAttribute('aria-label',title.textContent);
     const choose=()=>{dots.forEach(d=>d.setAttribute('aria-pressed',String(d===c)));detail.hidden=false;detail.replaceChildren(E('strong',r.day+' · '+r.result+' '+r.unit),optional(r,'source'),badge(r),deviation(r),optional(r,'note'))};
     c.onclick=choose;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}};
   });
   const showDate=t=>new Date(t).toLocaleDateString('bg-BG',{day:'2-digit',month:'2-digit',timeZone:'UTC'}).replace(/\.$/,'');
   const ticks=t0===t1?[[L+(R-L)/2,t0,'middle']]:[[L,t0,'start'],[(L+R)/2,(t0+t1)/2,'middle'],[R,t1,'end']];
   for(const [x,t,anchor] of ticks)el('text',{x,y:174,'font-size':10,fill:'#667984','text-anchor':anchor},showDate(t));
   a.append(svg,detail);
 }
const wrap=E('div');wrap.className='mini';const table=E('table'),head=table.createTHead().insertRow();for(const t of (zoom?['Дата','Показател','Резултат','Ед.','Оценка','Източник','Бележка']:['Дата','Резултат','Ед.','Оценка','Източник','Материал','Бележка']).filter(t=>t!=='Източник'||visible('source')).filter(t=>t!=='Бележка'||visible('note')))head.append(E('th',t));const body=table.createTBody();for(const r of rows){const tr=body.insertRow();for(const k of (zoom?['day','marker','result','unit','grade','source','note']:['day','result','unit','grade','source','mat','note']).filter(visible)){const td=tr.insertCell();if(k==='grade')td.append(badge(r));else td.textContent=r[k]||'—'}}wrap.append(table);if(zoom||$('showTable').checked)a.append(wrap);const refs=E('div');refs.className='refs';refs.append(E('strong','Референтни стойности'));if(last.min||last.max)refs.append(E('span',' · '+(last.min||'—')+' – '+(last.max||'—')+' '+last.unit+' · '+last.day));if((zoom||$('showRefs').checked) && refs.children.length>1)a.append(refs);return a}
function deviation(r){const v=num(r.result),lo=num(r.min),hi=num(r.max);let b=E('small');b.className='deviation';if(Number.isFinite(v)){if(Number.isFinite(lo)&&v<lo&&lo!==0)b.textContent=' ↓ '+((lo-v)/Math.abs(lo)*100).toLocaleString('bg-BG',{maximumFractionDigits:1})+'% под MIN';else if(Number.isFinite(hi)&&v>hi&&hi!==0)b.textContent=' ↑ '+((v-hi)/Math.abs(hi)*100).toLocaleString('bg-BG',{maximumFractionDigits:1})+'% над MAX';}return b}function groupAllowed(g){return view!=='charts'||$('groupMode').checked||g.length>=2}
function renderRecords(rs){
 if($('recordGroup').value==='date'){const groups=new Map();for(const r of rs){if(!groups.has(r.day))groups.set(r.day,[]);groups.get(r.day).push(r)}$('records').replaceChildren(...[...groups].sort((a,b)=>dateKey(b[0])-dateKey(a[0])).map(([day,g])=>{const a=E('article');a.className='recordcard';a.append(E('h3',day));const w=E('div');w.className='mini';const t=E('table');const h=t.createTHead().insertRow();for(const k of ['Показател','Резултат','Оценка',...(visible('source')?['Източник']:[]),...(visible('note')?['Бележка']:[]),'Документ',''])h.append(E('th',k));for(const r of g.sort((a,b)=>alpha(a.marker,b.marker))){const tr=t.insertRow();tr.insertCell().append(E('span',r.marker),dictButton(r));tr.insertCell().textContent=r.result+' '+r.unit;tr.insertCell().append(badge(r),deviation(r));if(visible('source'))tr.insertCell().textContent=r.source;if(visible('note'))tr.insertCell().textContent=r.note;tr.insertCell().textContent=r.doc||'—';tr.insertCell().append(editRecordButton(r))}w.append(t);a.append(w);return a}));return;}

 const groups=new Map();for(const r of rs){const key=JSON.stringify([r.marker,r.unit,r.mat]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 const singles=[...groups.values()].filter(g=>g.length===1).sort((a,b)=>alpha(a[0].marker,b[0].marker));
 const cards=[...groups.values()].filter(g=>g.length>1).sort((a,b)=>a[0].marker.localeCompare(b[0].marker,'bg')).map(g=>{g.sort(newestFirst);const a=E('article');a.className='recordcard';const top=E('div');top.className='top';top.append(E('h3',g[0].marker),dictButton(g[0]),E('small',g.length+' записа · '+[g[0].unit,g[0].mat].filter(Boolean).join(' · ')));a.append(top);const wrap=E('div');wrap.className='mini';const table=E('table'),head=table.createTHead().insertRow();for(const t of ['Дата','Резултат','Оценка',...(visible('source')?['Източник']:[]),...(visible('note')?['Бележка']:[]),'Документ','Инфо',''])head.append(E('th',t));const body=table.createTBody();for(const r of g){const tr=body.insertRow();for(const k of ['day','result','grade','source','note'].filter(visible)){const td=tr.insertCell();if(k==='grade')td.append(badge(r));else td.textContent=r[k]||'—'}tr.insertCell().textContent=r.doc||'—';const b=E('button','Виж');b.className='info';b.onclick=()=>{$('details').replaceChildren(E('h2',r.marker),...['Дата: '+r.day,'Резултат: '+r.result+' '+r.unit,'Референтни стойности: '+(r.min||'—')+' – '+(r.max||'—'),'Документ: '+(r.doc||'—'), ...(visible('note')?['Бележка: '+(r.note||'—')]:[]),...(visible('source')?['Източник: '+(r.source||'—')]:[])].map(t=>E('p',t)));$('detail').showModal()};tr.insertCell().append(b);tr.insertCell().append(editRecordButton(r))}wrap.append(table);a.append(wrap);const last=g[0];if($('showRefs').checked&&(last.min||last.max)){const ref=E('div','Референтни стойности · '+(last.min||'—')+' – '+(last.max||'—')+' '+last.unit+' · '+last.day);ref.className='refs';a.append(ref)}a.append(deviation(last));return a});if(singles.length)cards.unshift(singleTable(singles));$('records').replaceChildren(...cards);if(!cards.length)$('records').append(E('p','Няма записи по избраните филтри.'));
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
 for(const name of columns)head.append(E('th',name));
 for(const [r] of groups){
  const row=body.insertRow();
  const marker=row.insertCell();marker.append(E('strong',r.marker),E('small',[r.mat,r.kind].filter(Boolean).join(' · ')));
  row.insertCell().textContent=r.day;
  row.insertCell().textContent=[r.result,r.unit].filter(Boolean).join(' ');
  row.insertCell().append(badge(r));
  if($('showRefs').checked)row.insertCell().textContent=(r.min||r.max)?(r.min||'—')+' – '+(r.max||'—')+' '+r.unit:'—';
  for(const key of ['source','note'])if(visible(key))row.insertCell().textContent=r[key]||'—';
  row.insertCell().textContent=r.doc||'—';row.insertCell().append(editRecordButton(r));
 }
 wrap.append(table);block.append(E('h2','Единични записи · '+groups.length),wrap);return block;
}
function renderCharts(rs){
 const groups=new Map();
 for(const r of rs){const key=pickKey(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 const ordered=[...groups.values()].sort((a,b)=>alpha(a[0].marker,b[0].marker));
 const single=ordered.filter(g=>g.length===1&&groupAllowed(g));
 const multiple=ordered.filter(g=>g.length>=2);
 const root=$('charts');root.replaceChildren();
 for(const [label,items] of [['Единични записи',single],['Динамики с два или повече записа',multiple]]){
   if(!items.length)continue;
   if(items===single){root.append(singleTable(single));continue;}
   const h=E('h2',label);h.className='chart-group-heading';root.append(h);
   for(const g of items)root.append(makeCard(g.sort((a,b)=>newestFirst(b,a))));
 }
 if(!root.children.length)root.append(E('p','Няма резултати по избраните филтри.'));
}

const printSettings={records:'100',charts:'100',imaging:'100',other:'100',dictionary:'100',compare:'100',blood:'100'};
let imagingRows=[];function renderImaging(){const root=$('imaging');root.replaceChildren();if(!imagingRows.length){root.append(E('p','Няма заредени образни изследвания. Необходим е отговор от Google Sheets с листа „Образни изследвания“.'));return;}for(const r of [...imagingRows].sort((a,b)=>dateKey(b.day)-dateKey(a.day))){const a=E('article');a.className='timeline';a.append(E('small',r.day+' · '+r.source),E('h3',r.kind),E('p',r.note));if(r.size)a.append(E('small','Дълга ос: '+r.size+' cm'));root.append(a)}}
function parseImaging(grid){if(!Array.isArray(grid)||!Array.isArray(grid[0]))return;const h=grid[0].map(x=>String(x).trim().toLowerCase());const ix=(...n)=>n.map(x=>h.indexOf(x)).find(x=>x>=0)??-1;imagingRows=grid.slice(1).map(r=>Object.fromEntries(Object.entries({day:ix('дата или период','дата'),kind:ix('изследване','вид'),note:ix('описана находка','находка'),source:ix('източник'),size:ix('дълга ос (cm)')}).map(([k,i])=>[k,String(r[i]??'')]))).filter(r=>r.day||r.kind);renderImaging()}

let otherSheets=[];function renderOther(){const root=$('other');root.replaceChildren();if(!otherSheets.length){root.append(E('p','Няма заредени други изследвания.'));return}const cols=['Дата','Показател','Резултат','Единица','Оценка','MIN','MAX','Източник','Бележка','Локация','№ Резултат'];const aliases={'Дата':['дата или период'],'MIN':['референтни стойности min'],'MAX':['референтни стойности max'],'№ Резултат':['номер на резултат','№ резултат','№ на резултат']};const norm=x=>String(x??'').replace(/^\uFEFF/,'').trim().toLowerCase().replace(/\s+/g,' ');for(const [name,grid] of otherSheets){const a=E('article');a.className='extra-table';a.append(E('h3',name));const headers=grid[0].map(norm);const indices=cols.map(c=>[c,...(aliases[c]||[])].map(x=>headers.indexOf(norm(x))).find(i=>i>=0)??-1);const t=E('table'),h=t.createTHead().insertRow();for(const c of cols.filter(c=>c!=='Източник'||visible('source')).filter(c=>c!=='Бележка'||visible('note')))h.append(E('th',c));const body=t.createTBody();for(const r of grid.slice(1).sort((a,b)=>alpha(a[indices[1]],b[indices[1]])||dateKey(String(a[indices[0]]))-dateKey(String(b[indices[0]])))){if(!r.some(c=>String(c??'').trim()))continue;const tr=body.insertRow();for(const [j,i] of indices.entries()){if(cols[j]==='Източник'&&!visible('source')||cols[j]==='Бележка'&&!visible('note'))continue;tr.insertCell().textContent=i<0?'':r[i]??''}}const w=E('div');w.className='mcase-table-scroll';w.append(t);a.append(w);root.append(a)}}
function parseOther(value){const entries=Object.entries(value.sheets||{}).filter(([n])=>/други|микробиолог|хистолог|генетич|молекуляр/i.test(n));if(value.other)entries.push(['Други',value.other]);if(value.microbiology)entries.push(['Микробиология',value.microbiology]);otherSheets=entries.map(([n,v])=>[n,v?.grid||v]).filter(([n,g])=>Array.isArray(g)&&Array.isArray(g[0]));renderOther()}
let dictionaryGrid=null, dictionaryLoading=false;
const normDict=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('bg').trim().replace(/\s+/g,' ');
function dictEntries(){return (dictionaryGrid||[]).slice(1).filter(r=>r[0]).sort((a,b)=>alpha(a[0],b[0]));}
const dictCache=new Map();function dictMatch(r){const k=pickKey(r)+':'+r.kind;if(dictCache.has(k))return dictCache.get(k);const v=findDict(r);dictCache.set(k,v);return v;}function findDict(r){const name=normDict(r.marker),mat=normDict(r.mat),kind=normDict(r.kind);const compatible=d=>(!mat||!d[3]||normDict(d[3])===mat)&&(!kind||!d[4]||normDict(d[4])===kind);const exact=dictEntries().filter(d=>compatible(d)&&normDict(d[0])===name);if(exact.length)return exact.length===1?exact[0]:null;const alias=dictEntries().filter(d=>compatible(d)&&[d[2],d[9]].join(';').split(';').some(k=>normDict(k)===name));return alias.length===1?alias[0]:null;}
function dictButton(){return document.createDocumentFragment();}
function openDictRecords(d,hash){$('q').value='';$('dictSearch').value='';for(const k of Object.keys(fields))$(k).value='';picked=new Set(data.filter(r=>dictMatch(r)===d).map(pickKey));$('groupMode').checked=true;location.hash=hash;switchView();}
function renderDictionary(){document.querySelectorAll('.quick-filters [data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===$('dictHas').value)));const root=$('dictTable');root.replaceChildren();if(!dictionaryGrid?.length)return;const q=normDict($('dictSearch').value);let count=0;for(const d of dictEntries()){const matches=data.filter(r=>dictMatch(r)===d);if(!normDict(d.join(' ')).includes(q)||[['dictMat',3],['dictKind',4],['dictCat',5]].some(([id,i])=>$(id).value&&$(id).value!==d[i])||($('dictHas').value==='yes'&&!matches.length)||($('dictHas').value==='no'&&matches.length))continue;const card=E('article');card.className='dict-card';const meta=E('div',[d[3],d[4],d[5]].filter(Boolean).join(' · '));meta.className='dict-meta';card.append(meta,E('h3',d[0]),E('p',d[1]),E('small',[d[9],d[10]].filter(Boolean).join(' · ')));if(d[6]){const note=E('details');note.append(E('summary','За случая'),E('p',d[6]));card.append(note)}
const actions=E('div');actions.className='dict-actions';const n=E('small',matches.length+' записа');actions.append(n);const ref=E('a','Референтни стойности ↗');ref.className='dict-action-reference';ref.href='../rechnik/?q='+encodeURIComponent(d[0]);actions.append(ref);if(matches.length)for(const [label,hash] of [['Записи','records'],['Динамика','dynamics']]){const btn=E('button',label);btn.className='dict-action-'+hash;btn.onclick=()=>openDictRecords(d,hash);actions.append(btn)}card.append(actions);root.append(card);count++}$('dictStatus').textContent=count+' / '+dictEntries().length+' показателя · '+(data.length?'съпоставка със заредените записи':'лабораторните записи още не са заредени');if(!count)root.append(E('p','Няма съвпадения.'));}
function setupDictFilters(){for(const [id,i,label] of [['dictMat',3,'Материал'],['dictKind',4,'Вид'],['dictCat',5,'Категория']])$(id).replaceChildren(new Option(label+' · Всички',''),...[...new Set(dictEntries().map(d=>d[i]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'bg')).map(v=>new Option(v,v)));}
async function loadDictionary(){if(dictionaryGrid){renderDictionary();return}if(dictionaryLoading)return;dictionaryLoading=true;$('dictStatus').textContent='Зареждане…';try{let raw='';for(const url of ['../rechnik/rechnik.tsv?v=55','./rechnik.tsv?v=55']){try{const response=await fetch(url,{cache:'no-cache'});if(!response.ok)continue;const candidate=await response.text();if(!/^\s*</.test(candidate)&&candidate.includes('\t')){raw=candidate;break}}catch{}}if(!raw)throw Error('Очаква се TSV');dictionaryGrid=raw.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).map(line=>line.split('\t'));if(dictionaryGrid[0][2]==='Материал')dictionaryGrid=dictionaryGrid.map(r=>[r[0],r[1],r[4],r[2],r[3],'']);dictCache.clear();setupDictFilters();if(view==='dictionary')renderDictionary();if(['records','charts'].includes(view))render()}catch(e){$('dictStatus').textContent='Речникът не е зареден. Проверете ../rechnik/rechnik.tsv. '+e.message}finally{dictionaryLoading=false}}
const df=E('div');df.id='dictFilters';for(const id of ['dictMat','dictKind','dictCat','dictHas']){const sel=E('select');sel.id=id;sel.setAttribute('aria-label',({'dictMat':'Материал','dictKind':'Вид','dictCat':'Категория','dictHas':'Наличие на записи'})[id]);sel.onchange=renderDictionary;df.append(sel)}$('dictSearch').after(df);$('dictHas').replaceChildren(new Option('Всички показатели',''),new Option('Със записи','yes'),new Option('Без записи','no'));$('dictSearch').oninput=()=>{$('q').value=$('dictSearch').value;picked=null;renderDictionary()};$('q').oninput=()=>{$('dictSearch').value=$('q').value;picked=null;render()};
const quick=E('div');quick.className='quick-filters';for(const [label,val] of [['Всички',''],['Със записи','yes'],['Без записи','no']]){const b=E('button',label);b.type='button';b.dataset.filter=val;b.onclick=()=>{$('dictHas').value=val;renderDictionary()};quick.append(b)}df.after(quick);const clear=E('button','Изчисти');clear.className='clear-search';clear.onclick=()=>{$('dictSearch').value=$('q').value='';$('dictSearch').value='';picked=null;for(const id of ['dictMat','dictKind','dictCat','dictHas'])$(id).value='';renderDictionary()};quick.append(clear);
function syncDisclosure(){
 const bar=$('mcDisclosureBar');if(!bar)return;
 const available=['records','charts'].includes(view);bar.hidden=!available;
 $('mcViewPanel').hidden=!available;
 $('mcGroupPanel').hidden=view!=='records';
 const groups=[['mcFiltersToggle',['mcFilterPanel']],['mcPickerToggle',['picker']]];
 for(const [id,panels] of groups){const btn=$(id),open=available&&btn.getAttribute('aria-expanded')==='true';for(const panel of panels)$(panel).hidden=!open;if(id==='mcPickerToggle')$('picker').open=open;}
}
const bloodMarkers=[
 ['Хемоглобин','Hb','HGB'],
 ['Тромбоцити','PLT'],
 ['Среден обем на тромбоцитите','MPV','Среден тромбоцитен обем'],
 ['Еритроцити','RBC'],
 ['Хематокрит','HCT'],
 ['Левкоцити','WBC'],
 ['Ретикулоцити','RET','RET%','RET#','Ретикулоцити %','Ретикулоцити #'],
 ['Протромбиново време','PT','PT sec','PT s'],
 ['Протромбинов индекс','PT %','Протромбин %','Протромбинова активност','Протромбинова активност %','Протромбиново време %'],
 ['Международно нормализирано отношение','INR'],
 ['Активирано парциално тромбопластиново време','APTT'],
 ['APTT индекс','APTT ratio','АПТТ индекс'],
 ['Фибриноген','FIB'],
 ['Урея','UREA'],
 ['Креатинин','CREA','CREAT'],
 ['С-реактивен протеин','CRP','С реактивен протеин','C реактивен протеин'],
 ['Албумин','ALB']
];
const bloodKey=x=>x.toLowerCase().replace(/[\s().–—-]/g,'');
const bloodMap=new Map();
bloodMarkers.forEach(([name,code,...aliases],i)=>{
 for(const key of [name,code,...aliases,name+code,code+name,...aliases.map(x=>name+x)])bloodMap.set(bloodKey(key),i);
});
let bloodLoaded=false;
function renderBlood(){
 const groups=bloodMarkers.map(()=>[]),dates=new Set(),select=$('bloodDay'),selected=select.value;
 for(const r of data){
  if(/урин|urine|ликвор|плеврал/i.test(r.mat+' '+r.kind)||!mcDateText(r.day))continue;
  let i=bloodMap.get(bloodKey(r.marker));
  if(i===7&&r.unit?.includes('%'))i=8;
  if(i===undefined)continue;
  groups[i].push(r);dates.add(r.day);
 }
 select.replaceChildren(new Option('Последни резултати',''),...[...dates].sort((a,b)=>dateKey(b)-dateKey(a)).map(d=>new Option(d,d)));
 if(dates.has(selected))select.value=selected;
 const body=$('bloodRows');body.replaceChildren();
 let count=0;
 bloodMarkers.forEach(([name,code],i)=>{
  const day=select.value||groups[i].map(r=>r.day).sort((a,b)=>dateKey(b)-dateKey(a))[0];
  const matches=groups[i].filter(r=>r.day===day);
  if(matches.length)count++;else matches.push(null);
  matches.forEach((r,j)=>{
   const tr=E('tr');if(!j&&(i===7||i===13))tr.className='group';
   const range=r?.min&&r.max?r.min+' – '+r.max:r?.min?'MIN '+r.min:r?.max?'MAX '+r.max:'';
   for(const v of [i<7?'Хематология':i<13?'Коагулация':'Биохимия',name,code,r?.day,r&&[r.result,r.unit].join(' '),range,r?.grade,r&&[r.source,r.doc].filter(Boolean).join(' · ')])tr.append(E('td',v||'—'));
   body.append(tr);
  });
 });
 $('bloodInfo').textContent=(select.value||'Последен резултат за всеки показател')+' · '+(bloodLoaded?count+' от 17 показателя с резултат':'17 показателя · Данните още не са заредени');
 if(bloodLoaded)$('status').textContent='';
}
$('bloodDay').onchange=renderBlood;
$('bloodPrint').onclick=()=>window.print();

const labPhone=matchMedia('(max-width:960px)');
const labMenu=$('labMenu'),labSection=$('labSection');
labMenu.onclick=()=>labMenu.setAttribute('aria-expanded',String(labMenu.getAttribute('aria-expanded')!=='true'));
for(const b of document.querySelectorAll('.views button')){
 labSection.add(new Option(b.textContent,b.id.slice(0,-3)));
}
labSection.add(new Option('Речник','dictionary'));
labSection.onchange=()=>$(labSection.value+'Btn').click();
const labDone=E('button','Покажи резултатите');
labDone.id='labDone';labDone.type='button';
$('mcFilterPanel').append(labDone);
labDone.onclick=()=>{$('mcFiltersToggle').click();$('mcFiltersToggle').focus({preventScroll:true});$('mcDisclosureBar').scrollIntoView({block:'start'})};
function switchView(){view=location.hash==='#blood'?'blood':location.hash==='#compare'?'compare':location.hash==='#dictionary'?'dictionary':location.hash==='#other'?'other':location.hash==='#imaging'?'imaging':['#charts','#dynamics'].includes(location.hash)?'charts':'records';labSection.value=view;
 if(labPhone.matches){labMenu.setAttribute('aria-expanded','false');for(const id of ['mcFiltersToggle','mcPickerToggle'])$(id).setAttribute('aria-expanded','false')}
 for(const id of ['records','charts','imaging','other','dictionary','compare','blood'])$(id).hidden=view!==id;for(const [id,v] of [['recordsBtn','records'],['chartsBtn','charts'],['imagingBtn','imaging'],['otherBtn','other'],['dictionaryBtn','dictionary'],['compareBtn','compare'],['bloodBtn','blood']])$(id).setAttribute('aria-pressed',String(view===v));$('status').hidden=!['records','charts','compare','blood'].includes(view);$('groupLabel').hidden=view!=='records';document.querySelector('.primary-record-filters').hidden=!['records','charts'].includes(view);document.querySelector('.display-controls').hidden=!['records','charts'].includes(view);$('picker').hidden=['imaging','other','dictionary','compare','blood'].includes(view);document.querySelector('.filters').hidden=['imaging','other','dictionary','compare','blood'].includes(view);$('printScale').value=printSettings[view];document.documentElement.style.setProperty('--print-scale',Number(printSettings[view])/100);for(const id of ['showGraph','showTable','cols','groupMode'])$(id).closest('label').hidden=view!=='charts';if(view==='imaging')renderImaging();else if(view==='other')renderOther();else if(view==='dictionary')loadDictionary();else if(view==='compare')window.renderCompare?.();else render();syncDisclosure()}
for(const [id,hash] of [['recordsBtn','records'],['chartsBtn','dynamics'],['imagingBtn','imaging'],['otherBtn','other'],['dictionaryBtn','dictionary'],['compareBtn','compare'],['bloodBtn','blood']])$(id).onclick=()=>{location.hash=hash;switchView()};window.addEventListener('hashchange',switchView);for(const id of ['groupMode','showGraph','showTable','showRefs','cols','recordGroup'])$(id).addEventListener('change',()=>{document.documentElement.style.setProperty('--cols',$('cols').value);render()});$('printScale').onchange=()=>{printSettings[view]=$('printScale').value;document.documentElement.style.setProperty('--print-scale',Number(printSettings[view])/100)};switchView();
const BRIDGE_URL='https://script.google.com/macros/s/AKfycbwFtV1chz3XA_Pzfhimsfofxs6UYAXSDIG3Ntcw2n09EtwzL_S9A1ILLYWT5tUh-Hob1w/exec';
const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
let frame, peer, peerOrigin, ready=false, pending=null, nextId=1;
function load(){
 if(!ready){$('status').textContent='Изчакване на Google…';return;}
 if(pending)return;
 const id=nextId++;
 $('status').textContent='Обновяване…';
 pending={id,op:'read',timer:setTimeout(()=>{pending=null;$('status').textContent='Google не отговори. Опитайте отново.'},15000)};
 (peer||frame.contentWindow).postMessage({token,id,op:'read',args:{version:'',gids:SHEETS}},peerOrigin||'*');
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
 try{if(m.error)throw Error(m.error);if(!Array.isArray(m.value?.grid))throw Error('Липсва grid в отговора.');parseOther(m.value);parseImaging(m.value.imaging?.grid||m.value.imaging||m.value.sheets?.["Образни изследвания"]?.grid||m.value.sheets?.["Образни изследвания"]);mcSnapshot=m.value;parse(m.value.grid)}catch(err){$('status').textContent='Грешка: '+err.message}
});
frame=document.createElement('iframe');frame.style.display="none";frame.setAttribute('aria-hidden','true');frame.src=BRIDGE_URL+'?mcbridge='+encodeURIComponent(token);document.body.append(frame);
$('refresh').onclick=()=>{if(ready)load();else{ $('status').textContent='Повторно свързване…'; frame.src=BRIDGE_URL+'?mcbridge='+encodeURIComponent(token); }};
$('status').textContent='Свързване с Google Sheets…';
setTimeout(()=>{if(!ready)$('status').textContent='Няма връзка с Google. Проверете deployment.'},30000);

;
const topNav=document.getElementById('top');const syncNav=()=>document.documentElement.style.setProperty('--nav-height',topNav.getBoundingClientRect().height+'px');syncNav();if(window.ResizeObserver)new ResizeObserver(syncNav).observe(topNav);const menus=[...topNav.querySelectorAll('details')];menus.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)menus.filter(x=>x!==d).forEach(x=>x.open=false)}));document.addEventListener('click',e=>{if(!topNav.contains(e.target))menus.forEach(d=>d.open=false)});
function syncSheetLink(){const a=document.querySelector('.google-records-link');if(!a)return;const gid=SHEETS[view]||SHEETS.laboratory;a.href='https://docs.google.com/spreadsheets/d/1e3NcWBTOAD7Ss1rET0ZYIfrqO8aTO37-B5RNR8FcCFI/edit?gid='+gid+'#gid='+gid;a.textContent='Google Sheets ↗';}window.addEventListener('hashchange',syncSheetLink);syncSheetLink();

for(const id of ['showSource','showNote']){try{$(id).checked=localStorage.getItem('mc-'+id)==='true'}catch{}$(id).onchange=()=>{try{localStorage.setItem('mc-'+id,String($(id).checked))}catch{}render()}}document.documentElement.style.setProperty('--cols',$('cols').value);

const MC13_FIELDS=['serial','mat','kind','day','marker','result','unit','grade','min','max','doc','source','note'];
let mcEditing=null,mcWriting=false,mcRefLoading=null,mcSaveTimer=null;
function editRecordButton(r){const b=E('button','Редактирай');b.type='button';b.className='mc-edit-record';b.onclick=()=>openRecord(r);return b}
function formField(k){return $('recordForm').elements.namedItem(k==='min'?'lo':k==='max'?'hi':k)}
function openRecord(r=null){
 if(!mcSnapshot||!ready){$('status').textContent='Първо обновете данните от Google Sheets.';return}
 const form=$('recordForm');form._mcReferenceAbort?.abort();form.reset();$('notePanel').open=false;$('mc-reference-panel')?.remove();$('recordError').textContent='';
 mcEditing=r?{sid:mcSnapshot.sid,row:mcSnapshot.start+r._pos,head:mcSnapshot.grid[0],cells:mcSnapshot.grid[r._pos]}:null;
 for(const k of MC13_FIELDS){const f=formField(k);f.value=r?.[k]||'';if(k==='day'&&!r){const now=new Date();f.value=[String(now.getDate()).padStart(2,'0'),String(now.getMonth()+1).padStart(2,'0'),now.getFullYear()].join('.')}}
 formField('serial').readOnly=true;formField('serial').placeholder='Автоматично при запис';
 $('recordTitle').textContent=r?'Редактиране на запис':'Нов запис';$('recordRef').hidden=!!r;
 for(const [id,k] of [['recordMarkers','marker'],['recordMaterials','mat'],['recordTypes','kind'],['recordUnits','unit'],['recordSources','source']]){
 const list=$(id);list.replaceChildren(...[...new Set(data.map(x=>x[k]).filter(Boolean))].sort(alpha).map(v=>new Option(v,v)))}
 $('recordDialog').showModal();formField('marker').focus();
}
function writeRecord(values,edit){
 if(!values[3]||!values[4]||!values[5])return Promise.reject(Error('Попълнете Дата, Показател и Резултат.'));
 if(!mcDateText(values[3]))return Promise.reject(Error('Невалидна дата. Използвайте ДД.ММ.ГГГГ.'));
 const header=mcSnapshot?.grid?.[0]?.map(x=>String(x).trim().toLowerCase())||[];
 if(mcSnapshot?.writeProtocol!=='mc13-v2'){
   // An old 17-column deployment must not interpret a 13-column payload as a legacy record.
   if(edit||header.includes('документ')||header.includes('№')||header.length<17)
     return Promise.reject(Error('Google Apps Script е стара версия. Качете новия Code.gs и обновете deployment (New version). Записът не е изпратен.'));
   values=[values[1],values[2],'','',values[3],values[4],'','',values[5],values[6],values[7],values[8],values[9],values[11],values[12],'',values[10]];
 }

 if(!ready||!peer||pending)return Promise.reject(Error('Връзката е заета или не е готова. Обновете.'));
 const id=nextId++;
 return new Promise((resolve,reject)=>{
 pending={id,op:'write',resolve,reject,timer:setTimeout(()=>{pending=null;reject(Error('Няма потвърждение от Google. Обновете и проверете дали записът е добавен преди повторен опит.'))},45000)};
 peer.postMessage({token,id,op:'write',args:{values,edit}},peerOrigin)
 })
}
function lazyRef(){
 if(window.MCaseReferenceIntegration&&window.MCaseReference?.exactCode)return Promise.resolve();
 if(!mcRefLoading){const script=src=>new Promise((resolve,reject)=>{const t=document.createElement('script');t.src=src;t.onload=resolve;t.onerror=()=>reject(Error('Речникът не е зареден.'));document.head.append(t)});
 mcRefLoading=script('../rechnik/data.js').then(()=>script('../rechnik/module.js?v=42')).then(()=>script('../rechnik/integration.js?v=42')).catch(e=>{mcRefLoading=null;throw e})}
 return mcRefLoading
}
$('recordRef').onclick=async()=>{const btn=$('recordRef');btn.disabled=true;try{await lazyRef();if($('recordDialog').open&&!mcEditing){window.MCaseReferenceIntegration.mount($('recordForm'),{editing:false});const panel=$('mc-reference-panel');if(panel)panel.open=true;btn.hidden=true}}catch(e){$('recordError').textContent=e.message}finally{btn.disabled=false}};
$('newRecord').onclick=()=>openRecord();
$('recordCancel').onclick=()=>{if(!mcWriting)$('recordDialog').close()};
$('recordDialog').addEventListener('cancel',e=>{if(mcWriting)e.preventDefault()});
$('recordForm').onsubmit=async e=>{
 e.preventDefault();if(mcWriting)return;
 const values=MC13_FIELDS.map(k=>formField(k).value.trim());mcWriting=true;$('recordSave').disabled=true;$('recordCancel').disabled=true;
 $('recordError').textContent='Записване в Google Sheets…';
 try{await writeRecord(values,mcEditing);$('recordDialog').close();$('saveStatus').textContent='Запазено в Google Sheets.';$('saveStatus').hidden=false;clearTimeout(mcSaveTimer);mcSaveTimer=setTimeout(()=>$('saveStatus').hidden=true,7000);load()}
 catch(err){$('recordError').textContent='Не е потвърдено: '+err.message}
 finally{mcWriting=false;$('recordSave').disabled=false;$('recordCancel').disabled=false}
};

// Independent filter and display disclosures; the original controls retain their handlers.
for(const id of ['mcFiltersToggle','mcPickerToggle']){
 const button=$(id);if(!button)continue;
 button.addEventListener('click',()=>{
 if(labPhone.matches)$(id==='mcFiltersToggle'?'mcPickerToggle':'mcFiltersToggle').setAttribute('aria-expanded','false');
 button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));syncDisclosure()});
}
$('picker').addEventListener('toggle',()=>{const b=$('mcPickerToggle');if(!b||!['records','charts'].includes(view))return;const open=$('picker').open;b.setAttribute('aria-expanded',String(open));$('picker').hidden=!open;});
syncDisclosure();

if(view!=='dictionary')loadDictionary();
