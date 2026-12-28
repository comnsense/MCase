(function(root){
'use strict';
const A=root.MCaseAnalysis,W=root.MCaseWorkflow,DAY=86400000,MAX_DAYS=30;
const clean=v=>String(v??'').trim();
function markers(rule){
 const set=new Set((rule.conditions||[]).map(c=>A.canonical(c.marker)));
 const visit=n=>{if(n?.marker)set.add(A.canonical(n.marker));for(const c of n?.items||[])visit(c)};
 visit(rule.required);for(const n of [...(rule.support||[]),...(rule.exclusions||[]),...(rule.conflicts||[])])visit(n);
 return [...set].filter(Boolean);
}
function snapshot(rows,rules,asOf){
 const end=A.date(asOf);if(!Number.isFinite(end))return {asOf,maxDays:MAX_DAYS,rows:[],rules:[]};
 const byMarker=new Map(),wanted=new Set(rules.flatMap(markers));
 for(const row of rows){
  const key=A.canonical(row.marker),ts=A.date(row.day);
  if(!wanted.has(key)||!Number.isFinite(ts)||ts>end)continue;
  const old=byMarker.get(key);
  // A newer record always replaces the older record, even if not numerically assessable.
  if(!old||ts>old.ts)byMarker.set(key,{ts,rows:[row]});
  else if(ts===old.ts)old.rows.push(row);
 }
 const context=[];
 for(const [marker,g] of byMarker){
  const age=(end-g.ts)/DAY;if(age>MAX_DAYS)continue;
  const variants=new Map();
  for(const r of g.rows){
   const k=JSON.stringify([W.displayNumber(r.result),W.unit(r.unit),W.displayNumber(r.min),W.displayNumber(r.max),clean(r.mat||r.material||r.specimen),clean(r.phase||r.dialysisPhase||r.context)]);
   if(!variants.has(k))variants.set(k,r);
  }
  // Do not infer one value from conflicting same-date records or different sample contexts.
  const ambiguous=variants.size>1;
  for(const r of variants.values())context.push({...r,canonical:marker,age,carried:age>0,ambiguous,direction:ambiguous?'unknown':A.assessment(r)});
 }
 context.sort((a,b)=>a.marker.localeCompare(b.marker,'bg')||a.age-b.age);
 const relevant=rules.map(r=>({id:r.id,name:r.name,markers:markers(r)})).map(r=>({...r,rows:context.filter(x=>r.markers.includes(x.canonical)&&x.carried)})).filter(r=>r.rows.length).map(r=>({id:r.id,name:r.name,markers:[...new Set(r.rows.map(x=>x.marker))]}));
 return {asOf:A.iso(end),maxDays:MAX_DAYS,rows:context,rules:relevant};
}
root.MCaseCarry={snapshot,MAX_DAYS};
})(typeof window==='undefined'?globalThis:window);
