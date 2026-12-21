document.addEventListener('DOMContentLoaded',()=>{const nav=document.getElementById('top');if(!nav)return;const sync=()=>document.documentElement.style.setProperty('--nav-height',nav.getBoundingClientRect().height+'px');sync();if('ResizeObserver' in window)new ResizeObserver(sync).observe(nav);window.addEventListener('resize',sync);document.addEventListener('keydown',e=>{if(e.key==='Escape')nav.querySelectorAll('details[open]').forEach(d=>d.open=false)});});
;
// Collapse entire timeline events, retaining original content and anchors.
document.querySelectorAll('#clinical-timeline article.timeline-event').forEach(article=>{
 const date=article.querySelector('.timeline-date'), title=article.querySelector('h3');
 if(!date||!title)return;
 const details=document.createElement('details');details.className='event-fold';
 const summary=document.createElement('summary');summary.append(date,title);details.append(summary);
 const body=document.createElement('div');body.className='event-body';while(article.firstChild)body.append(article.firstChild);details.append(body);article.append(details);
});
const $=id=>document.getElementById(id);function filter(q,sel,rows,count){const query=($(q)?.value||'').toLowerCase(),state=$(sel)?.value||'';let n=0;document.querySelectorAll(rows).forEach(r=>{let t=r.textContent.toLowerCase();r.hidden=!(t.includes(query)&&(!state||(r.dataset.status ? r.dataset.status===state : t.includes(state.toLowerCase()))||state==='!'&&r.classList.contains('critical')||state==='TR'&&r.id==='treatment-turkey'));if(!r.hidden)n++});if($(count))$(count).textContent=n+' записа'}function bind(q,s,r,c,reset){let f=()=>filter(q,s,r,c);$(q)?.addEventListener('input',f);$(s)?.addEventListener('change',f);$(reset)?.addEventListener('click',()=>{if($(q))$(q).value='';if($(s))$(s).value='';f()});}bind('search10','status10','.action-table tbody tr','count10','reset10');const timelineRows=[...document.querySelectorAll('#clinical-timeline article.timeline-event')];
const periods=[...document.querySelectorAll('#tlbar [data-month]')];
let period='',onlyCritical=false;
function visibleEvents(){return timelineRows.filter(r=>!r.hidden&&!r.classList.contains('route-hidden'))}
function syncFold(){
 const rows=visibleEvents();
 $('tlall').disabled=!rows.length;
 $('tlall').textContent=rows.length&&rows.every(r=>r.querySelector('.event-fold').open)?'Свий всички':'Разгъни всички'
}
function filterTimeline(){
 const query=$('tlSearch').value.toLowerCase().trim();
 periods.forEach(b=>b.setAttribute('aria-pressed',String(period===b.dataset.month)));
 $('criticalOnly').setAttribute('aria-pressed',String(onlyCritical));
 for(const r of timelineRows){
  const date=r.querySelector('.timeline-date').textContent;
  const match=!period||(period==='TR'?r.id==='treatment-turkey':date.includes('.'+period+'.2026'));
  r.hidden=!match||(onlyCritical&&!r.classList.contains('critical'))||!r.textContent.toLowerCase().replace(/\s+/g,' ').includes(query);
 }
 const n=visibleEvents().length,total=timelineRows.filter(r=>!r.classList.contains('route-hidden')).length;
 $('tln').textContent=n?n+' от '+total+' събития':'Няма съвпадащи събития';
 $('treatment-delays').hidden=!!query||onlyCritical||!!period&&period!=='11';
 document.querySelector('.hospital-team-links').hidden=!!query||onlyCritical||!!period||total!==timelineRows.length;
 syncFold();
}
function resetTimeline(){period='';onlyCritical=false;$('tlSearch').value='';filterTimeline()}
periods.forEach(b=>b.onclick=()=>{period=b.dataset.month;filterTimeline()});
$('criticalOnly').onclick=()=>{onlyCritical=!onlyCritical;filterTimeline()};
$('tlSearch').oninput=filterTimeline;
$('tlreset').onclick=resetTimeline;
$('tlall').onclick=()=>{
 const rows=visibleEvents(),open=rows.some(r=>!r.querySelector('.event-fold').open);
 rows.forEach(r=>r.querySelectorAll('details').forEach(d=>d.open=open));
 syncFold();
};
timelineRows.forEach(r=>r.querySelector('.event-fold').addEventListener('toggle',syncFold));
filterTimeline();

function reveal(){let e=document.getElementById(location.hash.slice(1));if(e){if(e.matches('.timeline-event')){const d=e.querySelector('.event-fold');if(d)d.open=true;}for(let p=e;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;e.scrollIntoView()}}window.addEventListener('hashchange',reveal);if(location.hash)reveal();
;
document.querySelectorAll('#primary4 details').forEach(d=>{d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('#primary4 details').forEach(o=>{if(o!==d)o.open=false})});d.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>d.open=false))});document.addEventListener('click',e=>{if(!e.target.closest('#primary4'))document.querySelectorAll('#primary4 details').forEach(d=>d.open=false)});
// Independent views, preserving original content nodes.
(()=>{const ids=['home','meds','findings-list','directory','clinical-timeline','care'];const roots=ids.map($).filter(Boolean);const timeline=$('clinical-timeline');const events=[...timeline.querySelector('.timeline').children];const care=$('care');const groups={treatment:['treatment-turkey','rt-start','rt-continuation','oncology-review'],dialysis:['acute-kidney-injury','catheter-fever','crrt','vascular-surgery','nephrology-review'],stays:['acute-kidney-injury','respiratory-crisis-2','pleural-drainage','icu-readmission','crrt','icu-discharge','vascular-surgery','respiratory-crisis-3','discharge-risk']};function show(){if(location.hash==='#medical-management'){location.replace('coordinatori.html#medical-management');return}const hash=decodeURIComponent(location.hash.slice(1)||'home');if(["care","medical-team", "roles", "radev", "treatment-profiles", "treatment-profiles-title", "doctor-koleva", "oncology", "koleva", "deliyska-doctor-profile", "deliyska", "deliyska-profile", "doctor-chervenkov", "doctor-ilchev", "doctor-sonya-ilcheva", "doctor-hadzhieva", "doctor-minchev", "doctor-plachkov", "doctor-kaleva", "doctor-angelov", "doctor-gunduz", "tokuda-treating-doctors", "team-497", "team-9346", "team-23832", "team-39934", "team-24789", "icu-team-23-01", "vascular-team-04"].includes(hash)){location.replace('ekip.html#'+hash);return}if(["appointments", "visit-nephrology", "consultation-44", "visit-thorax", "visit-cardio", "visit-rt-0211", "visit-2710", "visit-2610", "visit-rt-2110", "visit-nzis", "consultations"].includes(hash)){location.replace('hospitalizations.html#'+hash);return}document.querySelectorAll('.mc52nav a').forEach(a=>a.toggleAttribute('data-current',a.hash==='#'+hash));if(['multidisciplinary-team', 'nephrology-team', 'cardiology-team', 'pulmonology-team', 'thoracic-surgery-team', 'vascular-surgery-team', 'hematology-team', 'oncology-team', 'radiotherapy-team', 'neurology-team', 'clinical-pharmacology-team', 'nutrition-team'].includes(hash)){location.replace('coordinatori.html');return}if(hash==='actions4'){location.replace('#case-links');return}if(hash==='stays'||hash==='alternativi'){location.replace(hash==='stays'?'hospitalizations.html':'specialisti.html');return}$('ngs').hidden=!['treatment','ngs'].includes(hash);const target=$(hash);for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;let route=hash==='ngs'?'treatment':groups[hash]?hash:roots.find(r=>r===target||r.contains(target))?.id||'home';roots.forEach(r=>{r.hidden=false;r.classList.toggle('route-hidden',!(r.id===route||groups[route]&&r===timeline||route==='treatment'&&r.id==='meds'))});events.forEach(e=>e.classList.toggle('route-hidden',!!groups[route]&&!groups[route].includes(e.id)));$('landing').classList.toggle('route-hidden',!roots.some(r=>$('landing').contains(r)&&!r.classList.contains('route-hidden')));document.querySelector('main').classList.toggle('route-hidden',route!=='care'&&route!=='clinical-timeline'&&!groups[route]);if(route==='clinical-timeline'||groups[route]){
 if(target?.closest('.timeline-event')||groups[route])resetTimeline();else filterTimeline()
}if(route==='home'&&(!target||target.id==='home'))window.scrollTo(0,0);else if(hash==='ngs')target.scrollIntoView();else if(groups[route])timeline.scrollIntoView();else if(target)target.scrollIntoView();}window.addEventListener('hashchange',show);show();})();

const delays=$('treatment-delays');if(delays){const h=delays.querySelector('h2,h3,h4');if(h){const d=document.createElement('details'),s=document.createElement('summary');s.textContent=h.textContent;h.remove();d.append(s);while(delays.firstChild)d.append(delays.firstChild);delays.append(d)}}

document.querySelector('#dialysis-resources a[href="#clinical-pathways"]')?.addEventListener('click', () => {
  const panel = document.getElementById('clinical-pathways')?.closest('details');
  if (panel) panel.open = true;
});
