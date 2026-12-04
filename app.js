/* Скрипты главной страницы. Тема, меню и анимации — в common.js.
   Контакты, вопросы и кейсы берутся из data/site-content.js (в прототипе — с правками администратора). */
(function () {
  'use strict';
  const D = window.TKDemo, U = window.TK.url;
  const content = (D && D.content.get()) || window.TK_SITE_CONTENT || {};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Контакты: вписаны при сборке; перерисовываем, если администратор поправил контент в прототипе
  const rows = document.getElementById('contact-rows');
  if (rows && window.TKRender && (D && D.content.isEdited() || !rows.innerHTML.trim())) rows.innerHTML = window.TKRender.contactRows(content);

  // Вопросы и ответы
  const faq = document.getElementById('faq-list');
  if (faq && Array.isArray(content.faq) && content.faq.length) {
    faq.innerHTML = content.faq.slice(0, 5).map(i => `<details><summary>${esc(i.q)}<span>+</span></summary><p>${esc(i.a)}</p></details>`).join('');
  }
  document.querySelectorAll('details').forEach(item => item.addEventListener('toggle', () => {
    if (!item.open) return;
    document.querySelectorAll('details').forEach(other => { if (other !== item) other.open = false; });
  }));

  // Кейсы: как только появляется хотя бы один, заглушки «Материалы из реальной работы» заменяются
  const grid = document.getElementById('material-grid');
  const caseVideo = c => (c.videos && c.videos[0] && c.videos[0].url) ? `<video class="case-video" src="${esc(c.videos[0].url)}" ${c.videos[0].poster ? `poster="${esc(c.videos[0].poster)}"` : ''} controls preload="none" playsinline></video>` : '';
  if (grid && Array.isArray(content.cases) && content.cases.length) {
    const section = grid.closest('section');
    section.removeAttribute('data-dev'); section.removeAttribute('title'); section.removeAttribute('data-dev-empty');
    const lead = section.querySelector('.section-title p'); if (lead) { lead.removeAttribute('data-dev'); lead.textContent = 'Реальные заказы'; }
    section.querySelector('.materials-caption')?.remove();
    grid.classList.add('cases');
    grid.innerHTML = content.cases.map((c, n) => `<article class="material-slot case reveal visible">
      <div class="slot-visual">${c.photos?.[0] ? `<img src="${esc(c.photos[0])}" alt="${esc(c.title)}" loading="lazy">` : ''}</div>
      <div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${caseVideo(c)}${c.photos?.length > 1 ? `<div class="case-thumbs">${c.photos.slice(1, 5).map(p => `<img src="${esc(p)}" alt="" loading="lazy">`).join('')}</div>` : ''}</div></article>`).join('');
  }

  // Техника Takuhakobu в наличии (если есть опубликованные объявления компании)
  const stock = document.getElementById('stock');
  if (stock && D) {
    const own = D.listings.publicList().filter(D.util.isCompany).filter(l => (l.kind || 'moto') !== 'part');
    const nf = n => Number(n).toLocaleString('ru-RU');
    const stockSpecs = l => {
      const rows = (l.kind || 'moto') === 'car'
        ? [['Год', l.year || '—'], ['Пробег', l.mileage_km != null ? nf(l.mileage_km) + ' км' : '—'], ['Двигатель', [Number(l.engine_cc) > 0 ? (Math.round(l.engine_cc / 100) / 10).toLocaleString('ru-RU', { minimumFractionDigits: 1 }) + ' л' : '', l.fuel].filter(Boolean).join(' · ') || '—'], ['КПП · привод', [l.transmission, l.drive].filter(Boolean).join(' · ') || '—']]
        : [['Год', l.year || '—'], ['Пробег', l.mileage_km != null ? nf(l.mileage_km) + ' км' : '—'], ['Объём', Number(l.engine_cc) > 0 ? nf(l.engine_cc) + ' см³' : '—'], ['Город', l.city || '—']];
      return '<dl class="lot-specs">' + rows.map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('') + '</dl>';
    };
    if (own.length) {
      stock.hidden = false;
      document.getElementById('stock-grid').innerHTML = own.slice(0, 4).map(l => `<a class="lot-card" data-kind-card="${l.kind || 'moto'}" href="${window.TK.listingUrl ? window.TK.listingUrl(l) : U('market/item/') + '?id=' + encodeURIComponent(l.id)}"><div class="lot-photo">${l.photos?.[0] ? `<img src="${esc(l.photos[0])}" alt="${esc(l.title)}" loading="lazy">` : ''}<span class="lot-badge upcoming">в наличии</span>${l.demo ? '<span class="listing-demo" data-dev="remove">демо</span>' : ''}</div><div class="lot-body"><small>Takuhakobu · ${esc(l.city)}</small><h3>${esc(l.brand)} ${esc(l.model)}</h3>${stockSpecs(l)}<div class="lot-price"><b>${Number(l.price).toLocaleString('ru-RU')} ₽</b><small>цена в наличии</small></div></div></a>`).join('');
    }
  }

  // ---- Новые блоки главной: быстрый поиск, марки и типы, лоты, отзывы, статьи, бюджет
  const A = window.TK_AUCTIONS, moto = window.TK_MOTO || { brands: [], models: [] }, store = window.TK.storage;
  const num = n => Number(n || 0).toLocaleString('ru-RU');
  const goLots = (kind, filters) => { store.setJSON('tk-prefill-lots', filters); location.href = U(kind === 'stats' ? 'auctions/stats/' : 'auctions/online/'); };
  const qs = document.getElementById('qs-form');
  if (qs && A) {
    if (window.TK.modelPicker) window.TK.modelPicker(qs.model, { brandSelect: qs.brand });
    let mode = 'online';
    moto.brands.forEach(b => qs.brand.add(new Option(b.name, b.name)));
    Array.from({ length: 20 }, (_, i) => new Date().getFullYear() - i).forEach(y => qs.year_from.add(new Option(y, y)));
    (A.houses || []).forEach(h => qs.house.add(new Option(h, h)));
    [...new Set(A.online.concat(A.stats).map(l => l.category).filter(Boolean))].forEach(c => qs.category.add(new Option(c, c)));
    const soldBox = qs.querySelector('[data-qs-only="stats"]'), syncOnly = () => { if (soldBox) { soldBox.hidden = mode !== 'stats'; if (mode !== 'stats') soldBox.querySelector('input').checked = false; } };
    syncOnly();
    const notes = { online: `Лоты ближайших торгов японских мотоаукционов: сейчас ${num(A.online.length)}.`, stats: `Цены завершённых торгов — ориентир реальной стоимости: ${num(A.stats.length)} продаж за полгода.` };
    document.querySelectorAll('[data-qs]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.qs;
      document.querySelectorAll('[data-qs]').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', String(x === b)); });
      document.getElementById('qs-note').textContent = notes[mode]; syncOnly();
    }));
    document.getElementById('qs-note').textContent = notes.online;
    qs.addEventListener('submit', e => { e.preventDefault(); goLots(mode, Object.fromEntries([...new FormData(qs)].filter(([, v]) => v))); });
  }
  // Плитки марок и классов вписаны при сборке (ссылки на страницы марок и каталог) — здесь только счётчики лотов
  if (A) document.querySelectorAll('#brand-tiles [data-on-auction]').forEach(el => { const n = A.online.filter(l => l.brand === el.dataset.onAuction).length, st = A.stats.filter(l => l.brand === el.dataset.onAuction).length; el.innerHTML = n || st ? `${num(n)} на торгах · ${num(st)} продаж` : ''; });
  const homeLots = document.getElementById('home-lots');
  if (homeLots && A) {
    // Реальные лоты ближайших торгов (data/auction-lots.js); фото — снимок площадки, если он не открылся — без фото
    document.getElementById('lots-count').textContent = A.online.length ? `Сейчас на торгах ${num(A.online.length)} мотоциклов` : 'Лотов ближайших торгов пока нет — загляните позже или посмотрите статистику продаж';
    homeLots.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
    homeLots.innerHTML = A.online.slice(0, 8).map(l => `<a class="lot-card" href="${U('auctions/lot/')}?id=${encodeURIComponent(l.id)}"><div class="lot-photo">${l.photo ? `<img src="${esc(l.photo)}" referrerpolicy="no-referrer" alt="${esc(l.brand + ' ' + l.model)}" loading="lazy">` : ''}<span class="lot-badge upcoming">${new Date(l.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>${l.grade ? `<span class="lot-grade" title="Оценка аукциона">★ ${l.grade}</span>` : ''}</div><div class="lot-body"><small>${esc(l.house)} · лот № ${esc(l.lot_no)}</small><h3>${esc(l.brand)} ${esc(l.model)}</h3><dl class="lot-specs"><div><dt>Год</dt><dd>${l.year || '—'}</dd></div><div><dt>Пробег</dt><dd>${l.mileage_km ? num(l.mileage_km) : '—'}</dd></div><div><dt>Объём</dt><dd>${l.engine_cc || '—'}</dd></div></dl><div class="lot-price">${l.start_jpy ? `<b>${num(l.start_jpy)} ¥</b><small>стартовая цена</small>` : '<b>Цена по запросу</b><small>стартовая не указана</small>'}</div></div></a>`).join('');
  }
  // Истории сделок: пока реальных нет, в разметке остаются заглушки (см. cases в data/site-content.js)
  const homeDeals = document.getElementById('home-deals');
  if (homeDeals && Array.isArray(content.cases) && content.cases.length) {
    const section = homeDeals.closest('section');
    section.removeAttribute('data-dev'); section.removeAttribute('title'); section.removeAttribute('data-dev-empty');
    const lead = section.querySelector('.section-title p'); if (lead) { lead.removeAttribute('data-dev'); lead.textContent = 'Реальные поставки'; }
    homeDeals.innerHTML = content.cases.slice(0, 3).map((c, n) => `<article class="material-slot case reveal visible">
      <div class="slot-visual">${c.photos?.[0] ? `<img src="${esc(c.photos[0])}" alt="${esc(c.title)}" loading="lazy">` : ''}</div>
      <div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${caseVideo(c)}${c.city || c.days ? `<small class="deal-meta">${esc([c.city, c.days].filter(Boolean).join(' · '))}</small>` : ''}</div></article>`).join('');
  }
  const homeReviews = document.getElementById('home-reviews');
  if (homeReviews && D) {
    const list = D.inbox.publishedReviews().slice(0, 3);
    homeReviews.innerHTML = list.map(r => `<article class="review">${r.photo ? `<img src="${r.photo}" alt="">` : ''}<div><h3>${esc([r.brand, r.model].filter(Boolean).join(' ') || 'Отзыв')}</h3><p>${esc(r.text)}</p><small>${esc(r.name)}${r.city ? ', ' + esc(r.city) : ''}</small></div></article>`).join('');
    document.getElementById('home-reviews-empty').style.display = list.length ? 'none' : 'block';
  }
  const homeArticles = document.getElementById('home-articles');
  if (homeArticles && window.TKRender) homeArticles.innerHTML = window.TKRender.articleCards(content, (slug, a) => U(window.TKRender.postPath(a)), 3, window.TKRender.isInfo);
  const homeBlog = document.getElementById('home-blog');
  if (homeBlog && window.TKRender) {
    const cards = window.TKRender.articleCards(content, (slug, a) => U(window.TKRender.postPath(a)), 3, window.TKRender.isBlog);
    if (cards) { homeBlog.innerHTML = cards; const sec = homeBlog.closest('section'); sec.hidden = false; sec.removeAttribute('data-dev-empty'); }
  }
  document.getElementById('home-budget')?.addEventListener('submit', e => { e.preventDefault(); store.set('tk-prefill-budget', e.currentTarget.budget.value); location.href = U('calculator/#budget'); });

  // Форма заявки → заявка на подбор (в прототипе попадает в кабинет модератора: «Заявки на импорт»)
  document.getElementById('brief-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const status = form.querySelector('.form-status');
    if (!D) { status.textContent = 'Форма временно недоступна.'; return; }
    const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
    try {
      await D.imports.createGuest({ client: data.get('client'), request: data.get('request'), contact: data.get('contact'), consent: !!data.get('consent') });
      form.reset();
      status.removeAttribute('data-dev');
      status.innerHTML = 'Спасибо! Заявка принята — менеджер свяжется с вами. <span data-dev="remove">Прототип: заявка видна модератору в кабинете → «Заявки на импорт».</span>';
    } catch (error) {
      status.textContent = error.userMessage || error.message;
    } finally { if (btn) btn.disabled = false; }
  });
})();
