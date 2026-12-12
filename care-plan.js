'use strict';
(()=>{
 const rows=[...document.querySelectorAll('#consultation-table tbody tr')];
 const key='mcase-complex-care-plan-v1';
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const summary=document.querySelector('#plan-summary');
 function snapshot(){
   const data={};for(const row of rows)data[row.dataset.planId]=Object.fromEntries([...row.querySelectorAll('[data-field]')].map(i=>[i.dataset.field,i.value]));
   return data;
 }
 function update(){
   const data=snapshot(),vals=Object.values(data);let persisted=true;
   try{localStorage.setItem(key,JSON.stringify(data))}catch{persisted=false}
   const completed=vals.filter(v=>['Проведен преглед','Получено становище'].includes(v.status)).length;
   const booked=vals.filter(v=>v.status==='Час записан').length;
   summary.textContent=vals.length+' консултации · '+booked+' записани часа · '+completed+' проведени / със становища'+(persisted?' · запазено в браузъра':' · локалното запазване не е достъпно');
 }
 for(const row of rows){
   const id=row.dataset.planId,prior=saved[id];
   if(prior){for(const i of row.querySelectorAll('[data-field]'))if(Object.hasOwn(prior,i.dataset.field))i.value=prior[i.dataset.field];}
   else if(id==='koleva'){
     row.querySelector('[data-field="status"]').value='Проведен преглед';
     row.querySelector('[data-field="appointment"]').value='2026-12-10T13:01';
     row.querySelector('[data-field="note"]').value='Преглед №44 · 10.12.2026, консултация с близките. Виж досието.';
   }
   else if(['slavova','arabadzhieva'].includes(id))row.querySelector('[data-field="priority"]').value='Среден';
   row.addEventListener('input',update);row.addEventListener('change',update);
 }
 document.querySelectorAll('.care-role').forEach(btn=>btn.addEventListener('click',()=>{
  const role=btn.dataset.role;
  document.querySelectorAll('.care-role').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  document.querySelectorAll('[data-role-detail]').forEach(el=>el.hidden=el.dataset.roleDetail!==role);
  document.querySelector('#care-role-intro').hidden=true;
 }));
 document.querySelectorAll('[data-plan-add]').forEach(btn=>btn.addEventListener('click',()=>{
  const row=rows.find(r=>r.dataset.planId===btn.dataset.planAdd);
  if(!row)return;
  row.scrollIntoView({block:'center',behavior:'smooth'});
  row.querySelector('[data-field="status"]').focus({preventScroll:true});
 }));
 update();
 document.getElementById('care-plan-print').addEventListener('click',()=>{
  document.body.classList.add('printing-care-plan');window.print();
  document.body.classList.remove('printing-care-plan');
 });
 document.getElementById('care-plan-export').addEventListener('click',()=>{
  const quote=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
  const headers=['Специалист','Приоритет','Статус','Час','Становище'];
  const data=[headers,...rows.map(row=>[row.querySelector('th').childNodes[0].textContent,...[...row.querySelectorAll('[data-field]')].map(i=>i.value)])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+data.map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='MCase-Consultation-Plan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 document.querySelectorAll('.profile-photo img').forEach(img=>img.addEventListener('error',()=>{
  const fallback=document.createElement('span');fallback.textContent='Снимка в официалния профил';img.replaceWith(fallback);
 },{once:true}));
})();
