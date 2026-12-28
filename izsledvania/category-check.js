(function(){
'use strict';
const C=window.MCaseCategories, el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const button=el('button','Проверка на категории');button.type='button';button.id='categoryCheckFooter';button.className='category-check-footer';button.title='Проверка на категория без добавяне на медицински запис';
const host=document.querySelector('footer.investigations-footer');if(!host)return;host.append(button);
const dlg=el('dialog');dlg.id='categoryCheckDialog';dlg.className='lex72';dlg.setAttribute('aria-labelledby','categoryCheckTitle');dlg.innerHTML='<div class="lexHead72"><h2 id="categoryCheckTitle">Проверка на категории</h2><form method="dialog"><button class="lexClose72">Затвори</button></form></div><div style="padding:12px"><p>Тест на речника, без запис в Google Sheets.</p><label>Показател<input id="catTestMarker" placeholder="Например HGB" type="text"></label><label>Материал<input id="catTestMaterial" placeholder="Кръв / Урина" type="text"></label><div id="catExamples" style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0"></div><p id="catTestResult" role="status"></p><details><summary id="catReviewTitle">За класифициране</summary><div id="catReviewList"></div></details></div>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id),m=q('catTestMarker'),mat=q('catTestMaterial'),result=q('catTestResult');
function preview(){result.textContent=m.value.trim()?C.classify({marker:m.value,mat:mat.value}).join(' · '):'Въведете показател.'}
m.oninput=mat.oninput=preview;
for(const [name,material] of [['Хемоглобин (HGB)','Кръв'],['Креатинин','Урина'],['ТЕСТ-X99','Кръв'],['Неизвестен тест ABC','']]){
 const b=el('button',name);b.type='button';b.onclick=()=>{m.value=name;mat.value=material;preview()};q('catExamples').append(b);
}
button.onclick=()=>{
 const items=[...allRows92,...otherSheets.flatMap(([name,g])=>g.slice(1).map(row=>C.rawRow(g[0],row,name)))];
 const bad=new Map();for(const r of items){if(r.marker&&C.classify(r).includes(C.review)){const k=[r.marker,r.mat,r.kind].filter(Boolean).join(' · ');bad.set(k,(bad.get(k)||0)+1)}}
 const list=q('catReviewList');list.replaceChildren();q('catReviewTitle').textContent='За класифициране · '+bad.size+' наименования';
 if(!bad.size)list.append(el('p','Няма некласифицирани наименования в заредените записи.'));
 for(const [k,n] of [...bad].sort((a,b)=>a[0].localeCompare(b[0],'bg')))list.append(el('p',k+' · '+n+' записа'));
 m.value='';mat.value='';preview();dlg.showModal();
};
})();
