const test=require('node:test');
const assert=require('node:assert/strict');
require('../symptoms.js');
const {presets,missing,matches}=globalThis.MCaseSymptoms;
test('Six symptom reports with distinct marker groups',()=>{
 assert.deepEqual(presets.map(p=>p.groups.map(g=>g[0]).join(' ')),['PLT MPV INR APTT Фибриноген','Hb RBC HCT Желязо Феритин CRP','K Na Ca Mg CK','Hb HCT RBC','Урея Na Глюкоза SpO₂','PLT INR APTT АН']);
 for(const p of presets)assert.deepEqual(missing(p,p.groups.map(g=>({marker:g[1],result:0}))),[]);
});
test('Match aliases and avoid unrelated markers',()=>{
 assert.deepEqual(missing(presets[3],[{marker:'HGB',result:98},{marker:'Еритроцити',mat:'Урина',result:1},{marker:'HCT',result:'—'}]),['HCT','RBC']);
 assert.ok(matches({marker:'SpO2'},presets[4].groups[3]));
 assert.ok(!matches({marker:'CK-MB'},presets[2].groups[4]));
 assert.ok(!matches({marker:'APTT индекс'},presets[0].groups[3]));
});
