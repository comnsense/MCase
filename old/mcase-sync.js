'use strict';

const refreshResults = document.getElementById('refresh-results');
const onlineStatus = document.getElementById('online-status');
const syncHistoryKey = 'mcase-sheet-sync-status-v1';
const syncTime = new Intl.DateTimeFormat('bg-BG', { dateStyle: 'short', timeStyle: 'medium' });
const statusLabels = {
  success: 'Синхронизацията е успешна',
  partial: 'Синхронизацията е частично успешна',
  error: 'Синхронизацията е неуспешна',
};
let syncHistory = {};

try {
  const saved = JSON.parse(localStorage.getItem(syncHistoryKey) || 'null');
  if (saved && typeof saved === 'object') syncHistory = saved;
  if (!syncHistory.labSuccess) {
    const cachedLab = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cachedLab?.origin === 'Обновено от Google Sheets' && Number.isFinite(cachedLab.time)) {
      syncHistory.labSuccess = cachedLab.time;
    }
  }
} catch {}

function renderSyncStatus() {
  const messages = [];
  if (Object.hasOwn(statusLabels, syncHistory.status) && Number.isFinite(syncHistory.attempt)) {
    messages.push(statusLabels[syncHistory.status] + ' · ' + syncTime.format(syncHistory.attempt) + '.');
    if (typeof syncHistory.summary === 'string') messages.push(syncHistory.summary);
  }
  messages.push(Number.isFinite(syncHistory.labSuccess)
    ? 'Последно успешно обновяване на лабораторните данни · ' + syncTime.format(syncHistory.labSuccess) + '.'
    : 'В този браузър няма запис за успешно обновяване на лабораторните данни.');
  onlineStatus.dataset.state = Object.hasOwn(statusLabels, syncHistory.status) ? syncHistory.status : 'idle';
  onlineStatus.textContent = messages.join(' ');
}

function recordSync(status, summary, labsUpdated = false) {
  const attempt = Date.now();
  syncHistory = { ...syncHistory, status, summary, attempt };
  if (labsUpdated) syncHistory.labSuccess = attempt;
  try { localStorage.setItem(syncHistoryKey, JSON.stringify(syncHistory)); } catch {}
  renderSyncStatus();
}

function showSheetSnapshot(section, sheet, title) {
  const target = document.querySelector('#' + section + ' div');
  if ((target || section==='imaging' || section==='other') && sheet?.status === 'OK' && Array.isArray(sheet.grid?.[0])) {
    const [headers, ...records] = sheet.grid;
    if (records.length && records.every(Array.isArray)) {
      if(section==='imaging') {
        try {localStorage.setItem('mcase-imaging-cache-v1',JSON.stringify({grid:sheet.grid,time:Date.now()}));} catch {}
        if(target && typeof renderImagingTable==='function') renderImagingTable(headers,records);
      } else if(target) target.innerHTML = table(headers, records);
      else if(section==='other') {try{localStorage.setItem('mcase-microbiology-cache-v1',JSON.stringify({grid:sheet.grid,time:Date.now()}))}catch{}}
      return { updated: true, message: title + ' · ' + records.length };
    }
  }
  return { updated: false, message: title + ' · запазени налични записи' };
}

function updateLabResults(snapshot) {
  if (snapshot?.status === 'OK' && Array.isArray(snapshot.grid) && snapshot.grid.length > 1) {
    try {
      apply(snapshot.grid, 'Обновено от Google Sheets');
      return { updated: true, message: 'Лабораторни · ' + (snapshot.grid.length - 1) };
    } catch {}
  }
  return { updated: false, message: 'Лабораторни · запазени налични записи' };
}

renderSyncStatus();
refreshResults.addEventListener('click', async () => {
  if (refreshResults.disabled) return;
  refreshResults.disabled = true;
  onlineStatus.dataset.state = 'loading';
  onlineStatus.textContent = 'Зареждане от Google Таблици…';
  try {
    const response = await fetch(refreshResults.dataset.endpoint, {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('Sheet request failed');
    const snapshot = await response.json();
    if (!snapshot || typeof snapshot !== 'object') throw new Error('Invalid sheet response');
    const labs = updateLabResults(snapshot);
    const results = [
      labs,
      showSheetSnapshot('imaging', snapshot.imaging, 'Образни'),
      showSheetSnapshot('other', snapshot.microbiology, 'Микробиология'),
    ];
    const count = results.filter(result => result.updated).length;
    const status = count === results.length ? 'success' : count ? 'partial' : 'error';
    recordSync(status, results.map(result => result.message).join(' | ') + '.', labs.updated);
  } catch {
    recordSync('error', 'Google Таблици е недостъпен. Наличните записи са запазени.');
  } finally {
    refreshResults.disabled = false;
  }
});
