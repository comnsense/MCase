const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../script.js'),'utf8');
const body=source.slice(source.indexOf('function pointSelection148(rows){'),source.indexOf('function displayRows148'));
const sandbox={displayPoints148:'all',newestFirst:(a,b)=>b.day-a.day||b._pos-a._pos,mcDateText:d=>d>0,dateKey:d=>d,num:v=>v,Set,Number};
vm.createContext(sandbox);vm.runInContext(body,sandbox);
const rows=[{day:1,result:7,_pos:1},{day:2,result:2,_pos:2},{day:3,result:10,_pos:3},{day:4,result:6,_pos:4},{day:5,result:5,_pos:5},{day:5,result:5.5,_pos:6}];
function choose(mode,input=rows){sandbox.displayPoints148=mode;return Array.from(sandbox.pointSelection148(input),r=>r.result)}
assert.deepEqual(choose('all'),[5.5,5,6,10,2,7]);
assert.deepEqual(choose('extrema'),[5.5,10,2]);
assert.deepEqual(choose('lastPrevious'),[5.5,6]);
assert.deepEqual(choose('extrema',rows.slice(0,2)),[2,7]);
assert.deepEqual(choose('lastPrevious',rows.slice(-2)),[5.5]);
assert.deepEqual(choose('extrema',[]),[]);
assert.deepEqual(choose('extrema',[{day:1,result:2},{day:2,result:4},{day:3,result:NaN}]),[NaN,4,2]);
console.log('Production point selection: 7 checks passed');

const groupBody=source.slice(source.indexOf('function chartGroups155('),source.indexOf('function renderCharts('));
sandbox.pickKey=r=>r.marker+'|'+r.unit;
sandbox.alpha=(a,b)=>a.localeCompare(b);
vm.runInContext(groupBody,sandbox);
const sample=(marker,unit,n)=>Array.from({length:n},(_,i)=>({marker,unit,day:i+1,result:i+1}));
const all=[...sample('A','g/L',3),...sample('B','g/L',8),...sample('A','mmol/L',5),...sample('C','g/L',3)];
const displayed=all.filter(r=>r.day<=2);
assert.deepEqual(Array.from(sandbox.chartGroups155(displayed,all),g=>g[0].marker+'|'+g[0].unit),['B|g/L','A|mmol/L','A|g/L','C|g/L']);
console.log('Chart ranking by full filtered measurement count: PASS');
