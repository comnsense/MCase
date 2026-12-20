let archiveColumn=false;
const folds=new Map(), sections=[], drawers=[];
function syncPanels(){
 const bar=$('toggleBar');
 if(!sections.length){
 for(const [label,selector,open] of [['Справки','#topicsBar',false],['Филтри','.filters',true],['Изглед','.display-controls',false],['Показатели','#picker',false]]){
 const el=document.querySelector(selector),wrap=E('div'),b=E('button',label);
 wrap.id='fold-'+sections.length;el.before(wrap);wrap.append(el);bar.append(b);
 b.setAttribute('aria-controls',wrap.id);b.type='button';
 function toggle(v){wrap.hidden=!v;b.setAttribute('aria-expanded',String(v));if(el.id==='picker')el.open=v;try{sessionStorage.setItem(wrap.id,String(v))}catch{}}
 let state=open;try{state=JSON.parse(sessionStorage.getItem(wrap.id))??open}catch{}
 toggle(state);b.onclick=()=>toggle(wrap.hidden);sections.push([b,wrap]);
 }
 $('archiveQuery').oninput=renderArchive;$('archiveClear').onclick=()=>{$('archiveQuery').value='';renderArchive()};
 }
 bar.hidden=!['charts','records'].includes(view);
 sections.forEach(([b,w],i)=>{w.classList.toggle('notUsed',bar.hidden);b.classList.toggle('filtered',!![$('topic').value,$('q').value||$('day').value||$('source').value,false,picked!==null][i])});
}
function renderArchive(){
 const q=normDict($('archiveQuery').value);
 const rows=data.filter(r=>r.nr&&!/^[-—]+$/.test(r.nr));
 const ids=new Set(rows.filter(r=>normDict([r.nr,r.marker,r.day].join(' ')).includes(q)).map(r=>r.nr));
 const box=$('archiveList');
 if(!loaded){box.replaceChildren();return}
 if(!archiveColumn){box.replaceChildren(E('p','В таблицата липсва колона за номер на резултат.'));return}
 renderRecords(rows.filter(r=>ids.has(r.nr)),true);
 $('status').textContent=ids.size+' / '+new Set(rows.map(r=>r.nr)).size+' документа';
}
function renderRecords(rows,archive=false){
 const mode=archive?'nr':$('recordGroup').value,root=$(archive?'archiveList':'records'),groups=new Map();
 root.replaceChildren();drawers.length=0;
 for(const r of rows){
 const key=mode==='marker'?pickKey(r):mode==='date'?r.day||'Без дата':archive?r.nr:r.source||'Без източник';
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)
 }
 if(!groups.size){if(loaded)root.append(E('p','Няма записи по избраните филтри.'));return}
 const items=[...groups].map(([key,g])=>{
 g.sort((a,b)=>dateKey(b.day)-dateKey(a.day)||alpha(a.marker,b.marker));
 return {key,g,title:mode==='marker'?g[0].marker:key}
 }).sort((a,b)=>archive||mode==='date'?dateKey(b.g[0].day)-dateKey(a.g[0].day)||alpha(a.title,b.title):alpha(a.title,b.title));
 const controls=E('div');controls.className='expandTools';root.append(controls);
 for(const [label,state] of [['Разгъни всички',true],['Свий всички',false]]){
 const b=E('button',label);b.onclick=()=>drawers.forEach(d=>d.set(state));controls.append(b)
 }
 const frag=document.createDocumentFragment();
 items.forEach(({key,g,title},idx)=>{
 const id=mode+':'+key,card=E('article'),b=E('button'),panel=E('div'),r=g[0];
 card.className='resultGroup';panel.className='resultScroll';panel.id='group-'+mode+idx;
 b.className='resultTitle';b.setAttribute('aria-controls',panel.id);
 b.append(E('strong',archive?'№ '+title:title),E('small',String(g.length)));
 if(mode==='marker'){b.append(E('span',[r.mat,r.day,r.result,r.unit].filter(Boolean).join(' · ')),badge(r))}
 else if(archive)b.append(E('span',[r.day,r.kind,r.mat].filter(Boolean).join(' · ')));
 card.append(b,panel);frag.append(card);
 function fill(){
 if(panel.childElementCount)return;
 const cols=[['day','Дата'],['marker','Показател'],['mat','Материал'],['result','Резултат'],['grade','Оценка'],['ref','Референтни стойности'],['nr','№ НЗИС'],['source','Източник'],['note','Бележка']].filter(([k])=>k!==mode&&visible(k)&&(k!=='ref'||$('showRefs').checked)&&(k!=='nr'||g.some(x=>x.nr)));
 const t=E('table'),h=t.createTHead().insertRow(),body=t.createTBody();
 for(const [,label] of cols)h.append(E('th',label));
 for(const x of g){const tr=body.insertRow();for(const [k] of cols){const td=tr.insertCell();
 if(k==='grade')td.append(badge(x),deviation(x));
 else td.textContent=k==='ref'?(x.min||'—')+' – '+(x.max||'—'):k==='result'?[x.result,x.unit].filter(Boolean).join(' '):x[k]||'—'
 }
 const info=E('button','ⓘ');info.setAttribute('aria-label','Информация · '+x.marker);info.onclick=()=>{const d=$('details');d.replaceChildren(E('h2',x.marker));for(const [k,l] of Object.entries({day:'Дата',result:'Резултат',unit:'Единица',min:'MIN',max:'MAX',nr:'№ НЗИС',mat:'Материал',kind:'Вид',source:'Източник',note:'Бележка'})){if(x[k]){const p=E('p');p.append(E('strong',l),' · '+x[k]);d.append(p)}}$('detail').showModal()};tr.insertCell().append(info)
 }
 h.append(E('th',''));panel.append(t)
 }
 function set(open,save=true){if(open)fill();panel.hidden=!open;b.setAttribute('aria-expanded',String(open));if(save)folds.set(id,open)}
 set(folds.get(id)??(items.length<=3||idx===0),false);b.onclick=()=>set(panel.hidden);drawers.push({set,panel})
 });
 root.append(frag)
}
let restorePrint=[];
addEventListener('beforeprint',()=>{if(!['records','nzis'].includes(view))return;restorePrint=drawers.filter(d=>d.panel.hidden);restorePrint.forEach(d=>d.set(true,false))});
addEventListener('afterprint',()=>{restorePrint.forEach(d=>d.set(false,false));restorePrint=[]});
