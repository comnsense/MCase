const menu = document.querySelector('header nav');
const groups = menu.querySelectorAll('details');

function closeMenu(except) {
  groups.forEach(group => {
    if (group !== except) group.open = false;
  });
}

groups.forEach(group => {
  group.addEventListener('toggle', () => {
    if (group.open) closeMenu(group);
  });
});

document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('a')) closeMenu();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu.querySelector('details[open] summary')?.focus();
    closeMenu();
  }
});

const API='https://script.google.com/macros/s/AKfycbwFtV1chz3XA_Pzfhimsfofxs6UYAXSDIG3Ntcw2n09EtwzL_S9A1ILLYWT5tUh-Hob1w/exec';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
const pages={records:'Записи',charts:'Графики',imaging:'Образни изследвания',dictionary:'Речник',timeline:'Хронология','consultation-44':'Преглед № 44 · 10.12.2026','medical-team':'Лекуващ екип'};
const titles=['Дата','Показател','Резултат','Единица','Оценка','MIN','MAX','Източник','Материал','Вид'];
const grades=['Отклонение','В норма','↑ Над нормата','↓ Под нормата','Без приложима граница'];
let data={},loaded=false,page='records';
function date(s){let a=s.trim().split(/[.\/-]/);if(a.length!==3)return '';if(a[0].length!==4)a.reverse();let t=a.map(x=>x.padStart(2,'0')).join('-');return /^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t))&&new Date(t).toISOString().startsWith(t)?t:''}
function number(s){return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s)?Number(s.replace(',','.')):NaN}
function chart(p){
 let lo=Math.min(...p.map(v=>v[1])),hi=Math.max(...p.map(v=>v[1])),t=p[0][0],u=p.at(-1)[0]
 if(hi===lo){lo--;hi++}
 let xy=p.map(([x,y])=>[t===u?500:95+840*(x-t)/(u-t),218-190*(y-lo)/(hi-lo)])
 let svg='<svg viewBox="0 0 1000 265" role="img" aria-label="Стойности по дати">'
 for(let i=0;i<5;i++){let y=218-i*47.5;svg+='<path d="M90 '+y+'H945" stroke="#d4e6ed"/><text x="80" y="'+(y+5)+'" text-anchor="end">'+Number((lo+(hi-lo)*i/4).toPrecision(5)).toLocaleString('bg-BG',{maximumSignificantDigits:5})+'</text>'}
 svg+='<polyline stroke="#28799b" stroke-width="3" fill="none" points="'+xy.join(' ')+'"/>'
 let last=-100
 xy.forEach(([x,y],i)=>{let r=p[i][2];svg+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="#007ba7"><title>'+esc([r[0],r[2],r[3],r[7]].join(' · '))+'</title></circle>';if(x-last>115){last=x;svg+='<text x="'+x+'" y="250" text-anchor="middle">'+esc(r[0])+'</text>'}})
 return svg+'</svg>'
}
function grade(r){
 const s=norm(r[4]);
 if(/без приложима|неприложим/.test(s))return 4;
 if(/↑|над норм|завиш|повиш|висок|^h(igh)?$/.test(s))return 2;
 if(/↓|под норм|пониж|заниж|нисък|ниско|^l(ow)?$/.test(s))return 3;
 if(/отклон|извън норм|ненорм/.test(s))return 0;
 if(/^(в норма|норма|нормал|n$)/.test(s))return 1;
 const x=number(r[2]),a=number(r[5]),b=number(r[6]);
 if(!Number.isFinite(x)||(!isFinite(a)&&!isFinite(b))||a>b)return 4;
 return x<a?3:x>b?2:1;
}
function unpack(obj){
 if(obj?.status==='ERROR')throw Error('Грешка при четене на листа.');
 let grid=obj?.grid??obj?.rows??obj?.data??obj;
 if(!Array.isArray(grid))throw Error('Липсва таблица в отговора.');
 if(grid.length&&!Array.isArray(grid[0])){
  let keys=Object.keys(grid[0]);grid=[keys,...grid.map(r=>keys.map(k=>r[k]))];
 }
 const [headers=[],...rows]=grid;
 const names=headers.map(norm);
 return {headers,rows:rows.filter(Array.isArray).map(row=>headers.map((_,i)=>String(row[i]??'').trim())),names};
}
function field(t,r,...keys){
 for(const k of keys){let v=r[t.names.indexOf(norm(k))];if(v)return v}
 return '';
}
function labs(obj){
 const t=unpack(obj);
 if(!titles.slice(0,3).every(k=>t.names.includes(norm(k))))throw Error('Проверете колоните Дата, Показател и Резултат.');
 const alt={MIN:'Референтни стойности MIN',MAX:'Референтни стойности MAX','Оценка':'Норма','Вид':'Класификация'};
 return t.rows.map(r=>titles.map(k=>field(t,r,k,...(alt[k]?[alt[k]]:[])))).filter(r=>r[1]&&r[2]);
}
function table(h,rows){
 return '<div class="sheet"><table><thead><tr>'+h.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td data-label="'+esc(h[i])+'" '+(h===titles&&i===4?'class="g'+grade(r)+'"':'')+'>'+esc(v||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function imaging(t,r){
 const get=(...a)=>field(t,r,...a);
 const size=get('Дълга ос (cm)','Размер (cm)','Размер');
 return '<article class="timeline-card" tabindex="0"><div class="timeline-header"><h3 class="timeline-title">'+esc(get('Изследване','Изследване / запис','Вид изследване','Вид','Заглавие'))+'</h3><span class="timeline-date">'+esc(get('Дата или период','Дата','Период'))+'</span></div><p class="timeline-description">'+esc(get('Описана находка','Находка','Описание','Заключение','Резултат'))+(size?'<br>Размер · '+esc(size):'')+'</p><div class="timeline-footer"><span class="timeline-source">'+esc(get('Източник'))+'</span></div></article>';
}
function cards(rows){
 const map=new Map();
 for(const r of rows){
  const k=JSON.stringify([r[1],r[3],r[8]]);
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(r);
 }
 $('count').textContent=map.size+' показателя · '+rows.length+' записа';
 return [...map.values()].map(a=>{
  a.sort((r,s)=>date(r[0]).localeCompare(date(s[0])));
  let r=a[0],pts=a.map(v=>[Date.parse(date(v[0])),number(v[2]),v]).filter(([x,y])=>isFinite(x)&&isFinite(y));
  return '<article tabindex="0"><h3>'+esc([r[1],r[3]].filter(Boolean).join(' · '))+'</h3>'+esc(r[9])+
  (pts.length?'<details open><summary>Графика</summary>'+chart(pts)+'</details>':'')+
  '<table><thead><tr><th>Дата</th><th>Резултат</th><th>Оценка</th></tr></thead><tbody>'+a.map(v=>'<tr><td>'+esc(v[0])+'</td><td>'+esc(v[2])+'</td><td class="g'+grade(v)+'">'+esc(v[4]||grades[grade(v)])+'</td></tr>').join('')+'</tbody></table></article>';
 }).join('');
}
function draw(){
 const isLab=page==='records'||page==='charts';
 $('labs').hidden=!isLab;
 const out=$('content');
 out.className=['charts','imaging'].includes(page)?'cards':page;
 out.textContent='';$('count').textContent='';
 if(!loaded)return;
 const matches=r=>norm(r.join(' ')).includes(norm($('search').value));
 if(isLab){
  const selected=id=>new Set([...$(id).querySelectorAll('input:checked')].map(x=>x.value));
  const m=selected('markers'),g=selected('grades'),from=$('from').value,to=$('to').value;
  const rows=data.records.filter(r=>{
   const d=date(r[0]),v=grade(r);
   return matches(r)&&(!from||d>=from)&&(!to||d&&d<=to)&&(!m.size||m.has(r[1]))&&(!g.size||g.has(String(v))||g.has('0')&&[2,3].includes(v));
  });
  $('count').textContent=rows.length+' записа';
  out.innerHTML=page==='charts'?cards(rows):table(titles,rows);
 }else{
  let t=data[page];
  if(!t){out.textContent='За този раздел липсват данни в отговора на Apps Script.';return}
  let idx=t.headers.map((_,i)=>i).filter(i=>t.names[i]&&!['№ резултат','номер на резултат'].includes(t.names[i]));
  let rows=t.rows.filter(matches);
  $('count').textContent=rows.length+' записа';
  out.innerHTML=page==='imaging'?rows.map(r=>imaging(t,r)).join(''):table(idx.map(i=>t.headers[i]),rows.map(r=>idx.map(i=>r[i])));
 }
}
async function refresh(){
 $('refresh').disabled=true;$('status').textContent='Зареждане от Google Sheets…';
 try{
  let res;
  try { res=await fetch(API,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(25000)}); }
  catch(err){throw Error('Браузърът не получи отговор от Google. За частна таблица използвайте меню MCase в Google Sheets.')}
  if(!res.ok)throw Error('HTTP '+res.status);
  const raw=await res.text();
  if(raw.trim().startsWith('<'))throw Error('Получена е HTML страница. Проверете входа в Google и JSON отговора на doGet.');
  const d=JSON.parse(raw);
  const next={records:labs(d.laboratory??d.labs??d['Изследвания']??d)};
  for(let [k,keys] of Object.entries({imaging:['imaging','Образни изследвания'],timeline:['timeline','Хронология'],dictionary:['dictionary','Речник'],'medical-team':['team','Лекуващ екип'],'consultation-44':['consultation44','Преглед № 44']})){
   const part=keys.map(x=>d[x]).find(Boolean);
   if(part&&part.status!=='ERROR')try{next[k]=unpack(part)}catch{}
  }
  data=next;loaded=true;
  const old=new Set([...$('markers').querySelectorAll(':checked')].map(x=>x.value));
  $('markers').innerHTML=[...new Set(data.records.map(r=>r[1]))].sort((a,b)=>a.localeCompare(b,'bg')).map(v=>'<label><input type="checkbox" value="'+esc(v)+'" '+(old.has(v)?'checked':'')+'> '+esc(v)+'</label>').join('');
  draw();$('status').textContent='Обновено в '+new Date().toLocaleTimeString('bg-BG');
 }catch(e){$('status').textContent='Неуспешно зареждане. '+(e?.message||String(e))+(loaded?' Показани са предишните данни.':'');
 const link=document.createElement('a');
 link.href=API;link.target='_blank';link.rel='noopener noreferrer';
 link.textContent=' Отвори внедряването в Google ↗';
 $('status').append(link);
 }
 finally{$('refresh').disabled=false}
}
function toggle(open){
 menu.classList.toggle('open',open);$('toggle').textContent=open?'×':'☰';$('toggle').setAttribute('aria-expanded',String(open));if(!open)closeMenu();
}
function route(){
 const id=location.hash.slice(1);
 page=Object.hasOwn(pages,id)?id:'records';
 $('crumb').textContent='MCase / '+(['records','charts','imaging'].includes(page)?'Изследвания':page==='dictionary'?'Справочници':'Лечение');
 menu.querySelectorAll('a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('content').setAttribute('class',page);
 $('title').textContent=document.title=pages[page];
 $('search').value='';toggle(false);draw();window.scrollTo(0,0);
}
$('grades').innerHTML=grades.map((v,i)=>'<label class="g'+i+'"><input type="checkbox" value="'+i+'"> '+v+'</label>').join('');
$('toggle').onclick=()=>toggle(!menu.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('header')||e.target.closest('a'))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
$('filters').oninput=draw;
$('filters').onsubmit=e=>e.preventDefault();
$('filters').onreset=()=>setTimeout(draw);
$('refresh').onclick=refresh;
window.onhashchange=route;
route();refresh();
