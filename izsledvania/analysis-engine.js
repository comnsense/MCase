(function(root){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const aliases={
'Hb':'Hb;HGB;Хемоглобин;Хемоглобин (HGB);Хемоглобин (Hb)','RBC':'RBC;Еритроцити;Еритроцити (RBC)','HCT':'HCT;Хематокрит;Хематокрит (HCT)','MCV':'MCV;Среден обем на еритроцитите','RDW':'RDW;RDW-CV;Ширина на разпределение на еритроцитите','Ретикулоцити':'Ретикулоцити;RET;RET#;Reticulocytes','CRP':'CRP;С-реактивен протеин;C-реактивен протеин;C Reactive Protein;С-реактивен протеин (CRP)','WBC':'WBC;Левкоцити;Левкоцити (WBC)','NEU#':'NEU#;Neut#;NEUT abs;Неутрофили #;Неутрофили (абсолютен брой)','LYM#':'LYM#;Lymph#;Лимфоцити #;Лимфоцити (абсолютен брой)','PLT':'PLT;Тромбоцити;Тромбоцити (PLT)','D-димер':'D-димер;Д-димер;D-dimer;D Dimer;Д димер','LDH':'LDH;ЛДХ;Лактатдехидрогеназа','ALP':'ALP;Алкална фосфатаза;Алкална фосфатаза (ALP)','NT-proBNP':'NT-proBNP;NT proBNP;NT-pro-BNP','BNP':'BNP;В-тип натриуретичен пептид','Тропонин':'Тропонин;Тропонин I;Тропонин T;Troponin I;Troponin T;hs-TnI;hs-TnT','Желязо':'Желязо;Серумно желязо;Fe;Iron','Феритин':'Феритин;Ferritin','TIBC':'TIBC;ЖСК;Общ желязосвързващ капацитет;Тотален желязосвързващ капацитет','TSAT':'TSAT;Трансферинова сатурация;Насищане на трансферина','Креатинин':'Креатинин;Creatinine;Creat','Урея':'Урея;Urea','Калий':'Калий;K;Potassium','Натрий':'Натрий;Na;Sodium','Фосфор':'Фосфор;Фосфат;Phosphate;P','Калций':'Калций;Ca;Calcium','Магнезий':'Магнезий;Mg;Magnesium','Албумин':'Албумин;Albumin;ALB','Общ белтък':'Общ белтък;Общ протеин;Total protein','Фибриноген':'Фибриноген;Fibrinogen','aPTT':'aPTT;APTT;Активирано парциално тромбопластиново време','INR':'INR;МНО','PT':'PT;Протромбиново време','Прокалцитонин':'Прокалцитонин;Procalcitonin;PCT (прокалцитонин)','Хаптоглобин':'Хаптоглобин;Haptoglobin','Индиректен билирубин':'Индиректен билирубин;Неконюгиран билирубин;Indirect bilirubin','SpO₂':'SpO₂;SpO2;Сатурация','pO₂':'pO₂;pO2;Парциално налягане на кислорода','pCO₂':'pCO₂;pCO2','HCO₃':'HCO₃;HCO3;Бикарбонат','СУЕ':'СУЕ;ESR','Витамин B12':'Витамин B12;B12;Кобаламин','Фолиева киселина':'Фолиева киселина;Folate','ASAT':'ASAT;AST;АСАТ','ALAT':'ALAT;ALT;АЛАТ','GGT':'GGT;ГГТ','Билирубин':'Билирубин;Общ билирубин;Total bilirubin'};
const specs=[
['Дихателни отклонения','SpO₂:low|pO₂:low|pCO₂:any|Hb:low|HCO₃:any'],
['Задух – съпътстващи показатели','Hb:low|NT-proBNP:high|BNP:high|CRP:high|D-димер:high'],
['Оток на крайник – съпътстващи показатели','D-димер:high|CRP:high|Албумин:low|Общ белтък:low'],
['Коагулационни отклонения','D-димер:high|Фибриноген:any|INR:any|PT:any|aPTT:any|PLT:any'],
['Диализно лечение – лабораторна динамика','Креатинин:high|Урея:high|Калий:any|Фосфор:any|HCO₃:any'],
['Бъбречна функция','Креатинин:high|Урея:high'],
['Електролитни отклонения','Калий:any|Натрий:any|Калций:any|Магнезий:any|Фосфор:any'],
['Възпалителни показатели','CRP:high|WBC:high|NEU#:high|СУЕ:high|Фибриноген:high'],
['Сърдечни показатели','NT-proBNP:high|BNP:high|Тропонин:high'],
['Анемия – кръвна картина','Hb:low|RBC:low|HCT:low|MCV:any|RDW:high'],
['Железен обмен','Желязо:low|TSAT:low|Феритин:any|TIBC:any'],
['Железен обмен при възпаление','Желязо:low|TSAT:low|Феритин:high|TIBC:low|CRP:high'],
['Възможни хемолитични отклонения','LDH:high|Хаптоглобин:low|Индиректен билирубин:high|Ретикулоцити:high|Hb:low'],
['Костномозъчна активност – съпътстващи показатели','Hb:low|Ретикулоцити:low|WBC:low|PLT:low'],
['Витаминен статус и анемия','Hb:low|MCV:high|Витамин B12:low|Фолиева киселина:low'],
['Инфекция / пневмония – съпътстващи показатели','CRP:high|WBC:high|NEU#:high|Прокалцитонин:high|SpO₂:low'],
['Онкологично проследяване – неспецифични показатели','LDH:high|ALP:high|CRP:high|Феритин:high'],
['Системно отражение – неспецифични показатели','Hb:low|Албумин:low|CRP:high|PLT:any'],
['Белтъчен статус и отоци','Албумин:low|Общ белтък:low|CRP:high'],
['Чернодробни показатели','ASAT:high|ALAT:high|GGT:high|ALP:high|Билирубин:high']
];
const defaults=()=>specs.map(([name,s],i)=>({id:'R'+(i+1),name,min:2,days:1,enabled:true,note:'',conditions:s.split('|').map(x=>{const [marker,direction]=x.split(':');return {marker,direction}})}));
const canonical=s=>{const n=normalize(s);return Object.keys(aliases).find(k=>aliases[k].split(';').some(a=>normalize(a)===n))||n};
const number=s=>/^[-+]?\d+(?:[.,]\d+)?$/.test(String(s??'').trim())?Number(String(s).replace(',','.')):NaN;
function date(s){const m=String(s??'').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/),i=String(s??'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m&&!i)return NaN;const [y,mo,d]=m?[+m[3],+m[2],+m[1]]:[+i[1],+i[2],+i[3]];const ms=Date.UTC(y,mo-1,d);return new Date(ms).toISOString().slice(0,10)===`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`?ms:NaN}
const iso=ms=>new Date(ms).toISOString().slice(0,10);
function assessment(r){
 const v=number(r.result),lo=number(r.min),hi=number(r.max);
 if(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>hi)return 'unknown';
 if(Number.isFinite(v)){
  if(Number.isFinite(lo)&&v<lo)return 'low';
  if(Number.isFinite(hi)&&v>hi)return 'high';
  if(Number.isFinite(lo)&&Number.isFinite(hi))return 'normal';
 }
 return 'unknown';
}
function run(rows,rules,from,to){
 const start=date(from),end=date(to);if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)throw Error('Невалиден период.');
 const scoped=rows.map(r=>({...r,ts:date(r.day),key:canonical(r.marker),direction:assessment(r)})).filter(r=>r.ts>=start&&r.ts<=end).sort((a,b)=>a.ts-b.ts);
 const results=[], coverage=[];
 for(const rule of rules.filter(r=>r.enabled)){
  const conditions=new Map(rule.conditions.map(c=>[canonical(c.marker),c.direction]));
  const relevant=scoped.filter(r=>conditions.has(r.key));
  const usable=new Set(relevant.filter(r=>r.direction!=='unknown').map(r=>r.key));
  coverage.push({name:rule.name,available:usable.size,total:conditions.size,unknown:relevant.filter(r=>r.direction==='unknown').length});
  const abnormal=relevant.filter(r=>['low','high'].includes(r.direction)&&(conditions.get(r.key)==='any'||conditions.get(r.key)===r.direction));
  const dates=[...new Set(abnormal.map(r=>r.ts))], seen=new Set();
  for(const anchor of dates){
   const evidence=abnormal.filter(r=>r.ts>=anchor&&r.ts<=anchor+(rule.days-1)*86400000);
   const count=new Set(evidence.map(r=>r.key)).size;
   if(count<rule.min)continue;
   const signature=evidence.map(r=>r._pos??[r.day,r.marker,r.result,r.unit,r.doc].join('|')).join(';');
   if(seen.has(signature))continue;seen.add(signature);
   results.push({rule:rule.name,id:rule.id,from:iso(anchor),to:iso(evidence.at(-1).ts),count,total:conditions.size,min:rule.min,days:rule.days,note:rule.note||'',conditions:rule.conditions.map(c=>({...c})),evidence,missing:[...conditions.keys()].filter(k=>!usable.has(k))});
  }
 }
 return {from,to,total:scoped.length,undated:rows.filter(r=>!Number.isFinite(date(r.day))).length,results:results.sort((a,b)=>b.from.localeCompare(a.from)||a.rule.localeCompare(b.rule,'bg')),coverage};
}
root.MCaseAnalysis={defaults,canonical,aliases,date,iso,assessment,run,number};
})(typeof window==='undefined'?globalThis:window);
