/* Скрытая страница «Автоаукционы» (auctions/auto/): фильтры «как на USS, TAA, Aleado» и карточки лотов.
   Данные — data/auction-auto-demo.js: демо-лотов нет, пока нет поставщика данных по автомобилям — список пуст. */
(function () {
  'use strict';
  const A = window.TK_AUCTIONS_AUTO, form = document.getElementById('lot-filters'), grid = document.getElementById('lot-grid');
  if (!A || !form || !grid) return;
  const D = window.TKDemo, TKc = window.TK || {};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n || 0).toLocaleString('ru-RU');
  const rub = n => num(Math.round(n / 1000) * 1000) + ' ₽';
  const date = iso => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const photo = l => D ? D.util.demoPhotos(l.brand, l.model, l.hue, 1, 'car')[0] : '';
  const PER = 24; let current = 1;
  const pool = () => (form.mode.value === 'stats' ? A.stats : A.online);
  const all = A.online.concat(A.stats);
  [...new Set(all.map(l => l.brand))].sort().forEach(b => form.brand.add(new Option(b, b)));
  A.houses.forEach(h => form.house.add(new Option(h, h)));
  // подсказки по моделям выбранной марки
  const dl = document.createElement('datalist'); dl.id = 'auto-models'; form.model.setAttribute('list', 'auto-models'); form.appendChild(dl);
  const fillModels = () => { dl.innerHTML = [...new Set(all.filter(l => !form.brand.value || l.brand === form.brand.value).map(l => l.model))].sort().map(m => `<option value="${esc(m)}">`).join(''); };
  form.brand.addEventListener('change', fillModels); fillModels();
  // предзаполнение из ссылки ?brand=…&model=…
  new URLSearchParams(location.search).forEach((v, k) => { if (form[k] && form[k].type !== 'checkbox') form[k].value = v; });
  fillModels();
  const timeLeft = iso => { const ms = new Date(iso) - Date.now(); if (ms <= 0) return 'идут торги'; const d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000); return 'через ' + (d ? d + ' дн. ' : '') + h + ' ч'; };
  const has = (x, q) => String(x || '').toLowerCase().replace(/[\s-]/g, '').includes(String(q).toLowerCase().replace(/[\s-]/g, ''));
  function filtered() {
    const f = Object.fromEntries(new FormData(form)), n = k => (f[k] === '' || f[k] == null ? null : Number(f[k]));
    const list = pool().filter(l => (!f.brand || l.brand === f.brand) && (!f.model || has(l.model, f.model)) && (!f.chassis || has(l.chassis, f.chassis))
      && (n('year_from') == null || l.year >= n('year_from')) && (n('year_to') == null || l.year <= n('year_to'))
      && (n('cc_from') == null || l.engine_cc >= n('cc_from')) && (n('cc_to') == null || l.engine_cc <= n('cc_to'))
      && (n('km_from') == null || l.mileage_km >= n('km_from')) && (n('km_to') == null || l.mileage_km <= n('km_to'))
      && (!f.grade || l.gclass === f.grade) && (!f.house || l.house === f.house) && (!f.trans || l.trans === f.trans) && (!f.drive || l.drive === f.drive) && (!f.fuel || l.fuel === f.fuel)
      && (!f.lot || l.lot_no.includes(f.lot.trim())) && (n('price_from') == null || (l.final_jpy || l.start_jpy) >= n('price_from')) && (n('price_to') == null || (l.final_jpy || l.start_jpy) <= n('price_to')));
    const price = l => l.final_jpy || l.start_jpy, s = document.getElementById('lot-sort').value;
    if (s === 'cheap') list.sort((a, b) => price(a) - price(b)); else if (s === 'expensive') list.sort((a, b) => price(b) - price(a)); else if (s === 'year') list.sort((a, b) => b.year - a.year);
    return list;
  }
  function card(l, withPhoto, withRub) {
    const stats = form.mode.value === 'stats';
    const p = stats ? (l.status === 'sold' ? l.final_jpy : null) : l.start_jpy;
    const priceHtml = stats ? (l.status === 'sold' ? `<b>${num(l.final_jpy)} ¥</b><small>${withRub ? '≈ ' + rub(l.final_jpy * A.rate()) + ' на аукционе' : 'продан'}</small>` : `<b>Не продан</b><small>старт ${num(l.start_jpy)} ¥</small>`)
      : `<b>${num(l.start_jpy)} ¥</b><small>стартовая${withRub ? ' · ≈ ' + rub(l.start_jpy * A.rate()) : ''}</small>`;
    return `<article class="lot-card" data-lot="${l.id}" tabindex="0"><div class="lot-photo">${withPhoto ? `<img src="${photo(l)}" referrerpolicy="no-referrer" alt="${esc(l.brand + ' ' + l.model)}" loading="lazy">` : ''}<span class="lot-badge ${l.status}">${stats ? (l.status === 'sold' ? 'Продан' : 'Не продан') : esc(timeLeft(l.date))}</span><span class="lot-grade" title="Оценка аукциона">★ ${esc(l.grade)}</span><span class="listing-demo" data-dev="remove">демо</span></div>
      <div class="lot-body"><small>${esc(l.house)} · ${date(l.date)} · лот № ${esc(l.lot_no)}</small><h3>${esc(l.brand)} ${esc(l.model)}</h3>
      <dl class="lot-specs"><div><dt>Год</dt><dd>${l.year}</dd></div><div><dt>Пробег</dt><dd>${num(l.mileage_km)} км</dd></div><div><dt>Объём</dt><dd>${l.engine_cc ? num(l.engine_cc) + ' см³' : '—'}</dd></div></dl>
      <dl class="lot-specs"><div><dt>Кузов</dt><dd>${esc(l.chassis)}</dd></div><div><dt>КПП</dt><dd>${esc(l.trans === 'Механика' ? 'МКПП' : 'АКПП')}</dd></div><div><dt>Привод</dt><dd>${esc(l.drive)}</dd></div></dl>
      <div class="lot-price">${priceHtml}</div>
      <button class="button primary" type="button" data-modal="order" data-lot="${esc(l.house + ' № ' + l.lot_no)}" data-brand="${esc(l.brand)}" data-model="${esc(l.model)}" data-title="${esc(l.brand + ' ' + l.model + ', ' + l.year)}">Хочу этот лот</button></div></article>`;
  }
  function render() {
    const list = filtered(), total = Math.max(1, Math.ceil(list.length / PER)); current = Math.min(current, total);
    const withPhoto = form.photo.checked, withRub = form.rub.checked, stats = form.mode.value === 'stats';
    document.getElementById('lot-count').textContent = num(list.length);
    document.getElementById('lot-count-label').textContent = stats ? 'продаж' : 'лотов на торгах';
    grid.innerHTML = list.slice((current - 1) * PER, current * PER).map(l => card(l, withPhoto, withRub)).join('');
    document.getElementById('lot-empty').style.display = list.length ? 'none' : 'block';
    const pages = document.getElementById('lot-pages');
    const btn = (p, t = p, dis = false, cur = false) => `<button type="button" data-p="${p}" ${dis ? 'disabled' : ''} class="${cur ? 'active' : ''}" ${cur ? 'aria-current="page"' : ''}>${t}</button>`;
    const nums = []; for (let p = Math.max(1, current - 2); p <= Math.min(total, current + 2); p++) nums.push(btn(p, p, false, p === current));
    pages.innerHTML = total > 1 ? btn(current - 1, '←', current === 1) + (current > 3 ? btn(1) + '<span>…</span>' : '') + nums.join('') + (current < total - 2 ? '<span>…</span>' + btn(total) : '') + btn(current + 1, '→', current === total) : '';
  }
  form.addEventListener('submit', e => { e.preventDefault(); current = 1; render(); });
  form.addEventListener('reset', () => setTimeout(() => { current = 1; fillModels(); render(); }));
  form.mode.addEventListener('change', () => { current = 1; render(); });
  document.getElementById('lot-sort').addEventListener('change', render);
  document.getElementById('lot-pages').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; current = Number(b.dataset.p); render(); grid.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  render();
})();
