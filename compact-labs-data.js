'use strict';
const expectedHeaders=['Дата','Вид','Показател','Резултат','Единица','Референтни стойности','Източник','Бележка','Локация','№ Резултат','Класификация','Категория','Комбинации','MIN','MAX'];
const metadataIndex={material:1,classification:10,category:11,combination:12};
const metadataLabels={material:'Материал',classification:'Вид / класификация',category:'Категория',combination:'Справки'};
const metadataTokens=(row,key)=>String(row[metadataIndex[key]]??'').split(';').map(x=>x.trim()).filter(Boolean);
const metadataMatches=(row,key,choices)=>!choices.size||metadataTokens(row,key).some(value=>choices.has(value));
const metadataValues=(rows,key)=>[...new Set(rows.flatMap(row=>metadataTokens(row,key)))].sort((a,b)=>a.localeCompare(b,'bg'));

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>/^\d{4}-\d\d-\d\d$/.test(s)?s.split('-').reverse().join('.'):/^\d{4}-\d{2}$/.test(s)?s.split('-').reverse().join('.'):s;
const num=v=>typeof v==='number'?v.toLocaleString('bg-BG',{maximumFractionDigits:5}):v;
const refPresentation = {
  high:{short:'↑ Над нормата',color:'#a22c45'},
  low:{short:'↓ Под нормата',color:'#2353a0'},
  normal:{short:'В норма',color:'#096345'},
  unknown:{short:'Без приложима граница',color:'#586775'},
  deviation:{short:'Отклонение',color:'#ab364e'}
};
function labReference(row) {
  const supplied=String(row.sheetGrade??'').trim().toLowerCase();
  if(/^(завишен|повишен|над нормата|high|↑)/.test(supplied))return 'high';
  if(/^(понижен|намален|под нормата|low|↓)/.test(supplied))return 'low';
  if(/^(в норма|нормален|normal)$/.test(supplied))return 'normal';
  if(/^(отклонение|извън нормата|abnormal|deviation)/.test(supplied))return 'deviation';
  const value=row[3], ref=String(row[5]??'').trim().replace(/,/g,'.').replace(/−/g,'-');
  if(!Number.isFinite(value)||!ref)return 'unknown';
  const range=ref.match(/^(-?\d+(?:\.\d+)?)\s*[-–—]\s*(-?\d+(?:\.\d+)?)(?:\s+[^\d].*)?$/);
  if(range){
    const lower=Number(range[1]),upper=Number(range[2]);
    if(lower>upper)return 'unknown';
    return value<lower?'low':value>upper?'high':'normal';
  }
  const one=ref.match(/^(до|под|над|от|<=|>=|≤|≥|<|>)\s*(-?\d+(?:\.\d+)?)(?:\s+[^\d].*)?$/i);
  if(!one)return 'unknown';
  const op=one[1].toLowerCase(),limit=Number(one[2]);
  if(['<','под'].includes(op))return value>=limit?'high':'normal';
  if(['<=','≤','до'].includes(op))return value>limit?'high':'normal';
  if(['>','над'].includes(op))return value<=limit?'low':'normal';
  return value<limit?'low':'normal';
}

const markerNames={"Левкоцити (WBC)": "Левкоцити", "Еритроцити (RBC)": "Еритроцити", "Хемоглобин (HGB)": "Хемоглобин", "Хематокрит (HCT)": "Хематокрит", "Тромбоцити (PLT)": "Тромбоцити", "С-реактивен протеин (CRP)": "CRP", "Тромбокрит (PCT)": "Тромбокрит", "Протромбиново време (PT)": "PT", "АСАТ": "ASAT", "АЛАТ": "ALAT", "ГГТ": "GGT", "Алкална фосфатаза (АФ)": "ALP"};
function groupRows(rows){
 return rows.map(input=>{
  const r=[...input];
  r.sheetGrade=input.sheetGrade; r.rawCells=input.rawCells; r.sourceIdentity=input.sourceIdentity;
  while(r.length<expectedHeaders.length)r.push('');
  r[10]=String(r[10] || r[1] || '');
  r[2]=markerNames[r[2]]||String(r[2]).replace(/, #$/,'').replace(/, %$/,' %');
  r[4]=({'umol/L':'µmol/L','μmol/L':'µmol/L','10⁹/L':'G/L','10³/µL':'G/L','10¹²/L':'T/L','{INR}':'INR'})[r[4]]||r[4];
  return r;
 });
}
const priority=['Креатинин','Хемоглобин','CRP','Калий','Урея','eGFR'];
const rank = row => priority.includes(row[2]) ? priority.indexOf(row[2]) : 99;
const stableMarkerOrder = (a,b) => rank(a[0])-rank(b[0]) || a[0][2].localeCompare(b[0][2],'bg');
const byMarker = (a,b) => b.length-a.length || a[0][2].localeCompare(b[0][2],'bg');
const markerKey = row => JSON.stringify([row[1]==='Урина'?'Урина':row[1]==='Жизнен показател'?'Наблюдение':'Кръв',row[2],row[4]]);

function normalize(grid) {
 if(!Array.isArray(grid)||!Array.isArray(grid[0]))throw Error('Липсва заглавен ред.');
 const names=grid[0].map(v=>String(v??'').replace(/^\uFEFF/,'').trim().replace(/\s+/g,' ').toLowerCase());
 const find=(...aliases)=>aliases.map(name=>names.indexOf(name.toLowerCase())).find(index=>index>=0)??-1;
 const indexes=expectedHeaders.map(h=>find(h));
 const materialIndex=find('Материал'), typeIndex=find('Вид');
 const collect=(...aliases)=>names.flatMap((name,i)=>aliases.includes(name)?[i]:[]);
 const merge=(row,indices)=>[...new Set(indices.flatMap(i=>String(row[i]??'').split(';').map(v=>v.trim()).filter(Boolean)))].join('; ');
 const categoryIndexes=collect('категория'), reportIndexes=collect('справки','комбинации');
 indexes[12]=find('Справки','Комбинации');
 indexes[9]=find('№ Резултат','Номер на резултат');
 indexes[13]=find('Референтни стойности MIN','MIN');indexes[14]=find('Референтни стойности MAX','MAX');
 if([indexes[0],indexes[2],indexes[3]].some(i=>i<0))throw Error('Липсват Дата, Показател или Резултат.');
 const grade=find('Оценка','00','Норма');
 return grid.slice(1).filter(row=>Array.isArray(row)&&String(row[indexes[2]]??'').trim()&&String(row[indexes[3]]??'').trim()).map(row=>{
  const raw=indexes.map(i=>i<0?'':String(row[i]??'').trim());
  raw[11]=merge(row,categoryIndexes);
  raw[12]=merge(row,reportIndexes);
  const explicitMaterial=materialIndex<0?'':String(row[materialIndex]??'').trim();
  const explicitType=typeIndex<0?'':String(row[typeIndex]??'').trim();
  if(explicitMaterial){raw[1]=explicitMaterial;raw[10]=explicitType||raw[10];}
  else if(!raw[1])raw[1]=String(raw[10]||'').split(';')[0].trim();
  const lower=raw[13],upper=raw[14];
  if(lower||upper)raw[5]=lower&&upper?lower+'–'+upper:lower?'≥'+lower:'≤'+upper;
  const r=[...raw];
  r[0]=r[0].replace(/^(\d{4}-\d{2}-\d{2})T.+$/,'$1').replace(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/,(_,d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')).replace(/^(\d{1,2})\.(\d{4})$/,(_,m,y)=>y+'-'+m.padStart(2,'0'));
  // Old internal material separation remains for clinical charts; do not expose the legacy Вид column.
  const material=r[10].split(';')[0].trim();
  r[1]=r[1]||material;
  r[10]=r[10]||r[1];
  if(/^-?\d+([.,]\d+)?$/.test(r[3]))r[3]=Number(r[3].replace(',','.'));
  r.sheetGrade=grade<0?'':String(row[grade]??'');r.rawCells=raw;
  return r;
 });
}

function matchesGrade(row,choices){return !choices.size||choices.has(labReference(row));}
function gradeByLatest(rows,choices){
 if(!choices.size)return rows;
 const groups=new Map();
 for(const row of rows){const key=markerKey(row);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
 const keep=new Set();
 for(const [key,group] of groups){
  const dated=group.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r[0]));
  const eligible=dated.length?dated:group;
  const last=eligible.reduce((max,r)=>String(r[0])>max?String(r[0]):max,'');
  if(eligible.some(r=>String(r[0])===last&&matchesGrade(r,choices)))keep.add(key);
 }
 return rows.filter(r=>keep.has(markerKey(r)));
}
