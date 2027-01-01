(function(root){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const presets=[
 {name:'Черен дроб и жлъчка',groups:[['ASAT','АСАТ'],['ALAT','АЛАТ'],['GGT','ГГТ'],['Алкална фосфатаза (ALP)','ALP','Алкална фосфатаза'],['LDH','ЛДХ'],['Общ белтък','Total protein'],['Албумин','Albumin'],['Общ билирубин','Билирубин','Total bilirubin'],['Директен билирубин','Direct bilirubin']],description:'Чернодробни ензими, белтъчен синтез и жлъчни пигменти. Подпомага проследяване на чернодробно увреждане, жлъчен отток и ефект от лекарства. LDH и албуминът не са специфични само за черния дроб.'},
 {name:'Бъбречна функция и електролити',groups:[['Креатинин','Creatinine'],['Урея','Urea'],['eGFR','GFR','Креатинин (GFR)'],['pH на урината','Урина pH'],['Натрий','Na'],['Калий','K'],['Хлорид','Хлориди','Cl'],['Калций','Ca']],description:'Оценка на бъбречната филтрация, водно-солевия баланс и pH на урината. Полезна при отоци, високо кръвно налягане, хронично бъбречно заболяване и диализа. pH на урината не измерва филтрацията.'},
 {name:'Кръвосъсирване и имунохематология',groups:[['Протромбиново време (PT)','PT','Протромбиново време'],['INR'],['APTT','aPTT'],['APTT индекс'],['Фибриноген'],['D-димер','Д-димер','D-dimer'],['Тромбоцити (PLT)','PLT','Тромбоцити'],['Индиректен тест на Coombs','Индиректен антиглобулинов тест','IAT']],description:'Коагулационни показатели, тромбоцити и антитела преди трансфузия. Полезна при проследяване на антикоагуланти и кървене. Лабораторните отклонения сами не доказват тромбоза; Coombs е отделен имунохематологичен тест.'},
 {name:'Сърдечно-съдов риск · Липиден профил',groups:[['Общ холестерол','Холестерол','Total cholesterol'],['LDL-холестерол','LDL','LDL cholesterol'],['HDL-холестерол','HDL','HDL cholesterol'],['Триглицериди','TG','Triglycerides'],['Non-HDL холестерол','Non-HDL']],description:'Оценка на холестерола в различни липопротеини и триглицеридите. Подпомага проследяване на сърдечно-съдовия риск и ефекта от лечение; не определя риска без останалите клинични фактори.'},
 {name:'Съотношение Урея / Креатинин',ratio:true,groups:[],description:'Моларно отношение: урея (mmol/L) ÷ креатинин (µmol/L) × 1000. Не е BUN/креатинин. Не установява причината за бъбречно увреждане и не е основание за прием на течности, особено при диализа.'}
];
const num=s=>{const t=String(s??'').trim();return /^[-+]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):NaN};
const unit=s=>normalize(s).replace(/[µμ]/g,'u').replace(/\s/g,'');
function ratioRows(rows){
 const groups=new Map();
 for(const r of rows){
  const n=normalize(r.marker), m=normalize(r.mat||r.material);
  if(!['кръв','серум','плазма'].includes(m)||!r.doc||!r.day)continue;
  const u=unit(r.unit);let k='',v=num(r.result);
  if(['урея','urea'].includes(n)&&u==='mmol/l')k='urea';
  if(['креатинин','creatinine'].includes(n)&&['umol/l','mmol/l'].includes(u)){k='cr';if(u==='mmol/l')v*=1000}
  if(!k||!Number.isFinite(v)||v<=0)continue;
  const id=JSON.stringify([r.day,r.doc,r.source||'',m,r.phase||r.dialysisPhase||r.context||'']);
  if(!groups.has(id))groups.set(id,{urea:new Map(),cr:new Map()});
  groups.get(id)[k].set(v,r);
 }
 const out=[];
 for(const g of groups.values())if(g.urea.size===1&&g.cr.size===1){const [u,a]=[...g.urea][0],[c,b]=[...g.cr][0];out.push({day:a.day,doc:a.doc,urea:a,cr:b,ratio:u*1000/c})}
 return out;
}
function matches(r,g){const n=normalize(r.marker);return g.some(x=>normalize(x)===n)&&!(normalize(r.mat).includes('урина')&&!g[0].includes('урината'))}
root.MCaseMedicalPresets={presets,ratioRows,matches};
if(typeof document==='undefined')return;
const symptoms=root.MCaseSymptoms;
const choices=[...presets,...symptoms.presets];
let selected=0,limit='5',opened=false;
root.drawMedicalPresets=function(host,rows){
 const details=E('details');details.className='medical-presets';details.open=opened;details.ontoggle=()=>opened=details.open;details.append(E('summary','Готови справки'));
 const bar=E('div'),select=E('select'),dateSelect=E('select'),results=E('div');bar.className='medical-presets-controls';
 presets.forEach((p,i)=>select.append(new Option(p.name,String(i))));const group=E('optgroup');group.label='По симптом';
 symptoms.presets.forEach((p,i)=>group.append(new Option(p.name,String(i+presets.length))));
 select.append(group);select.value=String(selected);select.setAttribute('aria-label','Справка');
 for(const [name,v] of [['Последни 5 дати','5'],['Последна дата','1'],['Всички дати','all']])dateSelect.append(new Option(name,v));dateSelect.value=limit;dateSelect.setAttribute('aria-label','Период');
 function render(){
  const p=choices[selected];results.replaceChildren();if(p.description)results.append(E('p',p.description));
  const table=E('table'),head=table.createTHead().insertRow(),body=table.createTBody();
  for(const name of p.ratio?['Дата','Урея','Креатинин','Съотношение']:['Дата','Показател','Резултат','Оценка'])head.append(E('th',name));
  const sorted=p.ratio?ratioRows(rows).sort((a,b)=>dateKey(b.day)-dateKey(a.day)):rows.filter(r=>p.groups.some(g=>p.factors?symptoms.matches(r,g):matches(r,g))).sort(newestFirst);
  const dates=[...new Set(sorted.map(r=>r.day))],allowed=new Set(limit==='all'?dates:dates.slice(0,Number(limit)));
  const visibleRows=sorted.filter(r=>allowed.has(r.day));
  if(p.factors){
   const info=E('div');info.className='sym-info160';
   symptoms.describe(info,p,visibleRows);results.append(info)
  }
  for(const r of visibleRows){
   const tr=body.insertRow();const cells=p.ratio?[r.day,[r.urea.result,r.urea.unit].join(' '),[r.cr.result,r.cr.unit].join(' '),r.ratio.toLocaleString('bg-BG',{maximumFractionDigits:2})]:[r.day,r.marker,[r.result,r.unit].join(' '),r.grade||'—'];
   cells.forEach((s,i)=>{const td=tr.insertCell();td.textContent=s; if(!p.ratio&&i===1){const b=E('button',s);td.replaceChildren(b);b.onclick=()=>reports74.history([r]);}if(!p.ratio&&i===2)printResult95(td,r);});
  }
  if(!body.rows.length)results.append(E('p','Няма съпоставими записи.'));else results.append(table);
 }
 select.onchange=()=>{selected=Number(select.value);render()};dateSelect.onchange=()=>{limit=dateSelect.value;render()};
 bar.append(select,dateSelect);details.append(bar,results);host.append(details);render();
};
})(typeof window==='undefined'?globalThis:window);
