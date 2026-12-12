'use strict';

let closedBeforePrinting = null;
function expandDossierForPrint() {
  if (closedBeforePrinting !== null) return;
  const root = document.body.classList.contains('printing-chronology')
    ? document.getElementById('key-events') : document.querySelector('.archive-home main');
  if (!root) return;
  closedBeforePrinting = [...root.querySelectorAll('details')].filter(section => !section.open);
  closedBeforePrinting.forEach(section => { section.open = true; });
}
function restoreDossierAfterPrint() {
  if (closedBeforePrinting !== null) {
    closedBeforePrinting.forEach(section => { section.open = false; });
    closedBeforePrinting = null;
  }
  document.body.classList.remove('printing-chronology');
}
function printChronology() {
  document.body.classList.add('printing-chronology');
  expandDossierForPrint();
  window.print();
}
window.addEventListener('beforeprint', expandDossierForPrint);
window.addEventListener('afterprint', restoreDossierAfterPrint);
for (const id of ['print-dossier','print-chronology']) {
  document.getElementById(id)?.addEventListener('click', printChronology);
}
