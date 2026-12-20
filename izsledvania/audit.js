window.auditRows=(rows,skipped)=>{
 const root=$('issues'),seen=new Map(),groups=new Map();
 root.replaceChildren();
 function add(label,r){if(!groups.has(label))groups.set(label,[]);groups.get(label).push(r)}
 for(const r of rows){
 const key=JSON.stringify([r.day,r.marker,r.mat,r.kind,r.result,r.unit,r.source,r.nr,r.min,r.max]);
 if(seen.has(key))add('Възможни дубликати',seen.get(key)+' и '+r.row);else seen.set(key,r.row);
 if(!dateKey(r.day))add('Липсваща или неразчетена дата',r.row);
 if(!r.nr)add('Без № на резултат',r.row);
 if(/^[<>≤≥±+−-]?\s*\d+([.,]\d+)?$/.test(r.result)){
 if(!r.unit)add('Без единица',r.row);
 if(!r.min||!r.max)add('Без MIN или MAX',r.row);
 if(r.min&&r.max&&Number(r.min.replace(',','.'))>Number(r.max.replace(',','.')))add('MIN над MAX',r.row)
 }
 }
 root.append(E('p','Редове в Sheets · '+skipped+' пропуснати без показател или резултат. Някои полета може да са неприложими.'));
 for(const [label,list] of groups){const d=E('details');d.append(E('summary',label+' · '+list.length),E('p',list.join(', ')));root.append(d)}
 if(!groups.size&&!skipped)root.append(E('p','Няма открити несъответствия.'));
};
if(data.length)auditRows(data,0);
