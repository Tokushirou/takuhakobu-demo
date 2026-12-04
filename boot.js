/* Ранний запуск в <head>: тема до первой отрисовки (без вспышки тёмной темы) и прокрутка в начало при переходе и обновлении. */
(function () {
  var d = document.documentElement, t = null;
  try { t = localStorage.getItem('tk-theme'); } catch (e) { /* хранилище недоступно */ }
  if (!t) { try { t = sessionStorage.getItem('tk-theme'); } catch (e) { /* недоступно */ } }
  if (!t) { var m = document.cookie.match(/(?:^|; )tk-theme=(light|dark)/); if (m) t = m[1]; }
  if (t !== 'light' && t !== 'dark') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  d.dataset.theme = t;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* старый браузер */ }
})();
