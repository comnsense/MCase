(function(root){
 'use strict';
 function select(rows,value,newestFirst){
  const sorted=rows.filter(r=>Number.isFinite(value(r))).sort(newestFirst);
  if(!sorted.length)return [];
  const last=sorted[0];let min=last,max=last;
  for(const r of sorted){if(value(r)<value(min))min=r;if(value(r)>value(max))max=r}
  return [...new Set([last,min,max])].sort(newestFirst);
 }
 const api={select};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.MCaseExtrema=api;
})(globalThis);
