/* Счётчик посещаемости: Яндекс Метрика.
   Подключается только когда сайт запущен (SITE_CONFIG.launchMode = "production"), указан номер счётчика
   и посетитель нажал «Принять» в уведомлении о cookie (common.js).
   Google Analytics отключён намеренно: он передаёт данные посетителей за рубеж, а это нарушает требование
   152-ФЗ о сборе данных россиян в базах на территории РФ (ч. 5 ст. 18) — за это штрафует Роскомнадзор.
   Если когда-нибудь понадобится зарубежная аналитика — сначала юрист, уведомление РКН и правка legal/cookies/. */
(function () {
  'use strict';
  const cfg = window.SITE_CONFIG || {};
  if (cfg.launchMode !== 'production' || !cfg.yandexMetrika) return;
  function load() {
    if (load.done) return; load.done = true;
    if (cfg.yandexMetrika) {
      (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
      window.ym(Number(cfg.yandexMetrika), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
    }
  }
  let ok = false; try { ok = localStorage.getItem('tk-cookie') === '1'; } catch { /* нет хранилища */ }
  if (ok) load(); else document.addEventListener('tk:consent', load);
  // Цели: отправка любой формы сайта
  document.addEventListener('tk:submitted', e => {
    const goal = 'form_' + ((e.detail && e.detail.kind) || 'other');
    if (window.ym && cfg.yandexMetrika) window.ym(Number(cfg.yandexMetrika), 'reachGoal', goal);
  });
})();
