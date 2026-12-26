(async()=>{
'use strict';
const A=window.MCaseAnalysis, key='mcase:analysis:rules:v3', hk='mcase:analysis:history:v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const X=window.MCaseAdvanced;
let base=A.defaults(), dictionaryError='';
try{const reply=await fetch('analysis-rules.json?v=113',{cache:'no-cache'});if(!reply.ok)throw Error('HTTP '+reply.status);const data=await reply.json();base=X.validate(data.rules)}catch(e){dictionaryError='Файлът с новия речник не се зареди. Налични са старите правила или локалният речник.'}
const older=read('mcase:analysis:rules:v2',null);
let rules=read(key,null),history=[],current=null,events=[];
if(!Array.isArray(rules)){
 const previous=older||A.migrate(read('mcase:analysis:rules:v1',null));
 rules=base.map(r=>{const old=previous.find(x=>x.id===r.id);if(!old)return r;if(r.id==='R18'&&old.name==='Системно отражение – неспецифични показатели')return {...old,name:r.name,interpretation:r.interpretation};return old}).concat(previous.filter(r=>!base.some(x=>x.id===r.id)));
}
try{X.validate(rules)}catch{rules=base}
if(!dictionaryError)try{localStorage.setItem(key,JSON.stringify(rules))}catch{}
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(text,fn,cls)=>{const e=h('button',text,cls);e.type='button';e.onclick=fn;return e};
const dlg=h('dialog');dlg.id='analysis108';dlg.setAttribute('aria-labelledby','anTitle');
dlg.innerHTML='<header class="an-head"><div><h2 id="anTitle">Автоматичен анализ</h2><p>Комбинации от лабораторни отклонения · подредени по съвпадение</p></div><div class="an-head-actions"><button type="button" id="anRun" class="an-primary">Сканирай записи</button><button id="anClose" type="button" aria-label="Затвори">Затвори ×</button></div></header><nav class="an-tabs" aria-label="Раздели"><button type="button" data-tab="scan">Сканиране</button><button type="button" data-tab="rules">Речник</button><button type="button" data-tab="history">История</button></nav><section id="anScan"><div class="an-config"><div class="an-period"><strong>Период на анализа</strong><div class="an-presets"><button type="button" id="an14" aria-pressed="true">Последни 14 дни</button><button type="button" id="anMonth" aria-pressed="false">Последен месец</button></div></div><div class="an-controls"><label>От дата<input type="date" id="anFrom"></label><label>До дата<input type="date" id="anTo"></label><label>Минимум (обикновени правила)<select id="anMin"><option value="">По правило</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label><label>Времеви прозорец<select id="anDays"><option value="">По правило</option><option value="1">Една дата</option><option value="3">До 3 дни</option><option value="7">До 7 дни</option><option value="14">До 14 дни</option></select></label></div><details class="an-card an-rule-select" id="anRuleSelect"><summary><span>Комбинации за проверка</span><span id="anSelectedCount" class="an-selected-count"></span></summary><div class="an-actions"><button type="button" id="anAll">Всички</button><button type="button" id="anNone">Изчисти</button></div><div id="anSelect" class="an-select"></div></details><details class="an-card an-events"><summary>Медицински събития за анализа</summary><p>Добави потвърдени дати само за текущата сесия. Същата дата не доказва ред преди/след.</p><div class="an-actions"><input type="date" id="anEventDate" aria-label="Дата на събитие"><select id="anEventType" aria-label="Вид събитие"></select><button id="anAddEvent" type="button">Добави</button></div><div id="anEvents"></div></details></div><div class="an-result-toolbar"><p id="anStatus" role="status"></p><button type="button" id="anExport" disabled>Експорт TSV</button></div><div id="anResults"></div></section><section id="anRules" hidden><div class="an-actions"><button id="anNew" type="button" class="an-primary">Нова комбинация</button><button id="anNewAdvanced" type="button">Нова многофакторна</button><button id="anImportRules" type="button">Импорт JSON</button><button id="anExportRules" type="button">Експорт JSON</button><button id="anReset" type="button">Начални комбинации</button><input id="anRuleFile" type="file" accept=".json,application/json" hidden></div><p>Редактирай комбинациите: избери задължителни и допълващи показатели, посока, минимум и прозорец. Задължителните условия трябва да са изпълнени; всеки различен показател се брои веднъж.</p><p id="anRuleMessage" role="status"></p><p><a href="analysis-rules-guide.md" download>Инструкция за добавяне на комбинации</a></p><input id="anRuleSearch" type="search" placeholder="Търси комбинация"><div id="anRuleList"></div></section><section id="anHistory" hidden><div class="an-actions"><label><input id="anPersist" type="checkbox"> Пази историята на това устройство</label><button type="button" id="anClearHistory">Изчисти историята</button></div><p>По подразбиране историята е само за текущото отваряне на страницата. Включи съхранение само на лично устройство.</p><div id="anHistoryList"></div></section><footer class="an-foot"><strong>Внимание *</strong> означава автоматично съвпадение на условия, не медицинска оценка на риска. Медицински предупреждения: няма въведени валидирани критични прагове. Липсата на съвпадение не доказва безопасност. При остри симптоми не чакай справката.</footer>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id);
q('anRuleMessage').textContent=dictionaryError;
for(const type of X.eventTypes){const o=h('option',X.eventLabels[type]);o.value=type;q('anEventType').append(o)}
function showEvents(){const out=q('anEvents');out.replaceChildren();for(const e of events){const row=h('div',null,'an-actions');row.append(h('span',e.day+' · '+X.eventLabels[e.type]),button('Премахни',()=>{events=events.filter(x=>x!==e);showEvents()}));out.append(row)}}
q('anAddEvent').onclick=()=>{const day=q('anEventDate').value,type=q('anEventType').value;if(!Number.isFinite(A.date(day))){q('anStatus').textContent='Въведи точна дата на събитие.';return}if(!events.some(e=>e.day===day&&e.type===type))events.push({day,type});showEvents()};

const tabs={scan:q('anScan'),rules:q('anRules'),history:q('anHistory')};
function tab(which){q('anRun').hidden=which!=='scan';for(const [k,v] of Object.entries(tabs))v.hidden=k!==which;dlg.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===which)));if(which==='history')renderHistory();if(which==='rules')renderRules()}
dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));q('anClose').onclick=()=>dlg.close();
const opener=button('Автоматичен анализ',open,'go74 an-open');opener.id='anOpen';document.querySelector('.labLinks').prepend(opener);
let periodPreset='14';
function applyPeriod(preset){
 periodPreset=preset;
 const dates=allRows92.map(r=>A.date(r.day)).filter(Number.isFinite);
 const end=dates.length?Math.max(...dates):A.date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia'}).format(new Date()));
 let start=end-13*86400000;
 if(preset==='month'){
  const d=new Date(end), y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
  const maxDay=new Date(Date.UTC(y,m,0)).getUTCDate();
  start=Date.UTC(y,m-1,Math.min(day,maxDay));
 }
 q('anFrom').value=A.iso(start);q('anTo').value=A.iso(end);
 q('an14').setAttribute('aria-pressed',String(preset==='14'));q('anMonth').setAttribute('aria-pressed',String(preset==='month'));
}
q('an14').onclick=()=>applyPeriod('14');q('anMonth').onclick=()=>applyPeriod('month');
function manualPeriod(){periodPreset='';q('an14').setAttribute('aria-pressed','false');q('anMonth').setAttribute('aria-pressed','false')}
q('anFrom').oninput=q('anTo').oninput=manualPeriod;
function open(){
 if(periodPreset)applyPeriod(periodPreset);
 renderSelection();tab('scan');dlg.showModal();
 if(dictionaryError)q('anStatus').textContent=dictionaryError;else if(!mcSnapshot)q('anStatus').textContent='Изчаква се зареждане на Google Sheets. Ако данните не са заредени, обнови ги от основния екран.';
}
function saveRules(){try{localStorage.setItem(key,JSON.stringify(rules))}catch{q('anRuleMessage').textContent='Настройките не могат да се запазят на устройството. Експортирай JSON.'}renderSelection()}
function renderSelection(){
 const box=q('anSelect'),old=new Map([...box.querySelectorAll('input')].map(c=>[c.value,c.checked]));box.replaceChildren();
 for(const r of rules){const l=h('label'),c=h('input');c.type='checkbox';c.value=r.id;c.checked=old.has(r.id)?old.get(r.id)&&r.enabled:r.enabled;c.disabled=!r.enabled;l.append(c,h('span',r.name+(r.enabled?'':' (изключено)')));box.append(l);c.onchange=updateSelectionCount}updateSelectionCount();
}
function updateSelectionCount(){const n=q('anSelect').querySelectorAll('input:checked:not(:disabled)').length;q('anSelectedCount').textContent=n+' / '+rules.length+' избрани'}
q('anAll').onclick=()=>{q('anSelect').querySelectorAll('input:not(:disabled)').forEach(c=>c.checked=true);updateSelectionCount()};q('anNone').onclick=()=>{q('anSelect').querySelectorAll('input').forEach(c=>c.checked=false);updateSelectionCount()};
const dirText={low:'Под норма ↓',high:'Над норма ↑',any:'Извън норма ↕',normal:'В норма ↔',positive:'Положителен +',negative:'Отрицателен −'};
function renderRules(){
 const box=q('anRuleList');box.replaceChildren();const search=q('anRuleSearch').value.toLowerCase();
 for(const rule of rules.filter(r=>!search||r.name.toLowerCase().includes(search)||r.id.toLowerCase().includes(search))){const card=h('article',null,'an-card'),head=h('div',null,'an-rule-head');head.append(h('strong',rule.name),h('span',rule.id+' · '+(rule.kind==='advanced'?'Многофакторна · '+rule.required.items.length+' основни':rule.min+' от '+rule.conditions.length)+' · '+rule.days+' дни'+(rule.enabled?'':' · изключено'),'an-muted'),button('Редактирай',()=>rule.kind==='advanced'?editAdvanced(rule,card):editRule(rule,card)));card.append(head,h('p',rule.kind==='advanced'?X.label(rule.required):rule.conditions.map(c=>c.marker+' '+({low:'↓',high:'↑',any:'↕',normal:'↔',positive:'+',negative:'−'}[c.direction])+(c.required?' *':'')).join(' · ')));if(rule.interpretation)card.append(h('p',rule.interpretation,'an-muted'));box.append(card)}
}
q('anRuleSearch').oninput=renderRules;
function editAdvanced(rule,card){
 if(card.querySelector('form'))return;
 const form=h('form',null,'an-editor'),input=h('textarea'),msg=h('p'),save=h('button','Запази','an-primary');save.type='submit';input.rows=18;input.spellcheck=false;input.value=JSON.stringify(rule,null,2);input.setAttribute('aria-label','Дефиниция JSON');
 form.append(h('strong','Редактор на многофакторна комбинация'),h('p','required: основни условия (all = И, any = ИЛИ, min = минимум). support: допълващи. status, trend, delta, deltaPercent, persistence, event. exclusions: условие за изключване; conflicts: противоречие. days: прозорец; minSupport: минимум подкрепящи. confirmation: какво е нужно за потвърждение.'),input,msg,save,button('Отказ',renderRules),button('Изтрий',()=>{if(confirm('Изтриване на комбинацията?')){rules=rules.filter(r=>r.id!==rule.id);saveRules();renderRules()}}));card.append(form);
 form.onsubmit=e=>{e.preventDefault();try{const next=JSON.parse(input.value);if(next.id!==rule.id||next.kind!=='advanced')throw Error('Не променяй ID и kind.');const updated=rules.filter(r=>r.id!==rule.id).concat(next);X.validate(updated);rules=updated;saveRules();renderRules()}catch(e){msg.textContent=e.message}};
}
q('anNewAdvanced').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editAdvanced({id:'M'+Date.now(),kind:'advanced',name:'Нова комбинация',enabled:true,days:14,required:{op:'all',items:[{op:'status',marker:'Hb',direction:'low'},{op:'any',items:[{op:'status',marker:'CRP',direction:'high'},{op:'trend',marker:'CRP',direction:'up'}]}]},support:[],minSupport:0,exclusions:[],conflicts:[],interpretation:'',confirmation:''},card)};
q('anExportRules').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:3,rules},null,2)+'\n'],{type:'application/json'}));const a=h('a');a.href=url;a.download='analysis-rules.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};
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
function rowsTable(rows){const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=h('thead'),tr=h('tr');['Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник'].forEach(v=>tr.append(h('th',v)));head.append(tr);t.append(head);const body=h('tbody');for(const r of rows){const row=h('tr');[r.day,r.marker,r.result,r.unit,r.min||'—',r.max||'—',dirText[r.direction],r.doc,r.source].forEach((v,i)=>row.append(h('td',v??'',i===6?'an-flag':'')));body.append(row)}t.append(body);wrap.append(t);return wrap}
function charts(rows){const out=h('div',null,'an-graphs'),groups=new Map();for(const r of rows){if(!Number.isFinite(A.number(r.result)))continue;const k=JSON.stringify([r.key,r.unit,r.mat]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const rs of groups.values()){const box=h('div',null,'an-chart');box.append(h('strong',rs[0].marker+' · '+rs[0].unit));const values=rs.map(r=>A.number(r.result));const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;for(let i=0;i<rs.length;i++){const line=h('div',null,'an-chart-row'),bar=h('meter');bar.min=lo===hi?Math.min(0,lo):lo-span*.1;bar.max=lo===hi?hi+1:hi+span*.1;bar.value=values[i];line.append(h('span',rs[i].day),bar,h('b',rs[i].result));box.append(line)}out.append(box)}
 return out;
}
function sorted(items){return [...items].sort((a,b)=>(b.count/b.total||0)-(a.count/a.total||0)||b.count-a.count||b.to.localeCompare(a.to)||a.rule.localeCompare(b.rule,'bg'))}
const statusText={match:'Съвпадение',different:'Не съвпада',missing:'Липсва информация',unknown:'Неоценим резултат',conflict:'Противоречие'};
function criteria(items){const list=h('div',null,'an-conditions-list');for(const c of items){const item=h('div',null,'an-condition-item is-'+c.status);item.append(h('strong',c.label),h('small',statusText[c.status]||c.status));if(c.detail)item.append(h('small',c.detail));if(c.children?.length)item.append(criteria(c.children));list.append(item)}return list}
function advancedCard(r,partial=false){
 const card=h('details',null,'an-card an-result an-advanced-result'),sum=h('summary'),title=h('span',null,'an-result-title'),label=h('span',null,'an-result-label'),meta=h('span',null,'an-result-meta');
 label.append(h('span',partial?'Частично':'Внимание *','an-badge'+(partial?' an-amber':'')),h('strong',r.rule));meta.append(h('small',r.from+' – '+r.to),h('span',Math.round(r.count/r.total*100)+'%','an-match-count'),h('small',r.mainCount+'/'+r.mainTotal+' основни · '+r.supportCount+'/'+r.supportTotal+' допълващи'));title.append(label,meta);sum.append(title);card.append(sum);
 const def=h('div',null,'an-definition');def.append(h('strong','Основни условия (И / ИЛИ)'),criteria(r.required),h('strong','Подкрепящи условия · минимум '+r.minSupport),criteria(r.support));if(r.exclusions.length)def.append(h('strong','Изключващи условия'),criteria(r.exclusions));if(r.conflicts.length)def.append(h('strong','Противоречащи условия'),criteria(r.conflicts));if(r.blocked||r.conflict)def.append(h('p','Ограничение или противоречие: няма пълно съвпадение.','an-repeat'));card.append(def);
 const explain=h('div',null,'an-explanation');explain.append(h('strong','Обяснение'),h('p',r.interpretation),h('strong','Какво остава да се уточни'),h('p',r.confirmation||'Клинична оценка.'));card.append(explain,rowsTable(r.evidence));const graph=h('details',null,'an-chart-detail');graph.append(h('summary','Графики на сравнените записи'),charts(r.evidence));card.append(graph);return card;
}
function renderResult(run){current=run;const out=q('anResults');out.replaceChildren();q('anExport').disabled=!run.results.length&&!run.partials?.length&&!run.derived?.length;
 q('anStatus').textContent=run.total+' записа в периода · '+run.results.length+' пълни съвпадения · '+(run.partials?.length||0)+' частични правила · '+run.undated+' записа без точна дата (пропуснати)';
 if(!run.results.length)out.append(h('p','Няма съвпадения по избраните правила. Това не означава липса на риск.','an-card'));
 for(const r of sorted(run.results)){
  if(r.advanced){out.append(advancedCard(r));continue}
  const card=h('details',null,'an-card an-result'),sum=h('summary'),title=h('span',null,'an-result-title'),meta=h('span',null,'an-result-meta');
  const label=h('span',null,'an-result-label');label.append(h('span','Внимание *','an-badge'),h('strong',r.rule));
  const count=h('span',r.count+' / '+r.total+' · '+Math.round(r.count/r.total*100)+'%','an-match-count');count.setAttribute('aria-label',r.count+' от '+r.total+' различни показатели');
  meta.append(h('small',r.from===r.to?r.from:r.from+' – '+r.to),count,h('small','различни показатели'));
  title.append(label,meta);sum.append(title);
  const definition=h('div',null,'an-definition');definition.append(h('strong','Дефиниция на комбинацията'));
  if(Array.isArray(r.conditions)){
   const list=h('div',null,'an-conditions-list'),matched=new Set(r.evidence.map(e=>A.canonical(e.marker)));
   for(const c of r.conditions){const status=c.status||(matched.has(A.canonical(c.marker))?'match':'different');const item=h('div',null,'an-condition-item '+(status==='match'?'is-match':'is-'+status));item.append(h('strong',c.marker+(c.required?' *':'')),h('span',dirText[c.direction]||c.direction),h('small',({match:'Съвпадение',different:'Друга посока / в норма',unknown:'Неоценим резултат',missing:'Няма запис в прозореца'})[status]));list.append(item)}
   definition.append(list);if(r.conditions.some(c=>c.required))definition.append(h('small','* Задължителен показател. '+(r.sameDoc?'Един документ, дата и материал.':''),'an-muted'));if(r.repetitions>1)definition.append(h('p','Повторени пълни съвпадения: '+r.repetitions+' неприпокриващи се прозореца. Не означава прогресия.','an-repeat'));
  }else definition.append(h('p','Пълната дефиниция не е запазена в този стар анализ. Сканирай отново за актуална дефиниция.','an-muted'));
  const info=window.MCaseAnalysisComment(r), explanation=h('div',null,'an-explanation');
  explanation.append(h('strong','Обяснение / коментар'),h('p',info.text));
  if(info.sources.length){const sourceRow=h('div',null,'an-source-links');sourceRow.append(h('span','Справочни източници: '));for(const [name,url] of info.sources){const a=h('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';sourceRow.append(a)}explanation.append(sourceRow)}
  if(r.note){const note=h('div',null,'an-personal-note');note.append(h('strong','Бележка към правилото'),h('p',r.note));explanation.append(note)}
  card.append(sum,definition,explanation,h('h3','Съвпадащи резултати','an-subhead'),rowsTable(r.evidence));
 const g=h('details',null,'an-chart-detail');g.append(h('summary','Графики на съвпадащите записи (по показател и единица)'),charts(r.evidence));card.append(g);out.append(card)
 }
 if(run.partials?.length){const part=h('details',null,'an-card an-partial');part.append(h('summary','Частични съвпадения · '+run.partials.length));for(const r of sorted(run.partials)){if(r.advanced){part.append(advancedCard(r,true));continue}const x=h('details',null,'an-partial-item');x.append(h('summary',r.rule+' · '+r.count+' / '+r.total+' · '+r.from+(r.from===r.to?'':' – '+r.to)),h('p','Само частично покритие; няма автоматична констатация.'),h('p','Задължителни условия без съвпадение: '+(r.unmet.length?r.unmet.join(', '):'няма')+' · Минимум: '+r.min),rowsTable(r.evidence));part.append(x)}out.append(part)}
 if(run.derived?.length){const box=h('details',null,'an-card');box.append(h('summary','Изчислена TSAT · '+run.derived.length),h('p','TSAT = желязо / TIBC × 100. Изчислява се само от съвместими единици и еднакъв документ, дата и материал; не участва в сигналите без предоставени референтни стойности.'));for(const d of run.derived)box.append(h('p',d.day+' · '+d.value.toLocaleString('bg-BG')+'% · '+d.iron+' / '+d.tibc+' · '+d.doc));out.append(box)}
 const guides=h('details',null,'an-card');guides.append(h('summary','Какво не може да се установи от лабораторния анализ'));for(const [title,desc] of A.guides){guides.append(h('strong',title),h('p',desc))}out.append(guides);

}
q('anRun').onclick=()=>{try{if(periodPreset)applyPeriod(periodPreset);if(!mcSnapshot&&!allRows92.length)throw Error('Няма заредени лабораторни записи. Обнови Google Sheets.');const chosen=new Set([...q('anSelect').querySelectorAll('input:checked')].map(c=>c.value));const selected=rules.filter(r=>chosen.has(r.id)&&r.enabled).map(r=>r.kind==='advanced'?({...r,days:+q('anDays').value||r.days}):({...r,min:Math.max(r.min,+q('anMin').value||0),days:r.sameDoc?1:(+q('anDays').value||r.days)}));if(!selected.length)throw Error('Избери комбинации.');const run=A.run(allRows92,selected.filter(r=>r.kind!=='advanced'),q('anFrom').value,q('anTo').value);const extra=X.scan(allRows92,selected.filter(r=>r.kind==='advanced'),q('anFrom').value,q('anTo').value,events);run.results=sorted(run.results.concat(extra.results));run.partials=sorted(run.partials.concat(extra.partials));run.created=new Date().toISOString();renderResult(run);q('anRuleSelect').open=false;history.unshift(run);history=history.slice(0,30);persist()}catch(e){q('anStatus').textContent=e.message;current=null;q('anResults').replaceChildren();q('anExport').disabled=true}};
q('anExport').onclick=()=>{if(!current)return;const rows=[['Статус','Комбинация','Период от','Период до','Брой различни','Общо условия','Минимум','Прозорец дни','Несъвпадащи задължителни','Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник','Коментар']];for(const [status,items] of [['Внимание *',current.results],['Частично',current.partials||[]]])for(const r of items)for(const e of r.evidence)rows.push([status,r.rule,r.from,r.to,r.count,r.total,r.min,r.days,(r.unmet||[]).join('; '),e.day,e.marker,e.result,e.unit,e.min,e.max,dirText[e.direction],e.doc,e.source,(r.interpretation||'')+(r.advanced?' · Основни '+r.mainCount+'/'+r.mainTotal+' · Подкрепящи '+r.supportCount+'/'+r.supportTotal+' · '+r.confirmation:'')]);for(const d of current.derived||[])rows.push(['Изчислено; без оценка','TSAT','','','','','','','',d.day,'TSAT',d.value,'%','','','',d.doc,d.source,'Желязо / TIBC × 100']);saveTSV96(rows,'MCase-analiz-'+current.from+'-'+current.to)};
q('anPersist').checked=read(hk,null)!==null;if(q('anPersist').checked){const stored=read(hk,[]);history=Array.isArray(stored)?stored:[]}
function persist(){try{if(q('anPersist').checked)localStorage.setItem(hk,JSON.stringify(history));else localStorage.removeItem(hk)}catch{q('anStatus').textContent='Неуспешно локално запазване на историята.'}}
q('anPersist').onchange=persist;q('anClearHistory').onclick=()=>{if(confirm('Изчистване на историята на анализите?')){history=[];persist();renderHistory()}};
function renderHistory(){const box=q('anHistoryList');box.replaceChildren();if(!history.length)box.append(h('p','Няма запазени анализи.'));for(const r of history){const card=h('div',null,'an-card an-rule-head');card.append(h('strong',r.from+' — '+r.to),h('span',new Date(r.created).toLocaleString('bg-BG')+' · '+r.results.length+' съвпадения'),button('Отвори',()=>{q('anFrom').value=r.from;q('anTo').value=r.to;manualPeriod();tab('scan');renderResult(r)}),button('Изтрий',()=>{history=history.filter(x=>x!==r);persist();renderHistory()}));box.append(card)}}
if(new URLSearchParams(location.search).get('analysis')==='1'){open()}
})();
