'use strict';
// Synthetic fixtures only. Run: node izsledvania/tests/analysis-workflow.test.js
const assert=require('node:assert/strict'),path=require('node:path');
for(const n of ['engine','grouped','advanced','workflow'])require(path.join(__dirname,'..','analysis-'+n+'.js'));
const A=global.MCaseAnalysis,G=global.MCaseGrouped,X=global.MCaseAdvanced,W=global.MCaseWorkflow;
const rules=require('../analysis-rules.json').rules;
let tests=0;function test(name,fn){fn();tests++;console.log('PASS',name)}
const row=(day,marker,result,min,max,unit='g/L',extra={})=>({day,marker,result:String(result),min:String(min),max:String(max),unit,doc:'D-'+day,source:'Тестова лаборатория',mat:'Кръв',...extra});
const r={id:'T1',name:'Тестова комбинация',enabled:true,days:1,min:2,conditions:[{marker:'Hb',direction:'low',required:true},{marker:'CRP',direction:'high',required:true},{marker:'PLT',direction:'low'}]};
const base=[
 row('01.12.2026','HGB',90,120,160),row('01.12.2026','CRP',15,0,5,'mg/L'),row('01.12.2026','PLT',80,150,400,'10^9/L'),
 row('02.12.2026','Hb',91,120,160),row('02.12.2026','CRP',16,0,5,'mg/L'),row('02.12.2026','PLT',81,150,400,'10*9/L'),
 row('05.12.2026','Hb',92,120,160),row('05.12.2026','CRP',17,0,5,'mg/L'),
];
test('All 100 rules validate, IDs unique and versions deterministic',()=>{assert.equal(X.validate(rules).length,100);const v=W.versionRules(rules);assert.equal(new Set(v.map(x=>x.id)).size,100);assert.deepEqual(v,W.versionRules(v));assert.notEqual(W.version({...v[0],days:v[0].days+1}),v[0].version)});
test('All 100 rules include four supplied reference fields',()=>{for(const r of rules)for(const k of ['breakdown','explanation','causes','relatedMarkers'])assert.ok((Array.isArray(r.reference?.[k])?r.reference[k].length>0&&r.reference[k].every(x=>typeof x==='string'&&x.trim()):typeof r.reference?.[k]==='string'&&r.reference[k].trim()),r.id+' '+k)});
test('Other sheets preserve specimen identity and qualitative findings',()=>{
 require('../analysis-other.js');const O=global.MCaseOther;
 const grid=[['Дата','Материал','Вид','Показател','Резултат','Единица','MIN','MAX','№ НЗИС','Източник'],
 ['23.11.2026','Имунохематология','Кръв','Директен тест на Coombs','Положителен','','','','TEST1','Тест'],
 ['23.11.2026','Имунохематология','Кръв','Алоеритроантитела - Ензимен тест','Положителен','','','','TEST1','Тест'],
 ['23.11.2026','Урина','Урина','Креатинин','0,9','mmol/L','','','TEST2','Тест'],
 ['23.11.2026','Урина','Урина','pH','6,5','pH','','','TEST2','Тест'],
 ['23.11.2026','Газове на смесена венозна кръв','Смесена венозна кръв','Газове на смесена венозна кръв','37','mmHg','','','TEST3','Тест'],
 ['23.11.2026','Артериални кръвни газове','Артериална кръв','Артериални кръвни газове','','mmHg','','','TEST4','Тест'],
 ['23.11.2026','Биохимия','Кръв','Натриуретичен пептид (BNP)','60','','','','TEST5','Тест']];
 const x=O.importOthers([['Други',grid],['ДРУГИ',grid]]);assert.equal(x.rows.length,5);assert.equal(x.skipped,2);
 assert.equal(A.assessment(x.rows[0]),'positive');assert.equal(G.assessment(x.rows[1]),'positive');
 assert.notEqual(A.canonical(x.rows[2].marker),'Креатинин');assert.notEqual(A.canonical(x.rows[3].marker),'pH');
 assert.equal(A.canonical(x.rows[4].marker),'BNP');assert.equal(A.assessment(x.rows[4]),'unknown');
 assert.equal(x.rows[0].doc,'TEST1');assert.equal(x.rows[0].mat,'Кръв');
 const trial=[...x.rows,row('23.11.2026','Hb',90,120,160)];const match=A.run(trial,[rules.find(r=>r.id==='R39')],'2026-11-23','2026-11-23');assert.equal(match.results.length,1);
 const group=G.run(trial,[rules.find(r=>r.id==='G47')],'2026-11-23','2026-11-23',{includeEvaluations:true});assert.equal(group.results.length,1);
});
test('14 complex rules have at least six distinct markers',()=>{
 const complex=rules.filter(r=>/^C\d{2}$/.test(r.id));assert.equal(complex.length,14);
 for(const r of complex){const markers=new Set();const visit=n=>{if(n.marker)markers.add(A.canonical(n.marker));for(const t of n.items||[])visit(t)};[r.required,...r.support].forEach(visit);assert.ok(markers.size>=6,r.id+' '+markers.size)}
});
test('C11 pairs six measured markers only within one documented dialysis procedure',()=>{
 const rule=rules.find(r=>r.id==='C11'),markers=['Урея','Креатинин','Калий','Натрий','Фосфор','Калций'];
 const make=(phase,id,value)=>markers.map(m=>row('01.12.2026',m,value,1,30,'mmol/L',{phase,dialysisId:id}));
 const before=make('преди диализа','TEST-HD',20),after=make('след диализа','TEST-HD',10);
 const scan=rs=>W.scanPhases(rs,[rule],'2026-12-01','2026-12-02',[]).results;
 assert.equal(scan([...before,...after]).length,1);assert.equal(scan([...before,...make('след диализа','OTHER',10)]).length,0);assert.equal(scan([...before,...after].map(({dialysisId,...r})=>r)).length,0);
});
test('C14 requires a unique transfusion event and comparable Hb on both sides',()=>{
 const rule=rules.find(r=>r.id==='C14'),day='03.12.2026',pre='01.12.2026';
 const rs=[row(pre,'Hb',100,120,160),row(day,'Hb',80,120,160),row(day,'Директен Coombs','Положителен','','',''),row(day,'LDH',20,0,10,'U/L'),row(day,'Индиректен билирубин',20,0,10,'umol/L'),row(day,'Хаптоглобин',1,2,4,'g/L'),row(day,'Алоантитела – ензимен тест','Положителен','','','')];
 const scan=(r,e)=>W.scanPhases(r,[rule],'2026-12-01','2026-12-03',e).results;
 const e=[{type:'transfusion',day:'02.12.2026'}];
 assert.equal(scan(rs,e).length,1);assert.equal(scan(rs,[]).length,0);assert.equal(scan(rs.filter(x=>x.day!==pre),e).length,0);assert.equal(scan(rs,[{type:'transfusion',day:pre}]).length,0);
});
test('C13 requires core blood-gas values from one unambiguous documented sample',()=>{
 const rule=rules.find(r=>r.id==='C13'),day='01.12.2026',rs=[
 row(day,'pH',7.2,7.35,7.45,'pH',{mat:'Артериална кръв'}),row(day,'HCO₃',18,22,26,'mmol/L',{mat:'Артериална кръв'}),row(day,'pCO₂',38,35,45,'mmHg',{mat:'Артериална кръв'}),
 row(day,'Лактат',3,0,2,'mmol/L'),row(day,'Натрий',140,135,145,'mmol/L'),row(day,'Хлориди',100,95,105,'mmol/L')];
 const scan=r=>W.scanPhases(r,[rule],'2026-12-01','2026-12-01',[]).results;
 assert.equal(scan(rs).length,1);assert.equal(scan(rs.map(r=>r.marker==='pCO₂'?{...r,doc:'DIFFERENT'}:r)).length,0);
});
test('Dates and decimal display',()=>{assert.equal(W.displayDate('2026-12-01'),'01.12.2026');assert.equal(W.displayNumber('0.00'),'0,00');assert.equal(W.displayNumber(0),'0');assert.equal(W.displayNumber('положителен'),'положителен')});
test('Equivalent count notation, no conversion of unrelated units',()=>{for(const u of ['10*9/L','10^9/L','10⁹/L','x10^9/l','×10^9/L'])assert.equal(W.unit(u),'10*9/L');assert.equal(W.unit('mg/dL'),'mg/dL');assert.equal(W.unit('%'),'%')});
test('Documented identical aliases deduplicated; differing reference/context retained',()=>{const x=base[0];let out=W.normalizeRows([x,{...x,marker:'Hb'},{...x,result:'91'},{...x,phase:'преди диализа'},{...x,phase:'след диализа'},{...x,max:'170'}, {...x,doc:''},{...x,doc:''}]);assert.equal(out.duplicates,1);assert.equal(out.rows.length,7)});
test('Filter respects explicit contexts and missing values',()=>{const rs=[{...base[0],phase:'преди диализа'},{...base[0],phase:'след диализа'},{...base[0]}];assert.equal(W.filterRows(rs,{phase:'преди диализа'}).length,1);assert.equal(W.filterRows(rs,{phase:'__missing__'}).length,1);assert.deepEqual(W.options(rs,'phase'),['преди диализа','след диализа'])});
const rule=W.versionRules([r])[0]; const raw=A.run(W.normalizeRows(base).rows,[rule],'2026-12-01','2026-12-07'); const run={...raw,results:raw.results.map(x=>W.result(x,rule)),partials:raw.partials.map(x=>W.result(x,rule))};
test('100% requires all conditions, not just the minimum',()=>{assert.equal(run.results.length,3);assert.equal(run.results.filter(W.exact).length,2);assert.equal(W.percent({count:2,total:3}),67);assert.equal(W.percent({count:999,total:1000}),99)});
test('Adjacent matched windows grouped; gap stays separate',()=>{const e=W.select(run,'full',true,false);assert.equal(e.length,2);assert.equal(e.find(x=>x.from==='2026-12-01').windowCount,2);const exact=W.select(run,'100',true,false);assert.equal(exact.length,1);assert.equal(exact[0].evidence.length,6);assert.equal(W.select(run,'full',false,false).length,3);assert.equal(W.select(run,'full',true,true)[0].to,'2026-12-05')});
test('Different explicit contexts never grouped in the same episode',()=>{const a=run.results[0],b={...a,context:{phase:['след диализа']}};assert.equal(W.episodeGroup([a,b]).length,2)});
test('Missing records and contrary directions are not counted as matches',()=>{const m=A.run([base[0]], [rule],'2026-12-01','2026-12-01');assert.equal(m.results.length,0);assert.equal(m.partials.length,1);assert(W.gaps(m.partials[0]).missing.includes('CRP'));assert(W.availability([base[0]],[rule],'2026-12-01','2026-12-07')[0].missing.includes('CRP'))});
test('Advanced allMatches preserves older best-only behaviour',()=>{const rule={id:'T2',name:'Тестова многофакторна',kind:'advanced',days:1,enabled:true,required:{op:'all',items:[{op:'status',marker:'Hb',direction:'low'},{op:'status',marker:'CRP',direction:'high'}]},support:[],minSupport:0,exclusions:[],conflicts:[]};assert.equal(X.scan(base,[rule],'2026-12-01','2026-12-07').results.length,1);assert.equal(X.scan(base,[rule],'2026-12-01','2026-12-07',[],{allMatches:true}).results.length,3)});
test('Grouped rule does not pool explicit phases',()=>{const g={...r,kind:'grouped',requiredGroups:[['Hb'],['CRP']]};const different=[{...base[0],phase:'преди диализа'},{...base[1],phase:'след диализа'}];assert.equal(G.run(different,[g],'2026-12-01','2026-12-01').results.length,0);assert.equal(G.run(different.map(x=>({...x,phase:'преди диализа'})),[g],'2026-12-01','2026-12-01').results.length,1)});
test('Dynamic comparison uses equal phase, specimen, source and unit, excludes ambiguous date',()=>{const a=base[0],b=base[3];assert.equal(W.dynamics([a,b]).length,1);assert.equal(W.dynamics([a,{...b,phase:'след диализа'}]).length,0);assert.equal(W.dynamics([a,{...b,mat:'Артериална кръв'}]).length,0);assert.equal(W.dynamics([a,b,{...b,result:'100'}]).length,0)});
test('All rule families scan synthetic records without error',()=>{const rs=W.normalizeRows(base).rows;const legacy=rules.filter(x=>!x.kind);const advanced=rules.filter(x=>x.kind==='advanced');const grouped=rules.filter(x=>x.kind==='grouped');A.run(rs,legacy,'2026-12-01','2026-12-07');X.scan(rs,advanced,'2026-12-01','2026-12-07',[],{allMatches:true});assert.equal(G.run(rs,grouped,'2026-12-01','2026-12-07').ruleErrors.length,0)});
test('All legacy and advanced scanners isolate explicit phase and unknown phase',()=>{const adv={id:'T3',name:'Тест фази',kind:'advanced',days:1,enabled:true,required:{op:'all',items:[{op:'status',marker:'Hb',direction:'low'},{op:'status',marker:'CRP',direction:'high'}]},support:[],minSupport:0,exclusions:[],conflicts:[]};const rs=[{...base[0],phase:'преди диализа'},{...base[1],phase:'след диализа'}];assert.equal(W.scanPhases(rs,[r,adv],'2026-12-01','2026-12-01',[]).results.length,0);assert.equal(W.scanPhases(rs.map(x=>({...x,phase:'преди диализа'})),[r,adv],'2026-12-01','2026-12-01',[]).results.length,2)});
test('Rule display combines overlapping and separate windows, with latest shortest first and no evidence pooling',()=>{
 const first=run.results[0], a={...first,from:'2026-12-18',to:'2026-12-28',count:3,total:3},b={...a,from:'2026-12-26',count:2}, c={...a,from:'2026-12-01',to:'2026-12-02',context:{phase:['other']}},d={...a,id:'other'};
 const g=W.groupByRule([a,b,c,d].map(r=>({windows:[r]})));
 assert.equal(g.length,2);assert.equal(g[0].windowCount,3);assert.equal(g[0].from,'2026-12-01');assert.equal(g[0].latest,b);assert.deepEqual(g[0].windows,[b,a,c]);assert.equal(g[0].latest.count,2);assert.equal(g[0].windows[0].evidence,b.evidence);
 assert.equal(W.groupByRule([{windows:[a,{...a,ruleVersion:'different'}]}]).length,2);
});
console.log(tests+' tests passed.');
