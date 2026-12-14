'use strict';

const markerPreview = document.getElementById('marker-preview');
const previewContent = document.getElementById('preview-content');
let previewState;

function restoreMarker() {
  if (!previewState) return;
  const { card, placeholder, resultTable, tableWasOpen, opener } = previewState;
  previewState = undefined;
  resultTable.open = tableWasOpen;
  placeholder.replaceWith(card);
  opener.focus();
}

window.closeMarkerPreview = () => {
  if (!markerPreview.open) return;
  markerPreview.close();
  restoreMarker();
};

document.getElementById('cards').addEventListener('click', event => {
  const opener = event.target.closest('.view-marker');
  if (!opener) return;
  const card = opener.closest('article');
  const resultTable = card.querySelector('details');
  const placeholder = document.createComment('marker position');
  previewState = { card, placeholder, resultTable, tableWasOpen: resultTable.open, opener };
  card.replaceWith(placeholder);
  previewContent.append(card);
  resultTable.open = true;
  markerPreview.showModal();
  markerPreview.scrollTop = 0;
});

document.getElementById('close-preview').onclick = window.closeMarkerPreview;
// Print only the currently opened indicator, including its graph and result records.
function clearMarkerPrint() {
  document.getElementById('marker-print-sheet')?.remove();
  document.body.classList.remove('marker-preview-print');
}
document.getElementById('print-marker-preview').addEventListener('click', () => {
  const current = previewContent.querySelector('article');
  if (!current) return;
  clearMarkerPrint();
  const sheet = document.createElement('section');
  sheet.id = 'marker-print-sheet';
  const copy = current.cloneNode(true);
  copy.querySelectorAll('details').forEach(detail => detail.open = true);
  copy.querySelectorAll('button').forEach(button => button.remove());
  // Preserve SVG reference IDs within the cloned graph if present; the original is hidden in print.
  sheet.append(copy);
  document.body.append(sheet);
  document.body.classList.add('marker-preview-print');
  window.print();
});
window.addEventListener('afterprint', clearMarkerPrint);

markerPreview.addEventListener('close', () => {
  if (!markerPreview.open) restoreMarker();
});
markerPreview.addEventListener('click', event => {
  if (event.target === markerPreview) window.closeMarkerPreview();
});

const loadedResults = document.getElementById('loaded-results');
function showLoadedResults() {
  if (!loadedResults.open) loadedResults.showModal();
}
document.getElementById('open-loaded-results').addEventListener('click', showLoadedResults);

function openLinkedResults(hash) {
  if (hash === '#loaded-results') showLoadedResults();
  if (hash === '#dnevnik') document.getElementById('dnevnik').open = true;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link?.pathname === location.pathname) openLinkedResults(link.hash);
});
window.addEventListener('hashchange', () => openLinkedResults(location.hash));
openLinkedResults(location.hash);
