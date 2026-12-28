(function(root){
 'use strict';
 function select(rows,value,newestFirst){
  const sorted=rows.filter(r=>Number.isFinite(value(r))).sort(newestFirst);
  if(!sorted.length)return [];
  const last=sorted[0];let min=last,max=last;
  for(const r of sorted){if(value(r)<value(min))min=r;if(value(r)>value(max))max=r}
  return [...new Set([last,min,max])].sort(newestFirst);
 }
 function choose(rows,value,newestFirst,mode,date){
  if(mode==='all')return [...rows].sort(newestFirst);
  const dated=rows.filter(r=>Number.isFinite(date(r))&&date(r)!==0).sort(newestFirst);
  if(!dated.length)return [];
  if(mode==='lastPrevious'){
   const last=dated[0],previous=dated.find(r=>date(r)<date(last));
   return previous?[last,previous]:[last];
  }
  const last=dated[0],extrema=select(dated,value,newestFirst);
  // A nonnumeric last result is still a real record; never promote an older value to "Last".
  if(!Number.isFinite(value(last))){
   const numeric=dated.filter(r=>Number.isFinite(value(r)));
   if(!numeric.length)return [last];
   let min=numeric[0],max=min;
   for(const r of numeric){if(value(r)<value(min))min=r;if(value(r)>value(max))max=r}
   return [...new Set([last,min,max])].sort(newestFirst);
  }
  return extrema;
 }
 const api={select,choose};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.MCasePoints149=api;
})(globalThis);
