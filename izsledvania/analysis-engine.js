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
const legacyDefaults=()=>specs.map(([name,s],i)=>({id:'R'+(i+1),name,min:2,days:1,enabled:true,note:'',conditions:s.split('|').map(x=>{const [marker,direction]=x.split(':');return {marker,direction}})}));
Object.assign(aliases,{
'pH':'pH;РН;PH','eGFR':'eGFR;Креатинин (GFR);Креатинин (eGFR);GFR;GFR (скорост на филтрация);Скорост на гломерулна филтрация;Estimated GFR','MCH':'MCH;Средно съдържание на хемоглобин в еритроцит','MCHC':'MCHC;Средна концентрация на хемоглобин в еритроцитите','UIBC':'UIBC;Ненаситен желязосвързващ капацитет','PTH':'PTH;Паратхормон;Паратиреоиден хормон','Витамин D':'Витамин D;25-OH Vitamin D;25(OH)D;25-OH витамин D','Директен билирубин':'Директен билирубин;Конюгиран билирубин;Direct bilirubin','Общ холестерол':'Общ холестерол;Холестерол;Total cholesterol;TC','CK-MB':'CK-MB;КК-МВ;КК-MB;Креатинкиназа MB','Директен Coombs':'Директен Coombs;Директен тест на Coombs;Директен антиглобулинов тест;Direct Coombs;Direct antiglobulin test;Директен Кумбс','Белтък в урината':'Белтък в урината;Протеин в урината;Urine protein','Лактат':'Лактат;Lactate','Хлориди':'Хлориди;Хлор;Cl;Chloride'
});
const ruleSpecs=[
['R1','Дихателни отклонения','SpO₂:low|pO₂:low|pCO₂:any|pH:any|HCO₃:any',2,'','Два или повече отклонени дихателни показателя; не установява причина за задух.','hypoxia'],
['R2','Задух – съпътстващи показатели','Hb:low|NT-proBNP:high|BNP:high|CRP:high|D-димер:high',2,'','Анемия, възпаление, сърдечно натоварване и тромбоза са различни възможни контексти. Съвпадението не доказва нито един от тях.','dyspnea'],
['R3','Оток на крайник – съпътстващи показатели','D-димер:high|CRP:high|Албумин:low|Общ белтък:low',2,'','Лабораторните отклонения не различават венозна компресия, тромбоза и други причини за оток; необходимо е образно изследване.','dimer'],
['R4','Коагулационни отклонения','D-димер:high|Фибриноген:any|INR:any|PT:any|aPTT:any|PLT:any',2,'','Показателите разглеждат различни аспекти на съсирването. Антикоагуланти и диализа влияят на оценката.','coag'],
['R5','Диализно лечение – лабораторна динамика','Креатинин:high|Урея:high|Калий:any|Фосфор:any|HCO₃:any',2,'Урея','Не оценява адекватността на диализата. Нужни са час, контекст преди/след диализа и диализен протокол.','kidney'],
['R6','Бъбречна функция – азотни показатели','Креатинин:high|Урея:high|eGFR:low',2,'Креатинин|Урея','При диализа и нестабилен креатинин eGFR не е надеждна самостоятелна оценка на остатъчната функция.','kidney'],
['R7','Електролитни отклонения','Калий:any|Натрий:any|Калций:any|Магнезий:any|Фосфор:any|Хлориди:any',2,'','Резултатите се оценяват спрямо конкретната проба и времето спрямо диализа.','electrolytes'],
['R8','Възпалителни показатели','CRP:high|WBC:high|NEU#:high|СУЕ:high|Фибриноген:high|Феритин:high',2,'CRP','Подкрепя наличие на възпалителна лабораторна динамика, но не определя източника.','inflammation'],
['R9','Сърдечни показатели','NT-proBNP:high|BNP:high|Тропонин:high|CK-MB:high',2,'Тропонин','Съпътстващи сърдечни биомаркери; при бъбречна недостатъчност интерпретацията изисква динамика, ЕКГ и клинична оценка.','cardiac'],
['R10','Анемия – кръвна картина','Hb:low|RBC:low|HCT:low|MCV:any|RDW:high',2,'Hb','Ниският Hb е основен критерий за анемия; HCT и RBC подкрепят находката. RDW и MCV помагат за уточняване, но не доказват причина.','anemia'],
['R11','Железен обмен – отклонения','Желязо:low|TSAT:low|Феритин:any|TIBC:any|UIBC:any',2,'Желязо','Съвместното разглеждане на желязо, феритин и TSAT е необходимо за оценка на железния обмен.','iron'],
['R12','Железен обмен при възпаление','Желязо:low|TSAT:low|Феритин:high|TIBC:low|CRP:high',3,'Желязо|CRP','Ниско желязо при възпалителни отклонения може да отразява ограничена достъпност на желязото. Не доказва функционален дефицит без допълнителна оценка.','ckd'],
['R13','Възможни хемолитични отклонения','LDH:high|Хаптоглобин:low|Индиректен билирубин:high|Ретикулоцити:high|Hb:low',3,'Hb','Съпътстващи находки, които могат да се наблюдават при хемолиза; нужни са специфични показатели и клиничен контекст.','anemia'],
['R14','Костномозъчна активност – съпътстващи показатели','Hb:low|Ретикулоцити:low|WBC:low|PLT:low',2,'Hb|Ретикулоцити','Ниски ретикулоцити с анемия насочват към недостатъчен еритропоетичен отговор, без да установяват причината.','anemia'],
['R15','Витаминен статус и анемия','Hb:low|MCV:high|Витамин B12:low|Фолиева киселина:low',2,'Hb','Витаминните дефицити са възможна причина; MCV самостоятелно не доказва дефицит.','anemia'],
['R16','Инфекция / пневмония – съпътстващи показатели','CRP:high|WBC:high|NEU#:high|Прокалцитонин:high|SpO₂:low',2,'CRP','Възпалителни и дихателни отклонения не са достатъчни за установяване на пневмония, причинител или локализация.','inflammation'],
['R17','Онкологично проследяване – неспецифични показатели','LDH:high|ALP:high|CRP:high|Феритин:high',2,'','Тези показатели са неспецифични. Не измерват размер, активност или прогресия на тумора; необходима е образна оценка.','tumor'],
['R18','Системно отражение – неспецифични показатели','Hb:low|Албумин:low|CRP:high|PLT:any',2,'','Може да съпътства различни заболявания и лечения; не определя етиологията.','inflammation'],
['R19','Белтъчен статус и отоци','Албумин:low|Общ белтък:low|CRP:high',2,'Албумин','Ниският албумин може да допринася за оток; може да отразява възпаление, загуба или други процеси.','albumin'],
['R20','Чернодробни показатели','ASAT:high|ALAT:high|GGT:high|ALP:high|Билирубин:high',2,'','Различните ензими и билирубинът не доказват лекарствена токсичност или туморно засягане.','liver'],
['R21','Оксигенация – ниска сатурация и pO₂','SpO₂:low|pO₂:low',2,'SpO₂|pO₂','Ниски стойности на двата показателя; pO₂ зависи от вида проба и кислородната поддръжка.','hypoxia'],
['R22','Киселинно-алкален профил – метаболитна ацидоза','pH:low|HCO₃:low',2,'pH|HCO₃','Съвместими с метаболитна компонента; pCO₂ и компенсацията трябва да се оценят.','acid',1,true],
['R23','Киселинно-алкален профил – респираторна ацидоза','pH:low|pCO₂:high',2,'pH|pCO₂','Съвместими с респираторна компонента; оценяват се компенсация и вид проба.','acid',1,true],
['R24','Киселинно-алкален профил – метаболитна алкалоза','pH:high|HCO₃:high',2,'pH|HCO₃','Съвместими с метаболитна компонента; оценява се компенсацията.','acid',1,true],
['R25','Киселинно-алкален профил – респираторна алкалоза','pH:high|pCO₂:low',2,'pH|pCO₂','Съвместими с респираторна компонента; оценява се компенсацията.','acid',1,true],
['R26','D-димер и ниска сатурация','D-димер:high|SpO₂:low',2,'D-димер|SpO₂','Неспецифична комбинация; не доказва белодробна емболия и не замества клинична оценка.','dimer'],
['R27','Калий и бикарбонат','Калий:high|HCO₃:low',2,'Калий|HCO₃','Две лабораторни отклонения при електролитен и киселинно-алкален баланс.','electrolytes'],
['R28','Минерално-костен обмен при бъбречно заболяване','Фосфор:high|Калций:any|PTH:high|Витамин D:low',2,'','Интерпретацията изисква серийни стойности, тип калций и бъбречен контекст.','kidney'],
['R29','Микроцитна анемия','Hb:low|MCV:low|MCH:low|RDW:high',2,'Hb|MCV','Микроцитният профил е съвместим с различни причини, включително железен дефицит.','anemia'],
['R30','Нормоцитна анемия','Hb:low|MCV:normal|HCT:low|RBC:low',2,'Hb|MCV','MCV е в референтния диапазон при нисък Hb; не определя причината.','anemia'],
['R31','Макроцитна анемия','Hb:low|MCV:high|Витамин B12:low|Фолиева киселина:low',2,'Hb|MCV','Макроцитозата може да има няколко причини; витаминните резултати помагат за уточняване.','anemia'],
['R32','Профил на ниски железни запаси','Желязо:low|Феритин:low|TSAT:low|TIBC:high',3,'Желязо|Феритин|TSAT','Ниски стойности на желязо, феритин и TSAT подкрепят недостатъчни железни запаси; не е терапевтичен праг.','iron'],
['R33','Профил на ограничена достъпност на желязо','Желязо:low|TSAT:low|Феритин:high|CRP:high|TIBC:low',4,'Желязо|TSAT|Феритин|CRP','Може да съответства на ограничена достъпност на желязо при възпаление; диализните терапевтични цели са различни от референтните граници.','ckd'],
['R34','Анемия и бъбречни отклонения','Hb:low|Креатинин:high|Урея:high',3,'Hb|Креатинин|Урея','Съвместно наличие на анемия и бъбречни отклонения; не доказва бъбречен произход на анемията.','ckd'],
['R35','Анемия и възпалителни отклонения','Hb:low|CRP:high|Феритин:high|СУЕ:high',2,'Hb|CRP','Анемия при възпалителен контекст; причината остава за уточняване.','anemia'],
['R36','Анемия с повишени ретикулоцити','Hb:low|Ретикулоцити:high',2,'Hb|Ретикулоцити','Повишен ретикулоцитен резултат може да съпътства възстановяване, кръвозагуба или хемолиза; необходимо е коригирано тълкуване.','anemia'],
['R37','Панцитопеничен лабораторен профил','Hb:low|WBC:low|PLT:low',3,'Hb|WBC|PLT','Едновременно ниски три клетъчни линии; не доказва костномозъчно заболяване.','anemia'],
['R38','Хемолитичен биохимичен профил','LDH:high|Хаптоглобин:low|Индиректен билирубин:high|Ретикулоцити:high',3,'LDH|Хаптоглобин|Индиректен билирубин','Три специфични биохимични отклонения подкрепят необходимостта от оценка за хемолиза, но не са окончателна диагноза.','anemia'],
['R39','Директен Coombs и анемия','Директен Coombs:positive|Hb:low',2,'Директен Coombs|Hb','Положителен директен Coombs с анемия не доказва активна хемолиза; нужни са хемолизни показатели.','anemia'],
['R40','Възпаление и ниска оксигенация','CRP:high|SpO₂:low|WBC:high|Прокалцитонин:high',2,'CRP|SpO₂','Съвместни находки при различни респираторни и системни състояния; не доказват инфекция.','hypoxia'],
['R41','Възпаление с лимфопения','CRP:high|LYM#:low|NEU#:high',2,'CRP|LYM#','Ниски абсолютни лимфоцити при възпаление са неспецифични; не измерват имунна функция.','inflammation'],
['R42','Чернодробен – трансаминазен профил','ASAT:high|ALAT:high',2,'ASAT|ALAT','Повишени трансаминази; ASAT може да има и извънчернодробен произход.','liver'],
['R43','Чернодробен – холестатични показатели','ALP:high|GGT:high|Директен билирубин:high',2,'ALP|GGT','Съпътстващи холестатични показатели; не определят причина за отклоненията.','liver'],
['R44','Албумин и INR','Албумин:low|INR:high',2,'Албумин|INR','Може да съпътства нарушен синтез, но има и други причини, включително антикоагуланти и възпаление.','liver'],
['R45','Белтъчни загуби – съпътстващи показатели','Белтък в урината:high|Албумин:low|Общ белтък:low',2,'Белтък в урината|Албумин','Лабораторни отклонения, които не определят количеството на загубите без подходящо измерване.','kidney'],
['R46','Тромбоцити и удължени коагулационни времена','PLT:low|INR:high|aPTT:high|PT:high',2,'PLT','Съвпадението не определя риск от кървене или причина; проверяват се антикоагуланти и клиничен контекст.','coag'],
['R47','Възпаление и коагулационни показатели','CRP:high|D-димер:high|Фибриноген:high',2,'CRP|D-димер','Възпалението и коагулационните отклонения могат да съпътстват много състояния; не доказват тромбоза.','dimer'],
['R48','Тропонин и CK-MB','Тропонин:high|CK-MB:high',2,'Тропонин|CK-MB','Показатели за оценка на миокардно увреждане; не доказват инфаркт без динамика и клинични данни.','cardiac']
];
const defaults=()=>ruleSpecs.map(([id,name,s,min,req,interpretation,source,days=1,sameDoc=false])=>({id,name,min,days,enabled:true,note:'',interpretation,source,sameDoc,conditions:s.split('|').map(x=>{const [marker,direction]=x.split(':');return {marker,direction,required:req.split('|').includes(marker)}})}));
const guides=[
['Задух / обемно натоварване','Тегло преди и след диализа, диуреза, баланс на течности, кръвно налягане, кислородна поддръжка, ехокардиография.'],
['Оток / венозна компресия / тромбоза','Доплер, КТ/ЯМР, локализация и динамика. D-димер не установява причината.'],
['Адекватност на диализата','Пред- и следдиализна урея при една и съща процедура, Kt/V, URR, продължителност, ултрафилтрация. Не се извеждат от несвързани записи.'],
['Туморна активност / отговор / прогресия','Сравними образни изследвания, размери, локализация и онкологична оценка. Лабораторните маркери не установяват прогресия.'],
['Съотношения NLR / PLR / SII','Не се маркират без валидирана референтна граница и съвместими абсолютни бройки от една проба.'],
['Динамика и контекст','Сравняват се еднакви единици и проби; отчитат се диализа, преливане, лечение и времето на пробовземане.']
];
function migrate(saved){
 const old=new Map(legacyDefaults().map(r=>[r.id,r]));
 const fresh=defaults();
 if(!Array.isArray(saved))return fresh;
 const sig=r=>JSON.stringify([r.name,r.min,r.days,r.conditions.map(c=>[c.marker,c.direction])]);
 const found=new Map(saved.map(r=>[r.id,r]));
 return [...fresh.filter(r=>!old.has(r.id)||found.has(r.id)).map(r=>{
  const prior=found.get(r.id),baseline=old.get(r.id);
  if(!prior)return r;
  if(baseline&&sig(prior)===sig(baseline))return {...r,enabled:prior.enabled,note:prior.note||''};
  return prior;
 }),...saved.filter(r=>!fresh.some(n=>n.id===r.id))];
}
const aliasLookup=new Map();for(const [key,names] of Object.entries(aliases))for(const alias of names.split(';')){const n=normalize(alias);if(!aliasLookup.has(n))aliasLookup.set(n,key)}
const canonical=s=>{const n=normalize(s);return aliasLookup.get(n)||n};
const number=s=>/^[-+]?\d+(?:[.,]\d+)?$/.test(String(s??'').trim())?Number(String(s).replace(',','.')):NaN;
function date(s){const m=String(s??'').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/),i=String(s??'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m&&!i)return NaN;const [y,mo,d]=m?[+m[3],+m[2],+m[1]]:[+i[1],+i[2],+i[3]];const ms=Date.UTC(y,mo-1,d);return new Date(ms).toISOString().slice(0,10)===`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`?ms:NaN}
const iso=ms=>new Date(ms).toISOString().slice(0,10);
function assessment(r){
 if(['Директен Coombs','индиректен coombs','алоантитела – ензимен тест'].includes(canonical(r.marker))){const x=normalize(r.result);if(/^(?:положителен|положителна|positive|pos|\+{1,4})(?:\s|$)/.test(x))return 'positive';if(/^(?:отрицателен|отрицателна|negative|neg|-)(?:\s|$)/.test(x))return 'negative';}
 const v=number(r.result),lo=number(r.min),hi=number(r.max);
 if(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>hi)return 'unknown';
 if(Number.isFinite(v)){
  if(Number.isFinite(lo)&&v<lo)return 'low';
  if(Number.isFinite(hi)&&v>hi)return 'high';
  if(Number.isFinite(lo)&&Number.isFinite(hi))return 'normal';
 }
 return 'unknown';
}
const isMatch=(r,c)=>c.direction==='any'?['low','high'].includes(r.direction):r.direction===c.direction;
const sampleKey=r=>[r.ts,r.doc,r.source,r.mat].join('|');
function run(rows,rules,from,to){
 const start=date(from),end=date(to);if(!Number.isFinite(start)||!Number.isFinite(end)||start>end)throw Error('Невалиден период.');
 const scoped=rows.map(r=>({...r,ts:date(r.day),key:canonical(r.marker),direction:assessment(r)})).filter(r=>r.ts>=start&&r.ts<=end).sort((a,b)=>a.ts-b.ts);
 const results=[], coverage=[],partials=[];
 for(const rule of rules.filter(r=>r.enabled)){
  const conditions=new Map(rule.conditions.map(c=>[canonical(c.marker),c]));
  const relevant=scoped.filter(r=>conditions.has(r.key));
  const usable=new Set(relevant.filter(r=>r.direction!=='unknown').map(r=>r.key));
  const required=[...conditions].filter(([k,c])=>c.required).map(([k])=>k);
  const hits=relevant.filter(r=>isMatch(r,conditions.get(r.key)));
  const dates=[...new Set(hits.map(r=>r.ts))],seen=new Set(),full=[];
  let best=null,left=0,right=0;
  for(const anchor of dates){
   while(left<relevant.length&&relevant[left].ts<anchor)left++;right=Math.max(left,right);const limit=anchor+(rule.days-1)*86400000;while(right<relevant.length&&relevant[right].ts<=limit)right++;const window=relevant.slice(left,right);
   const sets=rule.sameDoc?[...new Set(window.filter(r=>r.doc&&r.mat).map(sampleKey))].map(k=>window.filter(r=>sampleKey(r)===k)):[window];
   for(const group of sets){
    const evidence=group.filter(r=>isMatch(r,conditions.get(r.key)));
    const matched=new Set(evidence.map(r=>r.key)),count=matched.size;
    if(!count||!evidence.some(r=>r.ts===anchor))continue;
    const unmet=required.filter(k=>!matched.has(k));
    const status=[...conditions].map(([k,c])=>({marker:c.marker,direction:c.direction,required:!!c.required,status:matched.has(k)?'match':group.some(r=>r.key===k&&r.direction!=='unknown')?'different':group.some(r=>r.key===k)?'unknown':'missing'}));
    const entry={rule:rule.name,id:rule.id,from:iso(anchor),to:iso(evidence.at(-1).ts),count,total:conditions.size,min:rule.min,days:rule.days,note:rule.note||'',conditions:status,evidence,missing:status.filter(c=>c.status==='missing').map(c=>c.marker),unmet,interpretation:rule.interpretation||'',source:rule.source||'',sameDoc:!!rule.sameDoc};
    const signature=evidence.map(r=>r._pos??[r.day,r.marker,r.result,r.unit,r.doc].join('|')).join(';');
    if(count>=rule.min&&!unmet.length&&evidence.some(r=>['low','high','positive'].includes(r.direction))){
     if(seen.has(signature))continue;seen.add(signature);full.push(entry);
    }else if(!best||unmet.length<best.unmet.length||(unmet.length===best.unmet.length&&count>best.count))best=entry;
   }
  }
  let repetitions=0,last=-Infinity;
  for(const r of [...full].sort((a,b)=>date(a.to)-date(b.to))){if(date(r.from)>last){repetitions++;last=date(r.to)}}
  full.forEach(r=>{r.repetitions=repetitions;results.push(r)});
  if(!full.length&&best)partials.push(best);
  coverage.push({name:rule.name,available:usable.size,total:conditions.size,unknown:relevant.filter(r=>r.direction==='unknown').length,status:full.length?'full':best?'partial':usable.size?'none':'missing',requiredMissing:required.filter(k=>!usable.has(k)),repetitions});
 }
 const derived=[];
 const panel=new Map();
 for(const r of scoped.filter(r=>['Желязо','TIBC'].includes(r.key)&&r.doc&&r.mat)){
  const k=sampleKey(r);if(!panel.has(k))panel.set(k,[]);panel.get(k).push(r);
 }
 const unit=s=>normalize(s).replace(/[µμ]/g,'u').replace(/\s/g,'');
 for(const rs of panel.values()){
  const a=rs.filter(r=>r.key==='Желязо'),b=rs.filter(r=>r.key==='TIBC');
  if(a.length!==1||b.length!==1||!unit(a[0].unit)||unit(a[0].unit)!==unit(b[0].unit))continue;
  const x=number(a[0].result),y=number(b[0].result);
  if(Number.isFinite(x)&&x>=0&&y>0&&x<=y)derived.push({day:a[0].day,doc:a[0].doc,source:a[0].source,iron:x,tibc:y,value:Math.round(x/y*10000)/100});
 }
 return {from,to,total:scoped.length,undated:rows.filter(r=>!Number.isFinite(date(r.day))).length,results:results.sort((a,b)=>b.from.localeCompare(a.from)||a.rule.localeCompare(b.rule,'bg')),partials,coverage,derived};
}
root.MCaseAnalysis={defaults,migrate,guides,canonical,aliases,date,iso,assessment,run,number};
})(typeof window==='undefined'?globalThis:window);
