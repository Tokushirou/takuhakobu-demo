/* Лоты автоаукционов для скрытой страницы auctions/auto/. Демо-лотов больше нет, а поставщика данных
   по автомобилям пока нет — набор пустой, страница показывает «лотов нет». Когда появятся данные по авто,
   заполните online/stats тем же форматом, что у мотоциклов (data/auction-lots.js), и добавьте houses. */
(function () {
  'use strict';
  window.TK_AUCTIONS_AUTO = {
    online: [],
    stats: [],
    houses: [],
    rate() { const c = (window.TKDemo && window.TKDemo.content.get()) || window.TK_SITE_CONTENT || {}; return (c.budget && c.budget.jpy_rub) || 0.6; }
  };
})();
