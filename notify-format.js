/* Подписки на торги: какие лоты подходят подписчику и как выглядит сообщение.
   Один код для прототипа (браузер) и для рассыльщика на сервере (marketplace-app/workers/notify-subscriptions.mjs),
   чтобы правила отбора и текст сообщений не расходились. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TKNotify = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const low = v => String(v || '').toLowerCase().replace(/[\s-]+/g, '');
  const num = n => Number(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ');
  const day = iso => { const d = new Date(iso); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };

  /* sub: { brand, model, year_from, mileage_to, grade_from, cc_from, cc_to }  — пустое поле = любое значение
     lot: { brand, model, year, mileage_km, grade, engine_cc } */
  function matches(sub, lot) {
    if (sub.brand && sub.brand !== lot.brand) return false;
    if (sub.model && !low(lot.model).includes(low(sub.model))) return false;
    // у реальных лотов год, пробег и оценка бывают не указаны — такой лот под фильтр не подходит
    if (sub.year_from && !(lot.year >= sub.year_from)) return false;
    if (sub.mileage_to && !(lot.mileage_km > 0 && lot.mileage_km <= sub.mileage_to)) return false;
    if (sub.grade_from && !(Number(lot.grade) >= Number(sub.grade_from))) return false;
    if (sub.cc_from && (lot.engine_cc || 0) < sub.cc_from) return false;
    if (sub.cc_to && (lot.engine_cc || 0) > sub.cc_to) return false;
    return true;
  }
  const lotPath = lot => 'auctions/lot/?id=' + encodeURIComponent(lot.id);
  const title = lot => `${lot.brand} ${lot.model}${lot.year ? ' ' + lot.year : ''}`;
  const specs = lot => [title(lot), lot.mileage_km ? num(lot.mileage_km) + ' км' : '', lot.grade ? 'оценка ' + lot.grade : ''].filter(Boolean).join(' · ');
  // E-mail: тема и текст письма (обычный текст + простой HTML). Ссылка отписки — в каждом письме.
  const email = (lot, link, unsubscribeLink, brand) => {
    const name = brand || 'Takuhakobu';
    const lines = [`${specs(lot)}`, `${lot.engine_cc ? lot.engine_cc + ' см³ · ' : ''}${lot.house}, торги ${day(lot.date)}`, lot.start_jpy ? `Стартовая цена: ${num(lot.start_jpy)} ¥` : ''].filter(Boolean);
    const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return {
      subject: `Новый лот: ${title(lot)} — ${name}`,
      text: `Новый лот по вашей подписке на торги.\n\n${lines.join('\n')}\n\nОткрыть лот: ${link}\n\nОтписаться: ${unsubscribeLink}`,
      html: `<p>Новый лот по вашей подписке на торги.</p><p><b>${esc(lines[0])}</b><br>${lines.slice(1).map(esc).join('<br>')}</p><p><a href="${esc(link)}">Открыть лот</a></p><p style="color:#888;font-size:12px">Вы получили письмо, потому что подписались на торги на сайте ${esc(name)}. <a href="${esc(unsubscribeLink)}">Отписаться</a></p>`
    };
  };
  // Telegram: подробнее, ссылка — кнопкой под сообщением
  const telegram = lot => [
    `<b>Новый лот по вашей подписке</b>`,
    `${specs(lot)}`,
    `${lot.engine_cc ? lot.engine_cc + ' см³ · ' : ''}${lot.house}, торги ${day(lot.date)}`,
    lot.start_jpy ? `Старт: ${num(lot.start_jpy)} ¥` : ''
  ].filter(Boolean).join('\n');
  const describe = sub => [sub.brand, sub.model].filter(Boolean).join(' ') || 'Любая модель';
  return { matches, lotPath, email, telegram, describe, title };
});
