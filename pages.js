/* Скрипты внутренних страниц: статистика продаж, аукционы онлайн, подбор по бюджету, запчасти,
   о компании, схема работы, отзывы, статьи, вопросы и контакты. Страница определяется по <body data-page>. */
(function () {
  'use strict';

  function hideEmptyOffices() {
    const g = document.querySelector('#office-grid'); if (!g) return;
    const ok = [...g.querySelectorAll('.office')].some(o => !o.hasAttribute('data-dev') && !o.querySelector('[data-dev]'));
    const sec = g.closest('section'); if (sec) { if (ok) sec.removeAttribute('data-dev-empty'); else sec.setAttribute('data-dev-empty', 'hide'); }
  }
  const D = window.TKDemo, A = window.TK_AUCTIONS, moto = window.TK_MOTO || { brands: [], models: [] };
  const store = window.TK.storage, U = window.TK.url;
  const C = (D && D.content.get()) || window.TK_SITE_CONTENT || {};
  const page = document.body.dataset.page;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n || 0).toLocaleString('ru-RU');
  const rub = n => num(Math.round(n / 1000) * 1000) + ' ₽';
  const yen = n => num(n) + ' ¥';
  const date = iso => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const median = arr => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const fillSelect = (sel, values) => values.forEach(v => sel.add(Array.isArray(v) ? new Option(v[1], v[0]) : new Option(v, v)));
  const years = () => Array.from({ length: 20 }, (_, i) => new Date().getFullYear() - i);
  // Фото лота — ссылка на снимок площадки; если его нет или он не открылся, карточка остаётся без фото
  const photo = lot => lot.photo || (lot.photos && lot.photos[0]) || '';
  const lotImg = (l, alt) => photo(l) ? `<img src="${esc(photo(l))}" referrerpolicy="no-referrer" alt="${esc(alt)}" loading="lazy">` : '';
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest('.lot-photo, .listing-gallery, .lot-sheet-img')) t.remove(); }, true);
  const dash = v => (v === null || v === undefined || v === '' ? '—' : v);
  // Цвет лота приходит с аукциона по-английски (BLACK, WHITE / RED, LIGHT BROWN) — на сайте пишем по-русски
  const COLOR_RU = { black: 'чёрный', white: 'белый', blue: 'синий', navy: 'тёмно-синий', gray: 'серый', grey: 'серый', red: 'красный', silver: 'серебристый',
    green: 'зелёный', brown: 'коричневый', beige: 'бежевый', orange: 'оранжевый', yellow: 'жёлтый', purple: 'фиолетовый', pink: 'розовый', gold: 'золотистый',
    bronze: 'бронзовый', wine: 'бордовый', maroon: 'бордовый', cream: 'кремовый', ivory: 'слоновая кость', khaki: 'хаки', matte: 'матовый', pearl: 'перламутровый', metallic: 'металлик' };
  const ruColor = c => {
    const s = String(c || '').trim();
    if (!s) return '';
    if (/actual\s*vehicle|see\s*photo/i.test(s)) return 'по фото';
    const one = part => { const w = part.trim().toLowerCase().split(/\s+/); let pre = '';
      if (w[0] === 'light' || w[0] === 'dark') { pre = w.shift() === 'light' ? 'светло-' : 'тёмно-'; }
      const t = w.map(x => COLOR_RU[x] || null);
      return t.every(Boolean) ? pre + t.join(' ') : part.trim(); };
    const out = s.split(/\s*\/\s*/).map(one).join(' / ');
    return out.charAt(0).toUpperCase() + out.slice(1);
  };
  const km = v => (v ? num(v) + ' км' : '—');
  const gradeTag = l => (l.grade ? `<span class="lot-grade" title="Оценка аукциона">★ ${l.grade}</span>` : '');

  // Стоимость «под ключ»: единый движок calc.js (пошлина по объёму, акциз, НДС, сбор, курс ЦБ)
  const modelHp = id => (moto.models.find(m => m.id === id) || {}).hp || 0;
  function turnkey(jpy, cc, hp, electric) {
    const r = window.TKCalc.quick({ priceJpy: jpy, cc, hp, electric });
    return { parts: r.parts.map(p => [p[0], p[1]]), total: r.total, r };
  }
  const tkLot = (l, jpy) => turnkey(jpy, l.engine_cc, modelHp(l.model_id), !l.engine_cc);
  const tkModel = (m, jpy) => turnkey(jpy, m.engine, m.hp, !m.engine);
  const lotHref = l => U('auctions/lot/') + '?id=' + encodeURIComponent(l.id);
  const listingHref = l => (window.TK.listingUrl ? window.TK.listingUrl(l) : U('market/item/') + '?id=' + encodeURIComponent(l.id));
  const modelUrl = id => { const m = moto.models.find(x => x.id === id); return m ? U(window.TKShell.modelPath(m.brand, m.model)) : ''; };

  // ------------------------------------------------------------ лоты: статистика и онлайн
  function lotsPage(kind) {
    const all = kind === 'stats' ? A.stats : A.online;
    const form = $('#lot-filters'), grid = $('#lot-grid'), sort = $('#lot-sort'), pages = $('#lot-pages');
    fillSelect(form.brand, moto.brands.map(b => b.name).filter(n => all.some(l => l.brand === n)));
    fillSelect(form.category, [...new Set(all.map(l => l.category))]);
    fillSelect(form.year_from, years());
    fillSelect(form.house, A.houses);
    // Предзаполнение: с главной или из ссылки ?brand=…&model=…
    const pre = store.getJSON('tk-prefill-lots', null) || {};
    let openId = null;
    new URLSearchParams(location.search).forEach((v, k) => { if (k === 'lot' && A.find(v)) openId = v; else pre[k] = v; });
    store.remove('tk-prefill-lots');
    Object.entries(pre).forEach(([k, v]) => { if (form[k] && k !== 'kind') form[k].value = v; });
    let current = 1; const PER = 24;
    function filtered() {
      const f = Object.fromEntries(new FormData(form)); const q = (f.model || '').trim().toLowerCase(); const lotq = (f.lot || '').trim().toLowerCase();
      const [ccMin, ccMax] = (f.cc || '0-99999').split('-').map(Number);
      let list = all.filter(l => (!f.brand || l.brand === f.brand) && (!q || l.model.toLowerCase().includes(q)) && (!f.category || l.category === f.category)
        && (!f.year_from || l.year >= Number(f.year_from)) && (!f.mileage || l.mileage_km <= Number(f.mileage)) && (!f.cc || ((l.engine_cc || 0) >= ccMin && (l.engine_cc || 0) <= ccMax))
        && (!f.grade || l.grade >= Number(f.grade)) && (!f.house || l.house === f.house) && (!lotq || l.lot_no.includes(lotq) || l.frame.toLowerCase().includes(lotq))
        && (!f.price_from || (l.final_jpy || l.start_jpy) >= Number(f.price_from)) && (!f.price_to || (l.final_jpy || l.start_jpy) <= Number(f.price_to))
        && (kind !== 'stats' || !f.sold || l.status === 'sold'));
      const price = l => l.final_jpy || l.start_jpy || 0;
      const s = sort.value;
      if (s === 'cheap') list.sort((a, b) => price(a) - price(b)); else if (s === 'expensive') list.sort((a, b) => price(b) - price(a)); else if (s === 'year') list.sort((a, b) => (b.year || 0) - (a.year || 0));
      return list;
    }
    function timeLeft(iso) { const ms = new Date(iso) - Date.now(); if (ms <= 0) return 'идут торги'; const d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000); return 'через ' + (d ? d + ' дн. ' : '') + h + ' ч'; }
    function card(l) {
      const price = kind === 'stats' ? (l.status === 'sold' && l.final_jpy ? `<b>${yen(l.final_jpy)}</b><small>≈ ${rub(l.final_jpy * A.rate())} на аукционе</small>` : '<b>Не продан</b><small>' + (l.start_jpy ? 'старт ' + yen(l.start_jpy) : 'старт не указан') + '</small>')
        : l.start_jpy ? `<b>${yen(l.start_jpy)}</b><small>стартовая · ≈ ${rub(l.start_jpy * A.rate())}</small>` : '<b>Цена по запросу</b><small>стартовая не указана</small>';
      return `<article class="lot-card" data-lot="${l.id}" data-lot-href="${lotHref(l, kind)}" tabindex="0"><div class="lot-photo">${lotImg(l, l.brand + ' ' + l.model)}<span class="lot-badge ${l.status}">${kind === 'stats' ? (l.status === 'sold' ? 'Продан' : 'Не продан') : esc(timeLeft(l.date))}</span>${gradeTag(l)}<button class="favorite ${TK.lotFav.has(l.id) ? 'on' : ''}" type="button" data-fav-lot="${l.id}" aria-pressed="${TK.lotFav.has(l.id)}" aria-label="${TK.lotFav.has(l.id) ? 'Убрать из избранного' : 'В избранное'}">♥</button></div>
        <div class="lot-body"><small>${esc(l.house)} · ${date(l.date)} · лот № ${esc(l.lot_no)}</small><h3>${esc(l.brand)} ${esc(l.model)}</h3>
        <dl class="lot-specs"><div><dt>Год</dt><dd>${dash(l.year)}</dd></div><div><dt>Пробег</dt><dd>${km(l.mileage_km)}</dd></div><div><dt>Объём</dt><dd>${l.engine_cc ? num(l.engine_cc) + ' см³' : '—'}</dd></div></dl>
        <div class="lot-price">${price}</div>
        </div></article>`;
    }
    // Карточка лота целиком кликабельна (кроме значка «в избранное»)
    document.addEventListener('click', e => { const c = e.target.closest('.lot-card[data-lot-href]'); if (c && !e.target.closest('a,button')) location.href = c.dataset.lotHref; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.lot-card[data-lot-href]')) location.href = e.target.dataset.lotHref; });
    function render() {
      const list = filtered(); const total = Math.max(1, Math.ceil(list.length / PER)); current = Math.min(current, total);
      $('#lot-count').textContent = num(list.length);
      grid.innerHTML = list.slice((current - 1) * PER, current * PER).map(card).join('');
      $('#lot-empty').style.display = list.length ? 'none' : 'block';
      if (kind === 'stats') {
        const sold = list.filter(l => l.status === 'sold' && l.final_jpy).map(l => l.final_jpy);
        $('#lot-summary').innerHTML = sold.length ? `<div><b>${num(sold.length)}</b><span>продаж по фильтру</span></div><div><b>${yen(median(sold))}</b><span>медианная цена · ≈ ${rub(median(sold) * A.rate())}</span></div><div><b>${yen(Math.min(...sold))}</b><span>минимум</span></div><div><b>${yen(Math.max(...sold))}</b><span>максимум</span></div><div><b>≈ —</b><span>ориентир под ключ по медиане</span></div>` : '';
        if (sold.length) { const first = list.find(l => l.status === 'sold' && l.final_jpy); $('#lot-summary').lastElementChild.querySelector('b').textContent = '≈ ' + rub(tkLot(first, median(sold)).total); }
      }
      const btn = (p, t = p, dis = false, cur = false) => `<button type="button" data-p="${p}" ${dis ? 'disabled' : ''} class="${cur ? 'active' : ''}" ${cur ? 'aria-current="page"' : ''}>${t}</button>`;
      const nums = []; for (let p = Math.max(1, current - 2); p <= Math.min(total, current + 2); p++) nums.push(btn(p, p, false, p === current));
      pages.innerHTML = total > 1 ? btn(current - 1, '←', current === 1) + (current > 3 ? btn(1) + '<span>…</span>' : '') + nums.join('') + (current < total - 2 ? '<span>…</span>' + btn(total) : '') + btn(current + 1, '→', current === total) : '';
    }
    // список обновляется кнопкой «Применить»
    form.addEventListener('submit', e => { e.preventDefault(); current = 1; render(); });
    if (form.model && window.TK.modelPicker) window.TK.modelPicker(form.model, { brandSelect: form.brand });
    form.addEventListener('reset', () => setTimeout(() => { current = 1; render(); }));
    sort.addEventListener('change', render);
    pages.addEventListener('click', e => { const b = e.target.closest("[data-p]"); if (!b || b.disabled) return; current = Number(b.dataset.p); render(); grid.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
    render();
    const m = location.hash.match(/^#lot-([\w-]+)$/); if (m || openId) { location.replace(lotHref({ id: openId || m[1] })); return; }
  }
  // Страница лота: auctions/lot/?id=… (когда будет сервер — auctions/lot/<id>/)
  function lotBody(l, kind) {
    const same = l.model_id ? A.stats.filter(x => x.model_id === l.model_id && x.status === 'sold' && x.final_jpy) : [];
    const med = median(same.map(x => x.final_jpy));
    const base = l.final_jpy || med || l.start_jpy || 0;
    const tk = tkLot(l, base);
    const pics = (l.photos && l.photos.length) ? l.photos : [photo(l)].filter(Boolean);
    return `${modelUrl(l.model_id) ? `<p><a class="cab-link-inline" href="${modelUrl(l.model_id)}">Всё о модели: цены продаж, другие лоты, объявления</a></p>` : ''}
      ${pics.length ? `<div class="listing-gallery">${pics.map((src, i) => `<img src="${esc(src)}" referrerpolicy="no-referrer" alt="Фото ${i + 1}" loading="lazy">`).join('')}</div>` : ''}
      <dl class="listing-specs"><div><dt>Дата торгов</dt><dd>${date(l.date)}</dd></div><div><dt>Площадка</dt><dd>${esc(l.house)}</dd></div><div><dt>Год</dt><dd>${dash(l.year)}</dd></div><div><dt>Пробег</dt><dd>${km(l.mileage_km)}</dd></div><div><dt>Объём</dt><dd>${l.engine_cc ? num(l.engine_cc) + ' см³' : '—'}</dd></div><div><dt>Оценка</dt><dd>${dash(l.grade)}</dd></div><div><dt>Цвет</dt><dd>${esc(dash(ruColor(l.color)))}</dd></div><div><dt>Номер рамы</dt><dd>${esc(dash(l.frame))}</dd></div>${l.category ? `<div><dt>Класс</dt><dd>${esc(l.category)}</dd></div>` : ''}${l.location ? `<div><dt>Где лот</dt><dd>${esc(l.location)}, Япония</dd></div>` : ''}${l.docs ? `<div><dt>Японские документы</dt><dd>${l.docs === 'with' ? 'Есть' : 'Нет (только рама)'}</dd></div>` : ''}
      <div><dt>${l.final_jpy ? (l.status === 'sold' ? 'Цена продажи' : 'Последняя ставка') : 'Стартовая цена'}</dt><dd>${l.final_jpy || l.start_jpy ? yen(l.final_jpy || l.start_jpy) : 'не указана'}</dd></div>${l.model_id ? `<div><dt>Продаж модели за полгода</dt><dd>${same.length}${med ? ' · медиана ' + yen(med) : ''}</dd></div>` : ''}</dl>
      ${l.sheet_url ? `<figure class="lot-sheet-img"><img src="${esc(l.sheet_url)}" referrerpolicy="no-referrer" alt="Аукционный лист" loading="lazy"><figcaption>Аукционный лист</figcaption></figure>` : ''}
      ${l.notes ? `<div class="lot-notes"><h3>Замечания инспектора</h3><p>${esc(l.notes).replace(/\n/g, '<br>')}</p></div>` : ''}
      ${base ? `<div class="lot-turnkey"><h3>Ориентир под ключ ≈ ${rub(tk.total)}</h3><p>${l.final_jpy ? (l.status === 'sold' ? 'По цене продажи этого лота.' : 'По последней ставке на торгах.') : med ? 'По медианной цене продаж этой модели — реальная цена торгов может отличаться.' : 'По стартовой цене — итог торгов будет выше.'}</p>
      <ul>${tk.parts.map(([t, v]) => `<li><span>${esc(t)}</span><b>${rub(v)}</b></li>`).join('')}</ul><p class="cab-muted">${esc((C.budget || {}).note || '')} <a href="${U('calculator/')}">Подробный расчёт</a></p></div>`
        : `<div class="lot-turnkey"><h3>Ориентир под ключ</h3><p>Стартовая цена лота не указана — рассчитаем стоимость под ключ по вашей ставке. <a href="${U('calculator/')}">Калькулятор растаможки</a></p></div>`}
      <div class="cab-actions-row">${kind === 'online' ? `<button class="button primary" type="button" data-modal="order" data-lot="${esc(l.house + ' № ' + l.lot_no)}" data-brand="${esc(l.brand)}" data-model="${esc(l.model)}" data-title="${esc(l.brand + ' ' + l.model + (l.year ? ', ' + l.year : ''))}">Хочу этот лот</button>` : `<button class="button primary" type="button" data-modal="order" data-brand="${esc(l.brand)}" data-model="${esc(l.model)}">Хочу этот лот</button>`}<button class="button ghost" type="button" data-modal="subscribe" data-brand="${esc(l.brand)}" data-model="${esc(l.model)}">Подписаться на похожие</button></div>`;
  }
  async function lotPage() {
    const id = new URLSearchParams(location.search).get('id') || '';
    const box = $('#lot-page');
    const l = id ? await A.details(id) : null;
    if (!l) { $('#lot-title').textContent = 'Лот не найден'; box.innerHTML = `<p>Лот снят с торгов или ссылка устарела.</p><div class="cab-actions-row"><a class="button primary" href="${U('auctions/online/')}">Торги онлайн</a><a class="button ghost" href="${U('auctions/stats/')}">Статистика продаж</a></div>`; return; }
    const kind = l.status === 'sold' || l.status === 'unsold' ? 'stats' : 'online';
    const name = `${l.brand} ${l.model}` + (l.year ? `, ${l.year}` : '');
    document.title = `${name} — лот № ${l.lot_no}, ${l.house} — Takuhakobu`;
    $('#lot-crumb').innerHTML = kind === 'stats' ? `<a href="${U('auctions/stats/')}">Статистика продаж</a>` : `<a href="${U('auctions/online/')}">Торги онлайн</a>`;
    $('#lot-name').textContent = name;
    const past = kind === 'online' && new Date(l.date).getTime() < Date.now() - 12 * 3600e3;   // торги прошли, итога в данных ещё нет
    $('#lot-kicker').innerHTML = `${esc(l.house)} · лот № ${esc(l.lot_no)} · ${kind === 'stats' ? (l.status === 'sold' ? 'продан ' : 'не продан, торги ') : 'торги '}${date(l.date)}${past ? ' · итог торгов пока неизвестен' : ''}`;
    $('#lot-title').textContent = name;
    box.innerHTML = lotBody(l, kind) + `<p class="lot-share"><button class="cab-link-inline" type="button" data-copy-link>Скопировать ссылку на лот</button></p>`;
    box.addEventListener('click', e => { const b = e.target.closest('[data-copy-link]'); if (b) navigator.clipboard?.writeText(location.href).then(() => { b.textContent = 'Ссылка скопирована'; }, () => {}); });
  }

  // ------------------------------------------------------------ калькулятор растаможки
  // Используется на странице calculator/ и (упрощённо) на страницах моделей.
  const dmy = isoDate => isoDate ? isoDate.split('-').reverse().join('.') : '';
  const rate4 = r => r.toLocaleString('ru-RU', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  // Экран калькулятора: крупный итог, плитки по статьям, подробная раскладка — по кнопке
  function calcResultHtml(r, rate, full) {
    const R = window.TKCalc.rub, P = r.parts;
    const rateLine = rate ? `${rate.live ? 'Курс ЦБ' : 'Сохранённый курс ЦБ'} на ${dmy(rate.date)}: <b>${rate4(rate.rate)} ₽</b> за 1 ¥${r.fxPct ? ` · с наценкой банка +${String(r.fxPct).replace('.', ',')}%: <b>${rate4(rate.rate * (1 + r.fxPct / 100))} ₽</b>` : ''}` : 'Загружаем курс ЦБ…';
    const tile = (label, value, note, cls = '') => `<div class="calc-tile ${cls}"><span>${label}</span><b>${R(value)}</b>${note ? `<small>${note}</small>` : ''}</div>`;
    const row = p => `<li><span>${esc(p[0])}${p[2] ? `<small>${esc(p[2])}</small>` : ''}</span><b>${R(p[1])}</b></li>`;
    return `<div class="calc-display"><span>Итого под ключ</span><output>${R(r.total)}</output><small>${rateLine}${rate && !rate.live ? ' · актуальный курс сейчас недоступен' : ''}</small></div>
      <div class="calc-tiles">
        ${tile('Мотоцикл и доставка', r.goods, 'лот, расходы в Японии, фрахт')}
        ${tile('Таможенные платежи', r.customs, `${Math.round(r.customs / Math.max(1, r.total) * 100)}% от итога`, 'accent')}
        ${tile(r.client === 'company' ? 'Комиссия и оформление' : 'Комиссия, взнос и оформление', r.services, r.client === 'company' ? `комиссия ${String(Math.round(r.commPct * 100) / 100).replace('.', ',')}%, СВХ, брокер, банк` : `комиссия ${String(Math.round(r.commPct * 100) / 100).replace('.', ',')}%, взнос, СВХ, брокер, банк`)}
      </div>
      <div class="calc-customs">
        <div><span>Пошлина ${r.dutyRate}%</span><b>${R(r.duty)}</b></div>
        <div><span>Акциз</span><b>${r.excise ? R(r.excise) : 'нет'}</b></div>
        <div><span>НДС ${r.vatRate}%</span><b>${R(r.vat)}</b></div>
        <div><span>Сбор</span><b>${R(r.fee)}</b></div>
      </div>
      <details class="calc-details"${full === 'open' ? ' open' : ''}><summary>Подробный расчёт</summary>
        <ul>${P.slice(0, r.split[0]).map(row).join('')}<li class="sum"><span>Таможенная стоимость</span><b>${R(r.customsValue)}</b></li>${P.slice(r.split[0], r.split[1]).map(row).join('')}<li class="sum"><span>Всего таможне</span><b>${R(r.customs)}</b></li>${P.slice(r.split[1]).map(row).join('')}</ul>
        <p class="cab-muted">Ставки — по Таможенному тарифу ЕАЭС и Налоговому кодексу РФ на ${dmy(window.TKCalc.rules.checked)}. Таможня считает по курсу на день подачи декларации; цену лота определяют торги.</p></details>`;
  }
  function calculatorPage() {
    const form = $('#calc-form'), out = $('#calc-result'), b = C.budget || {};
    const note = $('#calc-model-note'), noteDefault = note.textContent;
    let model = null;
    const setModel = m => { model = m || null; if (m) { form.cc.value = m.engine; form.hp.value = m.hp; note.innerHTML = `${esc(m.category)} · ${m.engine ? m.engine + ' см³' : 'электро'} · ${m.hp} л.с. — <a class="cab-link-inline" href="${U(window.TKShell.modelPath(m.brand, m.model))}">цены и лоты ${esc(m.brand + ' ' + m.model)}</a>`; } else note.textContent = noteDefault; };
    window.TK.modelPicker(form.q, { onPick: m => { setModel(m); draw(); } });
    const fb = { ...((window.TK_SITE_CONTENT || {}).budget || {}), ...b }; const nb = k => Number(fb[k]) || 0;
    form.japan.value = nb('auction_fee_jpy') + nb('japan_delivery_jpy') + nb('port_fees_jpy'); form.russia.value = fb.russia_costs_rub ?? '';
    form.container.innerHTML = `<option value="40">40 футов, 16 мотоциклов — ${num(nb('freight_40_jpy'))} ¥</option><option value="20">20 футов, 8 мотоциклов — ${num(nb('freight_20_jpy'))} ¥</option>`;
    form.date.value = window.TKCalc.iso(new Date()); form.date.max = form.date.value;
    const q = new URLSearchParams(location.search);
    const m0 = q.get('model') && moto.models.find(x => String(x.id) === q.get('model'));
    if (m0) { form.q.value = m0.brand + ' ' + m0.model; setModel(m0); }
    ['price', 'cc', 'hp', 'date'].forEach(k => { if (q.get(k)) form[k].value = q.get(k); });
    // «Кто покупает»: частный клиент (агентский взнос + комиссия) или компания (только комиссия)
    const setClient = v => { form.client.value = v === 'company' ? 'company' : 'private'; $$('[data-client]', form).forEach(x => { const on = x.dataset.client === form.client.value; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); };
    setClient(q.get('client'));
    $$('[data-client]', form).forEach(x => x.addEventListener('click', () => { setClient(x.dataset.client); draw(); }));
    let rate = null, seq = 0;
    const read = () => { const f = new FormData(form); const n = k => f.get(k) === '' ? undefined : Number(f.get(k)); return { priceJpy: n('price') || 0, cc: n('cc') || 0, hp: n('hp') || 0, electric: !(n('cc') > 0), japanCostsJpy: n('japan'), container: n('container') || 40, russiaCostsRub: n('russia'), date: f.get('date'), client: f.get('client') === 'company' ? 'company' : 'private' }; };
    function draw() {
      const o = read(); const r = window.TKCalc.compute({ ...o, rate: rate && rate.rate });
      const open = out.querySelector('.calc-details')?.open;
      out.innerHTML = calcResultHtml(r, rate, open ? 'open' : '');
      $$('.calc-quick [data-price]', form).forEach(x => x.classList.toggle('active', Number(x.dataset.price) === o.priceJpy));
      const p = new URLSearchParams(); if (model) p.set('model', model.id); p.set('price', o.priceJpy); if (!model || o.cc !== model.engine) p.set('cc', o.cc); if (!model || o.hp !== model.hp) p.set('hp', o.hp); if (o.date !== window.TKCalc.iso(new Date())) p.set('date', o.date); if (o.client === 'company') p.set('client', 'company');
      history.replaceState(null, '', location.pathname + '?' + p.toString());
      ['#calc-order', '#calc-send'].forEach(s => { const order = $(s); if (!order) return; order.dataset.brand = model ? model.brand : ''; order.dataset.model = model ? model.model : '';
        order.dataset.note = `Расчёт с сайта (${o.client === 'company' ? 'компания' : 'частный клиент'}): ${model ? model.brand + ' ' + model.model + ', ' : ''}${o.cc} см³, ${o.hp} л.с., цена ${num(o.priceJpy)} ¥, итог ≈ ${window.TKCalc.rub(r.total)} (курс на ${dmy(rate ? rate.date : '')})`; });
      last = { o, r };
      // расчёт изменился — прежний сохранённый к нему больше не относится
      if (savedKey && savedKey !== keyOf()) { savedId = null; savedKey = ''; setSaved(''); }
    }
    // ---- сохранение расчёта: в кабинет клиента и к заявке, которую он отправит
    let last = null, savedId = null, savedKey = '';
    const keyOf = () => last ? JSON.stringify([last.o, rate && rate.rate]) : '';
    const setSaved = html => { const s = $('#calc-saved'); if (s) s.innerHTML = html; ['#calc-order', '#calc-send'].forEach(x => { const b = $(x); if (b) b.dataset.calculation = savedId || ''; }); };
    async function saveCalc(quiet) {
      const D = window.TKDemo; if (!D || !D.calc || !last || !rate) return null;
      if (savedId && savedKey === keyOf()) return savedId;
      const { o, r } = last;
      const title = (model ? model.brand + ' ' + model.model : `${o.cc} см³, ${o.hp} л.с.`) + ' · ' + num(o.priceJpy) + ' ¥';
      try {
        const c = await D.calc.save({ profile: 'moto', title, rate: rate.rate, rate_date: rate.date,
          input: { model_id: model ? model.id : null, model: model ? model.brand + ' ' + model.model : null, price_jpy: o.priceJpy, cc: o.cc, hp: o.hp, electric: o.electric, japan_costs_jpy: o.japanCostsJpy, container: o.container, russia_costs_rub: o.russiaCostsRub, date: o.date, client: o.client },
          result: { total: r.total, customs: r.customs, duty: r.duty, duty_rate: r.dutyRate, excise: r.excise, vat: r.vat, vat_rate: r.vatRate, parts: r.parts } });
        savedId = c.id; savedKey = keyOf();
        const inCab = D.auth && D.auth.current && D.auth.current();
        setSaved(quiet ? '' : `Расчёт сохранён${inCab ? ` — <a class="cab-link-inline" href="${U('cabinet.html')}#calculations">в кабинете</a>` : '. Его увидит менеджер, если вы отправите заявку'}.`);
        return c.id;
      } catch (ex) { setSaved(esc(ex.userMessage || ex.message)); return null; }
    }
    $('#calc-save')?.addEventListener('click', () => { if (!rate) { setSaved('Дождитесь курса ЦБ — без него расчёт неполный.'); return; } saveCalc(false); });
    // заявка из калькулятора всегда уходит вместе с расчётом: сохраняем до того, как откроется форма
    ['#calc-order', '#calc-send'].forEach(s => $(s)?.addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true;
      try { await saveCalc(true); } finally { b.disabled = false; }
      window.TK.openModal('order', { ...b.dataset });
    }));
    async function loadRate() { const my = ++seq; rate = null; draw(); const r = await window.TKCalc.getRate(form.date.value); if (my === seq) { rate = r; draw(); } }
    form.addEventListener('input', e => {
      if (e.target.name === 'q') { if (!e.target.value.trim()) setModel(null); return; }
      if (e.target.name === 'cc' || e.target.name === 'hp') { if (model && (Number(form.cc.value) !== model.engine || Number(form.hp.value) !== model.hp)) note.textContent = 'Объём и мощность изменены вручную.'; }
      if (e.target.name === 'date') loadRate(); else draw();
    });
    form.addEventListener('click', e => { const bt = e.target.closest('[data-price]'); if (bt) { form.price.value = bt.dataset.price; draw(); } });
    form.addEventListener('submit', e => e.preventDefault());
    loadRate();
  }

  // ------------------------------------------------------------ страницы моделей и марок (moto/)
  // Описание, характеристики и ставки вписаны в страницу при сборке. Здесь — живые данные:
  // продажи на аукционах, ближайшие лоты, объявления и расчёт «под ключ».

  const miniLot = (l, kind) => `<a class="lot-card mini" href="${lotHref(l, kind)}"><div class="lot-photo">${lotImg(l, l.brand + ' ' + l.model + (l.year ? ' ' + l.year : ''))}<span class="lot-badge ${l.status}">${kind === 'stats' ? (l.status === 'sold' ? 'Продан ' + new Date(l.date).toLocaleDateString('ru-RU') : 'Не продан') : 'Торги ' + new Date(l.date).toLocaleDateString('ru-RU')}</span>${gradeTag(l)}<button class="favorite ${TK.lotFav.has(l.id) ? 'on' : ''}" type="button" data-fav-lot="${l.id}" aria-pressed="${TK.lotFav.has(l.id)}" aria-label="${TK.lotFav.has(l.id) ? 'Убрать из избранного' : 'В избранное'}">♥</button></div>
    <div class="lot-body"><small>${esc(l.house)} · лот № ${esc(l.lot_no)}</small><h3>${esc(l.brand)} ${esc(l.model)}</h3><dl class="lot-specs"><div><dt>Год</dt><dd>${dash(l.year)}</dd></div><div><dt>Пробег</dt><dd>${km(l.mileage_km)}</dd></div></dl>
    <div class="lot-price">${(() => { const p = kind === 'stats' ? (l.final_jpy || l.start_jpy) : l.start_jpy; return p ? `<b>${yen(p)}</b><small>${kind === 'stats' ? (l.final_jpy ? (l.status === 'sold' ? 'цена продажи' : 'последняя ставка') : 'старт') : 'стартовая цена'}</small>` : '<b>Цена по запросу</b><small>не указана</small>'; })()}</div></div></a>`;
  const listingCard = l => `<a class="listing-card${D.util.isCompany(l) ? ' own' : ''}" href="${listingHref(l)}"><div class="listing-photo"><span class="stock-badge s-${D.util.stockStatus(l)}">${D.util.isCompany(l) ? 'Takuhakobu · ' : ''}${D.util.STOCK[D.util.stockStatus(l)]}</span>${l.photos?.[0] ? `<img src="${esc(l.photos[0])}" alt="${esc(l.title)}" loading="lazy">` : ''}${l.demo ? '<span class="listing-demo" data-dev="remove">демо</span>' : ''}<button class="favorite ${D.favorites.has(l.id) ? 'on' : ''}" type="button" data-fav-listing="${l.id}" aria-pressed="${D.favorites.has(l.id)}" aria-label="${D.favorites.has(l.id) ? 'Убрать из избранного' : 'В избранное'}">♥</button></div><div class="listing-body"><small>${D.util.isCompany(l) ? 'Takuhakobu' : l.dealer_id ? 'Мотосалон' : 'Частное лицо'} · ${esc(l.city || '')}</small><h3>${esc(l.title)}</h3><div class="bike-specs"><span>${esc(l.year)}</span>${l.mileage_km != null ? `<span>${num(l.mileage_km)} км</span>` : ''}</div><p class="listing-price">${num(l.price)} ₽</p></div></a>`;
  function priceStats(sold) {
    const prices = sold.map(l => l.final_jpy); const med = median(prices);
    const byYear = {}; sold.forEach(l => { const y = l.year || 'не указан'; (byYear[y] = byYear[y] || []).push(l.final_jpy); });
    const rows = Object.keys(byYear).sort((a, b) => (Number(b) || 0) - (Number(a) || 0)).map(y => `<tr><td>${y}</td><td>${byYear[y].length}</td><td>${yen(Math.min(...byYear[y]))}</td><td>${yen(median(byYear[y]))}</td><td>${yen(Math.max(...byYear[y]))}</td></tr>`).join('');
    return { med, html: `<div class="lot-summary"><div><b>${num(sold.length)}</b><span>продаж за полгода</span></div><div><b>${yen(med)}</b><span>медианная цена · ≈ ${rub(med * A.rate())}</span></div><div><b>${yen(Math.min(...prices))}</b><span>минимум</span></div><div><b>${yen(Math.max(...prices))}</b><span>максимум</span></div></div>
      <div class="table-wrap"><table class="price-table"><thead><tr><th>Год выпуска</th><th>Продаж</th><th>Минимум</th><th>Медиана</th><th>Максимум</th></tr></thead><tbody>${rows}</tbody></table></div>` };
  }
  function modelPage() {
    const id = Number(document.body.dataset.modelId); const m = moto.models.find(x => x.id === id); if (!m) return;
    const sold = A.stats.filter(l => l.model_id === id && l.status === 'sold' && l.final_jpy).sort((a, b) => b.date.localeCompare(a.date));
    const online = A.online.filter(l => l.model_id === id);
    const ps = sold.length ? priceStats(sold) : null;
    $('#model-prices').innerHTML = ps ? ps.html + `<h3 class="sub-h">Последние продажи</h3><div class="lot-grid mini">${sold.slice(0, 4).map(l => miniLot(l, 'stats')).join('')}</div><p><a class="cab-link-inline" href="${U('auctions/stats/')}?brand=${encodeURIComponent(m.brand)}&model=${encodeURIComponent(m.model)}">Все продажи ${esc(m.brand + ' ' + m.model)}</a></p>`
      : `<div class="market-empty is-shown">За последние полгода продаж этой модели на аукционах не было. <button class="cab-link-inline" type="button" data-modal="subscribe" data-brand="${esc(m.brand)}" data-model="${esc(m.model)}">Подпишитесь</button> — сообщим, когда появится лот.</div>`;
    $('#model-lots').innerHTML = online.length ? `<div class="lot-grid mini">${online.slice(0, 8).map(l => miniLot(l, 'online')).join('')}</div>${online.length > 8 ? `<p><a class="cab-link-inline" href="${U('auctions/online/')}?brand=${encodeURIComponent(m.brand)}&model=${encodeURIComponent(m.model)}">Все лоты (${online.length})</a></p>` : ''}`
      : `<div class="market-empty is-shown">На ближайших торгах этой модели нет. Подписка пришлёт сообщение, как только лот появится.</div>`;
    $('#model-lots-count').textContent = online.length ? '· ' + online.length : '';
    const listings = D ? D.listings.publicList().filter(l => l.model_id === id).sort((a, b) => D.util.isCompany(b) - D.util.isCompany(a)) : [];
    // фильтр по состоянию: новые / с пробегом
    const inSrc = (l, v) => (l.condition === 'new' ? 'new' : 'used') === v;
    const SRC = [['', 'Все'], ['new', 'Новые'], ['used', 'С пробегом']];
    let msrc = '';
    const drawModelListings = () => {
      const box = $('#model-listings'); if (!box) return;
      const list = listings.filter(l => !msrc || inSrc(l, msrc));
      const chips = listings.length > 1 ? `<div class="source-chips" role="group" aria-label="Состояние">${SRC.filter(([v]) => !v || listings.some(l => inSrc(l, v))).map(([v, label]) => `<button class="source-chip${v === msrc ? ' on' : ''}" type="button" data-model-src="${v}" aria-pressed="${v === msrc}">${label}</button>`).join('')}</div>` : '';
      box.innerHTML = chips + (list.length ? `<div class="listing-grid">${list.slice(0, 6).map(listingCard).join('')}</div>` : `<div class="market-empty is-shown">${msrc ? 'Объявлений этой модели с таким состоянием нет.' : 'Сейчас в продаже в России нет.'} <a class="cab-link-inline" href="${U('cabinet.html')}#new-listing">Продаёте такой мотоцикл? Разместите объявление бесплатно</a>.</div>`);
    };
    drawModelListings();
    $('#model-listings')?.addEventListener('click', e => { const b = e.target.closest('[data-model-src]'); if (!b) return; msrc = b.dataset.modelSrc; drawModelListings(); });
    // мини-калькулятор: цена лота подставлена по медиане продаж
    const form = $('#model-calc'), out = $('#model-calc-result');
    form.price.value = Math.round((ps ? ps.med : 400000) / 1000) * 1000;
    let rate = null;
    const draw = () => { const r = window.TKCalc.compute({ priceJpy: Number(form.price.value) || 0, cc: m.engine, hp: m.hp, electric: !m.engine, rate: rate && rate.rate }); out.innerHTML = calcResultHtml(r, rate, false);
      $('#model-calc-full').href = U('calculator/') + '?model=' + m.id + '&price=' + (Number(form.price.value) || 0); };
    form.addEventListener('input', draw); form.addEventListener('submit', e => e.preventDefault());
    draw(); window.TKCalc.getRate().then(r => { rate = r; draw(); });
  }
  function brandPage() {
    const brand = document.body.dataset.brand, cat = document.body.dataset.category;
    const fit = l => cat ? l.category === cat : l.brand === brand;
    const online = A.online.filter(fit), sold = A.stats.filter(l => fit(l) && l.status === 'sold' && l.final_jpy);
    $$('[data-model-stat]').forEach(el => { const id = Number(el.dataset.modelStat); const on = online.filter(l => l.model_id === id).length, st = sold.filter(l => l.model_id === id); el.innerHTML = `${on ? `<b>${on}</b> на торгах` : 'нет на торгах'}${st.length ? ` · медиана ${yen(median(st.map(l => l.final_jpy)))}` : ''}`; });
    $('#brand-lots').innerHTML = online.length ? `<div class="lot-grid mini">${online.slice(0, 8).map(l => miniLot(l, 'online')).join('')}</div><p><a class="cab-link-inline" href="${U('auctions/online/')}?${cat ? 'category=' + encodeURIComponent(cat) : 'brand=' + encodeURIComponent(brand)}">Все лоты ${esc(cat ? 'класса «' + cat + '»' : brand)} на торгах (${online.length})</a></p>` : '<div class="market-empty is-shown">Сейчас лотов этой марки нет.</div>';
  }
  function motoIndexPage() {
    const list = $('#moto-list'), form = $('#moto-filter'); if (!list || !form) return;
    const rows = $$('[data-row]', list), heads = $$('[data-brand-head]', list);
    window.TK.modelPicker(form.q, { clear: false, source: form.classList.contains('car-filter') ? 'cars' : undefined, onPick: m => { form.q.value = ''; } });
    const fillModels = () => { const br = form.brand.value, keep = form.model.value; const names = [...new Set(rows.filter(r => !br || r.dataset.brandOf === br).map(r => r.dataset.model))].sort((x, y) => x.localeCompare(y, 'ru'));
      form.model.innerHTML = '<option value="">' + (br ? 'Все модели' : 'Сначала выберите марку') + '</option>' + (br ? names.map(n => '<option>' + n.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</option>').join('') : '');
      form.model.disabled = !br; form.model.value = names.includes(keep) ? keep : ''; };
    const apply = () => { const q = form.q.value.trim().toLowerCase(), cat = form.category.value, br = form.brand.value, mod = form.model.value, vol = form.volume.value; let n = 0;
      const [v1, v2] = vol ? vol.split('-').map(Number) : [0, 0];
      rows.forEach(r => { const cc = Number(r.dataset.engine) || 0; const ok = (!q || r.dataset.search.includes(q)) && (!cat || r.dataset.category === cat) && (!br || r.dataset.brandOf === br) && (!mod || r.dataset.model === mod) && (!vol || (v2 === 0 ? cc === 0 : cc >= v1 && cc <= v2)); r.hidden = !ok; if (ok) n++; });
      heads.forEach(h => { h.hidden = !rows.some(r => !r.hidden && r.dataset.brandOf === h.dataset.brandHead); });
      $('#moto-count').textContent = n; list.classList.toggle('m-idle', !q && !cat && !br && !mod && !vol); window.TK.moreRefresh && window.TK.moreRefresh(list); };
    const q0 = new URLSearchParams(location.search); if (q0.get('category')) form.category.value = q0.get('category'); if (q0.get('q')) form.q.value = q0.get('q'); if (q0.get('brand')) form.brand.value = q0.get('brand'); fillModels();
    form.addEventListener('change', e => { if (e.target.name === 'brand') fillModels(); }); form.addEventListener('reset', () => setTimeout(() => { fillModels(); apply(); })); form.addEventListener('submit', e => { e.preventDefault(); apply(); }); apply();
    $$('[data-on-auction]').forEach(el => { const n = A.online.filter(l => l.brand === el.dataset.onAuction).length; el.textContent = n ? n + ' на торгах' : ''; });
  }

  // ------------------------------------------------------------ подбор по бюджету
  function budgetPage() {
    const form = $('#budget-form');
    fillSelect(form.category, [...new Set(moto.models.map(m => m.category))]);
    fillSelect(form.year, years());
    fillSelect(form.brand, moto.brands.map(b => b.name));
    $('#budget-note').textContent = 'Типичные цены — по продажам на аукционах Японии за полгода. ' + ((C.budget || {}).note || '');
    const preBudget = store.get('tk-prefill-budget'); if (preBudget) { form.budget.value = preBudget; store.remove('tk-prefill-budget'); }
    let selected = null, rowsNow = [], budgetNow = 0, shown = 30;
    const soldBy = new Map(); A.stats.forEach(l => { if (l.status === 'sold' && l.final_jpy && l.model_id) (soldBy.get(l.model_id) || soldBy.set(l.model_id, []).get(l.model_id)).push(l); });
    function calc() {
      const f = Object.fromEntries(new FormData(form)); const budget = Number(f.budget) || 0;
      const rows = moto.models.filter(m => (!f.category || m.category === f.category) && (!f.brand || m.brand === f.brand)).map(m => {
        const lots = (soldBy.get(m.id) || []).filter(l => !f.year || l.year >= Number(f.year));
        if (!lots.length) return null;
        const med = median(lots.map(l => l.final_jpy)); const tk = tkModel(m, med);
        return { m, lots: lots.length, med, total: tk.total, tk, years: [Math.min(...lots.map(l => l.year)), Math.max(...lots.map(l => l.year))] };
      }).filter(r => r && r.total <= budget).sort((a, b) => b.total - a.total);
      rowsNow = rows; budgetNow = Number(f.budget) || 0; shown = 30;
      $('#budget-count').textContent = rows.length;
      paintList(); paintBreakdown();
    }
    // список показывает первые 30 строк; выбор строки меняет только подсветку и раскладку справа
    function paintList() {
      const rows = rowsNow, cur = rows.find(r => r.m.id === selected) || rows[0];
      $('#budget-list').innerHTML = rows.length ? rows.slice(0, shown).map(r => `<button type="button" class="budget-row${cur && cur.m.id === r.m.id ? ' active' : ''}" data-model="${r.m.id}"><span><b>${esc(r.m.brand)} ${esc(r.m.model)}</b><small>${esc(r.m.category)} · ${r.m.engine || '—'} см³ · ${r.years[0]}–${r.years[1]} г. · продаж: ${r.lots}</small></span><span class="budget-sum"><b>≈ ${rub(r.total)}</b><small>на аукционе ≈ ${yen(r.med)}</small></span></button>`).join('') + (rows.length > shown ? `<button type="button" class="button ghost budget-more" data-more>Показать ещё (${rows.length - shown})</button>` : '') : '<div class="market-empty is-shown">В эту сумму по выбранным условиям ничего не укладывается. Попробуйте увеличить бюджет или убрать фильтры.</div>';
    }
    function paintBreakdown() {
      const rows = rowsNow, cur = rows.find(r => r.m.id === selected) || rows[0], f = { budget: budgetNow };
      $('#budget-breakdown').innerHTML = cur ? `<h3>${esc(cur.m.brand)} ${esc(cur.m.model)}</h3><p>Раскладка по медианной цене продаж</p><ul>${cur.tk.parts.map(([t, v]) => `<li><span>${esc(t)}</span><b>${rub(v)}</b></li>`).join('')}</ul><div class="budget-total"><span>Итого ориентир</span><b>${rub(cur.total)}</b></div>
        <div class="cab-actions-row"><button class="button primary" type="button" data-modal="order" data-brand="${esc(cur.m.brand)}" data-model="${esc(cur.m.model)}" data-budget="${Number(f.budget) || ''}">Заказать</button><a class="button ghost" href="${modelUrl(cur.m.id)}">Страница модели</a></div>` : '';
    }
    form.addEventListener('submit', e => { e.preventDefault(); selected = null; calc(); });
    form.addEventListener('change', () => { selected = null; calc(); });
    $('#budget-list').addEventListener('click', e => {
      if (e.target.closest('[data-more]')) { shown += 30; paintList(); return; }
      const b = e.target.closest('[data-model]'); if (!b) return; selected = Number(b.dataset.model);
      $$('#budget-list .budget-row').forEach(x => x.classList.toggle('active', x === b)); paintBreakdown();
    });
    document.addEventListener('click', e => { const b = e.target.closest('[data-stats]'); if (!b) return; const [brand, model] = b.dataset.stats.split('|'); store.setJSON('tk-prefill-lots', { brand, model }); location.href = U('auctions/stats/'); });
    calc();
  }

  // ------------------------------------------------------------ запчасти
  function partsPage() {
    const form = $('#parts-form');
    fillSelect(form.brand, moto.brands.map(b => b.name));
    window.TK.modelPicker(form.model, { brandSelect: form.brand });
    form.onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(form)); const err = $('.modal-error', form);
      const oem = String(f.oem || '').split(/\n/).map(s => s.trim()).filter(Boolean);
      if (!oem.length && !String(f.what || '').trim()) { err.textContent = 'Укажите каталожный номер или опишите деталь.'; return; }
      if (!form.checkValidity() || !f.consent) { err.textContent = 'Заполните имя, контакт и согласие.'; return; }
      try {
        const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
        try { await D.imports.createGuest({ kind: 'parts', source: 'parts_form', request: ['Запчасти' + (f.brand ? ' ' + f.brand : '') + (f.model ? ' ' + f.model : ''), oem.length ? 'OEM: ' + oem.join(', ') : '', f.what].filter(Boolean).join('. '), contact: f.contact, name: f.name, consent: true, brand: f.brand, model: f.model, oem: oem.join(', '), frame: f.frame }); } finally { if (btn) btn.disabled = false; }
        form.outerHTML = '<div class="modal-done"><b>Запрос отправлен</b><p>Проверим наличие и цену по каждой позиции и свяжемся с вами.</p></div>';
      } catch (ex) { err.textContent = ex.userMessage || ex.message; }
    };
  }

  // ------------------------------------------------------------ статичные разделы из контента
  // Разметка уже вписана в страницу при сборке (content-render.js). Перерисовываем, только если
  // администратор поправил контент в кабинете прототипа — иначе страница остаётся как есть.
  const Rn = window.TKRender;
  const edited = !!(D && D.content.isEdited());
  const fill = (sel, html) => { const el = $(sel); if (el && (edited || !el.innerHTML.trim())) el.innerHTML = html; };

  const PAGES = {
    stats: () => lotsPage('stats'),
    'auctions/online': () => lotsPage('online'),
    budget: budgetPage,
    parts: partsPage,
    calculator: calculatorPage,
    model: modelPage,
    brand: brandPage,
    moto: motoIndexPage,
    about() {
      fill('#about-lead', esc((C.about || {}).lead || ''));
      fill('#about-facts', Rn.aboutFacts(C));
      if (Rn.aboutComplete(C)) { $('#about-facts')?.removeAttribute('data-dev'); $('#about-facts-sec')?.removeAttribute('data-dev-empty'); }
      fill('#office-grid', Rn.offices(C)); hideEmptyOffices();
    },
    process() { fill('#process-steps', Rn.process(C)); },
    reviews() {
      fill('#reviews-note', esc(C.reviews_note || ''));
      const list = D ? D.inbox.publishedReviews() : [];
      $('#review-grid').innerHTML = list.map(r => `<article class="review${r.verified ? ' verified' : ''}">${r.photo ? `<img src="${r.photo}" alt="">` : ''}<div>${r.verified ? '<span class="review-badge">Покупка подтверждена</span>' : ''}<h3>${esc([r.brand, r.model].filter(Boolean).join(' ') || 'Отзыв')}</h3><p>${esc(r.text)}</p><small>${esc(r.name)}${r.city ? ', ' + esc(r.city) : ''} · ${date(r.published_at)}</small></div></article>`).join('');
      $('#review-empty').style.display = list.length ? 'none' : 'block';
      reviewInvite(); window.addEventListener('hashchange', reviewInvite);
    },
    blog() {
      // Старые ссылки вида articles/#slug → запись блога
      const slug = location.hash.slice(1); const a = (C.articles || []).find(x => x.slug === slug);
      if (a) location.replace(U(Rn.postPath(a)));
    },
    lot: lotPage,
    faq() { fill('#faq-all', Rn.faq(C)); },
    contacts() {
      fill('#contact-cards', Rn.contactCards(C));
      fill('#office-grid', Rn.offices(C)); hideEmptyOffices();
      fill('#legal-card', Rn.legalCard(C));
    }
  };

  // Отзыв по приглашению после сделки: reviews/#invite-<код>
  function reviewInvite() {
    const m = location.hash.match(/^#invite-([\w-]+)$/); if (!m || !D) return;
    const inv = D.inbox.invite(m[1]);
    const box = $('#review-invite'); if (!box) return;
    box.hidden = false;
    if (!inv) { box.innerHTML = '<h2>Ссылка недействительна</h2><p>Приглашение не найдено или уже использовано. Вы можете оставить обычный отзыв.</p>'; return; }
    if (inv.used_at) { box.innerHTML = '<h2>Спасибо, отзыв уже получен</h2><p>По этой покупке отзыв уже оставлен. Он появится на сайте после проверки.</p>'; return; }
    box.innerHTML = `<p class="eyebrow"><span></span> Покупка подтверждена</p><h2>${esc(inv.title || 'Расскажите о покупке')}</h2><p>Отзыв по этой ссылке будет отмечен на сайте как «Покупка подтверждена» — его оставляет человек, который действительно получил мотоцикл.</p><button class="button primary" type="button" data-modal="review" data-invite="${esc(inv.token)}" data-brand="${esc(inv.brand || '')}" data-model="${esc(inv.model || '')}">Оставить отзыв</button>`;
    setTimeout(() => box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 100);
  }
  String(page || '').split(/\s+/).forEach(p => (PAGES[p] || (() => {}))());
})();

// сердечко на карточках объявлений вне страниц рынка (главная и т. п.): marketplace.js обрабатывает его сам
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fav-listing]');
  if (!b || document.querySelector('script[src*="marketplace.js"]') || !window.TKDemo) return;
  e.preventDefault(); e.stopPropagation();
  const on = window.TKDemo.favorites.toggle(b.dataset.favListing);
  document.querySelectorAll('[data-fav-listing="' + b.dataset.favListing + '"]').forEach(x => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); x.setAttribute('aria-label', on ? 'Убрать из избранного' : 'В избранное'); });
}, true);
