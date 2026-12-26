(()=>{
'use strict';
const A=window.MCaseAnalysis, key='mcase:analysis:rules:v1', hk='mcase:analysis:history:v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
let rules=read(key,A.defaults()), history=[], current=null;
if(!Array.isArray(rules))rules=A.defaults();
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(text,fn,cls)=>{const e=h('button',text,cls);e.type='button';e.onclick=fn;return e};
const dlg=h('dialog');dlg.id='analysis108';dlg.setAttribute('aria-labelledby','anTitle');
dlg.innerHTML='<header class="an-head"><div><h2 id="anTitle">Автоматичен анализ</h2><p>Комбинации от лабораторни отклонения</p></div><div class="an-head-actions"><button type="button" id="anRun" class="an-primary">Сканирай записи</button><button id="anClose" type="button" aria-label="Затвори">Затвори ×</button></div></header><nav class="an-tabs" aria-label="Раздели"><button type="button" data-tab="scan">Сканиране</button><button type="button" data-tab="rules">Речник</button><button type="button" data-tab="history">История</button></nav><section id="anScan"><div class="an-config"><div class="an-period"><strong>Период на анализа</strong><div class="an-presets"><button type="button" id="an14" aria-pressed="true">Последни 14 дни</button><button type="button" id="anMonth" aria-pressed="false">Последен месец</button></div></div><div class="an-controls"><label>От дата<input type="date" id="anFrom"></label><label>До дата<input type="date" id="anTo"></label><label>Минимум (замества правилата)<select id="anMin"><option value="">По правило</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label><label>Времеви прозорец<select id="anDays"><option value="">По правило</option><option value="1">Една дата</option><option value="3">До 3 дни</option><option value="7">До 7 дни</option><option value="14">До 14 дни</option></select></label></div><details class="an-card an-rule-select" id="anRuleSelect"><summary><span>Комбинации за проверка</span><span id="anSelectedCount" class="an-selected-count"></span></summary><div class="an-actions"><button type="button" id="anAll">Всички</button><button type="button" id="anNone">Изчисти</button></div><div id="anSelect" class="an-select"></div></details></div><div class="an-result-toolbar"><p id="anStatus" role="status"></p><button type="button" id="anExport" disabled>Експорт TSV</button></div><div id="anResults"></div></section><section id="anRules" hidden><div class="an-actions"><button id="anNew" type="button" class="an-primary">Нова комбинация</button><button id="anReset" type="button">Начални комбинации</button></div><p>Редактирай показателите и посоката. Имена и синоними се сравняват точно; един показател се брои веднъж.</p><div id="anRuleList"></div></section><section id="anHistory" hidden><div class="an-actions"><label><input id="anPersist" type="checkbox"> Пази историята на това устройство</label><button type="button" id="anClearHistory">Изчисти историята</button></div><p>По подразбиране историята е само за текущото отваряне на страницата. Включи съхранение само на лично устройство.</p><div id="anHistoryList"></div></section><footer class="an-foot"><strong>Внимание *</strong> означава автоматично съвпадение на условия, не медицинска оценка на риска. Медицински предупреждения: няма въведени валидирани критични прагове. Липсата на съвпадение не доказва безопасност. При остри симптоми не чакай справката.</footer>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id);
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
 if(!mcSnapshot)q('anStatus').textContent='Изчаква се зареждане на Google Sheets. Ако данните не са заредени, обнови ги от основния екран.';
}
function saveRules(){try{localStorage.setItem(key,JSON.stringify(rules))}catch{q('anStatus').textContent='Настройките не могат да се запазят на устройството.'}renderSelection()}
function renderSelection(){
 const box=q('anSelect'),old=new Map([...box.querySelectorAll('input')].map(c=>[c.value,c.checked]));box.replaceChildren();
 for(const r of rules){const l=h('label'),c=h('input');c.type='checkbox';c.value=r.id;c.checked=old.has(r.id)?old.get(r.id)&&r.enabled:r.enabled;c.disabled=!r.enabled;l.append(c,h('span',r.name+(r.enabled?'':' (изключено)')));box.append(l);c.onchange=updateSelectionCount}updateSelectionCount();
}
function updateSelectionCount(){const n=q('anSelect').querySelectorAll('input:checked:not(:disabled)').length;q('anSelectedCount').textContent=n+' / '+rules.length+' избрани'}
q('anAll').onclick=()=>{q('anSelect').querySelectorAll('input:not(:disabled)').forEach(c=>c.checked=true);updateSelectionCount()};q('anNone').onclick=()=>{q('anSelect').querySelectorAll('input').forEach(c=>c.checked=false);updateSelectionCount()};
const dirText={low:'Под норма ↓',high:'Над норма ↑',any:'Извън норма ↕'};
function renderRules(){
 const box=q('anRuleList');box.replaceChildren();
 for(const rule of rules){const card=h('article',null,'an-card'),head=h('div',null,'an-rule-head');head.append(h('strong',rule.name),h('span',rule.id+' · '+rule.min+' от '+rule.conditions.length+' · '+rule.days+' дни'+(rule.enabled?'':' · изключено'),'an-muted'),button('Редактирай',()=>editRule(rule,card)));card.append(head,h('p',rule.conditions.map(c=>c.marker+' '+({low:'↓',high:'↑',any:'↕'}[c.direction])).join(' · ')));box.append(card)}
}
function editRule(rule,card){
 if(card.querySelector('form'))return;
 const form=h('form',null,'an-editor'), name=h('input'), min=h('input'),days=h('input'),note=h('textarea'),enabled=h('input'),conditions=h('div'),msg=h('p');
 name.value=rule.name;name.required=true;min.type=days.type='number';min.min=2;min.value=rule.min;days.min=1;days.max=365;days.value=rule.days;note.value=rule.note||'';enabled.type='checkbox';enabled.checked=rule.enabled;
 function label(t,e){const l=h('label',t);l.append(e);return l}
 const dl=h('datalist');dl.id='anMarkerList';const names=[...new Set([...Object.keys(A.aliases),...allRows92.map(r=>r.marker)])].sort((a,b)=>a.localeCompare(b,'bg'));for(const n of names){const o=h('option');o.value=n;dl.append(o)}
 const add=c=>{const row=h('div',null,'an-condition'),m=h('input'),d=h('select');m.placeholder='Показател';m.required=true;m.value=c?.marker||'';m.setAttribute('list',dl.id);m.setAttribute('aria-label','Показател');for(const [v,t] of Object.entries(dirText)){const o=h('option',t);o.value=v;d.append(o)}d.value=c?.direction||'any';d.setAttribute('aria-label','Посока');row.append(m,d,button('Премахни',()=>row.remove()));conditions.append(row)};
 rule.conditions.forEach(add);if(!rule.conditions.length){add();add()}
 const controls=h('div',null,'an-controls');controls.append(label('Име на комбинация',name),label('Минимум различни показатели',min),label('Прозорец (дни)',days),label('Активна',enabled));
 const save=h('button','Запази','an-primary');save.type='submit';const actions=h('div',null,'an-actions');actions.append(save,button('Отказ',()=>renderRules()),button('Изтрий',()=>{if(confirm('Изтриване на комбинацията?')){rules=rules.filter(r=>r.id!==rule.id);saveRules();renderRules()}}));
 form.append(controls,dl,conditions,button('Добави показател',()=>add()),label('Бележка (по избор)',note),msg,actions);card.append(form);
 form.onsubmit=e=>{e.preventDefault();const cs=[...conditions.children].map(r=>({marker:r.querySelector('input').value.trim(),direction:r.querySelector('select').value}));const distinct=new Set(cs.map(c=>A.canonical(c.marker)));if(!name.value.trim()||cs.length<2||cs.some(c=>!c.marker)||distinct.size!==cs.length||+min.value>cs.length||+min.value<2||!Number.isInteger(+days.value)||+days.value<1){msg.textContent='Въведи поне два различни показателя и валиден минимум/прозорец.';return}const next={id:rule.id,name:name.value.trim(),min:+min.value,days:+days.value,enabled:enabled.checked,note:note.value.trim(),conditions:cs};const i=rules.findIndex(r=>r.id===rule.id);if(i<0)rules.push(next);else rules[i]=next;saveRules();renderRules()};
}
q('anNew').onclick=()=>{const card=h('article',null,'an-card');q('anRuleList').prepend(card);editRule({id:'U'+Date.now(),name:'',min:2,days:1,enabled:true,conditions:[]},card)};
q('anReset').onclick=()=>{if(confirm('Замени всички правила с началните 20 комбинации?')){rules=A.defaults();saveRules();renderRules()}};
function rowsTable(rows){const wrap=h('div',null,'an-table-wrap'),t=h('table'),head=h('thead'),tr=h('tr');['Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник'].forEach(v=>tr.append(h('th',v)));head.append(tr);t.append(head);const body=h('tbody');for(const r of rows){const row=h('tr');[r.day,r.marker,r.result,r.unit,r.min||'—',r.max||'—',dirText[r.direction],r.doc,r.source].forEach((v,i)=>row.append(h('td',v??'',i===6?'an-flag':'')));body.append(row)}t.append(body);wrap.append(t);return wrap}
function charts(rows){const out=h('div',null,'an-graphs'),groups=new Map();for(const r of rows){const k=JSON.stringify([r.key,r.unit,r.mat]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const rs of groups.values()){const box=h('div',null,'an-chart');box.append(h('strong',rs[0].marker+' · '+rs[0].unit));const values=rs.map(r=>A.number(r.result));const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;for(let i=0;i<rs.length;i++){const line=h('div',null,'an-chart-row'),bar=h('meter');bar.min=lo===hi?Math.min(0,lo):lo-span*.1;bar.max=lo===hi?hi+1:hi+span*.1;bar.value=values[i];line.append(h('span',rs[i].day),bar,h('b',rs[i].result));box.append(line)}out.append(box)}
 return out;
}
function renderResult(run){current=run;const out=q('anResults');out.replaceChildren();q('anExport').disabled=!run.results.length;
 q('anStatus').textContent=run.total+' записа в периода · '+run.results.length+' съвпадения · '+run.undated+' записа без точна дата (пропуснати)';
 if(!run.results.length)out.append(h('p','Няма съвпадения по избраните правила. Това не означава липса на риск.','an-card'));
 for(const r of run.results){
  const card=h('details',null,'an-card an-result'),sum=h('summary'),title=h('span',null,'an-result-title'),meta=h('span',null,'an-result-meta');
  const label=h('span',null,'an-result-label');label.append(h('span','Внимание *','an-badge'),h('strong',r.rule));
  const count=h('span',r.count+' / '+r.total,'an-match-count');count.setAttribute('aria-label',r.count+' от '+r.total+' различни показатели');
  meta.append(h('small',r.from===r.to?r.from:r.from+' – '+r.to),count,h('small','различни показатели'));
  title.append(label,meta);sum.append(title);
  const definition=h('div',null,'an-definition');definition.append(h('strong','Дефиниция на комбинацията'));
  definition.append(h('p','Най-малко '+r.min+' различни показателя от общо '+r.total+' трябва да покрият зададената посока в рамките на '+(r.days===1?'една дата':r.days+' дни')+'.'));
  if(Array.isArray(r.conditions)){
   const list=h('div',null,'an-conditions-list'),matched=new Set(r.evidence.map(e=>A.canonical(e.marker)));
   for(const c of r.conditions){const item=h('div',null,'an-condition-item'+(matched.has(A.canonical(c.marker))?' is-match':''));item.append(h('strong',c.marker),h('span',dirText[c.direction]||c.direction),h('small',matched.has(A.canonical(c.marker))?'Съвпадение':'Няма съвпадение'));list.append(item)}
   definition.append(list);
  }else definition.append(h('p','Пълната дефиниция не е запазена в този стар анализ. Сканирай отново за актуална дефиниция.','an-muted'));
  card.append(sum,definition,h('h3','Установени отклонения','an-subhead'),rowsTable(r.evidence));
  if(r.note)card.append(h('p',r.note));const g=h('details',null,'an-chart-detail');g.append(h('summary','Графики на съвпадащите записи (по показател и единица)'),charts(r.evidence));card.append(g);out.append(card)
 }
 const coverage=h('details',null,'an-card');coverage.append(h('summary','Покритие и липсващи данни'));for(const c of run.coverage)coverage.append(h('p',c.name+' – '+c.available+' / '+c.total+' показателя с оценим MIN/MAX; '+c.unknown+' неоценими записа.'));out.append(coverage);
}
q('anRun').onclick=()=>{try{if(periodPreset)applyPeriod(periodPreset);if(!mcSnapshot&&!allRows92.length)throw Error('Няма заредени лабораторни записи. Обнови Google Sheets.');const chosen=new Set([...q('anSelect').querySelectorAll('input:checked')].map(c=>c.value));const selected=rules.filter(r=>chosen.has(r.id)&&r.enabled).map(r=>({...r,min:+q('anMin').value||r.min,days:+q('anDays').value||r.days}));if(!selected.length)throw Error('Избери комбинации.');const run=A.run(allRows92,selected,q('anFrom').value,q('anTo').value);run.created=new Date().toISOString();renderResult(run);q('anRuleSelect').open=false;history.unshift(run);history=history.slice(0,30);persist()}catch(e){q('anStatus').textContent=e.message;current=null;q('anResults').replaceChildren();q('anExport').disabled=true}};
q('anExport').onclick=()=>{if(!current)return;const rows=[['Сигнал','Комбинация','Период от','Период до','Брой различни','Минимум','Прозорец дни','Дата','Показател','Резултат','Единица','MIN','MAX','Отклонение','Документ','Източник']];for(const r of current.results)for(const e of r.evidence)rows.push(['Внимание *',r.rule,r.from,r.to,r.count,r.min,r.days,e.day,e.marker,e.result,e.unit,e.min,e.max,dirText[e.direction],e.doc,e.source]);saveTSV96(rows,'MCase-analiz-'+current.from+'-'+current.to)};
q('anPersist').checked=read(hk,null)!==null;if(q('anPersist').checked){const stored=read(hk,[]);history=Array.isArray(stored)?stored:[]}
function persist(){try{if(q('anPersist').checked)localStorage.setItem(hk,JSON.stringify(history));else localStorage.removeItem(hk)}catch{q('anStatus').textContent='Неуспешно локално запазване на историята.'}}
q('anPersist').onchange=persist;q('anClearHistory').onclick=()=>{if(confirm('Изчистване на историята на анализите?')){history=[];persist();renderHistory()}};
function renderHistory(){const box=q('anHistoryList');box.replaceChildren();if(!history.length)box.append(h('p','Няма запазени анализи.'));for(const r of history){const card=h('div',null,'an-card an-rule-head');card.append(h('strong',r.from+' — '+r.to),h('span',new Date(r.created).toLocaleString('bg-BG')+' · '+r.results.length+' съвпадения'),button('Отвори',()=>{q('anFrom').value=r.from;q('anTo').value=r.to;manualPeriod();tab('scan');renderResult(r)}),button('Изтрий',()=>{history=history.filter(x=>x!==r);persist();renderHistory()}));box.append(card)}}
})();
