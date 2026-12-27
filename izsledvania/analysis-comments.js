(function(root){
'use strict';
const A=root.MCaseAnalysis;
const sources={
 acid:['Merck Manual · Acid-base disorders','https://www.merckmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders'],
 anemia:['Merck Manual · Evaluation of Anemia','https://www.merckmanuals.com/professional/hematology/approach-to-the-patient-with-anemia/evaluation-of-anemia'],
 iron:['Merck Manual · Iron Deficiency Anemia','https://www.merckmanuals.com/professional/hematology/anemias-caused-by-deficient-erythropoiesis/iron-deficiency-anemia'],
 ckd:['KDIGO · Anemia in CKD, 2026','https://kdigo.org/wp-content/uploads/2026/04/KDIGO-2026-Anemia-in-CKD-Guideline.pdf'],
 dyspnea:['Merck Manual · Dyspnea','https://www.merckmanuals.com/professional/pulmonary-disorders/symptoms-of-pulmonary-disorders/dyspnea'],
 hypoxia:['Merck Manual · Hypoxia in Hospitalized Patients','https://www.merckmanuals.com/professional/critical-care-medicine/approach-to-the-critically-ill-patient/hypoxia-in-hospitalized-patients'],
 dimer:['MedlinePlus · D-dimer','https://medlineplus.gov/lab-tests/d-dimer-test/'],
 coag:['MedlinePlus · PT/INR','https://medlineplus.gov/lab-tests/prothrombin-time-test-and-inr-ptinr/'],
 kidney:['MedlinePlus · Urea nitrogen and kidney function','https://medlineplus.gov/lab-tests/bun-blood-urea-nitrogen/'],
 electrolytes:['MedlinePlus · Electrolyte panel','https://medlineplus.gov/lab-tests/electrolyte-panel/'],
 inflammation:['MedlinePlus · CRP','https://medlineplus.gov/lab-tests/c-reactive-protein-crp-test/'],
 cardiac:['MedlinePlus · BNP / NT-proBNP','https://medlineplus.gov/lab-tests/natriuretic-peptide-tests-bnp-nt-probnp/'],
 albumin:['MedlinePlus · Albumin','https://medlineplus.gov/lab-tests/albumin-blood-test/'],
 liver:['MedlinePlus · Liver function tests','https://medlineplus.gov/lab-tests/liver-function-tests/'],
 tumor:['NCI · Soft Tissue Sarcoma','https://www.cancer.gov/types/soft-tissue-sarcoma/patient/adult-soft-tissue-treatment-pdq']
};
const signature=cs=>JSON.stringify((cs||[]).map(c=>[A.canonical(c.marker),c.direction]).sort((a,b)=>a[0].localeCompare(b[0])));
const defaults=new Map(A.defaults().map(r=>[r.id,r]));
function comment(r){
 const pairs=new Map();
 for(const e of r.evidence||[]){
  const k=A.canonical(e.marker);if(!pairs.has(k))pairs.set(k,new Set());pairs.get(k).add(e.direction);
 }
 const has=(m,d)=>pairs.get(A.canonical(m))?.has(d), any=(m)=>pairs.has(A.canonical(m));
 const both=(...ms)=>ms.every(m=>has(m,'low'));
 const result=[];
 const lows=[],highs=[];
 for(const [k,directions] of pairs){if(directions.has('low'))lows.push(k);if(directions.has('high'))highs.push(k)}
 if(lows.length)result.push('Под референтната граница: '+lows.join(', ')+'.');
 if(highs.length)result.push('Над референтната граница: '+highs.join(', ')+'.');
 if(r.evidence?.some(e=>e.direction==='normal'))result.push('В референтни граници: '+[...pairs].filter(([k,v])=>v.has('normal')).map(([k])=>k).join(', ')+'.');
 if(r.evidence?.some(e=>e.direction==='positive'))result.push('Положителен резултат: '+[...pairs].filter(([k,v])=>v.has('positive')).map(([k])=>k).join(', ')+'.');
 if(r.interpretation)return {text:[...result,r.interpretation].join(' '),sources:sources[r.source]?[sources[r.source]]:[]};
 const base=defaults.get(r.id);
 if(!base||!Array.isArray(r.conditions)||signature(base.conditions)!==signature(r.conditions))return {text:result.join(' '),sources:[]};
 let extra=[], refs=[];
 const put=(text)=>extra.push(text);
 switch(r.id){
 case 'R1':
  if(has('SpO₂','low')||has('pO₂','low'))put('Ниската сатурация или кислородно налягане насочват към нарушение на оксигенацията.');
  if(any('pCO₂')||any('HCO₃'))put('Отклоненията в кръвните газове и бикарбоната изискват съпоставка с pH и клиничното състояние.');
  if(has('Hb','low'))put('Ниският хемоглобин може да допринася за задух чрез намалена кислородопренасяща способност.');
  put('Комбинацията не установява причината за дихателното нарушение.');refs=['dyspnea','hypoxia','anemia'];break;
 case 'R2':
  if(has('Hb','low'))put('Анемията може да допринася за задуха.');
  if(has('NT-proBNP','high')||has('BNP','high'))put('Натриуретичните пептиди се тълкуват заедно със сърдечната и бъбречната функция.');
  if(has('CRP','high'))put('Повишеният CRP отразява възпаление, но не определя източника му.');
  if(has('D-димер','high'))put('Повишеният D-димер сам по себе си не доказва емболия.');
  put('При задух причината се установява от клиничната оценка и подходящите изследвания.');refs=['dyspnea','cardiac','dimer'];break;
 case 'R3':
  if(has('Албумин','low')||has('Общ белтък','low'))put('Ниският албумин може да съпътства задръжката на течности; белтъчният статус се оценява в контекст.');
  if(has('D-димер','high'))put('D-димерът е неспецифичен и не потвърждава венозна тромбоза.');
  if(has('CRP','high'))put('Налице е неспецифичен възпалителен сигнал.');
  put('При едностранен оток причината се уточнява клинично и с подходящо образно изследване.');refs=['albumin','dimer','hypoxia'];break;
 case 'R4':
  if(has('D-димер','high'))put('Повишеният D-димер отразява разграждане на фибрин, но не доказва локализация или наличие на тромбоза.');
  if(any('INR')||any('PT')||any('aPTT'))put('Времето на съсирване се тълкува според метода и приложените антикоагуланти.');
  put('Лабораторните отклонения не определят автоматично риск от кървене или тромбоза.');refs=['dimer','coag'];break;
 case 'R5':
 case 'R6':
  if(has('Креатинин','high')&&has('Урея','high'))put('Повишени креатинин и урея могат да отразяват намалена бъбречна очистваща функция.');
  if(any('Калий')||any('Фосфор')||any('HCO₃'))put('Електролитните и метаболитните отклонения се оценяват спрямо диализните процедури.');
  put('При хемодиализа е важно дали пробата е преди или след процедурата; само тези резултати не определят ефективността на диализата или бъбречното възстановяване.');refs=['kidney','electrolytes'];break;
 case 'R7':
  put('Отклоненията в електролитите могат да засягат водния баланс, нервно-мускулната функция и сърдечния ритъм. Посоката и конкретните стойности имат значение; броят на съвпаденията не определя спешност.');refs=['electrolytes'];break;
 case 'R8':
  if(has('CRP','high'))put('Повишеният CRP е показател за възпалителна реакция.');
  if(has('WBC','high')||has('NEU#','high'))put('Повишените левкоцити или неутрофили могат да съпътстват възпаление или инфекция.');
  put('Показателите не установяват сами по себе си източника на възпалението.');refs=['inflammation'];break;
 case 'R9':
  if(has('NT-proBNP','high')||has('BNP','high'))put('Повишените натриуретични пептиди могат да насочат към сърдечно натоварване.');
  if(has('Тропонин','high'))put('Повишеният тропонин се оценява в динамика и с клинични данни и ЕКГ.');
  put('При бъбречна недостатъчност интерпретацията изисква особено внимание; комбинацията не потвърждава конкретна сърдечна диагноза.');refs=['cardiac','dyspnea'];break;
 case 'R10':
  if(both('Hb','RBC','HCT'))put('Комбинацията от нисък хемоглобин, нисък хематокрит и нисък брой еритроцити е характерна за анемия.');
  else if(has('Hb','low'))put('Ниският хемоглобин е съвместим с анемия, но останалите показатели не определят самостоятелно причината.');
  else put('Съвпадат отклонения в еритроцитните показатели, но без покрито условие за нисък Hb тази справка не потвърждава анемия.');
  if(has('RDW','high'))put('Повишеният RDW-CV показва различия в размерите на еритроцитите. Среща се при железен дефицит и други състояния; не доказва самостоятелно железен дефицит.');
  if(any('MCV'))put('Отклонението в MCV характеризира средния размер на еритроцитите.');
  put('Причината се уточнява чрез съпоставка с железния статус, ретикулоцитите и клиничния контекст.');refs=['anemia','iron','ckd'];break;
 case 'R11':
 case 'R12':
  if(has('Желязо','low')&&has('TSAT','low'))put('Ниското желязо и ниската трансферинова сатурация насочват към ограничена наличност на желязо за кръвотворенето.');
  else if(has('Желязо','low'))put('Ниското серумно желязо изисква оценка заедно с TSAT и феритина.');
  if(has('Феритин','high')&&has('CRP','high'))put('Високият феритин при възпаление може да не отразява точно достъпното за кръвотворене желязо.');
  if(has('Феритин','low'))put('Ниският феритин е съвместим с намалени железни запаси.');
  put('Само тази комбинация не определя механизма на анемията или необходимостта от лечение с желязо.');refs=['ckd','iron'];break;
 case 'R13':
  if(has('LDH','high')&&has('Хаптоглобин','low'))put('Повишеният LDH заедно с нисък хаптоглобин подкрепят оценка за хемолиза.');
  if(has('Индиректен билирубин','high'))put('Индиректният билирубин може да се повиши при разграждане на еритроцитите, но има и други причини.');
  put('Хемолиза не се доказва само от броя отклонения; от значение са ретикулоцитите, билирубинът, хаптоглобинът, кръвната натривка и клиничният контекст.');refs=['anemia'];break;
 case 'R14':
  if(has('Hb','low')&&has('Ретикулоцити','low'))put('Ниският Hb заедно с ниски ретикулоцити може да насочи към недостатъчен отговор на кръвотворенето.');
  if(has('WBC','low')||has('PLT','low'))put('Отклоненията в други кръвни клетъчни линии също изискват съпоставка.');
  put('Костномозъчна недостатъчност не може да се потвърди само с тази комбинация.');refs=['anemia','ckd'];break;
 case 'R15':
  if(has('MCV','high'))put('Повишеният MCV характеризира увеличен среден размер на еритроцитите.');
  if(has('Витамин B12','low')||has('Фолиева киселина','low'))put('Ниските витаминни показатели могат да участват в причината за анемията.');
  put('Тези данни се тълкуват с кръвната картина и останалите показатели за причината за анемия.');refs=['anemia','ckd'];break;
 case 'R16':
  if(has('CRP','high'))put('Повишеният CRP насочва към възпалителна реакция.');
  if(has('SpO₂','low'))put('Ниската сатурация показва нарушение в оксигенацията.');
  put('Лабораторните отклонения не доказват пневмония или конкретен причинител; диагнозата се оценява с клинични и образни данни.');refs=['inflammation','hypoxia'];break;
 case 'R17':
  put('Съвпадащите биохимични показатели са неспецифични и могат да се променят при различни процеси. Те не доказват туморна активност, прогресия или отговор на лечение. Водещи са образните изследвания и онкологичната оценка.');refs=['tumor','inflammation','liver'];break;
 case 'R18':
  if(has('Hb','low'))put('Ниският хемоглобин насочва към анемия.');
  if(has('Албумин','low'))put('Ниският албумин може да съпътства системно заболяване.');
  if(has('CRP','high'))put('Повишеният CRP показва възпалителна реакция.');
  put('Комбинацията е неспецифична и не доказва туморна прогресия.');refs=['anemia','albumin','inflammation'];break;
 case 'R19':
  if(has('Албумин','low'))put('Ниският албумин може да допринася за излизане на течности от съдовете към тъканите, но има различни възможни причини.');
  if(has('CRP','high'))put('Повишеният CRP съпътства възпаление.');
  put('Комбинацията сама по себе си не определя причината за отока или белтъчния дефицит.');refs=['albumin','inflammation'];break;
 case 'R20':
  put('Чернодробните ензими и билирубинът се оценяват според конкретния модел на отклоненията, лекарствата и клиничното състояние. Комбинацията не доказва конкретно чернодробно заболяване.');refs=['liver'];break;
 }
 return {text:[...result,...extra].join(' '),sources:refs.map(k=>sources[k])};
}
root.MCaseAnalysisComment=comment;
})(typeof window==='undefined'?globalThis:window);
