(function(root){
'use strict';
const A=root.MCaseAnalysis, DAY=86400000;
const clean=v=>String(v??'').trim();
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,'0')}
function version(rule){const {version:old,...definition}=rule;return '1-'+hash(stable(definition))}
function versionRules(rules){return rules.map(r=>({...r,version:version(r)}))}
function displayDate(v){const d=A.date(v);return Number.isFinite(d)?A.iso(d).split('-').reverse().join('.'):clean(v)||'—'}
function displayNumber(v){const s=clean(v);return /^[-+]?\d+(?:[.,]\d+)?$/.test(s)?s.replace('.',','):s||'—'}
function unit(v){
 const s=clean(v);const m=s.normalize('NFKC').replace(/\s+/g,'').match(/^(?:[x×*])?10(?:\^|\*|\*\*)?([369]|12)\/(?:l|л)$/i);
 if(m)return '10*'+m[1]+'/L';
 return s.replace(/^[µμ]mol\//i,'µmol/');
}
const phase=r=>clean(r.phase||r.dialysisPhase||r.context);
const contextFields={phase:'Фаза / контекст',period:'Период',hospital:'Хоспитализация',transfusion:'Кръвопреливане',mat:'Материал'};
function ctx(r,k){return k==='phase'?phase(r):clean(k==='mat'?(r.mat||r.material||r.specimen):r[k])}
const contextKey=r=>stable(Object.keys(contextFields).map(k=>ctx(r,k)));
const provenance=r=>stable([A.date(r.day),A.canonical(r.marker),displayNumber(r.result),unit(r.unit),displayNumber(r.min),displayNumber(r.max),clean(r.doc),clean(r.source),contextKey(r),clean(r.sampleId),clean(r.dialysisId),clean(r.time),clean(r.kind)]);
function normalizeRows(rows){
 const seen=new Set(),output=[];let duplicates=0;
 for(const raw of rows){
  if(!raw||typeof raw!=='object')continue;
  const r={...raw,unit:unit(raw.unit)};
  const id=provenance(r);
  // Only fully identical documented measurements; differing values/references/context survive.
  if(clean(r.doc)&&Number.isFinite(A.date(r.day))&&seen.has(id)){duplicates++;continue}
  if(clean(r.doc)&&Number.isFinite(A.date(r.day)))seen.add(id);
  output.push(r);
 }
 return {rows:output,duplicates};
}
function options(rows,k){return [...new Set(rows.map(r=>ctx(r,k)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'bg'))}
function filterRows(rows,filters){return rows.filter(r=>Object.entries(filters).every(([k,v])=>!v||(v==='__missing__'?!ctx(r,k):ctx(r,k)===v)))}
function result(r,rule){return {...r,ruleVersion:rule?.version||null,category:rule?.category||r.category||'',source:rule?.source||r.source||'',context:contextSummary(r.evidence||[])}}
function contextSummary(rows){return Object.fromEntries(Object.keys(contextFields).map(k=>[k,[...new Set(rows.map(r=>ctx(r,k)||'Не е отбелязано'))].sort()]))}
const exact=r=>r.total>0&&r.count===r.total;
function percent(r){return r.total>0?Math.min(exact(r)?100:99,Math.round(r.count/r.total*100)):0}
const coverage=r=>r.count+' / '+r.total+' · '+percent(r)+'%';
const rank=(a,b)=>Number(exact(b))-Number(exact(a))||(b.count/b.total||0)-(a.count/a.total||0)||A.date(b.to)-A.date(a.to);
function evidenceKey(r){return clean(r.doc)?provenance(r):stable([provenance(r),r._pos??r._uid??null])}
function episodeGroup(items,group=true,latest=false,gapDays=1){
 const by=new Map();
 for(const r of items){const k=stable([r.id,r.ruleVersion??'',r.displayStatus??'full',r.phase??'',r.days??'',r.context??contextSummary(r.evidence||[])]);if(!by.has(k))by.set(k,[]);by.get(k).push(r)}
 let out=[];
 for(const rs of by.values()){
  const seq=[...rs].sort((a,b)=>A.date(a.from)-A.date(b.from)||A.date(a.to)-A.date(b.to));let e=null;
  for(const r of seq){
   if(!group||!e||A.date(r.from)>A.date(e.to)+Math.max(1,gapDays)*DAY){
    e={id:r.id,rule:r.rule,ruleVersion:r.ruleVersion??null,category:r.category||'',status:r.displayStatus||'full',from:r.from,to:r.to,windows:[],context:r.context??contextSummary(r.evidence||[])};out.push(e);
   }else if(A.date(r.to)>A.date(e.to))e.to=r.to;
   e.windows.push(r);
  }
 }
 for(const e of out){e.best=[...e.windows].sort(rank)[0];e.evidence=[...new Map(e.windows.flatMap(r=>(r.evidence||[]).map(x=>[evidenceKey(x),x]))).values()].sort((a,b)=>A.date(a.day)-A.date(b.day));e.windowCount=e.windows.length;e.episodeId=e.id+'-'+e.from+'-'+e.to+'-'+hash(stable([e.ruleVersion,e.context,e.windows.map(w=>[w.from,w.to,w.count,w.total,w.evidence.map(evidenceKey)])]));}
 if(latest){const m=new Map();for(const e of out){const k=stable([e.id,e.ruleVersion,e.status]);if(!m.has(k)||A.date(e.to)>A.date(m.get(k).to))m.set(k,e)}out=[...m.values()]}
 return out.sort((a,b)=>rank(a.best,b.best)||A.date(b.to)-A.date(a.to)||a.rule.localeCompare(b.rule,'bg'));
}
function select(run,mode='100',group=true,latest=false,gapDays=1){
 const full=(run.results||[]).map(r=>({...r,displayStatus:'full'})),partial=(run.partials||[]).map(r=>({...r,displayStatus:'partial'}));
 const list=mode==='100'?full.filter(exact):mode==='partial'?partial:mode==='all'?[...full,...partial]:full;
 return episodeGroup(list,group,latest,gapDays);
}
// Display grouping only: do not merge laboratory evidence or recalculate conditions.
function groupByRule(entries){
 const groups=new Map();
 for(const e of entries)for(const r of e.windows){
  const key=stable([r.id,r.ruleVersion??'',r.rule]);
  if(!groups.has(key))groups.set(key,{id:r.id,rule:r.rule,ruleVersion:r.ruleVersion??null,windows:[]});
  groups.get(key).windows.push(r);
 }
 return [...groups.values()].map(g=>{
  g.windows.sort((a,b)=>A.date(b.to)-A.date(a.to)||A.date(b.from)-A.date(a.from)||rank(a,b));
  return {...g,from:g.windows.reduce((v,r)=>A.date(r.from)<A.date(v)?r.from:v,g.windows[0].from),to:g.windows[0].to,latest:g.windows[0],windowCount:g.windows.length};
 });
}
function fact(r){return coverage(r)+' · '+(r.advanced?'логически условия':'различни показатели')+'; '+displayDate(r.from)+(r.from!==r.to?' – '+displayDate(r.to):'')}
function directionRows(r){const rows=r.evidence||[],m=new Map();for(const e of rows){const key=A.canonical(e.marker);if(!m.has(key))m.set(key,new Set());m.get(key).add(e.direction||'unknown')}return [...m].map(([k,v])=>k+' '+[...v].map(x=>({low:'↓',high:'↑',normal:'↔',positive:'+',negative:'−',unknown:'?'}[x]||x)).join('/')).join(' · ')||'Няма оценими записи.'}
function gaps(r){const missing=new Set(r.missing||[]),conflict=new Set(r.conflicts?.filter?.(x=>typeof x==='string'||x.status==='match').map(x=>typeof x==='string'?x:x.label)||[]),unmet=r.unmet||[];for(const c of r.conditions||[])if(c.status==='missing'||c.status==='unknown')missing.add(c.marker);const visit=c=>{if(['missing','unknown'].includes(c.status))missing.add(c.label);if(c.status==='conflict')conflict.add(c.label);for(const n of c.children||[])visit(n)};for(const c of [...(r.required||[]),...(r.support||[])])visit(c);return {missing:[...missing],conflict:[...conflict],unmet}}
function dynamics(rows){const groups=new Map();for(const r of rows){if(!clean(r.unit)||!clean(r.source)||!ctx(r,'mat')||!Number.isFinite(A.number(r.result)))continue;const k=stable([A.canonical(r.marker),unit(r.unit),clean(r.source),contextKey(r)]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 const result=[];for(const rs of groups.values()){const dated=new Map();for(const r of rs){const ts=A.date(r.day);if(!Number.isFinite(ts))continue;if(!dated.has(ts))dated.set(ts,new Set());dated.get(ts).add(A.number(r.result))}if(dated.size<2||[...dated.values()].some(s=>s.size!==1))continue;const d=[...dated].sort((a,b)=>a[0]-b[0]);const a=[...d[0][1]][0],b=[...d.at(-1)[1]][0];result.push({marker:rs[0].marker,unit:unit(rs[0].unit),from:displayDate(A.iso(d[0][0])),to:displayDate(A.iso(d.at(-1)[0])),first:displayNumber(a),last:displayNumber(b),direction:b>a?'↑':b<a?'↓':'↔'})}return result;
}
function scanPhases(rows,rules,from,to,events){
 const groups=new Map();for(const r of rows){const k=phase(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 if(!groups.size)groups.set('',[]);
 const out={from,to,total:0,undated:0,results:[],partials:[],coverage:[],derived:[]};
 for(const [ph,rs] of groups){const a=A.run(rs,rules.filter(r=>r.kind!=='advanced'&&r.kind!=='grouped'),from,to),x=root.MCaseAdvanced.scan(rs,rules.filter(r=>r.kind==='advanced'&&!r.crossPhase),from,to,events,{allMatches:true});out.total+=a.total;out.undated+=a.undated;out.results.push(...[...a.results,...x.results].map(r=>({...r,phase:ph})));out.partials.push(...[...a.partials,...x.partials].map(r=>({...r,phase:ph})));out.coverage.push(...a.coverage);out.derived.push(...a.derived);}
 const scoped=rules.filter(r=>r.kind==='advanced'&&r.crossPhase);
 if(scoped.length){const sessions=new Map();for(const r of rows){const id=clean(r.dialysisId);if(!id)continue;if(!sessions.has(id))sessions.set(id,[]);sessions.get(id).push(r)}
 for(const rs of sessions.values()){const x=root.MCaseAdvanced.scan(rs,scoped,from,to,events,{allMatches:true});out.results.push(...x.results);out.partials.push(...x.partials)}}
 return out;
}
function availability(rows,rules,from,to){
 const start=A.date(from),end=A.date(to),by=new Set(rows.filter(r=>A.date(r.day)>=start&&A.date(r.day)<=end).map(r=>A.canonical(r.marker)));
 const visit=(n,items)=>{if(n?.marker)items.add(A.canonical(n.marker));for(const c of n?.items||[])visit(c,items)};
 return rules.map(r=>{const markers=new Set((r.conditions||[]).map(c=>A.canonical(c.marker)));visit(r.required,markers);for(const n of [...(r.support||[]),...(r.exclusions||[]),...(r.conflicts||[])])visit(n,markers);return {id:r.id,name:r.name,missing:[...markers].filter(k=>!by.has(k)),available:[...markers].filter(k=>by.has(k))}});
}
root.MCaseWorkflow={scanPhases,availability,versionRules,version,displayDate,displayNumber,unit,normalizeRows,contextFields,contextSummary,options,filterRows,result,exact,percent,coverage,select,episodeGroup,groupByRule,fact,directionRows,gaps,dynamics,contextKey};
})(typeof window==='undefined'?globalThis:window);
