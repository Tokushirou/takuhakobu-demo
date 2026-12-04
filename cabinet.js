/* Личный кабинет: вход, регистрация и кабинеты частного продавца, мотосалона, модератора и администратора.
   Данные — через window.TKDemo (demo-store.js). Разделы открываются по адресу: cabinet.html#listings и т. п. */
(function () {
  'use strict';
  const D = window.TKDemo;
  const moto = window.TK_MOTO;
  const root = document.getElementById('cabinet');
  const dialog = document.getElementById('cab-dialog');
  const dialogContent = document.getElementById('cab-dialog-content');

  // ---------------------------------------------------------------- помощники
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rub = n => (Number(n) || 0).toLocaleString('ru-RU') + ' ₽';
  const date = iso => iso ? new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const dateTime = iso => iso ? new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const phoneFmt = p => p ? p.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7 $1 $2-$3-$4') : '';
  // Контакт в маске (сервер скрывает чужие контакты от сотрудников): кнопка открывает его полностью, просмотр пишется в журнал
  const contactHtml = (type, id, value) => value && /•/.test(value)
    ? `<button type="button" class="cab-link" data-reveal="${esc(type)}:${esc(id)}" title="Показать полностью — просмотр записывается в журнал">${esc(value)}</button>`
    : esc(phoneFmt(value) || value || '');
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-reveal]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [type, id] = b.dataset.reveal.split(':');
    try { b.disabled = true; const r = await D.staff.revealContact(type, id); const t = document.createElement('span'); t.textContent = String(r.contact || '—').split(' · ').map(x => phoneFmt(x) || x).join(' · '); b.replaceWith(t); }
    catch (err) { b.disabled = false; toast(err.userMessage || err.message, true); }
  }, true);
  const dev = (html, kind = 'remove') => `<div class="form-hint" data-dev="${kind}">${html}</div>`;
  const ROLE = { user: 'Частный продавец', dealer: 'Представитель салона', moderator: 'Модератор', admin: 'Администратор' };
  const DOCS = { pts_paper: 'Бумажный ПТС', epts: 'ЭПТС', none: 'Без документов', foreign: 'Японские документы' };
  const DEALER_STATUS = { draft: 'Не отправлен на проверку', pending: 'На проверке', verified: 'Проверен', rejected: 'Проверка не пройдена' };

  let toastTimer;
  function toast(text, bad) {
    const el = document.getElementById('cab-toast');
    el.textContent = text; el.className = 'cab-toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = 'cab-toast'; }, 3500);
  }
  // Выполнить действие хранилища и показать ошибку понятным текстом
  // Действие кабинета. С сервером действия выполняются не мгновенно: на время запроса страница помечается занятой
  async function act(fn, okText) {
    document.body.classList.add('cab-busy');
    try { const r = await fn(); if (okText) toast(okText); return r ?? true; }
    catch (e) { toast(e.userMessage || e.message || 'Ошибка', true); return false; }
    finally { document.body.classList.remove('cab-busy'); }
  }
  function openDialog(html) { dialogContent.innerHTML = html; if (!dialog.open) dialog.showModal(); }
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  function confirmBox(text, okLabel, onOk) {
    openDialog(`<div class="dialog-kicker">/ Подтверждение</div><h2>${esc(text)}</h2><div class="cab-actions"><button class="button primary" type="button" data-ok>${esc(okLabel)}</button><button class="button ghost" type="button" data-cancel>Отмена</button></div>`);
    dialogContent.querySelector('[data-ok]').onclick = () => { dialog.close(); onOk(); };
    dialogContent.querySelector('[data-cancel]').onclick = () => dialog.close();
  }

  // ---------------------------------------------------------------- разделы
  function sections(u) {
    const d = D.dealer.mine();
    const list = [['overview', 'Обзор']];
    const salon = d && d.kind !== 'company';
    if (u.role === 'user' || d) list.push(['listings', d?.kind === 'company' ? 'Объявления Takuhakobu' : 'Мои объявления'], ['new-listing', '+ Новое объявление']);
    if (d) list.push(['feed', 'Загрузка из файла']);
    if (salon) list.push(['dealer', 'Мотосалон'], ['team', 'Представители']);
    if (u.role === 'user' || d) list.push(['favorites', 'Избранное'], ['messages', 'Сообщения']);
    if (u.role === 'user' || u.role === 'dealer') list.push(['imports', 'Заявки на подбор']);
    if (!D.util.isStaff(u)) { list.push(['calculations', 'Мои расчёты']); if (D.deals && D.deals.mine().length) list.push(['deals', 'Мои сделки']); }
    list.push(['subscriptions', 'Подписки на торги']);
    if (D.rest && D.rest.leads && !D.util.isStaff(u) && D.rest.mine && D.rest.mine().length) list.push(['rest-leads', 'Заявки клиентов']);
    if (D.util.isStaff(u)) list.push(['moderation', 'Модерация'], ['imports-admin', 'Заявки'], ['deals', 'Сделки'], ['inbox', 'Вопросы и отзывы'], ['reports', 'Жалобы'], ['dealers-check', 'Проверка салонов']);
    if (D.archive && D.util.isStaff(u)) list.push(['archive', 'Архив']);
    if (D.rest && D.util.isStaff(u)) list.push(['rest-admin', 'Мото отдых']);
    if (D.rest && D.rest.leads && D.util.isStaff(u)) list.push(['rest-leads', 'Заявки «Мото отдых»']);
    if (D.staffSellers && D.util.isStaff(u)) list.push(['sellers-admin', 'За продавца']);
    if (D.ops && D.util.isStaff(u)) list.splice(1, 0, ['ops', 'Пульт']);
    if (D.stats && D.util.isStaff(u)) list.push(['stats-admin', 'Статистика']);
    if (D.auctionImport && D.util.isStaff(u)) list.push(['auction-import', 'Лоты аукционов']);
    if (u.role === 'admin') list.push(['content', 'Контент сайта'], ['users', 'Пользователи'], ['platform', 'Настройки сервиса'], ['audit', 'Журнал']);
    list.push(['notifications', 'Уведомления'], ['profile', 'Профиль'], ['settings', 'Настройки']);
    return list;
  }
  const badgeFor = (key) => {
    if (key === 'messages') return D.messages.unreadCount();
    if (key === 'notifications') return D.notifications.unread();
    const c = D.staff.counts();
    const ib = D.inbox.counts();
    return { moderation: c.queue, reports: c.reports, 'dealers-check': c.dealers, 'imports-admin': c.imports, inbox: ib.questions + ib.reviews, deals: D.deals && D.util.isStaff(D.auth.current()) ? D.deals.counts().open : 0 }[key] || 0;
  };

  let pendingRoute = null;
  let editingId = null;
  let sellerTarget = null;   // объявление «за продавца»: { id, name } — редактор сохраняет черновик от его имени
  let openConversation = null;

  function render() {
    const u = D.auth.current();
    if (!u) { renderAuth(); return; }
    if (u.needs_claim && D.staffSellers) { renderClaim(u); return; }
    let route = (location.hash || '#overview').slice(1);
    const allowed = sections(u).map(s => s[0]);
    if (sellerTarget && D.util.isStaff(u)) allowed.push('new-listing');   // редактор «за продавца»
    if (!allowed.includes(route)) route = 'overview';
    if (route !== 'new-listing') editingId = route === 'listings' ? null : editingId;
    if (route !== 'new-listing') sellerTarget = null;
    const nav = sections(u).map(([key, label]) => {
      const n = badgeFor(key);
      return `<a href="#${key}" class="${key === route ? 'active' : ''}">${esc(label)}${n ? `<i>${n}</i>` : ''}</a>`;
    }).join('');
    root.innerHTML = `<aside class="cab-side"><div class="cab-user"><span class="cab-avatar">${esc((u.display_name || '?').slice(0, 1))}</span><div><b>${esc(u.display_name)}</b><small>${esc(ROLE[u.role])}</small></div></div><nav class="cab-nav" aria-label="Разделы кабинета">${nav}</nav><button class="cab-logout" type="button" data-logout>Выйти</button>${devSwitcher(u)}</aside><section class="cab-main" id="cab-main"></section>`;
    root.querySelector('.cab-nav a[href="#new-listing"]')?.addEventListener('click', () => { editingId = null; if (location.hash === '#new-listing') render(); });
    root.querySelector('[data-logout]').onclick = async () => { await act(() => D.auth.logout()); location.hash = ''; render(); };
    bindDevSwitcher();
    const view = VIEWS[route] || VIEWS.overview;
    view(document.getElementById('cab-main'), u);
  }
  window.addEventListener('hashchange', render);

  // Профиль создал сотрудник: продавец сам даёт согласия (152-ФЗ), до этого кабинет и публикация закрыты
  function renderClaim(u) {
    const drafts = D.listings.mine().filter(l => ['draft', 'published'].includes(l.status));
    const unread = D.messages && D.messages.unreadCount ? D.messages.unreadCount() : 0;
    const legal = p => TK.url('legal/' + p + '/');
    root.innerHTML = `<section class="cab-main cab-claim"><div class="cab-head"><p class="section-tag">/ Подтверждение профиля</p><h1>Здравствуйте, ${esc(u.display_name)}</h1></div>
      <div class="cab-card"><p>Наш сотрудник подготовил для вас профиль${drafts.length ? ' и объявлени' + (drafts.length === 1 ? 'е' : 'я') + ':' : '.'}</p>
      ${drafts.length ? `<ul class="cab-claim-list">${drafts.map(l => `<li><b>${esc(l.title)}</b>${l.price ? ' — ' + Number(l.price).toLocaleString('ru-RU') + ' ₽' : ''}</li>`).join('')}</ul>` : ''}
      ${unread ? `<p><b>Вам пишут покупатели: непрочитанных сообщений — ${unread}.</b> Они откроются после подтверждения.</p>` : ''}
      <p>Чтобы читать сообщения, отвечать покупателям и управлять объявлениями, подтвердите согласия. Без них мы не можем хранить и показывать ваши данные.</p>
      <form class="cab-form" novalidate>
        <label class="cab-check"><input type="checkbox" name="consent"><span>Даю <a href="${legal('consent')}" target="_blank">согласие на обработку персональных данных</a> по <a href="${legal('privacy')}" target="_blank">политике</a></span></label>
        <label class="cab-check"><input type="checkbox" name="terms"><span>Принимаю <a href="${legal('terms')}" target="_blank">пользовательское соглашение</a> и <a href="${TK.url('market/rules/')}" target="_blank">правила объявлений</a></span></label>
        <label class="cab-check"><input type="checkbox" name="public_contact"><span>Согласен на показ моего имени, города и телефона в объявлениях — <a href="${legal('consent-public')}" target="_blank">согласие на распространение</a>. Без него объявления показываются без ваших контактов, покупатели пишут через сайт.</span></label>
        <label class="cab-check"><input type="checkbox" name="show_phone"><span>Показывать мой телефон покупателям по кнопке «Показать контакты» (иначе — только сообщения на сайте)</span></label>
        <p class="cab-error" role="alert"></p>
        <div class="cab-actions"><button class="button primary" type="submit">Подтвердить</button><button class="button ghost" type="button" data-logout>Выйти</button></div>
      </form>
      <p class="cab-muted">Если вы не просили размещать объявление — нажмите «Выйти» и позвоните нам: удалим профиль и данные.</p></div></section>`;
    const form = root.querySelector('form'), err = form.querySelector('.cab-error');
    root.querySelector('[data-logout]').onclick = async () => { await act(() => D.auth.logout()); location.hash = ''; render(); };
    form.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const f = Object.fromEntries(new FormData(form));
      if (!f.consent || !f.terms) { err.textContent = 'Отметьте согласие на обработку данных и пользовательское соглашение.'; return; }
      try {
        const r = await D.staffSellers.claim({ consent: true, terms: true, publicContact: !!f.public_contact, showPhone: !!f.show_phone });
        toast(r && r.published ? 'Профиль подтверждён, объявлений опубликовано: ' + r.published : 'Профиль подтверждён');
        location.hash = r && r.published ? '#listings' : '#overview'; render();
      } catch (x) { err.textContent = x.userMessage || x.message; }
    };
  }

  // Переключатель демо-профилей (служебное)
  function devSwitcher(u) {
    const opts = D.util.demoUsers().map(x => `<option value="${x.id}" ${x.id === u.id ? 'selected' : ''}>${esc(ROLE[x.role])}: ${esc(x.display_name)}</option>`).join('');
    return `<div class="cab-dev" data-dev="remove"><label>Демо: войти как<select data-dev-user>${opts}${D.util.demoUsers().some(x => x.id === u.id) ? '' : `<option selected>${esc(u.display_name)} (вы)</option>`}</select></label><button type="button" data-dev-reset>Сбросить демо-данные</button></div>`;
  }
  function bindDevSwitcher() {
    const sel = root.querySelector('[data-dev-user]');
    if (sel) sel.onchange = async () => { await act(() => D.auth.demoLogin(sel.value)); location.hash = '#overview'; render(); };
    const reset = root.querySelector('[data-dev-reset]');
    if (reset) reset.onclick = () => confirmBox('Сбросить все демо-данные в этом браузере?', 'Сбросить', async () => { await D.util.reset(); location.hash = ''; render(); toast('Демо-данные восстановлены'); });
  }

  // Согласие на распространение (ст. 10.1 152-ФЗ): отдельная галочка, пока пользователь его не дал. Сотрудникам не нужно.
  const needPublicConsent = () => { const me = D.auth.current(); return !!me && !D.util.isStaff(me) && !me.public_consent; };
  const publicConsentBox = name => needPublicConsent() ? `<label class="cab-check"><input type="checkbox" name="${name}" id="${name}"><span>Согласен на показ моего имени (или названия салона), города и телефона в объявлениях — <a href="${TK.url('legal/consent-public/')}" target="_blank">согласие на распространение персональных данных</a></span></label>` : '';
  const publicConsentGiven = (root, name) => { const box = root.querySelector('#' + name); return !box || box.checked; };
  const PUBLIC_CONSENT_MISSING = 'Отметьте согласие на показ имени, города и телефона в объявлениях — без него объявление не опубликовать.';

  // ---------------------------------------------------------------- вход и регистрация
  const authState = { mode: 'login', kind: 'phone', step: 'form', pending: null, error: '', timer: null };
  function renderAuth() {
    const s = authState;
    clearInterval(s.timer);
    if (location.hash === '#register') s.mode = 'register';
    if (location.hash && !['#login', '#register', ''].includes(location.hash)) pendingRoute = location.hash;
    if (s.step === 'code') { renderCode(); return; }
    const contactField = s.kind === 'phone'
      ? `<label>Номер телефона<div class="phone-control"><span class="phone-prefix">+7</span><input name="contact" inputmode="numeric" autocomplete="tel-national" maxlength="10" required placeholder="900 000 00 00" aria-label="Десять цифр номера после плюс семь"></div></label>`
      : `<label>Электронная почта<input name="contact" type="email" autocomplete="email" required placeholder="name@example.ru"></label>`;
    const reg = s.mode === 'register' ? `
      <div class="form-row"><label>Имя<input name="name" required autocomplete="name" maxlength="80" placeholder="Как к вам обращаться"></label>
      <label>Тип профиля<select name="type"><option value="private">Частное лицо</option><option value="dealer">Мотосалон</option></select></label></div>
      <label class="cab-company" hidden>Название салона<input name="company" maxlength="120" placeholder="Например: Мотосалон «Восток»"></label>
      <label>Город<input name="city" maxlength="80" placeholder="Например: Владивосток"></label>
      <label class="cab-check"><input type="checkbox" name="consent" required><span>Согласен на <a href="${TK.url('legal/consent/')}" target="_blank">обработку персональных данных</a></span></label>
      <label class="cab-check"><input type="checkbox" name="terms" required><span>Принимаю <a href="${TK.url('legal/terms/')}" target="_blank">пользовательское соглашение</a> и <a href="${TK.url('market/rules/')}" target="_blank">правила размещения объявлений</a></span></label>
      <label class="cab-check"><input type="checkbox" name="marketing"><span>Получать новости и предложения Takuhakobu — <a href="${TK.url('legal/marketing/')}" target="_blank">согласие на рассылки</a> (необязательно)</span></label>` : '';
    root.innerHTML = `<section class="cab-auth"><div class="dialog-kicker">/ Личный кабинет</div>
      <h1>${s.mode === 'register' ? 'Регистрация' : 'Вход'}</h1>
      <p>${s.mode === 'register' ? 'Профиль частного продавца или мотосалона. Вход — по коду, без пароля.' : 'По номеру телефона или электронной почте. Мы пришлём код подтверждения.'}</p>
      <div class="auth-tabs"><button type="button" class="${s.mode === 'login' ? 'active' : ''}" data-mode="login">Вход</button><button type="button" class="${s.mode === 'register' ? 'active' : ''}" data-mode="register">Регистрация</button></div>
      <div class="contact-choice" aria-label="Способ подтверждения"><button type="button" class="${s.kind === 'phone' ? 'active' : ''}" data-kind="phone">По телефону</button><button type="button" class="${s.kind === 'email' ? 'active' : ''}" data-kind="email">По почте</button></div>
      <form class="market-form" id="auth-form" novalidate>${contactField}${reg}
        <p class="cab-error" role="alert">${esc(s.error)}</p>
        <button class="button primary" type="submit">Получить код</button></form>
      ${dev('В готовом сайте код придёт по SMS или на почту. В прототипе он показывается на экране.')}
      <div class="cab-demo" data-dev="remove"><b>Быстрый вход в демо-профили</b><div>${D.util.demoUsers().map(x => `<button type="button" data-demo="${x.id}">${esc(ROLE[x.role])}</button>`).join('')}</div></div>
    </section>`;
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { s.mode = b.dataset.mode; s.error = ''; history.replaceState(null, '', s.mode === 'register' ? '#register' : (pendingRoute || '#login')); renderAuth(); });
    root.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { s.kind = b.dataset.kind; s.error = ''; renderAuth(); });
    root.querySelectorAll('[data-demo]').forEach(b => b.onclick = () => { D.auth.demoLogin(b.dataset.demo); afterLogin(); });
    const form = root.querySelector('#auth-form');
    const input = form.querySelector('[name="contact"]');
    if (s.kind === 'phone') input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 10); });
    const type = form.querySelector('[name="type"]');
    if (type) type.onchange = () => { form.querySelector('.cab-company').hidden = type.value !== 'dealer'; };
    form.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(form);
      if (s.mode === 'register') {
        if (!String(f.get('name') || '').trim()) { s.error = 'Укажите имя.'; return showError(); }
        if (!f.get('consent')) { s.error = 'Поставьте галочку согласия на обработку персональных данных, чтобы зарегистрироваться.'; return showError(); }
        if (!f.get('terms')) { s.error = 'Примите пользовательское соглашение и правила, чтобы зарегистрироваться.'; return showError(); }
      }
      try {
        const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
        const res = await D.auth.requestCode({ kind: s.kind, value: f.get('contact'), purpose: s.mode }).finally(() => { if (btn) btn.disabled = false; });
        s.pending = { ...res, purpose: s.mode, profile: s.mode === 'register' ? { name: f.get('name'), type: f.get('type'), company: f.get('company'), city: f.get('city'), consent: !!f.get('consent'), terms: !!f.get('terms'), marketing: !!f.get('marketing') } : null, resendAt: Date.now() + res.resendIn * 1000 };
        s.step = 'code'; s.error = ''; renderAuth();
      } catch (err) { s.error = err.userMessage || err.message; showError(); }
    };
    function showError() { form.querySelector('.cab-error').textContent = s.error; }
  }
  function renderCode() {
    const s = authState; const p = s.pending;
    root.innerHTML = `<section class="cab-auth"><div class="dialog-kicker">/ Подтверждение</div><h1>Введите код</h1>
      <p>${(() => {
        const where = p.via === 'max' ? `в MAX — в чат с ботом${p.maxBot ? ' <b>' + esc(p.maxBot) + '</b>' : ''}, номер <b>${esc(phoneFmt(p.contact))}</b>` : p.via === 'telegram' ? `в Telegram — в чат с ботом${p.bot ? ' <b>@' + esc(p.bot) + '</b>' : ''}, номер <b>${esc(phoneFmt(p.contact))}</b>` : `на <b>${esc(p.kind === 'phone' || p.contact.startsWith('+') ? phoneFmt(p.contact) : p.contact)}</b>`;
        // При входе не говорим, есть ли профиль: так по сайту нельзя проверить чужой номер или почту
        return p.purpose === 'login' ? `Если профиль с этим контактом есть, код придёт ${where}. Он действует 5 минут. Код не пришёл — проверьте контакт или <a class="cab-link-inline" href="#register" data-to-register>зарегистрируйтесь</a>.` : `Код отправлен ${where}. Он действует 5 минут.`;
      })()}</p>
      ${p.demoCode ? `<div class="cab-code" data-dev="remove">Демо-код: <b>${esc(p.demoCode)}</b><small>В готовом сайте его здесь не будет — он придёт в Telegram или на почту</small></div>` : ''}
      ${p.maxBot && p.via !== 'max' && p.via !== 'telegram' ? `<p class="cab-muted">Коды можно получать и в MAX: откройте бота <a class="cab-link-inline" href="https://max.ru/${esc(p.maxBot)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(p.maxBot)}</a>, нажмите «Начать», «Поделиться контактом» и отправьте команду /codes.</p>` : ''}
      ${p.bot && p.via !== 'telegram' && p.via !== 'max' ? `<p class="cab-muted">Чтобы коды приходили в Telegram: откройте бота <a class="cab-link-inline" href="https://t.me/${esc(p.bot)}" target="_blank" rel="noopener">@${esc(p.bot)}</a>, нажмите «Старт» и «Поделиться номером».</p>` : ''}
      <form class="market-form" id="code-form"><label>Код подтверждения<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required placeholder="Код из сообщения" autofocus></label>
      <p class="cab-error" role="alert">${esc(s.error)}</p>
      <button class="button primary" type="submit">Подтвердить</button></form>
      <div class="cab-actions"><button class="button ghost" type="button" data-resend disabled>Отправить код ещё раз</button><button class="button ghost" type="button" data-back>Изменить контакт</button></div></section>`;
    const resend = root.querySelector('[data-resend]');
    const tick = () => { const left = Math.ceil((p.resendAt - Date.now()) / 1000); resend.disabled = left > 0; resend.textContent = left > 0 ? `Отправить ещё раз через ${left} с` : 'Отправить код ещё раз'; };
    tick(); s.timer = setInterval(tick, 1000);
    resend.onclick = async () => { try { const res = await D.auth.requestCode({ kind: p.contact.startsWith('+') ? 'phone' : 'email', value: p.contact, purpose: p.purpose }); Object.assign(p, res, { resendAt: Date.now() + res.resendIn * 1000 }); s.error = ''; renderCode(); toast('Новый код отправлен'); } catch (e) { toast(e.userMessage || e.message, true); } };
    root.querySelector('[data-back]').onclick = () => { s.step = 'form'; s.error = ''; renderAuth(); };
    const toReg = root.querySelector('[data-to-register]');
    if (toReg) toReg.onclick = e => { e.preventDefault(); s.step = 'form'; s.mode = 'register'; s.error = ''; history.replaceState(null, '', '#register'); renderAuth(); };
    const input = root.querySelector('[name="code"]');
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); });
    root.querySelector('#code-form').onsubmit = async e => {
      e.preventDefault();
      try { const u = await D.auth.verifyCode({ contact: p.contact, purpose: p.purpose, code: input.value, profile: p.profile }); s.step = 'form'; s.pending = null; s.error = ''; afterLogin(!!(u && u.created), p.purpose === 'register'); }
      catch (err) { s.error = err.userMessage || err.message; root.querySelector('.cab-error').textContent = s.error; }
    };
  }
  function afterLogin(isNew, wasRegister) {
    clearInterval(authState.timer);
    const target = pendingRoute || (isNew && D.dealer.mine() ? '#dealer' : '#overview');
    pendingRoute = null;
    if (location.hash === target) render(); else location.hash = target;
    if (isNew) toast('Профиль создан');
    else if (wasRegister) toast('Профиль с этим контактом уже был — вы вошли в него');
  }

  // ---------------------------------------------------------------- карточка объявления (мини)
  function listingRow(l, actions) {
    const cover = l.photos?.[0];
    const chip = `<span class="cab-chip s-${l.status}">${esc(D.listings.STATUS[l.status])}</span>`;
    return `<article class="cab-listing" data-id="${l.id}">
      <div class="cab-thumb">${cover ? `<img src="${cover}" alt="">` : '<span>нет фото</span>'}</div>
      <div class="cab-listing-body"><div class="cab-listing-top">${chip}${l.public_no ? `<span class="cab-chip" title="Номер объявления">№ ${esc(l.public_no)}</span>` : ''}<span class="cab-chip">${{ moto: 'Мотоцикл', car: 'Автомобиль', part: 'Запчасть' }[l.kind || 'moto']}</span>${l.dealer_id ? '<span class="cab-chip">Салон</span>' : ''}${l.demo ? '<span class="cab-chip demo" data-dev="remove">демо</span>' : ''}</div>
        <h3>${esc(l.title)}</h3>
        <p>${l.kind === 'part' ? esc([l.part_category, l.quantity ? l.quantity + ' шт.' : ''].filter(Boolean).join(' · ')) + ' · ' : esc(l.year) + ' · ' + (l.mileage_km != null ? esc(Number(l.mileage_km).toLocaleString('ru-RU')) + ' км · ' : '')}${esc(l.city)} · <b>${rub(l.price)}</b></p>
        ${l.status === 'rejected' && l.moderation_note ? `<p class="cab-note">Причина отклонения: ${esc(l.moderation_note)}</p>` : ''}
        ${l.status === 'published' ? `<p class="cab-muted">Опубликовано до ${date(l.expires_at)} · просмотров всего: ${l.views || 0}</p>` : ''}
        ${(() => { const s = D.stats && D.stats.listing(l.id); return s && (s.view || s.contact || s.message || s.favorite || l.status === 'published') ? `<p class="cab-stats" title="Данные за последние 30 дней">За 30 дней: <b>${s.view || 0}</b> просмотров · <b>${s.contact || 0}</b> показов контактов · <b>${s.message || 0}</b> новых переписок · <b>${s.favorite || 0}</b> в избранном</p>` : ''; })()}
        <div class="cab-row-actions">${actions}</div></div></article>`;
  }

  // ---------------------------------------------------------------- представления
  const VIEWS = {};

  VIEWS.overview = (el, u) => {
    const d = D.dealer.mine();
    const cards = [];
    if (u.role === 'user' || d) {
      const mine = D.listings.mine();
      const count = s => mine.filter(l => l.status === s).length;
      cards.push(['Опубликовано', count('published'), 'listings'], ['На модерации', count('pending_moderation'), 'listings'], ['Черновики', count('draft'), 'listings'], ['Непрочитанные сообщения', D.messages.unreadCount(), 'messages']);
    }
    if (D.util.isStaff(u)) { const c = D.staff.counts(); cards.push(['Ждут модерации', c.queue, 'moderation'], ['Открытые жалобы', c.reports, 'reports'], ['Салоны на проверке', c.dealers, 'dealers-check'], ['Новые заявки на импорт', c.imports, 'imports-admin']); }
    const dealerBox = d?.kind === 'company' ? `<div class="cab-card"><h3>Техника Takuhakobu в наличии</h3><p>Объявления компании выделяются на витрине и на главной странице меткой «Takuhakobu · в наличии». Сейчас опубликовано: <b>${D.listings.publicList().filter(D.util.isCompany).length}</b>.</p><a class="button ghost" href="#new-listing">Добавить технику</a></div>` : d ? `<div class="cab-card ${d.verification_status === 'verified' ? '' : 'warn'}"><h3>${esc(d.public_name || 'Мотосалон')}</h3><p>Статус: <b>${esc(DEALER_STATUS[d.verification_status])}</b>. ${d.verification_status === 'verified' ? 'Объявления салона видны на витрине.' : 'Пока салон не проверен, его объявления не показываются на витрине.'}</p><a class="button ghost" href="#dealer">Карточка салона</a></div>` : '';
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Обзор</p><h1>Здравствуйте, ${esc(u.display_name.split(' ')[0])}</h1></div>
      <div class="cab-stats">${cards.map(([t, n, link]) => `<a href="#${link}"><b>${n}</b><span>${esc(t)}</span></a>`).join('')}</div>
      ${dealerBox}
      ${u.role === 'user' || d ? `<div class="cab-actions"><a class="button primary" href="#new-listing">Разместить объявление</a><a class="button ghost" href="#imports">Заявка на подбор из Японии</a></div>` : ''}
      ${!u.phone || !u.email ? `<div class="cab-card"><h3>Заполните профиль</h3><p>Добавьте город и способы связи, чтобы покупателям было проще с вами договориться.</p><a class="button ghost" href="#profile">Профиль</a></div>` : ''}`;
  };

  // ---- мои объявления
  VIEWS.listings = (el) => {
    const mine = D.listings.mine();
    const filter = el.dataset.filter || 'all';
    const groups = [['all', 'Все'], ['published', 'Опубликованные'], ['pending_moderation', 'На модерации'], ['draft', 'Черновики'], ['rejected', 'Отклонённые'], ['archived', 'Архив'], ['sold', 'Проданные']];
    const shown = filter === 'all' ? mine : mine.filter(l => l.status === filter);
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Объявления</p><h1>Мои объявления</h1><a class="button primary" href="#new-listing">+ Новое</a></div>
      <div class="cab-tabs">${groups.map(([k, t]) => `<button type="button" data-filter="${k}" class="${k === filter ? 'active' : ''}">${t} <i>${k === 'all' ? mine.length : mine.filter(l => l.status === k).length}</i></button>`).join('')}</div>
      <div class="cab-list">${shown.length ? shown.map(l => listingRow(l, rowActions(l))).join('') : '<div class="cab-empty">Здесь пока пусто.</div>'}</div>`;
    el.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { el.dataset.filter = b.dataset.filter; VIEWS.listings(el); });
    el.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
      const id = b.closest('[data-id]').dataset.id; const a = b.dataset.act;
      if (a === 'edit') { editingId = id; location.hash = '#new-listing'; return; }
      if (a === 'delete') return confirmBox('Удалить черновик?', 'Удалить', async () => { await act(() => D.listings.remove(id), 'Черновик удалён'); render(); });
      if (a === 'view') { location.href = TK.url('market/item/') + '?id=' + encodeURIComponent(id); return; }
      if (a === 'renew') { if (await act(() => D.listings.renew(id), 'Объявление продлено')) render(); return; }
      if (a === 'republish') { if (await act(() => D.listings.republish(id), 'Объявление снова на витрине')) render(); return; }
      await act(() => D.listings.setStatus(id, a), { archived: 'Снято с публикации', sold: 'Отмечено как проданное', draft: 'Возвращено в черновики' }[a]); render();
    });
  };
  function rowActions(l) {
    const b = (act, label) => `<button type="button" data-act="${act}">${label}</button>`;
    return ({
      draft: b('edit', 'Редактировать') + b('delete', 'Удалить'),
      pending_moderation: b('edit', 'Изменить') + b('archived', 'Отозвать'),
      published: (l.expires_at && new Date(l.expires_at) - Date.now() < 7 * 864e5 && D.listings.renew ? b('renew', 'Продлить') : '') + b('view', 'На витрине') + b('edit', 'Изменить') + b('sold', 'Продано') + b('archived', 'Снять'),
      rejected: b('edit', 'Исправить') + b('archived', 'В архив'),
      archived: (l.expires_at && new Date(l.expires_at) < new Date() && Date.now() - new Date(l.expires_at) < 90 * 864e5 && D.listings.republish ? b('republish', 'Вернуть в показ') + b('draft', 'Изменить и отправить на проверку') : b('draft', 'Восстановить')),
      sold: ''
    })[l.status] || '';
  }

  // ---- новое / редактирование объявления
  async function resizeImage(file, max) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`«${file.name}»: подходят JPG, PNG или WebP.`);
    if (file.size > 15 * 1024 * 1024) throw new Error(`«${file.name}» больше 15 МБ.`);
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(`Не удалось открыть «${file.name}».`)); i.src = url; });
      // С сервером фото хранятся файлами — можно крупнее; в прототипе (память браузера) — мельче
      const scale = Math.min(1, (max || (D.server ? 1600 : 960)) / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      const x = c.getContext('2d'); if (max) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }   // логотип с прозрачным фоном — на белом
      x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', max ? 0.9 : D.server ? 0.82 : 0.7);
    } finally { URL.revokeObjectURL(url); }
  }
  VIEWS['new-listing'] = (el, u) => {
    const existing = editingId ? D.listings.get(editingId) : null;
    const forSeller = sellerTarget && D.staffSellers ? sellerTarget : null;
    const d = D.dealer.mine();
    const s = D.settings();
    const l = existing ? { ...existing, photos: [...(existing.photos || [])] } : { kind: 'moto', body: '', fuel: '', transmission: '', drive: '', steering: 'Правый', owners: '', hp: '', trim: '', part_name: '', oem_no: '', part_category: '', part_condition: 'new', part_origin: 'oem', quantity: 1, fits_vehicle: 'moto', fits_brand: '', fits_model: '', fits_year_from: '', fits_year_to: '', vin: '', brand: '', model: '', model_id: null, category: '', year: '', mileage_km: '', engine_cc: '', color: '', condition: 'used', documents: 'epts', customs_cleared: true, in_russia: true, city: u.city || d?.city || '', price: '', price_negotiable: false, title: '', description: '', photos: [], as_dealer: !!d };
    const V = window.TK_VEHICLES || { carBrands: [], carModels: {}, fields: {}, modelsOf: () => [], brandFor: x => x };
    const F = V.fields;
    const kind0 = existing ? (existing.kind || 'moto') : (l.kind || 'moto');
    const sel = (name, list, cur, empty = 'Выберите') => `<select name="${name}"><option value="">${empty}</option>${list.map(x => Array.isArray(x) ? opt(x[0], x[1], cur) : opt(x, x, cur)).join('')}</select>`;
    const brandOpts = moto.brands.map(b => `<option ${b.name === l.brand ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    const LISTING_CLASSES = ['Спорт', 'Нейкед', 'Туринг', 'Турэндуро', 'Эндуро', 'Мотард', 'Круизер', 'Классика', 'Скутер', 'Мини'];
    const modelOpts = () => moto.models.filter(m => m.brand === l.brand).map(m => `<option value="${m.id}" ${m.id === l.model_id ? 'selected' : ''}>${esc(m.model)}</option>`).join('');
    const opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ ${forSeller ? 'За продавца' : existing ? 'Редактирование' : 'Новое объявление'}</p><h1>${existing ? esc(existing.title) : 'Разместить объявление'}</h1></div>${forSeller ? `<div class="form-hint">Объявление за продавца <b>${esc(forSeller.name)}</b>. «Опубликовать сразу» — объявление появится на сайте без имени и телефона продавца: покупатели пишут через «Написать», а пока продавец не вошёл, копия каждого сообщения приходит модераторам. Видео продавец загрузит сам после входа.</div>` : ''}
      ${existing?.status === 'published' ? '<div class="cab-card warn"><p>Объявление опубликовано. После изменений оно снова пройдёт модерацию.</p></div>' : ''}
      ${existing?.status === 'rejected' ? `<div class="cab-card warn"><p>Причина отклонения: <b>${esc(existing.moderation_note)}</b></p></div>` : ''}
      <form class="market-form cab-form" id="listing-form" novalidate>
        ${d && !existing ? `<label class="cab-check"><input type="checkbox" name="as_dealer" ${l.as_dealer ? 'checked' : ''}><span>${d.kind === 'company' ? 'От имени Takuhakobu — техника компании в наличии (выделяется на витрине)' : `От имени салона «${esc(d.public_name || 'без названия')}»${d.verification_status !== 'verified' ? ' — появится на витрине после проверки салона' : ''}`}</span></label>` : ''}
        ${existing ? `<input type="hidden" name="kind" value="${kind0}">` : `<fieldset class="kind-pick"><legend>Что размещаете</legend><div class="kind-chips">${[['moto', 'Мотоцикл'], ['car', 'Автомобиль'], ['part', 'Запчасть']].map(([k, t]) => `<label class="kind-chip"><input type="radio" name="kind" value="${k}" ${k === kind0 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`}
        <fieldset data-kind="moto"><legend>Мотоцикл</legend>
        <label class="cab-quick">Быстрый выбор модели<input name="quick_model" maxlength="80" placeholder="Начните писать: CB400, MT-09, R1… — поля ниже заполнятся сами"></label>
        <div class="form-row"><label>Марка<select name="brand" required><option value="">Выберите</option>${brandOpts}</select></label>
        <label>Модель<select name="model_id"><option value="">Выберите</option>${modelOpts()}<option value="other" ${l.brand && !l.model_id && l.model ? 'selected' : ''}>Другая модель…</option></select></label></div>
        <label class="cab-other-model" ${l.brand && !l.model_id && l.model ? '' : 'hidden'}>Название модели<input name="model_text" value="${esc(!l.model_id ? l.model : '')}" maxlength="80"></label>
        <div class="form-row three"><label>Год выпуска<input name="year" type="number" min="1950" max="${new Date().getFullYear() + 1}" value="${esc(l.year)}" required></label>
        <label>Пробег, км<input name="mileage_km" type="number" min="0" value="${esc(l.mileage_km)}"></label>
        <label>Объём, см³<input name="engine_cc" type="number" min="0" value="${esc(l.engine_cc)}"></label></div>
        <label class="cab-check"><input type="checkbox" name="no_rf_mileage" ${l.no_rf_mileage ? 'checked' : ''}><span>Без пробега по РФ — в России ещё не ездил</span></label>
        <label>Номер рамы или VIN<input name="vin" value="${esc(l.vin)}" maxlength="24" autocomplete="off" placeholder="RN34-1234567"></label>
        <p class="cab-muted">Номер рамы видите только вы и модераторы, на сайте он не показывается. По нему мы находим дубликаты и отличаем одинаковые модели.</p>
        <div class="form-row three"><label>Класс<select name="category"><option value="">Выберите</option>${[...new Set([...LISTING_CLASSES, ...(l.category && !LISTING_CLASSES.includes(l.category) ? [l.category] : [])])].map(c => opt(c, c, l.category)).join('')}</select></label>
        <label>Цвет<input name="color" value="${esc(l.color)}" maxlength="40"></label>
        <label>Состояние<select name="condition">${opt('used', 'С пробегом', l.condition)}${opt('new', 'Новый', l.condition)}</select></label></div>
        </fieldset>
        <fieldset data-kind="car"><legend>Автомобиль</legend>
        <div class="form-row"><label>Марка<input name="brand" list="dl-car-brands" value="${esc(kind0 === 'car' ? l.brand : '')}" maxlength="60" autocomplete="off" placeholder="Начните писать: Toyota"></label>
        <label>Модель<input name="model_text" list="dl-car-models" value="${esc(kind0 === 'car' ? l.model : '')}" maxlength="80" autocomplete="off" placeholder="Например: Alphard"></label></div>
        <datalist id="dl-car-brands">${V.carBrands.map(b => `<option value="${esc(b)}">`).join('')}</datalist><datalist id="dl-car-models"></datalist>
        <label>Комплектация или модификация (необязательно)<input name="trim" value="${esc(l.trim)}" maxlength="80" placeholder="Например: 2.5 Hybrid Executive Lounge"></label>
        <div class="form-row three"><label>Год выпуска<input name="year" type="number" min="1950" max="${new Date().getFullYear() + 1}" value="${esc(kind0 === 'car' ? l.year : '')}" required></label>
        <label>Пробег, км<input name="mileage_km" type="number" min="0" value="${esc(kind0 === 'car' ? l.mileage_km : '')}"></label>
        <label>Владельцев по ПТС${sel('owners', F.owners || [], l.owners, 'Не знаю')}</label></div>
        <label class="cab-check"><input type="checkbox" name="no_rf_mileage" ${l.no_rf_mileage ? 'checked' : ''}><span>Без пробега по РФ — в России ещё не ездил</span></label>
        <div class="form-row three"><label>Объём двигателя, см³<input name="engine_cc" type="number" min="0" value="${esc(kind0 === 'car' ? l.engine_cc : '')}" placeholder="0 — электромобиль"></label>
        <label>Мощность, л.с.<input name="hp" type="number" min="0" value="${esc(l.hp)}"></label>
        <label>Топливо${sel('fuel', F.fuel || [], l.fuel)}</label></div>
        <div class="form-row three"><label>Коробка передач${sel('transmission', F.transmission || [], l.transmission)}</label>
        <label>Привод${sel('drive', F.drive || [], l.drive)}</label>
        <label>Руль${sel('steering', F.steering || [], l.steering)}</label></div>
        <div class="form-row three"><label>Тип кузова${sel('body', F.body || [], l.body)}</label>
        <label>Цвет<input name="color" value="${esc(kind0 === 'car' ? l.color : '')}" maxlength="40"></label>
        <label>Состояние<select name="condition">${opt('used', 'С пробегом', l.condition)}${opt('new', 'Новый', l.condition)}</select></label></div>
        <div class="form-row"><label>Кузов / поколение<input name="chassis" value="${esc(l.chassis)}" maxlength="60" autocomplete="off" placeholder="Например: JZX100, XV70"></label>
        <label>Ремонт<select name="repair">${opt('', 'Не указано', l.repair)}${opt('no', 'Не требуется ремонт', l.repair)}${opt('yes', 'Требуется ремонт', l.repair)}</select></label></div>
        <label>VIN или номер кузова<input name="vin" value="${esc(kind0 === 'car' ? l.vin : '')}" maxlength="24" autocomplete="off" placeholder="Например: GGH30-0012345"></label>
        <p class="cab-muted">VIN видите только вы и модераторы, на сайте он не показывается. По нему мы находим дубликаты. У японских автомобилей это обычно номер кузова вида GGH30-0012345.</p>
        </fieldset>
        <fieldset data-kind="part"><legend>Запчасть</legend>
        <label>Название<input name="part_name" value="${esc(l.part_name)}" maxlength="100" placeholder="Например: Тормозные колодки передние"></label>
        <div class="form-row"><label>Категория${sel('part_category', F.partCategory || [], l.part_category)}</label>
        <label>Каталожный номер (OEM)<input name="oem_no" value="${esc(l.oem_no)}" maxlength="40" autocomplete="off" placeholder="Например: 04465-0K290"></label></div>
        <div class="form-row three"><label>Состояние${sel('part_condition', F.partCondition || [], l.part_condition)}</label>
        <label>Происхождение${sel('part_origin', F.partOrigin || [], l.part_origin)}</label>
        <label>Количество, шт.<input name="quantity" type="number" min="1" max="999" value="${esc(l.quantity || 1)}"></label></div>
        <div class="form-row"><label>Номер кузова / рамы<input name="frame_no" value="${esc(l.frame_no)}" maxlength="40" autocomplete="off" placeholder="Например: JZX100"></label>
        <label>Номер двигателя<input name="engine_no" value="${esc(l.engine_no)}" maxlength="40" autocomplete="off" placeholder="Например: 1JZ-GTE"></label></div>
        <div class="form-row"><label>Перед / зад<select name="part_fb">${opt('', 'Не важно', l.part_fb)}${opt('front', 'Передняя', l.part_fb)}${opt('rear', 'Задняя', l.part_fb)}</select></label>
        <label>Лево / право<select name="part_lr">${opt('', 'Не важно', l.part_lr)}${opt('left', 'Левая', l.part_lr)}${opt('right', 'Правая', l.part_lr)}</select></label></div>
        <p class="cab-muted">Подходит к (необязательно, но так запчасть найдут по марке и модели).</p>
        <div class="form-row three"><label>Техника<select name="fits_vehicle">${opt('moto', 'Мотоцикл', l.fits_vehicle)}${opt('car', 'Автомобиль', l.fits_vehicle)}</select></label>
        <label>Марка<input name="fits_brand" list="dl-fits-brands" value="${esc(l.fits_brand)}" maxlength="60" autocomplete="off"></label>
        <label>Модель<input name="fits_model" list="dl-fits-models" value="${esc(l.fits_model)}" maxlength="80" autocomplete="off"></label></div>
        <datalist id="dl-fits-brands"></datalist><datalist id="dl-fits-models"></datalist>
        <div class="form-row"><label>Годы выпуска техники: с<input name="fits_year_from" type="number" min="1950" max="${new Date().getFullYear() + 1}" value="${esc(l.fits_year_from)}"></label>
        <label>по<input name="fits_year_to" type="number" min="1950" max="${new Date().getFullYear() + 1}" value="${esc(l.fits_year_to)}"></label></div>
        </fieldset>
        <fieldset><legend>Документы и местонахождение</legend>
        <div class="form-row three"><label data-kind="moto car">Документы<select name="documents">${Object.entries(DOCS).map(([k, t]) => opt(k, t, l.documents)).join('')}</select></label>
        <label>Где сейчас<select name="stock_status">${(() => { const st = l.stock_status || (l.in_russia === false ? 'japan' : 'stock'); return opt('stock', 'В наличии в России', st) + opt('transit', 'В пути из Японии', st) + opt('japan', 'В Японии', st); })()}</select></label>
        <label data-kind="moto car">Растаможен в РФ<select name="customs_cleared">${opt('true', 'Да', l.customs_cleared)}${opt('false', 'Нет', l.customs_cleared)}</select></label></div>
        <div class="form-row"><label class="cab-check" data-kind="moto car"><input type="checkbox" name="docs_ok" ${l.docs_ok ? 'checked' : ''}><span>Документы в порядке — без залога, запретов и расхождений</span></label>
        <label class="cab-check" data-kind="moto"><input type="checkbox" name="track_only" ${l.track_only ? 'checked' : ''}><span>Без ПТС / только для трека — на учёт в ГИБДД не ставится</span></label></div>
        <div class="form-row"><label>Город<input name="city" value="${esc(l.city)}" required maxlength="80"></label><label>Где можно посмотреть (склад, салон — необязательно)<input name="storage" value="${esc(l.storage || '')}" maxlength="120" placeholder="Склад во Владивостоке"></label></div>
        </fieldset>
        <fieldset><legend>Цена и описание</legend>
        <div class="form-row"><label>Цена, ₽<input name="price" type="number" min="1" value="${esc(l.price)}" required></label></div>
        <div class="form-row"><label class="cab-check inline"><input type="checkbox" name="price_negotiable" ${l.price_negotiable ? 'checked' : ''}><span>Возможен торг</span></label><label class="cab-check inline"><input type="checkbox" name="ship_rf" ${l.ship_rf ? 'checked' : ''}><span>Отправка транспортной компанией по РФ</span></label></div>
        <label>Заголовок<input name="title" value="${esc(l.title)}" maxlength="100" placeholder="Подставится автоматически: марка, модель, год"></label>
        <label>Описание<textarea name="description" maxlength="5000" placeholder="Состояние, обслуживание, комплектация, причина продажи">${esc(l.description)}</textarea><small class="field-hint">Только о самой технике или детали. Ссылки, телефоны, ники, названия других сервисов и реклама не допускаются — они отклоняются автоматически. Связь с вами идёт через сообщения на сайте.</small></label>
        </fieldset>
        <fieldset><legend>Фотографии · от <span data-min-photos>${s.min_images}</span> до ${s.max_images}</legend>
        <label class="photo-drop">Нажмите или перетащите фото сюда<br><small>JPG, PNG, WebP · первое фото — обложка</small><input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
        <div class="cab-photos" id="photos"></div>
        <button type="button" class="cab-link" data-demo-photos data-dev="remove">Добавить демо-фото (для показа прототипа)</button>
        </fieldset>
        ${D.archive ? `<fieldset id="video-box"><legend>Видео · необязательно, до 2 роликов</legend>
        <label class="photo-drop">Нажмите или перетащите видеообзор сюда<br><small>MP4, MOV или WebM · до 150 МБ и 5 минут · покажите технику или деталь целиком, запуск двигателя, приборы · без рекламы и контактов</small><input name="video" type="file" accept="video/mp4,video/quicktime,video/webm" multiple hidden></label>
        <div class="cab-videos" id="videos"></div>
        <p class="cab-video-status" role="status"></p></fieldset>` : ''}
        ${forSeller ? '' : publicConsentBox('public_consent')}
        <p class="cab-error" role="alert"></p>
        ${forSeller ? `<div class="cab-actions"><button class="button primary" type="submit" data-submit>Опубликовать сразу</button><button class="button ghost" type="button" data-draft>Сохранить черновик</button><a class="button ghost" href="#sellers-admin">Отмена</a></div>`
          : '<div class="cab-actions"><button class="button primary" type="submit" data-submit>Отправить на модерацию</button><button class="button ghost" type="button" data-draft>Сохранить черновик</button><a class="button ghost" href="#listings">Отмена</a></div>'}
        <p class="free-period"><b>●</b> Размещение бесплатно. ${s.listing_fee_enabled ? '' : 'Публикация — после проверки модератором, обычно в течение рабочего дня.'}</p>
      </form>`;
    const form = el.querySelector('#listing-form');
    // Тип объявления: показываем только нужные группы полей, скрытые отключаем, чтобы они не попадали в данные формы
    const currentKind = () => (form.querySelector('[name="kind"]:checked') || form.querySelector('[name="kind"]')).value;
    const minPhotos = () => currentKind() === 'part' ? Math.min(s.min_images_part ?? 1, s.min_images) : s.min_images;
    const applyKind = () => {
      const k = currentKind();
      const mp = form.querySelector('[data-min-photos]'); if (mp) mp.textContent = minPhotos();
      form.querySelectorAll('[data-kind]').forEach(n => {
        const on = n.dataset.kind.split(' ').includes(k);
        n.hidden = !on;
        if (n.matches('fieldset')) n.disabled = !on;
        n.querySelectorAll('input,select,textarea').forEach(c => { c.disabled = !on; });
      });
      const h1 = el.querySelector('.cab-head h1'); if (h1 && !existing) h1.textContent = { moto: 'Разместить мотоцикл', car: 'Разместить автомобиль', part: 'Разместить запчасть' }[k];
      const t = form.querySelector('[name="title"]'); if (t) t.placeholder = k === 'part' ? 'Подставится автоматически: название и для какой техники' : 'Подставится автоматически: марка, модель, год';
    };
    form.querySelectorAll('[name="kind"]').forEach(r => r.addEventListener('change', applyKind));
    const fillList = (id, items) => { const dl = form.querySelector('#' + id); if (dl) dl.innerHTML = items.map(x => `<option value="${esc(x)}">`).join(''); };
    const carBrand = form.querySelector('input[name="brand"]'), carModel = form.querySelector('input[name="model_text"][list]');
    const refreshCarModels = () => fillList('dl-car-models', V.modelsOf(V.brandFor(carBrand && carBrand.value) || (carBrand && carBrand.value)));
    if (carBrand) { carBrand.addEventListener('input', refreshCarModels); carBrand.addEventListener('change', () => { const b = V.brandFor(carBrand.value); if (b) carBrand.value = b; refreshCarModels(); }); refreshCarModels(); }
    const fitsVeh = form.querySelector('[name="fits_vehicle"]'), fitsBrand = form.querySelector('[name="fits_brand"]');
    const fitsBrands = () => fillList('dl-fits-brands', fitsVeh.value === 'car' ? V.carBrands : moto.brands.map(b => b.name));
    const fitsModels = () => { const b = fitsBrand.value.trim().toLowerCase(); const list = fitsVeh.value === 'car' ? V.modelsOf(V.brandFor(fitsBrand.value) || fitsBrand.value) : moto.models.filter(m => m.brand.toLowerCase() === b).map(m => m.model); fillList('dl-fits-models', list); };
    if (fitsVeh && fitsBrand) { fitsVeh.addEventListener('change', () => { fitsBrands(); fitsModels(); }); fitsBrand.addEventListener('input', fitsModels); fitsBrands(); fitsModels(); }
    applyKind();
    const photosEl = el.querySelector('#photos');
    const drawPhotos = () => {
      const err = form.querySelector('.cab-error'); if (err) err.textContent = '';
      photosEl.innerHTML = l.photos.map((p, i) => `<figure><img src="${p}" alt="Фото ${i + 1}">${i === 0 ? '<figcaption>обложка</figcaption>' : `<button type="button" data-first="${i}" title="Сделать обложкой">★</button>`}<button type="button" data-del="${i}" aria-label="Удалить фото">×</button></figure>`).join('') + `<span class="cab-muted">${l.photos.length} из ${s.max_images}</span>`;
      photosEl.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { l.photos.splice(Number(b.dataset.del), 1); drawPhotos(); });
      photosEl.querySelectorAll('[data-first]').forEach(b => b.onclick = () => { const [p] = l.photos.splice(Number(b.dataset.first), 1); l.photos.unshift(p); drawPhotos(); });
    };
    drawPhotos();
    // Видео: уже загруженные (с кнопкой «Удалить») и выбранные, которые загрузятся при сохранении
    const pendingVideos = [];
    const videoBox = form.querySelector('#video-box');
    const mbSize = n => (n / 1048576).toFixed(n > 10485760 ? 0 : 1).replace('.', ',') + ' МБ';
    const drawVideos = () => {
      if (!videoBox) return;
      const have = existing ? (D.listings.get(existing.id)?.videos || []) : [];
      videoBox.querySelector('#videos').innerHTML = have.map(v => `<figure class="cab-video"><video src="${v.url}" ${v.poster ? `poster="${v.poster}"` : ''} controls preload="metadata"></video><button type="button" class="cab-link" data-del-video="${v.id}">Удалить видео</button></figure>`).join('')
        + pendingVideos.map((f, i) => `<div class="cab-video-pending"><span>${esc(f.name)} · ${mbSize(f.size)}<small> — загрузится при сохранении</small></span><button type="button" class="cab-link" data-drop-video="${i}">Убрать</button></div>`).join('');
      videoBox.querySelectorAll('[data-del-video]').forEach(b => b.onclick = () => confirmBox('Удалить это видео из объявления?', 'Удалить', async () => { if (await act(() => D.listings.removeVideo(b.dataset.delVideo), 'Видео удалено')) drawVideos(); }));
      videoBox.querySelectorAll('[data-drop-video]').forEach(b => b.onclick = () => { pendingVideos.splice(Number(b.dataset.dropVideo), 1); drawVideos(); });
    };
    if (videoBox) {
      drawVideos();
      const vin = videoBox.querySelector('[name="video"]'), vdrop = videoBox.querySelector('.photo-drop');
      const addVideos = files => {
        for (const f of files) {
          const have = existing ? (D.listings.get(existing.id)?.videos || []).length : 0;
          if (have + pendingVideos.length >= 2) { toast('К объявлению можно добавить не больше 2 видео', true); break; }
          if (!/^video\/(mp4|quicktime|webm)$/.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) { toast('Подходят видео MP4, MOV или WebM', true); continue; }
          if (f.size > 150 * 1048576) { toast('Видео больше 150 МБ — сожмите ролик', true); continue; }
          pendingVideos.push(f);
        }
        drawVideos();
      };
      vin.onchange = () => { addVideos([...vin.files]); vin.value = ''; };
      vdrop.addEventListener('dragover', e => { e.preventDefault(); vdrop.classList.add('over'); });
      vdrop.addEventListener('dragleave', () => vdrop.classList.remove('over'));
      vdrop.addEventListener('drop', e => { e.preventDefault(); vdrop.classList.remove('over'); addVideos([...e.dataTransfer.files]); });
    }
    const brand = form.querySelector('[name="brand"]'), model = form.querySelector('[name="model_id"]');
    window.TK.modelPicker(form.quick_model, { clear: true, onPick: x => { l.brand = x.brand; l.model_id = x.id; } });
    brand.onchange = () => { l.brand = brand.value; l.model_id = null; model.innerHTML = `<option value="">Выберите</option>${modelOpts()}<option value="other">Другая модель…</option>`; form.querySelector('.cab-other-model').hidden = true; };
    model.onchange = () => {
      const m = moto.models.find(x => String(x.id) === model.value);
      form.querySelector('.cab-other-model').hidden = model.value !== 'other';
      if (m) { form.querySelector('[name="engine_cc"]').value = m.engine || ''; { const cs = form.querySelector('[name="category"]'); if (m.category && ![...cs.options].some(o => o.value === m.category)) cs.add(new Option(m.category, m.category)); cs.value = m.category; } }
    };
    const fileInput = form.querySelector('[name="photos"]');
    const addFiles = async files => {
      const room = s.max_images - l.photos.length;
      if (files.length > room) toast(`Можно добавить ещё ${room} фото`, true);
      for (const f of [...files].slice(0, Math.max(0, room))) { try { l.photos.push(await resizeImage(f)); } catch (e) { toast(e.message, true); } }
      drawPhotos();
    };
    fileInput.onchange = () => { addFiles(fileInput.files); fileInput.value = ''; };
    const drop = form.querySelector('.photo-drop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); });
    form.querySelector('[data-demo-photos]').onclick = () => { const need = Math.max(minPhotos() - l.photos.length, 1); l.photos.push(...D.util.demoPhotos(currentKind() === 'part' ? 'Запчасть' : (form.querySelector('input[name="brand"]:not(:disabled)') || brand).value || (currentKind() === 'car' ? 'Автомобиль' : 'Мотоцикл'), '', Math.floor(Math.random() * 360), Math.min(need, s.max_images - l.photos.length), currentKind())); drawPhotos(); };
    const collect = () => {
      const f = new FormData(form);
      const m = moto.models.find(x => String(x.id) === f.get('model_id'));
      const isCar = f.get('kind') === 'car';
      return { id: existing?.id, brand: isCar ? (V.brandFor(f.get('brand')) || String(f.get('brand') || '').trim()) : f.get('brand'), model: m ? m.model : String(f.get('model_text') || '').trim(), model_id: m ? m.id : null, category: String(f.get('category') || '').trim(), year: Number(f.get('year')), mileage_km: f.get('mileage_km') === '' ? null : Number(f.get('mileage_km')), engine_cc: f.get('engine_cc') === '' ? null : Number(f.get('engine_cc')), vin: String(f.get('vin') || '').trim(), color: String(f.get('color') || '').trim(), condition: f.get('condition'), documents: f.get('documents'), stock_status: f.get('stock_status'), in_russia: f.get('stock_status') === 'stock', storage: String(f.get('storage') || '').trim(), customs_cleared: f.get('customs_cleared') === 'true', city: String(f.get('city') || '').trim(), price: Number(f.get('price')), price_negotiable: !!f.get('price_negotiable'), no_rf_mileage: !!f.get('no_rf_mileage'), docs_ok: !!f.get('docs_ok'), track_only: !!f.get('track_only'), title: String(f.get('title') || '').trim(), description: String(f.get('description') || '').trim(), photos: l.photos, as_dealer: !!f.get('as_dealer'),
        kind: String(f.get('kind') || 'moto'), body: f.get('body') || '', fuel: f.get('fuel') || '', transmission: f.get('transmission') || '', drive: f.get('drive') || '', steering: f.get('steering') || '', owners: f.get('owners') || '', hp: f.get('hp') ? Number(f.get('hp')) : null, trim: String(f.get('trim') || '').trim(),
        chassis: String(f.get('chassis') || '').trim(), frame_no: String(f.get('frame_no') || '').trim(), engine_no: String(f.get('engine_no') || '').trim(), part_fb: f.get('part_fb') || '', part_lr: f.get('part_lr') || '', repair: f.get('repair') || '', ship_rf: f.get('ship_rf') === 'on',
        part_name: String(f.get('part_name') || '').trim(), oem_no: String(f.get('oem_no') || '').trim(), part_category: f.get('part_category') || '', part_condition: f.get('part_condition') || '', part_origin: f.get('part_origin') || '', quantity: f.get('quantity') ? Number(f.get('quantity')) : null,
        fits_vehicle: f.get('fits_vehicle') || '', fits_brand: String(f.get('fits_brand') || '').trim(), fits_model: String(f.get('fits_model') || '').trim(), fits_year_from: f.get('fits_year_from') ? Number(f.get('fits_year_from')) : null, fits_year_to: f.get('fits_year_to') ? Number(f.get('fits_year_to')) : null };
    };
    const saveIt = async submit => {
      const btns = [...form.querySelectorAll('button')]; btns.forEach(b => { b.disabled = true; });
      try { const data = await collect(); const bad = window.TK_CHECK && !D.util.isStaff(D.auth.current()) ? window.TK_CHECK.find(data.title, data.description, data.storage, data.color, data.model, data.part_name, data.trim, data.fits_model) : []; if (bad.length) { const er = new Error(window.TK_CHECK.message(bad)); er.userMessage = er.message; throw er; }
        if (submit && !publicConsentGiven(form, 'public_consent')) { const er = new Error(PUBLIC_CONSENT_MISSING); er.userMessage = er.message; throw er; }
        if (forSeller) { await D.staffSellers.saveListing(forSeller.id, data, { publish: submit }); editingId = null; sellerTarget = null; toast(submit ? 'Опубликовано без контактов продавца — покупатели пишут через сайт' : 'Черновик за продавца сохранён'); location.hash = '#sellers-admin'; return; }
        const saved = await D.listings.save(data, { submit, publicConsent: submit && needPublicConsent() });
        if (pendingVideos.length && saved && saved.id) {
          const st = form.querySelector('.cab-video-status');
          for (const [i, f] of pendingVideos.entries()) {
            try { await D.listings.addVideo(saved.id, f, pct => { if (st) st.textContent = `Загружаем видео ${i + 1} из ${pendingVideos.length}: ${pct}%`; }); }
            catch (ve) { toast('Объявление сохранено, но видео «' + f.name + '» не загрузилось: ' + (ve.userMessage || ve.message), true); }
          }
          if (st) st.textContent = '';
        } editingId = null; toast(submit ? 'Отправлено на модерацию' : 'Черновик сохранён'); location.hash = '#listings'; if (location.hash === '#listings') render(); return saved; }
      catch (e) { form.querySelector('.cab-error').textContent = e.userMessage || e.message; form.querySelector('.cab-error').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      finally { btns.forEach(b => { if (b.isConnected) b.disabled = false; }); }
    };
    form.onsubmit = e => { e.preventDefault(); saveIt(true); };
    form.querySelector('[data-draft]').onclick = () => saveIt(false);
  };

  // ---- избранное
  VIEWS.favorites = (el) => {
    const list = D.favorites.list();
    const models = (window.TK.storage.getJSON('tk-market-favorites', []) || []).map(id => moto.models.find(m => m.id === id)).filter(Boolean);
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Избранное</p><h1>Избранное</h1></div>
      <h2 class="cab-sub">Объявления</h2>
      <div class="cab-list">${list.length ? list.map(l => listingRow(l, `<button type="button" data-open="${l.id}">Открыть</button><button type="button" data-unfav="${l.id}">Убрать</button>`)).join('') : '<div class="cab-empty">Добавляйте объявления в избранное на витрине — кнопка ♥.</div>'}</div>
      <h2 class="cab-sub">Модели из справочника</h2>
      ${models.length ? `<div class="cab-tags">${models.map(m => `<span>${esc(m.brand)} ${esc(m.model)}</span>`).join('')}</div>` : '<div class="cab-empty">Нет сохранённых моделей.</div>'}`;
    el.querySelectorAll('[data-unfav]').forEach(b => b.onclick = async () => { await act(() => D.favorites.toggle(b.dataset.unfav), 'Убрано из избранного'); render(); });
    el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { location.href = TK.url('market/item/') + '?id=' + encodeURIComponent(b.dataset.open); });
  };

  // ---- сообщения
  VIEWS.messages = (el, u) => {
    const list = D.messages.conversations();
    if (openConversation && !list.some(c => c.id === openConversation)) openConversation = null;
    const startId = window.TK.storage.get('tk-open-conversation');
    if (startId) { openConversation = startId; window.TK.storage.remove('tk-open-conversation'); }
    const current = list.find(c => c.id === openConversation) || null;
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Сообщения</p><h1>Сообщения</h1></div>
      <div class="cab-chat ${current ? 'has-thread' : ''}"><div class="cab-threads">${list.length ? list.map(c => `<button type="button" data-conv="${c.id}" class="${c.id === openConversation ? 'active' : ''}"><b>${esc(c.other?.display_name || 'Пользователь')}</b><small>${esc(c.listing?.title || 'Объявление удалено')}</small><span>${esc(c.last?.body || 'Нет сообщений')}</span>${c.unread ? `<i>${c.unread}</i>` : ''}</button>`).join('') : '<div class="cab-empty">Диалогов пока нет. Напишите продавцу со страницы объявления.</div>'}</div>
      <div class="cab-thread">${current ? threadHtml(current, u) : '<div class="cab-empty">Выберите диалог.</div>'}</div></div>`;
    el.querySelectorAll('[data-conv]').forEach(b => b.onclick = () => { openConversation = b.dataset.conv; render(); });
    const form = el.querySelector('#msg-form');
    if (form) {
      const box = el.querySelector('.cab-msgs'); box.scrollTop = box.scrollHeight;
      form.onsubmit = async e => { e.preventDefault(); const t = form.querySelector('textarea'); if (await act(() => D.messages.send(current.id, t.value))) render(); };
      form.querySelector('textarea').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
      el.querySelector('[data-back-threads]').onclick = () => { openConversation = null; render(); };
    }
  };
  function threadHtml(c, u) {
    const msgs = D.messages.thread(c.id);
    return `<div class="cab-thread-head"><button type="button" class="cab-link" data-back-threads>Диалоги</button><b>${esc(c.other?.display_name || '')}</b>${c.listing ? `<a href="${TK.url('market/')}#listing-${c.listing.id}">${esc(c.listing.title)} · ${rub(c.listing.price)}</a>` : ''}</div>
      <div class="cab-msgs">${msgs.map(m => `<div class="cab-msg ${m.sender_user_id === u.id ? 'mine' : ''}"><p>${esc(m.body)}</p><small>${dateTime(m.created_at)}${m.sender_user_id === u.id ? (m.read_at ? ' · прочитано' : ' · отправлено') : ''}</small></div>`).join('') || '<div class="cab-empty">Начните переписку.</div>'}</div>
      <form id="msg-form" class="cab-msg-form"><textarea required maxlength="5000" placeholder="Сообщение… (Ctrl+Enter — отправить)"></textarea><button class="button primary" type="submit">Отправить</button></form>
      ${dev('В прототипе собеседник не ответит сам. Чтобы ответить от его имени, переключите демо-профиль в меню слева.')}`;
  }

  // ---- заявки на подбор (пользователь)
  VIEWS.imports = (el) => {
    const list = D.imports.mine();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Подбор в Японии</p><h1>Заявки на подбор</h1></div>
      <div class="cab-card"><p>Не нашли нужную модель? Опишите задачу — подберём мотоцикл на аукционах и в салонах Японии.</p>
      <form class="market-form" id="imp-form"><label>Что ищете<textarea name="request_text" required maxlength="5000" placeholder="Модель, годы, пробег, бюджет, особые требования"></textarea></label>
      <div class="form-row"><label>Количество<input name="quantity" type="number" min="1" value="1"></label><label>Бюджет до, ₽<input name="budget_to" type="number" min="0"></label></div>
      <button class="button primary" type="submit">Отправить заявку</button></form></div>
      <h2 class="cab-sub">Мои заявки</h2>
      <div class="cab-table">${list.length ? list.map(r => `<div class="cab-tr"><div><b>${esc(r.request_text)}</b><small>${date(r.created_at)} · ${r.quantity} шт.${r.budget_to ? ' · до ' + rub(r.budget_to) : ''}</small></div><span class="cab-chip">${esc(D.imports.STATUS[r.status])}</span>${['new', 'in_progress'].includes(r.status) ? `<button type="button" class="cab-link" data-cancel="${r.id}">Отменить</button>` : ''}${(inv => inv && !inv.used_at ? `<a class="cab-link" href="${TK.url('about/#reviews')}#invite-${esc(inv.token)}">Оставить отзыв о покупке</a>` : inv ? '<span class="cab-chip">Отзыв оставлен</span>' : '')(D.inbox.inviteForImport(r.id))}</div>`).join('') : '<div class="cab-empty">Заявок пока нет.</div>'}</div>`;
    el.querySelector('#imp-form').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); if (await act(() => D.imports.create(f), 'Заявка отправлена — менеджер свяжется с вами')) render(); };
    el.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => confirmBox('Отменить заявку?', 'Отменить заявку', async () => { await act(() => D.imports.cancel(b.dataset.cancel), 'Заявка отменена'); render(); }));
  };

  // ---- мотосалон
  VIEWS.dealer = (el) => {
    const d = D.dealer.mine();
    const owner = true; // все представители салона равны в правах
    const docs = D.dealer.documents();
    const field = (name, label, attrs = '') => `<label>${label}<input name="${name}" value="${esc(d[name] || '')}" ${owner ? '' : 'readonly'} ${attrs}></label>`;
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Мотосалон</p><h1>${esc(d.public_name || 'Карточка салона')}</h1><span class="cab-chip s-dealer-${d.verification_status}">${esc(DEALER_STATUS[d.verification_status])}</span></div>
      ${d.verification_note ? `<div class="cab-card warn"><p>${esc(d.verification_note)}</p></div>` : ''}
      ${d.verification_status !== 'verified' ? '<div class="cab-card"><p>Чтобы объявления салона появились на витрине, заполните реквизиты и отправьте салон на проверку. Модератор сверит ИНН и документы.</p></div>' : ''}
      <form class="market-form cab-form" id="dealer-form">
        <fieldset><legend>Реквизиты</legend>
        <div class="form-row">${field('legal_name', 'Юридическое название', 'maxlength="200" placeholder="ООО «…» или ИП …"')}${field('inn', 'ИНН', 'inputmode="numeric" maxlength="12" placeholder="10 или 12 цифр"')}</div></fieldset>
        <fieldset><legend>На витрине</legend>
        <div class="form-row">${field('public_name', 'Название на витрине', 'maxlength="120"')}${field('city', 'Город', 'maxlength="80"')}</div>
        <div class="form-row">${field('address', 'Адрес', 'maxlength="200"')}${field('working_hours', 'Часы работы', 'maxlength="100" placeholder="Пн–Пт 10:00–19:00"')}</div>
        <div class="form-row three">${field('phone', 'Телефон', 'placeholder="+7…"')}${field('email', 'Почта', 'type="email"')}${field('website', 'Сайт', 'placeholder="https://…"')}</div>
        <div class="cab-logo"><span data-logo-view>${d.logo ? `<img src="${esc(d.logo)}" alt="Логотип салона" width="80" height="80">` : '<span class="cab-muted">Логотип не загружен</span>'}</span>
          <label class="cab-link">${d.logo ? 'Заменить логотип' : '+ Добавить логотип'}<input type="file" name="logo" accept="image/jpeg,image/png,image/webp" hidden></label>${d.logo ? '<button class="cab-link danger" type="button" data-logo-remove>Убрать</button>' : ''}</div>
        <label>О салоне<textarea name="description" maxlength="2000" ${owner ? '' : 'readonly'}>${esc(d.description || '')}</textarea></label></fieldset>
        <fieldset><legend>Документы для проверки</legend>
        <p class="cab-muted">Выписка из ЕГРЮЛ/ЕГРИП или иной документ, подтверждающий компанию. Видят только модераторы.</p>
        <div class="cab-tags">${docs.map(x => `<span>📄 ${esc(x.name)}</span>`).join('') || '<span class="cab-muted">Документы не загружены</span>'}</div>
        ${owner ? '<label class="cab-link">+ Добавить документ<input type="file" name="doc" accept=".pdf,image/*" hidden></label>' : ''}
        ${dev('В прототипе сохраняется только имя файла, сам файл никуда не загружается.')}</fieldset>
        <p class="cab-error" role="alert"></p>
        ${owner ? `<div class="cab-actions"><button class="button ghost" type="submit">Сохранить</button>${['draft', 'rejected'].includes(d.verification_status) ? '<button class="button primary" type="button" data-verify>Отправить на проверку</button>' : ''}</div>` : '<p class="cab-muted">Изменять карточку может представитель салона.</p>'}
      </form>`;
    if (!owner) return;
    const form = el.querySelector('#dealer-form');
    const collect = () => { const f = Object.fromEntries(new FormData(form)); delete f.doc; delete f.logo; f.inn = String(f.inn || '').replace(/\D/g, ''); return f; };
    form.onsubmit = async e => { e.preventDefault(); try { await D.dealer.update(collect()); toast('Сохранено'); render(); } catch (err) { form.querySelector('.cab-error').textContent = err.userMessage || err.message; } };
    const doc = form.querySelector('[name="doc"]'); doc.onchange = async () => { for (const f of [...doc.files]) await act(() => D.dealer.addDocument(f.name)); toast('Документ добавлен'); render(); };
    const logo = form.querySelector('[name="logo"]');
    logo.onchange = async () => { if (!logo.files[0]) return; try { await D.dealer.update({ ...collect(), logo: await resizeImage(logo.files[0], 400) }); toast('Логотип сохранён'); render(); } catch (err) { form.querySelector('.cab-error').textContent = err.userMessage || err.message; } };
    const noLogo = form.querySelector('[data-logo-remove]');
    if (noLogo) noLogo.onclick = async () => { if (await act(() => D.dealer.update({ ...collect(), logo: '' }), 'Логотип убран')) render(); };
    const v = form.querySelector('[data-verify]');
    if (v) v.onclick = async () => { try { await D.dealer.update(collect()); await D.dealer.submit(); toast('Салон отправлен на проверку'); render(); } catch (err) { form.querySelector('.cab-error').textContent = err.userMessage || err.message; } };
  };

  VIEWS.team = (el, u) => {
    const t = D.dealer.team();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Представители</p><h1>Представители салона</h1></div>
      <p class="cab-muted">Все представители равны в правах: размещают и редактируют объявления салона, загружают файлы, отвечают покупателям, меняют карточку салона и приглашают коллег.</p>
      <div class="cab-table">${t.members.map(m => `<div class="cab-tr"><div><b>${esc(m.user?.display_name)}${m.user_id === u.id ? ' (вы)' : ''}</b><small>${esc(phoneFmt(m.user?.phone) || m.user?.email || '')}</small></div><span class="cab-chip">Представитель</span>${m.user_id !== u.id ? `<button type="button" class="cab-link danger" data-remove="${m.user_id}">Исключить</button>` : ''}</div>`).join('')}
      ${t.invites.map(i => `<div class="cab-tr muted"><div><b>${esc(i.contact.startsWith('+') ? phoneFmt(i.contact) : i.contact)}</b><small>Приглашение отправлено ${date(i.created_at)}</small></div><span class="cab-chip">Ждёт входа</span><button type="button" class="cab-link" data-revoke="${i.id}">Отозвать</button></div>`).join('')}</div>
      <div class="cab-card"><h3>Пригласить представителя</h3>
      <form class="market-form" id="invite-form"><div class="form-row"><label>Способ<select name="kind"><option value="phone">Телефон</option><option value="email">Почта</option></select></label><label>Телефон или почта<input name="value" required placeholder="+7 900 000 00 00"></label></div><button class="button primary" type="submit">Пригласить</button></form>
      ${dev('В готовом сайте приглашение уйдёт по SMS/почте. В прототипе: зарегистрируйтесь с этим контактом — представитель добавится при входе.')}</div>`;
    el.querySelector('#invite-form').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (await act(() => D.dealer.invite(f.get('kind'), f.get('value')), 'Приглашение отправлено')) render(); };
    el.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => confirmBox('Исключить представителя из салона?', 'Исключить', async () => { await act(() => D.dealer.removeMember(b.dataset.remove), 'Представитель исключён'); render(); }));
    el.querySelectorAll('[data-revoke]').forEach(b => b.onclick = async () => { await act(() => D.dealer.revokeInvite(b.dataset.revoke)); render(); });
  };

  // ---- модерация
  const REJECT_REASONS = ['Мало или плохие фотографии', 'Цена не соответствует действительности', 'Нет описания состояния', 'Контакты в тексте или на фото', 'Запрещённый или не тот товар', 'Дубликат объявления'];
  VIEWS.moderation = (el) => {
    const q = D.staff.queue();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Модерация</p><h1>Очередь объявлений <i class="cab-count">${q.length}</i></h1></div>
      <div class="cab-list">${q.length ? q.map(l => `<article class="cab-mod" data-id="${l.id}">
        <div class="cab-gallery">${(l.photos || []).slice(0, 6).map(p => `<img src="${p}" alt="">`).join('') || '<span class="cab-muted">Нет фото</span>'}${(l.videos || []).map(v => `<video src="${v.url}" ${v.poster ? `poster="${v.poster}"` : ''} controls preload="none" class="cab-mod-video"></video>`).join('')}</div>
        <div><h3>${esc(l.title)}</h3><p><b>№ ${esc(l.public_no || '')}</b>${l.vin ? ' · VIN / рама: ' + esc(l.vin) : ' · <span class="cab-muted">номер рамы не указан</span>'}</p><p>${esc(l.brand)} ${esc(l.model)} · ${esc(l.year)} · ${l.mileage_km != null ? esc(l.mileage_km) + ' км · ' : ''}${esc(l.engine_cc || '—')} см³ · ${esc(DOCS[l.documents] || '')} · ${l.in_russia ? 'в России' : 'в Японии'} · ${esc(l.city)}</p>
        <p><b>${rub(l.price)}</b>${l.price_negotiable ? ' · торг' : ''} · продавец: ${esc(D.util.sellerLabel(l))} · фото: ${(l.photos || []).length}</p>
        <p class="cab-desc">${esc(l.description)}</p>
        <div class="cab-actions"><button class="button primary" type="button" data-approve>Опубликовать</button><select data-reason><option value="">Причина отклонения…</option>${REJECT_REASONS.map(r => `<option>${r}</option>`).join('')}</select><input data-note placeholder="Комментарий продавцу"><button class="button ghost" type="button" data-reject>Отклонить</button></div></div></article>`).join('') : '<div class="cab-empty">Очередь пуста.</div>'}</div>`;
    // Подсказки модератору (сервер): дубль VIN, те же фото у другого продавца, подозрительно низкая цена
    if (q.length && D.staff.listingFlags) Promise.resolve(D.staff.listingFlags(q.map(l => l.id))).then(f => {
      el.querySelectorAll('.cab-mod').forEach(card => { const list = (f || {})[card.dataset.id] || [];
        if (list.length && !card.querySelector('.cab-flags')) card.querySelector('h3').insertAdjacentHTML('afterend', `<div class="cab-flags" role="note"><b>Проверьте перед публикацией:</b><ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`); });
    }).catch(() => {});
    el.querySelectorAll('.cab-mod').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-approve]').onclick = async () => { await act(() => D.staff.approve(id), 'Опубликовано'); render(); };
      card.querySelector('[data-reject]').onclick = async () => { const r = card.querySelector('[data-reason]').value; const n = card.querySelector('[data-note]').value.trim(); if (await act(() => D.staff.reject(id, [r, n].filter(Boolean).join('. ')), 'Отклонено')) render(); };
    });
  };
  VIEWS.reports = (el) => {
    const list = D.staff.reports();
    const open = list.filter(r => ['open', 'in_review'].includes(r.status));
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Жалобы</p><h1>Жалобы <i class="cab-count">${open.length}</i></h1></div>
      <div class="cab-table">${list.length ? list.map(r => `<div class="cab-tr ${r.status === 'open' ? '' : 'muted'}" data-id="${r.id}"><div><b>${esc(D.reports.REASONS[r.reason])}: ${esc(r.listing?.title || 'объявление удалено')}</b><small>${date(r.created_at)} · от ${esc(r.reporter?.display_name || '—')}${r.comment ? ' · «' + esc(r.comment) + '»' : ''}${r.resolution_note ? ' · решение: ' + esc(r.resolution_note) : ''}</small></div>
        ${r.status === 'open' ? `<input data-note placeholder="Комментарий"><button type="button" class="cab-link" data-open-l="${r.listing_id}">Открыть</button><button type="button" class="cab-link danger" data-hide>Снять объявление</button><button type="button" class="cab-link" data-reject>Отклонить жалобу</button>` : `<span class="cab-chip">${r.status === 'resolved' ? 'Объявление снято' : 'Отклонена'}</span>`}</div>`).join('') : '<div class="cab-empty">Жалоб нет.</div>'}</div>`;
    el.querySelectorAll('.cab-tr[data-id]').forEach(row => {
      const note = () => row.querySelector('[data-note]')?.value || '';
      row.querySelector('[data-hide]')?.addEventListener('click', async () => { await act(() => D.staff.resolveReport(row.dataset.id, 'hide', note()), 'Объявление снято'); render(); });
      row.querySelector('[data-reject]')?.addEventListener('click', async () => { await act(() => D.staff.resolveReport(row.dataset.id, 'reject', note()), 'Жалоба отклонена'); render(); });
      row.querySelector('[data-open-l]')?.addEventListener('click', e => { location.href = TK.url('market/item/') + '?id=' + encodeURIComponent(e.target.dataset.openL); });
    });
  };
  VIEWS['dealers-check'] = (el) => {
    const list = D.staff.dealers();
    const order = { pending: 0, draft: 1, rejected: 2, verified: 3 };
    list.sort((a, b) => order[a.verification_status] - order[b.verification_status]);
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Проверка салонов</p><h1>Мотосалоны</h1></div>
      <div class="cab-table">${list.map(d => `<div class="cab-tr ${d.verification_status === 'pending' ? '' : 'muted'}" data-id="${d.id}"><div><b>${esc(d.public_name || 'Без названия')} · ${esc(d.legal_name || '—')}</b><small>ИНН ${esc(d.inn || '—')} ${d.inn ? (D.util.innValid(d.inn) ? '✓ контрольные цифры верны' : '✗ ИНН с ошибкой') : ''} · ${esc(d.city || '—')} · владелец: ${esc(d.owner?.display_name || '—')} · документов: ${d.documents.length}</small></div>
        <span class="cab-chip s-dealer-${d.verification_status}">${esc(DEALER_STATUS[d.verification_status])}</span>
        ${d.verification_status === 'pending' ? `<input data-note placeholder="Причина, если отказ"><button type="button" class="cab-link" data-ok>Подтвердить</button><button type="button" class="cab-link danger" data-no>Отказать</button>` : ''}</div>`).join('')}</div>
      ${dev('В готовом сайте модератор сверит ИНН с ЕГРЮЛ (ФНС) и просмотрит загруженные документы.')}`;
    el.querySelectorAll('.cab-tr[data-id]').forEach(row => {
      row.querySelector('[data-ok]')?.addEventListener('click', async () => { await act(() => D.staff.verifyDealer(row.dataset.id, true), 'Салон подтверждён'); render(); });
      row.querySelector('[data-no]')?.addEventListener('click', async () => { if (await act(() => D.staff.verifyDealer(row.dataset.id, false, row.querySelector('[data-note]').value), 'Отказано')) render(); });
    });
  };
  VIEWS['imports-admin'] = (el) => {
    const list = D.staff.imports();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Импорт из Японии</p><h1>Заявки на подбор</h1></div>
      <p class="cab-muted">Заявки приходят из форм сайта (без регистрации): «Обсудить заказ» на главной, «Заказать мотоцикл», «Хочу этот лот» на аукционах, запрос запчастей — и из кабинетов пользователей. Новые — сверху; меняйте статус по ходу работы — клиент видит его в своём кабинете.</p>
      <div class="cab-table">${list.length ? list.map(r => `<div class="cab-tr ${r.status === 'new' ? 'new' : ''}" data-id="${r.id}"><div><b>${esc(r.request_text)}</b><small><span class="cab-chip">${({ site_form: 'Форма на главной', order_form: 'Заказать мотоцикл', auction_lot: 'Лот с аукциона', parts_form: 'Запчасти', calculator: 'Калькулятор', cabinet: 'Кабинет' })[r.source] || 'Сайт'}</span>${r.calculation ? `<span class="cab-chip" title="${esc(calcLine(r.calculation))}">расчёт ≈ ${calcTotal(r.calculation)}</span>` : ''}${r.kind === 'parts' ? '<span class="cab-chip">запчасти</span>' : ''} ${date(r.created_at)} · ${esc(r.user?.display_name || 'Гость')} · ${contactHtml('request', r.id, r.contact)} · ${r.client_kind === 'business' ? 'бизнес' : 'частный'} · ${r.quantity} шт.${r.budget_to ? ' · до ' + rub(r.budget_to) : ''}${r.year_from ? ' · от ' + r.year_from + ' г.' : ''}${r.lot ? ' · лот ' + esc(r.lot) : ''}${r.oem ? ' · OEM: ' + esc(r.oem) : ''}${r.frame ? ' · рама ' + esc(r.frame) : ''}${r.name ? ' · ' + esc(r.name) : ''}</small></div>
        <select data-status>${Object.entries(D.imports.STATUS).map(([k, t]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${t}</option>`).join('')}</select><input data-note value="${esc(r.internal_note || '')}" placeholder="Внутренняя заметка"><button type="button" class="cab-link" data-save>Сохранить</button>${r.deal ? `<button type="button" class="cab-link" data-goto-deal="${r.deal.id}">Сделка</button>` : `<button type="button" class="cab-link" data-make-deal="${r.id}">Открыть сделку</button>`}${(inv => inv ? `<div class="cab-invite"><span>Ссылка на отзыв ${inv.used_at ? '— <b>отзыв получен</b>' : inv.sent_at ? '— отправлена клиенту' : '— отправьте клиенту после передачи мотоцикла'}</span><input readonly value="${esc(inviteUrl(inv))}"><button type="button" class="cab-link" data-copy-invite="${esc(inv.token)}">Скопировать</button></div>` : '')(D.staff.inviteFor(r.id))}</div>`).join('') : '<div class="cab-empty">Заявок нет.</div>'}</div>
      ${dev('Когда заявка переходит в статус «Сделка», создаётся персональная ссылка на отзыв. В готовом сайте её можно отправить клиенту на почту или в Telegram одной кнопкой; отзыв по ней публикуется с отметкой «Покупка подтверждена».')}`;
    el.querySelectorAll('.cab-tr[data-id]').forEach(row => row.querySelector('[data-save]').onclick = async () => { const st = row.querySelector('[data-status]').value; await act(() => D.staff.updateImport(row.dataset.id, st, row.querySelector('[data-note]').value), st === 'won' ? 'Сохранено. Создана ссылка на отзыв о покупке' : 'Сохранено'); render(); });
    el.querySelectorAll('[data-make-deal]').forEach(b => b.onclick = async () => { const d = await act(() => D.deals.createFromRequest(b.dataset.makeDeal), 'Сделка открыта'); if (d && d.id) { dealToOpen = d.id; location.hash = '#deals'; } });
    el.querySelectorAll('[data-goto-deal]').forEach(b => b.onclick = () => { dealToOpen = b.dataset.gotoDeal; location.hash = '#deals'; });
    el.querySelectorAll('[data-copy-invite]').forEach(b => b.onclick = () => { const inp = b.previousElementSibling; navigator.clipboard?.writeText(inp.value).catch(() => {}); inp.select(); act(() => D.staff.markInviteSent(b.dataset.copyInvite)); toast('Ссылка скопирована'); });
  };

  // ---- расчёты калькулятора
  const calcTotal = c => rub(Math.round((c && c.result && c.result.total) || 0));
  const calcLine = c => { const i = (c && c.input) || {}; return `${[i.model, i.electric ? 'электро' : (i.cc ? i.cc + ' см³' : ''), i.hp ? i.hp + ' л.с.' : '', 'лот ' + (Number(i.price_jpy) || 0).toLocaleString('ru-RU') + ' ¥'].filter(Boolean).join(' · ')}${c.rate_jpy_rub ? ` · курс ${Number(c.rate_jpy_rub).toFixed(4)}${c.rate_date ? ' на ' + date(c.rate_date) : ''}` : ''}`; };
  const calcUrl = c => { const i = c.input || {}; const p = new URLSearchParams(); if (i.model_id) p.set('model', i.model_id); if (i.price_jpy) p.set('price', i.price_jpy); if (i.cc != null) p.set('cc', i.cc); if (i.hp != null) p.set('hp', i.hp); if (i.date) p.set('date', i.date); return TK.url('calculator/') + '?' + p.toString(); };
  VIEWS.calculations = (el) => {
    const list = D.calc.mine();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Калькулятор</p><h1>Мои расчёты</h1></div>
      <p class="cab-muted">Расчёты, сохранённые в калькуляторе. Расчёт, приложенный к заявке, видит менеджер: по нему он сверяет параметры и курс, на который вы ориентировались.</p>
      <div class="cab-table">${list.length ? list.map(c => `<div class="cab-tr" data-id="${c.id}"><div><b>${esc(c.title || 'Расчёт')} — ≈ ${calcTotal(c)}</b><small>${dateTime(c.created_at)} · ${esc(calcLine(c))}${c.request_id ? ' <span class="cab-chip">приложен к заявке</span>' : ''}</small></div>
        <span class="cab-row-actions"><a class="cab-link" href="${calcUrl(c)}">Пересчитать</a>${c.request_id ? '' : `<button type="button" class="cab-link" data-del="${c.id}">Удалить</button>`}</span></div>`).join('') : `<div class="cab-empty">Сохранённых расчётов нет. <a class="cab-link-inline" href="${TK.url('calculator/')}">Открыть калькулятор</a></div>`}</div>`;
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await act(() => D.calc.remove(b.dataset.del), 'Расчёт удалён'); VIEWS.calculations(el); });
  };

  // ---- сделки: сотрудник ведёт по этапам, клиент видит, где сейчас его техника
  let dealToOpen = null;
  const STAGE_ORDER = ['request', 'selection', 'purchase', 'shipping', 'customs', 'delivery', 'handover'];
  const dealTitle = d => ([d.brand_text, d.model_text].filter(Boolean).join(' ') + (d.year ? ', ' + d.year : '')) || 'Модель уточняется';
  const stageBar = d => { const at = STAGE_ORDER.indexOf(d.stage); return `<ol class="deal-stages">${STAGE_ORDER.map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><span>${esc(D.deals.STAGES[s])}</span></li>`).join('')}</ol>`; };
  const eventLine = e => `<li><time>${dateTime(e.created_at)}</time><span>${e.kind === 'stage' ? `<b>${esc(D.deals.STAGES[e.stage] || '')}</b>${e.text ? ' — ' + esc(e.text) : ''}` : `<i>${{ note: 'Заметка', document: 'Документ', contact: 'Связь', money: 'Суммы' }[e.kind] || ''}:</i> ${esc(e.text || '')}`}</span></li>`;
  function dealDetail(d) {
    const f = (k, label, type = 'text', extra = '') => `<label>${label}<input name="${k}" type="${type}" value="${esc(d[k] ?? '')}" ${extra}></label>`;
    return `<div class="cab-card deal-detail">
      ${d.stage === 'cancelled' ? '<p><span class="cab-chip">Сделка не состоялась</span></p>' : stageBar(d)}
      <div class="deal-grid">
        <form class="market-form cab-form" data-deal-form>
          <p class="deal-label">Техника и договор</p>
          <div class="form-row">${f('brand_text', 'Марка')}${f('model_text', 'Модель')}</div>
          <div class="form-row">${f('year', 'Год', 'number', 'min="1900" max="2100"')}${f('vin_or_frame', 'Номер рамы')}</div>
          <div class="form-row">${f('city', 'Город выдачи')}${f('contract_no', 'Номер договора')}</div>
          <div class="form-row">${f('contract_date', 'Дата договора', 'date')}${f('rate_jpy_rub', 'Курс ¥ → ₽', 'number', 'step="0.0001" min="0"')}</div>
          <p class="deal-label">Суммы сделки <small>— видят только сотрудники, кроме итога</small></p>
          <div class="form-row">${f('purchase_jpy', 'Цена покупки, ¥', 'number', 'min="0"')}${f('expenses_rub', 'Расходы, ₽', 'number', 'min="0"')}</div>
          <div class="form-row">${f('total_rub', 'Итог для клиента, ₽', 'number', 'min="0"')}<label>Заметка<input name="note" value="${esc(d.note || '')}"></label></div>
          <div class="cab-actions"><button class="button primary" type="submit">Сохранить карточку</button></div>
        </form>
        <div class="deal-side">
          <p class="deal-label">Этап</p>
          <div class="deal-inline"><select data-stage>${Object.entries(D.deals.STAGES).map(([k, s]) => `<option value="${k}" ${k === d.stage ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select><input data-stage-text placeholder="Комментарий для клиента"><button type="button" class="cab-link" data-set-stage>Отметить</button></div>
          <p class="deal-label">Документы</p>
          <div class="deal-inline"><select data-doc-kind>${Object.entries(D.archive ? D.archive.KINDS : D.deals.DOCS).filter(([k]) => k !== 'correspondence').map(([k, s]) => `<option value="${k}">${esc(s)}</option>`).join('')}</select>${D.archive ? '<input data-doc-file type="file" accept="application/pdf,image/*,video/mp4,video/quicktime,video/webm,.docx,.xlsx,.doc,.xls">' : '<input data-doc-name placeholder="Название или имя файла">'}<button type="button" class="cab-link" data-add-doc>${D.archive ? 'Загрузить в архив клиента' : 'Добавить'}</button></div><p class="cab-video-status" data-doc-status role="status"></p>
          ${d.documents.length ? `<ul class="deal-docs">${d.documents.map(x => `<li><b>${esc((D.archive && D.archive.KINDS[x.kind]) || D.deals.DOCS[x.kind] || x.kind)}</b> ${x.archive_file_id && D.archive ? `<a href="${D.archive.url(x.archive_file_id)}">${esc(x.name)}</a>` : esc(x.name)} <small>${dateTime(x.created_at)}</small></li>`).join('')}</ul>` : '<p class="cab-muted">Документов пока нет.</p>'}
          <p class="deal-label">Заметка</p>
          <div class="deal-inline"><input data-note-text placeholder="Созвон, сроки, пожелания клиента"><button type="button" class="cab-link" data-add-note>Записать</button></div>
          ${d.calculation ? `<p class="cab-muted">Расчёт клиента: ≈ ${calcTotal(d.calculation)} · ${esc(calcLine(d.calculation))}</p>` : ''}
          <p class="deal-label">История</p>
          <ul class="deal-events">${d.events.map(eventLine).join('') || '<li><span>Записей пока нет.</span></li>'}</ul>
        </div>
      </div>
      ${dev('Файлы документов на сервере будут храниться в закрытом хранилище и открываться только сотрудникам и клиенту сделки. Сейчас записывается карточка документа.')}
    </div>`;
  }
  VIEWS.deals = (el, u) => {
    if (!D.util.isStaff(u)) {
      const list = D.deals.mine();
      el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Покупка</p><h1>Мои сделки</h1></div>
        <p class="cab-muted">Этапы покупки и доставки вашей техники. Менеджер отмечает каждый шаг — здесь видно, где мотоцикл сейчас.</p>
        ${list.length ? list.map(d => `<div class="cab-card deal-card"><h2>${esc(dealTitle(d))}</h2>${d.stage === 'cancelled' ? '<p><span class="cab-chip">Сделка не состоялась</span></p>' : stageBar(d)}
          <dl class="deal-facts">${d.city ? `<div><dt>Город выдачи</dt><dd>${esc(d.city)}</dd></div>` : ''}${d.contract_no ? `<div><dt>Договор</dt><dd>№ ${esc(d.contract_no)}${d.contract_date ? ' от ' + date(d.contract_date) : ''}</dd></div>` : ''}${d.total_rub ? `<div><dt>Итог</dt><dd>${rub(d.total_rub)}</dd></div>` : ''}${d.manager ? `<div><dt>Менеджер</dt><dd>${esc(d.manager.display_name)}</dd></div>` : ''}</dl>
          <ul class="deal-events">${d.events.map(eventLine).join('')}</ul></div>`).join('') : '<div class="cab-empty">Сделок пока нет. Сделка появляется, когда по вашей заявке начинается покупка.</div>'}`;
      return;
    }
    if (dealToOpen) { el.dataset.open = dealToOpen; el.dataset.filter = 'all'; dealToOpen = null; }
    const list = D.deals.list();
    const filter = el.dataset.filter || 'open', open = el.dataset.open || '';
    const pass = (d, k) => k === 'all' ? true : k === 'closed' ? !!d.closed_at : !d.closed_at;
    const shown = list.filter(d => pass(d, filter));
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Импорт из Японии</p><h1>Сделки</h1></div>
      <p class="cab-muted">Сделка открывается из заявки — кнопкой «Открыть сделку» в разделе «Заявки» — и ведётся по этапам до передачи техники. Клиент видит этапы, комментарии к ним, город и итог; цену покупки, расходы и заметки — только сотрудники.</p>
      <div class="cab-tabs">${[['open', 'В работе'], ['closed', 'Закрытые'], ['all', 'Все']].map(([k, s]) => `<button type="button" data-filter="${k}" class="${k === filter ? 'active' : ''}">${s} <i>${list.filter(d => pass(d, k)).length}</i></button>`).join('')}</div>
      <div class="cab-table">${shown.length ? shown.map(d => `<div class="cab-tr ${d.id === open ? 'open' : ''}" data-id="${d.id}"><div><b>${esc(dealTitle(d))}</b><small><span class="cab-chip">${esc(D.deals.STAGES[d.stage])}</span> ${esc((d.client && d.client.display_name) || (d.request && d.request.name) || 'Гость')}${d.request && d.request.contact ? ' · ' + contactHtml('request', d.request.id, d.request.contact) : ''} · обновлена ${dateTime(d.updated_at)}${d.calculation ? ' · расчёт ≈ ' + calcTotal(d.calculation) : ''}</small></div><button type="button" class="cab-link" data-open="${d.id}">${d.id === open ? 'Свернуть' : 'Открыть'}</button></div>${d.id === open ? dealDetail(d) : ''}`).join('') : '<div class="cab-empty">Сделок нет.</div>'}</div>`;
    const again = () => VIEWS.deals(el, u);
    el.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { el.dataset.filter = b.dataset.filter; again(); });
    el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { el.dataset.open = el.dataset.open === b.dataset.open ? '' : b.dataset.open; again(); });
    const box = el.querySelector('.deal-detail'); if (!box) return;
    const id = open;
    box.querySelector('[data-deal-form]').onsubmit = async e => { e.preventDefault(); if (await act(() => D.deals.update(id, Object.fromEntries(new FormData(e.target))), 'Карточка сохранена')) again(); };
    box.querySelector('[data-set-stage]').onclick = async () => { if (await act(() => D.deals.setStage(id, box.querySelector('[data-stage]').value, box.querySelector('[data-stage-text]').value), 'Этап отмечен')) { dealToOpen = id; render(); } };
    box.querySelector('[data-add-doc]').onclick = async () => {
      const kind = box.querySelector('[data-doc-kind]').value;
      if (D.archive) {
        const file = box.querySelector('[data-doc-file]').files[0], st = box.querySelector('[data-doc-status]');
        if (!file) return toast('Выберите файл', true);
        try { await D.archive.upload(file, { kind, deal: id }, pct => { st.textContent = 'Загрузка: ' + pct + '%'; }); toast('Документ сохранён в архиве клиента'); again(); }
        catch (e) { st.textContent = ''; toast(e.userMessage || e.message, true); }
        return;
      }
      if (await act(() => D.deals.addDocument(id, { kind, name: box.querySelector('[data-doc-name]').value }), 'Документ добавлен')) again();
    };
    box.querySelector('[data-add-note]').onclick = async () => { if (await act(() => D.deals.addNote(id, box.querySelector('[data-note-text]').value), 'Записано')) again(); };
  };


  // ---- архив: документы сделок, переписка, свои файлы
  const fileSize = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(n / 1024)) + ' КБ';
  VIEWS.archive = (el, u) => {
    if (!D.util.isStaff(u) || !D.archive) { el.innerHTML = '<div class="cab-empty">Раздел доступен только сотрудникам Takuhakobu.</div>'; return; }
    const acc = el.dataset.acc || '', query = el.dataset.q || '';
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Документы</p><h1>Архив</h1></div>
      <p class="cab-muted">Документы сделок и переписка клиентов, разложенные по учётным записям. Раздел виден только сотрудникам; файлы закрытые, не изменяются и не удаляются, у каждого есть отпечаток SHA-256 и журнал открытий. Срок хранения — 5 лет. Нужен для проверки и для споров.</p>
      <div class="arch-layout"><aside class="cab-card arch-accounts"><h2>Учётные записи</h2>
        <form class="deal-inline" data-arch-search><input name="q" value="${esc(query)}" placeholder="Имя, почта или телефон"><button class="cab-link" type="submit">Найти</button></form>
        <ul class="arch-acc-list" id="arch-acc"><li class="cab-muted">Загружаем…</li></ul></aside>
      <div class="arch-main" id="arch-main">${acc ? '<p class="cab-muted">Загружаем…</p>' : '<div class="cab-empty">Выберите учётную запись слева: найдите клиента поиском или откройте тех, у кого уже есть файлы.</div>'}</div></div>`;
    el.querySelector('[data-arch-search]').onsubmit = e => { e.preventDefault(); el.dataset.q = new FormData(e.target).get('q').trim(); VIEWS.archive(el, u); };
    const roleName = { user: 'частное лицо', dealer: 'салон', moderator: 'модератор', admin: 'администратор' };
    D.archive.accounts(query).then(rows => {
      const ul = el.querySelector('#arch-acc'); if (!ul) return;
      ul.innerHTML = rows.length ? rows.map(a => `<li><button type="button" class="arch-acc ${a.id === acc ? 'active' : ''}" data-acc="${a.id}"><b>${esc(a.display_name || 'Без имени')}</b><small>${esc(a.email || a.phone_e164 || '')} · ${esc(roleName[a.role] || a.role)}${a.files ? ' · файлов: ' + a.files : ''}</small></button></li>`).join('') : `<li class="cab-muted">${query ? 'Никого не нашли.' : 'Файлов в архиве пока нет. Найдите клиента поиском.'}</li>`;
      ul.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { el.dataset.acc = b.dataset.acc; VIEWS.archive(el, u); });
    }).catch(e => toast(e.userMessage || e.message, true));
    if (!acc) return;
    const main = el.querySelector('#arch-main');
    const deals = D.deals.list().filter(d => d.client_user_id === acc);
    Promise.all([D.archive.list({ userId: acc }), D.archive.conversations(acc)]).then(([rows, convs]) => {
      if (!main) return;
      const byDeal = new Map(), conv = [], own = [];
      for (const f of rows) { if (f.deal_id) { if (!byDeal.has(f.deal_id)) byDeal.set(f.deal_id, []); byDeal.get(f.deal_id).push(f); } else if (f.kind === 'correspondence') conv.push(f); else own.push(f); }
      const row = f => `<li class="arch-file"><span class="cab-chip">${esc(D.archive.KINDS[f.kind] || f.kind)}</span><div><b>${esc(f.name)}</b><small>${fileSize(f.size_bytes)} · ${dateTime(f.created_at)}${f.uploaded_by_name ? ' · добавил ' + esc(f.uploaded_by_name) : ''}${f.note ? ' · ' + esc(f.note) : ''} · SHA-256 <code title="${esc(f.sha256)}">${esc(f.sha256.slice(0, 12))}…</code> · открывали: ${f.downloads}</small></div>
        <span class="arch-actions">${/^(application\/pdf|image\/|video\/)/.test(f.mime) ? `<a class="cab-link" href="${D.archive.url(f.id, true)}" target="_blank" rel="noopener">Открыть</a>` : ''}<a class="cab-link" href="${D.archive.url(f.id)}">Скачать</a></span></li>`;
      const group = (title, list, sub) => list.length ? `<section class="cab-card arch-group"><h2>${title}</h2>${sub ? `<p class="cab-muted">${sub}</p>` : ''}<ul class="arch-files">${list.map(row).join('')}</ul></section>` : '';
      const dealTitleOf = id => { const d = D.deals.list().find(x => x.id === id); return d ? esc(dealTitle(d)) + (d.stage ? ` <span class="cab-chip">${esc(D.deals.STAGES[d.stage] || '')}</span>` : '') : 'Сделка'; };
      const convBlock = convs.length ? `<section class="cab-card arch-group"><h2>Диалоги учётной записи</h2><p class="cab-muted">Сохранение делает неизменяемую копию с отметками времени и контрольной суммой сообщений. Сохранять можно повторно: каждая копия — на момент снимка.</p><ul class="arch-files">${convs.map(c => `<li class="arch-file"><span class="cab-chip">${c.saved ? 'копий: ' + c.saved : 'не сохранён'}</span><div><b>${esc(c.listing_title || 'Диалог')}</b><small>${esc(c.buyer_name)} ↔ ${esc(c.seller_name)} · сообщений: ${c.messages}${c.last_at ? ' · последнее ' + dateTime(c.last_at) : ''}</small></div><span class="arch-actions">${c.messages ? `<button type="button" class="cab-link" data-save-conv="${c.id}">Сохранить в архив</button>` : ''}</span></li>`).join('')}</ul></section>` : '';
      main.innerHTML = `<div class="cab-card" id="arch-upload"><h2>Добавить файл</h2>
        <div class="deal-inline">${deals.length ? `<select data-arch-deal><option value="">Без привязки к сделке</option>${deals.map(d => `<option value="${d.id}">${esc(dealTitle(d))}</option>`).join('')}</select>` : ''}
        <select data-arch-kind>${Object.entries(D.archive.KINDS).filter(([k]) => k !== 'correspondence').map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>
        <input type="file" data-arch-file multiple accept="application/pdf,image/*,video/mp4,video/quicktime,video/webm,.docx,.xlsx,.doc,.xls">
        <button type="button" class="button primary" data-arch-send>Загрузить</button></div>
        <p class="cab-video-status" data-arch-status role="status"></p>
        <small class="cab-muted">PDF, фото, Word, Excel, видео · до 50 МБ.</small></div>`
        + [...byDeal.entries()].map(([id, list]) => group('Сделка: ' + dealTitleOf(id), list)).join('') + group('Сохранённая переписка', conv) + group('Другие файлы', own) + convBlock
        + (rows.length ? '' : '<div class="cab-empty">У этой учётной записи в архиве пока ничего нет.</div>');
      main.querySelector('[data-arch-send]').onclick = async () => {
        const files = [...main.querySelector('[data-arch-file]').files], st = main.querySelector('[data-arch-status]');
        if (!files.length) return toast('Выберите файл', true);
        const dealSel = main.querySelector('[data-arch-deal]'), deal = dealSel ? dealSel.value : '', kind = main.querySelector('[data-arch-kind]').value;
        for (const [i, f] of files.entries()) {
          try { await D.archive.upload(f, deal ? { kind, deal } : { kind, owner: acc }, pct => { st.textContent = `Загрузка ${i + 1} из ${files.length}: ${pct}%`; }); }
          catch (e) { toast('«' + f.name + '»: ' + (e.userMessage || e.message), true); }
        }
        st.textContent = ''; toast('Файлы сохранены в архиве'); VIEWS.archive(el, u);
      };
      main.querySelectorAll('[data-save-conv]').forEach(b => b.onclick = async () => { if (await act(() => D.archive.saveConversation(b.dataset.saveConv), 'Переписка сохранена в архиве')) VIEWS.archive(el, u); });
    }).catch(e => { if (main) main.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };

  // ---- лоты японских аукционов: загрузка выгрузки Aleado (только на сервере — D.auctionImport есть в api-store.js)
  let aleadoPoll = null;
  VIEWS['auction-import'] = (el) => {
    clearTimeout(aleadoPoll);
    const n0 = v => (Number(v) || 0).toLocaleString('ru-RU');
    const RUN = { running: ['идёт', 's-pending_moderation'], done: ['завершена', 's-published'], failed: ['ошибка', 's-rejected'] };
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Аукционы Японии</p><h1>Лоты аукционов</h1></div><div class="cab-card" data-aleado><p class="cab-muted">Загрузка…</p></div>`;
    const box = el.querySelector('[data-aleado]');
    D.auctionImport.state().then(s => {
      if (!box.isConnected) return;
      const l = s.last, t = s.totals || {}, r = l && (RUN[l.status] || [l.status, '']);
      box.innerHTML = `<h2>Выгрузка Aleado</h2>
        <p>Скачайте у Aleado выгрузку мотоциклов (moto_lots_ns.xml или zip с ним) и загрузите её сюда. Новые лоты добавятся, уже загруженные обновятся. Проданные лоты и цены продажи сохраняются, даже если в следующей выгрузке их нет.</p>
        <p class="cab-muted">В базе лотов Aleado: ${n0(t.lots)} · ждут торгов ${n0(t.upcoming)} · продано ${n0(t.sold)}${t.last_seen ? ' · обновлено ' + dateTime(t.last_seen) : ''}</p>
        ${l ? `<p><span class="cab-chip ${r[1]}">Загрузка ${esc(r[0])}</span> ${dateTime(l.started_at)} · лотов ${n0(l.lots)} (новых ${n0(l.added)}, обновлено ${n0(l.changed)}, продано ${n0(l.sold)}, пропущено ${n0(l.skipped)})${l.message ? `<br><small class="cab-muted">${esc(l.message)}</small>` : ''}</p>` : '<p class="cab-muted">Выгрузок ещё не было.</p>'}
        ${s.running ? '<p class="cab-video-status" role="status">Идёт разбор файла. Страница обновится сама.</p>'
          : `<div class="deal-inline"><input type="file" data-aleado-file accept=".xml,.zip,application/xml,text/xml,application/zip"><button type="button" class="button primary" data-aleado-send>Загрузить</button></div>
        <p class="cab-video-status" data-aleado-status role="status"></p><small class="cab-muted">XML или ZIP · до ${n0(s.maxMb)} МБ.</small>`}
        ${s.stale ? `<p class="cab-error">У ${n0(s.stale)} лотов прошедших торгов нет итогов: последний файл скачан раньше, чем вышли результаты. Скачайте выгрузку у Aleado заново и загрузите.</p>` : ''}
        <h2 class="cab-sub">Загрузка одной кнопкой с компьютера</h2>
        <p class="cab-muted">Скрипт «Загрузить Aleado.cmd» сам берёт свежий файл из «Загрузок», отправляет его и показывает итог — открывать кабинет не нужно. Файлы скрипта: <code>tools/windows</code> в папке сайта (попросите у администратора). Ключ — личный, только для загрузки лотов; войти с ним в кабинет нельзя.</p>
        <div data-upkey>${s.uploadKey ? `<p>Ваш ключ <code>${esc(s.uploadKey.prefix)}…</code> создан ${dateTime(s.uploadKey.created_at)}${s.uploadKey.last_used_at ? ', последний раз использован ' + dateTime(s.uploadKey.last_used_at) : ', ещё не использовался'}.</p>
          <div class="cab-actions"><button class="button ghost" type="button" data-key-new>Создать новый ключ</button><button class="button ghost" type="button" data-key-revoke>Отозвать</button></div>`
          : '<div class="cab-actions"><button class="button primary" type="button" data-key-new>Создать ключ</button></div>'}</div>`;
      const keyBox = box.querySelector('[data-upkey]');
      const makeKey = async () => {
        try {
          const r = await D.auctionImport.keyCreate();
          keyBox.innerHTML = `<p><b>Ключ создан. Скопируйте его сейчас — больше он показан не будет.</b> Вставьте его при первом запуске «Загрузить Aleado.cmd». Старый ключ, если был, больше не работает.</p>
            <div class="cab-invite"><input readonly value="${esc(r.key)}" aria-label="Ключ для загрузки"><button type="button" class="cab-link" data-key-copy>Скопировать</button></div>`;
          keyBox.querySelector('[data-key-copy]').onclick = async () => { const inp = keyBox.querySelector('input'); try { await navigator.clipboard.writeText(inp.value); toast('Ключ скопирован'); } catch { inp.select(); toast('Выделено — нажмите Ctrl+C', true); } };
        } catch (e) { toast(e.userMessage || e.message, true); }
      };
      box.querySelector('[data-key-new]')?.addEventListener('click', () => s.uploadKey ? confirmBox('Создать новый ключ? Старый сразу перестанет работать — его нужно будет заменить в скрипте (запуск с -Reset).', 'Создать', makeKey) : makeKey());
      box.querySelector('[data-key-revoke]')?.addEventListener('click', () => confirmBox('Отозвать ключ? Скрипт перестанет загружать файлы, пока вы не создадите новый.', 'Отозвать', async () => { try { await D.auctionImport.keyRevoke(); toast('Ключ отозван'); VIEWS['auction-import'](el); } catch (e) { toast(e.userMessage || e.message, true); } }));
      if (s.running) { aleadoPoll = setTimeout(() => { if (box.isConnected && !box.querySelector('[data-key-copy]')) VIEWS['auction-import'](el); }, 4000); return; }
      const btn = box.querySelector('[data-aleado-send]');
      btn.onclick = async () => {
        const f = box.querySelector('[data-aleado-file]').files[0], st = box.querySelector('[data-aleado-status]');
        if (!f) return toast('Выберите файл выгрузки', true);
        if (f.size > s.maxMb * 1048576) return toast(`Файл больше ${s.maxMb} МБ. Загрузите zip-архив выгрузки.`, true);
        btn.disabled = true;
        try { await D.auctionImport.upload(f, pct => { st.textContent = 'Отправка файла: ' + pct + '%'; }); toast('Файл принят, идёт разбор лотов'); }
        catch (e) { toast(e.userMessage || e.message, true); }
        if (box.isConnected) VIEWS['auction-import'](el);
      };
    }).catch(e => { if (box.isConnected) box.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };

  // ---- вопросы, отзывы, подписки на торги
  const subLine = x => (window.TKNotify ? TKNotify.describe(x) : [x.brand, x.model].filter(Boolean).join(' ')) + (x.year_from ? ' · от ' + x.year_from + ' г.' : '') + (x.mileage_to ? ' · до ' + Number(x.mileage_to).toLocaleString('ru-RU') + ' км' : '');
  const inviteUrl = inv => new URL(TK.url('about/#reviews') + '#invite-' + inv.token, location.href).href;
  VIEWS.subscriptions = (el) => {
    const list = D.inbox.mySubscriptions();
    const lotUrl = id => TK.url('auctions/lot/') + '?id=' + encodeURIComponent(id);
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Аукционы Японии</p><h1>Подписки на торги</h1></div>
      <div class="cab-card"><p>Как только на аукционе появляется мотоцикл по параметрам подписки, приходит сообщение в Telegram или письмо со ссылкой на лот. Каждый лот присылаем один раз.</p><div class="cab-actions-row"><button class="button primary" type="button" data-modal="subscribe">+ Новая подписка</button><button class="button ghost" type="button" data-run-match data-dev="remove">Прототип: проверить новые лоты</button></div></div>
      <div class="cab-table">${list.length ? list.map(x => { const sent = D.inbox.outboxFor(x.id); return `<div class="cab-tr ${x.active === false ? 'muted' : ''}" data-id="${x.id}"><div><b>${esc(subLine(x))}</b><small>${x.channel === 'email' ? 'E-mail: ' + esc(x.email) : 'Telegram' + (x.telegram_chat_id ? '' : ' — <b>не подключён</b>: нажмите «Старт» у бота')} · действует до ${date(x.expires_at)}</small>
        ${sent.length ? `<details class="cab-sent"><summary>Найдено лотов: ${sent.length}</summary>${sent.map(o => { const lot = window.TK_AUCTIONS && TK_AUCTIONS.find(o.lot_id); return `<a href="${lotUrl(o.lot_id)}">${esc(lot ? TKNotify.title(lot) + ' · ' + lot.house + ' · лот № ' + lot.lot_no : o.lot_id)}</a>`; }).join('')}</details>` : ''}</div>
        ${x.active === false ? '<span class="cab-chip">Отключена</span>' : `${x.channel === 'telegram' && !x.telegram_chat_id ? `<button type="button" class="cab-link" data-link-tg="${esc(x.link_token)}" data-dev="remove">Имитировать «Старт»</button>` : ''}<button type="button" class="cab-link" data-stop="${x.id}">Отписаться</button>`}</div>`; }).join('') : '<div class="cab-empty">Подписок пока нет. Подписаться можно на странице «Торги онлайн», на странице любой модели или кнопкой выше.</div>'}</div>
      ${dev('Подписки без входа в кабинет тоже работают: отписка — по ссылке в каждом сообщении. Здесь показаны подписки, оформленные из этого кабинета или на телефон из профиля.')}`;
    el.querySelector('[data-run-match]').onclick = () => { const n = D.inbox.runMatching(window.TK_AUCTIONS?.online); toast(n ? 'Новых лотов: ' + n : 'Новых подходящих лотов нет'); render(); };
    el.querySelectorAll('[data-stop]').forEach(b => b.onclick = async () => { await act(() => D.inbox.stopSubscription(b.dataset.stop), 'Подписка отключена'); render(); });
    el.querySelectorAll('[data-link-tg]').forEach(b => b.onclick = async () => { await act(() => D.inbox.linkTelegram(b.dataset.linkTg), 'Telegram подключён'); render(); });
  };
  // ---- Статистика для сотрудников: просмотры и обращения по продавцам и организаторам — для разговора о тарифах
  let statsDays = 30;
  VIEWS['stats-admin'] = (el) => {
    const n = v => Number(v || 0).toLocaleString('ru-RU');
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Аналитика</p><h1>Статистика</h1></div>
      <p class="cab-muted">Сколько смотрят и сколько обращаются к каждому продавцу и организатору. Считаются уникальные просмотры за день с одного адреса, показы контактов и добавления в избранное — один раз в день на пользователя, переписки — новые диалоги.</p>
      <div class="cab-actions">${[7, 30, 90].map(d => `<button class="button ${d === statsDays ? 'primary' : 'ghost'}" type="button" data-days="${d}">${d} дней</button>`).join('')}</div>
      <div data-stats><p class="cab-muted">Загружаем…</p></div>`;
    el.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { statsDays = Number(b.dataset.days); VIEWS['stats-admin'](el); });
    const box = el.querySelector('[data-stats]');
    Promise.resolve(D.stats.overview(statsDays)).then(r => {
      if (!box.isConnected) return;
      const sellers = r.sellers || [], rest = r.rest || [];
      box.innerHTML = `<h2 class="cab-sub">Продавцы объявлений</h2>
        ${sellers.length ? `<div class="cab-table-scroll"><table class="cab-stat-table"><thead><tr><th>Продавец</th><th>Объявлений</th><th>Просмотры</th><th>Контакты</th><th>Переписки</th><th>Избранное</th></tr></thead><tbody>
          ${sellers.map(s => `<tr><td>${esc(s.name)} <small class="cab-muted">${s.dealer ? 'салон' : 'частник'}</small></td><td>${n(s.published)}</td><td>${n(s.view)}</td><td>${n(s.contact)}</td><td>${n(s.message)}</td><td>${n(s.favorite)}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="cab-empty">Объявлений пока нет.</div>'}
        <h2 class="cab-sub">«Мото отдых»</h2>
        ${rest.length ? `<div class="cab-table-scroll"><table class="cab-stat-table"><thead><tr><th>Организатор</th><th>Показы</th><th>Сайт</th><th>Telegram</th><th>Телефон</th></tr></thead><tbody>
          ${rest.map(x => `<tr><td>${esc(x.name)}</td><td>${n(x.view)}</td><td>${n(x.click_site)}</td><td>${n(x.click_tg)}</td><td>${n(x.click_phone)}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="cab-empty">Опубликованных организаторов пока нет.</div>'}`;
    }).catch(e => { if (box.isConnected) box.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };
  // ---- «Мото отдых»: анкеты организаторов (moto-otdyh/add/) — проверка и публикация
  const REST_KIND = { tour: 'Мототуры', rental: 'Прокат мотоциклов', school: 'Мотошкола и обучение', base: 'База или кемпинг', club: 'Клуб и слёты' };
  const REST_STATUS = { pending: ['ждёт проверки', 's-pending_moderation'], published: ['опубликована', 's-published'], rejected: ['отклонена', 's-rejected'] };
  VIEWS['rest-admin'] = (el) => {
    const list = D.rest.list().slice().sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1));
    const link = (u, t) => /^https:\/\//.test(u || '') ? `<a class="cab-link-inline" href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t || u)}</a>` : '';
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Каталог</p><h1>Мото отдых</h1></div>
      <p class="cab-muted">Анкеты организаторов с формы <a class="cab-link-inline" href="${TK.url('moto-otdyh/add/')}" target="_blank">«Добавить организатора»</a>. Проверьте данные по контакту для связи и сайту, затем опубликуйте. Отметка «Проверено» видна на сайте.</p>
      ${list.length ? list.map(r => { const st = REST_STATUS[r.status] || [r.status, ''];
        return `<article class="rest-admin-card" data-rest="${esc(r.id)}"><div>${r.photos && r.photos[0] ? `<img src="${esc(r.photos[0])}" alt="">` : '<div class="cab-muted">без фото</div>'}${(r.photos || []).length > 1 ? `<small class="cab-muted">ещё фото: ${r.photos.length - 1}</small>` : ''}</div>
          <div><p><span class="cab-chip ${st[1]}">${esc(st[0])}</span>${r.verified ? ' <span class="cab-chip s-published">проверено</span>' : ''} <small class="cab-muted">${dateTime(r.created_at)}</small></p>
          <h3>${esc(r.name)}</h3><p><b>${esc(REST_KIND[r.kind] || r.kind)}</b> · ${esc([r.city, r.region].filter(Boolean).join(', '))}${r.price_from ? ' · от ' + Number(r.price_from).toLocaleString('ru-RU') + ' ₽' : ''}${r.rental ? ' · прокат' : ''}</p>
          <p>${esc(r.summary)}</p>
          <p class="cab-muted">Для клиентов: ${[link(r.site, 'сайт'), link(r.tg, 'Telegram'), r.phone ? esc(r.phone) : ''].filter(Boolean).join(' · ') || 'контакты не указаны'}</p>
          <p class="cab-muted">Связь с модератором: <b>${esc(r.contact || '')}</b>${r.contact_name ? ' (' + esc(r.contact_name) + ')' : ''}</p>
          ${D.rest.setOwner ? `<p class="cab-muted rest-owner">Кабинет организатора: ${r.owner ? `<b>${esc(r.owner.name || '')}</b> ${esc(r.owner.contact || '')} <button class="cab-link" type="button" data-rest-owner-off>Отвязать</button>` : `не привязан — заявки клиентов придут только нам. <span class="rest-owner-form"><input data-rest-owner placeholder="Телефон или почта организатора" aria-label="Телефон или почта организатора"><button class="cab-link" type="button" data-rest-owner-set>Привязать</button></span>`}</p>` : ''}
          <div class="cab-actions">${r.status !== 'published' ? '<button class="button primary" type="button" data-rest-act="published">Опубликовать</button>' : '<button class="button ghost" type="button" data-rest-act="pending">Снять с публикации</button>'}
            ${r.status !== 'rejected' ? '<button class="button ghost" type="button" data-rest-act="rejected">Отклонить</button>' : ''}
            <button class="button ghost" type="button" data-rest-verify>${r.verified ? 'Снять «Проверено»' : 'Отметить «Проверено»'}</button>
            <button class="button ghost" type="button" data-rest-del>Удалить</button></div></div></article>`; }).join('')
        : '<div class="cab-empty">Анкет пока нет. Отправьте ссылку на форму организаторам или заполните её сами.</div>'}`;
    el.querySelectorAll('[data-rest]').forEach(card => {
      const id = card.dataset.rest, r = list.find(x => x.id === id);
      card.querySelectorAll('[data-rest-act]').forEach(b => b.onclick = async () => { if (await act(() => D.rest.moderate(id, { status: b.dataset.restAct }), b.dataset.restAct === 'published' ? 'Опубликовано' : 'Готово')) render(); });
      card.querySelector('[data-rest-verify]').onclick = async () => { if (await act(() => D.rest.moderate(id, { verified: !r.verified }), 'Готово')) render(); };
      card.querySelector('[data-rest-del]').onclick = () => confirmBox('Удалить анкету вместе с фото? Это нельзя отменить.', 'Удалить', async () => { if (await act(() => D.rest.remove(id), 'Удалено')) render(); });
      const ownSet = card.querySelector('[data-rest-owner-set]'), ownOff = card.querySelector('[data-rest-owner-off]');
      if (ownSet) ownSet.onclick = async () => { if (await act(() => D.rest.setOwner(id, card.querySelector('[data-rest-owner]').value), 'Кабинет привязан, организатору ушло уведомление')) render(); };
      if (ownOff) ownOff.onclick = async () => { if (await act(() => D.rest.setOwner(id, ''), 'Отвязано')) render(); };
    });
  };
  // ---- «Мото отдых»: заявки клиентов. Организатору — по своим карточкам, сотрудникам — все (видно, привязан ли кабинет)
  const LEAD_STATUS = { new: 'новая', seen: 'просмотрена', contacted: 'связались', booked: 'договорились', declined: 'отказ' };
  VIEWS['rest-leads'] = (el) => {
    const staff = D.util.isStaff(D.auth.current());
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Мото отдых</p><h1>${staff ? 'Заявки «Мото отдых»' : 'Заявки клиентов'}</h1></div>
      <p class="cab-muted">${staff ? 'Все заявки клиентов организаторам. Если у карточки не привязан кабинет организатора, передайте заявку вручную и привяжите кабинет в разделе «Мото отдых».' : 'Заявки с вашей карточки в каталоге «Мото отдых». Свяжитесь с клиентом и отметьте результат — мы видим статус и поможем, если что-то пойдёт не так.'}</p>
      <div data-leads><p class="cab-muted">Загружаем…</p></div>`;
    const box = el.querySelector('[data-leads]');
    Promise.resolve(D.rest.leads()).then(r => {
      if (!box.isConnected) return;
      const leads = r.leads || [];
      box.innerHTML = leads.length ? `<div class="cab-table">${leads.map(l => `<div class="cab-tr ${l.status === 'new' ? 'new' : ''}" data-lead="${esc(l.id)}"><div>
          <b>${esc(l.name)} · <a class="cab-link-inline" href="tel:${esc(l.phone)}">${esc(l.phone)}</a></b>
          <small>${esc(l.provider_name || '')} · ${dateTime(l.created_at)}${l.dates ? ' · ' + esc(l.dates) : ''}${l.people ? ' · человек: ' + Number(l.people) : ''}${staff && !l.owner_linked ? ' · <b>кабинет организатора не привязан</b>' : ''}</small>
          ${l.message ? `<p class="cab-desc">${esc(l.message)}</p>` : ''}</div>
          <select data-lead-status aria-label="Статус заявки">${Object.entries(LEAD_STATUS).map(([k, t]) => `<option value="${k}" ${k === l.status ? 'selected' : ''}>${t}</option>`).join('')}</select><input data-lead-note value="${esc(l.owner_note || '')}" placeholder="Заметка" maxlength="500"><button type="button" class="cab-link" data-lead-save>Сохранить</button></div>`).join('')}</div>`
        : `<div class="cab-empty">${staff ? 'Заявок пока нет.' : 'Заявок пока нет. Они появятся здесь, когда клиент нажмёт «Оставить заявку» на вашей карточке.'}</div>`;
      box.querySelectorAll('[data-lead]').forEach(row => row.querySelector('[data-lead-save]').onclick = async () => {
        if (await act(() => D.rest.leadStatus(row.dataset.lead, row.querySelector('[data-lead-status]').value, row.querySelector('[data-lead-note]').value), 'Сохранено')) VIEWS['rest-leads'](el);
      });
    }).catch(e => { if (box.isConnected) box.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };
  // ---- Объявление «за продавца»: профиль по телефону, черновики, приглашение войти и дать согласия
  VIEWS['sellers-admin'] = (el) => {
    const site = new URL(TK.url('cabinet.html'), location.href).href.replace(/[?#].*$/, '');
    const invite = s => `Здравствуйте, ${s.name}! Мы разместили ваше объявление на сайте Takuhakobu. Чтобы читать сообщения покупателей и отвечать им, войдите по номеру ${s.phone} на ${site} и подтвердите согласия. Код для входа придёт в Telegram: откройте бота @Takuhakobu_Bot, нажмите «Старт» и «Поделиться номером».`;
    const smsText = s => `Здравствуйте! По вашему объявлению${(s.messages && s.messages[0] && s.messages[0].title) || (s.items && s.items[0] && s.items[0].title) ? ' «' + ((s.messages && s.messages[0] && s.messages[0].title) || s.items[0].title) + '»' : ''} на Takuhakobu написал покупатель. Прочитать и ответить: ${site} — вход по коду на этот номер.`;
    const ST = { draft: 'черновик', published: 'опубликовано', pending_moderation: 'на модерации', rejected: 'отклонено', sold: 'продано' };
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Объявления</p><h1>За продавца</h1></div>
      <p class="cab-muted">Для продавца без профиля на сайте: создайте профиль по его телефону и выложите объявление. Оно публикуется без имени и телефона продавца — покупатели пишут через сайт. Пока продавец не вошёл, сообщения покупателей видны здесь и приходят модераторам уведомлением: позвоните продавцу. Когда он войдёт по коду и даст согласия, переписка перейдёт к нему, а телефон в объявлении — по его желанию.</p>
      <form class="cab-card cab-form sellers-new" novalidate><h2 class="cab-sub">Новый продавец</h2>
        <div class="cab-grid3"><label>Имя<input name="name" maxlength="80" required></label><label>Телефон<input name="phone" type="tel" placeholder="+7 9…" required></label><label>Город<input name="city" maxlength="80"></label></div>
        <label>Почта продавца · необязательно<input name="email" type="email" maxlength="200" placeholder="если есть — на неё придёт письмо, когда напишет покупатель"></label>
        <p class="cab-error" role="alert"></p><div class="cab-actions"><button class="button primary" type="submit">Создать профиль</button></div></form>
      <div data-sellers><p class="cab-muted">Загружаем…</p></div>`;
    const fm = el.querySelector('.sellers-new');
    fm.onsubmit = async e => { e.preventDefault(); fm.querySelector('.cab-error').textContent = '';
      try { const f = Object.fromEntries(new FormData(fm)); const r = await D.staffSellers.create(f); toast('Профиль создан — добавьте объявление'); sellerTarget = { id: r.id, name: f.name }; editingId = null; location.hash = '#new-listing'; }
      catch (x) { fm.querySelector('.cab-error').textContent = x.userMessage || x.message; } };
    const box = el.querySelector('[data-sellers]');
    Promise.resolve(D.staffSellers.list()).then(r => {
      if (!box.isConnected) return;
      const list = r.sellers || [];
      box.innerHTML = list.length ? `<div class="cab-table">${list.map(s => `<div class="cab-tr ${s.claimed_at ? '' : 'new'}" data-seller="${esc(s.id)}"><div>
          <b>${esc(s.name)} · ${esc(s.phone || '')}${s.city ? ' · ' + esc(s.city) : ''}</b>
          <small>${s.claimed_at ? `<span class="cab-chip s-published">подтвердил ${dateTime(s.claimed_at)}</span>` : `<span class="cab-chip s-pending_moderation">ждёт подтверждения</span>${s.last_login_at ? ' · входил ' + dateTime(s.last_login_at) : ' · ещё не входил'}`} · создал ${esc(s.created_by_name || '—')} ${dateTime(s.created_at)}</small>
          ${(s.items || []).length ? `<p class="cab-desc">${s.items.map(i => `${esc(i.title)} — ${ST[i.status] || i.status}${!s.claimed_at && ['draft', 'published'].includes(i.status) ? ` <button type="button" class="cab-link" data-edit-listing="${esc(i.id)}">Изменить</button>` : ''}`).join('<br>')}</p>` : '<p class="cab-desc">Объявлений пока нет.</p>'}
          ${(s.messages || []).length ? `<details class="cab-sent" open><summary>Сообщения покупателей: ${s.messages.length}</summary>${s.messages.map(x => `<p class="cab-desc"><b>${esc(x.buyer)}</b> · ${esc(x.title || '')} · ${dateTime(x.at)}<br>${esc(x.text)}</p>`).join('')}</details>` : ''}
          ${s.claimed_at ? '' : `<p class="cab-desc seller-mail">Почта: ${s.email ? `<b>${esc(s.email)}</b> — письмо о новом сообщении уходит автоматически` : 'не указана — сообщайте продавцу СМС вручную'} <span class="rest-owner-form"><input data-seller-email type="email" value="${esc(s.email || '')}" placeholder="почта продавца" aria-label="Почта продавца"><button type="button" class="cab-link" data-save-email>Сохранить</button></span></p>
          ${(s.messages || []).length ? `<div class="cab-invite"><input readonly value="${esc(smsText(s))}" aria-label="Текст СМС продавцу" data-sms-text><button type="button" class="cab-link" data-copy-sms>Скопировать СМС</button><a class="cab-link" href="sms:${esc(s.phone || '')}?body=${encodeURIComponent(smsText(s))}">Открыть СМС на телефоне</a></div>` : ''}
          <div class="cab-invite"><input readonly value="${esc(invite(s))}" aria-label="Текст приглашения"><button type="button" class="cab-link" data-copy-invite>Скопировать приглашение</button></div>`}</div>
          ${s.claimed_at ? '' : `<button type="button" class="cab-link" data-add-listing>+ Объявление</button><button type="button" class="cab-link" data-remove-seller>Удалить</button>`}</div>`).join('')}</div>`
        : '<div class="cab-empty">Профилей, созданных сотрудниками, пока нет.</div>';
      box.querySelectorAll('[data-seller]').forEach(row => {
        const s = list.find(x => x.id === row.dataset.seller);
        row.querySelector('[data-add-listing]')?.addEventListener('click', () => { sellerTarget = { id: s.id, name: s.name }; editingId = null; location.hash = '#new-listing'; });
        row.querySelectorAll('[data-edit-listing]').forEach(b => b.onclick = () => { sellerTarget = { id: s.id, name: s.name }; editingId = b.dataset.editListing; location.hash = '#new-listing'; });
        row.querySelector('[data-copy-sms]')?.addEventListener('click', async () => { const inp = row.querySelector('[data-sms-text]'); try { await navigator.clipboard.writeText(inp.value); toast('Текст СМС скопирован — отправьте продавцу с рабочего телефона'); } catch { inp.select(); toast('Выделено — нажмите Ctrl+C', true); } });
        row.querySelector('[data-save-email]')?.addEventListener('click', async () => { if (await act(() => D.staffSellers.setEmail(s.id, row.querySelector('[data-seller-email]').value), 'Почта сохранена')) VIEWS['sellers-admin'](el); });
        row.querySelector('[data-copy-invite]')?.addEventListener('click', async () => { const inp = row.querySelector('[data-copy-invite]').previousElementSibling; try { await navigator.clipboard.writeText(inp.value); toast('Приглашение скопировано — отправьте продавцу в WhatsApp, Telegram или СМС'); } catch { inp.select(); toast('Выделено — нажмите Ctrl+C', true); } });
        row.querySelector('[data-remove-seller]')?.addEventListener('click', () => confirmBox(`Удалить профиль «${s.name}» вместе с черновиками? Это нельзя отменить.`, 'Удалить', async () => { if (await act(() => D.staffSellers.remove(s.id), 'Профиль удалён')) VIEWS['sellers-admin'](el); }));
      });
    }).catch(e => { if (box.isConnected) box.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };
  // ---- Пульт: всё ли работает (фоновые задачи, лоты, курсы, диск, очереди) и журнал запусков
  const OPS_LEVEL = { ok: ['в порядке', 's-published'], warn: ['внимание', 's-pending_moderation'], bad: ['проблема', 's-rejected'], off: ['не настроено', ''] };
  const OPS_LINK = { 'queue:moderation': 'moderation', 'queue:requests': 'imports-admin', 'lots:aleado': 'auction-import', 'lots:motopodbor': 'auction-import', feeds: 'dealers-check' };
  VIEWS.ops = (el, u) => {
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Управление</p><h1>Пульт</h1></div>
      <p class="cab-muted">Состояние сайта. Проверка идёт каждые 15 минут; если что-то сломалось, администраторам приходит сообщение в кабинет и Telegram, а когда починится — «восстановлено». Каждое утро в 9:00 (МСК) — сводка.</p>
      <div class="cab-actions"><button class="button ghost" type="button" data-ops-refresh>Обновить</button>${u.role === 'admin' ? '<button class="button ghost" type="button" data-ops-digest>Прислать сводку мне сейчас</button>' : ''}</div>
      <div data-ops><p class="cab-muted">Проверяем…</p></div>`;
    el.querySelector('[data-ops-refresh]').onclick = () => VIEWS.ops(el, u);
    el.querySelector('[data-ops-digest]')?.addEventListener('click', async () => { if (await act(() => D.ops.digest(), 'Сводка отправлена — в уведомлениях и Telegram')) render(); });
    const box = el.querySelector('[data-ops]');
    Promise.resolve(D.ops.state()).then(r => {
      if (!box.isConnected) return;
      const order = { bad: 0, warn: 1, off: 2, ok: 3 };
      const checks = (r.checks || []).slice().sort((a, b) => order[a.level] - order[b.level]);
      const bad = checks.filter(x => x.level === 'bad').length, warn = checks.filter(x => x.level === 'warn').length;
      box.innerHTML = `<div class="ops-summary ${bad ? 'bad' : warn ? 'warn' : 'ok'}">${bad ? `Проблем: <b>${bad}</b>` : warn ? 'Проблем нет' : 'Всё работает'}${warn ? ` · требует внимания: <b>${warn}</b>` : ''} <small>проверено ${dateTime(r.at)}</small></div>
        <div class="ops-grid">${checks.map(x => { const lv = OPS_LEVEL[x.level] || [x.level, '']; const link = OPS_LINK[x.key];
          return `<article class="ops-card ops-${esc(x.level)}"><p><span class="cab-chip ${lv[1]}">${lv[0]}</span></p><h3>${esc(x.label)}</h3><p>${esc(x.text)}</p>${link ? `<a class="cab-link-inline" href="#${link}">Открыть раздел</a>` : ''}</article>`; }).join('')}</div>
        <h2 class="cab-sub">Активные тревоги</h2>
        ${(r.alerts || []).length ? `<div class="cab-table">${r.alerts.map(a => `<div class="cab-tr new"><div><b>${esc(a.text)}</b><small>с ${dateTime(a.raised_at)} · последнее сообщение ${dateTime(a.last_sent_at)}</small></div></div>`).join('')}</div>` : '<div class="cab-empty">Нет.</div>'}
        ${r.privacy ? `<h2 class="cab-sub">Персональные данные (152-ФЗ)</h2>
        <div class="cab-card ops-privacy"><p><b>Очистка по срокам хранения:</b> ${r.privacy.purgeAt ? 'последняя ' + dateTime(r.privacy.purgeAt) + ' — ' + (r.privacy.removed && Object.values(r.privacy.removed).some(n => Number(n) > 0) ? Object.entries(r.privacy.removed).filter(([, n]) => Number(n) > 0).map(([k, n]) => `${esc(k)}: ${Number(n)}`).join(', ') : 'удалять было нечего') : 'ещё не запускалась на сервере'}</p>
        <p><b>Кто открывал скрытые контакты пользователей за 30 дней:</b> ${(r.privacy.views || []).length ? r.privacy.views.map(v => `${esc(v.name)} — ${Number(v.n)} (последний раз ${dateTime(v.last)})`).join('; ') : 'никто'}</p>
        <p><b>Согласия за 30 дней:</b> ${(r.privacy.consents || []).filter(x => x.granted || x.revoked).map(x => `${esc(x.kind)} — дано ${Number(x.granted)}${x.revoked ? ', отозвано ' + Number(x.revoked) : ''}`).join('; ') || 'новых нет'}</p></div>` : ''}
        <h2 class="cab-sub">Журнал фоновых задач</h2>
        ${(r.runs || []).length ? `<div class="cab-table-scroll"><table class="cab-stat-table"><thead><tr><th>Задача</th><th>Начало</th><th>Итог</th><th>Длилась</th></tr></thead><tbody>
          ${r.runs.map(x => `<tr><td>${esc((r.jobs || {})[x.job] || x.job)}</td><td>${dateTime(x.started_at)}</td><td>${x.status === 'ok' ? '<span class="cab-chip s-published">успешно</span>' : x.status === 'failed' ? `<span class="cab-chip s-rejected" title="${esc(x.output || '')}">ошибка</span>` : '<span class="cab-chip">идёт</span>'}</td><td>${x.finished_at ? Math.max(1, Math.round((new Date(x.finished_at) - new Date(x.started_at)) / 1000)) + ' с' : '—'}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="cab-empty">Записей нет. На сервере задачи появляются здесь после установки таймеров (deploy/README.md, шаг 7).</div>'}`;
    }).catch(e => { if (box.isConnected) box.innerHTML = '<p class="cab-error">' + esc(e.userMessage || e.message) + '</p>'; });
  };
  VIEWS.inbox = (el) => {
    const { questions, subscriptions, reviews, outbox } = D.inbox.all();
    const tab = el.dataset.tab || 'reviews';
    const tabs = [['reviews', 'Отзывы', reviews.filter(r => r.status === 'pending').length], ['questions', 'Вопросы', questions.filter(q => q.status === 'new').length], ['subscriptions', 'Подписки на торги', subscriptions.filter(x => x.active !== false).length], ['outbox', 'Отправленные сообщения', outbox.length]];
    const REV = { pending: 'Ждёт проверки', published: 'Опубликован', rejected: 'Отклонён' };
    const body = {
      reviews: reviews.length ? reviews.map(r => `<div class="cab-tr ${r.status === 'pending' ? 'new' : 'muted'}" data-id="${r.id}"><div><b>${esc([r.brand, r.model].filter(Boolean).join(' ') || 'Отзыв')} — ${esc(r.name)}${r.city ? ', ' + esc(r.city) : ''}</b><small>${date(r.created_at)}${r.verified ? ' · <span class="cab-chip ok">Покупка подтверждена</span>' : ' · обычный отзыв'}</small><p class="cab-desc">${esc(r.text)}</p>${r.photo ? `<img class="cab-review-photo" src="${r.photo}" alt="">` : ''}</div><span class="cab-chip">${REV[r.status]}</span>${r.status !== 'published' ? '<button type="button" class="cab-link" data-pub>Опубликовать</button>' : ''}${r.status !== 'rejected' ? '<button type="button" class="cab-link danger" data-rej>Отклонить</button>' : ''}</div>`).join('') : '<div class="cab-empty">Отзывов пока нет. Они приходят из формы «Оставить отзыв» на сайте.</div>',
      questions: questions.length ? questions.map(q => `<div class="cab-tr ${q.status === 'new' ? 'new' : 'muted'}" data-id="${q.id}"><div><b>${esc(q.text)}</b><small>${dateTime(q.created_at)} · ${esc(q.name || '')} · ${contactHtml('question', q.id, q.contact)}${q.page ? ' · со страницы ' + esc(q.page) : ''}</small></div>${q.status === 'new' ? '<button type="button" class="cab-link" data-done>Ответили</button>' : '<span class="cab-chip">Отвечено</span>'}</div>`).join('') : '<div class="cab-empty">Вопросов пока нет.</div>',
      subscriptions: subscriptions.length ? subscriptions.map(x => `<div class="cab-tr ${x.active === false ? 'muted' : ''}"><div><b>${esc(subLine(x))}</b><small>${x.channel === 'email' ? 'E-mail · ' + contactHtml('subscription', x.id, x.email) : 'Telegram · ' + (x.telegram_chat_id ? 'подключён' : 'ждём «Старт» у бота')} · ${contactHtml('subscription', x.id, x.contact)} · до ${date(x.expires_at)}</small></div><span class="cab-chip">${x.active === false ? 'Отключена' : 'Отправлено: ' + D.inbox.outboxFor(x.id).length}</span></div>`).join('') : '<div class="cab-empty">Подписок пока нет.</div>',
      outbox: outbox.length ? outbox.slice(0, 100).map(o => `<div class="cab-tr"><div><b>${o.channel === 'email' ? 'E-mail' : 'Telegram'} → ${contactHtml('outbox', o.id, o.to)}</b><small>${dateTime(o.created_at)}</small><pre class="cab-msg">${esc(o.text)}</pre></div><span class="cab-chip">${o.demo ? 'демо' : esc(o.status)}</span></div>`).join('') + dev('Прототип: сообщения не отправляются, а только складываются в очередь. На сервере очередь разбирает marketplace-app/workers/notify-subscriptions.mjs: Telegram Bot API и почтовый сервер (SMTP).') : '<div class="cab-empty">Сообщений пока нет.</div>'
    }[tab];
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Обращения</p><h1>Вопросы и отзывы</h1></div>
      <div class="cab-tabs">${tabs.map(([k, t, n]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'active' : ''}">${t} <i>${n}</i></button>`).join('')}</div>
      <div class="cab-table">${body}</div>`;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { el.dataset.tab = b.dataset.tab; VIEWS.inbox(el); });
    el.querySelectorAll('.cab-tr[data-id]').forEach(row => {
      row.querySelector('[data-pub]')?.addEventListener('click', async () => { if (await act(() => D.inbox.setReview(row.dataset.id, 'published'), 'Отзыв опубликован')) render(); });
      row.querySelector('[data-rej]')?.addEventListener('click', async () => { if (await act(() => D.inbox.setReview(row.dataset.id, 'rejected'), 'Отзыв отклонён')) render(); });
      row.querySelector('[data-done]')?.addEventListener('click', async () => { await act(() => D.inbox.setQuestion(row.dataset.id, 'done')); render(); });
    });
  };

  // ---- администратор
  VIEWS.users = (el, me) => {
    const list = D.staff.users();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Пользователи</p><h1>Пользователи <i class="cab-count">${list.length}</i></h1></div>
      <div class="cab-table">${list.map(u => `<div class="cab-tr ${u.blocked_at ? 'muted' : ''}" data-id="${u.id}"><div><b>${esc(u.display_name)}</b><small>${contactHtml('user', u.id, [phoneFmt(u.phone), u.email].filter(Boolean).join(' '))} · с ${date(u.created_at)}${u.blocked_at ? ' · заблокирован' : ''}</small></div>
        <select data-role ${u.id === me.id ? 'disabled' : ''}>${Object.entries(ROLE).map(([k, t]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${u.id !== me.id ? `<button type="button" class="cab-link ${u.blocked_at ? '' : 'danger'}" data-block>${u.blocked_at ? 'Разблокировать' : 'Заблокировать'}</button>` : '<span class="cab-muted">это вы</span>'}</div>`).join('')}</div>`;
    el.querySelectorAll('.cab-tr[data-id]').forEach(row => {
      const id = row.dataset.id; const u = list.find(x => x.id === id);
      row.querySelector('[data-role]').onchange = async e => { await act(() => D.staff.setRole(id, e.target.value), 'Роль изменена'); render(); };
      row.querySelector('[data-block]')?.addEventListener('click', async () => { await act(() => D.staff.setBlocked(id, !u.blocked_at), u.blocked_at ? 'Разблокирован' : 'Заблокирован'); render(); });
    });
  };
  VIEWS.platform = (el) => {
    const s = D.staff.settings();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Объявления Takuhakobu</p><h1>Настройки сервиса</h1></div>
      <form class="market-form cab-form" id="platform-form">
        <fieldset><legend>Публикация</legend><div class="form-row"><label>Срок публикации, дней<input name="listing_lifetime_days" type="number" min="1" max="365" value="${s.listing_lifetime_days}"></label><label>Минимум фото<input name="min_images" type="number" min="0" max="50" value="${s.min_images}"></label><label>Минимум фото, запчасти<input name="min_images_part" type="number" min="0" max="50" value="${s.min_images_part ?? 1}"></label><label>Максимум фото<input name="max_images" type="number" min="1" max="50" value="${s.max_images}"></label></div></fieldset>
        <fieldset><legend>Плата за размещение</legend><label class="cab-check"><input type="checkbox" disabled><span>Платное размещение — выключено. Включается только отдельным решением владельца после подключения платёжной системы.</span></label></fieldset>
        <button class="button primary" type="submit">Сохранить</button></form>`;
    el.querySelector('#platform-form').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.currentTarget); await act(() => D.staff.updateSettings({ listing_lifetime_days: Number(f.get('listing_lifetime_days')), min_images: Number(f.get('min_images')), min_images_part: Number(f.get('min_images_part')), max_images: Number(f.get('max_images')) }), 'Настройки сохранены'); };
  };
  VIEWS.audit = (el) => {
    const list = D.staff.audit();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Журнал</p><h1>Журнал действий</h1></div>
      <div class="cab-table">${list.length ? list.map(e => `<div class="cab-tr"><div><b>${esc(e.action)}</b><small>${dateTime(e.created_at)} · ${esc(e.actor?.display_name || 'система')} · ${esc(e.entity_type)}</small></div></div>`).join('') : '<div class="cab-empty">Записей пока нет.</div>'}</div>`;
  };

  // ---- общие разделы
  VIEWS.notifications = (el) => {
    const list = D.notifications.list();
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Уведомления</p><h1>Уведомления</h1>${list.some(n => !n.read_at) ? '<button class="button ghost" type="button" data-read>Отметить всё прочитанным</button>' : ''}</div>
      <div class="cab-table">${list.length ? list.map(n => `<a class="cab-tr ${n.read_at ? 'muted' : ''}" href="#${esc(n.link || 'overview')}"><div><b>${esc(n.text)}</b><small>${dateTime(n.created_at)}</small></div>${n.read_at ? '' : '<span class="cab-dot"></span>'}</a>`).join('') : '<div class="cab-empty">Уведомлений нет.</div>'}</div>`;
    el.querySelector('[data-read]')?.addEventListener('click', async () => { await act(() => D.notifications.readAll()); render(); });
  };
  VIEWS.profile = (el, u) => {
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Профиль</p><h1>Профиль</h1></div>
      <form class="market-form cab-form" id="profile-form">
        <div class="form-row"><label>Имя<input name="display_name" value="${esc(u.display_name)}" required maxlength="80"></label><label>Город<input name="city" value="${esc(u.city || '')}" maxlength="80"></label></div>
        <div class="form-row"><label>Телефон<input value="${esc(phoneFmt(u.phone) || 'не указан')}" readonly></label><label>Почта<input value="${esc(u.email || 'не указана')}" readonly></label></div>
        <label>Telegram (без @)<input name="telegram" value="${esc(u.telegram || '')}" maxlength="32" placeholder="username"></label>
        <label class="cab-check"><input type="checkbox" name="show_phone" ${u.show_phone ? 'checked' : ''}><span>Показывать телефон в объявлениях вошедшим пользователям</span></label>
        <p class="cab-muted">Телефон и почта меняются с подтверждением кодом — эта функция появится вместе с сервером.</p>
        <p class="cab-error" role="alert"></p><button class="button primary" type="submit">Сохранить</button></form>`;
    const form = el.querySelector('#profile-form');
    form.onsubmit = async e => { e.preventDefault(); const f = new FormData(form); try { await D.profile.update({ display_name: String(f.get('display_name')).trim(), city: String(f.get('city') || '').trim(), telegram: String(f.get('telegram') || '').trim().replace(/^@/, '') || null, show_phone: !!f.get('show_phone') }); toast('Сохранено'); render(); } catch (err) { form.querySelector('.cab-error').textContent = err.userMessage || err.message; } };
  };
  VIEWS.settings = (el, u) => {
    const p = u.notify_prefs || {};
    const tgInfo = D.telegram ? D.telegram.info() : { enabled: false };
    const tgCard = () => !tgInfo.enabled ? '' : `<div class="cab-card" id="tg-card"><h3>Уведомления в Telegram</h3>${tgInfo.linked
      ? `<p>Telegram подключён${tgInfo.bot ? ' — бот @' + esc(tgInfo.bot) : ''}. Уведомления кабинета и коды входа приходят туда.${tgInfo.muted ? ' Сейчас уведомления выключены командой /stop — включить: /start в боте.' : ''}</p><button class="button ghost" type="button" data-tg-unlink>Отключить Telegram</button>`
      : `<p>Подключите бота${tgInfo.bot ? ' @' + esc(tgInfo.bot) : ''} — уведомления по заявкам и объявлениям будут приходить в Telegram.</p><button class="button ghost" type="button" data-tg-link>Подключить Telegram</button>`}</div>`;
    const mxInfo = D.max ? D.max.info() : { enabled: false };
    const MX_POLICY = TK.url('legal/privacy/') + '#max';
    const mxCard = () => !mxInfo.enabled ? '' : `<div class="cab-card" id="max-card"><h3>Уведомления в MAX</h3>${mxInfo.linked
      ? `<p>MAX подключён${mxInfo.bot ? ' — бот ' + esc(mxInfo.bot) : ''}. В MAX приходят только короткие уведомления без подробностей — их видно здесь, в кабинете.${mxInfo.muted ? ' Сейчас уведомления выключены командой /stop — включить: /start в боте.' : ''}</p>
        ${mxInfo.codesAllowed ? `<label class="cab-check"><input type="checkbox" data-max-codes ${mxInfo.codes ? 'checked' : ''} ${mxInfo.phoneConfirmed ? '' : 'disabled'}><span>Присылать в MAX коды для входа на сайт${mxInfo.phoneConfirmed ? '' : ' — сначала подтвердите номер в боте: кнопка «Поделиться контактом»'}</span></label>` : '<p class="cab-muted">Коды для входа сотрудникам в MAX не отправляются — только на почту или в Telegram.</p>'}
        <button class="button ghost" type="button" data-max-unlink>Отключить MAX</button>`
      : `<p>Можно получать короткие уведомления по заявкам и объявлениям в мессенджере MAX${mxInfo.bot ? ' (бот ' + esc(mxInfo.bot) + ')' : ''}. Подключение — по желанию: без него сайт работает полностью.</p>
        <label class="cab-check"><input type="checkbox" data-max-consent><span>Согласен получать уведомления через мессенджер MAX. Понимаю, что MAX принадлежит другой компании (ООО «МАХ»), которая самостоятельно обрабатывает данные в своём сервисе, — <a class="cab-link-inline" href="${MX_POLICY}" target="_blank" rel="noopener">подробнее</a>.</span></label>
        <button class="button ghost" type="button" data-max-link disabled>Подключить MAX</button>`}</div>`;
    const box = (k, t) => `<label class="cab-check"><input type="checkbox" name="${k}" ${p[k] ? 'checked' : ''}><span>${t}</span></label>`;
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Настройки</p><h1>Настройки</h1></div>
      <form class="market-form cab-form" id="notify-form"><fieldset><legend>Уведомления</legend>${box('messages', 'Новые сообщения')}${box('moderation', 'Результаты модерации объявлений')}${box('import_requests', 'Статус заявок на подбор')}${box('saved_searches', 'Новые объявления по сохранённым поискам')}</fieldset><button class="button primary" type="submit">Сохранить</button></form>
      ${mxCard()}
      ${tgCard()}
      <div class="cab-card danger"><h3>Удалить профиль</h3><p>Имя и контакты будут стёрты, объявления сняты с публикации. Переписка и история сделок останутся обезличенными — так требует закон.</p><button class="button ghost" type="button" data-delete>Удалить профиль</button></div>`;
    el.querySelector('#notify-form').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.currentTarget); await act(() => D.profile.update({ notify_prefs: { messages: !!f.get('messages'), moderation: !!f.get('moderation'), import_requests: !!f.get('import_requests'), saved_searches: !!f.get('saved_searches') } }), 'Сохранено'); };
    const tgLink = el.querySelector('[data-tg-link]');
    if (tgLink) tgLink.onclick = async () => { try { tgLink.disabled = true; const r = await D.telegram.link(); el.querySelector('#tg-card').innerHTML = `<h3>Уведомления в Telegram</h3><p>Откройте бота и нажмите «Старт». Ссылка действует 30 минут. После этого обновите страницу.</p><a class="button primary" href="${esc(r.url)}" target="_blank" rel="noopener">Открыть бота</a>`; } catch (e) { tgLink.disabled = false; toast(e.userMessage || e.message, true); } };
    const mxLink = el.querySelector('[data-max-link]'), mxConsent = el.querySelector('[data-max-consent]');
    if (mxConsent && mxLink) mxConsent.onchange = () => { mxLink.disabled = !mxConsent.checked; };
    if (mxLink) mxLink.onclick = async () => { if (!mxConsent || !mxConsent.checked) return; try { mxLink.disabled = true; const r = await D.max.link(true); el.querySelector('#max-card').innerHTML = `<h3>Уведомления в MAX</h3><p>Откройте бота, нажмите «Начать», затем «Поделиться контактом». Ссылка действует 30 минут. После этого обновите страницу.</p><a class="button primary" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Открыть бота в MAX</a>`; } catch (e) { mxLink.disabled = false; toast(e.userMessage || e.message, true); } };
    const mxCodes = el.querySelector('[data-max-codes]');
    if (mxCodes) mxCodes.onchange = async () => { const on = mxCodes.checked; if (!(await act(() => D.max.codes(on), on ? 'Коды входа будут приходить в MAX' : 'Коды входа в MAX выключены'))) mxCodes.checked = !on; };
    const mxUnlink = el.querySelector('[data-max-unlink]');
    if (mxUnlink) mxUnlink.onclick = () => act(() => D.max.unlink(), 'MAX отключён');
    const tgUnlink = el.querySelector('[data-tg-unlink]');
    if (tgUnlink) tgUnlink.onclick = () => act(() => D.telegram.unlink(), 'Telegram отключён');
    el.querySelector('[data-delete]').onclick = () => confirmBox('Удалить профиль без возможности восстановления?', 'Удалить профиль', async () => { await act(() => D.profile.remove()); location.hash = ''; render(); toast('Профиль удалён'); });
  };

  // ---- загрузка объявлений из файла (салоны и Takuhakobu)
  const FEED_COLUMNS = [
    ['external_id', 'Номер в учёте', 'Обязательно. Ваш номер/артикул мотоцикла — по нему объявление обновляется при повторной загрузке', 'A-1024'],
    ['vin', 'VIN / номер рамы', 'Желательно. По нему сайт находит дубликаты и отличает одинаковые модели', 'RN34-1234567'],
    ['brand', 'Марка', 'Обязательно. Как в справочнике: Honda, Yamaha, BMW…', 'Honda'],
    ['model', 'Модель', 'Обязательно', 'CB1000R'],
    ['year', 'Год', 'Обязательно', '2020'],
    ['price', 'Цена', 'Обязательно, в рублях', '650000'],
    ['mileage_km', 'Пробег', 'км', '12000'],
    ['no_rf_mileage', 'Без пробега по РФ', 'да / нет', 'нет'],
    ['engine_cc', 'Объём', 'см³', '998'],
    ['category', 'Класс', 'Спорт, Нейкед, Круизер…', 'Нейкед'],
    ['color', 'Цвет', '', 'Чёрный'],
    ['condition', 'Состояние', 'новый / с пробегом', 'с пробегом'],
    ['documents', 'Документы', 'ЭПТС / ПТС / японские / нет', 'ЭПТС'],
    ['docs_ok', 'Документы в порядке', 'да / нет', 'да'],
    ['track_only', 'Без ПТС / только для трека', 'да / нет', 'нет'],
    ['customs_cleared', 'Растаможен', 'да / нет', 'да'],
    ['location', 'Где находится', 'Россия / Япония', 'Россия'],
    ['city', 'Город', 'Обязательно', 'Хабаровск'],
    ['negotiable', 'Торг', 'да / нет', 'нет'],
    ['title', 'Заголовок', 'Если пусто — «Марка Модель, год»', ''],
    ['description', 'Описание', 'От 20 символов для публикации', 'Обслужен, новая резина'],
    ['photo_urls', 'Фото', 'Ссылки на фото через «|». Не меньше 5 для публикации', 'https://…/1.jpg|https://…/2.jpg']
  ];
  const FEED_CAR = [
    ['external_id', 'Номер в учёте', 'Обязательно. Ваш номер/артикул автомобиля — по нему объявление обновляется при повторной загрузке', 'C-2001'],
    ['vin', 'VIN', 'Желательно. 17 знаков, без пробелов. По нему сайт находит дубликаты', 'JTMHV05J004123456'],
    ['brand', 'Марка', 'Обязательно. Как в справочнике: Toyota, Subaru, Nissan…', 'Toyota'],
    ['model', 'Модель', 'Обязательно', 'Alphard'],
    ['trim', 'Комплектация', 'По желанию', 'Hybrid Executive Lounge'],
    ['year', 'Год', 'Обязательно', '2019'],
    ['price', 'Цена', 'Обязательно, в рублях', '3590000'],
    ['mileage_km', 'Пробег', 'км', '48000'],
    ['no_rf_mileage', 'Без пробега по РФ', 'да / нет', 'нет'],
    ['engine_cc', 'Объём', 'см³', '2494'],
    ['hp', 'Мощность', 'л.с.', '182'],
    ['body', 'Тип кузова', 'Обязательно: Седан, Хэтчбек, Универсал, Кроссовер, Внедорожник, Минивэн, Купе, Родстер, Пикап, Фургон', 'Минивэн'],
    ['fuel', 'Топливо', 'Обязательно: Бензин, Дизель, Гибрид, Электро, Газ', 'Гибрид'],
    ['transmission', 'Коробка передач', 'Обязательно: Автомат, Механика, Вариатор, Робот', 'Вариатор'],
    ['drive', 'Привод', 'Обязательно: Передний, Задний, Полный', 'Полный'],
    ['steering', 'Руль', 'Обязательно: Правый или Левый', 'Правый'],
    ['owners', 'Владельцев', '1, 2, 3 или 4 (четыре и более)', '1'],
    ['color', 'Цвет', '', 'Белый перламутр'],
    ['condition', 'Состояние', 'новый / с пробегом', 'с пробегом'],
    ['documents', 'Документы', 'ЭПТС / ПТС / японские / нет', 'ЭПТС'],
    ['docs_ok', 'Документы в порядке', 'да / нет', 'да'],
    ['customs_cleared', 'Растаможен', 'да / нет', 'да'],
    ['location', 'Где находится', 'Россия / Япония', 'Россия'],
    ['city', 'Город', 'Обязательно', 'Владивосток'],
    ['negotiable', 'Торг', 'да / нет', 'нет'],
    ['title', 'Заголовок', 'Если пусто — «Марка Модель, год»', ''],
    ['description', 'Описание', 'От 20 символов для публикации', 'Привезён с аукциона, оценка 4.5, без окрасов'],
    ['photo_urls', 'Фото', 'Ссылки на фото через «|». Не меньше 5 для публикации', 'https://…/1.jpg|https://…/2.jpg']
  ];
  const FEED_PART = [
    ['external_id', 'Номер в учёте', 'Обязательно. Артикул на вашем складе — по нему объявление обновляется при повторной загрузке', 'P-501'],
    ['part_name', 'Название', 'Обязательно', 'Тормозные колодки передние'],
    ['part_category', 'Категория', 'Обязательно: Двигатель, Трансмиссия и привод, Подвеска и тормоза, Кузов и оптика, Электрика и приборы, Выхлоп, Колёса и шины, Салон и сиденья, Экипировка и аксессуары, Масла и расходники, Другое', 'Подвеска и тормоза'],
    ['oem_no', 'Каталожный номер', 'OEM-номер детали, желательно', '04465-0K290'],
    ['part_condition', 'Состояние', 'новая / б/у / контрактная', 'новая'],
    ['part_origin', 'Происхождение', 'оригинал / аналог', 'оригинал'],
    ['quantity', 'Количество', 'шт.', '4'],
    ['fits_vehicle', 'Подходит к', 'мототехника или авто', 'авто'],
    ['fits_brand', 'Марка техники', 'К какой марке подходит', 'Toyota'],
    ['fits_model', 'Модель техники', 'К какой модели подходит', 'Hilux'],
    ['fits_year_from', 'Год от', 'С какого года выпуска техники', '2015'],
    ['fits_year_to', 'Год до', 'По какой год выпуска техники', '2022'],
    ['price', 'Цена', 'Обязательно, в рублях за штуку', '6900'],
    ['location', 'Где находится', 'Россия / Япония', 'Россия'],
    ['city', 'Город', 'Обязательно', 'Хабаровск'],
    ['negotiable', 'Торг', 'да / нет', 'нет'],
    ['title', 'Заголовок', 'Если пусто — «Название для Марка Модель»', ''],
    ['description', 'Описание', 'От 20 символов для публикации', 'Оригинальный комплект, новые, в упаковке'],
    ['photo_urls', 'Фото', 'Ссылки на фото через «|». Для запчастей достаточно 2', 'https://…/1.jpg|https://…/2.jpg']
  ];
  const FEED_KINDS = { moto: ['Мотоциклы', FEED_COLUMNS], car: ['Автомобили', FEED_CAR], part: ['Запчасти', FEED_PART] };
  // тип файла определяем по столбцам: есть «Название» — запчасти; есть «Тип кузова» или «Топливо» — автомобили; иначе мотоциклы
  const feedKindOf = keys => keys.includes('part_name') ? 'part' : (keys.includes('body') || keys.includes('fuel') || keys.includes('transmission')) ? 'car' : 'moto';
  const norm = v => String(v ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9_]/g, '');
  const HEADER_ALIASES = Object.fromEntries([...FEED_COLUMNS, ...FEED_CAR, ...FEED_PART.filter(c => c[0] !== 'part_condition')].flatMap(([key, ru]) => [[norm(key), key], [norm(ru), key]]).concat([['артикул', 'external_id'], ['номер', 'external_id'], ['id', 'external_id'], ['объем', 'engine_cc'], ['фотографии', 'photo_urls'], ['photos', 'photo_urls'], ['место', 'location'], ['номеррамы', 'vin'], ['годот', 'fits_year_from'], ['годдо', 'fits_year_to'], ['part_condition', 'part_condition'], ['partcondition', 'part_condition'], ['тип', 'kind'], ['владельцев', 'owners'], ['мощностьлс', 'hp'], ['название', 'part_name'], ['номердетали', 'oem_no'], ['oem', 'oem_no'], ['рама', 'vin'], ['frame', 'vin'], ['framenumber', 'vin']]));
  function parseCsv(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const delim = [';', '\t', ','].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  function parseXml(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML-файл повреждён или имеет неверный формат.');
    const items = [...doc.querySelectorAll('listing, Ad, ad, offer, item')];
    if (!items.length) throw new Error('В XML не найдены элементы <listing>.');
    return items.map(item => { const r = {}; [...item.children].forEach(ch => { const k = HEADER_ALIASES[norm(ch.tagName)]; if (k) r[k] = k === 'photo_urls' && ch.children.length ? [...ch.children].map(x => x.getAttribute('url') || x.textContent.trim()).join('|') : ch.textContent.trim(); }); return r; });
  }
  const yes = v => /^(да|yes|y|1|true|есть|\+)$/i.test(String(v || '').trim());
  function motoListing(raw) {
    const brandName = String(raw.brand || '').trim();
    const brand = moto.brands.find(b => norm(b.name) === norm(brandName) || norm(b.title) === norm(brandName) || b.aliases.some(a => norm(a) === norm(brandName)));
    if (!brand) throw new Error(brandName ? `марка «${brandName}» не из справочника` : 'не указана марка');
    const modelName = String(raw.model || '').trim();
    const m = moto.models.find(x => x.brand === brand.name && norm(x.model) === norm(modelName)) || moto.models.find(x => x.brand === brand.name && modelName && norm(x.model).startsWith(norm(modelName)));
    const num = v => { const n = String(v ?? '').replace(/[^\d]/g, ''); return n === '' ? null : Number(n); };
    const doc = norm(raw.documents);
    return {
      external_id: String(raw.external_id || '').trim(), vin: String(raw.vin || '').trim(),
      brand: brand.name, model: m ? m.model : modelName, model_id: m ? m.id : null,
      category: String(raw.category || m?.category || '').trim(), year: num(raw.year), price: num(raw.price),
      mileage_km: num(raw.mileage_km), engine_cc: num(raw.engine_cc) ?? (m?.engine || null), color: String(raw.color || '').trim(),
      condition: /нов|new/.test(norm(raw.condition)) ? 'new' : 'used',
      documents: /эптс|epts/.test(doc) ? 'epts' : /птс|pts/.test(doc) ? 'pts_paper' : /япон|foreign|jp/.test(doc) ? 'foreign' : /нет|без|none/.test(doc) ? 'none' : 'epts',
      customs_cleared: raw.customs_cleared === undefined || raw.customs_cleared === '' ? true : yes(raw.customs_cleared),
      in_russia: !/япон|japan|jp/.test(norm(raw.location)), city: String(raw.city || '').trim(),
      price_negotiable: yes(raw.negotiable), no_rf_mileage: yes(raw.no_rf_mileage), docs_ok: yes(raw.docs_ok), track_only: yes(raw.track_only), title: String(raw.title || '').trim(), description: String(raw.description || '').trim(),
      photos: String(raw.photo_urls || '').split(/[|\n]/).map(x => x.trim()).filter(x => /^(https?:|data:image|assets\/)/.test(x))
    };
  }
  // Чтение .xlsx без библиотек: файл — это zip с XML внутри (распаковка штатной DecompressionStream).
  async function unzip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), td = new TextDecoder();
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Файл Excel повреждён.');
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = {};
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + elen + clen;
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), raw = u8.subarray(start, start + csize);
      files[name] = async () => {
        if (method === 0) return td.decode(raw);
        if (method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('Браузер не смог открыть файл Excel. Сохраните его как CSV.');
        const out = new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
        return td.decode(await out.arrayBuffer());
      };
    }
    return files;
  }
  async function readXlsxTable(buf) {
    const files = await unzip(buf), xml = async n => files[n] ? new DOMParser().parseFromString(await files[n](), 'application/xml') : null;
    const wbk = await xml('xl/workbook.xml'), rels = await xml('xl/_rels/workbook.xml.rels');
    if (!wbk || !rels) throw new Error('Это не файл Excel (.xlsx).');
    const target = {}; [...rels.getElementsByTagName('Relationship')].forEach(r => { target[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); });
    const sheets = [...wbk.getElementsByTagName('sheet')].map(s => ({ name: s.getAttribute('name'), file: target[s.getAttribute('r:id')] || target[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] })).filter(s => s.file && files[s.file]);
    const sst = await xml('xl/sharedStrings.xml');
    const strings = sst ? [...sst.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
    const col = ref => [...ref.replace(/\d+/g, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const tables = [];
    for (const sh of sheets) {
      const doc = await xml(sh.file), rows = [];
      [...doc.getElementsByTagName('row')].forEach(r => {
        const cells = [];
        [...r.getElementsByTagName('c')].forEach((c, i) => {
          const ref = c.getAttribute('r'), idx = ref ? col(ref) : i, t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
          cells[idx] = t === 's' ? (strings[+v?.textContent] ?? '') : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : (v ? v.textContent : '');
        });
        rows.push(Array.from(cells, x => x ?? ''));
      });
      tables.push({ name: sh.name, rows: rows.filter(r => r.some(c => String(c).trim() !== '')) });
    }
    // нужный лист — тот, где в первой строке есть «Номер в учёте» и «Марка»; лист «Объявления» в приоритете
    const ok = t => { const k = (t.rows[0] || []).map(h => HEADER_ALIASES[norm(h)]); return k.includes('external_id') && (k.includes('brand') || k.includes('part_name')); };
    const found = tables.find(t => ok(t) && norm(t.name) === 'объявления') || tables.find(ok);
    if (!found) throw new Error('В файле Excel не найден лист со столбцами «Номер в учёте» и «Марка» (для запчастей — «Название»). Возьмите шаблон.');
    return found.rows;
  }
  const pickFrom = (list, v) => { const t = norm(v); return t ? (list.find(x => norm(x) === t) || '') : ''; };
  const numOf = v => { const n = String(v ?? '').replace(/[^\d]/g, ''); return n === '' ? null : Number(n); };
  const commonOf = raw => {
    const doc = norm(raw.documents);
    return {
      external_id: String(raw.external_id || '').trim(), price: numOf(raw.price), city: String(raw.city || '').trim(),
      in_russia: !/япон|japan|jp/.test(norm(raw.location)), price_negotiable: yes(raw.negotiable), no_rf_mileage: yes(raw.no_rf_mileage), docs_ok: yes(raw.docs_ok),
      title: String(raw.title || '').trim(), description: String(raw.description || '').trim(),
      photos: String(raw.photo_urls || '').split(/[|\n]/).map(x => x.trim()).filter(x => /^(https?:|data:image|assets\/)/.test(x)),
      _doc: doc
    };
  };
  function carListing(raw) {
    const V = window.TK_VEHICLES || { carBrands: [], carModels: {}, fields: {} }, F = V.fields || {};
    const brandName = String(raw.brand || '').trim();
    const brand = V.carBrands.find(b => norm(b) === norm(brandName));
    if (!brand) throw new Error(brandName ? `марка «${brandName}» не из справочника автомобилей` : 'не указана марка');
    const modelName = String(raw.model || '').trim(), models = (V.carModels && V.carModels[brand]) || [];
    const model = models.find(m => norm(m) === norm(modelName)) || modelName;
    const c = commonOf(raw), doc = c._doc; delete c._doc;
    return { ...c, kind: 'car', vin: String(raw.vin || '').trim(), brand, model, trim: String(raw.trim || '').trim(), year: numOf(raw.year),
      mileage_km: numOf(raw.mileage_km), engine_cc: numOf(raw.engine_cc), hp: numOf(raw.hp), color: String(raw.color || '').trim(),
      body: pickFrom(F.body || [], raw.body), fuel: pickFrom(F.fuel || [], raw.fuel), transmission: pickFrom(F.transmission || [], raw.transmission),
      drive: pickFrom(F.drive || [], raw.drive), steering: pickFrom(F.steering || [], raw.steering) || 'Правый',
      owners: numOf(raw.owners) ? String(Math.min(4, numOf(raw.owners))) : '',
      condition: /нов|new/.test(norm(raw.condition)) ? 'new' : 'used',
      documents: /эптс|epts/.test(doc) ? 'epts' : /птс|pts/.test(doc) ? 'pts_paper' : /япон|foreign|jp/.test(doc) ? 'foreign' : /нет|без|none/.test(doc) ? 'none' : 'epts',
      customs_cleared: raw.customs_cleared === undefined || raw.customs_cleared === '' ? true : yes(raw.customs_cleared) };
  }
  function partListing(raw) {
    const V = window.TK_VEHICLES || { fields: {} }, F = V.fields || {};
    const c = commonOf(raw); delete c._doc;
    const cond = norm(raw.part_condition), origin = norm(raw.part_origin), veh = norm(raw.fits_vehicle);
    return { ...c, kind: 'part', part_name: String(raw.part_name || '').trim(), part_category: pickFrom(F.partCategory || [], raw.part_category),
      oem_no: String(raw.oem_no || '').toUpperCase().replace(/[^A-Z0-9\-]/g, ''),
      part_condition: /контракт|contract/.test(cond) ? 'contract' : /нов|new/.test(cond) ? 'new' : 'used',
      part_origin: /оригин|oem/.test(origin) ? 'oem' : /аналог|analog/.test(origin) ? 'analog' : 'unknown',
      quantity: numOf(raw.quantity) || 1, fits_vehicle: /авто|car/.test(veh) ? 'car' : /мото|moto/.test(veh) ? 'moto' : '',
      fits_brand: String(raw.fits_brand || '').trim(), fits_model: String(raw.fits_model || '').trim(),
      fits_year_from: numOf(raw.fits_year_from), fits_year_to: numOf(raw.fits_year_to) };
  }
  function toListing(raw, kind = 'moto') {
    if (kind === 'car') return carListing(raw);
    if (kind === 'part') return partListing(raw);
    return { ...motoListing(raw), kind: 'moto' };
  }
  async function readFileText(file) {
    const buf = await file.arrayBuffer();
    let text = new TextDecoder('utf-8').decode(buf);
    if (text.includes('\uFFFD')) text = new TextDecoder('windows-1251').decode(buf); // Excel в Windows часто сохраняет CSV в 1251
    return text;
  }
  function templateCsv() {
    const q = v => /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    return '﻿' + [FEED_COLUMNS.map(c => c[1]).join(';'), FEED_COLUMNS.map(c => q(c[3])).join(';'), ['A-1025', 'Yamaha', 'MT-09', '2021', '890000', '8400', '890', 'Нейкед', 'Синий', 'с пробегом', 'ЭПТС', 'да', 'Япония', 'Хабаровск', 'да', '', 'Мотоцикл в Японии, поставка под заказ', ''].map(q).join(';')].join('\r\n') + '\r\n';
  }
  let feedPreview = null;
  let newApiKey = null;
  VIEWS.feed = (el) => {
    const d = D.dealer.mine();
    const srv = !!(D.server && D.dealer.feeds);
    const feeds = srv ? D.dealer.feeds() : [];
    const api = srv ? D.dealer.apiInfo() : null;
    const origin = location.origin;
    const feedRow = f => `<div class="cab-tr" data-feed="${esc(f.id)}"><div><b>${esc(f.url)}</b><small>каждые ${f.interval_hours} ч · ${f.enabled ? 'включена' : 'выключена'}${f.remove_missing ? ' · снимает отсутствующие' : ''}${f.last_run_at ? ' · последний запуск ' + dateTime(f.last_run_at) : ' · ещё не запускалась'}</small>${f.last_message ? `<small class="${f.last_status === 'failed' ? 'cab-bad' : ''}">${f.last_status === 'failed' ? 'Ошибка: ' : 'Итог: '}${esc(f.last_message)}</small>` : ''}</div><div class="cab-row-actions"><button type="button" data-feed-run>Запустить сейчас</button><button type="button" data-feed-toggle>${f.enabled ? 'Выключить' : 'Включить'}</button><button type="button" data-feed-del>Удалить</button></div></div>`;
    const autoHtml = () => !srv ? dev('Автозагрузка по ссылке и API работают на сервере сайта — в этом предпросмотре их нет.') : `
      <h2 class="cab-sub">Автозагрузка по ссылке</h2>
      <div class="cab-card"><p>Укажите адрес файла (CSV, XML или JSON) — сайт будет сам забирать его по расписанию и обновлять объявления так же, как при загрузке файла вручную. Ссылка должна начинаться с https://.</p>
        <div class="cab-table">${feeds.map(feedRow).join('') || '<p class="cab-muted">Ссылок пока нет.</p>'}</div>
        <form class="market-form" id="feed-url-form"><div class="form-row"><label>Ссылка на файл<input name="url" type="url" required maxlength="1000" placeholder="https://ваш-сайт.ru/export/moto.xml"></label><label>Как часто забирать<select name="interval_hours"><option value="1">каждый час</option><option value="3">каждые 3 часа</option><option value="6" selected>каждые 6 часов</option><option value="24">раз в сутки</option></select></label></div>
          <label class="cab-check"><input type="checkbox" name="submit" checked><span>Сразу отправлять на модерацию объявления с фото и описанием</span></label>
          <label class="cab-check"><input type="checkbox" name="remove_missing"><span>Снимать с публикации объявления, которых больше нет в файле</span></label>
          ${publicConsentBox('feed-url-public')}
          <p class="cab-error" role="alert"></p><button class="button primary" type="submit">Подключить ссылку</button></form></div>
      <h2 class="cab-sub">API для вашей программы</h2>
      <div class="cab-card"><p>Ваша учётная система может сама отправлять объявления на сайт. Объявления попадают в ту же базу и проходят ту же модерацию; повторная отправка с тем же номером в учёте обновляет объявление.</p>
        ${newApiKey ? `<p class="cab-note"><b>Ваш ключ (показывается один раз — сохраните):</b><br><code class="cab-code-line">${esc(newApiKey)}</code></p>` : api ? `<p>Ключ создан ${dateTime(api.created_at)}: <code>${esc(api.prefix)}…</code>${api.last_used_at ? ' · последнее обращение ' + dateTime(api.last_used_at) : ' · ещё не использовался'}</p>` : '<p class="cab-muted">Ключа пока нет.</p>'}
        <div class="cab-actions"><button class="button ghost" type="button" data-api-create>${api ? 'Выпустить новый ключ (старый перестанет работать)' : 'Создать ключ'}</button>${api ? '<button class="button ghost" type="button" data-api-revoke>Отозвать ключ</button>' : ''}</div>
        <p class="cab-muted">Отправка объявлений: <code>POST ${esc(origin)}/api/v1/listings</code>, заголовки <code>Authorization: Bearer ваш_ключ</code> и <code>Content-Type: application/json</code>.<br>Тело: <code>{ "listings": [ { "external_id": "A-1024", "brand": "Honda", "model": "CB1000R", "year": 2020, "price": 650000, "city": "Хабаровск", "mileage_km": 12000, "description": "…", "photos": ["https://…/1.jpg"] } ], "submit": true, "remove_missing": false }</code><br>Поля те же, что столбцы файла ниже (английские названия). Список своих объявлений и их статусы: <code>GET ${esc(origin)}/api/v1/listings</code> с тем же заголовком. До 2000 объявлений за запрос, до 60 запросов в час.</p></div>`;
    const rowsHtml = !feedPreview ? '' : `<div class="cab-card"><h3>Проверка файла «${esc(feedPreview.name)}»</h3>
      <p>Строк: <b>${feedPreview.rows.length}</b> · готовы: <b>${feedPreview.rows.filter(r => !r.error).length}</b> · с ошибками: <b>${feedPreview.rows.filter(r => r.error).length}</b></p>
      <div class="cab-feed-table"><table><thead><tr><th>№</th><th>Номер</th><th>Мотоцикл</th><th>Год</th><th>Цена</th><th>Фото</th><th>Проверка</th></tr></thead><tbody>
      ${feedPreview.rows.map((r, i) => `<tr class="${r.error ? 'bad' : r.warn ? 'warn' : ''}"><td>${i + 2}</td><td>${esc(r.data?.external_id || '')}</td><td>${esc(r.data ? (r.data.kind === 'part' ? r.data.part_name : r.data.brand + ' ' + r.data.model) : '')}</td><td>${esc(r.data?.year || '')}</td><td>${r.data?.price ? rub(r.data.price) : ''}</td><td>${r.data?.photos.length ?? ''}</td><td>${esc(r.error || r.warn || 'ок')}</td></tr>`).join('')}</tbody></table></div>
      <label class="cab-check"><input type="checkbox" id="feed-submit" checked><span>Сразу отправить на модерацию строки с фото и описанием (остальные сохранятся черновиками)</span></label>
      <label class="cab-check"><input type="checkbox" id="feed-remove"><span>Снять с публикации объявления салона, которых нет в файле (если продали)</span></label>
      ${publicConsentBox('feed-public')}
      <div class="cab-actions"><button class="button primary" type="button" data-feed-import ${feedPreview.rows.some(r => !r.error) ? '' : 'disabled'}>Загрузить ${feedPreview.rows.filter(r => !r.error).length} объявлений</button><button class="button ghost" type="button" data-feed-cancel>Отмена</button></div></div>`;
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Загрузка объявлений</p><h1>Загрузка из файла</h1></div>
      <div class="cab-card"><p>Выгрузите технику из своей учётной системы или Excel в файл и загрузите сюда. Повторная загрузка того же файла <b>обновит</b> объявления (по столбцу «Номер в учёте»): цену, описание, фото. Изменение только цены опубликованного объявления применяется сразу, остальные изменения проходят модерацию.</p>
      <div class="cab-ways"><div><b>1. Файл Excel или CSV</b><span>Заполненный шаблон .xlsx загружается как есть. CSV: «Файл → Сохранить как → CSV UTF-8» (разделитель «;»).</span></div><div><b>2. XML-файл</b><span>Элементы &lt;listing&gt; с теми же полями, что столбцы ниже.</span></div><div><b>3. Автозагрузка по ссылке</b><span>Ваша система публикует файл по адресу, сервис забирает его сам по расписанию — настройка ниже.</span></div><div><b>4. API</b><span>Ваша программа сама отправляет объявления на сайт — ключ и пример ниже.</span></div></div>
      <div class="cab-actions"><label class="button primary">Выбрать файл (Excel, CSV или XML)<input type="file" id="feed-file" accept=".xlsx,.csv,.txt,.xml,text/csv,text/xml" hidden></label><a class="button ghost" href="templates/dealer-import-template.xlsx" download>Шаблон Excel: мотоциклы</a><a class="button ghost" href="templates/dealer-import-template-car.xlsx" download>Шаблон Excel: автомобили</a><a class="button ghost" href="templates/dealer-import-template-parts.xlsx" download>Шаблон Excel: запчасти</a><a class="button ghost" href="templates/dealer-import-template.csv" download>Шаблон CSV</a><button class="button ghost" type="button" data-copy-template>Скопировать шаблон</button></div></div>
      ${rowsHtml}
      <div id="feed-report"></div>
      ${autoHtml()}
      <h2 class="cab-sub">Столбцы файла</h2>
      <p class="cab-muted">Тип файла определяется по столбцам: есть «Название» — запчасти, есть «Тип кузова» или «Топливо» — автомобили, иначе мотоциклы. Один файл — один тип техники.</p>
      ${Object.values(FEED_KINDS).map(([label, cols]) => `<h3 class="cab-sub">${label}</h3><div class="cab-feed-table"><table><thead><tr><th>Столбец</th><th>Что указать</th><th>Пример</th></tr></thead><tbody>${cols.map(c => `<tr><td><b>${esc(c[1])}</b><small>${esc(c[0])}</small></td><td>${esc(c[2])}</td><td>${esc(c[3])}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      ${dev('Фото по ссылкам в прототипе показываются, только если сайт открыт не со страницы предпросмотра Claude. В готовом сайте сервер сам скачает фото, сожмёт и сохранит у себя.')}`;
    el.querySelector('#feed-file').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const isXlsx = /\.xlsx$/i.test(file.name) || new Uint8Array(buf.slice(0, 2)).join() === '80,75';
        const text = isXlsx ? '' : await readFileText(file);
        let raws;
        if (!isXlsx && (/\.xml$/i.test(file.name) || /^\s*</.test(text))) raws = parseXml(text);
        else {
          const table = isXlsx ? (await readXlsxTable(buf)).map(r => r.map(c => String(c ?? ''))) : parseCsv(text);
          if (table.length < 2) throw new Error('В файле нет строк с техникой.');
          let keys = table[0].map(h => HEADER_ALIASES[norm(h)] || null);
          // «Состояние» есть и у техники, и у запчастей: в файле запчастей (есть «Название») это состояние детали
          if (keys.includes('part_name')) keys = keys.map((k, i) => norm(table[0][i]) === 'состояние' ? 'part_condition' : k);
          if (!keys.includes('external_id') || !(keys.includes('brand') || keys.includes('part_name'))) throw new Error('Не найдены столбцы «Номер в учёте» и «Марка» (для запчастей — «Название»). Возьмите шаблон.');
          raws = table.slice(1).map(cells => Object.fromEntries(keys.map((k, i) => [k, cells[i]]).filter(([k]) => k)));
        }
        const s = D.settings();
        const kind = feedKindOf(Object.keys(raws[0] || {}));
        feedPreview = { name: file.name, kind, rows: raws.map(raw => { try { const data = toListing(raw, kind); const miss = []; if (!data.external_id) miss.push('номер'); if (!data.year && kind !== 'part') miss.push('год'); if (!data.price) miss.push('цену'); if (!data.city) miss.push('город'); if (miss.length) return { error: 'нет: ' + miss.join(', ') }; const minPh = kind === 'part' ? Math.min(s.min_images_part ?? 1, s.min_images) : s.min_images; const warn = data.photos.length < minPh ? `фото ${data.photos.length} из ${minPh} — будет черновиком` : data.description.length < 20 ? 'короткое описание — будет черновиком' : ''; return { data, warn }; } catch (err) { return { error: err.message }; } }) };
      } catch (err) { toast(err.message, true); feedPreview = null; }
      render();
    };
    const urlForm = el.querySelector('#feed-url-form');
    if (urlForm) urlForm.onsubmit = async e => { e.preventDefault(); const f = new FormData(urlForm); try { if (f.get('submit') && !publicConsentGiven(urlForm, 'feed-url-public')) throw Object.assign(new Error(PUBLIC_CONSENT_MISSING), { userMessage: PUBLIC_CONSENT_MISSING }); await D.dealer.saveFeed({ url: String(f.get('url')).trim(), interval_hours: Number(f.get('interval_hours')), submit: !!f.get('submit'), remove_missing: !!f.get('remove_missing'), publicConsent: !!f.get('submit') && needPublicConsent() }); toast('Ссылка подключена — первая загрузка начнётся в течение нескольких минут'); render(); } catch (err) { urlForm.querySelector('.cab-error').textContent = err.userMessage || err.message; } };
    el.querySelectorAll('[data-feed]').forEach(row => {
      const f = feeds.find(x => x.id === row.dataset.feed);
      row.querySelector('[data-feed-run]').onclick = async ev => { ev.target.disabled = true; ev.target.textContent = 'Загружаю…'; try { const rep = await D.dealer.runFeed(f.id); toast(`Готово: создано ${rep.created}, обновлено ${rep.updated}`); } catch (err) { toast(err.userMessage || err.message, true); } render(); };
      row.querySelector('[data-feed-toggle]').onclick = () => act(() => D.dealer.saveFeed({ id: f.id, url: f.url, format: f.format, interval_hours: f.interval_hours, submit: f.submit, remove_missing: f.remove_missing, enabled: !f.enabled }), f.enabled ? 'Лента выключена' : 'Лента включена');
      row.querySelector('[data-feed-del]').onclick = () => confirmBox('Удалить ссылку? Уже загруженные объявления останутся.', 'Удалить', () => act(() => D.dealer.removeFeed(f.id), 'Ссылка удалена'));
    });
    el.querySelector('[data-api-create]')?.addEventListener('click', async () => { try { const r = await D.dealer.createApiKey(); newApiKey = r.key; render(); } catch (err) { toast(err.userMessage || err.message, true); } });
    el.querySelector('[data-api-revoke]')?.addEventListener('click', () => confirmBox('Отозвать ключ? Программа с этим ключом перестанет загружать объявления.', 'Отозвать', async () => { newApiKey = null; await act(() => D.dealer.revokeApiKey(), 'Ключ отозван'); }));
    el.querySelector('[data-copy-template]').onclick = async () => { try { await navigator.clipboard.writeText(templateCsv()); toast('Шаблон скопирован — вставьте в Excel или текстовый файл'); } catch { toast('Не удалось скопировать', true); } };
    el.querySelector('[data-feed-cancel]')?.addEventListener('click', () => { feedPreview = null; render(); });
    el.querySelector('[data-feed-import]')?.addEventListener('click', async () => {
      const rows = feedPreview.rows.filter(r => !r.error).map(r => r.data);
      const submitRows = el.querySelector('#feed-submit').checked;
      if (submitRows && !publicConsentGiven(el, 'feed-public')) { toast(PUBLIC_CONSENT_MISSING, true); return; }
      const rep = await act(() => D.dealer.importRows(rows, { submit: submitRows, removeMissing: el.querySelector('#feed-remove').checked, publicConsent: submitRows && needPublicConsent() }));
      if (!rep) return;
      feedPreview = null; render();
      document.getElementById('feed-report').innerHTML = `<div class="cab-card"><h3>Загрузка завершена</h3><p>Создано: <b>${rep.created}</b> · обновлено: <b>${rep.updated}</b> · черновиками: <b>${rep.drafts}</b> · снято с публикации: <b>${rep.archived}</b></p>${rep.errors.length ? `<p class="cab-note">${rep.errors.map(esc).join('<br>')}</p>` : ''}<a class="button ghost" href="#listings">К объявлениям</a></div>`;
    });
  };

  // ---- контент сайта (администратор)
  let contentDraft = null;
  VIEWS.content = (el) => {
    if (!contentDraft) contentDraft = JSON.parse(JSON.stringify(D.content.get()));
    const c = contentDraft;
    c.contacts = c.contacts || {}; c.faq = c.faq || []; c.process = c.process || []; c.cases = c.cases || []; c.offices = c.offices || []; c.legal = c.legal || {}; c.about = c.about || { facts: [] }; c.budget = c.budget || {}; c.articles = c.articles || [];
    el.innerHTML = `<div class="cab-head"><p class="section-tag">/ Контент</p><h1>Контент сайта</h1>${D.content.isEdited() ? '<span class="cab-chip s-pending_moderation">есть правки</span>' : ''}</div>
      <p class="cab-muted">Здесь меняются контакты, офисы, реквизиты, страница «О компании», вопросы и ответы, шаги работы, кейсы, статьи и коэффициенты расчёта — без правки кода. Объявления (и технику Takuhakobu в наличии) добавляйте в разделе «Новое объявление».</p>
      <form class="market-form cab-form" id="content-form">
      <fieldset><legend>Контакты</legend><div class="form-row"><label>Telegram (без @)<input name="telegram" value="${esc(c.contacts.telegram || '')}"></label><label>Телефон<input name="phone" value="${esc(c.contacts.phone || '')}" placeholder="+7 900 000-00-00"></label></div>
      ${[0, 1, 2].map(i => { const m = (c.contacts.managers || [])[i] || {}; return `<div class="form-row"><label>Менеджер ${i + 1} — имя<input data-path="contacts.managers.${i}.name" value="${esc(m.name || '')}"></label><label>Телефон менеджера<input data-path="contacts.managers.${i}.phone" value="${esc(m.phone || '')}" placeholder="8 900 000-00-00"></label></div>`; }).join('')}
      <div class="form-row"><label>Почта<input name="email" value="${esc(c.contacts.email || '')}"></label><label>WhatsApp (номер)<input data-path="contacts.whatsapp" value="${esc(c.contacts.whatsapp || '')}" placeholder="+7 900 000-00-00"></label></div><label>Адрес на главной (необязательно; адреса и часы офисов — в разделе «Офисы» ниже)<input name="address" value="${esc(c.contacts.address || '')}"></label>
      <div class="form-row"><label>Telegram-канал (ссылка)<input data-path="contacts.telegram_channel" value="${esc(c.contacts.telegram_channel || '')}" placeholder="https://t.me/…"></label><label>ВКонтакте (ссылка)<input data-path="contacts.vk" value="${esc(c.contacts.vk || '')}" placeholder="https://vk.com/…"></label></div>
      <div class="form-row"><label>YouTube или RuTube (ссылка)<input data-path="contacts.video" value="${esc(c.contacts.video || '')}" placeholder="https://…"></label><label>Отзывы на Яндекс Картах (ссылка)<input data-path="contacts.yandex_reviews" value="${esc(c.contacts.yandex_reviews || '')}" placeholder="https://yandex.ru/maps/org/…"></label></div></fieldset>
      <fieldset><legend>Офисы</legend><div class="cab-content-list">${c.offices.map((o, i) => `<div class="cab-content-item" data-office="${i}"><div class="form-row three"><label>Город<input data-path="offices.${i}.city" value="${esc(o.city || '')}"></label><label>Адрес<input data-path="offices.${i}.address" value="${esc(o.address || '')}"></label><label>Часы работы<input data-path="offices.${i}.hours" value="${esc(o.hours || '')}" placeholder="Пн–Пт 10:00–19:00"></label></div><label>Ссылка на карту (необязательно)<input data-path="offices.${i}.map" value="${esc(o.map || '')}" placeholder="https://yandex.ru/maps/…"></label><div class="cab-row-actions"><button type="button" data-del-office="${i}">Удалить офис</button></div></div>`).join('')}</div><button type="button" class="cab-link" data-add-office>+ Добавить офис</button></fieldset>
      <fieldset><legend>Реквизиты (подвал и «Контакты»)</legend><div class="form-row"><label>Наименование<input data-path="legal.company" value="${esc(c.legal.company || '')}" placeholder="ООО «…»"></label><label>Юридический адрес<input data-path="legal.address" value="${esc(c.legal.address || '')}"></label></div><div class="form-row"><label>Полное наименование (в «Контактах»)<input data-path="legal.company_full" value="${esc(c.legal.company_full || '')}"></label><label>Подпись ОГРН<input data-path="legal.ogrn_label" value="${esc(c.legal.ogrn_label || '')}" placeholder="ОГРН или ОГРНИП"></label></div><div class="form-row"><label>ИНН<input data-path="legal.inn" value="${esc(c.legal.inn || '')}"></label><label>ОГРН / ОГРНИП<input data-path="legal.ogrn" value="${esc(c.legal.ogrn || '')}"></label></div><div class="form-row"><label>Расчётный счёт<input data-path="legal.account" value="${esc(c.legal.account || '')}"></label><label>Банк<input data-path="legal.bank" value="${esc(c.legal.bank || '')}"></label></div><div class="form-row three"><label>БИК банка<input data-path="legal.bik" value="${esc(c.legal.bik || '')}"></label><label>ИНН банка<input data-path="legal.bank_inn" value="${esc(c.legal.bank_inn || '')}"></label><label>Корр. счёт<input data-path="legal.corr_account" value="${esc(c.legal.corr_account || '')}"></label></div><label>Адрес банка<input data-path="legal.bank_address" value="${esc(c.legal.bank_address || '')}"></label><div class="form-row"><label>Почта для обращений по персональным данным<input data-path="legal.pd_email" value="${esc(c.legal.pd_email || '')}" placeholder="Пусто — основная почта из контактов"></label></div></fieldset>
      <fieldset><legend>О компании</legend><label>Вступление<textarea data-path="about.lead">${esc(c.about.lead || '')}</textarea></label><div class="form-row">${(c.about.facts || []).map((f, i) => `<label>${esc(f.label)}<input data-path="about.facts.${i}.value" value="${esc(f.value || '')}" placeholder="например, 120"></label>`).join('')}</div></fieldset>
      <fieldset><legend>Расчёт «под ключ» (калькулятор, лоты, подбор по бюджету)</legend><p class="cab-muted">Таможенные платежи считаются по ставкам из data/customs-rules.js и курсу ЦБ на дату расчёта — их здесь задавать не нужно. Ниже — ваши расходы и запасной курс на случай, если курс ЦБ временно недоступен.</p><div class="form-row three"><label>Запасной курс, ₽ за 1 ¥<input data-path="budget.jpy_rub" data-num type="number" step="any" value="${c.budget.jpy_rub ?? ''}"></label><label>Комиссия аукциона, ¥<input data-path="budget.auction_fee_jpy" data-num type="number" value="${c.budget.auction_fee_jpy ?? ''}"></label><label>Доставка по Японии, ¥<input data-path="budget.japan_delivery_jpy" data-num type="number" value="${c.budget.japan_delivery_jpy ?? ''}"></label></div><div class="form-row three"><label>Погрузка, таможенный и портовые сборы, ¥<input data-path="budget.port_fees_jpy" data-num type="number" value="${c.budget.port_fees_jpy ?? ''}"></label><label>Комиссия Японии, % от инвойса<input data-path="budget.commission_japan_pct" data-num type="number" step="any" value="${c.budget.commission_japan_pct ?? ''}"></label><label>Комиссия Кореи, % от инвойса<input data-path="budget.commission_korea_pct" data-num type="number" step="any" value="${c.budget.commission_korea_pct ?? ''}"></label><label>Комиссия Takuhakobu, % от инвойса<input data-path="budget.commission_ours_pct" data-num type="number" step="any" value="${c.budget.commission_ours_pct ?? ''}"></label><label>Агентский взнос частного клиента, ₽<input data-path="budget.private_agency_fee_rub" data-num type="number" step="any" value="${c.budget.private_agency_fee_rub ?? ''}"></label></div><div class="form-row three"><label>Фрахт до Москвы, 40 футов (16 шт.), ¥ за мотоцикл<input data-path="budget.freight_40_jpy" data-num type="number" value="${c.budget.freight_40_jpy ?? ''}"></label><label>Фрахт до Москвы, 20 футов (8 шт.), ¥ за мотоцикл<input data-path="budget.freight_20_jpy" data-num type="number" value="${c.budget.freight_20_jpy ?? ''}"></label><label>Банковский перевод и конвертация, ¥<input data-path="budget.bank_fee_jpy" data-num type="number" value="${c.budget.bank_fee_jpy ?? ''}"></label></div><div class="form-row three"><label>Оформление и расходы в России, ₽<input data-path="budget.russia_costs_rub" data-num type="number" value="${c.budget.russia_costs_rub ?? ''}"></label></div><label>Пояснение под расчётом<input data-path="budget.note" value="${esc(c.budget.note || '')}"></label></fieldset>
      <fieldset><legend>Блог: записи</legend><div class="cab-content-list">${c.articles.map((a, i) => `<div class="cab-content-item" data-article="${i}"><div class="form-row"><label>Заголовок<input data-path="articles.${i}.title" value="${esc(a.title)}"></label><label>Адрес (латиницей)<input data-path="articles.${i}.slug" value="${esc(a.slug)}"></label></div><div class="form-row"><label>Рубрика<select data-path="articles.${i}.rubric">${(window.TKRender ? window.TKRender.RUBRICS : []).map(r => `<option value="${r.slug}"${(a.rubric || 'poleznoe') === r.slug ? ' selected' : ''}>${esc(r.title)}</option>`).join('')}</select></label><label>Дата<input type="date" data-path="articles.${i}.date" value="${esc(a.date || '')}"></label></div><label>Анонс<input data-path="articles.${i}.excerpt" value="${esc(a.excerpt)}"></label><div class="form-row"><label>Видео (ссылка для встраивания, необязательно)<input data-path="articles.${i}.video" value="${esc(a.video || '')}" placeholder="https://rutube.ru/play/embed/…"></label><label>Модели (через запятую, как в каталоге)<input data-models="${i}" value="${esc((a.models || []).map(id => { const m = (window.TK_MOTO?.models || []).find(x => x.id === id); return m ? m.brand + ' ' + m.model : ''; }).filter(Boolean).join(', '))}" placeholder="Honda CB400 Super Four, Yamaha XJR1300"></label></div><label>Текст (абзацы через пустую строку)<textarea data-path="articles.${i}.body" data-paras rows="8">${esc((a.body || []).join('\n\n'))}</textarea></label><div class="cab-row-actions"><button type="button" data-del-article="${i}">Удалить запись</button></div></div>`).join('')}</div><button type="button" class="cab-link" data-add-article>+ Добавить запись</button></fieldset>
      <fieldset><legend>Вопросы и ответы</legend><div class="cab-content-list">${c.faq.map((f, i) => `<div class="cab-content-item" data-faq="${i}"><label>Вопрос<input data-k="q" value="${esc(f.q)}"></label><label>Ответ<textarea data-k="a">${esc(f.a)}</textarea></label><div class="cab-row-actions"><button type="button" data-move="-1">↑ выше</button><button type="button" data-move="1">↓ ниже</button><button type="button" data-del-faq>Удалить</button></div></div>`).join('')}</div><button type="button" class="cab-link" data-add-faq>+ Добавить вопрос</button></fieldset>
      <fieldset><legend>Как мы работаем — шаги</legend><p class="cab-muted">Шаги на странице «Как работаем»: по порядку, номера ставятся сами.</p><div class="cab-content-list">${c.process.map((st, i) => `<div class="cab-content-item" data-step="${i}"><div class="form-row"><label>Шаг ${i + 1} — название<input data-k="title" value="${esc(st.title || '')}"></label><label>Кто делает<input data-k="who" value="${esc(st.who || '')}" placeholder="Вы и менеджер"></label></div><label>Описание<textarea data-k="text">${esc(st.text || '')}</textarea></label><label>Сроки<input data-k="time" value="${esc(st.time || '')}" placeholder="1–2 дня"></label><div class="cab-row-actions"><button type="button" data-step-move="-1">↑ выше</button><button type="button" data-step-move="1">↓ ниже</button><button type="button" data-del-step>Удалить</button></div></div>`).join('')}</div><button type="button" class="cab-link" data-add-step>+ Добавить шаг</button></fieldset>
      <fieldset><legend>Кейсы — «Материалы из реальной работы»</legend><p class="cab-muted">Пока кейсов нет, на главной показываются заглушки. Первый добавленный кейс заменит их.</p>
      <div class="cab-content-list">${c.cases.map((k, i) => `<div class="cab-content-item" data-case="${i}"><label>Заголовок<input data-k="title" value="${esc(k.title)}" placeholder="Например: 5 мотоциклов Honda для салона в Хабаровске"></label><label>Текст<textarea data-k="text" placeholder="Задача, что сделали, результат">${esc(k.text)}</textarea></label><div class="form-row"><label>Город доставки<input data-k="city" value="${esc(k.city || '')}" placeholder="Например: Хабаровск"></label><label>Срок<input data-k="days" value="${esc(k.days || '')}" placeholder="Например: 6 недель"></label></div><div class="cab-photos">${(k.photos || []).map((p, j) => `<figure><img src="${esc(p)}" alt=""><button type="button" data-del-photo="${j}" aria-label="Удалить фото">×</button></figure>`).join('')}</div>${D.uploadContentVideo ? `<div class="cab-videos">${(k.videos || []).map((v, j) => `<figure class="cab-video"><video src="${esc(v.url)}" ${v.poster ? `poster="${esc(v.poster)}"` : ''} controls preload="metadata"></video><button type="button" class="cab-link" data-del-case-video="${j}">Удалить видео</button></figure>`).join('')}</div>` : ''}<div class="cab-row-actions"><label class="cab-link">+ Фото<input type="file" accept="image/*" multiple data-case-photo hidden></label>${D.uploadContentVideo ? '<label class="cab-link">+ Видео<input type="file" accept="video/mp4,video/quicktime,video/webm" data-case-video hidden></label><span class="cab-video-status" data-case-video-status></span>' : ''}<button type="button" data-del-case>Удалить кейс</button></div></div>`).join('')}</div><button type="button" class="cab-link" data-add-case>+ Добавить кейс</button></fieldset>
      <div class="cab-actions"><button class="button primary" type="submit">Сохранить и показать на сайте</button><a class="button ghost" href="${TK.url('process/#faq')}" target="_blank">Открыть главную</a>${D.content.isEdited() ? '<button class="button ghost" type="button" data-reset-content>Вернуть как в файле</button>' : ''}</div>
      </form>
      <div class="cab-card"><h3>Перенести правки в файл сайта</h3><p>Чтобы правки увидели все посетители, замените файл <b>data/site-content.js</b> в папке сайта содержимым ниже.</p><textarea class="cab-export" readonly id="content-export"></textarea><div class="cab-actions"><button class="button ghost" type="button" data-copy-content>Скопировать файл</button></div>
      ${dev('В прототипе «Сохранить» меняет главную только в этом браузере. В готовом сайте правки сохраняются на сервере и сразу видны всем — переносить файл не нужно.')}</div>`;
    const form = el.querySelector('#content-form');
    const sync = () => {
      ['telegram', 'phone', 'email', 'address'].forEach(k => { c.contacts[k] = form.querySelector(`[name="${k}"]`).value.trim().replace(k === 'telegram' ? /^@/ : /$^/, ''); });
      form.querySelectorAll('[data-faq]').forEach(box => { const f = c.faq[box.dataset.faq]; box.querySelectorAll('[data-k]').forEach(i => { f[i.dataset.k] = i.value.trim(); }); });
      form.querySelectorAll('[data-step]').forEach(box => { const st = c.process[box.dataset.step]; box.querySelectorAll('[data-k]').forEach(i => { st[i.dataset.k] = i.value.trim(); }); });
      form.querySelectorAll('[data-case]').forEach(box => { const k = c.cases[box.dataset.case]; box.querySelectorAll('[data-k]').forEach(i => { k[i.dataset.k] = i.value.trim(); }); });
      form.querySelectorAll('[data-path]').forEach(i => {
        const keys = i.dataset.path.split('.'); let o = c;
        keys.slice(0, -1).forEach(k => { o = o[k] = o[k] ?? {}; });
        const last = keys[keys.length - 1];
        o[last] = i.hasAttribute('data-num') ? (i.value === '' ? null : Number(i.value)) : i.hasAttribute('data-paras') ? i.value.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) : i.value.trim();
      });
      // Модели в записи блога: «Honda CB400 Super Four, Yamaha XJR1300» → номера моделей из справочника
      form.querySelectorAll('[data-models]').forEach(i => { const a = c.articles[i.dataset.models]; if (!a) return; const all = window.TK_MOTO?.models || []; a.models = i.value.split(',').map(t => t.trim().toLowerCase()).filter(Boolean).map(t => (all.find(m => (m.brand + ' ' + m.model).toLowerCase() === t) || {}).id).filter(Boolean); });
    };
    const clean = () => { c.contacts.managers = (c.contacts.managers || []).filter(m => m && (m.name || m.phone)); };
    const exportText = () => (clean(), 0) || '/* Контент главной страницы. Сформировано в кабинете администратора ' + new Date().toLocaleString('ru-RU') + '. */\nwindow.TK_SITE_CONTENT = ' + JSON.stringify(c, null, 2) + ';\n';
    el.querySelector('#content-export').value = exportText();
    form.addEventListener('input', () => { sync(); el.querySelector('#content-export').value = exportText(); });
    form.onsubmit = async e => { e.preventDefault(); sync(); clean(); c.faq = c.faq.filter(f => f.q); c.process = c.process.filter(st => st.title); if (await act(() => D.content.save(JSON.parse(JSON.stringify(c))), 'Сохранено — главная страница обновлена')) render(); };
    el.querySelector('[data-add-faq]').onclick = () => { sync(); c.faq.push({ q: '', a: '' }); render(); };
    el.querySelector('[data-add-step]').onclick = () => { sync(); c.process.push({ title: '', text: '', who: '', time: '' }); render(); };
    form.querySelectorAll('[data-step]').forEach(box => {
      const i = Number(box.dataset.step);
      box.querySelector('[data-del-step]').onclick = () => { sync(); c.process.splice(i, 1); render(); };
      box.querySelectorAll('[data-step-move]').forEach(b => b.onclick = () => { sync(); const j = i + Number(b.dataset.stepMove); if (j < 0 || j >= c.process.length) return; [c.process[i], c.process[j]] = [c.process[j], c.process[i]]; render(); });
    });
    el.querySelector('[data-add-office]').onclick = () => { sync(); c.offices.push({ city: '', address: '', hours: '', map: '' }); render(); };
    el.querySelectorAll('[data-del-office]').forEach(b => b.onclick = () => { sync(); c.offices.splice(Number(b.dataset.delOffice), 1); render(); });
    el.querySelector('[data-add-article]').onclick = () => { sync(); c.articles.push({ slug: 'zapis-' + (c.articles.length + 1), rubric: 'novosti', title: 'Новая запись', excerpt: '', date: new Date().toISOString().slice(0, 10), body: [] }); render(); };
    el.querySelectorAll('[data-del-article]').forEach(b => b.onclick = () => { sync(); c.articles.splice(Number(b.dataset.delArticle), 1); render(); });
    el.querySelector('[data-add-case]').onclick = () => { sync(); c.cases.push({ title: '', text: '', city: '', days: '', photos: [] }); render(); };
    form.querySelectorAll('[data-faq]').forEach(box => {
      const i = Number(box.dataset.faq);
      box.querySelector('[data-del-faq]').onclick = () => { sync(); c.faq.splice(i, 1); render(); };
      box.querySelectorAll('[data-move]').forEach(b => b.onclick = () => { sync(); const j = i + Number(b.dataset.move); if (j < 0 || j >= c.faq.length) return; [c.faq[i], c.faq[j]] = [c.faq[j], c.faq[i]]; render(); });
    });
    form.querySelectorAll('[data-case]').forEach(box => {
      const k = c.cases[Number(box.dataset.case)];
      box.querySelector('[data-del-case]').onclick = () => { sync(); c.cases.splice(Number(box.dataset.case), 1); render(); };
      box.querySelectorAll('[data-del-photo]').forEach(b => b.onclick = () => { sync(); k.photos.splice(Number(b.dataset.delPhoto), 1); render(); });
      box.querySelectorAll('[data-del-case-video]').forEach(b => b.onclick = () => { sync(); (k.videos || []).splice(Number(b.dataset.delCaseVideo), 1); render(); });
      const cv = box.querySelector('[data-case-video]');
      if (cv) cv.onchange = async e => { const f = e.target.files[0]; if (!f) return; sync(); const st = box.querySelector('[data-case-video-status]'); try { const v = await D.uploadContentVideo(f, pct => { st.textContent = 'Загрузка: ' + pct + '%'; }); k.videos = [...(k.videos || []), { url: v.url, poster: v.poster }].slice(0, 2); toast('Видео загружено — нажмите «Сохранить», чтобы оно появилось на сайте'); } catch (err) { toast(err.userMessage || err.message, true); } render(); };
      box.querySelector('[data-case-photo]').onchange = async e => { sync(); for (const f of e.target.files) { try { k.photos.push(await resizeImage(f)); } catch (err) { toast(err.message, true); } } render(); };
    });
    el.querySelector('[data-copy-content]').onclick = async () => { try { await navigator.clipboard.writeText(el.querySelector('#content-export').value); toast('Файл скопирован'); } catch { el.querySelector('#content-export').select(); toast('Выделено — нажмите Ctrl+C', true); } };
    el.querySelector('[data-reset-content]')?.addEventListener('click', () => confirmBox('Отменить все правки и вернуть контент из файла?', 'Вернуть', async () => { await act(() => D.content.reset()); contentDraft = null; render(); }));
  };

  render();
  document.addEventListener('tk:submitted', () => { const dlg = document.querySelector('.site-modal'); if (dlg) dlg.addEventListener('close', () => render(), { once: true }); });
})();

/* Крупный просмотр фотографий в кабинете: щелчок по фото открывает его на весь экран,
   стрелки и клавиши ← → листают, Esc или щелчок по фону закрывают. */
(function () {
  'use strict';
  const SEL = 'main img';
  let dlg = null, imgs = [], idx = 0;
  const esc = s => String(s).replace(/"/g, '&quot;');
  function show(i) {
    idx = (i + imgs.length) % imgs.length;
    dlg.querySelector('img').src = imgs[idx];
    dlg.querySelector('.lb-count').textContent = (idx + 1) + ' / ' + imgs.length;
    dlg.classList.toggle('single', imgs.length < 2);
  }
  function open(list, i) {
    imgs = list; if (!imgs.length) return;
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'cab-lightbox';
      dlg.innerHTML = '<button type="button" class="lb-close" aria-label="Закрыть">×</button><button type="button" class="lb-nav lb-prev" aria-label="Предыдущее фото">‹</button><img alt=""><button type="button" class="lb-nav lb-next" aria-label="Следующее фото">›</button><span class="lb-count"></span>';
      document.body.appendChild(dlg);
      dlg.querySelector('.lb-close').onclick = () => dlg.close();
      dlg.querySelector('.lb-prev').onclick = e => { e.stopPropagation(); show(idx - 1); };
      dlg.querySelector('.lb-next').onclick = e => { e.stopPropagation(); show(idx + 1); };
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.tagName === 'IMG') dlg.close(); });
      dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1); });
    }
    show(i); if (!dlg.open) dlg.showModal();
  }
  document.addEventListener('click', e => {
    const img = e.target.closest && e.target.closest(SEL);
    if (!img || e.target.closest('button, a, dialog')) return;
    const group = img.closest('.cab-photos, .cab-gallery, .cab-content-photos, .cab-thumbs');
    const list = [...(group || img.parentElement).querySelectorAll('img')];
    open(list.map(x => x.currentSrc || x.src), Math.max(0, list.indexOf(img)));
  });
})();
