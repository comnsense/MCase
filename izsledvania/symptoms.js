(function(root){
'use strict';
const aliases={
 PLT:['Тромбоцити','Тромбоцити (PLT)','Platelets','Platelets (PLT)'],
 MPV:['Среден обем на тромбоцитите','Среден обем на тромбоцитите (MPV)'],
 INR:['Международно нормализирано отношение','Протромбиново време (INR)'],
 APTT:['Активирано парциално тромбопластиново време','Активирано парциално тромбопластиново време (APTT)'],
 Фибриноген:['Fibrinogen','FIB'],
 Hb:['HGB','Хемоглобин','Хемоглобин (HGB)','Хемоглобин (Hb)','Hemoglobin','Hemoglobin (HGB)'],
 RBC:['Еритроцити','Еритроцити (RBC)','Red blood cells'],
 HCT:['Хематокрит','Хематокрит (HCT)','Hematocrit','Hematocrit (HCT)'],
 Желязо:['Fe','Желязо (Fe)','Серумно желязо','Серумно желязо (Fe)','Iron'],
 Феритин:['Ferritin'],CRP:['С-реактивен протеин','С-реактивен протеин (CRP)','C-реактивен протеин','C-реактивен протеин (CRP)','C-reactive protein'],
 K:['Калий','Калий (K)','Калий (К)','Potassium','K+'],Na:['Натрий','Натрий (Na)','Sodium','Na+'],
 Ca:['Калций','Калций (Ca)','Общ калций','Калций общ','Calcium','Йонизиран калций','Калций (Ca++)','Ca++'],
 Mg:['Магнезий','Магнезий (Mg)','Magnesium'],CK:['Креатинкиназа','Креатинкиназа (CK)','Креатин киназа','CPK','Creatine kinase'],
 Урея:['Urea'],Глюкоза:['Glucose','Кръвна захар','GLU'],
 'SpO₂':['Сатурация','Кислородна сатурация (SpO2)','Сатурация (SpO2)','Периферна кислородна сатурация'],
 АН:['Артериално налягане','Кръвно налягане','Систолно налягане','Диастолно налягане','Систолично налягане','Диастолично налягане','BP','SBP','DBP']
};
const presets=[
 ['Лесно образуване на синини','PLT MPV INR APTT Фибриноген','Тромбоцитопения, хепарин, кортикостероиди'],
 ['Изтощение','Hb RBC HCT Желязо Феритин CRP','Анемия, възпаление, диализа'],
 ['Мускулна слабост','K Na Ca Mg CK','Електролитни нарушения, кортикостероиди'],
 ['Бледност','Hb HCT RBC','Анемия, кръвозагуба'],
 ['Сънливост','Урея Na Глюкоза SpO₂','Медикаменти, бъбречна недостатъчност'],
 ['Кървене от носа','PLT INR APTT АН','Нарушено кръвосъсирване, хипертония']
].map(([name,keys,factors])=>({name,factors,groups:keys.split(' ').map(key=>[key,...aliases[key]])}));
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
function matches(row,group){
 const material=norm(row.mat||row.material);
 if(/урина|urine|ликвор|изпражнения|плеврал|храчка/.test(material))return false;
 const marker=norm(row.marker);
 return group.some(alias=>norm(alias)===marker);
}
function missing(p,rows){
 return p.groups.filter(g=>!rows.some(r=>matches(r,g)&&!['','—','-'].includes(String(r.result??'').trim()))).map(g=>g[0]);
}
function describe(host,p,rows){
 host.replaceChildren();
 if(!p)return;
 const line=(label,value)=>{
  const div=document.createElement('div'),b=document.createElement('strong');
  b.textContent=label+' · ';div.append(b,value);host.append(div);
 };
 line('Показатели за проследяване',p.groups.map(g=>g[0]).join(', '));
 line('Възможни фактори за обсъждане',p.factors);
 if(rows){const absent=missing(p,rows);if(absent.length)line('Без резултат в избора',absent.join(', '))}
}
root.MCaseSymptoms={presets,matches,missing,describe};
})(typeof window==='undefined'?globalThis:window);
