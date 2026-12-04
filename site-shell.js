/* Шапка, меню и подвал сайта — общие для всех страниц.
   Используется и в браузере (common.js), и при сборке (tools/build-site.mjs), чтобы меню было
   в готовой разметке каждой страницы (это важно для поисковиков) и менялось в одном месте. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TKShell = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Адрес страницы модели и марки: /moto/honda/cb1000r/
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // tel: ссылка — 8 914… → +7914…
  const tel = v => { const d = String(v || '').replace(/[^\d+]/g, ''); return 'tel:' + (/^8\d{10}$/.test(d) ? '+7' + d.slice(1) : d); };
  const logo = (tag = 'span') => `<${tag} class="hanko" aria-hidden="true" lang="ja">タクハコブ</${tag}><span class="brand-text"><b>TAKUHAKOBU</b><small>Логистика, проверенная временем<i lang="ja">時が証明した物流</i></small></span>`;
  const brandPath = brand => `moto/${slug(brand)}/`;
  const modelPath = (brand, model) => `moto/${slug(brand)}/${slug(model)}/`;
  // Страницы классов: moto/type/<класс>/
  const TYPES = { 'Нейкед': 'naked', 'Спорт': 'sport', 'Туринг': 'touring', 'Турэндуро': 'adventure', 'Круизер': 'cruiser', 'Классика': 'classic', 'Эндуро': 'enduro', 'Мотард': 'supermoto', 'Скутер': 'scooter', 'Мини': 'mini' };
  const typePath = cat => TYPES[cat] ? `moto/type/${TYPES[cat]}/` : `moto/?category=${encodeURIComponent(cat)}`;

  const TOP_BRANDS = ['Honda', 'Yamaha', 'Kawasaki', 'Suzuki', 'BMW', 'Ducati', 'Harley-Davidson', 'KTM', 'Triumph'];
  const NAV = [
    { label: 'Аукционы', href: 'auctions/online/', match: ['auctions/'] },
    /* пока один подпункт — пункт ведёт сразу на него; для выпадающего списка убрать href */
    { label: 'Объявления', href: 'market/', match: ['market/', 'moto/', 'parts/', 'cars/'], items: [
      ['Салоны и частные продавцы', 'market/', 'Мотоциклы, автомобили и запчасти от салонов и частных продавцов'],
      ['Модели и марки', 'moto/', 'Каталог моделей из Японии: марки, классы, цены', true]] },
    { label: 'Калькулятор', href: 'calculator/', match: ['calculator/'] },
    { label: 'Как работаем', href: 'process/', match: ['process/'] },
    { label: 'Частным клиентам', href: 'private/', match: ['private/'] },
    { label: 'Бизнесу', href: 'business/', match: ['business/'] },
    { label: 'Компания', match: ['about/', 'info/', 'blog/', 'contacts/', 'moto-otdyh/'], items: [
      ['О компании и отзывы', 'about/', 'Кто мы, как работаем, что говорят клиенты'],
      ['Полезная информация', 'info/', 'Как устроены аукционы, цены, оценки лотов'],
      ['Блог', 'blog/', 'Фотоотчёты, видео и интересное'],
      ['Мото отдых', 'moto-otdyh/', 'Организаторы мототуров и мотоотдыха по России', true],
      ['Контакты', 'contacts/', 'Телефоны, офисы, реквизиты']] }
  ];

  /* Полоса типа техники: один сайт — несколько видов техники. Автомобили скрыты до запуска направления
     (site-config.js → vehicleTypes), адреса и страницы при этом уже предусмотрены. */
  const VEHICLE_TYPES = [
    { id: 'moto', label: 'Мототехника', href: 'moto/', match: h => !h.startsWith('parts/') && !h.startsWith('cars/') },
    { id: 'parts', label: 'Запчасти', href: 'parts/', match: h => h.startsWith('parts/') },
    { id: 'auto', label: 'Авто', href: 'cars/', match: h => h.startsWith('cars/') }
  ];
  function typeSwitch(p, here) {
    const cfg = (typeof self !== 'undefined' && self.SITE_CONFIG && self.SITE_CONFIG.vehicleTypes) || null;
    const list = VEHICLE_TYPES.filter(t => cfg ? cfg.includes(t.id) : !t.hidden);
    if (list.length < 2) return '';
    return `<div class="type-switch" role="group" aria-label="Тип техники">${list.map(t =>
      `<a class="type-item${t.match(here) ? ' active' : ''}" href="${p}${t.href}"${t.match(here) ? ' aria-current="true"' : ''}>${esc(t.label)}</a>`).join('')}</div>`;
  }

  /* p — префикс до корня сайта ('', '../', или абсолютный адрес); here — путь текущей страницы от корня ('moto/honda/') */
  function header(p, here, content) {
    const c = (content && content.contacts) || {};
    const isHere = h => h.split('#')[0] === here && !h.includes('#');
    // Пункт с href ведёт сразу на страницу (так будет на сайте). В служебном режиме вместо него показан полный выпадающий список
    // со всеми подпунктами; скрытые (hid) помечены «служебное». Переключение — классами nav-solo / nav-dev-group в brand.css.
    const panelOf = (g, i) => `<div class="nav-panel" id="nav-panel-${i}">${g.items.map(([t, h, d, hid]) => `<a href="${p}${h}"${isHere(h) ? ' aria-current="page"' : ''}${hid ? ' data-site-hidden' : ''}><b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}</a>`).join('')}</div>`;
    const groups = NAV.map((g, i) => g.href
      ? `<a class="nav-top${g.items ? ' nav-solo' : ''}${isHere(g.href) || (g.match || []).some(m => here.startsWith(m)) ? ' active' : ''}" href="${p}${g.href}">${g.label}</a>` + (g.items ? `<div class="nav-group nav-dev-group${(g.match || []).some(m => here.startsWith(m)) ? ' active' : ''}"><button class="nav-top" type="button" aria-expanded="false" aria-controls="nav-panel-${i}">${g.label}<i aria-hidden="true"></i></button>\n${panelOf(g, i)}</div>` : '')
      : `<div class="nav-group${g.wide ? ' wide' : ''}${g.items.some(x => isHere(x[1])) || (g.match || []).some(m => here.startsWith(m)) ? ' active' : ''}"><button class="nav-top" type="button" aria-expanded="false" aria-controls="nav-panel-${i}">${g.label}<i aria-hidden="true"></i></button>
<div class="nav-panel" id="nav-panel-${i}">${g.items.map(([t, h, d, hid]) => `<a href="${p}${h}"${isHere(h) ? ' aria-current="page"' : ''}${hid ? ' data-site-hidden' : ''}><b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}</a>`).join('')}</div></div>`).join('');
    return `<a class="brand" href="${p || './'}" aria-label="Takuhakobu — на главную">${logo()}<span class="brand-mark" aria-hidden="true"><svg viewBox="-62 -62 124 124"><g class="spin"><circle r="56" fill="none" stroke="currentColor" stroke-width="10" stroke-dasharray="14.5 14.8"/><circle r="47" fill="none" stroke="currentColor" stroke-width="4"/><circle r="34" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/></g><g class="rose"><polygon points="0,-42 9,-9 42,0 9,9 0,42 -9,9 -42,0 -9,-9" class="rose-red"/><polygon points="-18,-18 0,-5 18,-18 5,0 18,18 0,5 -18,18 -5,0" fill="currentColor"/></g><circle r="5" fill="none" stroke="currentColor" stroke-width="2"/></svg></span></a>
<button class="menu" type="button" aria-label="Открыть меню" aria-expanded="false"><span></span><span></span></button>
<nav aria-label="Основная навигация">${groups}
<button class="theme-toggle" type="button" aria-label="Переключить цветовую тему" aria-pressed="false"><span aria-hidden="true">◐</span><b>Светлая</b></button>
<a class="nav-account" href="${p}cabinet.html" data-open-auth rel="nofollow">Войти</a>
${c.phone ? `<a class="nav-phone" href="${tel(c.phone)}">${esc(c.phone)}</a>` : ''}
<button class="nav-cta" type="button" data-modal="order">Обсудить заказ</button>
</nav>`;
  }

  function footer(p, content, year) {
    content = content || {}; const c = content.contacts || {}; const legal = content.legal || {};
    const col = (title, links) => `<div><h4>${title}</h4>${links.map(([t, h, hid]) => `<a href="${p}${h}"${hid ? ' data-site-hidden' : ''}>${esc(t)}</a>`).join('')}</div>`;
    const contact = (label, value, href) => value ? `<a href="${esc(href)}"><small>${label}</small>${esc(value)}</a>` : `<span><small>${label}</small><i data-dev="replace">будет добавлен</i></span>`;
    const offices = (content.offices || []).filter(o => o.city && o.address);
    const managers = (c.managers || []).filter(m => m.phone);
    return `<div class="footer-top">
<div class="footer-brand"><a class="brand" href="${p || './'}" aria-label="Takuhakobu — на главную">${logo()}</a>
<p>Профессиональный подбор и организация поставок мотоциклов и запчастей для авто и мототехники из Японии.</p>
<button class="button ghost" type="button" data-modal="order">Обсудить заказ</button></div>
${col('Сайт', [['Объявления', 'market/'], ['Подать объявление', 'market/new/'], ['Торги онлайн', 'auctions/online/'], ['Мотоциклы', 'moto/', true], ['Запчасти', 'parts/', true], ['Расчёт стоимости', 'calculator/']])}
${col('Компания', [['Как мы работаем', 'process/'], ['Частным клиентам', 'private/'], ['Бизнесу', 'business/'], ['О компании и отзывы', 'about/'], ['Полезная информация', 'info/'], ['Блог', 'blog/'], ['Контакты', 'contacts/']])}
<div class="footer-contacts"><h4>Связаться</h4>${managers.length ? managers.map((m, i) => `<a href="${tel(m.phone)}">${i ? '' : '<small>Телефон</small>'}${esc(m.phone)}</a>`).join('') : contact('Телефон', c.phone, tel(c.phone))}${contact('Telegram', c.telegram ? '@' + c.telegram.replace(/^@/, '') : '', 'https://t.me/' + String(c.telegram || '').replace(/^@/, ''))}${contact('E-mail', c.email, 'mailto:' + (c.email || ''))}
${[['Telegram-канал', c.telegram_channel], ['ВКонтакте', c.vk], ['Видео', c.video], ['Отзывы на Яндекс Картах', c.yandex_reviews]].filter(x => /^https:\/\//.test(x[1] || '')).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><small>${t}</small>${esc(u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`).join('')}
${offices.map(o => `<span><small>${esc(o.city)}</small>${esc(o.address || '')}${o.hours ? `<em>${esc(o.hours)}</em>` : ''}</span>`).join('')}
<button class="footer-link" type="button" data-modal="question">Задать вопрос</button></div>
</div>
<div class="footer-bottom"><div class="footer-meta"><span>© Takuhakobu · Такухакобу, ${year || new Date().getFullYear()}</span>
<span>${legal.company ? esc(legal.company) + (legal.inn ? ', ИНН ' + esc(legal.inn) : '') + (legal.ogrn ? ', ' + esc(legal.ogrn_label || 'ОГРН') + ' ' + esc(legal.ogrn) : '') : '<i data-dev="replace">Реквизиты компании будут добавлены</i>'}</span></div>
<nav class="footer-legal" aria-label="Правовая информация"><a href="${p}legal/">Правовая информация</a>
<a href="${p}legal/privacy/">Политика обработки данных</a>
<a href="${p}legal/consent/">Согласие на обработку данных</a>
<a href="${p}legal/cookies/">Файлы cookie</a>
<a href="${p}legal/terms/">Пользовательское соглашение</a></nav>
<p class="footer-note">Информация на сайте не является публичной офертой. Возможность, стоимость и условия поставки определяются индивидуально.</p>
<a class="to-top" href="#top">Наверх ↑</a></div>`;
  }

  return { NAV, VEHICLE_TYPES, typeSwitch, header, footer, slug, brandPath, modelPath, typePath, TYPES, esc, tel, logo };
});
