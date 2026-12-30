(async()=>{
'use strict';
const A=window.MCaseAnalysis, key='mcase:analysis:rules:v4', hk='mcase:analysis:history:v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const X=window.MCaseAdvanced,G=window.MCaseGrouped,W=window.MCaseWorkflow,O=window.MCaseOther;
function analysisInput(){const extra=O.importOthers(typeof otherSheets==='undefined'?[]:otherSheets);return {rows:[...allRows92,...extra.rows],extra}}
let base=A.defaults(), dictionaryError='';
try{const reply=await fetch('analysis-rules.json?v=143',{cache:'no-cache'});if(!reply.ok)throw Error('HTTP '+reply.status);const data=await reply.json();base=X.validate(data.rules)}catch(e){dictionaryError='Файлът с новия речник не се зареди. Налични са старите правила или локалният речник.'}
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
const complexMigrationKey='mcase:analysis:complex-v136';
if(!dictionaryError&&!read(complexMigrationKey,false)){
 const ids=new Set(rules.map(r=>r.id));rules=W.versionRules(rules.concat(base.filter(r=>/^C(?:0[1-9]|1[0-4])$/.test(r.id)&&!ids.has(r.id))));
 try{localStorage.setItem(complexMigrationKey,'true')}catch{}
}
const refMigration143='mcase:analysis:references-v143';
if(!dictionaryError&&!read(refMigration143,false)){
 const updated=new Set(["C01", "C02", "C08", "G12", "G25", "G29", "G36", "G43", "G44", "G45", "M1", "M10", "M11", "M12", "M13", "M15", "M2", "M26", "R10", "R12", "R16", "R18", "R19", "R26", "R3", "R30", "R33", "R34", "R35", "R4", "R40", "R41", "R46", "R8"]);
 rules=W.versionRules(rules.map(r=>{const b=baseReferences.get(r.id);return updated.has(r.id)&&b?.name===r.name?{...r,reference:b.reference,interpretation:b.interpretation}:r}));
 try{localStorage.setItem(refMigration143,'true')}catch{}
}
if(!dictionaryError)try{localStorage.setItem(key,JSON.stringify(rules))}catch{}
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(text,fn,cls)=>{const e=h('button',text,cls);e.type='button';e.onclick=fn;return e};
const dlg=h('dialog');dlg.id='analysis108';dlg.setAttribute('aria-labelledby','anTitle');
dlg.innerHTML='<header class="an-head"><div><h2 id="anTitle">Автоматичен анализ</h2><p>Комбинации от лабораторни отклонения · подредени по съвпадение</p></div><div class="an-head-actions"><button type="button" id="anRun" class="an-primary">Сканирай записи</button><button id="anClose" type="button" aria-label="Затвори">Затвори ×</button></div></header><nav class="an-tabs" aria-label="Раздели"><button type="button" data-tab="scan">Сканиране</button><button type="button" data-tab="rules">Речник</button><button type="button" data-tab="history">История</button></nav><section id="anScan"><div class="an-config"><div class="an-period"><strong>Период на анализа</strong><div class="an-presets"><button type="button" id="an7" data-period="7" aria-pressed="false">7 дни</button><button type="button" id="an14" data-period="14" aria-pressed="true">14 дни</button><button type="button" id="anMonth" data-period="month" aria-pressed="false">Последен месец</button><button type="button" id="anEntire" data-period="all" aria-pressed="false">Целият период</button></div></div><div class="an-controls"><label>От дата<input type="date" id="anFrom"></label><label>До дата<input type="date" id="anTo"></label><label>Диапазон за покриване<select id="anDays"><option value="">По правило</option><option value="1">Една дата</option><option value="3">До 3 дни</option><option value="7">До 7 дни</option><option value="14" selected>До 14 дни</option></select></label><label class="an-check" title="Последен действителен запис към края на периода, до 30 дни назад. Само справочен контекст."><input type="checkbox" id="anCarry"><span>Последна известна стойност — валидна за справката до 30 дни<small class="an-muted" style="display:block;font-weight:400">До следващо измерване, максимум 30 дни от датата на записа. Справочно, не като нов резултат.</small></span></label></div><details class="an-card an-context"><summary>Контекст на изследванията</summary><div id="anContext" class="an-context-grid"></div><small>Използват се само изрично записаните полета. Дата на събитие не доказва час или фаза на пробата.</small></details><details class="an-card an-rule-select" id="anRuleSelect"><summary><span>Комбинации за проверка</span><span id="anSelectedCount" class="an-selected-count"></span></summary><div class="an-actions"><button type="button" id="anAll">Всички</button><button type="button" id="anNone">Изчисти</button></div><div id="anSelect" class="an-select"></div></details><details class="an-card an-events"><summary>Медицински събития за анализа</summary><p>Добави потвърдени дати само за текущата сесия. Същата дата не доказва ред преди/след.</p><div class="an-actions"><input type="date" id="anEventDate" aria-label="Дата на събитие"><select id="anEventType" aria-label="Вид събитие"></select><button id="anAddEvent" type="button">Добави</button></div><div id="anEvents"></div><div class="an-actions"><button id="anDemoReset" type="button">Възстанови предоставения списък</button></div><small>Събития по предоставена информация; планираните не участват в анализа. Датите 23–24.11 са запазени отделно, без заключение за броя преливания.</small></details></div><div class="an-results-controls"><label>Изглед<select id="anPositiveMode"><option value="all">Всички · подобрени първо</option><option value="positive">Положителна динамика</option><option value="deviations">Отклонения</option></select></label><label>Резултати<select id="anMode"><option value="100">Само 100% съвпадения</option><option value="full">Всички изпълнени правила</option><option value="partial">Частични съвпадения</option><option value="all">Всички резултати</option></select></label><label class="an-check"><input id="anLatest" type="checkbox"> Само последната дата</label></div><div class="an-result-toolbar"><p id="anStatus" role="status"></p><div class="an-actions"><button type="button" id="anExport" disabled>Експорт TSV</button><button type="button" id="anExportJSON" disabled>Експорт JSON</button></div></div><div id="anResults"></div></section><section id="anRules" hidden><div class="an-actions"><button id="anNew" type="button" class="an-primary">Нова комбинация</button><button id="anNewAdvanced" type="button">Нова многофакторна</button><button id="anNewGrouped" type="button">Нова групова</button><button id="anImportRules" type="button">Импорт JSON</button><button id="anExportRules" type="button">Експорт JSON</button><button id="anReset" type="button">Начални комбинации</button><input id="anRuleFile" type="file" accept=".json,application/json" hidden></div><p>Редактирай комбинациите: избери задължителни и допълващи показатели, посока, минимум и прозорец. Задължителните условия трябва да са изпълнени; всеки различен показател се брои веднъж.</p><p id="anRuleMessage" role="status"></p><p><a href="analysis-rules-guide.md" download>Инструкция за добавяне на комбинации</a></p><input id="anRuleSearch" type="search" placeholder="Търси комбинация"><div id="anRuleList"></div></section><section id="anHistory" hidden><div class="an-actions"><label><input id="anPersist" type="checkbox"> Пази историята на това устройство</label><button type="button" id="anClearHistory">Изчисти историята</button></div><p>По подразбиране историята е само за текущото отваряне на страницата. Включи съхранение само на лично устройство.</p><div id="anHistoryList"></div></section><footer class="an-foot"><strong>Съвпадение</strong> означава покритие на зададените условия, не вероятност за диагноза или спешност. Епизодите групират отделни съвпадения; не доказват непрекъснато отклонение. Няма въведени валидирани критични прагове; липсата на съвпадение не доказва безопасност. При остри симптоми не чакай справката.</footer>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id);
const DF=W.displayDate,NF=W.displayNumber;
const spanDate=r=>DF(r.from)+(r.from!==r.to?' – '+DF(r.to):'');
const compactSpanDate=r=>{const a=DF(r.from),b=DF(r.to);if(a===b)return a;return (/^\d{2}\.\d{2}\.\d{4}$/.test(a)&&/^\d{2}\.\d{2}\.\d{4}$/.test(b)&&a.slice(-4)===b.slice(-4)?a.slice(0,5):a)+'–'+b};

const contextSelects={};
for(const [k,name] of Object.entries(W.contextFields)){const l=h('label',name),select=h('select');select.setAttribute('aria-label',name);l.append(select);q('anContext').append(l);contextSelects[k]=select;}
function refreshContext(){for(const [k,select] of Object.entries(contextSelects)){const prev=select.value;select.replaceChildren(new Option('Всички',''),new Option('Не е отбелязано','__missing__'),...W.options(analysisInput().rows,k).map(v=>new Option(v,v)));if([...select.options].some(o=>o.value===prev))select.value=prev;}}
function contextFilters(){return Object.fromEntries(Object.entries(contextSelects).map(([k,s])=>[k,s.value]));}
for(const id of ['anMode','anLatest','anPositiveMode'])q(id).onchange=()=>{if(current)renderResult(current)};

q('anRuleMessage').textContent=dictionaryError;
for(const type of X.eventTypes){const o=h('option',X.eventLabels[type]);o.value=type;q('anEventType').append(o)}
const suppliedEvents=[
 ...[2,4,7,9,11,14,16,18,21,23,25,28,30].map(d=>({day:'2026-12-'+String(d).padStart(2,'0'),type:'dialysis',planned:d===30})),
 ...['2026-10-22','2026-10-23','2026-11-23','2026-11-24','2026-12-14','2026-12-18','2026-12-20'].map(day=>({day,type:'transfusion',planned:false}))
].sort((a,b)=>a.day.localeCompare(b.day)||a.type.localeCompare(b.type));
const todayBG=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia'}).format(new Date());
function planned(e){return !!e.planned||e.day>todayBG()}
function showEvents(){
 const out=q('anEvents');out.replaceChildren();
 for(const e of [...events].sort((a,b)=>a.day.localeCompare(b.day)||a.type.localeCompare(b.type))){
  const row=h('div',null,'an-actions');row.append(h('span',DF(e.day)+' · '+X.eventLabels[e.type]+(planned(e)?' · Планирано':'')));
  if(e.planned&&e.day<=todayBG())row.append(button('Потвърди',()=>{e.planned=false;showEvents()}));
  row.append(button('Премахни',()=>{events=events.filter(x=>x!==e);showEvents()}));out.append(row)
 }
}
function resetEvents(){events=suppliedEvents.map(e=>({...e}));showEvents()}
q('anDemoReset').onclick=resetEvents;resetEvents();
q('anAddEvent').onclick=()=>{const day=q('anEventDate').value,type=q('anEventType').value;if(!Number.isFinite(A.date(day))){q('anStatus').textContent='Въведи точна дата на събитие.';return}if(!events.some(e=>e.day===day&&e.type===type))events.push({day,type,planned:day>todayBG()});showEvents()};

const tabs={scan:q('anScan'),rules:q('anRules'),history:q('anHistory')};
function tab(which){q('anRun').hidden=which!=='scan';for(const [k,v] of Object.entries(tabs))v.hidden=k!==which;dlg.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===which)));if(which==='history')renderHistory();if(which==='rules')renderRules()}
dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));q('anClose').onclick=()=>dlg.close();
const opener=button('Автоматичен анализ',open,'go74 an-open');opener.id='anOpen';document.querySelector('.labLinks').prepend(opener);
let periodPreset='14';
function applyPeriod(preset){
 periodPreset=preset;
 const dates=analysisInput().rows.map(r=>A.date(r.day)).filter(Number.isFinite);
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
function selectPeriod(preset){applyPeriod(preset);if(mcSnapshot||analysisInput().rows.length)q('anRun').click()}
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
 const dl=h('datalist');dl.id='anMarkerList';const names=[...new Set([...Object.keys(A.aliases),...analysisInput().rows.map(r=>r.marker)])].sort((a,b)=>a.localeCompare(b,'bg'));for(const n of names){const o=h('option');o.value=n;dl.append(o)}
 const add=c=>{const row=h('div',null,'an-condition'),m=h('input'),d=h('select');m.placeholder='Показател';m.required=true;m.value=c?.marker||'';m.setAttribute('list',dl.id);m.setAttribute('aria-label','Показател');for(const [v,t] of Object.entries(dirText)){const o=h('option',t);o.value=v;d.append(o)}d.value=c?.direction||'any';d.setAttribute('aria-label','Посока');const req=h('input');req.type='checkbox';req.checked=!!c?.required;row.append(m,d,label('Задълж.',req),button('Премахни',()=>row.remove()));conditions.append(row)};
 rule.conditions.forEach(add);if(!rule.conditions.length){add();add()}
 const controls=h('div',null,'an-controls');controls.append(label('Име на комбинация',name),label('Прозорец (дни)',days),label('Активна',enabled),label('Един документ и материал',sameDoc));
 const save=h('button','Запази','an-primary');save.type='submit';const actions=h('div',null,'an-actions');actions.append(save,button('Отказ',()=>renderRules()),button('Изтрий',()=>{if(confirm('Изтриване на комбинацията?')){rules=rules.filter(r=>r.id!==rule.id);saveRules();renderRules()}}));
 form.append(controls,dl,conditions,button('Добави показател',()=>add()),label('Обяснение / ограничения',interpretation),label('Бележка (по избор)',note),msg,actions);card.append(form);
 form.onsubmit=e=>{e.preventDefault();const cs=[...conditions.children].map(r=>({marker:r.querySelector('input').value.trim(),direction:r.querySelector('select').value,required:r.querySelector('input[type=checkbox]').checked}));const distinct=new Set(cs.map(c=>A.canonical(c.marker)));min.value=Math.max(2,cs.filter(c=>c.required).length,Math.min(cs.length,Number(rule.min)||2));if(!name.value.trim()||cs.length<2||cs.some(c=>!c.marker)||distinct.size!==cs.length||+min.value>cs.length||+min.value<2||+min.value<cs.filter(c=>c.required).length||!Number.isInteger(+days.value)||+days.value<1){msg.textContent='Въведи поне два различни показателя и валиден минимум/прозорец.';return}const next={...rule,id:rule.id,name:name.value.trim(),min:+min.value,days:+days.value,enabled:enabled.checked,note:note.value.trim(),sameDoc:sameDoc.checked,interpretation:interpretation.value.trim(),conditions:cs};const i=rules.findIndex(r=>r.id===rule.id);if(i<0)rules.push(next);else rules[i]=next;saveRules();renderRules()};
}
q('anNew').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editRule({id:'U'+Date.now(),name:'',min:2,days:1,enabled:true,conditions:[]},card)};
q('anReset').onclick=()=>{if(confirm('Замени всички правила с началните '+base.length+' комбинации?')){rules=JSON.parse(JSON.stringify(base));saveRules();renderRules()}};
function rowsTable(rows){const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=h('thead'),tr=h('tr');['Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник','Материал'].forEach(v=>tr.append(h('th',v)));head.append(tr);t.append(head);const body=h('tbody');for(const r of rows){const row=h('tr');[DF(r.day),r.marker,NF(r.result),W.unit(r.unit),NF(r.min),NF(r.max),dirText[r.direction]||'Неоценим',r.doc,[r.source,r.sourceSheet].filter(Boolean).join(' · '),r.mat||r.material||'—'].forEach((v,i)=>row.append(h('td',v??'',i===6?'an-flag':'')));body.append(row)}t.append(body);wrap.append(t);return wrap}
function compactRows(rows){const wrap=h('div',null,'an-table-wrap an-compact-rows'),table=h('table'),head=h('thead'),header=h('tr');for(const label of ['Дата','Показател','Резултат','Реф. стойности','Оценка'])header.append(h('th',label));head.append(header);table.append(head);const body=h('tbody');
 for(const r of rows){const row=h('tr');const range=(r.min==null&&r.max==null)?'—':NF(r.min)+' – '+NF(r.max);const v=[DF(r.day),r.marker,[NF(r.result),W.unit(r.unit)].filter(Boolean).join(' '),range,dirText[r.direction]||'—'];v.forEach((value,i)=>row.append(h('td',value??'',i===4?'an-flag':'')));body.append(row)}table.append(body);wrap.append(table);return wrap;
}
function charts(rows){const out=h('div',null,'an-graphs'),groups=new Map();for(const r of rows){if(!Number.isFinite(A.number(r.result)))continue;const k=JSON.stringify([r.key||A.canonical(r.marker),W.unit(r.unit),r.source,W.contextKey(r)]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const rs of groups.values()){const box=h('div',null,'an-chart');box.append(h('strong',rs[0].marker+' · '+rs[0].unit));const values=rs.map(r=>A.number(r.result));const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;for(let i=0;i<rs.length;i++){const line=h('div',null,'an-chart-row'),bar=h('meter');bar.min=lo===hi?Math.min(0,lo):lo-span*.1;bar.max=lo===hi?hi+1:hi+span*.1;bar.value=values[i];line.append(h('span',DF(rs[i].day)),bar,h('b',NF(rs[i].result)));box.append(line)}out.append(box)}
 return out;
}
function sorted(items){return [...items].sort((a,b)=>(b.count/b.total||0)-(a.count/a.total||0)||b.count-a.count||b.to.localeCompare(a.to)||a.rule.localeCompare(b.rule,'bg'))}
const statusText={match:'Съвпадение',different:'Не съвпада',missing:'Липсва информация',unknown:'Неоценим резултат',conflict:'Противоречие'};
function criteria(items){const list=h('div',null,'an-conditions-list');for(const c of items){const item=h('div',null,'an-condition-item is-'+c.status);item.append(h('strong',c.label),h('small',statusText[c.status]||c.status));if(c.detail)item.append(h('small',c.detail));if(c.children?.length)item.append(criteria(c.children));list.append(item)}return list}
function referenceBlock(ref={},interpretation='',r=null){
 const box=h('div',null,'an-explanation an-reference');
 const field=(title,value)=>{const div=h('div',null,'an-reference-field');div.append(h('strong',title),h('p',Array.isArray(value)?value.join(title==='Свързани показатели'?' · ':'\n• ').replace(/^(?=.)/ ,title==='Свързани показатели'?'':'• '):(value||'—')));box.append(div)};
 if(r){
  field('Обяснение',ref.explanation||interpretation||'Лабораторно съвпадение с условията на правилото.');
 }else{
  field('Разшифроване',ref.breakdown);
  field('Обяснение',ref.explanation||interpretation);
 }
 field('Възможни причини',ref.causes||'Не са добавени.');
 
 if(ref.symptoms?.length)field('Възможни симптоми',ref.symptoms);
 
 if(ref.causes||ref.symptoms?.length)box.append(h('small','Справочно · възможностите и симптомите не са диагноза.','an-muted'));
 return box;
}
function resultReference(r){
 const def=(current?.ruleDefinitions||[]).find(x=>x.id===r.id&&(x.version===r.ruleVersion||!r.ruleVersion));
 const fallback=rules.find(x=>x.id===r.id&&x.version===r.ruleVersion);
 const info=window.MCaseAnalysisComment(r);
 return referenceBlock((def||fallback)?.reference||{},r.interpretation||info.text,r);
}
function matchExplanation(r){
 const explanation=resultReference(r);
 if(!r.advanced&&r.note){const note=h('div',null,'an-personal-note');note.append(h('strong','Бележка към правилото'),h('p',r.note));explanation.append(note)}
 return explanation;
}
function renderMatch(r,{periodOnly=false,explanation=null,showExplanation=true}={}){
 const partial=r.displayStatus==='partial',card=h('details',null,'an-card an-result'+(r.advanced?' an-advanced-result':'')+(periodOnly?' an-rule-period':''));
 const sum=h('summary'),title=h('span',null,'an-result-title'),label=h('span',null,'an-result-label'),meta=h('span',null,'an-result-meta');
 label.append(h('span',periodOnly?compactSpanDate(r):spanDate(r),'an-badge an-date-badge'+(partial?' an-amber':'')));
 if(!periodOnly)label.append(h('strong',r.rule));
 const count=h('span',periodOnly?W.percent(r)+'%':W.coverage(r),'an-match-count');count.setAttribute('aria-label',r.count+' от '+r.total+' условия');
 meta.append(count,h('small',partial?'Частично':''));title.append(label,meta);sum.append(title);card.append(sum);
 function fill(){
  card.append(compactRows(r.evidence));
  if(showExplanation)card.append(explanation||matchExplanation(r));
  const graph=h('details',null,'an-chart-detail');graph.append(h('summary',r.advanced?'Графики на сравнените записи':'Графики на съвпадащите записи (по показател и единица)'),charts(r.evidence));card.append(graph);
 }
 if(periodOnly)card.addEventListener('toggle',()=>{if(card.open&&card.children.length===1)fill()});else fill();
 return card;
}
function ruleCard(g){
 if(g.windowCount===1)return renderMatch(g.latest);
 const card=h('details',null,'an-card an-result an-rule-group'),sum=h('summary'),title=h('span',null,'an-result-title'),label=h('span',null,'an-result-label'),meta=h('span',null,'an-result-meta');
 const r=g.latest,partial=r.displayStatus==='partial';
 label.append(h('span',spanDate(g),'an-badge an-date-badge'),h('strong',g.rule));
 const coverage=h('span',W.coverage(r),'an-match-count');coverage.title='Покритие на най-актуалния период';
 meta.append(coverage,h('small',g.windowCount+' периода'+(partial?' · последният частичен':'')));
 title.append(label,meta);sum.append(title);card.append(sum);
 const content=h('div',null,'an-episode-body');card.append(content);
 card.addEventListener('toggle',()=>{
  if(!card.open||content.childNodes.length)return;
  content.append(h('p','Последно съвпадение: '+compactSpanDate(r),'an-rule-latest'));
  const refs=g.windows.map(matchExplanation);
  const shared=refs.every(ref=>ref.textContent===refs[0].textContent);
  const periods=h('div',null,'an-rule-periods');
  for(let i=0;i<g.windows.length;i++)periods.append(renderMatch(g.windows[i],{periodOnly:true,showExplanation:!shared,explanation:shared?null:refs[i]}));
  content.append(periods);if(shared)content.append(refs[0]);
 });
 return card;
}
function groupedView(){return false}
function displayed(run){return W.select(run,q('anMode').value,groupedView(),q('anLatest').checked,1)}
function positivePanel(run){
 const p=run.positive;if(!p){const card=h('section',null,'an-card');card.append(h('p','За положителна динамика сканирайте записите отново.'));return card;}
 const card=h('details',null,'an-card an-positive');card.open=q('anPositiveMode').value==='positive';card.append(h('summary','Положителна динамика · '+p.improved.length));
 const fmt=v=>Number(v).toLocaleString('bg-BG',{maximumFractionDigits:4});
 const dir={low:'Под норма',high:'Над норма',normal:'В норма'};
 const date=ms=>DF(A.iso(ms));
 function table(items){
  const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=t.createTHead().insertRow();
  for(const label of ['Показател','Първа стойност','Последна стойност','Резултат'])head.append(h('th',label));
  for(const x of items){
   const tr=t.insertRow();tr.insertCell().append(h('strong',x.marker),h('div',x.unit+' · '+x.b.mat,'an-muted'),h('small','Граници: '+NF(x.b.min)+' – '+NF(x.b.max),'an-muted'));
   for(const [r,d] of [[x.a,x.before],[x.b,x.after]]){
    const td=tr.insertCell();td.append(h('strong',NF(r.result)+' '+x.unit),h('div',DF(r.day)+' · '+dir[d],'an-muted'));
    const info=[r.source,r.doc,r.phase,r.transfusion?'Кръвопреливане: '+r.transfusion:''].filter(Boolean).join(' · ');
    if(info)td.append(h('small',info,'an-muted'));
   }
   const cell=tr.insertCell();cell.append(h('strong',x.label,'an-positive-label'),h('div',(x.delta>0?'+':'')+fmt(x.delta)+' '+x.unit));
  }
  wrap.append(t);return wrap;
 }
 if(p.improved.length)card.append(table(p.improved));else card.append(h('p','Няма установена положителна динамика при съпоставимите записи.'));
 if(p.profiles.length){const d=h('details',null,'an-positive-fold');d.append(h('summary','Намаляване на броя отклонения · '+p.profiles.length));for(const g of p.profiles)d.append(h('p',date(g.first)+' → '+date(g.last)+' · '+g.before+' → '+g.after+' отклонения от '+g.total+' еднакви показателя: '+g.markers.join(', ')));card.append(d)}
 if(p.stable.length){const d=h('details',null,'an-positive-fold');d.append(h('summary','Запазени нормални стойности · '+p.stable.length),table(p.stable));card.append(d)}
 const note='Сравняват се първият и последният съпоставим запис в периода, при еднакви референтни граници, единица, материал, източник и отбелязана фаза. Числовата промяна не е клинична оценка.';
 card.append(h('small',note+(p.ambiguous?' Изключени серии с противоречиви записи: '+p.ambiguous+'.':''),'an-muted'));
 return card;
}
function carryPanel(c){
 const box=h('details',null,'an-card an-carry');box.open=true;
 box.append(h('summary','Последни известни стойности · '+DF(c.asOf)),h('p','Максимална давност 30 календарни дни. Стойностите остават с оригиналната дата; предходните записи са само контекст, не нови измервания или потвърдени съвпадения.'));
 if(!c.rows.length){box.append(h('p','Няма налични записи до 30 дни назад за избраните комбинации.'));return box}
 const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=t.createTHead().insertRow();
 for(const x of ['Показател','Резултат','Измерено на','Давност','Оценка / контекст','Документ'])head.append(h('th',x));
 for(const r of c.rows){const tr=t.insertRow();tr.insertCell().append(h('strong',r.marker),h('small',[r.mat||r.material,r.phase||r.dialysisPhase||r.context].filter(Boolean).join(' · '),'an-muted'));tr.insertCell().textContent=NF(r.result)+' '+W.unit(r.unit);tr.insertCell().textContent=DF(r.day);tr.insertCell().textContent=r.age+' дни';const status=r.ambiguous?'Различни записи – не се избира един резултат':(dirText[r.direction]||'Неоценим')+' · '+(r.carried?'Предходна стойност':'Измерено на датата');tr.insertCell().textContent=status;tr.insertCell().textContent=[r.source,r.doc].filter(Boolean).join(' · ');if(r.carried)tr.className='an-carry-old'}
 wrap.append(t);box.append(wrap);
 if(c.rules.length){const linked=h('details',null,'an-card');linked.append(h('summary','Предходни показатели към комбинации · '+c.rules.length));for(const r of c.rules)linked.append(h('p',r.id+' · '+r.name+' — '+r.markers.join(' · ')));box.append(linked)}
 return box;
}
function renderResult(run){
 current=run;const out=q('anResults');out.replaceChildren();const mode=q('anPositiveMode').value,episodes=mode==='positive'?[]:displayed(run);const positive=mode!=='deviations'?positivePanel(run):null;if(positive)out.append(positive);if(mode!=='positive'&&run.carry)out.append(carryPanel(run.carry));
 q('anExport').disabled=q('anExportJSON').disabled=!episodes.length&&!run.derived?.length&&!(mode!=='positive'&&run.carry?.rows.length)&&!(positive&&(run.positive?.improved.length||run.positive?.stable.length));
 const exact=run.results.filter(W.exact).length, groups=W.groupByRule(episodes);
 q('anStatus').textContent=run.total+' записа'+(run.otherCount?' (Други: '+run.otherCount+')':'')+(mode!=='deviations'&&run.positive?' · '+run.positive.improved.length+' с положителна динамика':'')+' · '+groups.length+' справки · '+episodes.length+' съвпадения'+' · '+exact+' резултата на 100% · '+run.results.length+' изпълнени · '+(run.partials?.length||0)+' частични · '+(run.duplicates||0)+' идентични записа изключени · '+run.undated+' без точна дата';
 if(mode!=='positive'&&!episodes.length)out.append(h('p','Няма резултати при избрания филтър. Избери „Всички изпълнени правила“ или „Частични съвпадения“.','an-card'));
 for(const g of groups)out.append(ruleCard(g));
 if(mode!=='positive'&&run.derived?.length){const box=h('details',null,'an-card');box.append(h('summary','Изчислена TSAT · '+run.derived.length),h('p','TSAT = желязо / TIBC × 100. Изчислява се само от съвместими единици и еднакъв документ, дата и материал; не участва в сигналите без предоставени референтни стойности.'));for(const d of run.derived)box.append(h('p',DF(d.day)+' · '+d.value.toLocaleString('bg-BG')+'% · '+d.iron+' / '+d.tibc+' · '+d.doc));out.append(box)}
 if(mode!=='positive'&&run.availability?.length){const box=h('details',null,'an-card');box.append(h('summary','Покритие на данните по правила · '+run.availability.length));const list=h('div',null,'an-data-coverage');for(const r of run.availability){const line=h('div',null,'an-struct-line');line.append(h('strong',r.id+' · '+r.name),h('span',r.missing.length?'Липсват: '+r.missing.join(' · '):'Налични записи за всички показатели'));list.append(line)}box.append(list);out.append(box)}

}
function groupedResult(r,rule){const {observations,...rest}=r;return {...rest,grouped:true,interpretation:rule.interpretation||rule.note||'',conditions:r.conditions.map(c=>({...c,status:r.missing.includes(c.marker)?'missing':r.notMatched.includes(c.marker)?'different':'match'})),unmet:r.groupStatuses.filter(g=>g.status!=='matched').map(g=>g.markers.join(' / '))};}
q('anRun').onclick=()=>{try{if(periodPreset)applyPeriod(periodPreset);const combined=analysisInput();if(!mcSnapshot&&!combined.rows.length)throw Error('Няма заредени лабораторни записи. Обнови Google Sheets.');const chosen=new Set([...q('anSelect').querySelectorAll('input:checked')].map(c=>c.value));const selected=rules.filter(r=>chosen.has(r.id)&&r.enabled).map(r=>({...r,days:(r.id==='C11'||r.id==='C14')?r.days:r.sameDoc?1:(r.kind==='grouped'&&G.compileRule(r).trend&&+q('anDays').value===1?r.days:(+q('anDays').value||r.days))}));if(!selected.length)throw Error('Избери комбинации.');const from=q('anFrom').value,to=q('anTo').value;const filters=contextFilters(),scoped=W.filterRows(combined.rows,filters).filter(r=>!Number.isFinite(A.date(r.day))||(A.date(r.day)>=A.date(from)&&A.date(r.day)<=A.date(to))),normalized=W.normalizeRows(scoped),input=normalized.rows;const run=W.scanPhases(input,selected,from,to,events.filter(e=>!planned(e)));const grouped=selected.filter(r=>r.kind==='grouped'),map=new Map(grouped.map(r=>[r.id,r]));const g=G.run(input,grouped,from,to,{deriveTSAT:false,includeEvaluations:true});if(g.ruleErrors.length)throw Error(g.ruleErrors.map(r=>r.error).join('; '));const full=new Set(g.results.map(r=>r.id)), partials=new Map();for(const r of sorted(g.evaluations.filter(r=>r.status==='partial'&&!full.has(r.id))))if(!partials.has(r.id))partials.set(r.id,r);run.results=sorted(run.results.concat(g.results.map(r=>groupedResult(r,map.get(r.id)))));run.partials=sorted(run.partials.concat([...partials.values()].map(r=>groupedResult(r,map.get(r.id)))));const definitions=new Map(selected.map(r=>[r.id,r]));run.results=run.results.map(r=>W.result(r,definitions.get(r.id)));run.partials=run.partials.map(r=>W.result(r,definitions.get(r.id)));run.ruleDefinitions=selected;run.availability=W.availability(input,selected,from,to);run.contextFilters=filters;run.carry=q('anCarry').checked?window.MCaseCarry.snapshot(W.normalizeRows(W.filterRows(combined.rows,filters)).rows,selected,to):null;run.events=events.map(e=>({...e}));run.duplicates=normalized.duplicates;run.otherCount=input.filter(r=>r.sourceSheet).length;run.otherSkipped=combined.extra.skipped;run.positive=window.MCasePositive.scan(input,from,to);run.created=new Date().toISOString();renderResult(run);q('anRuleSelect').open=false;history.unshift(run);history=history.slice(0,30);persist()}catch(e){q('anStatus').textContent=e.message;current=null;q('anResults').replaceChildren();q('anExport').disabled=q('anExportJSON').disabled=true}};

q('anExport').onclick=()=>{if(!current)return;const rows=[['Епизод ID','Правило ID','Версия','Комбинация','Статус','Епизод от','Епизод до','Брой прозорци','Прозорец от','Прозорец до','Съвпадения','Общо условия','Покритие %','Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник','Материал','Контекст','Неоценими','Противоречия','Интерпретация']];
 if(q('anPositiveMode').value!=='deviations')for(const v of [...(current.positive?.improved||[]),...(current.positive?.stable||[])])for(const x of [v.a,v.b])rows.push(['','','',v.marker,v.label,DF(A.iso(v.first)),DF(A.iso(v.last)),'','','','','','',DF(x.day),x.marker,NF(x.result),W.unit(x.unit),NF(x.min),NF(x.max),x===v.a?v.before:v.after,x.doc||'',x.source||'',x.mat||'',x.phase||'','','','Съпоставени лабораторни резултати']);
 if(q('anPositiveMode').value!=='positive')for(const e of displayed(current))for(const r of e.windows){const g=W.gaps(r);for(const x of (r.evidence?.length?r.evidence:[{}]))rows.push([e.episodeId,r.id,r.ruleVersion||'',r.rule,e.status==='partial'?'Частично':'Изпълнено',DF(e.from),DF(e.to),e.windowCount,DF(r.from),DF(r.to),r.count,r.total,W.percent(r),x.day?DF(x.day):'',x.marker||'',x.result==null?'':NF(x.result),W.unit(x.unit),x.min==null?'':NF(x.min),x.max==null?'':NF(x.max),dirText[x.direction]||'',x.doc||'',x.source||'',x.mat||x.material||'',Object.entries(e.context).map(([k,v])=>W.contextFields[k]+': '+v.join(' / ')).join('; '),g.missing.join('; '),g.conflict.join('; '),r.interpretation||''])}
 if(q('anPositiveMode').value!=='positive')for(const d of current.derived||[])rows.push(['','','','TSAT','Изчислено; без оценка','','','','','','','','',DF(d.day),'TSAT',NF(d.value),'%','','','',d.doc,d.source,'','','','','Желязо / TIBC × 100']);
 if(q('anPositiveMode').value!=='positive')for(const x of current.carry?.rows||[])rows.push(['','','','Последна известна стойност',x.carried?'Предходна · справочно':'Измерено на датата','','','','',DF(current.carry.asOf),'','','',DF(x.day),x.marker,NF(x.result),W.unit(x.unit),NF(x.min),NF(x.max),x.ambiguous?'Различни записи':dirText[x.direction]||'',x.doc||'',x.source||'',x.mat||x.material||'','Давност: '+x.age+' дни','','','Не участва в изчисляване на съвпадения']);
 saveTSV96(rows,'MCase-analiz-'+current.from+'-'+current.to)};
q('anExportJSON').onclick=()=>{if(!current)return;const payload={schemaVersion:1,analysisDate:current.created,from:current.from,to:current.to,filter:q('anMode').value,group:groupedView(),gapDays:0,latest:q('anLatest').checked,contextFilters:current.contextFilters||{},events:current.events||[],ruleDefinitions:current.ruleDefinitions||[],availability:current.availability||[],carry:q('anPositiveMode').value==='positive'?null:current.carry||null,view:q('anPositiveMode').value,positive:q('anPositiveMode').value==='deviations'?null:current.positive||null,episodes:q('anPositiveMode').value==='positive'?[]:displayed(current),derived:q('anPositiveMode').value==='positive'?[]:current.derived||[]};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=h('a');a.href=url;a.download='MCase-analiz-'+current.from+'-'+current.to+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
q('anPersist').checked=read(hk,null)!==null;if(q('anPersist').checked){const stored=read(hk,[]);history=Array.isArray(stored)?stored:[]}
function persist(){try{if(q('anPersist').checked)localStorage.setItem(hk,JSON.stringify(history));else localStorage.removeItem(hk)}catch{q('anStatus').textContent='Неуспешно локално запазване на историята.'}}
q('anPersist').onchange=persist;q('anClearHistory').onclick=()=>{if(confirm('Изчистване на историята на анализите?')){history=[];persist();renderHistory()}};
function renderHistory(){const box=q('anHistoryList');box.replaceChildren();if(!history.length)box.append(h('p','Няма запазени анализи.'));for(const r of history){const card=h('div',null,'an-card an-rule-head');card.append(h('strong',DF(r.from)+' — '+DF(r.to)),h('span',new Date(r.created).toLocaleString('bg-BG')+' · '+r.results.length+' съвпадения'),button('Отвори',()=>{q('anFrom').value=r.from;q('anTo').value=r.to;manualPeriod();tab('scan');q('anCarry').checked=!!r.carry;for(const [k,sel] of Object.entries(contextSelects))sel.value=r.contextFilters?.[k]||'';renderResult(r)}),button('Изтрий',()=>{history=history.filter(x=>x!==r);persist();renderHistory()}));box.append(card)}}
if(new URLSearchParams(location.search).get('analysis')==='1'){open()}
})();
