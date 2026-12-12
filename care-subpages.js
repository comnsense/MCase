'use strict';
(()=>{
 const current=location.pathname.split('/').pop()||'preporachani-specialisti.html';
 if(window.MCASE_CARE_ROUTES&&location.hash){
  const id=decodeURIComponent(location.hash.slice(1));
  const route=window.MCASE_CARE_ROUTES[id];
  if(route&&route!==current){location.replace(route+'#'+encodeURIComponent(id));return;}
 }
 const key='mcase-tokuda-plan-records-v1';
 const docsKey='mcase-tokuda-documentation-v1';
 const medKey='mcase-tokuda-medication-note-v1';
 const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??fallback}catch{return fallback}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const all=[...document.querySelectorAll('[data-step-id]')];
 function setStatus(card){
  const status=card.querySelector('[data-step-field="status"]');
  if(status)card.dataset.status=status.value;
 }
 for(const card of all){
  const id=card.dataset.stepId;
  const saved=read(key,{})[id]||{};
  for(const input of card.querySelectorAll('[data-step-field]')){
   const field=input.dataset.stepField;
   if(typeof saved[field]==='string')input.value=saved[field];
   const update=()=>{
    const records=read(key,{});records[id]={...(records[id]||{}),[field]:input.value};
    const ok=write(key,records);setStatus(card);
    if(!ok)card.dataset.localSave='error';else delete card.dataset.localSave;
    // Synchronize duplicates visible in the same document without changing source defaults.
    for(const other of all.filter(x=>x!==card&&x.dataset.stepId===id)){
     const match=other.querySelector('[data-step-field="'+field+'"]');if(match)match.value=input.value;setStatus(other);
    }
   };
   input.addEventListener('input',update);input.addEventListener('change',update);
  }
  setStatus(card);
 }
 const checks=[...document.querySelectorAll('[data-document-id]')];
 const documents=read(docsKey,{});
 for(const check of checks){
  check.checked=documents[check.dataset.documentId]===true;
  check.addEventListener('change',()=>{const state=read(docsKey,{});state[check.dataset.documentId]=check.checked;write(docsKey,state)});
 }
 const med=document.querySelector('[data-med-note]');
 if(med){med.value=read(medKey,'');med.addEventListener('input',()=>write(medKey,med.value))}
 document.querySelectorAll('.profile-photo img').forEach(img=>{
  const fallback=()=>{if(!img.isConnected)return;const replacement=document.createElement('span');replacement.textContent='Снимка в професионалния профил';img.replaceWith(replacement)};
  img.addEventListener('error',fallback,{once:true});
  if(img.complete&&!img.naturalWidth)fallback();
 });
})();
