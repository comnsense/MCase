(function(root){
'use strict';
const A=root.MCaseAnalysis, DAY=86400000;
const dirs=['low','high','normal','any','positive','negative'], eventTypes=['transfusion','dialysis','crrt','hospitalization','treatment','imaging','other'];
const eventLabels={transfusion:'Кръвопреливане',dialysis:'Диализа',crrt:'CRRT',hospitalization:'Хоспитализация',treatment:'Лечение',imaging:'Образно изследване',other:'Друго'};
const dirLabels={low:'под норма ↓',high:'над норма ↑',normal:'в норма',any:'извън норма ↕',positive:'положителен',negative:'отрицателен',up:'нараства ↑',down:'намалява ↓',equal:'без промяна'};
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const uniq=rs=>[...new Map(rs.map(r=>[r._pos??JSON.stringify([r.day,r.marker,r.result,r.unit,r.doc,r.source,r.mat]),r])).values()];
function label(n){if(n.op==='all'||n.op==='any'||n.op==='min')return '('+n.items.map(label).join(n.op==='all'?' И ':' ИЛИ ')+')'+(n.op==='min'?' минимум '+n.count:'');if(n.op==='event')return eventLabels[n.type]+' · '+(n.relation==='after'?'след':'преди')+' · '+n.maxDays+' дни';if(n.op==='recorded')return n.marker+' · налична числова стойност';if(n.op==='dialysisPair')return n.marker+' · преди/след една диализа';if(n.op==='eventTrend'||n.op==='eventStatus')return n.marker+' · '+eventLabels[n.type]+' · '+(n.op==='eventTrend'?'промяна преди/след':'след събитието');if(n.op==='delta'||n.op==='deltaPercent')return n.marker+' · промяна '+n.operator+' '+n.value+(n.op==='deltaPercent'?'%':'');return n.marker+' · '+(dirLabels[n.direction]||n.direction)+(n.op==='persistence'?' · '+n.count+' поредни дати':'');}
function checkNode(n,depth=0){
 if(!n||typeof n!=='object'||depth>6)throw Error('Невалидно условие или вложеност.');
 if(['all','any','min'].includes(n.op)){if(!Array.isArray(n.items)||!n.items.length||n.items.length>30)throw Error('Липсват условия в логическата група.');if(n.op==='min'&&(!Number.isInteger(n.count)||n.count<1||n.count>n.items.length))throw Error('Невалиден минимум в групата.');n.items.forEach(x=>checkNode(x,depth+1));return}
 if(n.op==='event'){if(!eventTypes.includes(n.type)||!['before','after'].includes(n.relation)||!Number.isInteger(n.maxDays)||n.maxDays<1||n.maxDays>365)throw Error('Невалидно събитие.');return}
 if(typeof n.marker!=='string'||!n.marker.trim())throw Error('Липсва показател.');
 if(['recorded','dialysisPair'].includes(n.op))return;
 if(['eventTrend','eventStatus'].includes(n.op)){if(!eventTypes.includes(n.type)||!Number.isInteger(n.maxDays)||n.maxDays<1||n.maxDays>365||!(n.op==='eventTrend'?['up','down','equal'].includes(n.direction):dirs.includes(n.direction)||n.direction==='recorded'))throw Error('Невалидно условие около събитие.');return}
 if(['status','persistence'].includes(n.op)){if(!dirs.includes(n.direction))throw Error('Невалидна посока.');if(n.op==='persistence'&&(!Number.isInteger(n.count)||n.count<2||n.count>30))throw Error('Повторяемост: 2–30 дати.');return}
 if(n.op==='trend'&&['up','down','equal'].includes(n.direction))return;
 if(['delta','deltaPercent'].includes(n.op)&&['>=','<=','>','<','=='].includes(n.operator)&&Number.isFinite(n.value))return;
 throw Error('Непознат оператор: '+n.op);
}
function validate(rules){
 if(!Array.isArray(rules)||!rules.length||rules.length>500)throw Error('Речникът трябва да съдържа 1–500 комбинации.');
 const ids=new Set();
 for(const r of rules){
  if(!r||typeof r.id!=='string'||!r.id.trim()||ids.has(r.id)||typeof r.name!=='string'||!r.name.trim()||typeof r.enabled!=='boolean'||!Number.isInteger(r.days)||r.days<1||r.days>365)throw Error('Невалидно или повторено правило.');ids.add(r.id);
  if(r.kind==='advanced'){checkNode(r.required);if(r.required.op!=='all')throw Error('Основната група трябва да е AND (all).');
   for(const k of ['support','exclusions','conflicts']){if(!Array.isArray(r[k])||r[k].length>40)throw Error('Невалиден списък '+k);r[k].forEach(n=>checkNode(n))}
   if(!Number.isInteger(r.minSupport)||r.minSupport<0||r.minSupport>r.support.length)throw Error('Невалиден минимум на подкрепящите условия.');
  }else if(r.kind==='grouped'||Array.isArray(r.requiredGroups)){const g=root.MCaseGrouped.compileRule(r);if(g.min<2||g.conditions.size>40)throw Error('Минимум 2 различни показателя: '+r.name);r.kind='grouped';
  }else if(!Array.isArray(r.conditions)||r.conditions.length<2||r.conditions.length>40||r.conditions.some(c=>!c||typeof c.marker!=='string'||!c.marker.trim()||!dirs.includes(c.direction))||new Set(r.conditions.map(c=>A.canonical(c.marker))).size!==r.conditions.length||!Number.isInteger(r.min)||r.min<2||r.min>r.conditions.length||r.min<r.conditions.filter(c=>c.required).length)throw Error('Невалидни показатели или минимум: '+r.name);
 }
 return rules;
}
function status(rows,n){const states=rows.map(r=>r.direction).filter(d=>d!=='unknown');const hit=d=>n.direction==='any'?['low','high'].includes(d):d===n.direction;
 if(!states.length)return {status:rows.length?'unknown':'missing',evidence:rows};
 const yes=states.filter(hit).length;if(yes&&yes!==states.length)return {status:'conflict',evidence:rows};
 return {status:yes?'match':'different',evidence:rows};}
function comparable(rows){
 const groups=new Map();
 for(const r of rows){
  if(!r.unit||!r.mat||!r.source||!Number.isFinite(A.number(r.result)))continue;
  const key=JSON.stringify([norm(r.unit).replace(/[µμ]/g,'u'),norm(r.mat),norm(r.source),norm(r.period),norm(r.transfusion),norm(r.hospital),norm(r.phase||r.dialysisPhase||r.context)]);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
 }
 const series=[];
 for(const items of groups.values()){
  const byDay=new Map();for(const r of items){if(!byDay.has(r.ts))byDay.set(r.ts,[]);byDay.get(r.ts).push(r)}
  if([...byDay.values()].some(rs=>new Set(rs.map(r=>A.number(r.result))).size>1))continue;
  const rs=[...byDay.values()].map(x=>x[0]).sort((a,b)=>a.ts-b.ts);if(rs.length>=2)series.push(rs);
 }
 return series;
}
function clinicalPairKey(r){return r.unit&&r.mat&&r.source&&Number.isFinite(A.number(r.result))?JSON.stringify([norm(r.unit).replace(/[µμ]/g,'u'),norm(r.mat),norm(r.source),norm(r.period),norm(r.hospital),norm(r.phase||r.dialysisPhase||r.context)]):null}
function uniqueValue(rows){if(!rows.length||new Set(rows.map(r=>A.number(r.result))).size!==1)return null;return rows[0]}
function dialysisSide(r){const p=norm(r.phase||r.dialysisPhase||r.context);return /^(преди диализа|преддиализна|преддиализно|pre[- ]?dialysis)$/.test(p)?'before':/^(след диализа|следдиализна|следдиализно|post[- ]?dialysis)$/.test(p)?'after':''}
function recorded(rows){const evidence=rows.filter(r=>Number.isFinite(A.number(r.result))&&r.unit);return {status:evidence.length?'match':rows.length?'unknown':'missing',evidence}}
function pairedDialysis(o,rs){
 const pairs=[];const sessions=new Set(rs.map(r=>r.dialysisId).filter(Boolean));
 for(const sid of sessions){const a=rs.filter(r=>r.dialysisId===sid&&dialysisSide(r)==='before'),b=rs.filter(r=>r.dialysisId===sid&&dialysisSide(r)==='after');
  const before=uniqueValue(a),after=uniqueValue(b);if(!before||!after||!before.unit||!before.mat||!before.source||!Number.isFinite(A.number(before.result))||!Number.isFinite(A.number(after.result)))continue;
  if(norm(before.unit)!==norm(after.unit)||norm(before.mat)!==norm(after.mat)||norm(before.source)!==norm(after.source)||before.ts>after.ts||after.ts-before.ts>DAY)continue;
  pairs.push([before,after]);
 }
 return {...o,status:pairs.length===1?'match':pairs.length>1?'conflict':'missing',evidence:pairs.length===1?pairs[0]:[],detail:pairs.length===1?'Документирана процедура: '+pairs[0][0].dialysisId:'Нужен е еднакъв идентификатор на диализната процедура и явна фаза преди/след.'};
}
function eventEvidence(n,o,rs,anchor,events){
 const candidates=events.filter(e=>e.type===n.type&&Number.isFinite(A.date(e.day))).map(e=>A.date(e.day)).filter(t=>t<anchor&&anchor-t<=n.maxDays*DAY);
 const dates=[...new Set(candidates)];if(dates.length!==1)return {...o,detail:'Нужна е еднозначна документирана дата на събитието.'};
 const t=dates[0],after=rs.filter(r=>r.ts>t&&r.ts<=anchor&&r.ts-t<=n.maxDays*DAY);
 if(n.op==='eventStatus'){
  if(!after.length)return o;const last=Math.max(...after.map(r=>r.ts)),window=after.filter(r=>r.ts===last);return {...o,...(n.direction==='recorded'?recorded(window):status(window,n))};
 }
 const before=rs.filter(r=>r.ts<t&&t-r.ts<=7*DAY),pairs=[];
 const keys=new Set(before.map(clinicalPairKey).filter(Boolean));
 for(const key of keys){const a=before.filter(r=>clinicalPairKey(r)===key),b=after.filter(r=>clinicalPairKey(r)===key);if(!a.length||!b.length)continue;
  const x=uniqueValue(a.filter(r=>r.ts===Math.max(...a.map(v=>v.ts)))),y=uniqueValue(b.filter(r=>r.ts===Math.max(...b.map(v=>v.ts))));if(x&&y)pairs.push([x,y])}
 if(pairs.length!==1)return {...o,status:pairs.length>1?'conflict':'missing'};
 const [a,b]=pairs[0],delta=A.number(b.result)-A.number(a.result),match={up:delta>0,down:delta<0,equal:delta===0}[n.direction];
 return {...o,status:match?'match':'different',evidence:[a,b],detail:'Документирано събитие '+A.iso(t)+'; '+a.day+' → '+b.day};
}
function evaluate(n,rows,anchor,events){
 let o={label:label(n),status:'missing',evidence:[]};
 if(['all','any','min'].includes(n.op)){
  const kids=n.items.map(x=>evaluate(x,rows,anchor,events)),yes=kids.filter(x=>x.status==='match').length,possible=kids.filter(x=>['missing','unknown','conflict'].includes(x.status)).length,needed=n.op==='all'?kids.length:n.op==='min'?n.count:1;
  return {...o,status:yes>=needed?'match':yes+possible>=needed?(kids.some(k=>k.status==='conflict')?'conflict':'missing'):'different',children:kids,evidence:uniq(kids.flatMap(k=>k.evidence))};
 }
 if(n.op==='event'){
  const e=events.filter(e=>e.type===n.type&&Number.isFinite(A.date(e.day))).map(e=>({...e,ts:A.date(e.day)})).filter(e=>n.relation==='after'?anchor>e.ts&&anchor-e.ts<=n.maxDays*DAY:anchor<e.ts&&e.ts-anchor<=n.maxDays*DAY).sort((a,b)=>Math.abs(a.ts-anchor)-Math.abs(b.ts-anchor))[0];
  return {...o,status:e?'match':'missing',detail:e?e.day+' · '+eventLabels[e.type]:'Няма въведено събитие в прозореца. Същата дата не установява ред.'};
 }
 const rs=rows.filter(r=>r.key===A.canonical(n.marker)&&(!n.material||norm(r.mat).includes(norm(n.material))));
 if(!rs.length)return o;
 if(n.op==='recorded')return {...o,...recorded(rs.filter(r=>r.ts===Math.max(...rs.map(v=>v.ts))))};
 if(n.op==='dialysisPair')return pairedDialysis(o,rs);
 if(n.op==='eventTrend'||n.op==='eventStatus')return eventEvidence(n,o,rs,anchor,events);
 if(n.op==='status'){const last=Math.max(...rs.map(r=>r.ts));return {...o,...status(rs.filter(r=>r.ts===last),n)}}
 // Only compare compatible measurements from the latest date where this marker exists.
 const last=Math.max(...rs.map(r=>r.ts)),series=comparable(rs).filter(x=>x.at(-1).ts===last);
 if(series.length!==1)return {...o,status:series.length>1?'conflict':'missing',detail:'Няма еднозначна поредица от сравними измервания (единица, материал, източник и записан контекст).'};
 const seq=series[0];
 if(n.op==='persistence'){
  if(seq.length<n.count)return {...o,evidence:seq,status:'missing',detail:'Недостатъчно сравними дати.'};
  const tail=seq.slice(-n.count),st=tail.map(r=>status([r],n).status);return {...o,status:st.every(x=>x==='match')?'match':st.some(x=>x==='unknown')?'unknown':'different',evidence:tail,detail:tail.map(r=>r.day+': '+r.result).join(' → ')};
 }
 const a=seq[0],b=seq.at(-1),v1=A.number(a.result),v2=A.number(b.result),delta=v2-v1,pct=v1!==0?delta/Math.abs(v1)*100:null,compare=(v,op,x)=>({'>=':v>=x,'<=':v<=x,'>':v>x,'<':v<x,'==':v===x})[op];
 const yes=n.op==='trend'?({up:delta>0,down:delta<0,equal:delta===0})[n.direction]:n.op==='delta'?compare(delta,n.operator,n.value):pct===null?null:compare(pct,n.operator,n.value);
 return {...o,status:yes===null?'unknown':yes?'match':'different',evidence:[a,b],detail:a.day+' '+a.result+' → '+b.day+' '+b.result+' '+b.unit+' · Δ '+Number(delta.toFixed(5))+(pct===null?'':' · '+pct.toFixed(1)+'%')+' (сравнение на първа и последна дата, не клиничен праг)'};
}
function scan(rows,rules,from,to,events=[],options={}){
 const start=A.date(from),end=A.date(to);
 if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)throw Error('Невалиден период.');
 const scoped=rows.map(r=>({...r,ts:A.date(r.day),key:A.canonical(r.marker),direction:A.assessment(r)})).filter(r=>r.ts>=start&&r.ts<=end).sort((a,b)=>a.ts-b.ts);
 const anchors=[...new Set(scoped.map(r=>r.ts))],results=[],partials=[];
 for(const rule of rules){
  let best=null,full=null;const matches=[];let left=0,right=0;
  for(const anchor of anchors){
   while(left<scoped.length&&scoped[left].ts<anchor-(rule.days-1)*DAY)left++;right=Math.max(left,right);while(right<scoped.length&&scoped[right].ts<=anchor)right++;let window=scoped.slice(left,right);
   // Direct required event restricts every measurement to the same side of one explicit event.
   const eventChecks=rule.required.items.filter(n=>n.op==='event');
   for(const n of eventChecks){const matches=events.filter(e=>e.type===n.type&&Number.isFinite(A.date(e.day))).map(e=>A.date(e.day)).filter(ts=>n.relation==='after'?anchor>ts&&anchor-ts<=n.maxDays*DAY:anchor<ts&&ts-anchor<=n.maxDays*DAY).sort((a,b)=>Math.abs(a-anchor)-Math.abs(b-anchor));if(matches.length)window=window.filter(r=>n.relation==='after'?r.ts>matches[0]:r.ts<matches[0]);}
   if(Array.isArray(rule.sameSampleMarkers)&&rule.sameSampleMarkers.length){
    const keys=new Set(rule.sameSampleMarkers.map(A.canonical)),groups=new Map();
    for(const r of window){if(!keys.has(r.key)||!r.mat||!r.source||!(r.sampleId||r.doc))continue;
     const key=JSON.stringify([r.ts,r.sampleId||r.doc,norm(r.mat),norm(r.source),norm(r.time)]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
    const candidates=[...groups.values()].filter(rs=>new Set(rs.map(r=>r.key)).size===keys.size);
    const valid=candidates.length===1?new Set(candidates[0]):new Set();window=window.filter(r=>!keys.has(r.key)||valid.has(r));
   }
   const required=rule.required.items.map(n=>evaluate(n,window,anchor,events)),support=rule.support.map(n=>evaluate(n,window,anchor,events)),exclusions=rule.exclusions.map(n=>evaluate(n,window,anchor,events)),conflicts=rule.conflicts.map(n=>evaluate(n,window,anchor,events));
   const matched=required.filter(x=>x.status==='match').length,sm=support.filter(x=>x.status==='match').length,all=[...required,...support],evidence=uniq(all.flatMap(x=>x.evidence));
   if(!matched&&!sm&&!evidence.length)continue;
   const blocked=exclusions.some(x=>x.status!=='different'),conflict=conflicts.some(x=>x.status==='match')||required.some(x=>x.status==='conflict');
   const entry={advanced:true,id:rule.id,rule:rule.name,from:A.iso(window[0]?.ts??anchor),to:A.iso(anchor),count:matched+sm,total:all.length,min:required.length+rule.minSupport,days:rule.days,mainCount:matched,mainTotal:required.length,supportCount:sm,supportTotal:support.length,minSupport:rule.minSupport,required,support,exclusions,conflicts,blocked,conflict,evidence,unmet:required.filter(x=>x.status!=='match').map(x=>x.label),interpretation:rule.interpretation||'',confirmation:rule.confirmation||'',note:rule.note||''};
   const score=x=>x.mainCount/x.mainTotal*1000+x.supportCount;
   if(matched===required.length&&sm>=rule.minSupport&&!blocked&&!conflict&&evidence.length&&evidence.some(r=>r.ts===anchor)){if(!full||score(entry)>=score(full))full=entry;matches.push(entry)}
   else if(!best||score(entry)>=score(best))best=entry;
  }
  if(full)results.push(...(options.allMatches?matches:[full]));else if(best&&(best.count||best.conflict||best.blocked))partials.push(best);
 }
 return {results,partials};
}
root.MCaseAdvanced={validate,scan,label,eventTypes,eventLabels};
})(typeof window==='undefined'?globalThis:window);
