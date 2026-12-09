'use strict';

const printableSections = [...document.querySelectorAll('.archive-home main details')];
let closedBeforePrinting = null;

function expandDossierForPrint() {
  if (closedBeforePrinting !== null) return;
  closedBeforePrinting = printableSections.filter(section => !section.open);
  closedBeforePrinting.forEach(section => { section.open = true; });
}

function restoreDossierAfterPrint() {
  if (closedBeforePrinting === null) return;
  closedBeforePrinting.forEach(section => { section.open = false; });
  closedBeforePrinting = null;
}

window.addEventListener('beforeprint', expandDossierForPrint);
window.addEventListener('afterprint', restoreDossierAfterPrint);
document.getElementById('print-dossier').addEventListener('click', () => window.print());
