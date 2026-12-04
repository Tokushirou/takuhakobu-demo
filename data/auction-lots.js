/* Лоты японских аукционов для страниц сайта: главная, «Аукционы онлайн», статистика продаж, страница лота,
   страницы моделей и марок, подбор по бюджету. Демо-лотов нет — только реальные лоты из базы (таблица auction_lots).
   Данные — window.TK_AUCTION_DATA из data/auction-lots-data.js:
   - на своём сервере вместо этого файла подключается /api/lots.js — живые данные (tools/build-site.mjs, --backend server);
   - в превью — снимок из базы (marketplace-app/server/export-lots.mjs, затем build-site --auction-data);
   - в исходниках — пустой набор: страницы показывают «лотов нет». */
(function () {
  'use strict';
  const raw = window.TK_AUCTION_DATA && Array.isArray(window.TK_AUCTION_DATA.lots) ? window.TK_AUCTION_DATA : { generated: null, lots: [] };
  // поля, которые страницы читают как строки, — всегда строки (у части лотов их нет)
  const lots = raw.lots.map(l => ({ ...l, id: String(l.id), brand: l.brand || '', model: l.model || '', house: l.house || '', lot_no: String(l.lot_no ?? ''), frame: l.frame || '' }));
  const online = lots.filter(l => l.status === 'upcoming').sort((a, b) => a.date.localeCompare(b.date));
  const stats = lots.filter(l => l.status === 'sold' || l.status === 'unsold').sort((a, b) => b.date.localeCompare(a.date));
  const byId = new Map(lots.map(l => [l.id, l]));
  const server = document.documentElement.dataset.backend === 'server';
  const full = new Map();

  window.TK_AUCTIONS = {
    online,
    stats,
    generated: raw.generated || null,
    houses: [...new Set(lots.map(l => l.house).filter(Boolean))].sort(),
    // Оценочный курс для показа ориентира в рублях — берётся из контента сайта (budget.jpy_rub)
    rate() { const c = (window.TKDemo && window.TKDemo.content.get()) || window.TK_SITE_CONTENT || {}; return (c.budget && c.budget.jpy_rub) || 0.6; },
    find(id) { return byId.get(String(id)) || null; },
    // Лот целиком (все фото и замечания): в снимке превью они уже есть, на сервере — запрос /api/lots/<id>
    async details(id) {
      const key = String(id);
      if (full.has(key)) return full.get(key);
      const base = byId.get(key) || null;
      if ((base && base.photos) || !server) return base;
      try {
        const r = await fetch('/api/lots/' + encodeURIComponent(key), { credentials: 'same-origin' });
        const d = await r.json();
        if (d && d.ok && d.lot) { const l = { ...d.lot, id: String(d.lot.id), lot_no: String(d.lot.lot_no ?? ''), frame: d.lot.frame || '' }; full.set(key, l); return l; }
      } catch { /* нет связи — покажем то, что есть в списке */ }
      return base;
    }
  };
})();
