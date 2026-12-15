// ============================================================
// MCase — app.js
// Свързва HTML страницата с Code.gs през postMessage bridge.
// ============================================================

const BRIDGE_URL = 'https://script.google.com/macros/s/AKfycbwFtV1chz3XA_Pzfhimsfofxs6UYAXSDIG3Ntcw2n09EtwzL_S9A1ILLYWT5tUh-Hob1w/exec';

const MCASE = {
  token: null,
  win: null,
  pending: new Map(),
  nextId: 1,
  version: '',
  grid: [],
  head: [],
  imaging: [],
  labs: [],
  ready: false
};

// ---------- 1. Bridge ----------
function initBridge() {
  const token = [...crypto.getRandomValues(new Uint8Array(16))]
    .map(b => b.toString(16).padStart(2, '0')).join('');
  MCASE.token = token;

  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = `${BRIDGE_URL}?mcbridge=${token}`;
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);
  MCASE.win = iframe.contentWindow;

  window.addEventListener('message', e => {
    const m = e.data;
    if (!m || m.token !== token) return;

    if (m.hello) {
      setState('Зареждане на данните…');
      loadSnapshot();
      return;
    }
    const cb = MCASE.pending.get(m.id);
    if (!cb) return;
    MCASE.pending.delete(m.id);
    if (m.error) cb.reject(new Error(m.error));
    else cb.resolve(m.value);
  });

  setTimeout(() => {
    if (!MCASE.ready) {
      setState('Няма отговор от Google. Отворете страницата директно в Google или проверете deployment.', true);
    }
  }, 12000);
}

function callBridge(op, args) {
  return new Promise((resolve, reject) => {
    if (!MCASE.win) { reject(new Error('Bridge не е готов.')); return; }
    const id = MCASE.nextId++;
    MCASE.pending.set(id, { resolve, reject });
    MCASE.win.postMessage({ token: MCASE.token, id, op, args }, '*');
    setTimeout(() => {
      if (MCASE.pending.has(id)) {
        MCASE.pending.delete(id);
        reject(new Error('Timeout при заявката.'));
      }
    }, 15000);
  });
}

function setState(msg, isError = false) {
  const el = document.getElementById('state');
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? 'error' : '';
}

// ---------- 2. Snapshot ----------
async function loadSnapshot() {
  try {
    const snap = await callBridge('read', { version: MCASE.version });
    if (snap && snap.unchanged) {
      setState('Данните са актуални.');
      return;
    }
    if (!snap || !snap.grid) {
      setState('Не са получени данни.', true);
      return;
    }
    MCASE.version = snap.version || '';
    MCASE.grid = snap.grid;
    MCASE.head = snap.head || [];
    MCASE.imaging = snap.imaging || [];
    MCASE.ready = true;
    MCASE.labs = parseLabs(snap.grid);

    populateFilters();
    renderLabs();
    renderImaging();
    setState(`Заредени ${MCASE.labs.length} лабораторни реда, ${Math.max(0, MCASE.imaging.length - 1)} образни находки.`);
  } catch (err) {
    console.error(err);
    setState('Грешка при зареждане: ' + err.message, true);
  }
}

// ---------- 3. Парсване ----------
// Колони: 0 Материал, 1 Вид, 2 Категория, 3 Справки, 4 Дата, 5 Показател,
// 6 (празно), 7 (Категория), 8 Резултат, 9 Единица, 10 Оценка,
// 11 Min, 12 Max, 13 Източник, 14 Бележка, 15 Локация, 16 № Резултат
function parseLabs(grid) {
  if (!Array.isArray(grid) || grid.length < 2) return [];
  return grid.slice(1).map(r => ({
    material: r[0] || '',
    kind: r[1] || '',
    category: r[2] || '',
    refs: r[3] || '',
    date: r[4] || '',
    marker: r[5] || '',
    result: r[8] || '',
    unit: r[9] || '',
    grade: (r[10] || '').toLowerCase(),
    min: r[11] || '',
    max: r[12] || '',
    source: r[13] || '',
    note: r[14] || '',
    place: r[15] || '',
    num: r[16] || ''
  }));
}

// ---------- 4. Помощни ----------
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

function parseDateBG(str) {
  const m = String(str || '').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!m) return null;
  return new Date(+m[3], +m[2] - 1, +m[1]);
}

function gradeClass(g) {
  if (g === 'нормален') return 'g1';
  if (g === 'завишен') return 'g2';
  if (g === 'понижен') return 'g3';
  if (g === 'отклонение') return 'g3';
  return 'g0';
}

// ---------- 5. Филтри ----------
function populateFilters() {
  const catSel = document.getElementById('fCat');
  if (!catSel) return;
  const cats = new Set();
  MCASE.labs.forEach(l => {
    (l.category || '').split(';').map(s => s.trim()).filter(Boolean).forEach(c => cats.add(c));
  });
  const sorted = [...cats].sort((a, b) => a.localeCompare(b, 'bg'));
  catSel.innerHTML = '<option value="">Всички</option>' +
    sorted.map(c => `<option>${esc(c)}</option>`).join('');
}

function applyFilters() {
  const q = (document.getElementById('q')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('fCat')?.value || '';
  const grade = document.getElementById('fGrade')?.value || '';
  const period = document.getElementById('fPeriod')?.value || '';

  let cutoff = null;
  if (period) {
    cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(period));
  }

  return MCASE.labs.filter(l => {
    if (cat && !(l.category || '').split(';').map(s => s.trim()).includes(cat)) return false;
    if (grade && l.grade !== grade) return false;
    if (cutoff) {
      const d = parseDateBG(l.date);
      if (!d || d < cutoff) return false;
    }
    if (q) {
      const hay = [l.marker, l.note, l.source, l.place, l.category, l.refs, l.result, l.unit]
        .join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// ---------- 6. Рендиране ----------
function renderLabs() {
  const tbody = document.getElementById('tbody');
  if (!tbody) return;
  const rows = applyFilters();

  rows.sort((a, b) => {
    const da = parseDateBG(a.date);
    const db = parseDateBG(b.date);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return db - da;
  });

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="15" style="text-align:center;color:#5d6e7c;padding:24px">Няма записи по зададените филтри.</td></tr>';
    const cnt = document.getElementById('count');
    if (cnt) cnt.textContent = '0 записа';
    return;
  }

  tbody.innerHTML = rows.map(l => `
    <tr>
      <td>${esc(l.material)}</td>
      <td>${esc(l.kind)}</td>
      <td>${esc(l.category)}</td>
      <td>${esc(l.refs)}</td>
      <td>${esc(l.date)}</td>
      <td class="marker">${esc(l.marker)}</td>
      <td>${esc(l.result)}</td>
      <td>${esc(l.unit)}</td>
      <td class="${gradeClass(l.grade)}">${esc(l.grade)}</td>
      <td>${esc(l.min)}</td>
      <td>${esc(l.max)}</td>
      <td>${esc(l.source)}</td>
      <td>${esc(l.note)}</td>
      <td>${esc(l.place)}</td>
      <td>${esc(l.num)}</td>
    </tr>
  `).join('');

  const cnt = document.getElementById('count');
  if (cnt) cnt.textContent = `${rows.length} от ${MCASE.labs.length} записа`;
}

function renderImaging() {
  const grid = document.getElementById('scanGrid');
  if (!grid) return;
  const rows = Array.isArray(MCASE.imaging) ? MCASE.imaging.slice(1) : [];

  if (!rows.length) {
    grid.innerHTML = '<p style="color:#5d6e7c;padding:24px">Няма образни находки.</p>';
    const sc = document.getElementById('scanCount');
    if (sc) sc.textContent = '0 находки';
    return;
  }

  grid.innerHTML = rows.map(r => `
    <article>
      <div class="date">${esc(r[0])}</div>
      <h3>${esc(r[1])}</h3>
      <p>${esc(r[2])}</p>
      <small>${esc(r[3])}</small>
    </article>
  `).join('');

  const sc = document.getElementById('scanCount');
  if (sc) sc.textContent = `${rows.length} находки`;
}

// ---------- 7. Tabs ----------
function switchTab(name) {
  const isLabs = name === 'labs';
  const tabLabs = document.getElementById('tabLabs');
  const tabImaging = document.getElementById('tabImaging');
  const labsView = document.getElementById('labsView');
  const imagingView = document.getElementById('imagingView');

  if (tabLabs) tabLabs.setAttribute('aria-pressed', String(isLabs));
  if (tabImaging) tabImaging.setAttribute('aria-pressed', String(!isLabs));
  if (labsView) labsView.hidden = !isLabs;
  if (imagingView) imagingView.hidden = isLabs;
}

// ---------- 8. Старт ----------
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('tabLabs')?.addEventListener('click', () => switchTab('labs'));
  document.getElementById('tabImaging')?.addEventListener('click', () => switchTab('imaging'));

  ['q', 'fCat', 'fGrade', 'fPeriod'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderLabs);
  });

  initBridge();
});

// ---------- 9. Ръчно обновяване (по избор) ----------
window.refreshMCase = function () {
  MCASE.version = '';
  setState('Обновяване…');
  loadSnapshot();
};
