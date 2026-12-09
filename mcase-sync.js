'use strict';

const refreshResults = document.getElementById('refresh-results');
const onlineStatus = document.getElementById('online-status');

function showSheetSnapshot(section, sheet, title) {
  const panel = document.querySelector('#' + section);
  if (sheet?.status !== 'OK' || !Array.isArray(sheet.grid?.[0])) {
    return title + ' · запазен архив';
  }
  const [headers, ...records] = sheet.grid;
  if (!records.length || records.some(row => !Array.isArray(row))) {
    return title + ' · запазен архив';
  }
  const target = panel.querySelector('div');
  target.innerHTML = table(headers, records);
  return title + ' · ' + records.length;
}

refreshResults.addEventListener('click', async () => {
  refreshResults.disabled = true;
  onlineStatus.textContent = 'Зареждане от Google Sheets…';
  try {
    const response = await fetch(refreshResults.dataset.endpoint, {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('Sheet request failed');
    const snapshot = await response.json();
    if (snapshot.status !== 'OK') throw new Error('Sheet response unavailable');

    const messages = [];
    if (Array.isArray(snapshot.grid) && snapshot.grid.length > 1) {
      try {
        apply(snapshot.grid, 'Обновено от Google Sheets');
        messages.push('Лабораторни · ' + (snapshot.grid.length - 1));
      } catch {
        messages.push('Лабораторни · запазен архив');
      }
    } else {
      messages.push('Лабораторни · запазен архив');
    }
    messages.push(
      showSheetSnapshot('imaging', snapshot.imaging, 'Образни'),
      showSheetSnapshot('other', snapshot.microbiology, 'Микробиология'),
    );
    onlineStatus.textContent = messages.join(' | ');
  } catch {
    onlineStatus.textContent = 'Google Sheets е недостъпен. Наличните записи са запазени.';
  } finally {
    refreshResults.disabled = false;
  }
});
