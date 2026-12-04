/* Разметка разделов, которые собираются из data/site-content.js: вопросы и ответы, этапы работы, офисы,
   контакты, реквизиты, факты о компании, карточки статей.
   Один и тот же код используется при сборке (разметка попадает в HTML — её видят поисковики)
   и в браузере (в прототипе администратор может поправить контент в кабинете — страница перерисуется). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TKRender = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = iso => new Date(iso + (String(iso).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const digits = v => String(v || '').replace(/[^\d+]/g, '');
  const tel = v => { const d = digits(v); return 'tel:' + (/^8\d{10}$/.test(d) ? '+7' + d.slice(1) : d); };
  const tg = v => String(v || '').replace(/^@/, '');
  // Блог — фото- и видеоотчёты и интересное. Полезные материалы (аукционы, цены, оценки лотов) — раздел «Информация» (info/).
  const RUBRICS = [
    { slug: 'fotootchety', title: 'Фотоотчёты', lead: 'Погрузка контейнеров, прибытие техники, выдача мотоциклов клиентам — в фотографиях.' },
    { slug: 'video', title: 'Видео', lead: 'Обзоры привезённой техники, ролики с аукционов и стоянок в Японии.' },
    { slug: 'interesnoe', title: 'Интересное', lead: 'Истории, факты о японском мотоциклетном рынке и всё, что не вошло в инструкции.' }
  ];
  const INFO = { slug: 'info', title: 'Информация' };
  const isBlog = a => RUBRICS.some(r => r.slug === a.rubric);

  const R = {
    esc, date, tel,
    // Строки контактов для блока «Расскажите, какая техника вам нужна» (главная)
    contactRows: C => { const c = C.contacts || {}; const row = (label, value, href) => `<div class="contact-row"><span>${label}</span>${value ? `<a href="${esc(href)}">${esc(value)}</a>` : '<i data-dev="replace">будет добавлен</i>'}</div>`;
      const phones = (c.managers || []).filter(m => m.phone);
      return (phones.length ? `<div class="contact-row"><span>Телефон</span><div class="contact-phones">${phones.map(m => `<a href="${esc(tel(m.phone))}">${esc(m.phone)}</a>`).join('')}</div></div>` : row('Телефон', c.phone, tel(c.phone))) + row('Telegram', c.telegram ? '@' + tg(c.telegram) : '', 'https://t.me/' + tg(c.telegram)) + row('E-mail', c.email, 'mailto:' + (c.email || '')); },
    faq: C => (C.faq || []).map(i => `<details><summary>${esc(i.q)}<span>+</span></summary><p>${esc(i.a)}</p></details>`).join(''),
    process: C => (C.process || []).map((s, i) => `<li><b>${String(i + 1).padStart(2, '0')}</b><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><span class="process-meta">${esc(s.who || '')}${s.time ? ' · ' + esc(s.time) : ''}</span>${s.dev ? `<span class="process-dev" data-dev="replace">${esc(s.dev)}</span>` : ''}</div></li>`).join(''),
    aboutFacts: C => ((C.about || {}).facts || []).map(f => `<div><b>${f.value ? esc(f.value) : '—'}</b><span>${esc(f.label)}</span></div>`).join(''),
    aboutComplete: C => ((C.about || {}).facts || []).every(f => f.value),
    offices: C => {
      const list = C.offices || [];
      return list.length ? list.map(o => `<article class="office"><b>${esc(o.city)}</b><p>${o.address ? esc(o.address) : '<i data-dev="replace">Адрес будет добавлен</i>'}</p><p class="cab-muted">${o.hours ? esc(o.hours) : '<i data-dev="replace">Часы работы будут добавлены</i>'}</p>${o.address ? `<a href="${esc((/^https:\/\//i.test(o.map || '') && o.map) || 'https://yandex.ru/maps/?text=' + encodeURIComponent(o.city + ', ' + o.address))}" target="_blank" rel="noopener">Открыть на карте</a>` : ''}</article>`).join('')
        : '<article class="office" data-dev="replace"><b>Офис</b><p>Адреса офисов будут добавлены в «Контенте сайта».</p></article>';
    },
    // строка реквизитов для подвала и документов legal/
    legal: C => { const l = C.legal || {}; return l.company ? `${esc(l.company_full || l.company)}${l.inn ? ', ИНН ' + esc(l.inn) : ''}${l.ogrn ? ', ' + esc(l.ogrn_label || 'ОГРН') + ' ' + esc(l.ogrn) : ''}${l.address ? ', адрес: ' + esc(l.address) : ''}` : '<span data-dev="replace">Наименование, ИНН, ОГРН и адрес компании будут добавлены.</span>'; },
    // полная карточка реквизитов: «Контакты» и «Правовая информация»
    legalCard: C => {
      const l = C.legal || {};
      if (!l.company) return '<p data-dev="replace">Наименование, ИНН, ОГРН, адрес и банковские реквизиты будут добавлены.</p>';
      const rows = [['Наименование', l.company_full || l.company], ['Юридический адрес', l.address], ['ИНН', l.inn], [l.ogrn_label || 'ОГРН', l.ogrn],
        ['Расчётный счёт', l.account], ['Банк', l.bank], ['БИК банка', l.bik], ['ИНН банка', l.bank_inn], ['Корреспондентский счёт', l.corr_account], ['Адрес банка', l.bank_address]].filter(r => r[1]);
      return '<dl class="legal-card">' + rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('') + '</dl>';
    },
    // Документы legal/: почта для обращений по персональным данным и лица, которым поручена обработка
    legalEmail: C => { const e = (C.legal || {}).pd_email || (C.contacts || {}).email; return e ? `<a class="cab-link-inline" href="mailto:${esc(e)}">${esc(e)}</a>` : '<span data-dev="replace">адрес будет добавлен</span>'; },
    legalProcessors: C => { const list = ((C.legal || {}).processors || []).filter(x => x && x.name);
      return list.length ? list.map(x => `<li>${esc(x.name)}${x.inn ? ', ИНН ' + esc(x.inn) : ''}${x.address ? ', ' + esc(x.address) : ''}${x.purpose ? ' — ' + esc(x.purpose) : ''}</li>`).join('')
        : '<li data-dev="replace">Хостинг-провайдер с серверами в России, SMS-провайдер и почтовый сервис — будут указаны после заключения договоров (data/site-content.js → legal.processors).</li>'; },
    yandexReviews: C => { const u = (C.contacts || {}).yandex_reviews; return /^https:\/\//.test(u || '') ? `<a class="button ghost" href="${esc(u)}" target="_blank" rel="noopener">Отзывы на Яндекс Картах</a>` : ''; },
    contactCards: C => {
      const c = C.contacts || {};
      const card = (label, value, href, note) => `<article class="contact-card"><small>${label}</small>${value ? `<a href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${esc(value)}</a>` : '<b data-dev="replace">будет добавлен</b>'}<span>${note}</span></article>`;
      const managers = (c.managers || []).filter(m => m.phone);
      return (managers.length ? `<article class="contact-card"><small>Телефон</small>${managers.map(m => `<a href="${esc(tel(m.phone))}">${esc(m.phone)}</a>`).join('')}<span>Звонки и мессенджеры</span></article>` : card('Телефон', c.phone, tel(c.phone), 'Звонки в рабочее время'))
        + card('Telegram', c.telegram ? '@' + tg(c.telegram) : '', 'https://t.me/' + tg(c.telegram), 'Быстрее всего ответим здесь')
        + card('WhatsApp', c.whatsapp, 'https://wa.me/' + digits(c.whatsapp).replace('+', ''), 'Сообщения и фото')
        + card('E-mail', c.email, 'mailto:' + (c.email || ''), 'Для документов и запросов компаний')
        + [['Telegram-канал', c.telegram_channel, 'Новости и отправки техники'], ['ВКонтакте', c.vk, 'Новости и фото'], ['Видео', c.video, 'Обзоры привезённой техники'], ['Отзывы на Яндекс Картах', c.yandex_reviews, 'Что пишут клиенты']].filter(x => /^https:\/\//.test(x[1] || '')).map(([t, u, n]) => card(t, u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''), u, n)).join('');
    },
    // href(slug) — адрес статьи относительно текущей страницы
    // Блог: blog/<рубрика>/<адрес>/. Рубрики — ниже; запись без рубрики попадает в «Полезное».
    RUBRICS,
    INFO, isBlog, isInfo: a => !isBlog(a),
    rubricOf: a => RUBRICS.find(r => r.slug === a.rubric) || INFO,
    postPath: a => isBlog(a) ? `blog/${a.rubric}/${a.slug}/` : `info/${a.slug}/`,
    posts: (C, filter) => [...(C.articles || [])].filter(filter || (() => true)).sort((x, y) => String(y.date || '').localeCompare(String(x.date || ''))),
    articleCards: (C, href, limit, filter) => [...(C.articles || [])].filter(filter || (() => true)).sort((x, y) => String(y.date || '').localeCompare(String(x.date || ''))).slice(0, limit || 99).map(a => `<a class="article-card" href="${esc(href(a.slug, a))}"><small>${esc((RUBRICS.find(r => r.slug === a.rubric) || INFO).title)} · ${date(a.date)}</small><h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p><span>Читать</span></a>`).join(''),
    articleBody: a => (a.body || []).map(p => /^## /.test(p) ? `<h2>${esc(p.slice(3))}</h2>` : `<p>${esc(p)}</p>`).join('')
  };
  return R;
});
