(()=>{
 const dock=$('dock101'),heading=dock.querySelector('.module-heading'),bar=dock.querySelector('.module-bar'),tabs=bar.querySelector('.views'),menu=$('actions96'),foot=document.querySelector('footer.investigations-footer');
 const button=(name,fn)=>{const b=E('button',name);b.type='button';b.onclick=fn;return b};
 const closeMenu=()=>{menu.hidden=true;$('open96').setAttribute('aria-expanded','false')};
 const action=(b)=>{b.setAttribute('role','menuitem');b.addEventListener('click',closeMenu);menu.append(b)};
 const old=[...menu.children];
 for(const i of [0,1,2,3,4,5,6])old[i].hidden=true;
 $('download96').before(old[4]);old[4].removeAttribute('role');old[4].tabIndex=0;
 old[7].textContent='Записи';$('settings96').querySelector('summary').textContent='Колони';
 foot.prepend($('imagingBtn'),$('otherBtn'));
 // Keep legacy action indices available for dossier shortcuts.
 const exportTSV=button('Експорт TSV',()=>old[5].click());foot.append(exportTSV);
 const refresh=$('refresh');refresh.title='Обнови данните';refresh.setAttribute('aria-label',refresh.title);
 refresh.replaceChildren(refresh.querySelector('svg'));$('labPrint').before(refresh);
 const records=$('chartsBtn'),dynamics=button('Динамики',()=>location.hash='dynamics');
 dynamics.id='dyn161';records.onclick=()=>location.hash='charts';records.after(dynamics);$('compareBtn').textContent='Сравни по дати';
 action($('latest96'));menu.prepend($('latest96'));$('overviewBtn').hidden=true;document.body.append($('overviewBtn'));$('reportsBtn').hidden=true;document.body.append($('reportsBtn'));
 const panel=E('dialog');panel.id='drawer161';panel.setAttribute('aria-label','Филтри');document.body.append(panel);
 const reduced169=matchMedia('(prefers-reduced-motion: reduce)');
 function closePanel169(){
  if(!panel.open||panel.classList.contains('closing169'))return;
  if(reduced169.matches){panel.close();return}
  panel.classList.add('closing169');
  setTimeout(()=>{panel.classList.remove('closing169');panel.close()},185)
 }
 panel.addEventListener('cancel',e=>{e.preventDefault();closePanel169()});
 const row=E('div');row.className='drawerHead161';
 const done=button('Готово',()=>closePanel169());row.append(E('strong','Филтри'),$('reset'),done);
 tabs.after($('headerPoints158'));
 panel.append(row,adv70,$('mcViewPanel'),$('showNote').parentElement);
 adv70.open=true;
 const [dates,markers]=$('picks96').querySelectorAll('details');
 markers.id='markers163';dates.before(markers);
 markers.open=true;
 const heading164=markers.querySelector('summary');
 heading164.tabIndex=-1;heading164.addEventListener('click',e=>e.preventDefault());
 markers.addEventListener('toggle',()=>{if(!markers.open)markers.open=true});
 const extra=E('details');extra.id='extra163';
 extra.append(E('summary','Още филтри'),...['hospital','source','note'].map(id=>$(id)));
 $('mcFilterPanel').after(extra);
 function openPanel(target){
  dates.open=target===dates;markers.open=true;extra.open=false;
  panel.showModal();panel.scrollTop=0;
  const list=target.querySelector('.options101');if(list)list.scrollTop=0;
  if(target===dates)panel.scrollTop=Math.max(0,dates.getBoundingClientRect().top-panel.getBoundingClientRect().top-row.offsetHeight-6);
 }
 const opener=button('Филтри',()=>openPanel(markers));
 const rail=button('›',()=>opener.click());rail.id='rail161';rail.setAttribute('aria-label','Филтри отляво');document.body.append(rail);
 let start=0;
 rail.onpointerdown=e=>{start=e.clientX;rail.setPointerCapture(e.pointerId)};
 rail.onpointermove=e=>{if(e.buttons&&e.clientX>start+20&&!panel.open)opener.click()};
 panel.ontouchstart=e=>start=e.touches[0].clientX;
 panel.ontouchend=e=>{if(start-e.changedTouches[0].clientX>70)closePanel169()};
 panel.onclick=e=>{if(e.target===panel&&e.clientX>panel.getBoundingClientRect().right)closePanel169()};
 const quick=E('div');quick.id='quick161';
 const bad=E('input'),label=E('label','Само с отклонение');bad.type='checkbox';label.prepend(bad);bad.onchange=()=>render();
 const scope=E('select');scope.setAttribute('aria-label','Покажи записи');scope.id='scope161';
 function buildScope(){
  const old=scope.value;
  scope.replaceChildren(new Option('Всички записи',''));
  for(const field of ['day','doc']){
   const g=E('optgroup');g.label=field==='day'?'По дата':'По номер на документ';
   const counts=new Map();
   for(const r of allRows92)if(r[field]&&inScope92(r.day))counts.set(r[field],(counts.get(r[field])||0)+1);
   const order=field==='day'?(a,b)=>dateKey(b)-dateKey(a):(a,b)=>alpha(b,a);
   for(const v of [...counts.keys()].sort(order))g.append(new Option((field==='day'?'':'№ ')+v+' ('+counts.get(v)+')',field+':'+v));
   scope.append(g)
  }
  if([...scope.options].some(o=>o.value===old))scope.value=old
 }
 scope.onchange=()=>render();buildScope();
 const synced=window.synced96;window.synced96=(...args)=>{synced(...args);buildScope();render()};
 cutoff92.addEventListener('change',()=>{buildScope();render()});
 const outside=r=>['low','high','out'].includes(gradeClass(r));
 window.match161=r=>(!bad.checked||outside(r))&&(!scope.value||scope.value==='day:'+r.day||scope.value==='doc:'+r.doc);
 window.allowPast161=(r,reportMode=false)=>{
  if(!reportMode&&bad.checked&&!outside(r)||!reportMode&&scope.value.startsWith('doc:')&&scope.value!=='doc:'+r.doc||picked&&!picked.has(pickKey(r)))return false;
  if(window.priorAllowed161&&!window.priorAllowed161(r))return false;
  const cat=$('keyword74').value;
  if(cat&&!MCaseCategories.classify(r).some(c=>normDict(c)===cat))return false;
  return filterKeys.every(k=>k==='day'||reportMode&&['grade','doc'].includes(k)||!$(k).value||(typedFilters.has(k)?normDict(r[k]).includes(normDict($(k).value)):r[k]===$(k).value))
 };
 $('reset').addEventListener('click',()=>{scope.value='';bad.checked=false;for(const k of filterKeys)$(k).value='';picked=null;gradeMode='all';clearPeriod();clearKeyword();render()});
 quick.append(opener,label,cutoff92.parentElement,scope,$('undo96'));
 dock.append(quick);
 ;[...$('picks96').querySelectorAll('details')].map(box=>{
  const summary=box.querySelector('summary'),b=button(summary.textContent,()=>openPanel(box));
  new MutationObserver(()=>{
   if(b.textContent===summary.textContent)return;
   b.textContent=summary.textContent;
   if(!reduced169.matches)b.animate?.([{backgroundColor:'#b9ebdf'},{backgroundColor:'transparent'}],{duration:420})
  }).observe(summary,{childList:true});
  quick.append(b);return b
 });
 const update=()=>{
  const hash=location.hash,chart=hash==='#dynamics',comparison=hash==='#compare',active=!['#overview','#reports','#imaging','#other'].includes(hash);
  for(const [b,on] of [[records,active&&!comparison&&!chart],[dynamics,chart],[$('compareBtn'),comparison]])b.setAttribute('aria-pressed',String(on));
  document.body.classList.toggle('lab161',active);document.body.classList.toggle('graphs161',chart);
  exportTSV.hidden=!active&&hash!=='#reports';quick.hidden=!active&&hash!=='#reports';rail.hidden=quick.hidden;
  $('mcViewPanel').hidden=!active;$('mcFilterPanel').hidden=true;extra.hidden=!active;
  adv70.open=true;
  panel.querySelector('.filters').hidden=!active;panel.querySelector('.display-controls').hidden=!active;
  $('headerPoints158').hidden=!chart;
  for(const id of ['showTable','groupMode','showGraph']){$(id).checked=true;$(id).parentElement.hidden=true}
 };
 window.syncTabs161=()=>queueMicrotask(update);window.addEventListener('hashchange',update);update();
 const report=E('dialog');report.id='summary161';report.className='lex72';document.body.append(report);
 const title=E('div'),caption=E('h2'),description=E('p'),list=E('div');
 title.className='lexHead72';title.append(caption,button('Затвори',()=>report.close()));
 const criteria=E('label','Дни без измерване '),gap=E('input');
 gap.type='number';gap.min='1';gap.step='1';gap.value='30';gap.oninput=draw;criteria.append(gap);
 report.append(title,description,criteria,list);
 function duplicateGroups(rows){
  const groups=new Map();
  const clean=v=>String(v??'').normalize('NFC').trim().replace(/\s+/g,' ');
  function value(v){
   const s=clean(v);
   if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(s))return s.toLowerCase();
   const [whole,fraction='']=s.replace(/^[+-]/,'').split(/[.,]/);
   const digits=whole.replace(/^0+(?=\d)/,'')+'.'+fraction.replace(/0+$/,'');
   return (s.startsWith('-')&&digits!=='0.'?'-':'')+digits;
  }
  for(const r of rows){
   if(!mcDateText(r.day)||!clean(r.marker)||!clean(r.result))continue;
   const key=JSON.stringify([dateKey(r.day),clean(r.marker).toLowerCase(),clean(r.mat).toLowerCase(),clean(r.unit),value(r.result)]);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(r)
  }
  return [...groups.values()].filter(g=>g.length>1).sort((a,b)=>dateKey(b[0].day)-dateKey(a[0].day)||alpha(a[0].marker,b[0].marker))
 }
 function drawDuplicates(){
  criteria.hidden=true;list.replaceChildren();
  const groups=duplicateGroups(allRows92);
  description.textContent='Всички заредени записи без филтри · '+allRows92.length+' записа · '+groups.length+' групи с еднакъв резултат. Повторните измервания може да са действителни. Проверете документите преди редакция.';
  if(!groups.length)list.append(E('p',allRows92.length?'Няма съвпадения.':'Изчаква се зареждане на данните.'));
  for(const group of groups){
   const r=group[0],box=E('details');
   box.className='dup178';
   const header=E('summary');
   header.append(E('strong',r.day+' · '+r.marker+' ('+group.length+')'),E('span',[r.result,r.unit].filter(Boolean).join(' ')+(r.mat?' · '+r.mat:'')));
   box.append(header);
   group.forEach((v,i)=>{
    const line=E('div');
    line.append(E('span',[String(i+1)+'. '+v.day,(v.doc?'№ '+v.doc:'Без № на документ'),v.source,v.kind,v.result,v.note].filter(Boolean).join(' · ')),editRecordButton(v));
    box.append(line)
   });
   list.append(box)
  }
 }
 let missing=false,scanning=false;
 const refreshSummary=window.synced96;
 window.synced96=(...args)=>{refreshSummary(...args);if(report.open&&scanning)drawDuplicates()};
 function draw(){
  list.replaceChildren();criteria.hidden=!missing;
  const anchor=data.filter(r=>mcDateText(r.day)&&(!scope.value||scope.value==='day:'+r.day||scope.value==='doc:'+r.doc)&&(!$('day').value||$('day').value===r.day)&&(!$('doc').value||$('doc').value===r.doc)).sort(newestFirst)[0];
  if(!anchor){description.textContent='Няма избрана дата с измервания.';return}
  const limit=Math.max(1,Math.floor(+gap.value||30)),groups=new Map();
  description.textContent='Към '+anchor.day+' · История на показателите до тази дата, без ограничение по оценка и документ. '+(missing?'Включени са само показатели с предишен запис.':'Сравняват се последните две дати за всеки показател.');
  for(const r of allRows92){
   if(!mcDateText(r.day)||dateKey(r.day)>dateKey(anchor.day)||!inScope92(r.day)||!window.allowPast161(r,true))continue;
   const key=pickKey(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)
  }
  const old=[],back=[];
  for(const a of groups.values()){
   a.sort(newestFirst);
   const r=a[0],days=(dateKey(anchor.day)-dateKey(r.day))/86400000;
   if(missing){
    if(days>=limit)old.push({r,days,text:r.day+' · '+r.result+' '+r.unit+' · '+days+(days===1?' ден':' дни')});
    continue
   }
   const p=a.find(v=>dateKey(v.day)<dateKey(r.day));
   if(!p)continue;
   const current=a.filter(v=>v.day===r.day),prior=a.filter(v=>v.day===p.day);
   if(current.every(v=>gradeClass(v)==='normal')&&prior.every(outside)){
    const describe=rs=>rs[0].day+' · '+rs.map(v=>v.result).join(' / ')+' '+r.unit;
    back.push({r,text:describe(prior)+' → '+describe(current)})
   }
  }
  function section(name,items){
   if(!items.length)return;
   list.append(E('h3',name+' ('+items.length+')'));
   for(const {r,text} of items){
    const line=E('div');line.className='notice161 '+(missing?'missing':'back');
    line.append(button([r.marker,r.mat].filter(Boolean).join(' · '),()=>reports74.history([r])),E('span',text));list.append(line)
   }
  }
  const age=(a,b)=>b.days-a.days||alpha(a.r.marker,b.r.marker);
  section('Без измерване от поне '+limit+' дни',old.sort(age));
  section('От отклонение към норма',back.sort((a,b)=>newestFirst(a.r,b.r)));
  if(!list.children.length)list.append(E('p','Няма съвпадения в избраните записи.'))
 }
 const summaries=new Map();
 for(const [name,mode] of [['Връщане в референтни граници',false],['Липсващо или отдавна неизследвано изследване',true]]){
  const item=button(name,()=>{scanning=false;missing=mode;caption.textContent=name;draw();report.showModal();report.scrollTop=0});
  summaries.set(mode?'missing':'returned',item);
  action(item)
 }
 const scan=button('Сканирай за дублирани записи',()=>{
  scanning=true;missing=false;caption.textContent='Възможни дублирани записи';
  drawDuplicates();report.showModal();report.scrollTop=0
 });
 summaries.set('duplicates',scan);action(scan);
 const request=new URL(location.href);
 const requested=summaries.get(request.searchParams.get('action'));
 if(requested){
  let pending=true;
  const openRequested=()=>{
   if(!pending||!allRows92.length)return;
   pending=false;
   request.searchParams.delete('action');
   history.replaceState(history.state,'',request.pathname+request.search+location.hash);
   requested.click()
  };
  if(allRows92.length)openRequested();
  else{
   const sync=window.synced96;
   window.synced96=(...args)=>{sync(...args);openRequested()}
  }
 }
})();
