(()=>{
 const clean=()=>document.getElementById('paper90')?.remove();
 function appendTable(host,table){
  const limit=table.classList.contains('by-source')?2:1;
  const count=table.rows[0]?.cells.length||0;
  if(count<=7||!table.classList.contains('compare-table')){host.append(table);return}
  for(let start=limit;start<count;start+=7-limit){
   const part=table.cloneNode(false);
   for(const group of table.children){
    const target=group.cloneNode(false);
    for(const row of group.rows){
     const line=target.insertRow();
     [...row.cells].forEach((cell,i)=>{
      if(i<limit||(i>=start&&i<start+7-limit))line.append(cell.cloneNode(true));
     });
    }
    part.append(target);
   }
   host.append(part);
  }
 }
 function prepare(){
  clean();
  const out=document.createElement('section');out.id='paper90';
  const copy=node=>{if(node)out.append(node.cloneNode(true))};
  const source=document.getElementById(view);
  if(!source)return;
  if(document.querySelector('#detail74[open]')){
   copy(document.getElementById('title74'));copy(document.querySelector('#readings74 table'));
  }else if(document.querySelector('#zoomDialog[open]')){
   copy(document.querySelector('#zoomContent article'));
  }else if(view==='reports'){
   const t=document.createElement('table'),head=t.createTHead(),body=t.createTBody();
   source.querySelectorAll('#series74 .head74,#series74 .series74').forEach(row=>{
    const header=row.classList.contains('head74'),tr=(header?head:body).insertRow();
    for(const item of row.children){
     const cell=document.createElement(header?'th':'td');cell.append(item.cloneNode(true));tr.append(cell);
    }
   });
   if(body.rows.length){const caption=t.createCaption();const range=p=>[p+'From74',p+'To74'].map(id=>document.getElementById(id).value.split('-').reverse().join('.')).join(' – ');caption.textContent='Период А: '+range('a')+' / Период Б: '+range('b');out.append(t);}
  }else if(view==='compare'){
   const t=source.querySelector('.compare-table');
   if(t)appendTable(out,t.cloneNode(true));
  }else{
   source.querySelectorAll('article:not(article article),.chart-group-heading,.period71 details[open] .mini').forEach(copy);
  }
  out.querySelectorAll('.tile71>button:first-child').forEach(btn=>{
   const title=document.createElement('h3');title.textContent=btn.textContent;btn.replaceWith(title);
  });
  out.querySelectorAll('.phone-readings').forEach(el=>el.replaceWith(el.querySelector('.mini')));
  out.querySelectorAll('button,select,input,.tools74,dialog,[hidden],.mc-edit-record').forEach(el=>el.remove());
  out.querySelectorAll('table').forEach(t=>{
   const headers=[...(t.tHead?.rows[0]?.cells||[])];
   for(let i=headers.length-1;i>=0;i--){
    if(/^(Инфо|Действие|Редактирай|Действия|)$/.test(headers[i].textContent.trim()))
     for(const r of t.rows)r.cells[i]?.remove();
   }
  });
  out.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  if(!out.children.length)out.textContent='Няма резултати за печат.';
  document.body.append(out);
 }
 addEventListener('beforeprint',prepare);
 addEventListener('afterprint',clean);
})();
