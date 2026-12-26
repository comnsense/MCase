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
 function formatReport(table){
  const columns=table.tHead.rows[0].cells.length;
  const widths=columns===6?[24,14,14,14,11,23]:[27,16,16,13,28];
  const group=document.createElement('colgroup');
  for(const width of widths){
   const col=document.createElement('col');col.style.width=width+'%';group.append(col);
  }
  table.prepend(group);table.className='period94';
  const date=id=>document.getElementById(id).value.split('-').reverse().join('.');
  const range=prefix=>[...new Set([date(prefix+'From74'),date(prefix+'To74')])].join(' – ');
  const row=table.tHead.insertRow(0),title=document.createElement('th');
  title.colSpan=columns;title.className='ranges94';
  title.textContent='Период А   '+range('a')+'     /     Период Б   '+range('b');
  row.append(title);
 }
 function prepare(){
  clean();
  const out=document.createElement('section');out.id='paper90';
  const copy=node=>{if(node)out.append(node.cloneNode(true))};
  const source=document.getElementById(view);
  if(!source)return;
  if(document.querySelector('#records96[open]')&&!document.querySelector('#detail74[open]')){copy(document.querySelector('#records96 h2'));document.querySelectorAll('#records96 .grid96 h3,#records96 .grid96 table').forEach(copy)}else if(document.querySelector('#detail74[open]')){
   out.className='profilePrint99';
   const intro=document.createElement('div');intro.className='intro99';
   intro.append(document.getElementById('title74').cloneNode(true));
   const summary=document.getElementById('summary96').cloneNode(true);
   summary.querySelectorAll('button,.pointdetail,[hidden]').forEach(n=>n.remove());
   intro.append(summary);out.append(intro);
   const measurements=document.querySelector('#readings74 table');
   if(measurements){
    const t=measurements.cloneNode(true);
    if(t.tHead.rows[0].cells.length>5)out.classList.add('wide99');
    if(t.tBodies[0].rows.length<=28)out.classList.add('short99');
    out.append(t)
   }else copy(document.getElementById('readings74'));
  }else if(document.querySelector('#zoomDialog[open]')){
   copy(document.querySelector('#zoomContent article'));
  }else if(document.querySelector('#detail[open]')){
   copy(document.getElementById('details'));
  }else if(view==='overview'){source.querySelectorAll('h2,h3,table').forEach(copy);out.querySelectorAll('button').forEach(b=>b.replaceWith(b.textContent))}else if(view==='reports'){
   const t=document.createElement('table'),head=t.createTHead(),body=t.createTBody();
   source.querySelectorAll('#series74 .head74,#series74 .series74').forEach(row=>{
    const header=row.classList.contains('head74'),tr=(header?head:body).insertRow();
    for(const item of row.children){
     const cell=document.createElement(header?'th':'td');cell.append(item.cloneNode(true));tr.append(cell);
    }
   });
   if(body.rows.length){formatReport(t);out.append(t)}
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
  out.querySelectorAll('button.sort98').forEach(b=>b.replaceWith(b.textContent));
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
