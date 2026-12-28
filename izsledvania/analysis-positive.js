(function(root){
'use strict';
const A=root.MCaseGrouped,W=root.MCaseWorkflow;
const clean=v=>String(v??'').trim();
const norm=v=>clean(v).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
const label={normal:'Връщане в норма',closer:'Намалено отклонение',stable:'Запазени нормални резултати'};
function scan(rows,from,to){
 const start=A.date(from),end=A.date(to), groups=new Map();
 if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)return {improved:[],stable:[],profiles:[],ambiguous:0};
 for(const r of rows){
  const day=A.date(r.day),v=A.number(r.result),lo=A.number(r.min),hi=A.number(r.max);
  if(day<start||day>end||!Number.isFinite(day)||![v,lo,hi].every(Number.isFinite)||lo>hi||!clean(r.unit)||!clean(r.mat)||!clean(r.marker))continue;
  const direction=v<lo?'low':v>hi?'high':'normal',g=norm(r.grade);
  // Respect explicit contradictory source assessments rather than silently reporting an improvement.
  const explicit=/под (?:норм|реф)|пониж|намален|^low$|↓/.test(g)?'low':/над (?:норм|реф)|завиш|повиш|^high$|↑/.test(g)?'high':/^(?:в норма|норма|нормал(?:ен|на|но|ни)|normal|без отклонени[ея])$/.test(g)?'normal':null;
  const key=JSON.stringify([norm(r.marker),W.unit(r.unit),norm(r.mat),norm(r.kind),norm(r.phase||r.dialysisPhase||r.context),norm(r.source),lo,hi]);
  if(!groups.has(key))groups.set(key,new Map());
  const dates=groups.get(key);
  if(!dates.has(day))dates.set(day,[]);
  dates.get(day).push({r,day,v,lo,hi,direction,conflict:explicit&&explicit!==direction});
 }
 const improved=[],stable=[],all=[];let ambiguous=0;
 for(const dates of groups.values()){
  if(dates.size<2)continue;
  if([...dates.values()].some(list=>list.some(x=>x.conflict)||new Set(list.map(x=>x.v)).size>1)){ambiguous++;continue}
  const history=[...dates.values()].map(list=>list[0]).sort((a,b)=>a.day-b.day);
  const a=history[0],b=history.at(-1),distance=x=>x.direction==='low'?x.lo-x.v:x.direction==='high'?x.v-x.hi:0;
  let type='';
  if(a.direction!=='normal'&&b.direction==='normal')type='normal';
  else if(a.direction!=='normal'&&a.direction===b.direction&&distance(b)<distance(a))type='closer';
  else if(history.every(x=>x.direction==='normal'))type='stable';
  const item={type,label:label[type]||'',marker:b.r.marker,unit:W.unit(b.r.unit),a:a.r,b:b.r,first:a.day,last:b.day,delta:b.v-a.v,before:a.direction,after:b.direction,historyCount:history.length};
  all.push(item);
  if(type==='stable')stable.push(item);else if(type)improved.push(item);
 }
 const order=(a,b)=>b.last-a.last||a.marker.localeCompare(b.marker,'bg');
 improved.sort((a,b)=>(a.type==='normal'?0:1)-(b.type==='normal'?0:1)||order(a,b));stable.sort(order);
 const pairGroups=new Map();
 for(const x of all){
  const key=JSON.stringify([x.first,x.last]);
  if(!pairGroups.has(key))pairGroups.set(key,[]);
  pairGroups.get(key).push(x);
 }
 const profiles=[];
 for(const items of pairGroups.values()){
  const counts=new Map();
  for(const x of items){const k=norm(x.marker);counts.set(k,(counts.get(k)||0)+1)}
  const comparable=items.filter(x=>counts.get(norm(x.marker))===1);
  const before=comparable.filter(x=>x.before!=='normal').length,after=comparable.filter(x=>x.after!=='normal').length;
  if(comparable.length>=2&&after<before)profiles.push({first:items[0].first,last:items[0].last,total:comparable.length,before,after,markers:comparable.map(x=>x.marker)});
 }
 profiles.sort((a,b)=>b.last-a.last||b.total-a.total);
 return {improved,stable,profiles,ambiguous};
}
root.MCasePositive={scan,label};
})(typeof window==='undefined'?globalThis:window);
