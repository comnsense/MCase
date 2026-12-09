
    /* =====================================
       ДОПЪЛНИТЕЛНИ ИЗСЛЕДВАНИЯ
       ===================================== */

    function renderExtraSheet(data, id) {

        const container = $(id + '-rows');
        const count = $(id + '-count');

        if (!container) return;

        if (!data || data.status !== 'OK') {

            container.replaceChildren(
                el(
                    'p',
                    data?.message || 'Няма заредени данни',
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
            count.textContent = `(${records.length})`;
        }
    }

    /* ОБРАЗНИ И МИКРОБИОЛОГИЯ */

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
       АВТОМАТИЧНА СИНХРОНИЗАЦИЯ
       ===================================== */

    let loading = false;

    async function refresh() {

        if (loading) return;

        loading = true;

        status.textContent = 'Зареждане…';

        try {

            const payload = await jsonp(
                $('webapp-url').value
            );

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

            /* ДОПЪЛНИТЕЛНИ SHEETS */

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

            console.error(e);

        } finally {

            loading = false;
        }
    }

    /* =====================================
       ИНИЦИАЛИЗАЦИЯ
       ===================================== */

    function init() {

        if (!$('cards') || !$('live-rows')) {
            return;
        }

        /* НАЛИЧЕН АРХИВ */

        const t = $('live-rows').querySelector('table');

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

        /* ЗАПАЗВАНЕ НА СЪЩЕСТВУВАЩИТЕ ID */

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

                    if (r) {
                        oldIds.set(key(r), a.id);
                    }

                } catch (e) {

                    console.warn(e.message);
                }
            });

        /* ПАНЕЛ С ФИЛТРИ */

        const panel = el('section');

        panel.id = 'lab-filters';

        const grid = el('div', null, 'filter-grid');

        /* ПЕРИОД = ИЗТОЧНИК */

        bindFilter('Период', $('period'));

        /* ВИД ИЗСЛЕДВАНЕ */

        bindFilter('Вид', $('filter'));

        /* ДИНАМИЧНИ ФИЛТРИ */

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

        /* СЪВМЕСТИМОСТ СЪС СТАРИЯ СПИСЪК */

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

        /* ПЪРВОНАЧАЛНО ВИЗУАЛИЗИРАНЕ */

        render();

        /* АВТОМАТИЧНО ЗАРЕЖДАНЕ */

        if ($('webapp-url')?.value) {

            refresh();

        } else {

            status.textContent =
                'Липсва адрес на Google Apps Script';
        }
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
