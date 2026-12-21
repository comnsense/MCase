(()=>{
 const nav=document.querySelector('nav.mc-top56');
 if(!nav)return;
 const items=[
  [],
  [['Начало','main/#home'],['Следващи стъпки','main/#next-actions'],['Назначения и препоръки','main/#recommended-actions'],['Контролни прегледи','main/#visit-followups'],['Прегледи','main/hospitalizations.html#appointments'],['Консултации','main/hospitalizations.html#consultations'],['Хоспитализации','main/hospitalizations.html#hospitalizations']],
  [['Диагнози и лечение','main/#overview'],['Медицински находки','main/#findings-list'],['Хронология','main/#clinical-timeline'],['Турция · Образни изследвания','https://comnsense.github.io/MCase/old/turcia.html#imaging'],['Диализно лечение','main/dializa.html'],['Документи','main/#documents']],
  [['Лекуващ екип','main/ekip.html'],['Препоръчани специалисти','main/specialisti.html'],['Координация','main/coordinatori.html']]
 ];
 const create72=(tag,value='')=>{const el=document.createElement(tag);el.textContent=value;return el};
 const local72=false;
 const dialog72=document.getElementById('lex72')||create72('dialog');
 let search72,items72,summary72,entries72;
 if(!local72){
  dialog72.className='lex72';dialog72.id='lex72';dialog72.setAttribute('aria-labelledby','lexTitle72');
  const head=create72('div'),title=create72('h2','Речник на показателите'),done=create72('button','Затвори');
  title.id='lexTitle72';head.className='lexHead72';done.className='lexClose72';head.append(title,done);
  search72=create72('input');search72.type='search';search72.placeholder='Търси показател, синоним или обяснение…';search72.setAttribute('aria-label','Търси в речника');
  items72=create72('div');items72.className='lexResults72';
  summary72=create72('p');summary72.setAttribute('role','status');
  dialog72.append(head,search72,summary72,items72);document.body.append(dialog72);
  search72.oninput=()=>{
   if(!entries72)return;
   items72.replaceChildren();
   const q=search72.value.trim().toLowerCase();
   for(const d of entries72){
    if(!d.join(' ').toLowerCase().includes(q))continue;
    const card=create72('article'),ref=create72('a','Референтни стойности');

    ref.href='../rechnik/?q='+encodeURIComponent(d[0]);
    card.append(create72('small',[d[3],d[4],d[10]].filter(Boolean).join(' · ')),create72('h3',d[0]),create72('p',d[1]),ref);
    if(d[6]?.trim()){
     const note=create72('div');note.className='caseNote86';
     note.append(create72('strong','За случая'),create72('p',d[6].trim()));
     ref.before(note);
    }
    items72.append(card);
   }
   summary72.textContent=items72.childElementCount+' от '+entries72.length+' показателя';
  };
 }
 dialog72.querySelector('.lexClose72').onclick=()=>dialog72.close();
 dialog72.onclick=e=>{if(e.target===dialog72){
  const r=dialog72.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog72.close();
 }};
 const show72=async e=>{
  e.preventDefault();
  if(local72){window.openLex72();return}
  dialog72.showModal();search72.focus();
  if(entries72)return;
  summary72.textContent='Зареждане…';
  try{
   const response=await fetch('../rechnik/rechnik.tsv?v=55');
   const text=await response.text();
   if(!response.ok||!text.includes('\t')||/^\s*</.test(text))throw Error();
   entries72=text.split(/\r?\n/).slice(1).filter(Boolean).map(row=>row.split('\t')).sort((a,b)=>a[0].localeCompare(b[0],'bg'));
   search72.oninput();
  }catch{summary72.textContent='Речникът не се зареди. Затворете и опитайте отново.'}
 };
 const groups=[];
 function close(){
  for(const {button,list} of groups){button.setAttribute('aria-expanded','false');list.hidden=true}
 }
 nav.append(create72('a','Екип'));
 for(const [i,link] of [...nav.children].entries()){
  if(i===0){
   link.classList.add('app70');link.href='../izsledvania/#reports';
   link.textContent='Изследвания';
   const phone=link.cloneNode(true);phone.className='phoneApp70';
   nav.parentElement.firstElementChild.after(phone);
   const lex=create72('a','Речник');lex.className='jump72';
   lex.href='../izsledvania/#dictionary';lex.setAttribute('aria-haspopup','dialog');lex.onclick=show72;
   link.after(lex);
   continue;
  }
  const button=document.createElement('button'),list=document.createElement('div'),name=link.textContent.trim();
  button.type='button';button.textContent=['','Проследяване','Досие','Екип'][i];button.className='branch69';
  list.id='submenu69-'+i;list.className='links69';list.hidden=true;
  button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',list.id);
  for(const [title,path] of items[i]){
   const a=document.createElement('a');a.textContent=title;
   if(path.startsWith('https://')){
    a.href=path;a.target='_blank';a.rel='noopener noreferrer';
   }else a.href='../'+path;
   list.append(a);
  }
  groups.push({button,list});
  link.replaceWith(button,list);
  function show(){close();list.hidden=false;button.setAttribute('aria-expanded','true')}
  button.onclick=()=>list.hidden?show():close();
  button.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();show();list.firstElementChild.focus()}};
 }
 nav.classList.add('tree69');
 if(!document.getElementById('labMenu')&&!document.getElementById('menu67')){
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='toggle69';toggle.textContent='Меню';
  nav.id='siteNav69';toggle.setAttribute('aria-controls',nav.id);
  const expand=v=>toggle.setAttribute('aria-expanded',String(v));
  expand(false);nav.before(toggle);
  toggle.onclick=()=>expand(toggle.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{if(e.target!==toggle&&(!nav.contains(e.target)||e.target.closest('a')))expand(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){expand(false);toggle.focus()}});
 }
 nav.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const active=groups.find(g=>!g.list.hidden);
  if(active){e.stopPropagation();close();active.button.focus()}
 });
 document.addEventListener('click',e=>{
  if(!nav.contains(e.target)||e.target.closest('a')){
   close();
   if(nav.contains(e.target))document.getElementById('labMenu')?.setAttribute('aria-expanded','false');
  }
 });
 document.addEventListener('focusin',e=>{if(!nav.contains(e.target))close()});
})();
