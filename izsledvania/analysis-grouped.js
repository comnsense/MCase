/*
 * MCaseAnalysis v2 — standalone browser/Node module.
 * Input: {day, marker, result, unit, min, max, doc, material?, source?, phase?, sampleId?}
 * Existing API: defaults, canonical, aliases, date, iso, assessment, run, number.
 * Rules are descriptive, NOT validated medical diagnostic or treatment algorithms.
 * "Matched" means only that the defined observations occurred in the selected window.
 * Clinical orientation: KDIGO 2026 anemia guideline; ARUP hemolytic anemia workup;
 * ASH VTE diagnosis guideline (a positive D-dimer alone cannot establish VTE).
 * No rules establish a disease probability, confirm a diagnosis, or recommend treatment.
 */
(function(root){
'use strict';
const DAY=86400000;
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ').replace(/[‐‑‒–—−]/g,'-');
const aliases={
 Hb:'Hb;HGB;Хемоглобин;Хемоглобин (HGB);Хемоглобин (Hb)',
 RBC:'RBC;Еритроцити;Еритроцити (RBC)',
 HCT:'HCT;Хематокрит;Хематокрит (HCT)',
 MCV:'MCV;Среден обем на еритроцитите;MCV (среден обем на еритроцитите)',
 MCH:'MCH;Средно съдържание на хемоглобин в еритроцит',
 MCHC:'MCHC;Средна концентрация на хемоглобин в еритроцитите',
 RDW:'RDW;RDW-CV;Ширина на разпределение на еритроцитите',
 'Ретикулоцити':'Ретикулоцити;RET;RET#;Reticulocytes;Ретикулоцити #',
 'Ретикулоцити %':'RET%;Ретикулоцити %;Reticulocytes %',
 'Ret-He':'Ret-He;RET-He;CHr',
 CRP:'CRP;С-реактивен протеин;C-реактивен протеин;C Reactive Protein;С-реактивен протеин (CRP)',
 WBC:'WBC;Левкоцити;Левкоцити (WBC)',
 'NEU#':'NEU#;Neut#;NEUT abs;Неутрофили #;Неутрофили (абсолютен брой)',
 'LYM#':'LYM#;Lymph#;Лимфоцити #;Лимфоцити (абсолютен брой)',
 'MONO#':'MONO#;Mon#;Моноцити #;Моноцити (абсолютен брой)',
 PLT:'PLT;Тромбоцити;Тромбоцити (PLT)',
 'D-димер':'D-димер;Д-димер;D-dimer;D Dimer;Д димер',
 LDH:'LDH;ЛДХ;Лактатдехидрогеназа',
 ALP:'ALP;Алкална фосфатаза;Алкална фосфатаза (ALP)',
 'NT-proBNP':'NT-proBNP;NT proBNP;NT-pro-BNP',
 BNP:'BNP;В-тип натриуретичен пептид',
 'Тропонин':'Тропонин;Тропонин I;Тропонин T;Troponin I;Troponin T;hs-TnI;hs-TnT',
 'Желязо':'Желязо;Серумно желязо;Fe;Iron',
 'Феритин':'Феритин;Ferritin',
 TIBC:'TIBC;ЖСК;Общ желязосвързващ капацитет;Тотален желязосвързващ капацитет',
 UIBC:'UIBC;Ненаситен желязосвързващ капацитет',
 'Трансферин':'Трансферин;Transferrin',
 TSAT:'TSAT;Трансферинова сатурация;Насищане на трансферина;Сатурация на трансферина',
 'Креатинин':'Креатинин;Creatinine;Creat',
 'Урея':'Урея;Urea',
 eGFR:'eGFR;GFR;GFR (скорост на филтрация);Скорост на гломерулна филтрация',
 'Калий':'Калий;K;Potassium',
 'Натрий':'Натрий;Na;Sodium',
 'Фосфор':'Фосфор;Фосфат;Phosphate;P',
 'Калций':'Калций;Ca;Calcium;Общ калций',
 'Йонизиран калций':'Йонизиран калций;iCa;Ionized calcium',
 'Магнезий':'Магнезий;Mg;Magnesium',
 'Албумин':'Албумин;Albumin;ALB',
 'Общ белтък':'Общ белтък;Общ протеин;Total protein',
 'Фибриноген':'Фибриноген;Fibrinogen',
 aPTT:'aPTT;APTT;Активирано парциално тромбопластиново време',
 INR:'INR;МНО',
 PT:'PT;Протромбиново време',
 'Прокалцитонин':'Прокалцитонин;Procalcitonin;PCT (прокалцитонин)',
 'Хаптоглобин':'Хаптоглобин;Haptoglobin',
 'Индиректен билирубин':'Индиректен билирубин;Неконюгиран билирубин;Indirect bilirubin',
 'Директен билирубин':'Директен билирубин;Конюгиран билирубин;Direct bilirubin',
 'Директен Coombs':'Директен Coombs;Директен тест на Coombs;Direct Coombs;Direct antiglobulin test;DAT;Директен Кумбс',
 'Индиректен Coombs':'Индиректен Coombs;Indirect Coombs;Индиректен Кумбс',
 'Алоантитела – ензимен тест':'Алоантитела – ензимен тест;Алоантитела (ензимен тест);Алоантитела ензимен тест;Alloantibodies enzyme test',
 'SpO₂':'SpO₂;SpO2;Сатурация;Пулсова оксиметрия',
 'pO₂':'pO₂;pO2;Парциално налягане на кислорода;PaO2;Артериално pO2',
 'pCO₂':'pCO₂;pCO2;PaCO2;Артериално pCO2',
 'HCO₃':'HCO₃;HCO3;HCO3-;Бикарбонат;Бикарбонати',
 pH:'pH;Киселинност на кръвта',
 'Лактат':'Лактат;Lactate',
 'СУЕ':'СУЕ;ESR',
 'Витамин B12':'Витамин B12;B12;Кобаламин',
 'Фолиева киселина':'Фолиева киселина;Folate;Фолат',
 ASAT:'ASAT;AST;АСАТ',
 ALAT:'ALAT;ALT;АЛАТ',
 GGT:'GGT;ГГТ',
 'Билирубин':'Билирубин;Общ билирубин;Total bilirubin',
 CK:'CK;Креатинкиназа;КФК',
 'CK-MB':'CK-MB;Креатинкиназа MB',
 PTH:'PTH;Паратхормон;Паратиреоиден хормон',
 'Витамин D':'Витамин D;25-OH Vitamin D;25-OH витамин D',
 'Kt/V':'Kt/V;spKt/V',
 URR:'URR;Urea reduction ratio',
 'Диуреза':'Диуреза;Дневна диуреза;Урина за 24 часа',
 'Тегло':'Тегло;Телесно тегло',
 'Ултрафилтрация':'Ултрафилтрация;UF',
 'Систолно АН':'Систолно АН;Систолно кръвно налягане;SBP',
 'Пулс':'Пулс;Heart rate;HR'
};
const aliasIndex=new Map();
for(const [key, names] of Object.entries(aliases)){
 for(const s of [key,...names.split(';')]) {
  const n=normalize(s);if(aliasIndex.has(n)&&aliasIndex.get(n)!==key) throw Error('Конфликт на синоним: '+s);
  aliasIndex.set(n,key);
 }
}
const canonical=s=>aliasIndex.get(normalize(s))??normalize(s);
const number=s=>{
 if(typeof s==='number') return Number.isFinite(s)?s:NaN;
 const t=String(s??'').trim().replace(/−/g,'-');
 return /^[-+]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][-+]?\d+)?$/.test(t)&&Number.isFinite(Number(t.replace(',','.')))?Number(t.replace(',','.')):NaN;
};
function date(s){
 const t=String(s??'').trim(),m=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/),i=t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m&&!i)return NaN;
 const [y,mo,d]=m?[+m[3],+m[2],+m[1]]:[+i[1],+i[2],+i[3]];
 if(y<1000||mo<1||mo>12||d<1||d>31)return NaN;
 const ms=Date.UTC(y,mo-1,d);return new Date(ms).toISOString().slice(0,10)===`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`?ms:NaN;
}
const iso=ms=>Number.isFinite(ms)?new Date(ms).toISOString().slice(0,10):'';
const qualitativeMarkers=new Set(['Директен Coombs','Индиректен Coombs','Алоантитела – ензимен тест']);
function qualitative(s){
 const t=normalize(s);
 if(!t)return 'unknown';
 if(/^(?:отрицател(?:ен|на|но)|negative|neg|-)\s*[.!]?$/.test(t))return 'negative';
 if(/^(?:положител(?:ен|на|но)|positive|pos)(?:\s*\(?[+]{1,4}\)?)?$/.test(t)||/^\+{1,4}(?:\s*\(?(?:igg|c3d)\s*\+?\)?)?$/.test(t))return 'positive';
 return 'unknown';
}
function assessment(r){
 if(qualitativeMarkers.has(canonical(r.marker)))return qualitative(r.result);
 const v=number(r.result),lo=number(r.min),hi=number(r.max);
 if(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>hi)return 'unknown';
 if(Number.isFinite(v)){
  if(Number.isFinite(lo)&&v<lo)return 'low';
  if(Number.isFinite(hi)&&v>hi)return 'high';
  if(Number.isFinite(lo)&&Number.isFinite(hi))return 'normal';
  return 'unknown'; // one-sided boundary cannot establish full normality
 }
 // Report inequalities only if every possible true value lies outside a supplied bound.
 const m=String(r.result??'').trim().match(/^(<=|>=|<|>|≤|≥)\s*(.+)$/);
 if(m){
  const n=number(m[2]);if(!Number.isFinite(n))return 'unknown';
  if((m[1]==='<'||m[1]==='<='||m[1]==='≤')&&Number.isFinite(lo)&&(n<lo||m[1]==='<'&&n===lo))return 'low';
  if((m[1]==='>'||m[1]==='>='||m[1]==='≥')&&Number.isFinite(hi)&&(n>hi||m[1]==='>'&&n===hi))return 'high';
 }
 return 'unknown';
}
const C='Дишане и сърдечна функция', V='Коагулация и съдове', K='Бъбреци и диализа', H='Анемия и железен обмен', I='Възпаление и инфекция', O='Онкология и системно отражение', L='Белтъци и чернодробни показатели', T='Разнопосочна динамика';
// [name, category, direction list, required groups (AND of OR groups), min, days, plain-language note]
const specs=[
['Дихателни отклонения',C,'SpO₂:low|pO₂:low|pCO₂:any|pH:any|HCO₃:any|Hb:low',['SpO₂|pO₂|pCO₂|pH|HCO₃'],2,1,'Показателите могат да показват проблем с кислорода, дишането или киселинността на кръвта. Не определят причината.'],
['Задух – съпътстващи показатели',C,'Hb:low|NT-proBNP:high|BNP:high|CRP:high|D-димер:high',['Hb|NT-proBNP|BNP|CRP|D-димер'],2,1,'Съпоставя различни възможни фактори за задух: анемия, сърдечно натоварване, възпаление и съсирване. Не доказва, че е имало задух.'],
['Оток на крайник – съпътстващи показатели',V,'D-димер:high|CRP:high|Албумин:low|Общ белтък:low|PLT:any',['D-димер|Албумин|Общ белтък'],2,1,'Изследванията могат да съпътстват оток, но не установяват дали има запушване, притискане на съд или локална формация.'],
['Коагулационни отклонения',V,'D-димер:high|Фибриноген:any|INR:any|PT:any|aPTT:any|PLT:any',[],2,1,'Променени са няколко показателя, свързани със съсирването. Това не е доказателство за съсирек или кървене.'],
['Диализно лечение – лабораторна динамика',K,'Креатинин:high|Урея:high|Калий:any|Фосфор:any|HCO₃:any|Натрий:any|Калций:any|Магнезий:any',['Креатинин|Урея'],2,1,'Отразява натрупване на отпадни вещества или промени в минералите. Високите стойности преди диализа не доказват недостатъчна диализа.'],
['Бъбречна функция',K,'Креатинин:high|Урея:high|eGFR:low',['Креатинин|Урея'],2,1,'Натрупват се отпадни вещества; при диализа eGFR не е показател за диализна адекватност.'],
['Електролитни отклонения',K,'Калий:any|Натрий:any|Калций:any|Йонизиран калций:any|Магнезий:any|Фосфор:any',['Калий|Натрий|Калций|Йонизиран калций|Магнезий|Фосфор'],1,1,'Отклонения в минерали, които имат значение за сърцето, мускулите и нервната система.'],
['Възпалителни показатели',I,'CRP:high|WBC:high|NEU#:high|СУЕ:high|Фибриноген:high|Феритин:high',['CRP|СУЕ|Фибриноген'],2,1,'Няколко показателя съпътстват възпаление, но не показват сами по себе си неговия източник.'],
['Сърдечни показатели',C,'NT-proBNP:high|BNP:high|Тропонин:high',['NT-proBNP|BNP|Тропонин'],1,1,'Възможно сърдечно натоварване или увреждане. При диализа стойностите могат да са трайно повишени и не установяват сами диагноза.'],
['Анемия – кръвна картина',H,'Hb:low|RBC:low|HCT:low|MCV:any|MCH:any|MCHC:any|RDW:high',['Hb'],2,1,'Ниското количество хемоглобин е съчетано с други промени в червените кръвни клетки. Причината се уточнява допълнително.'],
['Железен обмен',H,'Желязо:low|TSAT:low|Феритин:any|TIBC:any|UIBC:any|Трансферин:any',['Желязо|TSAT|Феритин'],2,1,'Поставя в общ контекст наличното желязо, запасите му и транспорта му.'],
['Железен обмен при възпаление',H,'Желязо:low|TSAT:low|Феритин:high|TIBC:low|Трансферин:low|CRP:high|Hb:low',['TSAT','Феритин','CRP'],3,1,'При възпаление запасите могат да изглеждат високи, а желязото да е трудно достъпно за кръвотворенето. Комбинацията не е диагноза и не определя лечение.'],
['Възможни хемолитични отклонения',H,'LDH:high|Хаптоглобин:low|Индиректен билирубин:high|Ретикулоцити:high|Hb:low|Директен Coombs:positive',['Hb','Хаптоглобин','LDH|Индиректен билирубин'],3,1,'Няколко резултата подкрепят проверка дали червените кръвни клетки се разрушават ускорено. Само положителен Coombs не е достатъчен.'],
['Костномозъчна активност – съпътстващи показатели',H,'Hb:low|Ретикулоцити:low|WBC:low|PLT:low',['Hb','Ретикулоцити|WBC|PLT'],2,1,'Ниските стойности в различни кръвни клетки или ниските ретикулоцити могат да съпътстват недостатъчно кръвотворене, но имат и други причини.'],
['Витаминен статус и анемия',H,'Hb:low|MCV:high|Витамин B12:low|Фолиева киселина:low',['Hb','Витамин B12|Фолиева киселина'],2,1,'Недостигът на някои витамини може да затрудни създаването на кръвни клетки.'],
['Инфекция / пневмония – съпътстващи показатели',I,'CRP:high|WBC:high|NEU#:high|Прокалцитонин:high|SpO₂:low',['CRP|Прокалцитонин','WBC|NEU#|SpO₂'],2,1,'Възпалителните отклонения, понякога заедно с нарушена сатурация, могат да съпътстват инфекция. Пневмония се установява с клинични и образни данни.'],
['Онкологично проследяване – неспецифични показатели',O,'LDH:high|ALP:high|CRP:high|Феритин:high',[],2,1,'Промените могат да съпътстват онкологично заболяване, възпаление или други състояния. Не измерват туморна прогресия.'],
['Системно отражение – неспецифични показатели',O,'Hb:low|Албумин:low|CRP:high|PLT:any',['Hb|Албумин'],2,1,'Едновременното изменение в кръвотворенето, белтъците и възпалението помага да се види общото състояние, без да посочва единствена причина.'],
['Белтъчен статус и отоци',L,'Албумин:low|Общ белтък:low|CRP:high',['Албумин|Общ белтък'],2,1,'Ниските белтъци могат да допринасят за задържане на течности, а възпалението да влияе върху албумина.'],
['Чернодробни показатели',L,'ASAT:high|ALAT:high|GGT:high|ALP:high|Билирубин:high',['ASAT|ALAT|GGT|ALP|Билирубин'],2,1,'Различни ензими и билирубин са променени. Не всички произхождат само от черния дроб.'],
// New rules: explicit observation-based profiles, not inferred diagnoses.
['Нисък хемоглобин при нормална сатурация',C,'Hb:low|SpO₂:normal',['Hb','SpO₂'],2,1,'Белите дробове могат да насищат кръвта с кислород, но ниският хемоглобин ограничава количеството кислород, което кръвта пренася.'],
['Нисък хемоглобин и нисък кислород',C,'Hb:low|SpO₂:low|pO₂:low|Лактат:high',['Hb','SpO₂|pO₂'],2,1,'Намалено насищане с кислород и намален капацитет на кръвта да го пренася могат да се наслагват.'],
['Анемия с ниски железни показатели',H,'Hb:low|Желязо:low|TSAT:low|Феритин:low|MCV:low|MCH:low',['Hb','TSAT','Феритин'],3,1,'Ниският хемоглобин е съчетан с ниски показатели за достъпност и запаси на желязо.'],
['Анемия, възпаление и ниска достъпност на желязото',H,'Hb:low|TSAT:low|CRP:high|Феритин:high|TIBC:low|Желязо:low',['Hb','TSAT','CRP'],3,1,'Възпалението и ограниченият достъп до желязо могат едновременно да затрудняват производството на хемоглобин.'],
['Анемия със слаб измерен ретикулоцитен отговор',H,'Hb:low|Ретикулоцити:low|Ret-He:low|CRP:high|Креатинин:high|TSAT:low',['Hb','Ретикулоцити'],2,1,'Ниският брой новообразувани червени клетки при анемия може да сочи недостатъчно производство. Нормален брой ретикулоцити не изключва слаб отговор.'],
['Три понижени кръвни клетъчни линии',H,'Hb:low|WBC:low|PLT:low',['Hb','WBC','PLT'],3,1,'Едновременно са понижени показателите за червени клетки, бели клетки и тромбоцити. Причината не може да се определи само от комбинацията.'],
['Хемолитични отклонения с положителен Coombs',H,'Hb:low|LDH:high|Хаптоглобин:low|Индиректен билирубин:high|Директен Coombs:positive',['Hb','Хаптоглобин','LDH|Индиректен билирубин','Директен Coombs'],4,1,'Има лабораторни промени, съвместими с разрушаване на червени клетки, и положителен имунологичен тест. Нужно е потвърждение от лекар.'],
['Коагулация и възпалителен отговор',V,'D-димер:high|CRP:high|Фибриноген:high|PLT:any',['D-димер','CRP'],2,1,'Изменени са възпалителни и коагулационни показатели. Комбинацията не доказва тромбоза.'],
['Коагулационни отклонения с ниски тромбоцити',V,'D-димер:high|PLT:low|Фибриноген:low|INR:high|aPTT:high',['D-димер','PLT'],2,1,'Показател за разграждане на съсиреци е повишен, а тромбоцитите са намалени. Причината може да е различна и изисква оценка.'],
['Сърдечно-бъбречни съпътстващи показатели',C,'NT-proBNP:high|BNP:high|Креатинин:high|Урея:high|Натрий:any|Калий:any',['NT-proBNP|BNP','Креатинин|Урея'],2,1,'Заедно са изменени бъбречни и сърдечни показатели. За обемно претоварване са нужни допълнителни данни за тегло, диализа и застой.'],
['Нисък pH и нисък бикарбонат',K,'pH:low|HCO₃:low|pCO₂:low|Урея:high|Лактат:high',['pH','HCO₃'],2,1,'Кръвта е по-кисела и има по-малък бикарбонатен резерв. Причината и евентуални смесени нарушения се уточняват с кръвно-газов анализ.'],
['Нисък pH и висок въглероден диоксид',C,'pH:low|pCO₂:high|HCO₃:high',['pH','pCO₂'],2,1,'Кръвта е по-кисела при повишен въглероден диоксид. Необходимо е да се оцени видът на пробата и дихателната функция.'],
['Възпаление с нисък хемоглобин и албумин',I,'CRP:high|Hb:low|Албумин:low|Феритин:high|Желязо:low',['CRP','Hb','Албумин'],3,1,'Възпаление, анемия и ниски белтъци са налице заедно. Това показва няколко съпътстващи проблема, а не обща доказана причина.'],
['Бъбречни и минерални отклонения',K,'Креатинин:high|Урея:high|Фосфор:high|Калций:any|PTH:high|Витамин D:low',['Креатинин|Урея','Фосфор|Калций|PTH'],2,1,'Бъбречно заболяване и промени в минералния баланс може да се наслагват. За костно-минерална оценка са важни и PTH и калций.'],
['Промени в чернодробни клетки и жлъчни показатели',L,'ALAT:high|ASAT:high|ALP:high|GGT:high|Директен билирубин:high',['ALAT|ASAT','ALP|GGT|Директен билирубин'],2,1,'Едновременно са изменени показатели, свързани с клетките на черния дроб и с жлъчката. Нужна е оценка на причината.'],
['Ниски албумин и общ белтък при възпаление',L,'Албумин:low|Общ белтък:low|CRP:high',['Албумин','Общ белтък','CRP'],3,1,'Понижени белтъци и възпаление могат да съществуват едновременно и да съпътстват отоци.'],
['Намаляващ CRP и намаляващ Hb',T,'CRP:falling|Hb:falling',['CRP','Hb'],2,14,'Измереното възпаление и хемоглобинът намаляват в един и същ сравним период. Анемията може да има и друг механизъм.'],
['Намаляващ CRP и нарастващ D-димер',T,'CRP:falling|D-димер:rising',['CRP','D-димер'],2,14,'Засечена е разнопосочна промяна на двата показателя. Това не установява съсирек.'],
['Намаляващ CRP и намаляващ албумин',T,'CRP:falling|Албумин:falling',['CRP','Албумин'],2,14,'Възпалителният показател намалява, но белтъчният показател също намалява. Причината за ниския албумин може да е различна.'],
['Нарастващ феритин и намаляваща TSAT',T,'Феритин:rising|TSAT:falling',['Феритин','TSAT'],2,30,'Феритинът се повишава, а делът на пренасяното желязо намалява. Динамиката сама не доказва железен дефицит.'],
['Повтарящи се нисък Hb и висок CRP',T,'Hb:persistentLow|CRP:persistentHigh',['Hb','CRP'],2,30,'И двата показателя имат отклонение поне на две общи сравними дати. Това описва повторяемост, не доказва причинна връзка.'],
['Намаляваща SpO₂ и намаляващ Hb',T,'SpO₂:falling|Hb:falling',['SpO₂','Hb'],2,7,'Сатурацията и хемоглобинът намаляват на сравними дати. Малка промяна може да е измервателна вариация; остър задух изисква незабавна медицинска оценка.'],
['Ниско желязо при висок феритин и възпаление',H,'Желязо:low|Феритин:high|CRP:high|TIBC:low|Hb:low',['Желязо','Феритин','CRP','TIBC|Hb'],4,1,'Серумното желязо е ниско, въпреки висок феритин и възпаление. Това е описателно съвпадение, не диагноза. TSAT и останалите показатели трябва да се оценят отделно.'],
['Анемия, възпаление и коагулационни отклонения',V,'Hb:low|CRP:high|D-димер:high|PLT:any|Фибриноген:any',['Hb','CRP','D-димер'],3,1,'Едновременно присъстват отклонения в хемоглобина, възпалението и съсирването. Това не установява един общ механизъм или тромбоза.'],
['Нисък Hb с нормален MCV и висок RDW',H,'Hb:low|MCV:normal|RDW:high|Желязо:low|Ret-He:low',['Hb','MCV','RDW'],3,1,'Средният размер на червените клетки е нормален, но размерите им са разнородни. Анемията може да има повече от една причина.'],
['Повтарящ се нисък Hb при намаляващ CRP',T,'Hb:persistentLow|CRP:falling',['Hb','CRP'],2,14,'Измереното възпаление намалява, но хемоглобинът остава нисък при съпоставените изследвания. Може да има допълнителен механизъм за анемията.'],
['Съпътстващи положителни имунологични тестове',H,'Директен Coombs:positive|Алоантитела – ензимен тест:positive|Hb:low',['Директен Coombs','Алоантитела – ензимен тест'],2,1,'И двата имунологични теста са отчетени като положителни. Това е важно за имунохематологична оценка и съвместимостта при кръвопреливане, но не доказва активна хемолиза.']
];
function defaults(){
 return specs.map(([name,category,list,groups,min,days,note],i)=>({
  id:'R'+(i+1),name,category,min,days,enabled:true,note,
  conditions:list.split('|').map(s=>{const [marker,direction]=s.split(':');return {marker,direction};}),
  requiredGroups:groups.map(g=>g.split('|'))
 }));
}
const directions=new Set(['low','high','any','normal','positive','negative','rising','falling','persistentLow','persistentHigh']);
const trendDirections=new Set(['rising','falling','persistentLow','persistentHigh']);
const unitKey=s=>normalize(s).replace(/[µμ]/g,'u').replace(/\s+/g,'').replace(/мкмол/g,'umol').replace(/л$/g,'l');
const phaseKey=r=>normalize(r.phase??r.dialysisPhase??r.context??[r.period??'',r.transfusion??'',r.hospital??''].filter(Boolean).join('|'));
const specimenKey=r=>normalize(r.material??r.mat??r.specimen??'');
const sourceKey=r=>normalize(r.source??r.lab??'');
const specimenConflict=r=>{
 const material=specimenKey(r);
 if(/урина|urine|ликвор|csf|плеврал|pleural|асцит|ascit/.test(material)&&r.key!=='Диуреза')return true;
 if(['pO₂','pCO₂','pH','HCO₃'].includes(r.key)){
  // Do not mix arterial/venous gas values or treat unspecified gas samples as arterial.
  if(r.key==='pO₂'||r.key==='pCO₂'||r.key==='pH'){
   const arterial=/артериал|arterial|\bpa(?:o|co)2\b/.test(material+' '+normalize(r.marker));
   if(!arterial)return true;
  }
 }
 if(r.key==='Ретикулоцити'&&unitKey(r.unit)==='%')return true; // absolute and percent not interchangeable
 return false;
};
function prepare(rows,start,end,options){
 let seq=0,undated=0;const scoped=[];
 for(const raw of rows){
  if(!raw||typeof raw!=='object'){undated++;continue;}
  const ts=date(raw.day);
  if(!Number.isFinite(ts)){undated++;continue;}
  if(ts<start||ts>end)continue;
  const r={...raw,ts,key:canonical(raw.marker),direction:assessment(raw),_uid:seq++};
  if(specimenConflict(r))r.direction='unknown';
  scoped.push(r);
 }
 const derived=[];
 // Explicitly opt in to calculating TSAT from iron/TIBC from one document/sample.
 // Derived TSAT is descriptive only: no inferred reference range or therapeutic target.
 if(options.deriveTSAT===true){
  const bySample=new Map(), measuredTSATDates=new Set(scoped.filter(r=>r.key==='TSAT').map(r=>r.ts));
  for(const r of scoped){
   if(!['Желязо','TIBC','TSAT'].includes(r.key)||specimenConflict(r))continue;
   const sample=String(r.sampleId??r.doc??'').trim();if(!sample)continue;
   const key=JSON.stringify([r.ts,sample,phaseKey(r),specimenKey(r),sourceKey(r)]);
   if(!bySample.has(key))bySample.set(key,[]);
   bySample.get(key).push(r);
  }
  for(const same of bySample.values()){
   if(same.some(r=>r.key==='TSAT')||measuredTSATDates.has(same[0].ts))continue;
   const fe=same.filter(r=>r.key==='Желязо'),tibc=same.filter(r=>r.key==='TIBC');
   if(fe.length!==1||tibc.length!==1)continue;
   const [f]=fe,[t]=tibc,u=unitKey(f.unit),a=number(f.result),b=number(t.result);
   if(!['umol/l','ug/dl','mg/l'].includes(u)||u!==unitKey(t.unit)||a<0||!(b>0)||!Number.isFinite(a)||a>b)continue;
   const value=a/b*100;
   derived.push({...f,marker:'TSAT',key:'TSAT',unit:'%',result:value,min:'',max:'',direction:'unknown',derived:true,formula:'Желязо / TIBC × 100',derivedFrom:[f._uid,t._uid],_pos:undefined,_uid:seq++});
  }
 }
 const all=[...scoped,...derived].sort((a,b)=>a.ts-b.ts||a._uid-b._uid);
 const byMarker=new Map();
 for(const r of all){if(!byMarker.has(r.key))byMarker.set(r.key,[]);byMarker.get(r.key).push(r);}
 return {scoped,derived,all,byMarker,undated};
}
function compileRule(rule){
 const conditions=new Map();
 if(!Array.isArray(rule.conditions)||!rule.conditions.length)throw Error('Липсват условия.');
 for(const c of rule.conditions){
  const key=canonical(c.marker),dir=c.direction;
  if(!key||!directions.has(dir))throw Error('Невалидно условие: '+c.marker+' / '+dir);
  if(conditions.has(key))throw Error('Повторен показател: '+c.marker);
  for(const k of ['minDelta','minPercent'])if(c[k]!=null&&(!Number.isFinite(Number(c[k]))||Number(c[k])<0))throw Error('Невалиден праг: '+k);
  conditions.set(key,{...c,marker:key,direction:dir});
 }
 const groups=(rule.requiredGroups??[]).map(g=>{
  if(!Array.isArray(g)||!g.length)throw Error('Празна задължителна група.');
  const keys=[...new Set(g.map(canonical))];
  if(keys.some(k=>!conditions.has(k)))throw Error('Задължителна група използва показател, който липсва в условията.');
  return keys;
 });
 const min=Number(rule.min??1),days=Number(rule.days??1);
 if(!Number.isInteger(min)||min<1||min>conditions.size||!Number.isInteger(days)||days<1||days>3660)throw Error('Невалиден минимум или времеви прозорец.');
 const trend=[...conditions.values()].some(c=>trendDirections.has(c.direction));
 if(trend&&days<2)throw Error('Динамика изисква поне 2 дни.');
 return {...rule,conditions,groups,min,days,trend};
}
const matchDirection=(want,actual)=>want==='any'?actual==='low'||actual==='high':want===actual;
function knownFor(row,c){
 if(row.direction==='unknown')return false;
 if(c.direction==='positive'||c.direction==='negative')return ['positive','negative'].includes(row.direction);
 return ['high','low','normal'].includes(row.direction);
}
// Require same explicit unit, same material/phase/source, and unique values per day for trend comparisons.
// Do not merge values from different troponin assays, types of reticulocytes, or total vs ionized calcium.
function comparisonKey(r){
 const name=r.key==='Тропонин'?normalize(r.marker):r.key;
 if(!unitKey(r.unit)||!specimenKey(r)||!sourceKey(r)||specimenConflict(r))return '';
 return JSON.stringify([name,unitKey(r.unit),specimenKey(r),phaseKey(r),sourceKey(r)]);
}
function trendSeries(rows,c){
 const series=new Map();
 for(const r of rows){
  const k=comparisonKey(r);if(!k||!Number.isFinite(number(r.result)))continue;
  if((c.direction==='persistentLow'||c.direction==='persistentHigh')&&r.direction==='unknown')continue;
  if(!series.has(k))series.set(k,new Map());
  const byDay=series.get(k);if(!byDay.has(r.ts))byDay.set(r.ts,[]);byDay.get(r.ts).push(r);
 }
 return [...series.values()].filter(byDay=>[...byDay.values()].every(rs=>new Set(rs.map(r=>number(r.result)+'|'+r.direction)).size===1)).map(byDay=>new Map([...byDay].map(([d,rs])=>[d,rs[0]]))).filter(byDay=>byDay.size>=2);
}
function trendMatch(a,b,c,series){
 const av=number(a.result),bv=number(b.result),delta=bv-av;
 const pct=av!==0?Math.abs(delta/av)*100:NaN;
 const absOk=c.minDelta==null||Math.abs(delta)>=Number(c.minDelta);
 const pctOk=c.minPercent==null||Number.isFinite(pct)&&pct>=Number(c.minPercent);
 if(c.direction==='rising')return delta>0&&absOk&&pctOk;
 if(c.direction==='falling')return delta<0&&absOk&&pctOk;
 const want=c.direction==='persistentLow'?'low':'high';
 return [...series].filter(([d])=>d>=a.ts&&d<=b.ts).every(([,r])=>r.direction===want);
}
function summarizeWindow(rule,evidence,observations,known,matched,anchor,last,phase,extra={}){
 const groupStatuses=rule.groups.map(keys=>({markers:keys,status:keys.some(k=>matched.has(k))?'matched':keys.some(k=>!known.has(k))?'unknown':'notMatched'}));
 const count=matched.size;
 const allGroups=groupStatuses.every(g=>g.status==='matched');
 const full=allGroups&&count>=rule.min&&!(extra.conflicts||[]).length;
 const missing=[...rule.conditions.keys()].filter(k=>!known.has(k));
 const notMatched=[...known].filter(k=>!matched.has(k));
 // If an AND-group or the required overall count is contradicted by observed values,
 // partial evidence does not override the missing/contrary conditions.
 const status=full?'matched':count>0?'partial':missing.length?'insufficient':'noMatch';
 return {rule:rule.name,id:rule.id,category:rule.category??'',from:iso(anchor),to:iso(last),count,total:rule.conditions.size,min:rule.min,days:rule.days,note:rule.note??'',conditions:[...rule.conditions.values()].map(c=>({...c})),requiredGroups:rule.groups.map(g=>[...g]),groupStatuses,status,evidence,observations,missing,notMatched,phase,...extra};
}
function assessWindow(rule,window,anchor,phase){
 if(!window.length)return [];
 if(rule.trend)return assessTrend(rule,window,phase);
 const known=new Set(),matched=new Set(),evidence=[],conflicts=[],byKey=new Map();
 for(const r of window){if(!byKey.has(r.key))byKey.set(r.key,[]);byKey.get(r.key).push(r);}
 for(const [key,c] of rule.conditions){
  const records=byKey.get(key)??[], usable=records.filter(r=>knownFor(r,c));
  if(!usable.length)continue;
  const perDate=new Map();
  for(const r of usable){if(!perDate.has(r.ts))perDate.set(r.ts,[]);perDate.get(r.ts).push(r);}
  const clean=[];
  for(const [ts,rs] of perDate){
   if(new Set(rs.map(r=>r.direction)).size>1){conflicts.push({marker:key,day:iso(ts),directions:[...new Set(rs.map(r=>r.direction))]});continue;}
   clean.push(...rs);
  }
  if(!clean.length)continue;
  known.add(key);
  const hits=clean.filter(r=>matchDirection(c.direction,r.direction));
  if(hits.length){matched.add(key);evidence.push(...hits);}
 }
 evidence.sort((a,b)=>a.ts-b.ts||a._uid-b._uid);
 return [summarizeWindow(rule,evidence,window,known,matched,anchor,evidence.length?evidence.at(-1).ts:window.at(-1).ts,phase,{conflicts,comparison:'snapshot',contextWarning:phase?'Съпоставени са записи от една и съща обозначена фаза.':'Фазата на диализата/лечението не е обозначена; възможна е несъпоставимост.'})];
}
function assessTrend(rule,window,phase){
 const trends=[...rule.conditions].filter(([,c])=>trendDirections.has(c.direction));
 const seriesByKey=new Map(trends.map(([k,c])=>[k,trendSeries(window.filter(r=>r.key===k),c)]));
 // Compare the same pair of dates for all trend markers. Do not select different pairs
 // just to make a condition match. Use the first and last relevant dates in this window.
 const days=[...new Set(window.map(r=>r.ts))];
 if(days.length<2)return [summarizeWindow(rule,[],window,new Set(),new Set(),days[0],days[0],phase,{comparison:'trend',trendDetails:[]})];
 const first=days[0],last=days.at(-1),known=new Set(),matched=new Set(),evidence=[],trendDetails=[];
 for(const [key,c] of rule.conditions){
  if(trendDirections.has(c.direction)){
   const comparable=(seriesByKey.get(key)??[]).filter(s=>s.has(first)&&s.has(last));
   if(comparable.length!==1)continue;
   const s=comparable[0],a=s.get(first),b=s.get(last);
   known.add(key);
   const change=number(b.result)-number(a.result),pct=number(a.result)!==0?change/number(a.result)*100:null;
   const match=trendMatch(a,b,c,s);
   trendDetails.push({marker:key,from:a.result,to:b.result,unit:b.unit,delta:change,deltaPercent:pct,match});
   if(match){matched.add(key);evidence.push(a,b);}
  }else{
   // In a mixed custom rule, snapshot conditions refer to the end of the trend.
   const end=window.filter(r=>r.ts===last&&r.key===key&&knownFor(r,c));
   if(!end.length||new Set(end.map(r=>r.direction)).size>1)continue;
   known.add(key);const hits=end.filter(r=>matchDirection(c.direction,r.direction));
   if(hits.length){matched.add(key);evidence.push(...hits);}
  }
 }
 evidence.sort((a,b)=>a.ts-b.ts||a._uid-b._uid);
 return [summarizeWindow(rule,evidence,window,known,matched,first,last,phase,{comparison:'trend',trendDetails,contextWarning:'Посоката на изменение не доказва клинично значима промяна. Съпоставимостта зависи от фазата, материала, единицата и източника.'})];
}
function run(rows,rules,from,to,options={}){
 if(!Array.isArray(rows)||!Array.isArray(rules))throw Error('Невалидни данни или правила.');
 const start=date(from),end=date(to);if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)throw Error('Невалиден период.');
 const p=prepare(rows,start,end,options),results=[],coverage=[],evaluations=[],ruleErrors=[];
 for(const input of rules.filter(r=>r&&r.enabled)){
  let rule;try{rule=compileRule(input);}catch(e){ruleErrors.push({id:input.id,name:input.name,error:e.message});continue;}
  // Index lookups replace scanning every row for every marker.
  const relevant=[...rule.conditions.keys()].flatMap(k=>p.byMarker.get(k)??[]).sort((a,b)=>a.ts-b.ts||a._uid-b._uid);
  const usable=new Set(relevant.filter(r=>{const c=rule.conditions.get(r.key);return c.direction==='rising'||c.direction==='falling'?!!comparisonKey(r)&&Number.isFinite(number(r.result)):c.direction==='persistentLow'||c.direction==='persistentHigh'?!!comparisonKey(r)&&Number.isFinite(number(r.result))&&['high','low','normal'].includes(r.direction):knownFor(r,c);}).map(r=>r.key));
  coverage.push({name:rule.name,id:rule.id,available:usable.size,total:rule.conditions.size,unknown:relevant.filter(r=>r.direction==='unknown').length});
  const byPhase=new Map();
  // Explicit phases are never pooled. Records without a phase remain in their own group.
  for(const r of relevant){const ph=phaseKey(r);if(!byPhase.has(ph))byPhase.set(ph,[]);byPhase.get(ph).push(r);}
  const seen=new Set(),evalSeen=new Set();
  for(const [phase,rs] of byPhase){
   const anchors=[...new Set(rs.map(r=>r.ts))];
   let left=0,right=0;
   for(const anchor of anchors){
    while(left<rs.length&&rs[left].ts<anchor)left++;
    right=Math.max(right,left);
    const limit=anchor+(rule.days-1)*DAY;
    while(right<rs.length&&rs[right].ts<=limit)right++;
    const window=rs.slice(left,right);
    for(const result of assessWindow(rule,window,anchor,phase)){
     const evalSig=JSON.stringify([phase,result.from,result.to,result.observations.map(r=>r._uid),result.status]);
     if(!evalSeen.has(evalSig)){evalSeen.add(evalSig);if(options.includeEvaluations!==false)evaluations.push(result);}
     if(result.status!=='matched')continue;
     const sig=JSON.stringify([phase,result.evidence.map(r=>r._uid)]);
     if(seen.has(sig))continue;seen.add(sig);
     // Keep the first evidence date as the reported start for legacy match display.
     if(result.comparison==='snapshot'&&result.evidence.length){
      results.push({...result,windowFrom:result.from,from:iso(result.evidence[0].ts)});
     }else results.push(result);
    }
   }
  }
  if(!relevant.length&&options.includeEvaluations!==false)evaluations.push(summarizeWindow(rule,[],[],new Set(),new Set(),start,end,'',{comparison:rule.trend?'trend':'snapshot'}));
 }
 const sort=(a,b)=>b.from.localeCompare(a.from)||String(a.rule).localeCompare(String(b.rule),'bg');
 return {from,to,total:p.scoped.length,undated:p.undated,results:results.sort(sort),coverage,evaluations:evaluations.sort(sort),derived:p.derived,ruleErrors,version:'2.0.0',notice:'Съвпаденията са описателни, не са диагноза. Липсващи данни и неотбелязана фаза на диализа ограничават анализа.'};
}
// Explicit merge; does not write localStorage. Existing custom rules remain unchanged.
function mergeDefaults(savedRules=[],{replaceBuiltIns=false}={}){
 if(!Array.isArray(savedRules))throw Error('Невалиден списък с правила.');
 const saved=new Map(savedRules.filter(r=>r&&r.id).map(r=>[r.id,r]));
 const merged=defaults().map(r=>{
  if(!saved.has(r.id))return r;
  const old=saved.get(r.id);saved.delete(r.id);
  if(!replaceBuiltIns||old.name!==r.name)return old;
  return {...r,enabled:old.enabled??r.enabled};
 });
 return [...merged,...saved.values()];
}
root.MCaseGrouped={defaults,mergeDefaults,canonical,aliases,date,iso,assessment,run,number,compileRule,specimenConflict,version:'2.0.0',directions:[...directions]};
})(typeof window==='undefined'?globalThis:window);
