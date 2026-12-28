/* A separate, print-only document: preserve the filters and on-screen disclosure state. */
(() => {
 const timeline = document.getElementById('clinical-timeline');
 const button = document.getElementById('timelinePrint');
 const mode = document.getElementById('timelinePrintMode');
 if (!timeline || !button || !mode) return;
 let sheet;
 const visible = el => !el.hidden && !el.classList.contains('route-hidden');
 const clean = (source, printMode) => {
   const copy = source.cloneNode(true);
   copy.querySelectorAll('[hidden],.route-hidden,button,input,select,footer,.mc-footer,.hospital-team-links').forEach(el => el.remove());
   // Omit bibliographic/source blocks, preserving medical facts and caveats in mixed blocks.
   for (const note of copy.querySelectorAll('.clinical-source')) {
     const text = note.textContent.replace(/\s+/g,' ').trim();
     if (note.querySelector('h4') || text.startsWith('Клинично значение')) {
       note.classList.replace('clinical-source','clinical-note');
     } else if (text.includes('eGFR е лабораторно')) {
       note.textContent = text.slice(text.indexOf('eGFR е лабораторно'));
       note.classList.replace('clinical-source','clinical-note');
     } else if (text.includes('Максималното АН')) {
       note.textContent = text.slice(text.indexOf('Максималното АН'));
       note.classList.replace('clinical-source','clinical-note');
     } else if (text.includes('основен код C34.2')) {
       note.textContent = 'Основен код C34.2 и на двете дати. На 02.11 е вписан и N18.9 — неуточнена хронична бъбречна недостатъчност.';
       note.classList.replace('clinical-source','clinical-note');
     } else if (text.startsWith('Разликата следва да се уточни')) {
       note.textContent = 'Разликата следва да се уточни по оригиналната документация от Турция.';
       note.classList.replace('clinical-source','clinical-note');
     } else {
       note.remove();
     }
   }
   for (const note of copy.querySelectorAll('.clinical-note')) {
     for (const child of note.childNodes) {
       if (child.nodeType === 3) child.textContent = child.textContent.replace(/\s*Източник · „[^“]+“\.?/g,'');
     }
   }
   // Source-only hyperlinks are unnecessary on paper; keep other linked text as plain text.
   for (const a of copy.querySelectorAll('a')) {
     const label = a.textContent.trim();
     if (a.matches('.epicrisis-link') || /^(Виж (епикриза|записите|документ)|Подробности$|Турция · Образни изследвания$)/i.test(label)) {
       const p = a.parentElement;
       a.remove();
       if (p?.matches('p') && !p.textContent.trim() && !p.children.length) p.remove();
     } else a.replaceWith(...a.childNodes);
   }
   // Replace native disclosures with static blocks; browser print engines differ in handling closed details.
   for (const fold of [...copy.querySelectorAll('details')]) {
     if (!copy.contains(fold)) continue;
     const summary = fold.querySelector(':scope > summary');
     const expanded = printMode === 'full' || (printMode === 'current' && fold.open);
     const block = document.createElement('div');
     block.className = fold.classList.contains('event-fold') ? 'print-event-fold' : 'print-detail';
     if (summary) {
       const title = document.createElement('div');
       title.className = fold.classList.contains('event-fold') ? 'print-event-title' : 'print-detail-title';
       title.append(...summary.childNodes);
       block.append(title);
       summary.remove();
     }
     if (expanded) block.append(...fold.childNodes);
     fold.replaceWith(block);
   }
   [copy,...copy.querySelectorAll('[id]')].forEach(el => el.removeAttribute('id'));
   return copy;
 };
 const prepare = () => {
   if (sheet || !visible(timeline)) return;
   const printMode = mode.value;
   sheet = document.createElement('section');
   sheet.id = 'timeline-print-sheet';
   sheet.setAttribute('aria-hidden','true');
   const title = document.createElement('h1');
   title.textContent = 'Клинична хронология';
   sheet.append(title);
   const count = document.createElement('p');
   count.className = 'print-count';
   const events = [...timeline.querySelectorAll('.timeline > article.timeline-event')].filter(visible);
   count.textContent = events.length + ' събития · ' + mode.selectedOptions[0].textContent;
   sheet.append(count);
   const note = timeline.querySelector(':scope > small');
   if (note && printMode !== 'compact') sheet.append(clean(note,printMode));
   const ngs = timeline.querySelector('#ngs');
   if (ngs && visible(ngs) && printMode !== 'compact') sheet.append(clean(ngs,printMode));
   for (const entry of timeline.querySelector('.timeline').children) {
     if (!visible(entry)) continue;
     if (printMode === 'compact' && !entry.matches('article.timeline-event')) continue;
     sheet.append(clean(entry,printMode));
   }
   document.body.append(sheet);
   document.body.classList.add('mc-print-timeline');
 };
 const restore = () => {
   sheet?.remove();
   sheet = null;
   document.body.classList.remove('mc-print-timeline');
 };
 window.addEventListener('beforeprint',prepare);
 window.addEventListener('afterprint',restore);
 mode.addEventListener('change',restore);
 button.addEventListener('click',() => {
   restore();
   prepare();
   try { window.print(); } catch (e) { restore(); throw e; }
 });
})();
