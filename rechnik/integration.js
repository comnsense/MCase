(function(global){
'use strict';
function mount(form,opts={}){
 form._mcReferenceAbort?.abort();const abort=new AbortController();form._mcReferenceAbort=abort;
 const previous=form.querySelector('#mc-reference-panel');
 if(previous)previous.remove();
 const fields=form.querySelector('#fields');
 if(!fields||opts.editing||!global.MCaseReference?.exactCode)return;
 const get=name=>fields.querySelector('[name="'+name+'"]');
 const marker=get('marker'),unit=get('unit'),min=get('lo'),max=get('hi'),note=get('note');
 if(!marker||!unit||!min||!max||!note)return;
 const api=global.MCaseReference, panel=document.createElement('details');
 panel.id='mc-reference-panel';panel.className='mc-integration';
 const title=document.createElement('summary');title.textContent='Речник · Референтни стойности';
 const msg=document.createElement('p');msg.className='mc-integration-message';msg.setAttribute('role','status');
 const holder=document.createElement('div');panel.append(title,msg,holder);fields.after(panel);
 let applied=null,chosenCode=api.exactCode(marker.value);
 const trim=v=>String(v||'').trim();
 function removeProvenance(){
  if(!applied)return;
  note.value=note.value.split('\n').filter(line=>line!==applied.line).join('\n').trimEnd();
 }
 function removeGenerated(){
  if(!applied)return;
  removeProvenance();
  for(const [f,v] of applied.generated)if(f.value===v)f.value='';
  applied=null;
 }
 function onMarkerChange(){
  const code=api.exactCode(marker.value);
  if(applied&&code!==applied.code)removeGenerated();
  chosenCode=code;
  controller.search(marker.value);
  msg.textContent='';
 }
 const controller=api.mount(holder,{compact:true,initialQuery:marker.value,
  onSelect({code,name,officialName}){
   const existing=api.exactCode(marker.value);
   if(trim(marker.value)&&existing!==code){
    msg.textContent='Показателят във формата е различен. Ако искаш да го смениш, изчисти или редактирай полето „Показател“.';
    return;
   }
   if(!trim(marker.value)){
    // Prefer a resolvable canonical alias; use the CL024 code if the official name is ambiguous.
    marker.value=api.exactCode(name)===code?name:api.exactCode(officialName)===code?officialName:code;
   }
   chosenCode=code;msg.textContent='';
  },
  onApply({code,range:r}){
   if(chosenCode!==code||api.exactCode(marker.value)!==code)return 'Избери съответстващия показател във формата.';
   if(!api.applyAllowed(r))return 'Този диапазон не може да бъде прехвърлен.';
   if(trim(min.value)||trim(max.value))return 'MIN или MAX вече са въведени. Запазени са без промяна.';
   const u=trim(r['Единица източник']);
   if(trim(unit.value)&&trim(unit.value)!==u)return 'Единицата във формата не съвпада дословно с източника. Няма автоматично преобразуване.';
   const generated=new Map();
   if(!trim(unit.value)){unit.value=u;generated.set(unit,u)}
   min.value=r.MIN;max.value=r.MAX;generated.set(min,min.value);generated.set(max,max.value);
   const line='[Справочен диапазон: '+r.Източник+' · '+code+' · '+[r.Пол,r['Възраст/условие'],r.Метод].filter(Boolean).join(' · ')+' · '+r.MIN+'–'+r.MAX+' '+u+' · '+r.URL+']';
   note.value=[note.value.trimEnd(),line].filter(Boolean).join('\n');
   applied={code,line,generated};
   return 'Диапазонът е предложен във формата. Провери приложимостта преди „Запази в Sheets“.';
  }
 });
 marker.addEventListener('input',onMarkerChange,{signal:abort.signal});
 marker.addEventListener('change',onMarkerChange,{signal:abort.signal});
 for(const f of [unit,min,max])f.addEventListener('input',()=>{
  if(!applied)return;
  // Changing the unit invalidates both generated bounds; a manual range edit invalidates its provenance.
  if(f===unit){removeGenerated();msg.textContent='Променена единица: справочният диапазон е премахнат.'}
  else {removeProvenance();applied.generated.delete(f);msg.textContent='Ръчно редактиран диапазон: справочният източник вече не е приложен.'}
 },{signal:abort.signal});
}
global.MCaseReferenceIntegration={mount};
})(window);
