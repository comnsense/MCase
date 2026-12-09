
/* =========================================
   MCase — IZ SLEDVANIA.JS
   ========================================= */

(() => {

    'use strict';

    const H = [
        'Дата',
        'Вид',
        'Показател',
        'Резултат',
        'Единица',
        'Оценка',
        'Референтни стойности MIN',
        'MAX',
        'Източник',
        'Локация',
        'Бележка',
        '№ Резултат'
    ];

    const API =
        'https://script.google.com/macros/s/AKfycbwoJt0HlACuuByAZDPJWnvK8CBRqgb3EBAFxaoBUWFE_eOIXCQqZ4bjTuUZecT7LQzk/exec';

    const $ = id => document.getElementById(id);

    let rows = [];
    let controls = {};
    let status;
    let loading = false;

    const oldIds = new Map();

    /* ПОМОЩНИ ФУНКЦИИ */

    function el(tag, text, cls) {

        const e = document.createElement(tag);

        if (text != null) {
            e.textContent = text;
        }

        if (cls) {
            e.className = cls;
        }

        return e;
    }

    const clean = v => String(v ?? '').trim();

    const norm = v =>
        clean(v)
            .toLowerCase()
            .replace(/\s+/g, ' ');

    function date(v) {

        const s = clean(v);

        let m = s.match(
            /^(\d{4})-(\d{2})-(\d{2})/
        );

        if (m) {
            return `${m[3]}.${m[2]}.${m[1]}`;
        }

        m = s.match(
            /^(\d{1,2})\.(\d{1,2})\.(\d{4})/
        );

        if (m) {

            return [
                m[1].padStart(2, '0'),
                m[2].padStart(2, '0'),
                m[3]
            ].join('.');
        }

        return s;
    }

    function iso(v) {

        const s = date(v);

        if (!/^\d{2}\.\d{2}\.\d{4}$/.test(s)) {
            return '';
        }

        return s.split('.').reverse().join('-');
    }

    function num(v) {

        const s = clean(v).replace(',', '.');

        return /^[+-]?\d+(\.\d+)?$/.test(s)
            ? Number(s)
            : NaN;
    }

    /* СЪВМЕСТИМОСТ С КОЛОНИТЕ */

    const aliases = {

        'Оценка': [
            '00',
            'Норма'
        ],

        'Референтни стойности MIN': [
            'Референтни стойности',
            'MIN'
        ],

        'MAX': [
            'Референтни стойности MAX'
        ],

        '№ Резултат': [
            'Номер на резултат'
        ]
    };

    function parse(grid) {

        if (
            !Array.isArray(grid) ||
            !Array.isArray(grid[0])
        ) {
            throw Error('Невалидна таблица');
        }

        const head = grid[0].map(norm);

        const indexes = H.map(h =>

            [h, ...(aliases[h] || [])]

                .map(norm)

                .map(x => head.indexOf(x))

                .find(i => i >= 0) ?? -1
        );

        if (
            [0, 2, 3].some(i => indexes[i] < 0)
        ) {
            throw Error(
                'Липсват задължителни колони'
            );
        }

        return grid.slice(1)

            .filter(r =>
                r.some(v => clean(v))
            )

            .map(r =>

                Object.fromEntries(

                    H.map((h, i) => [

                        h,

                        i === 0

                            ? date(r[indexes[i]])

                            : clean(r[indexes[i]])
                    ])
                )
            );
    }

    /* ГРУПИРАНЕ */

    const key = r => JSON.stringify([

        r['Вид'],
        r['Показател'],
        r['Единица']

    ]);

    /* ОЦЕНКИ */

    function grade(r) {

        const s = norm(r['Оценка']);

        if (s.includes('завиш')) {
            return 'high';
        }

        if (s.includes('пониж')) {
            return 'low';
        }

        if (
            s.includes('нормал') ||
            s === 'норма' ||
            s === 'в норма'
        ) {
            return 'normal';
        }

        return 'unknown';
    }

    const colors = {

        high: '#a22c45',
        low: '#2353a0',
        normal: '#096345',
        unknown: '#586775'

    };

    /* =====================================
       ЛАБОРАТОРНИ ТАБЛИЦИ
       ===================================== */

    function table(data) {

        const wrap = el('div', null, 'scroll');

        const t = el('table');
        const head = el('thead');
        const tr = el('tr');

        H.forEach(h => {

            const th = el('th', h);

            th.scope = 'col';

            tr.append(th);
        });

        head.append(tr);
        t.append(head);

        const body = el('tbody');

        data.forEach(r => {

            const line = el('tr');

            H.forEach(h => {

                const td = el('td');

                if (h === 'Оценка') {

                    td.append(

                        el(
                            'span',
                            r[h],
                            `lab-grade grade-${grade(r)}`
                        )
                    );

                } else {

                    td.textContent = r[h];
                }

                line.append(td);
            });

            body.append(line);
        });

        t.append(body);
        wrap.append(t);

        return wrap;
    }

    function details(title, data) {

        const d = el('details');

        d.append(

            el(
                'summary',
                `${title} (${data.length})`
            ),

            table(data)
        );

        return d;
    }

    /* =====================================
       ДИНАМИЧНИ ФИЛТРИ
       ===================================== */

    const field = h =>
        h === 'Период' ? 'Източник' : h;

    function match(r, skip) {

        return Object.entries(controls)

            .every(([h, c]) =>

                field(h) === field(skip) ||

                !c.value ||

                r[field(h)] === c.value
            );
    }

    function options() {

        for (const [h, c] of Object.entries(controls)) {

            const old = c.value;

            const filtered = rows.filter(
                r => match(r, h)
            );

            const counts = new Map();

            filtered.forEach(r => {

                const v = clean(r[field(h)]);

                if (v) {

                    counts.set(
                        v,
                        (counts.get(v) || 0) + 1
                    );
                }
            });

            c.replaceChildren(

                new Option(
                    `Всички (${filtered.length})`,
                    ''
                )
            );

            [...counts]

                .sort((a, b) =>
                    a[0].localeCompare(b[0], 'bg')
                )

                .forEach(([v, n]) => {

                    c.add(
                        new Option(`${v} (${n})`, v)
                    );
                });

            c.value = counts.has(old)
                ? old
                : '';
        }

        /* СИНХРОНИЗИРАНЕ НА ПЕРИОД И ИЗТОЧНИК */

        if (
            controls['Период'] &&
            controls['Източник']
        ) {

            controls['Период'].value =
                controls['Източник'].value;
        }
    }

    function bindFilter(h, c) {

        if (!c) return;

        controls[h] = c;

        c.replaceChildren(
            new Option('Всички', '')
        );

        c.addEventListener('change', () => {

            if (field(h) === 'Източник') {

                for (
                    const [k, v]
                    of Object.entries(controls)
                ) {

                    if (
                        field(k) === 'Източник' &&
                        v !== c
                    ) {
                        v.value = c.value;
                    }
                }
            }

            render();
        });
    }

    /* =====================================
       SVG ГРАФИКИ
       ===================================== */

    function svg(tag, attrs = {}, text) {

        const n = document.createElementNS(

            'http://www.w3.org/2000/svg',

            tag
        );

        Object.entries(attrs).forEach(
            ([k, v]) => n.setAttribute(k, v)
        );

        if (text != null) {
            n.textContent = text;
        }

        return n;
    }

    function fillStat(stat, r) {

        stat.replaceChildren(

            el('b', r['Резултат']),

            el('span', r['Единица']),

            el('time', r['Дата']),

            el(
                'span',
                r['Оценка'],
                `lab-grade grade-${grade(r)}`
            )
        );
    }

    function numericRows(data) {

        return data.filter(r =>

            Number.isFinite(
                num(r['Резултат'])
            ) &&

            Number.isFinite(
                Date.parse(iso(r['Дата']))
            )
        );
    }

    function chart(data, stat) {

        const a = numericRows(data);

        const s = svg('svg', {

            viewBox: '0 0 390 174',

            role: 'group',

            'aria-label': data[0]['Показател']
        });

        const values = a.flatMap(r =>

            [
                'Резултат',
                'Референтни стойности MIN',
                'MAX'
            ]

                .map(h => num(r[h]))

                .filter(Number.isFinite)
        );

        let lo = Math.min(...values);
        let hi = Math.max(...values);

        if (lo === hi) {

            lo -= 1;
            hi += 1;
        }

        const times = a.map(r =>

            Date.parse(iso(r['Дата']))
        );

        const t0 = Math.min(...times);
        const t1 = Math.max(...times);

        const x = i =>

            t0 === t1

                ? 54 + 306 * i /
                    Math.max(1, a.length - 1)

                : 54 + 306 *
                    (times[i] - t0) /
                    (t1 - t0);

        const y = v =>

            138 - 108 * (v - lo) / (hi - lo);

        /* ФОН */

        s.append(svg('rect', {

            x: 54,
            y: 30,
            width: 306,
            height: 108,
            fill: '#f0f8fb'
        }));

        /* ОСИ */

        for (let i = 0; i < 3; i++) {

            const v = lo + (hi - lo) * i / 2;

            s.append(

                svg('path', {

                    d: `M54 ${y(v)}H360`,

                    stroke: '#d4e0e3',

                    'stroke-dasharray': '3 4'
                }),

                svg('text', {

                    x: 48,

                    y: y(v) + 4,

                    'text-anchor': 'end',

                    fill: '#526673',

                    'font-size': 11

                },

                    Number(v.toPrecision(4))
                        .toLocaleString('bg-BG')
                )
            );
        }

        /* РЕФЕРЕНТЕН ДИАПАЗОН */

        const bounds = a.map((r, i) => ({

            x: x(i),

            l: num(r[H[6]]),

            h: num(r.MAX)

        }));

        if (

            bounds.every(b =>

                Number.isFinite(b.l) &&

                Number.isFinite(b.h) &&

                b.l <= b.h
            )
        ) {

            s.append(svg('polygon', {

                points: [

                    ...bounds.map(
                        b => `${b.x},${y(b.h)}`
                    ),

                    ...bounds.slice().reverse().map(
                        b => `${b.x},${y(b.l)}`
                    )

                ].join(' '),

                fill: '#dceee5',

                opacity: .65
            }));
        }

        /* ЛИНИЯ НА РЕЗУЛТАТИТЕ */

        s.append(svg('polyline', {

            points: a.map((r, i) =>

                `${x(i)},${y(num(r['Резултат']))}`

            ).join(' '),

            fill: 'none',

            stroke: '#436d79',

            'stroke-width': 2.2
        }));

        /* ДАТИ */

        [0, a.length - 1].forEach(i => {

            s.append(svg('text', {

                x: x(i),

                y: 161,

                'text-anchor': 'middle',

                fill: '#526673',

                'font-size': 10

            }, a[i]['Дата']));
        });

        /* ИНТЕРАКТИВНИ ТОЧКИ */

        a.forEach((r, i) => {

            const c = svg('circle', {

                cx: x(i),

                cy: y(num(r['Резултат'])),

                r: 4.4,

                fill: colors[grade(r)],

                stroke: 'white',

                tabindex: 0,

                role: 'button',

                'aria-label':

                    `${r['Дата']} · ` +

                    `${r['Резултат']} ` +

                    `${r['Единица']} · ` +

                    `${r['Оценка']}`
            });

            c.append(

                svg(
                    'title',
                    {},
                    c.getAttribute('aria-label')
                )
            );

            const select = () => {

                s.querySelectorAll('circle')

                    .forEach(n =>

                        n.classList.remove('active')
                    );

                c.classList.add('active');

                fillStat(stat, r);
            };

            c.addEventListener('click', select);

            c.addEventListener('keydown', e => {

                if (
                    e.key === 'Enter' ||
                    e.key === ' '
                ) {

                    e.preventDefault();

                    select();
                }
            });

            if (i === a.length - 1) {

                c.classList.add('active');
            }

            s.append(c);
        });

        return s;
    }

    /* =====================================
       ВИЗУАЛИЗИРАНЕ
       ===================================== */

    function render() {

        options();

        const data = rows

            .filter(r => match(r))

            .sort((a, b) =>

                iso(a['Дата'])
                    .localeCompare(iso(b['Дата']))
            );

        const groups = new Map();

        data.forEach(r => {

            const k = key(r);

            if (!groups.has(k)) {

                groups.set(k, []);
            }

            groups.get(k).push(r);
        });

        const cards = $('cards');
        const index = $('marker-index');
        const single = $('single-results');

        if (!cards) return;

        cards.replaceChildren();

        index?.replaceChildren();

        const other = [];

        for (const [k, g] of groups) {

            const numeric = numericRows(g);

            /* БЕЗ ГРАФИКА ПРИ ЕДИН ЗАПИС
               ИЛИ ТЕКСТОВИ РЕЗУЛТАТИ */

            if (
                numeric.length < 2 ||
                !g[0]['Показател']
            ) {

                other.push(...g);

                continue;
            }

            const numericSet = new Set(numeric);

            other.push(

                ...g.filter(r => !numericSet.has(r))
            );

            /* ПОСТОЯНЕН ID */

            const id = oldIds.get(k) ||

                `marker-${encodeURIComponent(k)
                    .replace(/%/g, '_')}`;

            oldIds.set(k, id);

            const a = el('article');

            a.id = id;

            a.style.setProperty(
                '--series',
                '#436d79'
            );

            a.append(

                el('small', g[0]['Вид']),

                el('h3', g[0]['Показател']),

                el('small', g[0]['Единица'])
            );

            const stat = el('div', null, 'stat');

            fillStat(stat, numeric.at(-1));

            a.append(

                stat,

                chart(g, stat),

                details('Резултати', g)
            );

            cards.append(a);

            /* СПИСЪК С ПОКАЗАТЕЛИ */

            const link = el(

                'a',

                `${g[0]['Показател']} · ` +

                `${g[0]['Единица']} ` +

                `(${g.length})`
            );

            link.href = '#' + id;

            index?.append(link);
        }

        /* ДРУГИ ИЗСЛЕДВАНИЯ */

        if (single) {

            single.replaceChildren(

                el(
                    'summary',
                    `Други изследвания (${other.length})`
                ),

                table(other)
            );
        }

        /* ВСИЧКИ РЕЗУЛТАТИ */

        $('live-rows')?.replaceChildren(

            table(data)
        );

        /* ИЗСЛЕДВАНИЯ ПО ЛОКАЦИЯ */

        const places = $('places');

        if (places) {

            const by = new Map();

            data.forEach(r => {

                const k = r['Локация'] ||
                    'Без локация';

                if (!by.has(k)) {

                    by.set(k, []);
                }

                by.get(k).push(r);
            });

            places.replaceChildren(

                el('h2', 'Изследвания по място'),

                ...[...by].map(

                    ([k, v]) => details(k, v)
                )
            );
        }

        if ($('marker-count')) {

            $('marker-count').textContent =

                `(${index?.childElementCount || 0})`;
        }

        if ($('dynamic-count')) {

            $('dynamic-count').textContent =

                `${data.length} / ${rows.length} записа`;
        }
    }

    /* =====================================
       ОБРАЗНИ И МИКРОБИОЛОГИЯ
       ===================================== */

    function renderExtraSheet(data, id) {

        const container = $(id + '-rows');

        const count = $(id + '-count');

        if (!container) return;

        if (!data || data.status !== 'OK') {

            container.replaceChildren(

                el(

                    'p',

                    data?.message ||
                        'Няма заредени данни',

                    'source'
                )
            );

            if (count) count.textContent = '';

            return;
        }

        const grid = data.grid || [];

        if (!grid.length) {

            container.replaceChildren(

                el('p', 'Няма записи', 'source')
            );

            if (count) count.textContent = '(0)';

            return;
        }

        const headers = grid[0];

        const records = grid.slice(1);

        const wrap = el('div', null, 'scroll');

        const t = el('table');

        const head = el('thead');

        const headerRow = el('tr');

        headers.forEach(h => {

            const th = el('th', h);

            th.scope = 'col';

            headerRow.append(th);
        });

        head.append(headerRow);

        t.append(head);

        const body = el('tbody');

        records.forEach(record => {

            const tr = el('tr');

            headers.forEach((h, i) => {

                let value = clean(record[i]);

                if (

                    norm(h).includes('дата') ||

                    norm(h).includes('период')
                ) {

                    value = date(value);
                }

                tr.append(el('td', value));
            });

            body.append(tr);
        });

        t.append(body);

        wrap.append(t);

        container.replaceChildren(wrap);

        if (count) {

            count.textContent =

                `(${records.length})`;
        }
    }

    function renderExtraSheets(payload) {

        renderExtraSheet(

            payload.imaging,

            'imaging'
        );

        renderExtraSheet(

            payload.microbiology,

            'microbiology'
        );
    }

    /* =====================================
       JSONP — GOOGLE APPS SCRIPT
       ===================================== */

    function jsonp(url) {

        return new Promise((resolve, reject) => {

            const cb =

                'mcaseLabs_' + Date.now();

            const script = el('script');

            const u = new URL(url);

            if (

                u.protocol !== 'https:' ||

                u.hostname !== 'script.google.com'
            ) {

                reject(
                    Error('Невалиден API адрес')
                );

                return;
            }

            u.searchParams.set('callback', cb);

            u.searchParams.set('_', Date.now());

            let timer;

            const finish = (err, data) => {

                clearTimeout(timer);

                delete window[cb];

                script.remove();

                err ? reject(err) : resolve(data);
            };

            window[cb] = data =>

                finish(null, data);

            script.onerror = () =>

                finish(
                    Error('Неуспешна връзка с API')
                );

            timer = setTimeout(() =>

                finish(
                    Error('Изтече времето за зареждане')
                ),

                25000
            );

            script.src = u.href;

            document.head.append(script);
        });
    }

    /* =====================================
       АВТОМАТИЧНА СИНХРОНИЗАЦИЯ
       ===================================== */

    async function refresh() {

        if (loading) return;

        loading = true;

        status.textContent = 'Зареждане…';

        try {

            const url =

                $('webapp-url')?.value || API;

            const payload = await jsonp(url);

            if (payload.status !== 'OK') {

                throw Error(

                    payload.message ||

                    'Грешка от източника'
                );
            }

            const next = parse(payload.grid);

            if (!next.length && rows.length) {

                throw Error(
                    'Източникът върна празна таблица'
                );
            }

            const previous = rows;

            rows = next;

            try {

                render();

            } catch (e) {

                rows = previous;

                render();

                throw e;
            }

            renderExtraSheets(payload);

            status.textContent =

                `Обновено успешно · ` +

                `Лабораторни: ${rows.length} · ` +

                `Образни: ${
                    payload.imaging?.status === 'OK'
                        ? payload.imaging.total
                        : 'недостъпни'
                } · ` +

                `Микробиология: ${
                    payload.microbiology?.status === 'OK'
                        ? payload.microbiology.total
                        : 'недостъпни'
                }`;

        } catch (e) {

            status.textContent =

                `Неуспешно обновяване · ${e.message}`;

            console.error('MCase:', e);

        } finally {

            loading = false;
        }
    }

    /* =====================================
       ИНИЦИАЛИЗАЦИЯ
       ===================================== */

    function init() {

        if (!$('cards') || !$('live-rows')) {

            console.error(
                'Липсват HTML контейнери cards/live-rows'
            );

            return;
        }

        /* НАЛИЧЕН АРХИВ */

        const t = $('live-rows')
            .querySelector('table');

        if (t) {

            try {

                rows = parse(

                    [...t.rows].map(r =>

                        [...r.cells].map(c =>

                            c.textContent
                        )
                    )
                );

            } catch (e) {

                console.warn('Архив:', e.message);
            }
        }

        /* ЗАПАЗВАНЕ НА СТАРИТЕ ID */

        $('cards')

            .querySelectorAll('article')

            .forEach(a => {

                const t = a.querySelector('table');

                if (!t) return;

                try {

                    const r = parse(

                        [...t.rows].map(r =>

                            [...r.cells].map(c =>

                                c.textContent
                            )
                        )

                    )[0];

                    if (r && a.id) {

                        oldIds.set(key(r), a.id);
                    }

                } catch (e) {

                    console.warn(e.message);
                }
            });

        /* ФИЛТРИ */

        const panel = el('section');

        panel.id = 'lab-filters';

        const grid = el(
            'div',
            null,
            'filter-grid'
        );

        bindFilter('Период', $('period'));

        bindFilter('Вид', $('filter'));

        for (const h of [

            'Показател',

            'Резултат',

            'Оценка',

            'Източник',

            'Локация'

        ]) {

            const l = el('label', h);

            const c = el('select');

            c.setAttribute('aria-label', h);

            bindFilter(h, c);

            l.append(c);

            grid.append(l);
        }

        /* ИЗЧИСТВАНЕ */

        const reset = el('button', 'Изчисти');

        reset.type = 'button';

        reset.onclick = () => {

            Object.values(controls)

                .forEach(c => c.value = '');

            render();
        };

        /* БРОЯЧ */

        const count = el('span');

        count.id = 'dynamic-count';

        /* СТАТУС */

        status = el('p', null, 'source');

        status.setAttribute('role', 'status');

        panel.append(

            grid,

            reset,

            count,

            status
        );

        $('cards').before(panel);

        /* РЪЧНО ОБНОВЯВАНЕ */

        $('refresh-results')

            ?.addEventListener('click', refresh);

        /* СПИСЪК С ПОКАЗАТЕЛИ */

        $('show-markers')

            ?.addEventListener('click', () => {

                const i = $('marker-index');

                if (!i) return;

                i.hidden = !i.hidden;

                $('show-markers').textContent =

                    i.hidden

                        ? 'Покажи списъка'

                        : 'Скрий списъка';

                $('show-markers').setAttribute(

                    'aria-expanded',

                    String(!i.hidden)
                );
            });

        /* ДОПЪЛНИТЕЛНИ HTML СЕКЦИИ */

        for (const [id, title] of [

            ['imaging', 'Образни изследвания'],

            ['microbiology', 'Микробиология']

        ]) {

            let section = $(id);

            if (!section) {

                section = el('section');

                section.id = id;

                document.querySelector('main')
                    ?.append(section);
            }

            if (!$(id + '-rows')) {

                const d = el('details');

                d.open = true;

                const summary = el(
                    'summary',
                    title + ' '
                );

                const count = el('span');

                count.id = id + '-count';

                summary.append(count);

                const content = el('div');

                content.id = id + '-rows';

                d.append(summary, content);

                section.append(d);
            }
        }

        /* ПЪРВОНАЧАЛНО ВИЗУАЛИЗИРАНЕ */

        try {

            render();

        } catch (e) {

            console.error('Render:', e);
        }

        /* АВТОМАТИЧНО ЗАРЕЖДАНЕ */

        refresh();
    }

    /* СТАРТИРАНЕ */

    if (document.readyState === 'loading') {

        document.addEventListener(

            'DOMContentLoaded',

            init
        );

    } else {

        init();
    }

})();
