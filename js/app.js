
const gas=!!window.google?.script?.run;
const presets=[
 ['Анемия',/анеми|кръвопрелив|хемоглобин|хематокрит|еритроцит|феритин|желязо|coombs|\b(mcv|mchc?|rdw|hgb|hct|rbc|hb)\b/i],
 ['Бъбречна функция',/бъбреч|креатинин|урея|egfr/i],
 ['Диализа',/диализ|crrt|ултрафилтр/i],
 ['Възпаление',/инфекци|възпал|crp|прокалцитонин|левкоцит|wbc|суе/i],
 ['Електролити',/електролит|калий|натрий|калций|фосфор|магнезий|хлорид/i],
 ['Дишане',/дишане|дихател|кислород|сатурац|spo2/i],
 ['Кръвотворене',/кръвотвор|костномоз|тромбоцит|неутрофил|лимфоцит|левкоцит|хемоглобин/i],
 ['Онкология',/онколог|химиотерап|лъчелеч/i]];
let activeMC=-1,remote=[],ready=false,busy=false;
const keysMC=['mat','kind','cat','tags','day','marker','','','result','unit','grade','lo','hi','source','note','place','num'];
const titlesMC='Материал|Вид|Категория|Справки|Дата|Показател|||Резултат|Единица|Оценка|MIN|MAX|Източник|Бележка|Локация|№ Резултат'.split('|');
function matchMC(r){if(window.specialMC&&!window.specialMC.test([r.kind,r.cat,r.marker,...r.tags].join(" ")))return false;
 const a=$('gradeMC').value;
 return (!$('srcMC').value||r.source===$('srcMC').value)&&(!$('fromMC').value||r.day>=$('fromMC').value)&&(!$('toMC').value||r.day<=$('toMC').value)&&(!a||(a==='out'?r.grade>=2:String(r.grade)===a))&&(activeMC<0||presets[activeMC][1].test([r.marker,r.cat,...r.tags].join(' '))&&!(activeMC===0&&/урина/i.test(r.mat)));
}
function srcMC(){
 const s=$('srcMC'),v=s.value;s.length=1;
 unique(Object.values(own).flat().map(r=>r.source)).sort().forEach(x=>{let t=document.createElement('textarea');t.innerHTML=x;s.add(new Option(t.value,x))});s.value=v
}
function buttonsMC(){
 $('presets').innerHTML=['Всички',...presets.map(p=>p[0])].map((x,i)=>'<button aria-pressed="'+(activeMC===i-1)+'">'+x+'</button>').join('');
 [...$('presets').children].forEach((b,i)=>b.onclick=()=>{activeMC=i-1;for(const id of ['marker','report','kind','material'])$(id).value='';buttonsMC();shortcuts()})
 const more=document.createElement('button');more.id='more4';
 const updateMore=()=>{const open=$('presets').classList.contains('more4');more.textContent=open?'По-малко':'Още справки';more.setAttribute('aria-expanded',String(open))};
 more.onclick=()=>{$('presets').classList.toggle('more4');updateMore()};updateMore();$('presets').append(more)

}
function importMC(grid){
 const head=grid[0].map(x=>x.trim().toLowerCase()),ix=titlesMC.map(x=>head.indexOf(x.toLowerCase()));
 if(ix[11]<0)ix[11]=head.findIndex(k=>k.endsWith(' min'));if(ix[16]<0)ix[16]=head.indexOf('номер на резултат');if([4,5,8].some(i=>ix[i]<0))throw Error('Липсва Дата, Показател или Резултат.');
 let rows=[],bad=0;
 for(let pos=1;pos<grid.length;pos++){const cells=grid[pos];
 const r={pos};keysMC.forEach((k,i)=>{if(k)r[k]=String(cells[ix[i]]??'').trim()});
 if(!r.day&&!r.marker&&!r.result)continue;
 let a=r.day.split(/[-./]/);if(a[0].length!==4)a.reverse();r.day=a.map(x=>x.padStart(2,'0')).join('-');
 if(!r.marker||!r.result||!/^\d{4}-\d\d-\d\d$/.test(r.day)||isNaN(Date.parse(r.day))||!new Date(r.day).toISOString().startsWith(r.day)){bad++;continue}
 r.grade=String(Math.max(0,labels.map(x=>x.toLowerCase()).indexOf(r.grade.toLowerCase())));
 r.tags=r.tags.split(';').map(x=>x.trim()).filter(Boolean);rows.push(r)
 }
 if(!rows.length&&bad)throw Error('Няма валидни записи. Провери датите.');
 remote=rows;data.length=0;for(const x of [own,notes])for(const k of Object.keys(x))delete x[k];
 for(const k of Object.keys(reports))reports[k]=[];
 for(const t of unique(rows.flatMap(r=>r.tags)))if(!(t in reports)){reports[t]=[];$('report').add(new Option(t,t))}
 checksMC();sources=unique(sources.concat(rows.map(r=>r.source)));
 const groups110=new Map();rows.forEach(r=>insert(r,groups110));
 data.forEach((d,k)=>{own[k].sort((a,b)=>a.day.localeCompare(b.day));d[5]=own[k].map(o=>number(o.result)??o.result);own[k].forEach((o,i)=>notes[k+'-'+i]=o.note)});
 srcMC();shortcuts();ready=true;
}
let editing=null,snapshot=null,frame=null,peer=null,token='',seq=0,pending=null,lastRead=0;
function directMC(op,args){
 return new Promise((resolve,reject)=>{
 const id=++seq,timer=setTimeout(()=>{if(pending?.id===id)pending=null;reject(Error(op==='write'?'Няма потвърждение от Sheets.':gas||peer?'Google не върна данни до 45 секунди.':'Няма отговор от вграденото приложение на Google.'))},(op==='read'&&!gas&&!peer?14000:45000));
 function done(value,err){clearTimeout(timer);if(err)reject(Error(err));else resolve(value)}
 if(gas){
 const call=google.script.run.withFailureHandler(e=>done(null,e.message)).withSuccessHandler(v=>done(v));
 if(op==='read')call.snapshotMC(args?.version||'');else call.writeMC(args);return
 }
 pending={id,op,args,done};
 if(peer){sendMC();return}
 if(frame)frame.remove();
 frame=document.createElement('iframe');frame.hidden=true;frame.title='Google Sheets';
 token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 frame.src=$('allRecords5').href+'?mcbridge='+token;document.body.append(frame)
 })
}
function sendMC(){
 if(!pending||pending.sent)return;
 const {id,op,args}=pending;pending.sent=true;
 peer.source.postMessage({id,op,args,token},peer.origin)
}
window.addEventListener('message',e=>{
 if(!frame||!e.data||e.data.token!==token||!/^https:\/\/(?:[a-z0-9-]+\.)?googleusercontent\.com$/.test(e.origin))return;
 let parent=e.source;for(let i=0;i<6&&parent&&parent!==frame.contentWindow;i++)parent=parent.parent;
 if(!parent||parent!==frame.contentWindow)return;
 if(e.data.hello){peer={source:e.source,origin:e.origin};if(pending?.op==='read'&&!snapshot)status5('Зареждане на данни…');sendMC();return}
 if(!pending||e.source!==peer?.source||e.data.id!==pending.id)return;
 const cb=pending.done;pending=null;cb(e.data.value,e.data.error)
});
let toastTimerMC;
function toastMC(message,ok){
 let el=document.getElementById('saveToastMC');if(!el){el=document.createElement('div');el.id='saveToastMC';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el)}
 el.textContent=message;el.dataset.ok=String(ok);el.hidden=false;clearTimeout(toastTimerMC);toastTimerMC=setTimeout(()=>el.hidden=true,7000);
}
function status5(msg){
 for(const id of ['stateMC','modeMC','periodState5','vitalLoadMC'])if($(id))$(id).textContent=msg;
 $('refreshMC').disabled=busy;$('saveMC').disabled=busy||!ready
}
async function refreshMC(){
 if(busy)return;
 busy=true;status5(snapshot?'Обновяване…':gas||peer?'Зареждане на данни…':'Изчаква се връзка с Sheets');
 try{
 const incoming=await directMC('read',{version:snapshot?.version||''});const res=incoming?.unchanged?snapshot:incoming;
 if(!res?.grid?.length)throw Error('Провери версията на скрипта.');
 const changed=!snapshot||(!incoming?.unchanged&&(res.version&&snapshot.version?res.version!==snapshot.version:JSON.stringify(res)!==JSON.stringify(snapshot)));
 if(changed||!ready){
 scans=(res.imaging||[]).slice(1).filter(r=>r[0]).map(r=>[...r.slice(0,4),/консултация/i.test(r[1])?'Консултация':/референт/i.test(r[1])?'Референтен размер':/ЯМР/i.test(r[1])?'ЯМР':/рентген/i.test(r[1])?'Рентгенография':'КТ']); vitalRows=(res.vitals||[]).slice(1).filter(r=>r[0]); if(!$('imaging').hidden)renderScans(); if(location.hash==='#vital-signs'&&!$('vform')?.matches(':focus-within'))renderVitals();
 const selected=[...$('checksNew').querySelectorAll('input:checked')].map(b=>b.value);
 importMC(res.grid);snapshot=res;
 if($('entry').open){
 for(const b of $('checksNew').querySelectorAll('input'))b.checked=selected.includes(b.value);
 const source=$('sources').value;sourceList(source);choices('allNames',suggestions.concat(remote).map(r=>r.marker))
 }
 if($('periodTable'))window.recalc5?.();
 }
 lastRead=Date.now();ready=true;if(location.hash==='#vital-signs'&&!$('vform')?.matches(':focus-within')&&!vitalRows.length)renderVitals();$('openGoogle108').hidden=true;
 status5('');
 }catch(e){
 ready=false;peer=null;
 const direct=$('openGoogle108');
 const view=/^#records-(crrt-stop|crrt-period|november|hb|egfr)$/.test(location.hash)?location.hash.slice(1):'laboratory';
 direct.href=$('allRecords5').href+'?view='+view;
 direct.hidden=gas;
 if(frame){frame.remove();frame=null;token=''}
 toastMC(e?.message||'Грешка при четене на Sheets.',false);
 status5((snapshot?'Последни данни от '+new Date(lastRead).toLocaleTimeString('bg')+' · ':'')+(e?.message||'Грешка при четене на Sheets.')+(gas?' Проверете достъпа с checkMC.':' Отворете записите директно в Google.'));
 }finally{busy=false;$('refreshMC').disabled=false;$('saveMC').disabled=!ready}
}
function auto5(){
 if(document.hidden||busy||$('entry').open||$('zoom').open||Date.now()-lastRead<300000)return;
 if(!$('labs').hidden&&!main.hidden||['#compare','#imaging','#vital-signs'].includes(location.hash))refreshMC()
}
function editor5(r){
 form.reset();editing=null;form.querySelector('.fast').hidden=!!r;
 $('createTitle').textContent=r?'Редакция на запис':'Нов лабораторен запис';
 $('saveMC').textContent='Запази в Sheets';
 if(r){
 editing={row:snapshot.start+r.pos,sid:snapshot.sid,head:snapshot.grid[0].map(x=>x.trim().toLowerCase()),cells:snapshot.grid[r.pos],original:flatMC(r)};
 for(const name of keysMC.filter(k=>k&&k!=='tags')){
 const f=field(name);if(f.tagName==='SELECT'&&![...f.options].some(o=>o.value===r[name]))f.add(new Option(r[name]||'—',r[name]));
 f.value=r[name]
 }
 for(const b of $('checksNew').querySelectorAll('input'))b.checked=r.tags.includes(b.value)
 }
 $('saveMC').disabled=busy||!ready;
 $('context11').textContent=r?[r.marker,r.day.split('-').reverse().join('.'),r.source].filter(Boolean).join(' · '):'Полетата със * са задължителни';
 $('entry').showModal();$('body11').scrollTop=0;
 const focusField=field(r?'result':'day');focusField.focus({preventScroll:true});if(r)focusField.select();
 if(!ready||Date.now()-lastRead>30000)refreshMC()
}

function flatMC(r){return keysMC.map(k=>k==='day'?(r.day||'').split('-').reverse().join('.'):k==='tags'?r.tags.join('; '):k==='grade'?labels[r.grade]:r[k]||'')}
function resetMC(){if(location.hash.startsWith('#records-'))$('labCategory').textContent='Лабораторни изследвания';activeMC=-1;buttonsMC();for(const id of ['srcMC','gradeMC','fromMC','toMC','report','marker','material','kind'])$(id).value=''}
function finishMC(r){
 $('err').textContent='Запазено · '+r.marker+' · '+r.result+' '+r.unit;
 for(const k of ['marker','result','unit','lo','hi','note','cat','kind'])field(k).value='';
 field('grade').value='0';for(const b of $('checksNew').querySelectorAll('input'))b.checked=false;
 $('body11').scrollTop=0;field('marker').focus();resetMC();srcMC();shortcuts();navigate(true)
}
function initMC(){
 fastMC();buttonsMC();srcMC();
 for(const id of ['srcMC','gradeMC','fromMC','toMC'])$(id).onchange=draw;
 $('listMC').onclick=()=>navigate(true);$('plotMC').onclick=()=>navigate(false);
 $('refreshMC').onclick=refreshMC;
 $('rows').onclick=e=>{const b=e.target.closest('button[data-pos]');if(!b||busy)return;const r=remote.find(x=>x.pos===Number(b.dataset.pos));if(r)open5(r)};
 for(const [id,names,drawFn] of [['scanKind',['scanSearch','scanKind'],renderScans],['dk',['searchDict','dm','dk'],glossary]]){
 const reset=document.createElement('button');reset.textContent='Изчисти';reset.onclick=()=>{names.forEach(n=>$(n).value='');drawFn()};$(id).closest('.toolbar').append(reset)
 }
 setInterval(auto5,300000);window.addEventListener('focus',auto5);window.addEventListener('online',auto5);document.addEventListener('visibilitychange',auto5);window.addEventListener('hashchange',()=>setTimeout(auto5,0));setTimeout(refreshMC,0);
}
function fastMC(){
 const area=document.createElement('div');area.className='fast';
 form.querySelector('.fields').before(area);
 for(const name of ['Хемоглобин','Креатинин','Урея','Калий','CRP','eGFR','Албумин','Левкоцити','Тромбоцити']){
 const b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{field('marker').value=name;field('marker').oninput();field('result').focus();field('result').select()};area.append(b)
 }
}

const data=[];
const days=[1,4,8,11,15,19,22],$=id=>document.getElementById(id);
const dt=i=>String(days[i]).padStart(2,'0')+'.05.2026';
const reports={'Анемия и кръвопреливане':[],'Проследяване на диализата':[],'Инфекция и системно възпаление':[],'Електролитен дисбаланс':[],'Дишане и кислород':[],'Кръвотворна функция':[],'Онкологично лечение':[],'Общо състояние':[],'Общ клиничен статус':[0,1,2],'Анемия':[0],'Бъбречна функция':[1],'Костномозъчна функция':[0,2]};
const singles=[],first=0,notes={};Object.keys(reports).forEach(k=>reports[k]=[]);reports['Изследване на урина']=[];const own={},baseSize=data.length;const material=k=>own[k]?.[0].mat??(k<first?'Кръв':'Урина');
const group=()=> (reports[$('report').value]||data.map((_,i)=>i)).filter(k=>
 (!$('kind').value||data[k][2]===$('kind').value)&&(!$('material').value||material(k)===$('material').value));
let hits110=new Map();const indices=k=>{if(!hits110.has(k))hits110.set(k,compute110(k));return hits110.get(k)};const compute110=k=>data[k][5].map((_,i)=>i).filter(i=>matchMC(own[k][i])&&(!$('report').value||own[k][i].tags.includes($('report').value)));
const dateAt=(k,i)=>own[k]?own[k][i].day.split('-').reverse().join('.'):k<first?dt(i):singles[k-first][4]||'22.10.2026';
const labels=['Без оценка','нормален','завишен','понижен','Отклонение'];
const attr=(k,i)=>notes[k+'-'+i]?' data-note="'+k+'-'+i+'"':'';
const icon=(k,i)=>attr(k,i)?'<button class="memo" aria-label="Бележка" aria-describedby="tip"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3H18V14H9L4 18V14H2Z M5 7H15M5 10H12"/></svg></button>':'';
function mini(k){
 const i=indices(k)[0],r=own[k]?.[i];
 const [name,val,u,g]=r?[data[k][0],r.result,data[k][1],r.grade]:singles[k-first];
 return `<article class="${g===4?'alert':''}"${attr(k,i)}><h2>${name}${icon(k,i)}</h2><div><small>${dateAt(k,i)}</small><b>${val} ${u}</b><span class="badge g${g}">${labels[g]}</span></div></article>`;
}
let listMode=false;
function card(k,large=false){
 const dt=i=>dateAt(k,i),days=data[k][5].map((_,i)=>Date.parse(dt(i).split(".").reverse().join("-")));const ids=indices(k),n=ids.length,start=ids[0],last=ids.at(-1);
 const [name,unit,type,low,high,values]=data[k];
 const v=ids.map(i=>values[i]),min=Math.min(...v,...(low===null?[]:[low])),max=Math.max(...v,...(high===null?[]:[high]));
 const x=i=>days[last]===days[start]?43+295*ids.indexOf(i)/(n-1):43+295*(days[i]-days[start])/(days[last]-days[start]),y=a=>133-105*(a-min)/(max-min||1);
 const grade=a=>a<low?3:a>high?2:1,labels=['Без оценка','В норма','↑ Над нормата','↓ Под нормата','Отклонение'];
 let points='',rows='',line=[];
 for(const i of ids){
  const a=values[i],g=own[k]?own[k][i].grade:grade(a),hint=dt(i)+' · '+a+' '+unit;
  line.push([x(i),y(a)]);
  points+='<circle tabindex="0" role="button" aria-label="'+hint+'" data-i="'+i+'" cx="'+x(i)+'" cy="'+y(a)+'" r="4.3" stroke="#146578" stroke-width="2.2" fill="'+(i===last?'#146578':'white')+'"><title>'+hint+'</title></circle>';
  rows+='<tr'+attr(k,i)+' data-row="'+i+'"><td>'+dt(i)+'</td><td>'+a+icon(k,i)+'</td><td class="g'+g+'">'+(own[k]?gradeText[g]:labels[g])+'</td></tr>';
 }
 const delta=Number((v.at(-1)-v[0]).toPrecision(10));
 return `<article><div class="top"><div><h2>${name}</h2><small>${type} · ${n} измервания</small></div><button title="${large?'Затвори':'Увеличи'}" data-k="${k}" aria-label="${large?'Затвори':'Разгъни '+name}">${large?'×':'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M7 10h6M10 7v6"/></svg>'}</button></div>
 ${!n?'<div class="solo">Няма резултати за избраните филтри.</div>':` <div class="value"><b>${String(v.at(-1)).replace('.',',')}</b><small>${unit}</small><span>${dt(last)}</span></div>
 <div class="delta110"><span class="g${own[k][last].grade}">${gradeText[own[k][last].grade]}</span><span title="Последна минус първа стойност">${delta>0?'+':''}${String(delta).replace('.',',')} ${unit} от ${dt(start)}</span></div>
 ${n===1?`<div class="solo"><strong class="g${(own[k]?.[start]?.grade??grade(v[0]))}">${labels[(own[k]?.[start]?.grade??grade(v[0]))]}</strong>Единичен резултат · без динамика<br><small>${low===null||high===null?'Без пълен референтен интервал':`Референтен интервал · ${low}–${high} ${unit}`}</small></div>`:` <small>${delta>0?'+':''}${delta} ${unit} спрямо ${dt(start)}</small>
 <details open><summary>Графика</summary>
 <svg viewBox="0 0 360 176" aria-label="${name} по дати">
 ${low===null||high===null?'':` <rect x="39" y="${y(high)}" width="305" height="${y(low)-y(high)}" fill="#eef6f1"/>
 ${[low,high].map(a=>`<path d="M39 ${y(a)}H344" stroke="#98b9ad" stroke-dasharray="4 4"/><text x="32" y="${y(a)+4}" text-anchor="end">${a}</text>`).join('')}
`} <path d="M39 149H344" stroke="#dce4e8"/>
 <polyline points="${line.join(' ')}" fill="none" stroke="#146578" stroke-width="2.3" stroke-linejoin="round"/>
 ${points}
 ${[...new Set([start,...(n>2&&x(ids[Math.floor(n/2)])>108&&x(ids[Math.floor(n/2)])<273?[ids[Math.floor(n/2)]]:[]),last])].map(i=>`<text x="${x(i)}" y="168" text-anchor="middle">${dt(i).slice(0,5)}</text>`).join('')}
 </svg><output class="hint">${low===null||high===null?'Без пълен референтен интервал':`Референтен интервал · ${low}–${high} ${unit}`}</output></details>
`}
 <table><thead><tr><th>Дата</th><th>Резултат</th><th>Оценка</th></tr></thead><tbody>${rows}</tbody></table>`}</article>`;
}
function toggleRows(show){
 document.body.classList.toggle('compact',!show);
 $('withRows').setAttribute('aria-pressed',String(show));
 $('withoutRows').setAttribute('aria-pressed',String(!show));
}
$('withRows').onclick=()=>toggleRows(true);
$('withoutRows').onclick=()=>toggleRows(false);
function counts101(){
 for(const id of ['fromMC','toMC'])$(id).classList.toggle('blank101',!$(id).value);
 const counts=new Map();let total=0;
 for(const k of group()){const n=indices(k).length,name=data[k][0];total+=n;counts.set(name,(counts.get(name)||0)+n)}
 const entries=[...counts].filter(x=>x[1]).sort((a,b)=>a[0].localeCompare(b[0],'bg'));
 $('names').innerHTML=entries.map(([name,n])=>'<option value="'+name+'" label="'+name+' ('+n+')"></option>').join('');
 $('quick').innerHTML=[['',total],...entries.slice().sort((a,b)=>b[1]-a[1]).slice(0,6)].map(([name,n])=>'<button value="'+name+'">'+(name||'Всички показатели')+' ('+n+')</button>').join('');
}
let page110=0;
$('prev110').onclick=()=>draw(page110-1);
$('next110').onclick=()=>draw(page110+1);
function draw(page){
 page110=Number.isInteger(page)?Math.max(0,page):0;
 hits110.clear();counts101();
 $('heading').textContent=listMode?'Записи':'Динамика';
 $('listMC').setAttribute('aria-pressed',String(listMode));$('plotMC').setAttribute('aria-pressed',String(!listMode));
 const chips=$('chips4');chips.replaceChildren();
 for(const id of ['srcMC','fromMC','toMC','gradeMC','report','kind','material']){
 const f=$(id);if(!f.value)continue;
 const chip=document.createElement('button');chip.textContent=(f.tagName==='SELECT'?f.options[f.selectedIndex].text:(id==='fromMC'?'От ':'До ')+f.value.split('-').reverse().join('.'))+' ×';
 chip.onclick=()=>{f.value='';shortcuts()};chips.append(chip)
 }
 $('expand').textContent='Филтри'+(chips.children.length?' ('+chips.children.length+')':'');
 if($('fromMC').value&&$('toMC').value&&$('fromMC').value>$('toMC').value)chips.append('Началната дата е след крайната.');

 $('modes').hidden=listMode;
 const q=esc($('marker').value.trim()).toLowerCase();
 const exact101=q&&data.some(d=>d[0].toLowerCase()===q);const keys=group().filter(k=>{
 if(!indices(k).length)return false;
 const name=data[k][0].toLowerCase();
 if(q==='хемоглобин')return !/урина/i.test(material(k))&&/^(хемоглобин|hb|hgb|hemoglobin|haemoglobin)(?:$|[ (])/i.test(name);
 return exact101?name===q:name.includes(q)
 });
 const total=keys.reduce((sum,k)=>sum+indices(k).length,0);
 const count=new Set(keys.map(k=>data[k][0])).size;
 $('count').textContent=total?count+(count===1?' показател':' показателя')+' · '+total+(total===1?' запис':' записа'):'Няма съвпадащи записи.';
 $('single').hidden=listMode;
 $('guide').hidden=listMode||!keys.some(k=>indices(k).length>1);
 $('modes').hidden=$('guide').hidden;
 $('quick').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.value.toLowerCase()===q)));
 $('records').hidden=!listMode;
 $('cards').hidden=listMode;
 $('list').setAttribute('aria-pressed',String(listMode));
 $('plot').setAttribute('aria-pressed',String(!listMode));
 $('pager110').hidden=!listMode||total<=100;
 if(listMode){
 page110=Math.min(page110,Math.max(0,Math.ceil(total/100)-1));
 $('range110').textContent=(100*page110+1)+'–'+Math.min(total,100*(page110+1))+' от '+total;
 $('prev110').disabled=!page110;$('next110').disabled=100*(page110+1)>=total;
 $('count').textContent=total+(total===1?' запис':' записа');
 $('records').scrollTop=0;
 $('rows').innerHTML=keys.flatMap(k=>indices(k).map(i=>({i,k}))).sort((a,b)=>own[b.k][b.i].day.localeCompare(own[a.k][a.i].day)).slice(page110*100,page110*100+100).map(({i,k})=>{
 const [name,u,type,lo,hi,v]=data[k],g=own[k]?own[k][i].grade:k>=first?singles[k-first][3]:v[i]<lo?3:v[i]>hi?2:1;
 return '<tr'+attr(k,i)+'><td><button class="edit5" data-pos="'+own[k][i].pos+'">Редактирай</button></td>'+[dateAt(k,i),name,v[i]+icon(k,i),u||'—',labels[g],own[k][i].lo||'—',own[k][i].hi||'—',own[k]?.[i].source||'Мостра',material(k),type].map((x,j)=>'<td class="'+(j===4?'g'+g:'')+'">'+x+'</td>').join('')+'</tr>';
 }).join('')||'<tr><td colspan="11">Няма записи за избраните филтри.</td></tr>';
 return;
 }
 $('cards').innerHTML=keys.filter(k=>indices(k).length>1).map(k=>card(k)).join('');
 $('single').innerHTML=keys.filter(k=>indices(k).length===1).map(mini).join('');
}
Object.keys(reports).forEach(r=>$('report').add(new Option(r,r)));
new Set(data.map(d=>d[2])).forEach(x=>$('kind').add(new Option(x,x)));
['Кръв','Урина','—'].forEach(x=>$('material').add(new Option(x,x)));
function shortcuts(){draw()}
$('quick').onclick=e=>{if(e.target.matches('button')){$('marker').value=e.target.value;draw()}};
$('marker').oninput=draw;
$('report').onchange=$('kind').onchange=$('material').onchange=shortcuts;
const tip=$('tip');
function hide(){tip.hidden=true}
function hint(e){
 const row=e.target.closest('[data-note]');
 if(!row)return hide();
 const r=(row.querySelector('.memo')||row).getBoundingClientRect();
 tip.textContent='Бележка — '+notes[row.dataset.note];tip.hidden=false;
 tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-8,r.left))+'px';
 tip.style.top=(r.bottom+tip.offsetHeight+12<innerHeight?r.bottom+6:r.top-tip.offsetHeight-6)+'px';
}
for(const ev of ['pointerover','focusin','click'])document.addEventListener(ev,hint);
document.addEventListener('pointerout',e=>{if(!e.relatedTarget?.closest?.('[data-note]'))hide()});
document.addEventListener('focusout',hide);
document.addEventListener('scroll',hide,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
const zoom=$('zoom'),main=document.querySelector('main');
let opener;
function closeZoom(restore=true){
 if(!zoom.open)return;
 main.inert=false;
 $('shade').hidden=true;
 zoom.close();
 if(restore)opener?.focus({preventScroll:true});
 zoom.replaceChildren();
}
function navigate(mode){leaveScan();
 closeZoom(false);
 $('gloss').hidden=true;$('labs').hidden=false;$('dict').setAttribute('aria-pressed','false');
 listMode=mode;draw();window.scrollTo(0,0);
}
$('list').onclick=()=>navigate(true);
$('plot').onclick=()=>navigate(false);
$('shade').onclick=()=>closeZoom();
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeZoom()});

function highlight(e){
 const dot=e.target.closest('circle[data-i]');if(!dot)return;
 const a=dot.closest('article');
 a.querySelector('output').textContent=dot.getAttribute('aria-label');
 a.querySelectorAll('tbody tr').forEach(r=>r.classList.toggle('active',r.dataset.row===dot.dataset.i));
}
for(const ev of ['pointerover','focusin','click'])document.addEventListener(ev,highlight);
document.addEventListener('keydown',e=>{if(e.target.matches('circle')&&['Enter',' '].includes(e.key)){e.preventDefault();highlight(e)}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-k]');
 if(!b)return;
 if(zoom.open){closeZoom();return}
 opener=b;
 zoom.innerHTML=card(+b.dataset.k,true);
 $('shade').hidden=false;
 main.inert=true;
 zoom.show();
 zoom.scrollTop=0;
 zoom.querySelector('button').focus({preventScroll:true});
});

const definitions=[["Албумин", "Кръв", "Биохимия", "Белтък, който помага да се задържа течност в кръвоносните съдове."], ["Албумин в урината", "Урина", "Биохимия", "Колко албумин преминава в урината."], ["Албумин/креатинин", "Урина", "Биохимия", "Сравнява албумина с креатинина в урината, за да отчете разреждането ѝ."], ["Алоеритроантитела - Ензимен тест", "Кръв", "Имунохематология", "Търси антитела срещу чужди червени кръвни клетки с помощта на ензими."], ["Алфа-амилаза", "Кръв", "Биохимия", "Ензим, който разгражда нишестето."], ["Базофили", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които участват в алергични реакции."], ["Базофили %", "Кръв", "Диференциална кръвна картина", "Дял на базофилите сред белите кръвни клетки."], ["Бактерии", "Урина", "Урина – седимент", "Показва дали в пробата се виждат бактерии."], ["Белтък в урината", "Урина", "Урина – тест лента", "Колко белтък се отделя с урината."], ["Билирубин", "Кръв", "Биохимия", "Жълт пигмент, който се образува при разграждането на хемоглобина."], ["Билирубин в урината", "Урина", "Урина – тест лента", "Показва дали в урината има билирубин."], ["Време на кървене", "Кръв", "Хемостаза", "Времето до спиране на кървенето при стандартен тест."], ["Глюкоза", "Кръв", "Биохимия", "Нивото на кръвната захар."], ["Глюкоза в урината", "Урина", "Урина – тест лента", "Показва дали в урината има захар."], ["Гранулоцити %", "Кръв", "Диференциална кръвна картина", "Дял на гранулоцитите сред белите кръвни клетки."], ["Диастолно налягане", "—", "Жизнени показатели", "Долната стойност на кръвното налягане, когато сърцето се отпуска."], ["Директен билирубин", "Кръв", "Биохимия", "Частта от билирубина, която черният дроб вече е обработил."], ["Директен тест на Coombs", "Кръв", "Имунохематология", "Проверява дали по червените кръвни клетки има прикрепени антитела или други имунни белтъци."], ["Еозинофили", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, участващи при алергии и защита от паразити."], ["Еозинофили %", "Кръв", "Диференциална кръвна картина", "Дял на еозинофилите сред белите кръвни клетки."], ["Еритроцити", "Кръв", "Пълна кръвна картина", "Брой червени кръвни клетки, които пренасят кислород."], ["Еритроцити и хемоглобин", "Урина", "Урина – тест лента", "Проверява за следи от кръв в урината."], ["Желязо", "Кръв", "Биохимия", "Колко желязо циркулира в кръвта."], ["Индиректен тест на Coombs", "Кръв", "Имунохематология", "Търси свободни антитела в серума, които могат да се свържат с червени кръвни клетки."], ["Калий", "Кръв", "Биохимия", "Минерал, важен за сърдечния ритъм и мускулите."], ["Калций", "Кръв", "Биохимия", "Минерал, важен за костите, нервите и мускулите."], ["Кетони", "Урина", "Урина – тест лента", "Вещества, които се образуват, когато тялото използва мазнини за енергия."], ["Креатинин", "Кръв", "Биохимия", "Отпаден продукт от мускулите, който бъбреците отстраняват от кръвта."], ["Кръвна група и Rh(D)", "Кръв", "Имунохематология", "Определя кръвната група по системата ABO и дали RhD е положителен или отрицателен."], ["Кръвна култура - резултат", "Кръв", "Микробиология", "Показва дали в кръвната проба са израснали микроорганизми и какви са те."], ["Левкоцити", "Кръв", "Пълна кръвна картина", "Общ брой бели кръвни клетки, които защитават организма."], ["Левкоцити в урината", "Урина", "Седимент / тест лента", "Показва дали в урината има бели кръвни клетки."], ["Лимфоцити", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които разпознават заплахи и участват в имунната защита."], ["Лимфоцити %", "Кръв", "Диференциална кръвна картина", "Дял на лимфоцитите сред белите кръвни клетки."], ["Липаза", "Кръв", "Биохимия", "Ензим, който разгражда мазнините."], ["Магнезий", "Кръв", "Биохимия", "Минерал, важен за работата на мускулите и нервите."], ["Моноцити", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които поглъщат микроби и клетъчни остатъци."], ["Моноцити %", "Кръв", "Диференциална кръвна картина", "Дял на моноцитите сред белите кръвни клетки."], ["Натрий", "Кръв", "Биохимия", "Минерал, който помага да се регулира количеството вода в организма."], ["Незрели гранулоцити", "Кръв", "Диференциална кръвна картина", "Брой гранулоцити, които още не са напълно развити."], ["Незрели гранулоцити %", "Кръв", "Диференциална кръвна картина", "Дял на незрелите гранулоцити сред белите кръвни клетки."], ["Неутрофили", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които се борят основно с бактерии."], ["Неутрофили %", "Кръв", "Диференциална кръвна картина", "Дял на неутрофилите сред белите кръвни клетки."], ["Общ белтък", "Кръв", "Биохимия", "Общото количество белтъци в кръвния серум."], ["Общ билирубин", "Кръв", "Биохимия", "Сборът от директния и индиректния билирубин."], ["Относително тегло", "Урина", "Урина – тест лента", "Показва колко концентрирана е урината."], ["Пикочна киселина", "Кръв", "Биохимия", "Отпаден продукт от разграждането на вещества, наречени пурини."], ["Плазмоцити %", "Кръв", "Диференциална кръвна картина", "Процент на клетките, които произвеждат антитела, сред преброените клетки."], ["Прокалцитонин", "Кръв", "Биохимия", "Вещество, чието ниво може да се повиши при тежка бактериална инфекция."], ["Протеин/креатинин", "Урина", "Биохимия", "Сравнява общия белтък с креатинина в урината, за да отчете разреждането ѝ."], ["Протромбин %", "Кръв", "Хемостаза", "Оценка на съсирването в проценти спрямо стандартна плазма."], ["Пръчкоядрени неутрофили %", "Кръв", "Диференциална кръвна картина", "Процент на по-младите неутрофили сред белите кръвни клетки."], ["Пулс", "—", "Жизнени показатели", "Брой сърдечни удари за минута."], ["Сатурация", "—", "Жизнени показатели", "Процент от хемоглобина, който е свързан с кислород."], ["Сегментоядрени неутрофили #", "Кръв", "Диференциална кръвна картина", "Брой зрели неутрофили в кръвта."], ["Систолно налягане", "—", "Жизнени показатели", "Горната стойност на кръвното налягане, когато сърцето се свива."], ["СУЕ", "Кръв", "Хематология", "Колко бързо се утаяват червените кръвни клетки в епруветка."], ["Триглицериди", "Кръв", "Биохимия", "Мазнини, които организмът използва като запас от енергия."], ["Тромбокрит", "Кръв", "Пълна кръвна картина", "Каква част от обема на кръвта заемат тромбоцитите."], ["Тромбоцити", "Кръв", "Пълна кръвна картина", "Брой кръвни плочици, които помагат за спиране на кървенето."], ["Урея", "Кръв", "Биохимия", "Отпаден продукт от разграждането на белтъците, който бъбреците отделят."], ["Урина / Следи", "Урина", "За проверка", "„Следи“ означава много малко количество. Тук не е посочено на кое вещество."], ["Урина pH", "Урина", "Урина – тест лента", "Показва колко кисела или алкална е урината."], ["Уробилиноген", "Урина", "Урина – тест лента", "Вещество, което се образува в червата от билирубина и частично се отделя с урината."], ["Уропатогенни бактерии / Урина", "Урина", "Микробиология", "Проверява за бактерии, които могат да причинят инфекция на пикочните пътища."], ["Фибриноген", "Кръв", "Хемостаза", "Белтък, от който се образуват нишките на кръвния съсирек."], ["Фосфор", "Кръв", "Биохимия", "Минерал, важен за костите и за осигуряването на енергия в клетките."], ["Хематокрит", "Кръв", "Пълна кръвна картина", "Каква част от обема на кръвта заемат червените кръвни клетки."], ["Хемоглобин", "Кръв", "Пълна кръвна картина", "Белтък в червените кръвни клетки, който пренася кислород."], ["Хемокултура", "Кръв", "Микробиология", "Изследване, при което се проверява дали от кръвна проба ще израснат бактерии или гъбички."], ["Хипохромия", "Кръв", "Еритроцитна морфология", "Червените кръвни клетки изглеждат по-бледи поради по-малко хемоглобин."], ["Хлориди", "Кръв", "Биохимия", "Соли, които помагат за баланса на течностите и киселинността в организма."], ["Холестерол", "Кръв", "Биохимия", "Мастноподобно вещество, необходимо за клетките и производството на хормони."], ["ALAT", "Кръв", "Биохимия", "Ензим, който се намира предимно в чернодробните клетки."], ["ALP", "Кръв", "Биохимия", "Ензим, който се намира основно в черния дроб, жлъчните пътища и костите."], ["APTT", "Кръв", "Хемостаза", "Времето до образуване на съсирек в плазмата при определен лабораторен тест."], ["APTT индекс", "Кръв", "Хемостаза", "Сравнява времето на съсирване при теста APTT с контролна стойност."], ["ASAT", "Кръв", "Биохимия", "Ензим в черния дроб, сърцето и други мускули."], ["BUN", "Кръв", "Биохимия", "Количеството азот в кръвта, което идва от уреята."], ["CK", "Кръв", "Биохимия", "Ензим, който помага на мускулите да си осигуряват енергия."], ["CK-MB", "Кръв", "Биохимия", "Форма на ензима CK, която се среща най-вече в сърдечния мускул."], ["CRP", "Кръв", "Биохимия", "Белтък, чието ниво се повишава при възпаление."], ["eGFR", "Кръв", "Биохимия", "Изчислена оценка на това колко кръвна плазма филтрират бъбреците за минута."], ["GGT", "Кръв", "Биохимия", "Ензим, който се изследва за оценка на черния дроб и жлъчните пътища."], ["HDL-холестерол", "Кръв", "Биохимия", "Холестерол, който HDL частиците пренасят обратно към черния дроб."], ["IG #", "Кръв", "Диференциална кръвна картина", "Брой незрели гранулоцити в кръвта."], ["IG %", "Кръв", "Диференциална кръвна картина", "Дял на незрелите гранулоцити сред белите кръвни клетки."], ["INR", "Кръв", "Хемостаза", "Стандартизиран показател за времето на съсирване, изчислен от PT."], ["LDH", "Кръв", "Биохимия", "Ензим от много тъкани, който може да се повиши при увреждане на клетки."], ["LDL-холестерол", "Кръв", "Биохимия", "Холестерол, който LDL частиците пренасят към тъканите."], ["MCH", "Кръв", "Пълна кръвна картина", "Средно количество хемоглобин в една червена кръвна клетка."], ["MCHC", "Кръв", "Пълна кръвна картина", "Средна концентрация на хемоглобина в червените кръвни клетки."], ["MCV", "Кръв", "Пълна кръвна картина", "Среден обем на една червена кръвна клетка."], ["MID #", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които апаратът отчита заедно, обикновено моноцити, еозинофили и базофили."], ["MID %", "Кръв", "Диференциална кръвна картина", "Дял на клетките от групата MID сред белите кръвни клетки."], ["MPV", "Кръв", "Пълна кръвна картина", "Среден обем на една кръвна плочица."], ["NRBC #", "Кръв", "Пълна кръвна картина", "Брой незрели червени кръвни клетки, които все още имат ядро."], ["NRBC %", "Кръв", "Пълна кръвна картина", "Брой червени кръвни клетки с ядро на 100 бели кръвни клетки."], ["P-LCR", "Кръв", "Пълна кръвна картина", "Дял на големите кръвни плочици сред всички тромбоцити."], ["PDW", "Кръв", "Пълна кръвна картина", "Показва колко се различават кръвните плочици по размер."], ["PT", "Кръв", "Хемостаза", "Времето за съсирване на плазмата след добавяне на тъканен фактор."], ["RDW", "Кръв", "Пълна кръвна картина", "Показва колко се различават червените кръвни клетки по размер."], ["RDW-SD", "Кръв", "Пълна кръвна картина", "Измерва разликите в обема на червените кръвни клетки във фемтолитри."], ["Streptococcus agalactiae", "Урина", "Микробиология", "Проверява дали в урината е открита бактерията стрептокок от група B."], ["TIBC", "Кръв", "Биохимия", "Общото количество желязо, което белтъците в кръвта могат да свържат."], ["Аспартатаминотрансфераза (ASAT)", "Кръв", "Биохимия", "Ензим в черния дроб, сърцето и други мускули."], ["MID  #", "Кръв", "Диференциална кръвна картина", "Брой бели кръвни клетки, които апаратът отчита заедно, обикновено моноцити, еозинофили и базофили."]];
let tiled=false;
['dm','dk'].forEach((id,j)=>new Set(definitions.map(d=>d[j+1])).forEach(x=>$(id).add(new Option(x,x))));
function glossary(){
 const q=$('searchDict').value.trim().toLowerCase();
 const found=definitions.filter(([n,m,k,d])=>(n+' '+d).toLowerCase().includes(q)&&(!$('dm').value||$('dm').value===m)&&(!$('dk').value||$('dk').value===k));
 $('dc').textContent=found.length+' от '+definitions.length+' показателя';
 $('defs').className=tiled?'grid':'';
 $('tabular').setAttribute('aria-pressed',String(!tiled));$('tiles').setAttribute('aria-pressed',String(tiled));
 $('defs').innerHTML=!found.length?'Няма съвпадения.':tiled?found.map(([n,m,k,d])=>`<article><h2>${n}</h2><span>${m}</span><span>${k}</span><p>${d}</p></article>`).join(''):'<div class="sheet"><table><thead><tr><th>Показател и обяснение</th><th>Материал</th><th>Вид</th></tr></thead><tbody>'+found.map(([n,m,k,d])=>`<tr><td><strong>${n}</strong><p>${d}</p></td><td>${m}</td><td>${k}</td></tr>`).join('')+'</tbody></table></div>';
}
$('tiles').onclick=()=>{tiled=true;glossary()};
$('tabular').onclick=()=>{tiled=false;glossary()};
$('searchDict').oninput=$('dm').onchange=$('dk').onchange=glossary;
$('dict').onclick=()=>{leaveScan();
 closeZoom(false);hide();$('labs').hidden=true;$('gloss').hidden=false;
 for(const id of ['dict','list','plot'])$(id).setAttribute('aria-pressed',String(id==='dict'));
 glossary();window.scrollTo(0,0);
};
let scans=[]; let vitalRows=[];
function leaveScan(){
 $('landing').hidden=true;main.hidden=false;document.querySelector('footer.bottom').hidden=false;
 if(!$('clinical-timeline').hidden){$('clinical-timeline').hidden=true;}

 $('care').hidden=true;$('notice').hidden=true;
 for(const id of ['team','visits'])$(id).setAttribute('aria-pressed','false');
 $('imaging').hidden=true;$('scan').setAttribute('aria-pressed','false');
}
function renderScans(){
 const q=$('scanSearch').value.toLowerCase().trim(),kind=$('scanKind').value;
 const found=scans.filter(r=>(!kind||r[4]===kind)&&r.join(' ').toLowerCase().includes(q));
 $('scanCount').textContent=found.length+' от '+scans.length+' записа';
 $('findings').innerHTML='<div class="sheet"><table><thead><tr><th>Дата или период</th><th>Изследване</th><th>Описана находка</th><th>Източник</th></tr></thead><tbody>'+(found.map(r=>'<tr><td>'+r.slice(0,4).map(esc).join('</td><td>')+'</td></tr>').join('')||'<tr><td colspan="4">Няма съвпадения.</td></tr>')+'</tbody></table></div>';
}
$('scanSearch').oninput=$('scanKind').onchange=renderScans;
$('scan').onclick=()=>{leaveScan();
 closeZoom(false);hide();$('labs').hidden=$('gloss').hidden=true;$('imaging').hidden=false;
 for(const id of ['scan','dict','list','plot'])$(id).setAttribute('aria-pressed',String(id==='scan'));
 renderScans();window.scrollTo(0,0);
};
const menus=document.querySelectorAll('#legacy details');
function collapseMenus(){menus.forEach(m=>m.open=false)}
document.addEventListener('click',e=>{if(!e.target.closest('header summary'))collapseMenus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')collapseMenus()});
document.addEventListener('focusin',e=>{menus.forEach(m=>{if(!m.contains(e.target))m.open=false})});
$('expand').onclick=()=>{const f=$('filters');f.hidden=!f.hidden;$('expand').setAttribute('aria-expanded',String(!f.hidden))};
$('reset').onclick=()=>{resetMC();for(const id of ['marker','report','kind','material'])$(id).value='';shortcuts();$('marker').focus()};
function visits8(reset=false){
 const search=$('visitSearch'),state=$('visitState');
 if(reset){search.value='';state.value=''}
 const q=search.value.trim().toLowerCase(),cards=$('appointments').querySelectorAll('article[data-status]');
 let shown=0;
 for(const card of cards){
 card.hidden=!!((state.value&&card.dataset.status!==state.value)||!card.textContent.toLowerCase().includes(q));
 if(!card.hidden)shown++
 }
 $('visitCount').textContent=shown?'Прегледи · '+shown+' от '+cards.length:'Няма съвпадащи прегледи.'
}
$('visitSearch').oninput=$('visitState').onchange=()=>visits8();
$('visitReset').onclick=()=>visits8(true);
visits8(true);
function care(team){
 leaveScan();closeZoom(false);hide();
 $('labs').hidden=$('gloss').hidden=true;$('care').hidden=false;
 $('medical-team').hidden=false;$('appointments').hidden=false;
 for(const id of ['team','visits','dict','list','plot'])$(id).setAttribute('aria-pressed',String(id===(team?'team':'visits')));
 window.scrollTo(0,0);
}
$('team').onclick=()=>care(true);
$('visits').onclick=()=>care(false);$('openVisit').onclick=()=>location.hash='consultation-44';
const gradeText=labels;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
function number(x){return /^[-+]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(x)&&Number.isFinite(Number(x.replace(',','.')))?Number(x.replace(',','.')):null}
function insert(raw,groups110){
 const r=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,esc(v)]));
 r.grade=Number(r.grade);r.note=raw.note;
 const value=number(r.result),lo=number(r.lo),hi=number(r.hi);
 const tags=tagsOf(raw);const key=JSON.stringify([r.marker,r.unit,r.mat,r.kind,lo,hi]);
 let k=value===null?-1:(groups110.get(key)??-1);
 if(k===-1){
 k=data.length;if(value!==null)groups110.set(key,k);own[k]=[];own[k].key=value===null?null:key;
 data.push([r.marker,r.unit,r.kind,lo,hi,[]]);

 if(!Array.from($('kind').options).some(o=>o.value===r.kind))$('kind').add(new Option(raw.kind,r.kind));
 }
 tags.forEach(t=>{if(!reports[t].includes(k))reports[t].push(k)});r.tags=tags;own[k].push(r);
}
function tagsOf(r){return [...new Set((Array.isArray(r.tags)?r.tags:[r.report]).filter(t=>Object.hasOwn(reports,t)))]}
const form=$('newForm'),field=n=>form.elements.namedItem(n);

let sources=['Ръчно въведен','Токуда','Сити Клиник Младост','Koç University Hospital','ЛИНА','Медилаб'];

const unique=items=>[...new Set(items.filter(Boolean))];
function sourceList(selected){
 sources=unique(sources);
 $('sources').replaceChildren(...sources.map(x=>new Option(x,x)));
 $('sources').value=selected||sources[0];
}
function addSource(){
 const n=$('sourceName').value.trim();
 if(!n){$('sourceName').focus();return false}
 const value=sources.find(x=>x.toLowerCase()===n.toLowerCase())||n;
 if(!sources.includes(value))sources.push(value);

 sourceList(value);$('sourceEdit').hidden=true;$('sourceName').value='';$('err').textContent='';return true
}
$('plusSource').onclick=()=>{$('sourceEdit').hidden=!$('sourceEdit').hidden;if(!$('sourceEdit').hidden)$('sourceName').focus()};
$('useSource').onclick=addSource;
$('sourceName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addSource()}};
function checksMC(){$('checksNew').innerHTML=Object.keys(reports).map(t=>'<label><input type="checkbox" name="tags" value="'+esc(t)+'">'+esc(t)+'</label>').join('');
}checksMC();
function choices(id,items){$(id).replaceChildren(...unique(items).sort((a,b)=>a.localeCompare(b,'bg')).map(v=>new Option(v,v)))}
let suggestions=[...data.slice(0,baseSize).map(([marker,unit,kind],k)=>({marker,unit,kind,mat:material(k)})),...definitions.map(([marker,mat,kind])=>({marker,mat,kind}))];
field('marker').oninput=()=>{if(editing)return;
 const q=field('marker').value.trim().toLowerCase();
 const historyMC=remote.slice().reverse().filter(r=>r.marker.toLowerCase()===q);const old=historyMC.find(r=>r.source===field('source').value)||historyMC[0];
 const match=old||suggestions.find(r=>r.marker.toLowerCase()===q);
 field('grade').value='0';if(!match){for(const k of ['lo','hi','unit','cat','kind'])field(k).value='';for(const b of $('checksNew').querySelectorAll('input'))b.checked=false;return}
 for(const n of ['unit','kind','mat','cat','lo','hi'])field(n).value=(['lo','hi'].includes(n)&&match.source!==field('source').value?'':match[n]||'');
 const tags=old?tagsOf(old):[];
 for(const box of $('checksNew').querySelectorAll('input'))box.checked=tags.includes(box.value);
};
$('add').onclick=()=>open5(null);
function open5(r){
 closeZoom(false);hide();$('err').textContent='';
 $('sourceEdit').hidden=true;$('sourceName').value='';
 const all=suggestions.concat(remote);choices('cats',all.map(r=>r.cat));choices('places',all.map(r=>r.place));
 choices('allNames',all.map(r=>r.marker));choices('types',all.map(r=>r.kind));choices('units',all.map(r=>r.unit));
 sourceList(r?.source);
 $('tags5').open=false;editor5(r)
};
$('back11').onclick=$('cancel').onclick=()=>$('entry').close();
$('newForm').onsubmit=async e=>{
 e.preventDefault();
 if(!$('sourceEdit').hidden&&$('sourceName').value.trim()&&!addSource())return;
 const r=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
 r.tags=new FormData(e.target).getAll('tags');
 if(busy||!ready){$('err').textContent='Изчакай успешно зареждане от Sheets.';return}
 if(number(r.lo)!==null&&number(r.hi)!==null&&number(r.lo)>number(r.hi)){$('err').textContent='Провери MIN и MAX';return}
 if(e.submitter!==$('saveMC'))return;
 const wasEdit=editing;
 const values=flatMC(r);
 if(wasEdit&&JSON.stringify([...r.tags].sort())===JSON.stringify(wasEdit.original[3].split('; ').filter(Boolean).sort()))values[3]=wasEdit.original[3];
 const payload={values,edit:wasEdit};
 const missing=[[4,'Дата'],[5,'Показател'],[8,'Резултат']].filter(([i])=>!String(values[i]??'').trim()).map(([,label])=>label);
 if(missing.length){busy=false;$('err').textContent='Попълнете '+missing.join(', ')+'.';return}
 busy=true;form.querySelectorAll('input,button,select,textarea').forEach(x=>x.disabled=true);
 $('err').textContent='Записване в Sheets…';
 try{
 const response=await directMC('write',payload);if(response!==true)throw Error(response?.message||'Sheets не потвърди записа.');
 }catch(error){
 $('err').textContent='Записът не е потвърден: '+error.message;toastMC('Записът не е потвърден. '+error.message,false);
 if(!error.message.includes('Попълнете')&&!error.message.includes('Невалидна дата')&&!error.message.includes('Няма промени')){
 $('err').textContent+=' Провери реда преди повторен запис.';ready=false;peer=null
 }
 return
 }finally{
 busy=false;form.querySelectorAll('input,button,select,textarea').forEach(x=>x.disabled=false);$('saveMC').disabled=!ready
 }
 toastMC('Записът е успешно запазен в Google Sheets.',true);editing=null;ready=false;
 if(wasEdit){$('entry').close();$('notice').hidden=false;$('notice').textContent='Промените са записани в Sheets.'}
 else finishMC(r);
 await refreshMC()
};
$('entry').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
$('entry').addEventListener('close',()=>{editing=null;if(!ready){lastRead=0;auto5()}});
initMC();shortcuts();navigate(false);
if(!gas&&/^https?:$/.test(location.protocol)){
 fetch(new URL('rechnik.tsv', 'https://comnsense.github.io/MCase/'),{cache:'default'}).then(res=>res.ok?res.text():'').then(text=>{
 const lines=text.trim().split(/\r?\n/).map(line=>line.split('\t').map(x=>x.trim()));
 const heads=lines.shift(),cols=['Показател','Материал','Вид','Обяснение'].map(h=>heads.indexOf(h));
 if(cols.includes(-1)||!lines.length||lines.some(r=>!r[cols[0]]))return;
 const rows=lines.map(r=>cols.map(i=>r[i]||'—'));
 definitions.splice(0,definitions.length,...rows.map(row=>row.map(esc)));
 suggestions.splice(baseSize,suggestions.length,...rows.map(([marker,mat,kind])=>({marker,mat,kind})));
 for(const [id,index] of [['dm',1],['dk',2]]){
 const select=$(id),old=select.value;select.length=1;
 unique(rows.map(r=>r[index])).forEach(x=>select.add(new Option(x,esc(x))));
 select.value=old;if(select.selectedIndex<0)select.selectedIndex=0;
 }
 glossary();
 }).catch(()=>{});
}
(()=>{
const tl=$('clinical-timeline'),events=[...tl.querySelectorAll('.timeline-event')],analysis=$('treatment-delays');
const rows=events.map((a,i)=>{
 const date=a.querySelector('.timeline-date'),h=a.querySelector('h3'),title=h.textContent.trim(),text=a.textContent.replace(/\s+/g,' ').toLowerCase();
 const head=document.createElement('div'),b=document.createElement('button'),body=document.createElement('div');
 head.className='tlhead';body.className='tlbody';body.id='body-'+a.id;
 b.append(date,h);
 head.append(b);body.append(...a.childNodes);a.append(head,body);
 const show=v=>{body.hidden=!v;b.setAttribute('aria-expanded',String(v))};
 b.setAttribute('aria-controls',body.id);b.onclick=()=>show(body.hidden);show(false);
 return {a,show,text,month:i===0?'TR':date.textContent.match(/\.(\d{2})\.2026/)?.[1]}
});
function filter(){
 const q=$('tlq').value.trim().toLowerCase(),m=$('tlm').value;
 let count=0;
 for(const r of rows){
 r.a.hidden=!!((m==='!'?!r.a.classList.contains('critical'):m&&r.month!==m)||!r.text.includes(q));
 if(!r.a.hidden)count++
 }
 analysis.hidden=!!((m&&m!=='11')||!analysis.textContent.toLowerCase().includes(q));
 $('tln').textContent='Събития · '+count+' от '+rows.length;
}
$('tlq').oninput=$('tlm').onchange=filter;
$('tlall').onclick=()=>rows.forEach(r=>r.show(true));
$('tlfold').onclick=()=>rows.forEach(r=>r.show(false));
$('tlreset').onclick=()=>{$('tlm').value=$('tlq').value='';filter()};
function routeTL(){
 const target=$(location.hash.slice(1));if(!target||!tl.contains(target))return;
 leaveScan();closeZoom(false);hide();collapseMenus();$('labs').hidden=$('gloss').hidden=true;tl.hidden=false;
 for(const id of ['list','plot','dict'])$(id).setAttribute('aria-pressed','false');
 $('tlreset').onclick();rows.find(r=>r.a.contains(target))?.show(true);
 for(let el=target;el&&el!==tl;el=el.parentElement)if(el.tagName==="DETAILS")el.open=true;
 if(target===tl)window.scrollTo(0,0);else requestAnimationFrame(()=>target.scrollIntoView())
}
window.addEventListener('hashchange',routeTL);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash)routeTL()});
routeTL()
})();

;(()=>{// Навигация в празния HTML шаблон.
const menu = document.querySelector('#top nav');
const groups = menu.querySelectorAll('details');

function closeMenu(except) {
  groups.forEach(group => {
    if (group !== except) group.open = false;
  });
}

groups.forEach(group => {
  group.addEventListener('toggle', () => {
    if (group.open) closeMenu(group);
  });
});

document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('a')) closeMenu();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu.querySelector('details[open] summary')?.focus();
    closeMenu();
  }
});

function openView() {
  const view = document.getElementById(location.hash.slice(1));
  if (view?.matches('main details')) view.open = true;
}

window.addEventListener('hashchange', openView);
openView();
})();

(()=>{
const landing=$('landing'),dir=$('directory'),tl=$('clinical-timeline');
const sections={overview:[],meds:[],
 'findings-list':['renal-ultrasound','blood-transfusion','pleural-drainage','hypertension-0312','respiratory-crisis-3','imaging'],
 stays:['acute-kidney-injury','respiratory-crisis-2','blood-transfusion','pleural-drainage','icu-readmission','crrt','icu-discharge','vascular-surgery','vascular-operation','discharge-risk'],
 treatment:['overview','meds','clinical-timeline','treatment-turkey','rt-start','rt-continuation','crrt','vascular-surgery','oncology-review','medical-team'],

 dialysis:['acute-kidney-injury','catheter-fever','respiratory-crisis-2','crrt','vascular-operation','nephrology-review'],
 documents:['overview','meds','biopsy-11555-26','laboratory','imaging','consultation-44','clinical-timeline','medical-team'],
 history:[...tl.querySelectorAll('.timeline-event')].filter(a=>/анамнез|семейств|по данни на пациента/i.test(a.textContent)).map(a=>a.id)
};
const names={'biopsy-11555-26':'Биопсия и имунохистохимия · 11555/26','findings-list':'Интересни находки','hypertension-0312':'03.12.2026 · Артериално налягане','clinical-timeline':'Клинична хронология','consultation-44':'Преглед № 44 · 10.12.2026','medical-team':'Лекуващ екип','vascular-operation':'04.12.2026 · Оперативна интервенция'};
const label=k=>names[k]||document.querySelector('#top a[href="#'+k+'"]')?.textContent||k;
function period(){
 const days=unique(Object.values(own).flat().map(r=>r.day)).sort(),mid=days.length>>1;
 dir.insertAdjacentHTML('beforeend','<p>Последен числов резултат за всеки период при еднакви показател, материал и единица.</p>'+['А','Б'].map((l,i)=>'<fieldset><legend>Период '+l+'</legend>'+['От','До'].map((x,j)=>'<label>'+x+' <input type="date" value="'+(days[[0,Math.max(0,mid-1),mid,days.length-1][i*2+j]]||'')+'"></label>').join('')+'</fieldset>').join('')+'<div id="periodTable"></div>');
 const inputs=[...dir.querySelectorAll('input')];
 function calc(){
 const dates=inputs.map(x=>x.value),result=new Map();
 if(dates.some(x=>!x)||dates[0]>dates[1]||dates[2]>dates[3]){$('periodTable').textContent='Избери два валидни периода.';return}
 for(const r of Object.values(own).flat()){
 if(number(r.result)===null)continue;
 for(let i=0;i<2;i++)if(r.day>=dates[2*i]&&r.day<=dates[2*i+1]){
 const key=[r.marker,r.mat,r.unit].filter(Boolean).join(' · ');
 if(!result.has(key))result.set(key,[null,null]);
 const a=result.get(key);if(!a[i]||r.day>a[i].day)a[i]={day:r.day,v:[r.result]};else if(r.day===a[i].day)a[i].v.push(r.result)
 }}
 const cell=r=>r?r.v.join(' / ')+'<br><small>'+esc(r.day.split('-').reverse().join('.'))+'</small>':'—';
 $('periodTable').innerHTML=result.size?'<table><thead><tr><th>Показател</th><th>А</th><th>Б</th></tr></thead><tbody>'+[...result].map(([k,a])=>'<tr><td>'+k+'</td><td>'+cell(a[0])+'</td><td>'+cell(a[1])+'</td></tr>').join('')+'</tbody></table>':'Няма числови резултати за тези периоди.'
 }
 inputs.forEach(x=>x.onchange=calc);window.recalc5=()=>{const d=unique(remote.map(r=>r.day)).sort(),m=d.length>>1;inputs.forEach((x,i)=>{if(!x.value)x.value=d[[0,Math.max(0,m-1),m,d.length-1][i]]||''});calc()};calc()
}
function landingView(k){
 leaveScan();closeZoom(false);hide();main.hidden=true;landing.hidden=false;document.querySelector('footer.bottom').hidden=false;
 $('home').hidden=k!=='home';dir.hidden=k==='home';window.scrollTo(0,0);
 if(k==='home'){return}
 dir.innerHTML='<h1>'+esc(label(k))+'</h1>';
 if(k==='vital-signs')return;
 if(k==='overview'||k==='meds'){dir.append($(k+'110').content.cloneNode(true));return}
 if(k==='compare'){dir.insertAdjacentHTML('beforeend','<p id="periodState5" role="status"></p>');$('periodState5').textContent=$('stateMC').textContent;period();return}
 if(k==='history')dir.insertAdjacentHTML('beforeend','<p>Събития с пациентска анамнеза. Всеки запис отваря пълния контекст, включително документираните находки.</p>');
 if(k==='findings-list')dir.append($('key103').content.cloneNode(true)); if(k==='documents')dir.insertAdjacentHTML('beforeend','<p>Раздели и извлечения от досието</p>');
 for(const id of sections[k]||[]){
 const el=$(id),a=document.createElement('a');a.href='#'+id;
 a.textContent=el?.matches('.timeline-event')?el.querySelector('.timeline-date').textContent.trim()+' · '+el.querySelector('h3').textContent.trim():label(id);dir.append(a)
 }
}
$('newMC').onclick=()=>$('add').click();
$('clearCategory').onclick=()=>location.hash='laboratory';
const focus6=[
 ['november','1–20 ноември','Всички показатели','2026-11-01','2026-11-20',''],
 ['crrt-stop','Спиране на CRRT','29.11 – 01.12.2026','2026-11-29','2026-12-01',''],
 ['hb','Хемоглобин','Всички дати','','','Хемоглобин'],
 ['crrt-period','CRRT','26–29.11.2026','2026-11-26','2026-11-29',''],
 ['egfr','eGFR','Всички дати','','','eGFR']
];
focus6.forEach(([key,title,detail])=>{const a=document.createElement('a');a.href='#records-'+key;a.textContent=title;const sub=document.createElement('small');sub.textContent=detail;a.append(sub);$('ready5').append(a)});
 const mobileNav=$('nav4');
function collapse4(){mobileNav.setAttribute('aria-expanded','false');collapseMenus()}
mobileNav.onclick=()=>mobileNav.setAttribute('aria-expanded',String(mobileNav.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(e.target.closest('#top a')||!e.target.closest('#top'))collapse4()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')collapse4()});
function apply10(){
 const q=$('search10').value.trim().toLowerCase(),v=$('status10').value,rows=$('plan10').querySelectorAll('.action-table tbody tr');
 let n=0;for(const row of rows){row.hidden=!!((v&&row.querySelector('.flag10').textContent!==v)||!row.textContent.toLowerCase().includes(q));if(!row.hidden)n++}
 $('count10').textContent=n?'Действия · '+n+' от '+rows.length:'Няма съвпадения. Изчистете филтрите.'
}
$('search10').oninput=$('status10').onchange=apply10;
$('reset10').onclick=()=>{$('search10').value=$('status10').value='';apply10()};
let vitalFiltersMC={kind:'',from:'',to:'',query:''};
function vitalDateMC(x){const t=String(x||'').trim();const m=t.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:t.slice(0,10)}
function renderVitals(){
 const types={'Кръвно налягане':'mmHg','Сатурация':'%','Пулс':'уд./мин','Температура':'°C','Тегло':'kg'};
 const rows=[...vitalRows].sort((a,b)=>(vitalDateMC(b[0])+' '+String(b[1]||'').padStart(5,'0')).localeCompare(vitalDateMC(a[0])+' '+String(a[1]||'').padStart(5,'0')));
 const groups=new Map(Object.keys(types).map(k=>[k,[]]));for(const r of rows)groups.get(r[2])?.push(r);
 const draft=$('vform')?Object.fromEntries(new FormData($('vform'))):null;
 dir.innerHTML=`<div class="vitalHeadingMC"><h1>Жизнени показатели</h1><span id="vitalLoadMC" role="status">${esc($('stateMC').textContent)}</span></div><div class="vgrid">${Object.keys(types).map(k=>{const a=groups.get(k),r=a[0];return `<article><b>${k}</b><p>${esc(r?.[3]||'—')} <small>${types[k]}</small></p><small>${r?esc(r[0]+' '+(r[1]||'')):'Няма данни'}</small><small>${a.length} измервания</small></article>`}).join('')}</div><details class="vitalEntryMC" ${draft?'open':''}><summary>＋ Добави измерване</summary><form id="vform" class="vform"><label>Дата<input name="date" type="date" required></label><label>Час<input name="time" type="time"></label><label>Показател<select name="kind">${Object.keys(types).map(k=>`<option>${k}</option>`).join('')}</select></label><label>Резултат <span id="vunitMC"></span><input name="value" required></label><label>Източник<input name="source" required list="vsrc" value="Домашно измерване"></label><datalist id="vsrc">${[...new Set(rows.map(r=>r[5]).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><label>Бележка<input name="note"></label><button>Запази</button></form><p id="vstatus" role="status"></p></details><div class="vitalHeadingMC"><h2>Дневник</h2><small id="vcountMC"></small></div><div class="vitalFiltersMC"><label>Показател<select id="vkindMC"><option value="">Всички</option>${Object.keys(types).map(k=>`<option>${k}</option>`).join('')}</select></label><label>От<input type="date" id="vfromMC"></label><label>До<input type="date" id="vtoMC"></label><label>Търсене<input id="vqueryMC" placeholder="Източник, бележка…"></label><button id="vresetMC" type="button">Изчисти</button></div><div class="sheet"><table><thead><tr>${['Дата','Час','Показател','Резултат','Единица','Източник','Бележка'].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody id="vbodyMC"></tbody></table></div>`;
 const form=$('vform'),now=new Date();form.elements.date.value=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;form.elements.time.value=now.toTimeString().slice(0,5);
 if(draft)for(const [k,v] of Object.entries(draft))if(form.elements[k])form.elements[k].value=v;
 function unit(){const k=form.elements.kind.value;$('vunitMC').textContent='('+types[k]+')';form.elements.value.placeholder=k==='Кръвно налягане'?'120/80':'Въведи стойност';form.elements.value.inputMode=k==='Кръвно налягане'?'text':'decimal'}form.elements.kind.onchange=unit;unit();
 const controls={kind:'vkindMC',from:'vfromMC',to:'vtoMC',query:'vqueryMC'};
 function draw(){const f=vitalFiltersMC,q=f.query.toLowerCase();const a=rows.filter(r=>(!f.kind||r[2]===f.kind)&&(!f.from||vitalDateMC(r[0])>=f.from)&&(!f.to||vitalDateMC(r[0])<=f.to)&&(!q||r.join(' ').toLowerCase().includes(q)));$('vcountMC').textContent=a.length+' / '+rows.length;$('vbodyMC').innerHTML=a.length?a.map(r=>'<tr>'+Array.from({length:7},(_,i)=>'<td>'+esc(r[i]||'')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="7">'+(rows.length?'Няма съвпадения':ready?'Няма въведени измервания':'')+'</td></tr>'}
 for(const [k,id] of Object.entries(controls)){$(id).value=vitalFiltersMC[k];$(id).oninput=()=>{vitalFiltersMC[k]=$(id).value;draw()}}$('vresetMC').onclick=()=>{for(const [k,id] of Object.entries(controls))$(id).value=vitalFiltersMC[k]='';draw()};draw();
 $('vform').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),k=f.get('kind'),btn=e.target.querySelector('button');if(busy){$('vstatus').textContent='Изчакайте текущата заявка.';return}busy=true;btn.disabled=true;$('vstatus').textContent='Записване…';let saved=false;try{const result=await directMC('write',{vital:[f.get('date'),f.get('time'),k,f.get('value'),types[k],f.get('source'),f.get('note')]});if(result!==true&&result?.ok!==true)throw Error(result?.message||'Google не потвърди записа.');saved=true;toastMC('Измерването е успешно запазено.',true);$('vstatus').textContent='Измерването е запазено.';}catch(err){const msg='Записът не е потвърден: '+err.message;toastMC(msg,false);$('vstatus').textContent=msg;}finally{busy=false;btn.disabled=false}if(saved){e.target.elements.value.value='';e.target.elements.note.value='';await refreshMC()}};
}

function route(){
 const k=location.hash==='#procedures'?'stays':location.hash.slice(1)||document.body.dataset?.initialView||'home';
 if($(k)&&tl.contains($(k)))return;
 if(k==='home-recommendations'){landingView('home');requestAnimationFrame(()=>$(k)?.scrollIntoView({block:'start'}));return}
 if($(k)&&$('plan10').contains($(k))){
 landingView('home');const section=$(k).closest('details');if(section)section.open=true;
 requestAnimationFrame(()=>$(k).scrollIntoView({block:'start'}));return
 }
 window.specialMC=null;
 const focus=focus6.find(f=>k==='records-'+f[0]);
 if(focus){
 resetMC();$('labCategory').textContent='Лабораторни изследвания';$('clearCategory').hidden=true;
 $('filters').hidden=true;$('expand').setAttribute('aria-expanded','false');
 $('fromMC').value=focus[3];$('toMC').value=focus[4];$('marker').value=focus[5];
 shortcuts();navigate(focus[0]!=='crrt-period');return
 }
 if(k==='new'||/^report-[0-7]$/.test(k)){
 resetMC();$('labCategory').textContent='Лабораторни изследвания';$('clearCategory').hidden=true;
 $('filters').hidden=true;$('expand').setAttribute('aria-expanded','false');
 if(k.startsWith('report-')){activeMC=Number(k.slice(7));buttonsMC()}
 shortcuts();navigate(true);
 if(k==='new'&&!$('entry').open)$('add').click();

 return
 }
 if(k==='timeline'){location.replace('#clinical-timeline');return}
 if(k==='imaging'){ $('scan').click();auto5();return }
 if(k==='vital-signs'){landingView(k);renderVitals();auto5();return}
 if(k==='dictionary')return $('dict').click();
 if(['doctor-angelov','doctor-koleva','doctor-hadzhieva','deliyska-doctor-profile'].includes(k)){
 care(true);$(k).open=true;$(k).scrollIntoView({block:'start'});return
 }
 if(['visit-nov','visit-thorax','visit-rt-0211','visit-rt-2110','visit-cardio','visit-nephrology','consultations','appointments','consultation-44','medical-team'].includes(k)){
 care(k==='medical-team');
 if(k!=='medical-team'){visits8(true);$(k==='consultations'?'appointments':k).scrollIntoView({block:'start'})}return
 }
 if(['charts','reports','laboratory','microbiology','immunology'].includes(k)){
 resetMC();window.specialMC=k==='microbiology'?/микробиол|култур|посяв|бактериол/i:k==='immunology'?/имунохемат|coombs|кумбс|кръвна група|алоантител|резус/i:null;
 $('labCategory').textContent=label(k);$('clearCategory').hidden=!window.specialMC;
 $('filters').hidden=k!=='reports';$('expand').setAttribute('aria-expanded',String(k==='reports'));
 shortcuts();navigate(k!=='charts');return
 }
 landingView(Object.hasOwn(sections,k)||k==='compare'?k:'home')
}
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash&&!(a.hash&&$(a.hash.slice(1))&&tl.contains($(a.hash.slice(1)))))route()});
route()
})();
