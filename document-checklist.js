'use strict';

const documentChecklist = document.getElementById('document-checklist');
const documentProgress = document.getElementById('document-checklist-progress');
const checklistItems = [...documentChecklist.querySelectorAll('input[type="checkbox"]')];
const checklistKey = 'mcase-tokuda-documents-2026-12';

function updateDocumentProgress() {
  const checked = checklistItems.filter(item => item.checked);
  documentProgress.textContent = checked.length + '/' + checklistItems.length;
  documentProgress.setAttribute('aria-label', checked.length + ' от ' + checklistItems.length + ' отметнати документа');
  return checked.map(item => item.name);
}

try {
  const saved = JSON.parse(localStorage.getItem(checklistKey) || '[]');
  if (Array.isArray(saved)) checklistItems.forEach(item => { item.checked = saved.includes(item.name); });
} catch {}

updateDocumentProgress();
documentChecklist.addEventListener('change', () => {
  const checked = updateDocumentProgress();
  try { localStorage.setItem(checklistKey, JSON.stringify(checked)); } catch {}
});
