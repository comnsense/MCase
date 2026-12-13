'use strict';

(() => {
  const builder = document.getElementById('open-lab-report');
  const results = builder.closest('main');
  const report = document.getElementById('lab-report');
  const sheets = document.getElementById('lab-report-sheets');
  const dialog = document.getElementById('lab-report-filters');
  const form = document.getElementById('lab-report-form');
  const error = document.getElementById('lab-report-error');
  const markerList = document.getElementById('lab-report-markers');
  const extraMarkerList = document.getElementById('lab-report-extra-markers');
  const sourceList = document.getElementById('lab-report-sources');
  const panelsPerSheet = 2;
  const chartsPerPanel = 2;
  let appliedFilters;

  function showError(text) {
    error.textContent = text;
    error.hidden = !text;
  }

  function populateOptions(list, name, values, selected, counts = null) {
    list.replaceChildren(...values.map(value => {
      const label = document.createElement('label');
      label.className = 'report-option';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = name;
      checkbox.value = value;
      checkbox.checked = selected.has(value);
      const text = document.createElement('span');
      text.textContent = counts ? value + " (" + (counts.get(value) || 0) + ")" : value;
      label.append(checkbox, text);
      return label;
    }));
  }

  function filtersFromResearch() {
    return {
      period: periodFilter.value,
      from: '',
      to: '',
      mode:'full',group:'marker',
      metadata:Object.fromEntries(Object.entries(metadataFilters).map(([key,select])=>[key,new Set(select.value?[select.value]:[])])),
      place: locationFilter.value,
      markers: new Set(markerFilter.value ? [markerFilter.value] : []),
      sources: new Set(sourceFilter.value ? [sourceFilter.value] : []),
      grades: new Set(gradeFilters),latestGrade:document.getElementById('grade-latest-only').checked,withNote:labNoteFilter.checked,
    };
  }

  function copyOptions(name, source, value, allLabel) {
    const target = form.elements.namedItem(name);
    const options = [...source.options].filter(option => !allLabel || (option.value && option.value !== 'Всички'));
    target.replaceChildren(...(allLabel ? [new Option(allLabel, '')] : []),
      ...options.map(option => new Option(option.textContent, option.value)));
    target.value = value;
  }

  function openFilters(selection) {
    const rows = db['Резултати'].slice(1);
    const markerCounts=new Map();for(const row of rows){const k=markerLabel(row);markerCounts.set(k,(markerCounts.get(k)||0)+1)}
    const availableMarkers=[...markerCounts.keys()].sort((a,b)=>markerCounts.get(b)-markerCounts.get(a)||a.localeCompare(b,'bg'));
    const availableSources = [...new Set(rows.map(sourceLabel))].sort((a, b) => a.localeCompare(b, 'bg'));
    const quickMarkers = new Set([...priority, ...selection.markers]);
    populateOptions(markerList, 'marker', availableMarkers.filter(value => quickMarkers.has(value)), selection.markers);
    populateOptions(extraMarkerList, 'marker', availableMarkers.filter(value => !quickMarkers.has(value)), selection.markers);
    populateOptions(sourceList, 'source', availableSources, selection.sources);
    sourceList.closest('details').open = selection.sources.size > 0;
    form.elements.withNote.checked=Boolean(selection.withNote);
    form.elements.latestGrade.checked=selection.latestGrade!==false;
    document.getElementById('lab-report-secondary').open = Boolean(selection.place);
    copyOptions('period', periodFilter, selection.period);
    form.elements.mode.value=selection.mode||'full';
    form.elements.group.value=selection.group||'marker';
    for(const key of Object.keys(metadataIndex)){
      const target=document.getElementById('lab-report-'+key);
      const selected=selection.metadata[key]||new Set();
      const counts=new Map();
      for(const row of rows)for(const value of new Set(metadataTokens(row,key)))counts.set(value,(counts.get(value)||0)+1);
      populateOptions(target,key,metadataValues(rows,key),selected,counts);
    }
    copyOptions('place', locationFilter, selection.place, 'Всички локации');
    for (const input of form.querySelectorAll('.report-date')) {
      input.value = selection[input.name];
      input.toggleAttribute('data-filled', Boolean(input.value));
    }
    for (const input of form.querySelectorAll('[name="grade"]')) input.checked = selection.grades.has(input.value);
    showError('');
    dialog.showModal();
  }

  function selectRecords(rows, filters) {
    const filtered = rows.filter(row =>
      (!filters.markers.size || filters.markers.has(markerLabel(row)))
      && matchesLabPeriod(row[0], filters.period)
      && Object.keys(metadataIndex).every(key=>metadataMatches(row,key,filters.metadata[key]))
      && (!filters.place || filters.place === locationLabel(row))
      && (!filters.sources.size || filters.sources.has(sourceLabel(row)))
      && (!filters.withNote || hasLabNote(row))
      && (!filters.from || row[0] >= filters.from)
      && (!filters.to || row[0] <= filters.to)
    );
    return (filters.latestGrade?gradeByLatest(filtered,filters.grades):filtered.filter(r=>matchesGrade(r,filters.grades))).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  }

  function selectSeries(rows) {
    const groups = new Map();
    for (const row of rows) {
      const key = markerKey(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    return [...groups.values()]
      .sort(byMarker)
      .map(points => points.sort((a, b) => a[0].localeCompare(b[0])));
  }

  function reportCaption(caption, recordsAnchor) {
    return recordsAnchor ? '<a href="#'+esc(recordsAnchor)+'">'+esc(caption)+'</a>' : esc(caption);
  }
  function resultLine(row) {
    return '<div class="report-result-line '+(hasDeviationGlow(row)?'lab-deviation-line':'')+'"><time>'+esc(date(row[0]))+'</time><strong>'+esc(num(row[3]))+' '+esc(row[4])+'</strong>'+statusMark(row)+'</div>';
  }
  function renderResultCard(rows, recordsAnchor) {
    const first=rows[0], caption=[markerLabel(first),first[4],first[1]==='Урина'?'урина':''].filter(Boolean).join(' · ');
    return '<figure class="report-chart report-result-card '+(rows.some(hasDeviationGlow)?'lab-deviation-card':'')+'"><figcaption>'+reportCaption(caption,recordsAnchor)+'</figcaption>'
      +rows.map(resultLine).join('')+'<p>'+ (rows.length===1?'Един запис':'Записи без числова динамика · '+rows.length)+'</p></figure>';
  }
  function renderChart(rows, recordsAnchor) {
    const [day, type, marker, , unit] = rows[0];
    const endDay = rows.at(-1)[0];
    const start = Date.parse(day);
    const end = Date.parse(endDay);
    const values = rows.map(row => row[3]);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const x = t => 58 + 305 * (t - start) / (end - start);
    const y = value => low === high ? 57 : 104 - 90 * (value - low) / (high - low);
    const caption = [marker, unit, type === 'Урина' ? 'урина' : ''].filter(Boolean).join(' · ');
    const grid = [...new Set([low, (low + high) / 2, high])].map(value =>
      '<path d="M58 '+y(value)+'H363" class="report-grid-line"/><text x="52" y="'+(y(value)+4)+'" text-anchor="end">'+esc(num(value))+'</text>').join('');
    const markers = rows.map(row => {
      const state = refPresentation[labReference(row)];
      const label = [date(row[0]), num(row[3]) + ' ' + unit, sourceLabel(row), state.short].join(' · ');
      return '<circle cx="'+x(Date.parse(row[0]))+'" cy="'+y(row[3])+'" r="3.3" fill="'+state.color+'"><title>'+esc(label)+'</title></circle>';
    }).join('');
    const endLabels = '<text x="58" y="126">'+date(day)+'</text><text x="363" y="126" text-anchor="end">'+date(endDay)+'</text>';
    const valueRange = low === high ? num(low) : num(low)+' – '+num(high);
    return '<figure class="report-chart '+(hasDeviationGlow(rows.at(-1))?'lab-deviation-card':'')+'"><figcaption>'+reportCaption(caption,recordsAnchor)+'</figcaption>'
      +'<svg viewBox="0 0 380 134" role="img" aria-label="'+esc(caption)+'"><g class="report-axis">'+grid+endLabels+'</g>'
      +'<path class="report-data-line" d="'+dailyTrend(rows, x, y)+'"/>'+markers+'</svg>'
      +resultLine(rows.at(-1))+'</figure>';
  }

  function formatPeriod(from, to) {
    if (from && to) return date(from)+' – '+date(to);
    if (from) return 'От '+date(from);
    if (to) return 'До '+date(to);
    return 'Всички дати';
  }

  function renderSheets(series, records, filters) {
    const recordGroups = new Map();
    const groupKey=row=>filters.group==='marker'?markerKey(row):filters.group==='date'?row[0]||'Без дата':String(row[metadataIndex[filters.group]]||'Без посочена стойност');
    for(const row of records){
      const key=groupKey(row);
      if(!recordGroups.has(key))recordGroups.set(key,[]);
      recordGroups.get(key).push(row);
    }
    const groups=[...recordGroups.entries()].sort((a,b)=>filters.group==='marker'?byMarker(a[1],b[1]):a[0].localeCompare(b[0],'bg'));
    const recordAnchors=new Map(groups.map(([key],i)=>[key,'report-record-group-'+(i+1)]));
    const chartsOnly=filters.mode==='charts';
    const charts=['full','charts'].includes(filters.mode)?series.map(rows=>{
      const anchor=chartsOnly?null:filters.group==='marker'?recordAnchors.get(markerKey(rows[0])):'lab-report-records';
      const points=labTrendSamples(rows);
      return new Set(points.map(row=>row[0])).size>=2?renderChart(points,anchor):renderResultCard(rows,anchor);
    }):[];
    const pages = [];
    for (let i = 0; i < charts.length; i += chartsPerPanel) {
      const panelNumber = pages.length + 1;
      const title = panelNumber === 1 ? 'Лабораторна динамика' : 'Лабораторна динамика · продължение';
      const grades = [...filters.grades].map(grade => refPresentation[grade].short).join(' · ');
      const periodTitle = filters.period === 'all' ? '' : form.elements.period.selectedOptions[0]?.textContent;
      const customDates = filters.from || filters.to ? formatPeriod(filters.from, filters.to) : '';
      const sources = [...filters.sources];
      const sourceLabel = sources.length > 2 ? sources.length + ' избрани източника' : sources.join(' / ');
      const filterLabel = [periodTitle || (!customDates ? 'Всички дати' : ''), customDates, ...Object.values(filters.metadata).map(values=>[...values].join(' / ')), filters.place, sourceLabel, grades].filter(Boolean).join(' · ');
      pages.push('<section class="report-panel">'
        +charts.slice(i, i + chartsPerPanel).join('')
        +'<footer>Страница '+panelNumber+' от '+Math.ceil(charts.length/chartsPerPanel)+'</footer></section>');
    }
    const paper = [];
    for (let i = 0; i < pages.length; i += panelsPerSheet) {
      paper.push('<div class="report-sheet">'+pages.slice(i, i + panelsPerSheet).join('')+'</div>');
    }
    const emptyTrend = ['full','charts'].includes(filters.mode)&&!charts.length?'<p class="report-empty-trend">Няма числова динамика от поне две дати при тези филтри.</p>':'';
    const filterSummary=[formatPeriod(filters.from,filters.to),filters.period==='all'?'':form.elements.period.selectedOptions[0]?.textContent,...Object.entries(filters.metadata).map(([key,v])=>v.size?metadataLabels[key]+': '+[...v].join(' / '):''),filters.place,[...filters.sources].join(' / '),[...filters.markers].join(' / '),[...filters.grades].map(g=>refPresentation[g].short).join(' / ')].filter(Boolean).join(' · ');
    const recordTables=groups.map(([key,rows])=>{
      const first=rows[0];
      const label=filters.group==='marker'?[markerLabel(first),first[4],first[1]==='Урина'?'урина':''].filter(Boolean).join(' · '):filters.group==='date'?date(key):key;
      return '<section class="report-record-group" id="'+recordAnchors.get(key)+'"><h3>'+esc(label)+' · '+rows.length+' записа</h3>'+table(db['Резултати'][0],rows,{showNotes:filters.withNote})+'</section>';
    }).join('');
    let summary='';
    if(filters.mode==='summary'){
      const seriesByMarker=new Map();
      for(const row of records){const key=markerKey(row);if(!seriesByMarker.has(key))seriesByMarker.set(key,[]);seriesByMarker.get(key).push(row);}
      const rows=[...seriesByMarker.values()].sort(byMarker).map(points=>points.at(-1));
      summary='<section class="report-record-group"><h2>Последен резултат по показатели</h2>'+table(db['Резултати'][0],rows,{showNotes:filters.withNote})+'</section>';
    }
    const recordsSection='<section id="lab-report-records" class="report-records"><h2>Записи по избраните филтри · '+records.length+'</h2><p>'+esc(filterSummary)+'</p>'+summary+recordTables+'</section>';
    sheets.innerHTML=paper.join('')+emptyTrend+(chartsOnly?'':recordsSection);
    report.classList.toggle('report-has-charts',charts.length>0);
    report.querySelector('.report-records-link').hidden=chartsOnly;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(form);
    const filters = {
      period: values.get('period'),
      mode:values.get('mode'),
      group:values.get('group'),
      metadata:Object.fromEntries(Object.keys(metadataIndex).map(key=>[key,new Set(values.getAll(key))])),
      place: values.get('place'),
      from: values.get('from'),
      to: values.get('to'),
      markers: new Set(values.getAll('marker')),
      sources: new Set(values.getAll('source')),
      grades: new Set(values.getAll('grade')),latestGrade:values.has('latestGrade'),withNote:values.has('withNote'),
    };
    if (filters.from && filters.to && filters.from > filters.to) {
      showError('Началната дата трябва да е преди или на крайната дата.');
      return;
    }
    const records = selectRecords(db['Резултати'].slice(1), filters);
    if (!records.length) {
      showError('Няма записи, отговарящи на избраните филтри.');
      return;
    }
    appliedFilters = filters;
    renderSheets(selectSeries(records), records, filters);
    dialog.close();
    results.hidden = true;
    report.hidden = false;
    document.body.classList.add('lab-report-active');
    const title = document.getElementById('lab-report-title');
    title.focus();
    title.scrollIntoView({block: 'start'});
  });

  for (const input of form.querySelectorAll('.report-date')) {
    const updateDate = () => input.toggleAttribute('data-filled', Boolean(input.value));
    input.addEventListener('input', updateDate);
    updateDate();
  }
  builder.addEventListener('click', () => openFilters(filtersFromResearch()));
  document.getElementById('edit-lab-report').addEventListener('click', () => openFilters(appliedFilters));
  document.getElementById('cancel-lab-report').addEventListener('click', () => dialog.close());
  document.getElementById('print-lab-report').addEventListener('click', () => window.print());
  document.getElementById('close-lab-report').addEventListener('click', () => {
    report.hidden = true;
    results.hidden = false;
    document.body.classList.remove('lab-report-active');
    builder.focus();
  });
})();
