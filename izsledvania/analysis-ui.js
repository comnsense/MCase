(async()=>{
'use strict';
const A=window.MCaseAnalysis, key='mcase:analysis:rules:v4', hk='mcase:analysis:history:v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const X=window.MCaseAdvanced,G=window.MCaseGrouped,W=window.MCaseWorkflow;
let base=A.defaults(), dictionaryError='';
try{const reply=await fetch('analysis-rules.json?v=134',{cache:'no-cache'});if(!reply.ok)throw Error('HTTP '+reply.status);const data=await reply.json();base=X.validate(data.rules)}catch(e){dictionaryError='Файлът с новия речник не се зареди. Налични са старите правила или локалният речник.'}
const older=read('mcase:analysis:rules:v3',null)||read('mcase:analysis:rules:v2',null);
let rules=read(key,null),history=[],current=null,events=[];
if(!Array.isArray(rules)){
 const previous=older||A.migrate(read('mcase:analysis:rules:v1',null));
 rules=base.map(r=>{const old=previous.find(x=>x.id===r.id);if(!old)return r;if(r.id==='R18'&&old.name==='Системно отражение – неспецифични показатели')return {...old,name:r.name,interpretation:r.interpretation};return {...r,...old,category:old.category||r.category}}).concat(previous.filter(r=>!base.some(x=>x.id===r.id)));
}
try{X.validate(rules)}catch{rules=base}
const trimGeneric=r=>({...r,interpretation:typeof r.interpretation==='string'?r.interpretation.replace(/\s*Това не показва конкретна причина\./gi,'').trim():r.interpretation});
base=W.versionRules(base.map(trimGeneric));
const baseReferences=new Map(base.map(r=>[r.id,r]));
// Preserve user rule edits; refresh the supplied descriptions for unchanged rule names.
rules=W.versionRules(rules.map(trimGeneric).map(r=>{const b=baseReferences.get(r.id);return b?.reference&&b.name===r.name&&(!Array.isArray(r.reference?.causes)||!Array.isArray(r.reference?.relatedMarkers))?{...r,reference:b.reference}:r}));
if(!dictionaryError)try{localStorage.setItem(key,JSON.stringify(rules))}catch{}
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(text,fn,cls)=>{const e=h('button',text,cls);e.type='button';e.onclick=fn;return e};
const dlg=h('dialog');dlg.id='analysis108';dlg.setAttribute('aria-labelledby','anTitle');
dlg.innerHTML='<header class="an-head"><div><h2 id="anTitle">Автоматичен анализ</h2><p>Комбинации от лабораторни отклонения · подредени по съвпадение</p></div><div class="an-head-actions"><button type="button" id="anRun" class="an-primary">Сканирай записи</button><button id="anClose" type="button" aria-label="Затвори">Затвори ×</button></div></header><nav class="an-tabs" aria-label="Раздели"><button type="button" data-tab="scan">Сканиране</button><button type="button" data-tab="rules">Речник</button><button type="button" data-tab="history">История</button></nav><section id="anScan"><div class="an-config"><div class="an-period"><strong>Период на анализа</strong><div class="an-presets"><button type="button" id="an7" data-period="7" aria-pressed="false">7 дни</button><button type="button" id="an14" data-period="14" aria-pressed="true">14 дни</button><button type="button" id="anMonth" data-period="month" aria-pressed="false">Последен месец</button><button type="button" id="anEntire" data-period="all" aria-pressed="false">Целият период</button></div></div><div class="an-controls"><label>От дата<input type="date" id="anFrom"></label><label>До дата<input type="date" id="anTo"></label><label>Времеви прозорец<select id="anDays"><option value="">По правило</option><option value="1">Една дата</option><option value="3">До 3 дни</option><option value="7">До 7 дни</option><option value="14">До 14 дни</option></select></label></div><details class="an-card an-context"><summary>Контекст на изследванията</summary><div id="anContext" class="an-context-grid"></div><small>Използват се само изрично записаните полета. Дата на събитие не доказва час или фаза на пробата.</small></details><details class="an-card an-rule-select" id="anRuleSelect"><summary><span>Комбинации за проверка</span><span id="anSelectedCount" class="an-selected-count"></span></summary><div class="an-actions"><button type="button" id="anAll">Всички</button><button type="button" id="anNone">Изчисти</button></div><div id="anSelect" class="an-select"></div></details><details class="an-card an-events"><summary>Медицински събития за анализа</summary><p>Добави потвърдени дати само за текущата сесия. Същата дата не доказва ред преди/след.</p><div class="an-actions"><input type="date" id="anEventDate" aria-label="Дата на събитие"><select id="anEventType" aria-label="Вид събитие"></select><button id="anAddEvent" type="button">Добави</button></div><div id="anEvents"></div><div class="an-demo-events"><div class="an-actions"><strong>Тестови събития</strong><button id="anDemoReset" type="button">Зареди пример</button></div><small>Само пример · не участват в анализа.</small><div id="anDemoEvents"></div></div></details></div><div class="an-results-controls"><label>Резултати<select id="anMode"><option value="100">Само 100% съвпадения</option><option value="full">Всички изпълнени правила</option><option value="partial">Частични съвпадения</option><option value="all">Всички резултати</option></select></label><label class="an-check"><input id="anLatest" type="checkbox"> Само последната дата</label></div><div class="an-result-toolbar"><p id="anStatus" role="status"></p><div class="an-actions"><button type="button" id="anExport" disabled>Експорт TSV</button><button type="button" id="anExportJSON" disabled>Експорт JSON</button></div></div><div id="anResults"></div></section><section id="anRules" hidden><div class="an-actions"><button id="anNew" type="button" class="an-primary">Нова комбинация</button><button id="anNewAdvanced" type="button">Нова многофакторна</button><button id="anNewGrouped" type="button">Нова групова</button><button id="anImportRules" type="button">Импорт JSON</button><button id="anExportRules" type="button">Експорт JSON</button><button id="anReset" type="button">Начални комбинации</button><input id="anRuleFile" type="file" accept=".json,application/json" hidden></div><p>Редактирай комбинациите: избери задължителни и допълващи показатели, посока, минимум и прозорец. Задължителните условия трябва да са изпълнени; всеки различен показател се брои веднъж.</p><p id="anRuleMessage" role="status"></p><p><a href="analysis-rules-guide.md" download>Инструкция за добавяне на комбинации</a></p><input id="anRuleSearch" type="search" placeholder="Търси комбинация"><div id="anRuleList"></div></section><section id="anHistory" hidden><div class="an-actions"><label><input id="anPersist" type="checkbox"> Пази историята на това устройство</label><button type="button" id="anClearHistory">Изчисти историята</button></div><p>По подразбиране историята е само за текущото отваряне на страницата. Включи съхранение само на лично устройство.</p><div id="anHistoryList"></div></section><footer class="an-foot"><strong>Съвпадение</strong> означава покритие на зададените условия, не вероятност за диагноза или спешност. Епизодите групират отделни съвпадения; не доказват непрекъснато отклонение. Няма въведени валидирани критични прагове; липсата на съвпадение не доказва безопасност. При остри симптоми не чакай справката.</footer>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id);
const DF=W.displayDate,NF=W.displayNumber;
const spanDate=r=>DF(r.from)+(r.from!==r.to?' – '+DF(r.to):'');
const contextSelects={};
for(const [k,name] of Object.entries(W.contextFields)){const l=h('label',name),select=h('select');select.setAttribute('aria-label',name);l.append(select);q('anContext').append(l);contextSelects[k]=select;}
function refreshContext(){for(const [k,select] of Object.entries(contextSelects)){const prev=select.value;select.replaceChildren(new Option('Всички',''),new Option('Не е отбелязано','__missing__'),...W.options(allRows92,k).map(v=>new Option(v,v)));if([...select.options].some(o=>o.value===prev))select.value=prev;}}
function contextFilters(){return Object.fromEntries(Object.entries(contextSelects).map(([k,s])=>[k,s.value]));}
for(const id of ['anMode','anLatest'])q(id).onchange=()=>{if(current)renderResult(current)};

q('anRuleMessage').textContent=dictionaryError;
for(const type of X.eventTypes){const o=h('option',X.eventLabels[type]);o.value=type;q('anEventType').append(o)}
function showEvents(){const out=q('anEvents');out.replaceChildren();for(const e of events){const row=h('div',null,'an-actions');row.append(h('span',DF(e.day)+' · '+X.eventLabels[e.type]),button('Премахни',()=>{events=events.filter(x=>x!==e);showEvents()}));out.append(row)}}
const demoFixture=[{day:'2026-12-20',type:'transfusion'},{day:'2026-12-14',type:'transfusion'},{day:'2026-12-18',type:'dialysis'},{day:'2026-12-21',type:'dialysis'}];
let demoEvents=demoFixture.map(e=>({...e}));
function showDemoEvents(){const out=q('anDemoEvents');out.replaceChildren();for(const e of demoEvents){const row=h('div',null,'an-demo-row');row.append(h('span',DF(e.day)+' · '+X.eventLabels[e.type]),button('Премахни',()=>{demoEvents=demoEvents.filter(x=>x!==e);showDemoEvents()}));out.append(row)}}
q('anDemoReset').onclick=()=>{demoEvents=demoFixture.map(e=>({...e}));showDemoEvents()};showDemoEvents();
q('anAddEvent').onclick=()=>{const day=q('anEventDate').value,type=q('anEventType').value;if(!Number.isFinite(A.date(day))){q('anStatus').textContent='Въведи точна дата на събитие.';return}if(!events.some(e=>e.day===day&&e.type===type))events.push({day,type});showEvents()};

const tabs={scan:q('anScan'),rules:q('anRules'),history:q('anHistory')};
function tab(which){q('anRun').hidden=which!=='scan';for(const [k,v] of Object.entries(tabs))v.hidden=k!==which;dlg.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===which)));if(which==='history')renderHistory();if(which==='rules')renderRules()}
dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));q('anClose').onclick=()=>dlg.close();
const opener=button('Автоматичен анализ',open,'go74 an-open');opener.id='anOpen';document.querySelector('.labLinks').prepend(opener);
let periodPreset='14';
function applyPeriod(preset){
 periodPreset=preset;
 const dates=allRows92.map(r=>A.date(r.day)).filter(Number.isFinite);
 const end=dates.length?dates.reduce((a,b)=>Math.max(a,b),-Infinity):A.date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia'}).format(new Date()));
 let start=preset==='all'?(dates.length?dates.reduce((a,b)=>Math.min(a,b),end):end):end-(preset==='7'?6:13)*86400000;
 if(preset==='month'){
  const d=new Date(end), y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
  const maxDay=new Date(Date.UTC(y,m,0)).getUTCDate();
  start=Date.UTC(y,m-1,Math.min(day,maxDay));
 }
 q('anFrom').value=A.iso(start);q('anTo').value=A.iso(end);
 dlg.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.period===preset)));
}
function selectPeriod(preset){applyPeriod(preset);if(mcSnapshot||allRows92.length)q('anRun').click()}
dlg.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>selectPeriod(b.dataset.period));
function manualPeriod(){periodPreset='';dlg.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed','false'))}
q('anFrom').oninput=q('anTo').oninput=manualPeriod;
function open(){
 if(periodPreset)applyPeriod(periodPreset);
 refreshContext();renderSelection();tab('scan');dlg.showModal();
 if(dictionaryError)q('anStatus').textContent=dictionaryError;else if(!mcSnapshot)q('anStatus').textContent='Изчаква се зареждане на Google Sheets. Ако данните не са заредени, обнови ги от основния екран.';
}
function saveRules(){rules=W.versionRules(rules);try{localStorage.setItem(key,JSON.stringify(rules))}catch{q('anRuleMessage').textContent='Настройките не могат да се запазят на устройството. Експортирай JSON.'}renderSelection()}
function renderSelection(){
 const box=q('anSelect'),old=new Map([...box.querySelectorAll('input')].map(c=>[c.value,c.checked]));box.replaceChildren();
 for(const r of rules){const l=h('label'),c=h('input');c.type='checkbox';c.value=r.id;c.checked=old.has(r.id)?old.get(r.id)&&r.enabled:r.enabled;c.disabled=!r.enabled;l.append(c,h('span',r.name+(r.enabled?'':' (изключено)')));box.append(l);c.onchange=updateSelectionCount}updateSelectionCount();
}
function updateSelectionCount(){const n=q('anSelect').querySelectorAll('input:checked:not(:disabled)').length;q('anSelectedCount').textContent=n+' / '+rules.length+' избрани'}
q('anAll').onclick=()=>{q('anSelect').querySelectorAll('input:not(:disabled)').forEach(c=>c.checked=true);updateSelectionCount()};q('anNone').onclick=()=>{q('anSelect').querySelectorAll('input').forEach(c=>c.checked=false);updateSelectionCount()};
const dirText={low:'Под норма ↓',high:'Над норма ↑',any:'Извън норма ↕',normal:'В норма ↔',positive:'Положителен +',negative:'Отрицателен −',rising:'Нараства ↑',falling:'Намалява ↓',persistentLow:'Повтарящо се под норма',persistentHigh:'Повтарящо се над норма'};
function renderRules(){
 const box=q('anRuleList');box.replaceChildren();const search=q('anRuleSearch').value.toLowerCase();
 for(const rule of rules.filter(r=>!search||r.name.toLowerCase().includes(search)||r.id.toLowerCase().includes(search))){const card=h('article',null,'an-card'),head=h('div',null,'an-rule-head');head.append(h('strong',rule.name),h('span',rule.id+' · '+rule.version+' · '+(rule.kind==='advanced'?'Многофакторна · '+rule.required.items.length+' основни':rule.min+' от '+rule.conditions.length)+' · '+rule.days+' дни'+(rule.enabled?'':' · изключено'),'an-muted'),button('Редактирай',()=>(rule.kind==='advanced'||rule.kind==='grouped')?editAdvanced(rule,card):editRule(rule,card)));card.append(head,h('p',rule.kind==='advanced'?X.label(rule.required):rule.conditions.map(c=>c.marker+' '+({low:'↓',high:'↑',any:'↕',normal:'↔',positive:'+',negative:'−'}[c.direction])+(c.required?' *':'')).join(' · ')));if(rule.reference){const d=h('details',null,'an-rule-reference');d.append(h('summary','Описание на правилото'),referenceBlock(rule.reference,rule.interpretation));card.append(d)}else if(rule.interpretation)card.append(h('p',rule.interpretation,'an-muted'));box.append(card)}
}
q('anRuleSearch').oninput=renderRules;
function editAdvanced(rule,card){
 if(card.querySelector('form'))return;
 const form=h('form',null,'an-editor'),input=h('textarea'),msg=h('p'),save=h('button','Запази','an-primary');save.type='submit';input.rows=18;input.spellcheck=false;input.value=JSON.stringify(rule,null,2);input.setAttribute('aria-label','Дефиниция JSON');
 form.append(h('strong','Редактор на логическа комбинация'),h('p','requiredGroups: задължителни групи (И между групите, ИЛИ вътре); conditions: показатели и посоки. required: основни условия (all = И, any = ИЛИ, min = минимум). support: допълващи. status, trend, delta, deltaPercent, persistence, event. exclusions: условие за изключване; conflicts: противоречие. days: прозорец; minSupport: минимум подкрепящи. confirmation: какво е нужно за потвърждение.'),input,msg,save,button('Отказ',renderRules),button('Изтрий',()=>{if(confirm('Изтриване на комбинацията?')){rules=rules.filter(r=>r.id!==rule.id);saveRules();renderRules()}}));card.append(form);
 form.onsubmit=e=>{e.preventDefault();try{const next=JSON.parse(input.value);if(next.id!==rule.id||next.kind!==rule.kind)throw Error('Не променяй ID и kind.');const updated=rules.filter(r=>r.id!==rule.id).concat(next);X.validate(updated);rules=updated;saveRules();renderRules()}catch(e){msg.textContent=e.message}};
}
q('anNewAdvanced').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editAdvanced({id:'M'+Date.now(),kind:'advanced',name:'Нова комбинация',enabled:true,days:14,required:{op:'all',items:[{op:'status',marker:'Hb',direction:'low'},{op:'any',items:[{op:'status',marker:'CRP',direction:'high'},{op:'trend',marker:'CRP',direction:'up'}]}]},support:[],minSupport:0,exclusions:[],conflicts:[],interpretation:'',confirmation:''},card)};
q('anNewGrouped').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editAdvanced({id:'G'+Date.now(),kind:'grouped',name:'Нова групова комбинация',category:'Други',enabled:true,days:1,min:2,conditions:[{marker:'Hb',direction:'low'},{marker:'HCT',direction:'low'}],requiredGroups:[['Hb']],interpretation:''},card)};
q('anExportRules').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:5,rules},null,2)+'\n'],{type:'application/json'}));const a=h('a');a.href=url;a.download='analysis-rules.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
q('anImportRules').onclick=()=>q('anRuleFile').click();
q('anRuleFile').onchange=async()=>{const f=q('anRuleFile').files[0];if(!f)return;try{if(f.size>2000000)throw Error('Файлът е твърде голям.');const d=JSON.parse(await f.text());const imported=X.validate(Array.isArray(d)?d:d.rules);if(confirm('Замени текущия речник с '+imported.length+' комбинации? Препоръчва се първо експорт.')){rules=imported;saveRules();renderRules();q('anRuleMessage').textContent='Импортирани '+rules.length+' комбинации.'}}catch(e){q('anRuleMessage').textContent='Грешка при импорт: '+e.message}finally{q('anRuleFile').value=''}};
function editRule(rule,card){
 if(card.querySelector('form'))return;
 const form=h('form',null,'an-editor'), name=h('input'), min=h('input'),days=h('input'),note=h('textarea'),enabled=h('input'),sameDoc=h('input'),interpretation=h('textarea'),conditions=h('div'),msg=h('p');
 name.value=rule.name;name.required=true;min.type=days.type='number';min.min=2;min.value=rule.min;days.min=1;days.max=365;days.value=rule.days;note.value=rule.note||'';enabled.type='checkbox';enabled.checked=rule.enabled;sameDoc.type='checkbox';sameDoc.checked=!!rule.sameDoc;interpretation.value=rule.interpretation||'';
 function label(t,e){const l=h('label',t);l.append(e);return l}
 const dl=h('datalist');dl.id='anMarkerList';const names=[...new Set([...Object.keys(A.aliases),...allRows92.map(r=>r.marker)])].sort((a,b)=>a.localeCompare(b,'bg'));for(const n of names){const o=h('option');o.value=n;dl.append(o)}
 const add=c=>{const row=h('div',null,'an-condition'),m=h('input'),d=h('select');m.placeholder='Показател';m.required=true;m.value=c?.marker||'';m.setAttribute('list',dl.id);m.setAttribute('aria-label','Показател');for(const [v,t] of Object.entries(dirText)){const o=h('option',t);o.value=v;d.append(o)}d.value=c?.direction||'any';d.setAttribute('aria-label','Посока');const req=h('input');req.type='checkbox';req.checked=!!c?.required;row.append(m,d,label('Задълж.',req),button('Премахни',()=>row.remove()));conditions.append(row)};
 rule.conditions.forEach(add);if(!rule.conditions.length){add();add()}
 const controls=h('div',null,'an-controls');controls.append(label('Име на комбинация',name),label('Минимум различни показатели',min),label('Прозорец (дни)',days),label('Активна',enabled),label('Един документ и материал',sameDoc));
 const save=h('button','Запази','an-primary');save.type='submit';const actions=h('div',null,'an-actions');actions.append(save,button('Отказ',()=>renderRules()),button('Изтрий',()=>{if(confirm('Изтриване на комбинацията?')){rules=rules.filter(r=>r.id!==rule.id);saveRules();renderRules()}}));
 form.append(controls,dl,conditions,button('Добави показател',()=>add()),label('Обяснение / ограничения',interpretation),label('Бележка (по избор)',note),msg,actions);card.append(form);
 form.onsubmit=e=>{e.preventDefault();const cs=[...conditions.children].map(r=>({marker:r.querySelector('input').value.trim(),direction:r.querySelector('select').value,required:r.querySelector('input[type=checkbox]').checked}));const distinct=new Set(cs.map(c=>A.canonical(c.marker)));if(!name.value.trim()||cs.length<2||cs.some(c=>!c.marker)||distinct.size!==cs.length||+min.value>cs.length||+min.value<2||+min.value<cs.filter(c=>c.required).length||!Number.isInteger(+days.value)||+days.value<1){msg.textContent='Въведи поне два различни показателя и валиден минимум/прозорец.';return}const next={...rule,id:rule.id,name:name.value.trim(),min:+min.value,days:+days.value,enabled:enabled.checked,note:note.value.trim(),sameDoc:sameDoc.checked,interpretation:interpretation.value.trim(),conditions:cs};const i=rules.findIndex(r=>r.id===rule.id);if(i<0)rules.push(next);else rules[i]=next;saveRules();renderRules()};
}
q('anNew').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editRule({id:'U'+Date.now(),name:'',min:2,days:1,enabled:true,conditions:[]},card)};
q('anReset').onclick=()=>{if(confirm('Замени всички правила с началните '+base.length+' комбинации?')){rules=JSON.parse(JSON.stringify(base));saveRules();renderRules()}};
function rowsTable(rows){const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=h('thead'),tr=h('tr');['Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник','Материал'].forEach(v=>tr.append(h('th',v)));head.append(tr);t.append(head);const body=h('tbody');for(const r of rows){const row=h('tr');[DF(r.day),r.marker,NF(r.result),W.unit(r.unit),NF(r.min),NF(r.max),dirText[r.direction]||'Неоценим',r.doc,r.source,r.mat||r.material||'—'].forEach((v,i)=>row.append(h('td',v??'',i===6?'an-flag':'')));body.append(row)}t.append(body);wrap.append(t);return wrap}
function compactRows(rows){const wrap=h('div',null,'an-table-wrap an-compact-rows'),table=h('table'),head=h('thead'),header=h('tr');for(const label of ['Дата','Показател','Резултат','Реф. стойности','Оценка'])header.append(h('th',label));head.append(header);table.append(head);const body=h('tbody');
 for(const r of rows){const row=h('tr');const range=(r.min==null&&r.max==null)?'—':NF(r.min)+' – '+NF(r.max);const v=[DF(r.day),r.marker,[NF(r.result),W.unit(r.unit)].filter(Boolean).join(' '),range,dirText[r.direction]||'—'];v.forEach((value,i)=>row.append(h('td',value??'',i===4?'an-flag':'')));body.append(row)}table.append(body);wrap.append(table);return wrap;
}
function ruleDetails(r,definition){const box=h('details',null,'an-extra-detail');box.append(h('summary','Условия и документи'),structuredDetails(r),definition,rowsTable(r.evidence||[]));return box}
function charts(rows){const out=h('div',null,'an-graphs'),groups=new Map();for(const r of rows){if(!Number.isFinite(A.number(r.result)))continue;const k=JSON.stringify([r.key||A.canonical(r.marker),W.unit(r.unit),r.source,W.contextKey(r)]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const rs of groups.values()){const box=h('div',null,'an-chart');box.append(h('strong',rs[0].marker+' · '+rs[0].unit));const values=rs.map(r=>A.number(r.result));const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;for(let i=0;i<rs.length;i++){const line=h('div',null,'an-chart-row'),bar=h('meter');bar.min=lo===hi?Math.min(0,lo):lo-span*.1;bar.max=lo===hi?hi+1:hi+span*.1;bar.value=values[i];line.append(h('span',DF(rs[i].day)),bar,h('b',NF(rs[i].result)));box.append(line)}out.append(box)}
 return out;
}
function sorted(items){return [...items].sort((a,b)=>(b.count/b.total||0)-(a.count/a.total||0)||b.count-a.count||b.to.localeCompare(a.to)||a.rule.localeCompare(b.rule,'bg'))}
const statusText={match:'Съвпадение',different:'Не съвпада',missing:'Липсва информация',unknown:'Неоценим резултат',conflict:'Противоречие'};
function criteria(items){const list=h('div',null,'an-conditions-list');for(const c of items){const item=h('div',null,'an-condition-item is-'+c.status);item.append(h('strong',c.label),h('small',statusText[c.status]||c.status));if(c.detail)item.append(h('small',c.detail));if(c.children?.length)item.append(criteria(c.children));list.append(item)}return list}
function referenceBlock(ref={},interpretation='',r=null){
 const box=h('div',null,'an-explanation an-reference');
 const field=(title,value)=>{const div=h('div',null,'an-reference-field');div.append(h('strong',title),h('p',Array.isArray(value)?value.join(' · '):(value||'—')));box.append(div)};
 if(r){
  field('Разшифроване',W.directionRows(r));
  field('Обяснение',interpretation||'Лабораторно съвпадение с условията на правилото.');
 }else{
  field('Разшифроване',ref.breakdown);
  field('Обяснение',ref.explanation||interpretation);
 }
 field('Възможни причини',ref.causes||'Не са добавени.');
 field('Свързани показатели',ref.relatedMarkers||'Не са добавени.');
 if(ref.causes||ref.relatedMarkers)box.append(h('small','Справочно · възможностите не са диагноза. Описанията не са независимо медицински проверени.','an-muted'));
 return box;
}
function resultReference(r){
 const def=(current?.ruleDefinitions||[]).find(x=>x.id===r.id&&(x.version===r.ruleVersion||!r.ruleVersion));
 const fallback=rules.find(x=>x.id===r.id&&x.version===r.ruleVersion);
 const info=window.MCaseAnalysisComment(r);
 return referenceBlock((def||fallback)?.reference||{},r.interpretation||info.text,r);
}
function advancedCard(r,partial=false){
 const card=h('details',null,'an-card an-result an-advanced-result'),sum=h('summary'),title=h('span',null,'an-result-title'),label=h('span',null,'an-result-label'),meta=h('span',null,'an-result-meta');
 label.append(h('span',spanDate(r),'an-badge an-date-badge'+(partial?' an-amber':'')),h('strong',r.rule));meta.append(h('span',W.coverage(r),'an-match-count'),h('small',partial?'Частично':''));title.append(label,meta);sum.append(title);card.append(sum);
 const def=h('div',null,'an-definition');def.append(h('strong','Основни условия (И / ИЛИ)'),criteria(r.required),h('strong','Подкрепящи условия · минимум '+r.minSupport),criteria(r.support));if(r.exclusions.length)def.append(h('strong','Изключващи условия'),criteria(r.exclusions));if(r.conflicts.length)def.append(h('strong','Противоречащи условия'),criteria(r.conflicts));if(r.blocked||r.conflict)def.append(h('p','Ограничение или противоречие: няма пълно съвпадение.','an-repeat'));card.append(compactRows(r.evidence),resultReference(r),ruleDetails(r,def));const graph=h('details',null,'an-chart-detail');graph.append(h('summary','Графики на сравнените записи'),charts(r.evidence));card.append(graph);return card;
}
function structuredDetails(r){
 const box=h('div',null,'an-explanation an-structured');
 const field=(k,v)=>{const line=h('div',null,'an-struct-line');line.append(h('strong',k),h('span',v||'—'));box.append(line)};
 field('Правило',r.id+' · '+(r.ruleVersion||'Стара версия — не е записана')+(r.category?' · '+r.category:''));
 field('Факт',W.fact(r));field('Посоки',W.directionRows(r));
 const ctx=Object.entries(r.context||W.contextSummary(r.evidence||[])).filter(([k,vs])=>vs.some(x=>x!=='Не е отбелязано')).map(([k,vs])=>W.contextFields[k]+': '+vs.join(' / '));
 field('Контекст',ctx.join(' · ')||'Не е отбелязан; не е доказана съпоставимост по лечение.');
 return box;
}
function renderMatch(r){
 if(r.advanced)return advancedCard(r,r.displayStatus==='partial');
  const card=h('details',null,'an-card an-result'),sum=h('summary'),title=h('span',null,'an-result-title'),meta=h('span',null,'an-result-meta');
  const label=h('span',null,'an-result-label');label.append(h('span',spanDate(r),'an-badge an-date-badge'+(r.displayStatus==='partial'?' an-amber':'')),h('strong',r.rule));
  const count=h('span',W.coverage(r),'an-match-count');count.setAttribute('aria-label',r.count+' от '+r.total+' различни показатели');
  meta.append(count,h('small',r.displayStatus==='partial'?'Частично':''));
  title.append(label,meta);sum.append(title);
  const definition=h('div',null,'an-definition');definition.append(h('strong','Дефиниция на комбинацията'));
  if(Array.isArray(r.conditions)){
   const list=h('div',null,'an-conditions-list'),matched=new Set(r.evidence.map(e=>A.canonical(e.marker)));
   for(const c of r.conditions){const status=c.status||(matched.has(A.canonical(c.marker))?'match':'different');const item=h('div',null,'an-condition-item '+(status==='match'?'is-match':'is-'+status));item.append(h('strong',c.marker+(c.required?' *':'')),h('span',dirText[c.direction]||c.direction),h('small',({match:'Съвпадение',different:'Друга посока / в норма',unknown:'Неоценим резултат',missing:'Няма запис в прозореца'})[status]));list.append(item)}
   definition.append(list);if(r.grouped){definition.append(h('strong','Задължителни групи (И между групите, ИЛИ в групата)'));for(const g of r.groupStatuses||[])definition.append(h('p',g.markers.join(' / ')+' · '+(g.status==='matched'?'Съвпадение':g.status==='unknown'?'Липсва информация':'Не съвпада')));if(r.contextWarning)definition.append(h('p',r.contextWarning));for(const c of r.trendDetails||[])definition.append(h('small',c.marker+' · '+c.from+' → '+c.to+' '+c.unit));}if(r.conditions.some(c=>c.required))definition.append(h('small','* Задължителен показател. '+(r.sameDoc?'Един документ, дата и материал.':''),'an-muted'));
  }else definition.append(h('p','Пълната дефиниция не е запазена в този стар анализ. Сканирай отново за актуална дефиниция.','an-muted'));
  const explanation=resultReference(r);
  if(r.note){const note=h('div',null,'an-personal-note');note.append(h('strong','Бележка към правилото'),h('p',r.note));explanation.append(note)}
  card.append(sum,compactRows(r.evidence),explanation,ruleDetails(r,definition));
 const g=h('details',null,'an-chart-detail');g.append(h('summary','Графики на съвпадащите записи (по показател и единица)'),charts(r.evidence));card.append(g);return card;
}
function episodeCard(e){
 const card=h('details',null,'an-card an-result an-episode'),sum=h('summary'),title=h('span',null,'an-result-title'),label=h('span',null,'an-result-label'),meta=h('span',null,'an-result-meta');
 label.append(h('span',spanDate(e),'an-badge an-date-badge'+(e.status==='partial'?' an-amber':'')),h('strong',e.rule));
 meta.append(h('span',W.coverage(e.best),'an-match-count'),h('small',(e.status==='partial'?'Частично · ':'')+e.windowCount+' '+(e.windowCount===1?'съвпадение':'съвпадения')));
 title.append(label,meta);sum.append(title);card.append(sum);
 const content=h('div',null,'an-episode-body');card.append(content);
 // Render detail only on demand; keep every underlying result rather than pool the conditions.
 card.addEventListener('toggle',()=>{if(!card.open||content.childNodes.length)return;
  content.append(h('h3','Показатели по дати','an-subhead'),rowsTable(e.evidence));
  const d=W.dynamics(e.evidence);if(d.length){const b=h('div',null,'an-definition');b.append(h('strong','Съпоставима динамика в епизода'));for(const t of d)b.append(h('p',t.marker+' · '+t.from+' '+t.first+' '+t.direction+' '+t.to+' '+t.last+' '+t.unit));content.append(b)}
  for(const w of [...e.windows].sort((a,b)=>A.date(b.to)-A.date(a.to)))content.append(renderMatch(w));
 });
 return card;
}
function groupedView(){return false}
function displayed(run){return W.select(run,q('anMode').value,groupedView(),q('anLatest').checked,1)}
function renderResult(run){
 current=run;const out=q('anResults');out.replaceChildren();const episodes=displayed(run);
 q('anExport').disabled=q('anExportJSON').disabled=!episodes.length&&!run.derived?.length;
 const exact=run.results.filter(W.exact).length;
 q('anStatus').textContent=run.total+' записа · '+episodes.length+' показани '+'резултата'+' · '+exact+' резултата на 100% · '+run.results.length+' изпълнени · '+(run.partials?.length||0)+' частични · '+(run.duplicates||0)+' идентични записа изключени · '+run.undated+' без точна дата';
 if(!episodes.length)out.append(h('p','Няма резултати при избрания филтър. Избери „Всички изпълнени правила“ или „Частични съвпадения“.','an-card'));
 for(const e of episodes)out.append(renderMatch(e.windows[0]));
 if(run.derived?.length){const box=h('details',null,'an-card');box.append(h('summary','Изчислена TSAT · '+run.derived.length),h('p','TSAT = желязо / TIBC × 100. Изчислява се само от съвместими единици и еднакъв документ, дата и материал; не участва в сигналите без предоставени референтни стойности.'));for(const d of run.derived)box.append(h('p',DF(d.day)+' · '+d.value.toLocaleString('bg-BG')+'% · '+d.iron+' / '+d.tibc+' · '+d.doc));out.append(box)}
 if(run.availability?.length){const box=h('details',null,'an-card');box.append(h('summary','Покритие на данните по правила · '+run.availability.length));const list=h('div',null,'an-data-coverage');for(const r of run.availability){const line=h('div',null,'an-struct-line');line.append(h('strong',r.id+' · '+r.name),h('span',r.missing.length?'Липсват: '+r.missing.join(' · '):'Налични записи за всички показатели'));list.append(line)}box.append(list);out.append(box)}

}
function groupedResult(r,rule){const {observations,...rest}=r;return {...rest,grouped:true,interpretation:rule.interpretation||rule.note||'',conditions:r.conditions.map(c=>({...c,status:r.missing.includes(c.marker)?'missing':r.notMatched.includes(c.marker)?'different':'match'})),unmet:r.groupStatuses.filter(g=>g.status!=='matched').map(g=>g.markers.join(' / '))};}
q('anRun').onclick=()=>{try{if(periodPreset)applyPeriod(periodPreset);if(!mcSnapshot&&!allRows92.length)throw Error('Няма заредени лабораторни записи. Обнови Google Sheets.');const chosen=new Set([...q('anSelect').querySelectorAll('input:checked')].map(c=>c.value));const selected=rules.filter(r=>chosen.has(r.id)&&r.enabled).map(r=>({...r,days:r.sameDoc?1:(r.kind==='grouped'&&G.compileRule(r).trend&&+q('anDays').value===1?r.days:(+q('anDays').value||r.days))}));if(!selected.length)throw Error('Избери комбинации.');const from=q('anFrom').value,to=q('anTo').value;const filters=contextFilters(),scoped=W.filterRows(allRows92,filters).filter(r=>!Number.isFinite(A.date(r.day))||(A.date(r.day)>=A.date(from)&&A.date(r.day)<=A.date(to))),normalized=W.normalizeRows(scoped),input=normalized.rows;const run=W.scanPhases(input,selected,from,to,events);const grouped=selected.filter(r=>r.kind==='grouped'),map=new Map(grouped.map(r=>[r.id,r]));const g=G.run(input,grouped,from,to,{deriveTSAT:false,includeEvaluations:true});if(g.ruleErrors.length)throw Error(g.ruleErrors.map(r=>r.error).join('; '));const full=new Set(g.results.map(r=>r.id)), partials=new Map();for(const r of sorted(g.evaluations.filter(r=>r.status==='partial'&&!full.has(r.id))))if(!partials.has(r.id))partials.set(r.id,r);run.results=sorted(run.results.concat(g.results.map(r=>groupedResult(r,map.get(r.id)))));run.partials=sorted(run.partials.concat([...partials.values()].map(r=>groupedResult(r,map.get(r.id)))));const definitions=new Map(selected.map(r=>[r.id,r]));run.results=run.results.map(r=>W.result(r,definitions.get(r.id)));run.partials=run.partials.map(r=>W.result(r,definitions.get(r.id)));run.ruleDefinitions=selected;run.availability=W.availability(input,selected,from,to);run.contextFilters=filters;run.events=events.map(e=>({...e}));run.duplicates=normalized.duplicates;run.created=new Date().toISOString();renderResult(run);q('anRuleSelect').open=false;history.unshift(run);history=history.slice(0,30);persist()}catch(e){q('anStatus').textContent=e.message;current=null;q('anResults').replaceChildren();q('anExport').disabled=q('anExportJSON').disabled=true}};

q('anExport').onclick=()=>{if(!current)return;const rows=[['Епизод ID','Правило ID','Версия','Комбинация','Статус','Епизод от','Епизод до','Брой прозорци','Прозорец от','Прозорец до','Съвпадения','Общо условия','Покритие %','Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник','Материал','Контекст','Неоценими','Противоречия','Интерпретация']];
 for(const e of displayed(current))for(const r of e.windows){const g=W.gaps(r);for(const x of (r.evidence?.length?r.evidence:[{}]))rows.push([e.episodeId,r.id,r.ruleVersion||'',r.rule,e.status==='partial'?'Частично':'Изпълнено',DF(e.from),DF(e.to),e.windowCount,DF(r.from),DF(r.to),r.count,r.total,W.percent(r),x.day?DF(x.day):'',x.marker||'',x.result==null?'':NF(x.result),W.unit(x.unit),x.min==null?'':NF(x.min),x.max==null?'':NF(x.max),dirText[x.direction]||'',x.doc||'',x.source||'',x.mat||x.material||'',Object.entries(e.context).map(([k,v])=>W.contextFields[k]+': '+v.join(' / ')).join('; '),g.missing.join('; '),g.conflict.join('; '),r.interpretation||''])}
 for(const d of current.derived||[])rows.push(['','','','TSAT','Изчислено; без оценка','','','','','','','','',DF(d.day),'TSAT',NF(d.value),'%','','','',d.doc,d.source,'','','','','Желязо / TIBC × 100']);
 saveTSV96(rows,'MCase-analiz-'+current.from+'-'+current.to)};
q('anExportJSON').onclick=()=>{if(!current)return;const payload={schemaVersion:1,analysisDate:current.created,from:current.from,to:current.to,filter:q('anMode').value,group:groupedView(),gapDays:0,latest:q('anLatest').checked,contextFilters:current.contextFilters||{},events:current.events||[],ruleDefinitions:current.ruleDefinitions||[],availability:current.availability||[],episodes:displayed(current),derived:current.derived||[]};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=h('a');a.href=url;a.download='MCase-analiz-'+current.from+'-'+current.to+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
q('anPersist').checked=read(hk,null)!==null;if(q('anPersist').checked){const stored=read(hk,[]);history=Array.isArray(stored)?stored:[]}
function persist(){try{if(q('anPersist').checked)localStorage.setItem(hk,JSON.stringify(history));else localStorage.removeItem(hk)}catch{q('anStatus').textContent='Неуспешно локално запазване на историята.'}}
q('anPersist').onchange=persist;q('anClearHistory').onclick=()=>{if(confirm('Изчистване на историята на анализите?')){history=[];persist();renderHistory()}};
function renderHistory(){const box=q('anHistoryList');box.replaceChildren();if(!history.length)box.append(h('p','Няма запазени анализи.'));for(const r of history){const card=h('div',null,'an-card an-rule-head');card.append(h('strong',DF(r.from)+' — '+DF(r.to)),h('span',new Date(r.created).toLocaleString('bg-BG')+' · '+r.results.length+' съвпадения'),button('Отвори',()=>{q('anFrom').value=r.from;q('anTo').value=r.to;manualPeriod();tab('scan');for(const [k,sel] of Object.entries(contextSelects))sel.value=r.contextFilters?.[k]||'';renderResult(r)}),button('Изтрий',()=>{history=history.filter(x=>x!==r);persist();renderHistory()}));box.append(card)}}
if(new URLSearchParams(location.search).get('analysis')==='1'){open()}
})();
