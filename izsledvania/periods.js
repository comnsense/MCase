(()=>{
 const root=$('compare'), tableView=window.renderCompare,resetTable=window.resetComparison;
 let key='',ranges=null,sources=[null,null];
 const origin=p=>String(p.row.source||'').trim();
 const iso=t=>new Date(t).toISOString().slice(0,10);
 const bg=t=>iso(t).split('-').reverse().join('.');
 const label=k=>JSON.parse(k).filter(Boolean).join(' · ');
 const graphs=()=>location.hash==='#compare-graphs';
 const make=(tag,cls,text)=>{const e=E(tag,text);e.className=cls;return e};
 window.compareSeries=k=>{
  key=k;ranges=null;
  location.hash='compare-graphs';
  window.scrollTo(0,0);
 };
 window.resetComparison=()=>{
  if(!graphs())return resetTable();
  ranges=null;window.renderCompare();
 };
 function tabs(){
  const nav=make('nav','period-switch');nav.setAttribute('aria-label','Вид на сравнението');
  for(const [hash,title] of [['#compare','Таблица'],['#compare-graphs','Две графики']]){
   const a=E('a',title);a.href=hash;
   if(hash===location.hash)a.setAttribute('aria-current','page');
   nav.append(a);
  }
  root.prepend(nav);
 }
 function defaults(rows){
  const days=[...new Set(rows.map(r=>r.time))];
  const n=days.length,half=Math.min(7,Math.ceil(n/2));
  if(n===1)return [[iso(days[0]),iso(days[0])],['','']];
  const split=Math.max(1,n-half);
  return [[iso(days[Math.max(0,split-half)]),iso(days[split-1])],[iso(days[split]),iso(days[n-1])]];
 }
 function plot(host,points,span,limits,index,unit){
  host.replaceChildren();
  if(!span.every(Boolean)){host.append(E('p','Избери начална и крайна дата.'));return}
  if(span[0]>span[1]){host.append(E('p','Началната дата е след крайната.'));return}
  if(!points.length){host.append(E('p','Няма числови резултати за избрания източник и период.'));return}
  const [lo,hi]=limits,[start,end]=span.map(d=>Date.parse(d+'T00:00:00Z'));
  const color=index?'#495ca7':'#087b80';
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const el=(name,attrs,text,parent=svg)=>{
   const n=document.createElementNS(ns,name);
   Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));
   if(text!==undefined)n.textContent=text;
   parent.append(n);return n;
  };
  svg.setAttribute('viewBox','0 0 480 238');svg.setAttribute('role','group');
  svg.setAttribute('aria-label',label(key)+' · '+bg(start)+' – '+bg(end));
  const l=76,r=458,t=18,b=202;
  const x=v=>start===end?(l+r)/2:l+(r-l)*(v-start)/(end-start);
  const y=v=>b-(b-t)*(v-lo)/(hi-lo);
  const fmt=v=>v.toLocaleString('bg-BG',{maximumSignificantDigits:6});
  for(let i=0;i<5;i++){
   const v=lo+(hi-lo)*i/4;
   el('line',{x1:l,x2:r,y1:y(v),y2:y(v),stroke:'#dbe7ec','stroke-dasharray':'4 4'});
   el('text',{x:l-8,y:y(v)+4,'text-anchor':'end'},fmt(v));
  }
  if(start===end)el('text',{x:x(start),y:227,'text-anchor':'middle'},bg(start));
  else{
   el('text',{x:l,y:227},bg(start));
   el('text',{x:r,y:227,'text-anchor':'end'},bg(end));
   if(end-start>=4*86400000)el('text',{x:(l+r)/2,y:227,'text-anchor':'middle'},bg((start+end)/2).slice(0,5));
  }
  const days=new Map();
  for(const p of points){if(!days.has(p.time))days.set(p.time,[]);days.get(p.time).push(p)}
  const description=make('div','period-value');description.setAttribute('aria-live','polite');
  const selectDay=time=>{
   const rows=days.get(time);
   description.replaceChildren(E('strong',bg(time)),E('span',rows.map(p=>p.row.result+' '+unit).join(' / ')));
  };
  selectDay(points.at(-1).time);
  const coords=points.map(p=>[x(p.time),y(p.value)]);
  if(coords.length>1)el('polyline',{points:coords.map(c=>c.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':2.6,'stroke-linejoin':'round'});
  points.forEach((p,i)=>{
   const [cx,cy]=coords[i],title=bg(p.time)+' · '+p.row.result+' '+unit;
   const dot=el('circle',{cx,cy,r:4.7,stroke:'white','stroke-width':1.4,fill:color,role:'button',tabindex:'0','aria-label':title});
   el('title',{},title,dot);
   dot.onclick=dot.onfocus=dot.onmouseenter=()=>selectDay(p.time);
   dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectDay(p.time)}};
  });
  const list=make('details','period-readings');
  list.append(E('summary','Всички резултати ('+points.length+')'));
  for(const p of points){
   const line=E('div');line.append(E('span',bg(p.time)),E('strong',p.row.result+' '+unit),E('small',p.row.source||p.row.doc||''));list.append(line);
  }
  host.append(description,svg,list);
 }
 window.renderCompare=()=>{
  if(!graphs()){tableView();tabs();return}
  root.replaceChildren();tabs();
  if(!data.length)return;
  $('status').textContent='';
  const series=new Map();
  for(const row of data){
   const value=num(row.result);
   if(!Number.isFinite(value)||!mcDateText(row.day))continue;
   const k=pickKey(row);
   if(!series.has(k))series.set(k,[]);
   series.get(k).push({row,value,time:dateKey(row.day)});
  }
  if(!series.size){root.append(E('p','Няма числови резултати с дата.'));return}
  const keys=[...series.keys()].sort((a,b)=>alpha(label(a),label(b)));
  if(!series.has(key)){
   key=keys.reduce((a,b)=>series.get(a).length>=series.get(b).length?a:b);
   ranges=null;
  }
  const controls=make('div','period-controls'),choose=E('label','Показател'),select=E('select');
  for(const k of keys)select.add(new Option(label(k),k));
  select.value=key;choose.append(select);
  const reset=E('button','Автоматични периоди');reset.type='button';
  reset.onclick=()=>{ranges=null;window.renderCompare()};
  select.onchange=()=>{key=select.value;window.renderCompare()};
  controls.append(choose,reset);
  const rows=series.get(key).sort((a,b)=>a.time-b.time);
  const origins=[...new Set(rows.map(origin))].sort((a,b)=>a&&b?alpha(a,b):a?-1:1);
  if(!ranges){ranges=defaults(rows);sources=[null,null]}
  const bySource=E('button','По източник');
  bySource.type='button';
  bySource.onclick=()=>{
   sources=[origins[0],origins[1]??null];
   ranges=[0,1].map(()=>[iso(rows[0].time),iso(rows.at(-1).time)]);
   window.renderCompare();
  };
  controls.append(bySource);
  const unit=JSON.parse(key)[1]||'',grid=make('div','period-grid'),hosts=[];
  root.append(controls,make('p','period-hint','Данни от '+bg(rows[0].time)+' до '+bg(rows.at(-1).time)+' · Еднаква скала на стойностите'+(unit?' ('+unit+')':'')),grid);
  function draw(){
   const sets=ranges.map(([from,to],i)=>rows.filter(p=>(sources[i]===null||origin(p)===sources[i])&&from&&to&&from<=iso(p.time)&&iso(p.time)<=to));
   const values=sets.flat().map(p=>p.value);
   const min=Math.min(...values),max=Math.max(...values),pad=(max-min)*.1||Math.abs(min)*.1||1;
   sets.forEach((pts,i)=>plot(hosts[i],pts,ranges[i],[min-pad,max+pad],i,unit));
  }
  for(const i of [0,1]){
   const card=make('article','period-card'),form=make('div','period-dates'),host=make('div','period-chart');
   const name='Графика '+(i+1);
   const sourceLabel=make('label','period-source','Източник'),source=E('select');
   source.setAttribute('aria-label',name+' · Източник');
   source.add(new Option('Всички източници',''));
   const choices=origins.slice();
   if(sources[i]!==null&&!choices.includes(sources[i]))choices.push(sources[i]);
   for(const v of choices)source.add(new Option((v||'Без посочен източник')+(origins.includes(v)?'':' · няма данни'),JSON.stringify(v)));
   source.value=sources[i]===null?'':JSON.stringify(sources[i]);
   source.onchange=()=>{sources[i]=source.value?JSON.parse(source.value):null;draw()};
   sourceLabel.append(source);
   const full=E('button','Всички дати');full.type='button';
   full.onclick=()=>{ranges[i]=[iso(rows[0].time),iso(rows.at(-1).time)];window.renderCompare()};
   for(const j of [0,1]){
    const title=j?'До':'От',field=E('label',title),input=E('input');
    input.type='date';input.value=ranges[i][j];input.setAttribute('aria-label',name+' · '+title);
    input.onchange=()=>{ranges[i][j]=input.value;draw()};
    field.append(input);form.append(field);
   }
   card.append(E('h3',name),sourceLabel,form,full,host);grid.append(card);hosts.push(host);
  }
  draw();
 };
 if(view==='compare')window.renderCompare();
})();
