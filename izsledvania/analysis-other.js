(function(root){
'use strict';
const A=root.MCaseAnalysis,G=root.MCaseGrouped;
const clean=v=>String(v??'').trim();
const norm=v=>clean(v).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
const namedAliases=new Map([
 ['алоеритроантитела - ензимен тест','Алоантитела – ензимен тест'],
 ['алоеритроантитела – ензимен тест','Алоантитела – ензимен тест'],
 ['натриуретричен пептид (bnp)','BNP'],
 ['натриуретичен пептид (bnp)','BNP'],
 ['индиректен антиглобулинов тест','Индиректен Coombs']
]);
const gas=new Set(['pH','pO₂','pCO₂','HCO₃','Лактат','SpO₂']);
const urineNames=new Map([['белтък','Белтък в урината'],['протеин','Белтък в урината'],['белтък в урината','Белтък в урината'],['протеин/креатинин','Протеин/креатинин в урината'],['албумин/креатинин','Албумин/креатинин в урината']]);
function canonicalMarker(marker,mat,kind){
 const n=norm(marker),spec=norm(mat+' '+kind);
 if(/^(артериални кръвни газове|газове на смесена венозна кръв|други|други серологични изследвания|кръв)$/.test(n))return null;
 if(/урина/.test(spec))return urineNames.get(n)||(/урината|урина|седимент/.test(n)?marker:marker+' в урината');
 const name=namedAliases.get(n)||marker;
 const key=A.canonical(name),gkey=G.canonical(name);
 if(/венозна кръв/.test(spec)&&(gas.has(key)||gas.has(gkey)))return name+' · венозна кръв';
 // Never equate blood gas oxygen saturation with pulse oximetry without an explicitly identified measurement.
 if(/артериални кръвни газове|артериална кръв/.test(spec)&&key==='SpO₂'&&!/spo2|spo₂|пулсова оксиметрия/.test(n))return name+' · артериална проба';
 return name;
}
function importOthers(sheets){
 const rows=[],seen=new Set();let skipped=0,sourceRows=0;
 for(const [sheet,grid] of sheets||[]){
  if(!/други/i.test(sheet)||!Array.isArray(grid)||!Array.isArray(grid[0]))continue;
  const fingerprint=JSON.stringify(grid);if(seen.has(fingerprint))continue;seen.add(fingerprint);
  const header=grid[0].map(norm),ix=(...keys)=>keys.map(k=>header.indexOf(norm(k))).find(i=>i>=0)??-1;
  const map={day:ix('дата','дата или период'),marker:ix('показател'),result:ix('резултат'),unit:ix('единица'),min:ix('min','референтни стойности min'),max:ix('max','референтни стойности max'),doc:ix('№ нзис','документ','№ резултат','номер на резултат'),source:ix('източник'),note:ix('бележка'),grade:ix('оценка'),kind:ix('материал'),mat:ix('вид'),phase:ix('фаза','фаза на диализа','диализна фаза','контекст на пробата'),dialysisId:ix('id на диализа','диализа id','идентификатор на диализна процедура','dialysisid','dialysis session id'),sampleId:ix('проба id','id на проба','sampleid'),time:ix('час','час на пробовземане'),hospital:ix('хоспитализация'),period:ix('период'),transfusion:ix('кръвопреливане')};
  if(map.day<0||map.marker<0||map.result<0)continue;
  // Unlike the main lab sheet, in this sheet "Вид" carries the specimen and "Материал" the panel/category.
  for(const raw of grid.slice(1)){
   const r=Object.fromEntries(Object.entries(map).map(([k,j])=>[k,clean(raw[j])]));
   if(!r.marker)continue;sourceRows++;
   const originalMarker=r.marker;const marker=canonicalMarker(r.marker,r.mat,r.kind);
   if(!marker||!r.result||!Number.isFinite(A.date(r.day))){skipped++;continue}
   rows.push({...r,marker,originalMarker,sourceSheet:sheet,_pos:'other-'+sourceRows});
  }
 }
 return {rows,skipped,sourceRows};
}
root.MCaseOther={importOthers,canonicalMarker};
})(typeof window==='undefined'?globalThis:window);
